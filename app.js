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

// २. युजर रजिस्ट्रेशन आणि लोकेशन घेणे
function registerUser() {
    const name = document.getElementById('username').value;
    const age = document.getElementById('userage').value;
    const gender = document.getElementById('usergender').value;

    if (!name || age < 18) {
        alert("कृपया योग्य नाव आणि १८+ वय टाका!");
        return;
    }

    navigator.geolocation.getCurrentPosition((pos) => {
        const userId = "user_" + Date.now();
        currentUser = {
            id: userId,
            name: name,
            age: age,
            gender: gender,
            lat: pos.coords.latitude,
            lon: pos.coords.longitude
        };

        db.collection("users").doc(userId).set(currentUser).then(() => {
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('users-screen').style.display = 'block';
            loadNearbyUsers();
        });
    }, () => {
        alert("अ‍ॅप वापरण्यासाठी Chrome मध्ये Location परवानगी (Allow) द्या!");
    });
}

// ३. ५० किमी अंतर मोजण्याचे सूत्र
function getDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)));
}

// ४. ५० किमी आतील मित्र शोधणे
function loadNearbyUsers() {
    db.collection("users").onSnapshot((snapshot) => {
        const listDiv = document.getElementById('users-list');
        listDiv.innerHTML = "";

        snapshot.forEach((doc) => {
            const user = doc.data();
            if (user.id !== currentUser.id) {
                const dist = getDistanceKm(currentUser.lat, currentUser.lon, user.lat, user.lon);
                if (dist <= 50) {
                    listDiv.innerHTML += `
                        <div class="user-card">
                            <div>
                                <strong>${user.name}</strong> (${user.gender}, ${user.age})<br>
                                <small>अंतर: ${dist.toFixed(1)} किमी दूर</small>
                            </div>
                            <button onclick='openChat(${JSON.stringify(user)})'>बोलवा 💬</button>
                        </div>
                    `;
                }
            }
        });
    });
}

// ५. चॅट उघडणे आणि मेसेज लोड करणे
function openChat(friend) {
    selectedFriend = friend;
    document.getElementById('users-screen').style.display = 'none';
    document.getElementById('chat-screen').style.display = 'block';
    document.getElementById('chat-with-name').innerText = friend.name;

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

// ६. टेक्स्ट मेसेज पाठवणे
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

// ७. फोटो पाठवणे
function sendPhoto() {
    const file = document.getElementById('photo-input').files[0];
    if (!file) return;

    const ref = storage.ref("photos/" + Date.now() + "_" + file.name);
    ref.put(file).then(snap => snap.ref.getDownloadURL()).then(url => {
        sendMessage(url);
    });
}

// ८. व्हिडिओ कॉल सुरू करणे (ZEGOCLOUD)
function startVideoCall() {
    const roomID = [currentUser.id, selectedFriend.id].sort().join("_");
    const appID = 1909630774; // <-- येथे तुमचा ZEGOCLOUD AppID नंबर टाका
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
