const cfg = {
    apiKey: "AIzaSyA_HqMMIeSMLhR09K4WxgcoSrDf5ZmUJM",
    authDomain: "friendapp-97cbe" + ".firebaseapp.com",
    projectId: "friendapp-97cbe",
    storageBucket: "friendapp-97cbe" + ".firebasestorage.app",
    messagingSenderId: "975398722589",
    appId: "1:975398722589:web:14acdb19570a82d818faf4"
};
firebase.initializeApp(cfg);
const db = firebase.firestore();

let me = null, friend = null, viewedUser = null, all = new Array(), myPhoto = "";

function picUrl(u) {
    if (u && u.photo && u.photo.length > 20) return u.photo;
    const base = "https://ui-avatars" + ".com/api/?background=2563eb&color=fff&name=";
    return base + encodeURIComponent(u.name || "U");
}

function loadPic() {
    const f = document.getElementById('p-file').files.item(0);
    if (!f) return;
    const r = new FileReader();
    r.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            const c = document.createElement('canvas');
            c.width = 100; c.height = 100;
            c.getContext('2d').drawImage(img, 0, 0, 100, 100);
            myPhoto = c.toDataURL('image/jpeg', 0.6);
            document.getElementById('p-img').src = myPhoto;
        };
        img.src = e.target.result;
    };
    r.readAsDataURL(f);
}

window.onload = function() {
    const savedId = localStorage.getItem("lf_uid");
    if (savedId) {
        db.collection("users").doc(savedId).get().then(function(doc) {
            if (doc.exists) {
                me = doc.data();
                if (!me.blocked) me.blocked = new Array();
                showHome();
            }
        });
    }
};

function startApp() {
    const id = document.getElementById('uid').value.trim().toLowerCase().replace(/\s+/g, '_');
    const name = document.getElementById('uname').value.trim();
    const age = document.getElementById('uage').value;
    const gender = document.getElementById('ugender').value;
    const btn = document.getElementById('go-btn');

    if (id.length < 3 || !name || age < 18) {
        alert("कृपया योग्य ID, नाव आणि १८+ वय टाका!");
        return;
    }
    btn.innerText = "लोकेशन घेत आहे...";
    btn.disabled = true;

    navigator.geolocation.getCurrentPosition(function(pos) {
        const ref = db.collection("users").doc(id);
        ref.get().then(function(doc) {
            if (doc.exists) {
                me = doc.data();
                me.lat = pos.coords.latitude;
                me.lon = pos.coords.longitude;
                if (!me.blocked) me.blocked = new Array();
                if (myPhoto) me.photo = myPhoto;
                ref.update({ lat: me.lat, lon: me.lon, photo: me.photo || "" }).then(function() {
                    localStorage.setItem("lf_uid", me.id);
                    showHome();
                });
            } else {
                me = { id: id, name: name, age: age, gender: gender, photo: myPhoto, isPrivate: false, followers: new Array(), requests: new Array(), likes: new Array(), posts: new Array(), notifs: new Array(), blocked: new Array(), lat: pos.coords.latitude, lon: pos.coords.longitude };
                ref.set(me).then(function() {
                    localStorage.setItem("lf_uid", me.id);
                    showHome();
                });
            }
        });
    }, function() {
        alert("कृपया ब्राउझरमध्ये Location Allow करा!");
        btn.innerText = "सुरू करा (Location Allow करा)";
        btn.disabled = false;
    });
}

function showHome() {
    document.getElementById('s1').style.display = 'none';
    document.getElementById('s2').style.display = 'block';
    document.getElementById('my-tag').innerText = "@" + me.id;
    updateMyProfileUI();
    watchUsers();
}

function updateMyProfileUI() {
    document.getElementById('prof-pic').src = picUrl(me);
    document.getElementById('prof-name').innerText = me.name;
    document.getElementById('prof-id').innerText = "@" + me.id;
    document.getElementById('prof-details').innerText = me.gender + " • वय: " + me.age;
    document.getElementById('prof-likes-count').innerText = "❤️ " + (me.likes || new Array()).length + " Likes";
    updatePrivacyUI();
    renderMyPhotoGrid();
}
