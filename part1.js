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

const EMAILJS_PUBLIC_KEY = "तुमची_PUBLIC_KEY";
const EMAILJS_SERVICE_ID = "तुमचा_SERVICE_ID";
const EMAILJS_TEMPLATE_ID = "तुमचा_TEMPLATE_ID";

if (typeof emailjs !== 'undefined' && EMAILJS_PUBLIC_KEY !== "तुमची_PUBLIC_KEY") {
    emailjs.init(EMAILJS_PUBLIC_KEY);
}

let me = null, friend = null, viewedUser = null, all = new Array(), myPhoto = "";
let generatedOtp = null, resetTargetId = null;

function showAuthForm(type) {
    document.getElementById('login-box').style.display = (type === 'login') ? 'block' : 'none';
    document.getElementById('signup-box').style.display = (type === 'signup') ? 'block' : 'none';
    document.getElementById('forgot-box').style.display = (type === 'forgot') ? 'block' : 'none';
    document.getElementById('otp-verify-section').style.display = 'none';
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

function signupUser() {
    const id = document.getElementById('uid').value.trim().toLowerCase().replace(/\s+/g, '_');
    const contact = document.getElementById('ucontact').value.trim().toLowerCase();
    const pass = document.getElementById('upass').value.trim();
    const pass2 = document.getElementById('upass2').value.trim();
    const name = document.getElementById('uname').value.trim();
    const age = document.getElementById('uage').value;
    const gender = document.getElementById('ugender').value;
    const btn = document.getElementById('go-btn');

    if (id.length < 3) { alert("कृपया किमान ३ अक्षरी युनिक ID निवडा!"); return; }
    if (!contact.includes("@")) { alert("कृपया वैध Email पत्ता टाका (उदा. name@gmail.com)!"); return; }
    if (pass.length < 4) { alert("कृपया किमान ४ अक्षरी पासवर्ड ठेवा!"); return; }
    if (pass !== pass2) { alert("दोन्ही पासवर्ड जुळत नाहीत!"); return; }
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
                id: id, contact: contact, password: pass, name: name, age: age, gender: gender,
                photo: myPhoto, isPrivate: false, followers: new Array(), requests: new Array(),
                likes: new Array(), posts: new Array(), notifs: new Array(), blocked: new Array(),
                lat: pos.coords.latitude, lon: pos.coords.longitude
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

function loginUser() {
    const userInput = document.getElementById('login-user').value.trim().toLowerCase().replace(/^@/, '');
    const passInput = document.getElementById('login-pass').value.trim();
    const btn = document.getElementById('login-btn');

    if (!userInput || !passInput) { alert("कृपया ID किंवा Email आणि पासवर्ड दोन्ही टाका!"); return; }

    btn.innerText = "लॉगिन होत आहे...";
    btn.disabled = true;

    db.collection("users").get().then(function(snap) {
        let foundUser = null;
        snap.forEach(function(d) {
            const u = d.data();
            if (u.id === userInput || u.contact === userInput) foundUser = u;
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
            me = foundUser;
            if (!me.blocked) me.blocked = new Array();
            localStorage.setItem("lf_uid", me.id);
            showHome();
        });
    });
}

function sendResetOtp() {
    const idInput = document.getElementById('fp-id').value.trim().toLowerCase().replace(/^@/, '');
    const emailInput = document.getElementById('fp-contact').value.trim().toLowerCase();
    const btn = document.getElementById('send-otp-btn');

    if (!idInput || !emailInput.includes("@")) { alert("कृपया तुमचा युनिक ID आणि नोंदणी केलेला Email टाका!"); return; }

    btn.innerText = "OTP पाठवत आहे...";
    btn.disabled = true;

    db.collection("users").doc(idInput).get().then(function(doc) {
        if (!doc.exists || doc.data().contact !== emailInput) {
            alert("हा ID किंवा Email जुळत नाही! बरोबर माहिती तपासा.");
            btn.innerText = "📩 Email वर OTP पाठवा";
            btn.disabled = false;
            return;
        }

        generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
        resetTargetId = idInput;

        emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
            to_email: emailInput,
            otp: generatedOtp
        }).then(function() {
            alert("✅ तुमच्या Email (" + emailInput + ") वर ६-अंकी OTP पाठवला आहे!");
            document.getElementById('otp-verify-section').style.display = 'block';
            btn.innerText = "🔄 पुन्हा OTP पाठवा";
            btn.disabled = false;
        }, function(err) {
            alert("Email पाठवताना त्रुटी आली: " + JSON.stringify(err));
            btn.innerText = "📩 Email वर OTP पाठवा";
            btn.disabled = false;
        });
    });
}

function verifyAndResetPassword() {
    const userOtp = document.getElementById('fp-otp-input').value.trim();
    const newPass = document.getElementById('fp-newpass').value.trim();
    const newPass2 = document.getElementById('fp-newpass2').value.trim();

    if (userOtp !== generatedOtp) { alert("❌ चुकीचा OTP! तुमच्या Email मधील ६-अंकी नंबर तपासा."); return; }
    if (newPass.length < 4 || newPass !== newPass2) { alert("कृपया किमान ४ अक्षरी पासवर्ड टाका आणि दोन्ही बॉक्समध्ये एकच पासवर्ड लिहा."); return; }

    db.collection("users").doc(resetTargetId).update({ password: newPass }).then(function() {
        alert("🎉 पासवर्ड यशस्वीरीत्या बदलला आहे! आता नवीन पासवर्डने लॉगिन करा.");
        generatedOtp = null;
        showAuthForm('login');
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
