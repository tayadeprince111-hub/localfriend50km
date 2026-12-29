const cfg = {
    apiKey: "AIzaSyA_HqMMIeSMLhR09K4WxgcoSrDf5ZmUJM",
    authDomain: "https://firebaseapp.com",
    projectId: "friendapp-97cbe",
    storageBucket: "friendapp-97cbe.firebasestorage.app",
    messagingSenderId: "975398722589",
    appId: "1:975398722589:web:14acdb19570a82d818faf4"
};
firebase.initializeApp(cfg);
const db = firebase.firestore();

let me = null;
let friend = null;
let all = new Array();
let myPhoto = "";

function picUrl(u) {
    if (u && u.photo && u.photo.length > 20) return u.photo;
    return "https://ui-avatars.com" + encodeURIComponent(u.name || "U");
}

function loadPic() {
    const f = document.getElementById('p-file').files[0];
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
    btn.innerText = "थांबा, लोकेशन घेत आहे...";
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
                ref.update({ lat: me.lat, lon: me.lon, photo: me.photo || "" }).then(showHome);
            } else {
                me = { id: id, name: name, age: age, gender: gender, photo: myPhoto, blocked: new Array(), lat: pos.coords.latitude, lon: pos.coords.longitude };
                ref.set(me).then(showHome);
            }
        });
    }, function() {
        alert("कृपया ब्राउझरमध्ये Location Allow करा!");
        btn.innerText = "सुरू करा (लोकेशन Allow करा)";
        btn.disabled = false;
    });
}

function showHome() {
    document.getElementById('s1').style.display = 'none';
    document.getElementById('s2').style.display = 'block';
    document.getElementById('my-tag').innerText = "@" + me.id;
    document.getElementById('my-pic').src = picUrl(me);
    watchUsers();
}

function distKm(lat1, lon1, lat2, lon2) {
    const R = 6371, p = Math.PI / 180;
    const a = 0.5 - Math.cos((lat2 - lat1) * p)/2 + Math.cos(lat1 * p) * Math.cos(lat2 * p) * (1 - Math.cos((lon2 - lon1) * p))/2;
    return 2 * R * Math.asin(Math.sqrt(a));
}

function makeUserCard(u, extraText, bgColor) {
    const card = document.createElement('div');
    card.className = 'card';
    if (bgColor) card.style.background = bgColor;

    const left = document.createElement('div');
    left.className = 'row';

    const img = document.createElement('img');
    img.className = 'avatar';
    img.src = picUrl(u);

    const info = document.createElement('div');
    const title = document.createElement('b');
    title.textContent = u.name + " (@" + u.id + ")";
    const br = document.createElement('br');
    const sub = document.createElement('small');
    sub.textContent = extraText;

    info.appendChild(title);
    info.appendChild(br);
    info.appendChild(sub);
    left.appendChild(img);
    left.appendChild(info);

    const btn = document.createElement('button');
    btn.textContent = "चॅट";
    btn.onclick = function() { openChat(u); };

    card.appendChild(left);
    card.appendChild(btn);
    return card;
}

function watchUsers() {
    db.collection("users").onSnapshot(function(snap) {
        all = new Array();
        snap.forEach(function(d) {
            const u = d.data();
            all.push(u);
            if (u.id === me.id) me = u;
        });
        renderList();
        renderBlocked();
    });
}

function renderList() {
    const div = document.getElementById('list');
    div.innerHTML = "";
    const myB = me.blocked || new Array();
    let n = 0;
    all.forEach(function(u) {
        const uB = u.blocked || new Array();
        if (u.id !== me.id && !myB.includes(u.id) && !uB.includes(me.id)) {
            const km = distKm(me.lat, me.lon, u.lat, u.lon);
            if (km <= 50) {
                n++;
                div.appendChild(makeUserCard(u, u.gender + ", " + u.age + " • " + km.toFixed(1) + " किमी", ""));
            }
        }
    });
    if (n === 0) div.textContent = "सध्या ५० किमी मध्ये कोणी नाही. वरून ID/नावाने शोधा.";
}

function findUser() {
    const q = document.getElementById('q').value.trim().toLowerCase().replace(/^@/, '');
    const res = document.getElementById('q-res');
    res.innerHTML = "";
    if (!q) return;
    const myB = me.blocked || new Array();
    all.forEach(function(u) {
        const uB = u.blocked || new Array();
        if (u.id !== me.id && !myB.includes(u.id) && !uB.includes(me.id)) {
            if (u.id.includes(q) || u.name.toLowerCase().includes(q)) {
                res.appendChild(makeUserCard(u, u.gender + ", वय: " + u.age, "#f3e8ff"));
            }
        }
    });
}

function blockNow() {
    if (!confirm(friend.name + " ला ब्लॉक करायचे?")) return;
    const b = me.blocked || new Array();
    b.push(friend.id);
    db.collection("users").doc(me.id).update({ blocked: b }).then(goBack);
}

function unblock(id) {
    const b = (me.blocked || new Array()).filter(function(x) { return x !== id; });
    db.collection("users").doc(me.id).update({ blocked: b });
}

function toggleBlockBox() {
    const b = document.getElementById('blk-box');
    b.style.display = b.style.display === 'none' ? 'block' : 'none';
}

function renderBlocked() {
    const box = document.getElementById('blk-box');
    box.innerHTML = "";
    const b = me.blocked || new Array();
    if (b.length === 0) {
        box.textContent = "कोणीही ब्लॉक नाही";
        return;
    }
    b.forEach(function(id) {
        const row = document.createElement('div');
        row.className = 'row';
        const span = document.createElement('span');
        span.textContent = "@" + id;
        const btn = document.createElement('button');
        btn.textContent = "अनब्लॉक";
        btn.style.cssText = "width:auto; padding:4px 8px; font-size:11px; background:#28a745;";
        btn.onclick = function() { unblock(id); };
        row.appendChild(span);
        row.appendChild(btn);
        box.appendChild(row);
    });
}

function openChat(u) {
    friend = u;
    document.getElementById('s2').style.display = 'none';
    document.getElementById('s3').style.display = 'block';
    document.getElementById('f-name').innerText = u.name;
    document.getElementById('f-id').innerText = "@" + u.id;
    document.getElementById('f-pic').src = picUrl(u);

    const cid = [me.id, u.id].sort().join("_");
    db.collection("chats").doc(cid).collection("messages").orderBy("t").onSnapshot(function(snap) {
        const box = document.getElementById('msgs');
        box.innerHTML = "";
        snap.forEach(function(d) {
            const m = d.data();
            const div = document.createElement('div');
            div.className = "m " + (m.s === me.id ? "me" : "other");
            if (m.img) {
                const im = document.createElement('img');
                im.src = m.img;
                div.appendChild(im);
            } else {
                div.textContent = m.txt;
            }
            box.appendChild(div);
        });
        box.scrollTop = box.scrollHeight;
    });
}

function sendTxt(imgData) {
    const inp = document.getElementById('txt');
    if (!inp.value.trim() && !imgData) return;
    const cid = [me.id, friend.id].sort().join("_");
    db.collection("chats").doc(cid).collection("messages").add({
        s: me.id, txt: inp.value, img: imgData || "", t: firebase.firestore.FieldValue.serverTimestamp()
    });
    inp.value = "";
}

function sendPic() {
    const f = document.getElementById('chat-pic').files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            const c = document.createElement('canvas');
            const w = 400, h = img.height * (w / img.width);
            c.width = w; c.height = h;
            c.getContext('2d').drawImage(img, 0, 0, w, h);
            sendTxt(c.toDataURL('image/jpeg', 0.6));
        };
        img.src = e.target.result;
    };
    r.readAsDataURL(f);
}

function videoCall() {
    const room = "LocalFriend50km_" + [me.id, friend.id].sort().join("_");
    const box = document.getElementById('call-box');
    const frame = document.getElementById('jitsi-frame');
    box.style.display = 'block';
    
    const domain = "https://meet." + "jit.si/";
    const fullUrl = domain + room + "#config.prejoinPageEnabled=false&config.startWithAudioMuted=false&config.startWithVideoMuted=false";
    
    frame.innerHTML = '<iframe src="' + fullUrl + '" allow="camera; microphone; fullscreen; display-capture; autoplay" style="width:100%; height:100%; border:none;"></iframe>';
}

function endVideoCall() {
    document.getElementById('jitsi-frame').innerHTML = "";
    document.getElementById('call-box').style.display = 'none';
}

function goBack() {
    document.getElementById('s3').style.display = 'none';

