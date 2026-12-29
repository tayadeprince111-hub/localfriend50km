// १. तुमचा Firebase Config
const firebaseConfig = {
    apiKey: "AIzaSyA_HqMMIeSMLhR09K4WxgcoSrDf5ZmUJM",
    authDomain: "https://firebaseapp.com",
    projectId: "friendapp-97cbe",
    storageBucket: "friendapp-97cbe.firebasestorage.app",
    messagingSenderId: "975398722589",
    appId: "1:975398722589:web:14acdb19570a82d818faf4",
    measurementId: "G-LPQM938R0J"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const storage = firebase.storage();

let currentUser = null;
let selectedFriend = null;
let allUsersList = [];
let selectedProfileBase64 = "";

// डीफॉल्ट अवतार फोटो बनवणे
function getAvatar(user) {
    if (user.photo && user.photo.length > 10) return user.photo;
    const firstLetter = user.name ? user.name.charAt(0).toUpperCase() : "U";
    return `https://ui-avatars.com{encodeURIComponent(firstLetter)}&background=007bff&color=fff`;
}

// प्रोफाइल फोटो निवडल्यावर लहान करून प्रिव्ह्यू दाखवणे
function previewProfilePic() {
    const file = document.getElementById('profile-pic-input').files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            const canvas = document.createElement('canvas');
            const size = 150;
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, size, size);
            selectedProfileBase64 = canvas.toDataURL('image/jpeg', 0.7);
            document.getElementById('preview-avatar').src = selectedProfileBase64;
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

// २. युनिक आयडीने रजिस्ट्रेशन किंवा लॉगिन करणे
function registerOrLoginUser() {
    let rawId = document.getElementById('userid-input').value.trim().toLowerCase();
    rawId = rawId.replace(/\s+/g, '_');
    const name = document.getElementById('username').value.trim();
    const age = document.getElementById('userage').value;
    const gender = document.getElementById('usergender').value;

    if (!rawId || rawId.length < 3) {
        alert("कृपया किमान ३ अक्षरी युनिक ID टाका (उदा. rahul_01)");
        return;
    }
    if (!name || age < 18) {
        alert("कृपया तुमचे नाव आणि १८+ वय टाका!");
        return;
    }

    navigator.geolocation.getCurrentPosition((pos) => {
        const userRef = db.collection("users").doc(rawId);
        
        userRef.get().then((doc) => {
            if (doc.exists) {
                currentUser = doc.data();
                currentUser.lat = pos.coords.latitude;
                currentUser.lon = pos.coords.longitude;
                if (!currentUser.blocked) currentUser.blocked = [];
                if (selectedProfileBase64) currentUser.photo = selectedProfileBase64;
                
                userRef.update({ 
                    lat: currentUser.lat, 
                    lon: currentUser.lon,
                    photo: currentUser.photo || ""
                });
                enterApp();
            } else {
                currentUser = {
                    id: rawId,
                    name: name,
                    age: age,
                    gender: gender,
                    photo: selectedProfileBase64,
                    blocked: [],
                    lat: pos.coords.latitude,
                    lon: pos.coords.longitude
                };
                userRef.set(currentUser).then(() => enterApp());
            }
        });
    }, () => {
        alert("अ‍ॅप वापरण्यासाठी ब्राउझरमध्ये Location परवानगी (Allow) द्या!");
    });
}

function enterApp() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('users-screen').style.display = 'block';
    document.getElementById('my-id-badge').innerText = "@" + currentUser.id;
    document.getElementById('my-top-avatar').src = getAvatar(currentUser);
    loadUsers();
}

// ३. ID आणि नाव दोन्हीवरून मित्र शोधणे
function searchFriend() {
    let query = document.getElementById('search-id-input').value.trim().toLowerCase();
    query = query.replace(/^@/, '');
    const resDiv = document.getElementById('search-result');

    if (!query) {
        resDiv.innerHTML = "";
        return;
    }

    const blockedList = currentUser.blocked || [];
    const matchedUsers = allUsersList.filter(u => 
        u.id !== currentUser.id && 
        !blockedList.includes(u.id) &&
        !(u.blocked || []).includes(currentUser.id) &&
        (u.id.toLowerCase().includes(query) || u.name.toLowerCase().includes(query))
    );

    if (matchedUsers.length > 0) {
        resDiv.innerHTML = "";
        matchedUsers.forEach(friend => {
            resDiv.innerHTML += `
                <div class="user-card" style="background:#f3e8ff; border-radius:8px; margin-bottom:8px;">
                    <div class="user-info">
                        <img class="small-avatar" src="${getAvatar(friend)}">
                        <div>
                            <strong>${friend.name}</strong> <span class="id-tag">@${friend.id}</span><br>
                            <small>${friend.gender}, वय: ${friend.age}</small>
                        </div>
                    </div>
                    <button onclick='openChat(${JSON.stringify(friend)})'>बोलवा 💬</button>
                </div>
            `;
        });
    } else {
        resDiv.innerHTML = "<p style='color:red; font-size:14px;'>या ID किंवा नावाचा मित्र सापडला नाही.</p>";
    }
}

// ४. ५० किमी अंतर मोजण्याचे सूत्र
function getDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)));
}

// ५. सर्व युजर्स लोड करणे (ब्लॉक केलेले युजर्स वगळून)
function loadUsers() {
    db.collection("users").onSnapshot((snapshot) => {
        const listDiv = document.getElementById('users-list');
        listDiv.innerHTML = "";
        allUsersList = [];

        snapshot.forEach((doc) => {
            const user = doc.data();
            allUsersList.push(user);
            if (user.id === currentUser.id) {
                currentUser = user; // स्वतःचा डेटा अपडेट ठेवणे
            }
        });

        const myBlocked = currentUser.blocked || [];
        updateBlockedListUI();

        allUsersList.forEach((user) => {
            const theirBlocked = user.blocked || [];
            if (user.id !== currentUser.id && !myBlocked.includes(user.id) && !theirBlocked.includes(currentUser.id)) {
                const dist = getDistanceKm(currentUser.lat, currentUser.lon, user.lat, user.lon);
                if (dist <= 50) {
                    listDiv.innerHTML += `
                        <div class="user-card">
                            <div class="user-info">
                                <img class="small-avatar" src="${getAvatar(user)}">
                                <div>
                                    <strong>${user.name}</strong> <span class="id-tag">@${user.id}</span><br>
                                    <small>${user.gender}, ${user.age} • ${dist.toFixed(1)} किमी दूर</small>
                                </div>
                            </div>
                            <button onclick='openChat(${JSON.stringify(user)})'>बोलवा 💬</button>
                        </div>
                    `;
                }
            }
        });
    });
}

// ६. युजरला ब्लॉक आणि अनब्लॉक करणे
function blockCurrentFriend() {
    if (!selectedFriend) return;
    if (confirm(`तुम्हाला खात्री आहे की तुम्हाला ${selectedFriend.name} (@${selectedFriend.id}) ला ब्लॉक करायचे आहे?`)) {
        const updatedBlocked = [...(currentUser.blocked || []), selectedFriend.id];
        db.collection("users").doc(currentUser.id).update({
            blocked: updatedBlocked
        }).then(() => {
            alert("युजरला ब्लॉक केले आहे.");
            backToUsers();
        });
    }
}

function unblockUser(friendId) {
    const updatedBlocked = (currentUser.blocked || []).filter(id => id !== friendId);
    db.collection("users").doc(currentUser.id).update({
        blocked: updatedBlocked
    });
}

function toggleBlockedList() {
    const sec = document.getElementById('blocked-section');
    sec.style.display = sec.style.display === 'none' ? 'block' : 'none';
}

function updateBlockedListUI() {
    const div = document.getElementById('blocked-users-list');
    const myBlocked = currentUser.blocked || [];
    if (myBlocked.length === 0) {
        div.innerHTML = "<small>कोणीही ब्लॉक नाही.</small>";
        return;
    }
    div.innerHTML = "";
    myBlocked.forEach(bId => {
        div.innerHTML += `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
                <span>@${bId}</span>
                <button style="width:auto; padding:4px 8px; font-size:11px; background:#28a745; margin:0;" onclick="unblockUser('${bId}')">अनब्लॉक करा</button>
            </div>
        `;
    });
}

// ७. चॅट उघडणे
function openChat(friend) {
    selectedFriend = friend;
    document.getElementById('users-screen').style.display = 'none';
    document.getElementById('chat-screen').style.display = 'block';
    document.getElementById('chat-with-name').innerText = friend.name;
    document.getElementById('chat-with-id').innerText = "@" + friend.id;
    document.getElementById('chat-with-avatar').src = getAvatar(friend);

    const chatId = [currentUser.id, friend.id].sort().join("_");
    db.collection("chats").doc(chatId).collection("messages").orderBy("time")
      .onSnapshot((snap) => {
          const box = document.getElementById('messages-box');
