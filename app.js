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
                me = { id: id, name: name, age: age, gender: gender, photo: myPhoto, isPrivate: false, followers: new Array(), requests: new Array(), blocked: new Array(), lat: pos.coords.latitude, lon: pos.coords.longitude };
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
    document.getElementById('prof-pic').src = picUrl(me);
    document.getElementById('prof-name').innerText = me.name;
    document.getElementById('prof-id').innerText = "@" + me.id;
    document.getElementById('prof-details').innerText = me.gender + " • वय: " + me.age;
    updatePrivacyUI();
    watchUsers();
}

function toggleSettingsPanel() {
    const p = document.getElementById('settings-panel');
    p.style.display = p.style.display === 'none' ? 'block' : 'none';
}

function togglePrivacy() {
    const isPriv = document.getElementById('private-toggle').checked;
    me.isPrivate = isPriv;
    db.collection("users").doc(me.id).update({ isPrivate: isPriv }).then(updatePrivacyUI);
}

function updatePrivacyUI() {
    const isPriv = me.isPrivate === true;
    const chk = document.getElementById('private-toggle');
    const badge = document.getElementById('privacy-badge');
    if (chk) chk.checked = isPriv;
    if (badge) {
        badge.innerText = isPriv ? "🔒 Private Account" : "🌍 Public Account";
        badge.style.background = isPriv ? "#7f1d1d" : "#1e3a8a";
        badge.style.color = isPriv ? "#fca5a5" : "#93c5fd";
    }
}

function switchTab(tabName) {
    document.getElementById('tab-nearby').style.display = tabName === 'nearby' ? 'block' : 'none';
    document.getElementById('tab-search').style.display = tabName === 'search' ? 'block' : 'none';
    document.getElementById('tab-profile').style.display = tabName === 'profile' ? 'block' : 'none';
    document.getElementById('nav-nearby').className = 'nav-item' + (tabName === 'nearby' ? ' active' : '');
    document.getElementById('nav-search').className = 'nav-item' + (tabName === 'search' ? ' active' : '');
    document.getElementById('nav-profile').className = 'nav-item' + (tabName === 'profile' ? ' active' : '');
}

function logoutNow() {
    localStorage.removeItem("lf_uid");
    location.reload();
}
function distKm(lat1, lon1, lat2, lon2) {
    const R = 6371, p = Math.PI / 180;
    const a = 0.5 - Math.cos((lat2 - lat1) * p)/2 + Math.cos(lat1 * p) * Math.cos(lat2 * p) * (1 - Math.cos((lon2 - lon1) * p))/2;
    return 2 * R * Math.asin(Math.sqrt(a));
}

function makeUserCard(u, extraText) {
    const card = document.createElement('div');
    card.className = 'user-card';
    const left = document.createElement('div');
    left.className = 'row';
    const img = document.createElement('img');
    img.className = 'avatar';
    img.src = picUrl(u);
    const isFriend = (u.followers || new Array()).includes(me.id);
    if (u.isPrivate && !isFriend) img.style.filter = "blur(3px)";

    const info = document.createElement('div');
    const title = document.createElement('b');
    title.style.color = "#fff";
    title.textContent = u.name + (u.isPrivate ? " 🔒" : "");
    const idSpan = document.createElement('small');
    idSpan.style.color = "#38bdf8";
    idSpan.textContent = " @" + u.id;
    const sub = document.createElement('small');
    sub.style.color = "#94a3b8";
    sub.textContent = (u.isPrivate && !isFriend) ? "Private Account • प्रोफाइल पहा" : extraText;
    info.appendChild(title); info.appendChild(idSpan); info.appendChild(document.createElement('br')); info.appendChild(sub);
    left.appendChild(img); left.appendChild(info);

    const btn = document.createElement('button');
    btn.className = 'chat-open-btn';
    btn.textContent = "प्रोफाइल पहा";
    btn.onclick = function() { viewUserProfile(u); };
    card.appendChild(left); card.appendChild(btn);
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
        updatePrivacyUI();
        renderList();
        renderBlocked();
        renderRequests();
        if (viewedUser && document.getElementById('s-view-profile').style.display === 'block') {
            const updatedV = all.find(function(x) { return x.id === viewedUser.id; });
            if (updatedV) viewUserProfile(updatedV);
        }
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
                div.appendChild(makeUserCard(u, u.gender + ", " + u.age + " • " + km.toFixed(1) + " किमी दूर"));
            }
        }
    });
    if (n === 0) div.innerHTML = "<p style='color:#94a3b8; font-size:14px;'>सध्या ५० किमी परिसरात कोणी नाही. खालच्या 'शोधा' टॅबमधून मित्र शोधा.</p>";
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
                res.appendChild(makeUserCard(u, u.gender + ", वय: " + u.age));
            }
        }
    });
}

function viewUserProfile(u) {
    viewedUser = u;
    document.getElementById('s2').style.display = 'none';
    document.getElementById('s-view-profile').style.display = 'block';
    document.getElementById('vp-header-id').innerText = "@" + u.id;
    document.getElementById('vp-name').innerText = u.name;
    document.getElementById('vp-id').innerText = "@" + u.id;
    const picEl = document.getElementById('vp-pic');
    picEl.src = picUrl(u);

    const followers = u.followers || new Array();
    const requests = u.requests || new Array();
    const hasAccess = !u.isPrivate || followers.includes(me.id);

    if (hasAccess) {
        picEl.style.filter = "none";
        document.getElementById('vp-locked-box').style.display = 'none';
        document.getElementById('vp-unlocked-box').style.display = 'block';
        const km = distKm(me.lat, me.lon, u.lat, u.lon);
        document.getElementById('vp-details').innerText = u.gender + " • वय: " + u.age + " • अंतर: " + km.toFixed(1) + " किमी";
    } else {
        picEl.style.filter = "blur(6px)";
        document.getElementById('vp-unlocked-box').style.display = 'none';
        document.getElementById('vp-locked-box').style.display = 'block';
        const reqBtn = document.getElementById('req-action-btn');
        if (requests.includes(me.id)) {
            reqBtn.innerText = "⏳ विनंती पाठवली आहे (Requested)";
            reqBtn.disabled = true;
            reqBtn.style.background = "#475569";
        } else {
            reqBtn.innerText = "➕ Follow Request पाठवा";
            reqBtn.disabled = false;
            reqBtn.style.background = "#2563eb";
        }
    }
}

function sendFollowRequest() {
    if (!viewedUser) return;
    const reqs = viewedUser.requests || new Array();
    if (!reqs.includes(me.id)) {
        reqs.push(me.id);
        db.collection("users").doc(viewedUser.id).update({ requests: reqs });
    }
}

function acceptRequest(senderId) {
    const newReqs = (me.requests || new Array()).filter(function(x) { return x !== senderId; });
    const newFollowers = me.followers || new Array();
    if (!newFollowers.includes(senderId)) newFollowers.push(senderId);
    db.collection("users").doc(me.id).update({ requests: newReqs, followers: newFollowers });
}

function rejectRequest(senderId) {
    const newReqs = (me.requests || new Array()).filter(function(x) { return x !== senderId; });
    db.collection("users").doc(me.id).update({ requests: newReqs });
}

function renderRequests() {
    const box = document.getElementById('requests-box');
    if (!box) return;
    const reqs = me.requests || new Array();
    if (reqs.length === 0) { box.innerHTML = "<small style='color:#94a3b8;'>कोणतीही नवीन विनंती नाही</small>"; return; }
    box.innerHTML = "";
    reqs.forEach(function(rId) {
        const row = document.createElement('div');
        row.className = 'row';
        row.style.justifyContent = 'space-between';
        row.style.marginBottom = '6px';
        const span = document.createElement('span');
        span.textContent = "@" + rId;
        span.style.color = "#fff";
        const btns = document.createElement('div');
        btns.className = 'row';
        const acc = document.createElement('button');
        acc.textContent = "✓ स्वीकार करा";
        acc.style.cssText = "padding:5px 10px; font-size:12px; background:#16a34a;";
        acc.onclick = function() { acceptRequest(rId); };
        const rej = document.createElement('button');
        rej.textContent = "✕";
        rej.style.cssText = "padding:5px 8px; font-size:12px; background:#dc2626;";
        rej.onclick = function() { rejectRequest(rId); };
        btns.appendChild(acc); btns.appendChild(rej);
        row.appendChild(span); row.appendChild(btns);
        box.appendChild(row);
    });
}

function closeProfileView() {
    document.getElementById('s-view-profile').style.display = 'none';
    document.getElementById('s2').style.display = 'block';
}

function proceedToChat() {
    document.getElementById('s-view-profile').style.display = 'none';
    openChat(viewedUser);
}

function proceedToCall() {
    document.getElementById('s-view-profile').style.display = 'none';
    openChat(viewedUser);
    videoCall();
}

function blockFromProfile() {
    friend = viewedUser;
    blockNow();
    closeProfileView();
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

function renderBlocked() {
    const box = document.getElementById('blk-box');
    box.innerHTML = "";
    const b = me.blocked || new Array();
    if (b.length === 0) { box.innerHTML = "<small style='color:#94a3b8;'>कोणीही ब्लॉक नाही</small>"; return; }
    b.forEach(function(id) {
        const row = document.createElement('div');
        row.className = 'row';
        row.style.justifyContent = 'space-between';
        row.style.marginBottom = '6px';
        const span = document.createElement('span');
        span.textContent = "@" + id;
        const btn = document.createElement('button');
        btn.textContent = "अनब्लॉक";
        btn.style.cssText = "padding:4px 10px; font-size:12px; background:#16a34a;";
        btn.onclick = function() { unblock(id); };
        row.appendChild(span); row.appendChild(btn);
        box.appendChild(row);
    });
}

function formatTime(ts) {
    if (!ts) return "आत्ताच";
    return ts.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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
