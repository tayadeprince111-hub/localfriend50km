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

let me = null, friend = null, all = new Array(), myPhoto = "";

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
                me = { id: id, name: name, age: age, gender: gender, photo: myPhoto, blocked: new Array(), lat: pos.coords.latitude, lon: pos.coords.longitude };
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
    watchUsers();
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
    const info = document.createElement('div');
    const title = document.createElement('b');
    title.style.color = "#fff";
    title.textContent = u.name;
    const idSpan = document.createElement('small');
    idSpan.style.color = "#38bdf8";
    idSpan.textContent = " @" + u.id;
    const sub = document.createElement('small');
    sub.style.color = "#94a3b8";
    sub.textContent = extraText;
    info.appendChild(title); info.appendChild(idSpan); info.appendChild(document.createElement('br')); info.appendChild(sub);
    left.appendChild(img); left.appendChild(info);
    const btn = document.createElement('button');
    btn.className = 'chat-open-btn';
    btn.textContent = "बोलवा 💬";
    btn.onclick = function() { openChat(u); };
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
    const d = ts.toDate();
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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
            if (m.img) { const im = document.createElement('img'); im.src = m.img; div.appendChild(im); }
            else { const p = document.createElement('span'); p.textContent = m.txt; div.appendChild(p); }
            const tm = document.createElement('span');
            tm.className = 'msg-time';
            tm.textContent = formatTime(m.t);
            div.appendChild(tm);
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

let pc = null, localStream = null, callUnsub = null;
const stunUrl = "stun:stun.l.google" + ".com:19302";
const servers = { iceServers: [{ urls: stunUrl }] };

async function videoCall() {
    const room = [me.id, friend.id].sort().join("_");
    document.getElementById('call-box').style.display = 'block';
    document.getElementById('call-status').innerText = "📹 कॅमेरा चालू होत आहे...";
    try {
        localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        document.getElementById('local-video').srcObject = localStream;
    } catch (e) {
        alert("कृपया Camera आणि Microphone ला Allow करा!");
        endVideoCall();
        return;
    }
    pc = new RTCPeerConnection(servers);
    localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
    pc.ontrack = (event) => {
        document.getElementById('remote-video').srcObject = event.streams[0];
        document.getElementById('call-status').innerText = "🟢 व्हिडिओ कॉल सुरू आहे";
    };
    const callDoc = db.collection('calls').doc(room);
    const offerCandidates = callDoc.collection('offerCandidates');
    const answerCandidates = callDoc.collection('answerCandidates');
    const docSnap = await callDoc.get();
    if (!docSnap.exists || !docSnap.data().offer) {
        document.getElementById('call-status').innerText = "🔔 कॉल लावला आहे, मित्र येण्याची वाट पाहत आहे...";
        pc.onicecandidate = (e) => { if (e.candidate) offerCandidates.add(e.candidate.toJSON()); };
        const offerDesc = await pc.createOffer();
        await pc.setLocalDescription(offerDesc);
        await callDoc.set({ offer: { sdp: offerDesc.sdp, type: offerDesc.type } });
        callUnsub = callDoc.onSnapshot(async (snap) => {
            const data = snap.data();
            if (!pc.currentRemoteDescription && data && data.answer) {
                await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
            }
        });
        answerCandidates.onSnapshot((snap) => {
            snap.docChanges().forEach((c) => {
                if (c.type === 'added') pc.addIceCandidate(new RTCIceCandidate(c.doc.data()));
            });
        });
    } else {
        document.getElementById('call-status').innerText = "🟢 कॉल जोडला जात आहे...";
        pc.onicecandidate = (e) => { if (e.candidate) answerCandidates.add(e.candidate.toJSON()); };
        const offer = docSnap.data().offer;
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answerDesc = await pc.createAnswer();
        await pc.setLocalDescription(answerDesc);
        await callDoc.update({ answer: { type: answerDesc.type, sdp: answerDesc.sdp } });
        offerCandidates.onSnapshot((snap) => {
            snap.docChanges().forEach((c) => {
                if (c.type === 'added') pc.addIceCandidate(new RTCIceCandidate(c.doc.data()));
            });
        });
    }
}

async function endVideoCall() {
    if (localStream) { localStream.getTracks().forEach(t => t.stop()); localStream = null; }
    if (pc) { pc.close(); pc = null; }
    if (callUnsub) { callUnsub(); callUnsub = null; }
    if (me && friend) {
        const room = [me.id, friend.id].sort().join("_");
        await db.collection('calls').doc(room).delete().catch(() => {});
    }
    document.getElementById('remote-video').srcObject = null;
    document.getElementById('local-video').srcObject = null;
    document.getElementById('call-box').style.display = 'none';
}

function goBack() {
    document.getElementById('s3').style.display = 'none';
    document.getElementById('s2').style.display = 'block';
}

