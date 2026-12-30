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

function showAuthForm(type) {
    document.getElementById('login-box').style.display = (type === 'login') ? 'block' : 'none';
    document.getElementById('signup-box').style.display = (type === 'signup') ? 'block' : 'none';
}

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

// १. नवीन अकाउंट बनवणे (Sign Up)
function signupUser() {
    const id = document.getElementById('uid').value.trim().toLowerCase().replace(/\s+/g, '_');
    const contact = document.getElementById('ucontact').value.trim().toLowerCase();
    const pass = document.getElementById('upass').value.trim();
    const name = document.getElementById('uname').value.trim();
    const age = document.getElementById('uage').value;
    const gender = document.getElementById('ugender').value;
    const btn = document.getElementById('go-btn');

    if (id.length < 3) { alert("कृपया किमान ३ अक्षरी युनिक ID निवडा!"); return; }
    if (contact.length < 5) { alert("कृपया योग्य मोबाईल नंबर किंवा Email टाका!"); return; }
    if (pass.length < 4) { alert("कृपया किमान ४ अक्षरी पासवर्ड ठेवा!"); return; }
    if (!name || age < 18) { alert("कृपया तुमचे नाव आणि १८+ वय टाका!"); return; }

    btn.innerText = "तपासत आहे...";
    btn.disabled = true;

    db.collection("users").doc(id).get().then(function(doc) {
        if (doc.exists) {
            alert("हा युनिक ID आधीच घेतला गेला आहे! कृपया दुसरा ID निवडा.");
            btn.innerText = "अकाउंट तयार करा (Sign Up)";
            btn.disabled = false;
            return;
        }

        navigator.geolocation.getCurrentPosition(function(pos) {
            me = {
                id: id,
                contact: contact,
                password: pass,
                name: name,
                age: age,
                gender: gender,
                photo: myPhoto,
                isPrivate: false,
                followers: new Array(),
                requests: new Array(),
                likes: new Array(),
                posts: new Array(),
                notifs: new Array(),
                blocked: new Array(),
                lat: pos.coords.latitude,
                lon: pos.coords.longitude
            };
            db.collection("users").doc(id).set(me).then(function() {
                localStorage.setItem("lf_uid", me.id);
                showHome();
            });
        }, function() {
            alert("कृपया ब्राउझरमध्ये Location Allow करा!");
            btn.innerText = "अकाउंट तयार करा (Sign Up)";
            btn.disabled = false;
        });
    });
}

// २. ID, मोबाईल किंवा Email आणि Password ने लॉगिन करणे
function loginUser() {
    const userInput = document.getElementById('login-user').value.trim().toLowerCase().replace(/^@/, '');
    const passInput = document.getElementById('login-pass').value.trim();
    const btn = document.getElementById('login-btn');

    if (!userInput || !passInput) {
        alert("कृपया ID/मोबाईल/Email आणि पासवर्ड दोन्ही टाका!");
        return;
    }

    btn.innerText = "लॉगिन होत आहे...";
    btn.disabled = true;

    db.collection("users").get().then(function(snap) {
        let foundUser = null;
        snap.forEach(function(d) {
            const u = d.data();
            if (u.id === userInput || u.contact === userInput) {
                foundUser = u;
            }
        });

        if (!foundUser) {
            alert("हे अकाउंट सापडले नाही! कृपया नवीन अकाउंट बनवा (Sign Up).");
            btn.innerText = "लॉगिन करा (Log In)";
            btn.disabled = false;
            return;
        }

        if (foundUser.password !== passInput) {
            alert("पासवर्ड चुकीचा आहे! पुन्हा प्रयत्न करा.");
            btn.innerText = "लॉगिन करा (Log In)";
            btn.disabled = false;
            return;
        }

        // पासवर्ड बरोबर असल्यास लोकेशन अपडेट करून आत प्रवेश देणे
        navigator.geolocation.getCurrentPosition(function(pos) {
            me = foundUser;
            me.lat = pos.coords.latitude;
            me.lon = pos.coords.longitude;
            if (!me.blocked) me.blocked = new Array();
            db.collection("users").doc(me.id).update({ lat: me.lat, lon: me.lon }).then(function() {
                localStorage.setItem("lf_uid", me.id);
                showHome();
            });
        }, function() {
            // लोकेशन उपलब्ध नसल्यास जुन्या लोकेशनसह लॉगिन करणे
            me = foundUser;
            if (!me.blocked) me.blocked = new Array();
            localStorage.setItem("lf_uid", me.id);
            showHome();
        });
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
