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
                userRef.update({ lat: currentUser.lat, lon: currentUser.lon });
                enterApp();
            } else {
                currentUser = {
                    id: rawId,
                    name: name,
                    age: age,
                    gender: gender,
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
    document.getElementById('my-id-badge').innerText = "तुमचा ID: @" + currentUser.id;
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

    const matchedUsers = allUsersList.filter(u => 
        u.id !== currentUser.id && 
        (u.id.toLowerCase().includes(query) || u.name.toLowerCase().includes(query))
    );

    if (matchedUsers.length > 0) {
        resDiv.innerHTML = "";
        matchedUsers.forEach(friend => {
            resDiv.innerHTML += `
                <div class="user-card" style="background:#f3e8ff; border-radius:8px; margin-bottom:8px;">
                    <div>
                        <strong>${friend.name}</strong> <span class="id-tag">@${friend.id}</span><br>
                        <small>${friend.gender}, वय: ${friend.age}</small>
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

// ५. सर्व युजर्स लोड करणे आणि ५० किमी आतील मित्र दाखवणे
function loadUsers() {
    db.collection("users").onSnapshot((snapshot) => {
        const listDiv = document.getElementById('users-list');
        listDiv.innerHTML = "";
        allUsersList = [];

        snapshot.forEach((doc) => {
            const user = doc.data();
            allUsersList.push(user);

            if (user.id !== currentUser.id) {
                const dist = getDistanceKm(currentUser.lat, currentUser.lon, user.lat, user.lon);
                if (dist <= 50) {
                    listDiv.innerHTML += `
                        <div class="user-card">
                            <div>
                                <strong>${user.name}</strong> <span class="id-tag">@${user.id}</span><br>
                                <small>${user.gender}, ${user.age} • ${dist.toFixed(1)} किमी दूर</small>
                            </div>
                            <button onclick='openChat(${JSON.stringify(user)})'>बोलवा 💬</button>
                        </div>
                    `;
                }
            }
        });
    });
}

// ६. चॅट उघडणे आणि मेसेज लोड करणे
function openChat(friend) {
    selectedFriend = friend;
    document.getElementById('users-screen').style.display = 'none';
    document.getElementById('chat-screen').style.display = 'block';
    document.getElementById('chat-with-name').innerText = friend.name;
    document.getElementById('chat-with-id').innerText = "@" + friend.id;

    const chatId = [currentUser.id, friend.id].sort().join("_");
    db.collection("chats").doc(chatId).collection("messages").orderBy("time")
      .onSnapshot((snap) => {
          const box = document.getElementById('messages-box');
          box.innerHTML = "";
          snap.forEach((doc) => {
              const m = doc.data();
              const cls = m.sender === currentUser.id ? "me" : "other";
              const content = m.image ? `<img src="${m.image}">` : m.text;
              box.innerHTML += `<div class="msg ${cls}">${content}</div>`;
          });
          box.scrollTop = box.scrollHeight;
      });
}

// ७. टेक्स्ट मेसेज पाठवणे
function sendMessage(imgUrl = null) {
    const input = document.getElementById('msg-input');
    if (!input.value.trim() && !imgUrl) return;

    const chatId = [currentUser.id, selectedFriend.id].sort().join("_");
    db.collection("chats").doc(chatId).collection("messages").add({
        sender: currentUser.id,
        text: input.value,
        image: imgUrl,
        time: firebase.firestore.FieldValue.serverTimestamp()
    });
    input.value = "";
}

// ८. फोटो पाठवणे
function sendPhoto() {
    const file = document.getElementById('photo-input').files[0];
    if (!file) return;

    const ref = storage.ref("photos/" + Date.now() + "_" + file.name);
    ref.put(file).then(snap => snap.ref.getDownloadURL()).then(url => {
        sendMessage(url);
    });
}

// ९. व्हिडिओ कॉल सुरू करणे (ZEGOCLOUD - तुमचा AppID आणि ServerSecret टाकलेला आहे)
function startVideoCall() {
    const roomID = [currentUser.id, selectedFriend.id].sort().join("_");
    const appID = 1317316505;
    const serverSecret = "15096307741b7380078abf23333589943c97bbe0c5";

    const kitToken = ZegoUIKitPrebuilt.generateKitTokenForTest(
        appID, serverSecret, roomID, currentUser.id, currentUser.name
    );

    const container = document.getElementById('video-call-container');
    container.style.display = 'block';

    const zp = ZegoUIKitPrebuilt.create(kitToken);
    zp.joinRoom({
        container: container,
        scenario: { mode: ZegoUIKitPrebuilt.OneONoneCall },
        onLeaveRoom: () => { container.style.display = 'none'; }
    });
}

function backToUsers() {
    document.getElementById('chat-screen').style.display = 'none';
    document.getElementById('users-screen').style.display = 'block';
}

function logoutUser() {
    location.reload();
}
