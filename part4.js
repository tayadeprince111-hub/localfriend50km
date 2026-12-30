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
    if (b.length === 0) { box.innerHTML = "कोणीही ब्लॉक नाही"; return; }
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
            tm.textContent = m.t ? m.t.toDate().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : "आत्ताच";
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
    const inp = document.getElementById('chat-pic');
    const f = inp.files.item(0);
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
const servers = { iceServers: [{ urls: "stun:stun.l.google" + ".com:19302" }] };

async function videoCall() {
    const room = [me.id, friend.id].sort().join("_");
    document.getElementById('call-box').style.display = 'block';
    document.getElementById('call-status').innerText = "📹 कॅमेरा चालू होत आहे...";
    try {
        localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        document.getElementById('local-video').srcObject = localStream;
    } catch (e) { alert("कृपया Camera आणि Microphone ला Allow करा!"); endVideoCall(); return; }
    pc = new RTCPeerConnection(servers);
    localStream.getTracks().forEach(t => pc.addTrack(t, localStream));
    pc.ontrack = (e) => {
        document.getElementById('remote-video').srcObject = e.streams.item(0);
        document.getElementById('call-status').innerText = "🟢 व्हिडिओ कॉल सुरू आहे";
    };
    const callDoc = db.collection('calls').doc(room);
    const offerCand = callDoc.collection('offerCandidates');
    const ansCand = callDoc.collection('answerCandidates');
    const docSnap = await callDoc.get();
    if (!docSnap.exists || !docSnap.data().offer) {
        document.getElementById('call-status').innerText = "🔔 कॉल लावला आहे...";
        pc.onicecandidate = (e) => { if (e.candidate) offerCand.add(e.candidate.toJSON()); };
        const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
        await callDoc.set({ offer: { sdp: offer.sdp, type: offer.type } });
        callUnsub = callDoc.onSnapshot(async (s) => { const d = s.data(); if (!pc.currentRemoteDescription && d && d.answer) await pc.setRemoteDescription(new RTCSessionDescription(d.answer)); });
        ansCand.onSnapshot((s) => { s.docChanges().forEach((c) => { if (c.type === 'added') pc.addIceCandidate(new RTCIceCandidate(c.doc.data())); }); });
    } else {
        document.getElementById('call-status').innerText = "🟢 कॉल जोडला जात आहे...";
        pc.onicecandidate = (e) => { if (e.candidate) ansCand.add(e.candidate.toJSON()); };
        await pc.setRemoteDescription(new RTCSessionDescription(docSnap.data().offer));
        const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
        await callDoc.update({ answer: { type: ans.type, sdp: ans.sdp } });
        offerCand.onSnapshot((s) => { s.docChanges().forEach((c) => { if (c.type === 'added') pc.addIceCandidate(new RTCIceCandidate(c.doc.data())); }); });
    }
}

async function endVideoCall() {
    if (localStream) { localStream.getTracks().forEach(t => t.stop()); localStream = null; }
    if (pc) { pc.close(); pc = null; }
    if (callUnsub) { callUnsub(); callUnsub = null; }
    if (me && friend) await db.collection('calls').doc([me.id, friend.id].sort().join("_")).delete().catch(() => {});
    document.getElementById('remote-video').srcObject = null;
    document.getElementById('local-video').srcObject = null;
    document.getElementById('call-box').style.display = 'none';
}

function goBack() {
    document.getElementById('s3').style.display = 'none';
    document.getElementById('s2').style.display = 'block';
}
