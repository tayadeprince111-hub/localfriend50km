function proceedToCall() {
    document.getElementById('s-view-profile').style.display = 'none';
    openChat(viewedUser);
    startCall('video');
}

function proceedToAudioCall() {
    document.getElementById('s-view-profile').style.display = 'none';
    openChat(viewedUser);
    startCall('audio');
}

function videoCall() { startCall('video'); }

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

function clearUnreadFrom(senderId) {
    if (!me) return;
    const list = (me.unreadFrom || new Array()).filter(function(x) { return x !== senderId; });
    me.unreadFrom = list;
    db.collection("users").doc(me.id).update({ unreadFrom: list }).catch(function(){});
}

function markUnreadForFriend(targetId) {
    const ref = db.collection("users").doc(targetId);
    ref.get().then(function(doc) {
        if (doc.exists) {
            const list = doc.data().unreadFrom || new Array();
            if (!list.includes(me.id)) {
                list.push(me.id);
                ref.update({ unreadFrom: list });
            }
        }
    });
}

const emojiList = ["😀","😂","😍","🥰","😘","😎","🥳","🤩","😇","🥺","😭","😡","👍","👎","🙏","❤️","💔","🔥","✨","🎉","🌹","🤝","👌","✌️","🤗","🤔","😴","🤣","😊","🙌"];

function toggleEmojiPicker() {
    const box = document.getElementById('emoji-box');
    if (box.style.display === 'flex') { box.style.display = 'none'; return; }
    box.innerHTML = "";
    emojiList.forEach(function(em) {
        const btn = document.createElement('span');
        btn.textContent = em;
        btn.style.cssText = "font-size:22px; cursor:pointer; padding:4px;";
        btn.onclick = function() {
            const inp = document.getElementById('txt');
            inp.value += em;
            inp.focus();
        };
        box.appendChild(btn);
    });
    box.style.display = 'flex';
}

let toastTimer = null;
function showIncomingToast(senderUser, msgPreview) {
    const toast = document.getElementById('msg-toast');
    if (!toast) return;
    document.getElementById('toast-sender').innerText = "💬 " + senderUser.name + " (@" + senderUser.id + ")";
    document.getElementById('toast-text').innerText = msgPreview;
    toast.style.display = 'flex';
    toast.onclick = function() {
        toast.style.display = 'none';
        clearUnreadFrom(senderUser.id);
        openChat(senderUser);
    };
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function() { toast.style.display = 'none'; }, 5000);
}

let msgListenerStarted = false;
function listenAllIncomingMessages() {
    if (msgListenerStarted || !me) return;
    msgListenerStarted = true;
    const startTime = Date.now();

    db.collection("alerts").doc(me.id).onSnapshot(function(doc) {
        if (!doc.exists) return;
        const data = doc.data();
        if (data && data.time && data.time > startTime && data.fromId !== me.id) {
            const senderObj = all.find(function(u) { return u.id === data.fromId; }) || { id: data.fromId, name: data.fromName || data.fromId };
            
            if (data.callMode === 'ended') {
                const modal = document.getElementById('incoming-call-modal');
                if (modal) modal.style.display = 'none';
                closeCallUIOnly();
                return;
            }

            if (data.callMode) {
                const modal = document.getElementById('incoming-call-modal');
                document.getElementById('inc-call-pic').src = picUrl(senderObj);
                document.getElementById('inc-call-name').innerText = senderObj.name + " (@" + senderObj.id + ")";
                document.getElementById('inc-call-type').innerText = data.callMode === 'video' ? "📹 व्हिडिओ कॉल येत आहे..." : "📞 ऑडिओ कॉल येत आहे...";
                modal.style.display = 'flex';

                document.getElementById('inc-accept-btn').onclick = function() {
                    modal.style.display = 'none';
                    openChat(senderObj);
                    answerIncomingCall(data.callMode);
                };
                document.getElementById('inc-reject-btn').onclick = function() {
                    modal.style.display = 'none';
                    db.collection('calls').doc([me.id, senderObj.id].sort().join("_")).delete().catch(function(){});
                    db.collection("alerts").doc(senderObj.id).set({ fromId: me.id, callMode: 'ended', time: Date.now() });
                };
            } else {
                const isChatOpen = (document.getElementById('s3').style.display === 'block' && friend && friend.id === data.fromId);
                if (isChatOpen) {
                    clearUnreadFrom(data.fromId);
                } else {
                    showIncomingToast(senderObj, data.text);
                }
            }
        }
    });
}
let chatUnsub = null;

function openChat(u) {
    friend = u;
    clearUnreadFrom(u.id);
    document.getElementById('s2').style.display = 'none';
    document.getElementById('s3').style.display = 'block';
    document.getElementById('emoji-box').style.display = 'none';
    document.getElementById('f-name').innerText = u.name;
    document.getElementById('f-id').innerText = "@" + u.id;
    document.getElementById('f-pic').src = picUrl(u);
    
    if (chatUnsub) chatUnsub();
    const cid = [me.id, u.id].sort().join("_");
    
    chatUnsub = db.collection("chats").doc(cid).collection("messages").onSnapshot(function(snap) {
        const box = document.getElementById('msgs');
        if (!box) return;
        box.innerHTML = "";
        let list = new Array();
        snap.forEach(function(d) { list.push(d.data()); });
        list.sort(function(a, b) { return (a.ts || 0) - (b.ts || 0); });

        list.forEach(function(m) {
            const div = document.createElement('div');
            div.className = "m " + (m.s === me.id ? "me" : "other");
            if (m.img) {
                const im = document.createElement('img');
                im.src = m.img;
                div.appendChild(im);
            } else {
                const p = document.createElement('span');
                p.textContent = m.txt;
                div.appendChild(p);
            }
            const tm = document.createElement('span');
            tm.className = 'msg-time';
            tm.textContent = m.timeStr || "आत्ताच";
            div.appendChild(tm);
            box.appendChild(div);
        });
        box.scrollTop = box.scrollHeight;
    });
}

function sendTxt(imgData) {
    const inp = document.getElementById('txt');
    const textVal = inp.value.trim();
    if (!textVal && !imgData) return;
    if (!me || !friend) return;

    document.getElementById('emoji-box').style.display = 'none';
    const cid = [me.id, friend.id].sort().join("_");
    const nowTime = new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

    db.collection("chats").doc(cid).collection("messages").add({
        s: me.id,
        txt: textVal,
        img: imgData || "",
        ts: Date.now(),
        timeStr: nowTime
    });

    markUnreadForFriend(friend.id);

    db.collection("alerts").doc(friend.id).set({
        fromId: me.id,
        fromName: me.name,
        callMode: "",
        text: imgData ? "📷 फोटो पाठवला आहे" : textVal,
        time: Date.now()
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
            const w = 300, h = img.height * (w / img.width);
            c.width = w; c.height = h;
            c.getContext('2d').drawImage(img, 0, 0, w, h);
            sendTxt(c.toDataURL('image/jpeg', 0.5));
            inp.value = "";
        };
        img.src = e.target.result;
    };
    r.readAsDataURL(f);
}

// तरंगता (Floating) आणि बोटाने/माऊसने सरकवता येणारा (Draggable) कॉल बॉक्स
let isCallMinimized = false;
let dragInitialized = false;

function toggleInCallChat() {
    const callBox = document.getElementById('call-box');
    const localVid = document.getElementById('local-video');
    const header = callBox.querySelector('.call-header');
    const chatBtn = header.querySelector('.icon-btn');

    if (!isCallMinimized) {
        // लहान तरंगत्या कोपऱ्यातील बॉक्समध्ये रूपांतर करणे
        isCallMinimized = true;
        callBox.style.width = "145px";
        callBox.style.height = "210px";
        callBox.style.top = "75px";
        callBox.style.left = "auto";
        callBox.style.right = "12px";
        callBox.style.borderRadius = "14px";
        callBox.style.border = "2px solid #38bdf8";
        callBox.style.boxShadow = "0 10px 25px rgba(0,0,0,0.8)";
        callBox.style.overflow = "hidden";
        callBox.style.zIndex = "2500";

        if (localVid) localVid.style.display = "none";
        if (chatBtn) chatBtn.innerText = "⛶ मोठे";
        document.getElementById('call-peer-title').style.fontSize = "11px";
        document.getElementById('call-status').style.display = "none";

        if (!dragInitialized) {
            makeCallBoxDraggable(callBox);
            dragInitialized = true;
        }
    } else {
        // पुन्हा पूर्ण स्क्रीनवर मोठे करणे
        restoreFullCallBox();
    }
}

function restoreFullCallBox() {
    const callBox = document.getElementById('call-box');
    const localVid = document.getElementById('local-video');
    const header = callBox.querySelector('.call-header');
    const chatBtn = header.querySelector('.icon-btn');

    isCallMinimized = false;
    callBox.style.width = "100vw";
    callBox.style.height = "100vh";
    callBox.style.top = "0px";
    callBox.style.left = "0px";
    callBox.style.right = "auto";
    callBox.style.borderRadius = "0px";
    callBox.style.border = "none";

    const audioUi = document.getElementById('audio-only-ui');
    if (localVid && audioUi && audioUi.style.display === 'none') localVid.style.display = "block";
    if (chatBtn) chatBtn.innerText = "💬 चॅट";
    document.getElementById('call-peer-title').style.fontSize = "14px";
    document.getElementById('call-status').style.display = "inline";
}

function makeCallBoxDraggable(el) {
    let startX = 0, startY = 0, initLeft = 0, initTop = 0, dragging = false;

    function onStart(clientX, clientY) {
        if (!isCallMinimized) return;
        dragging = true;
        const rect = el.getBoundingClientRect();
        initLeft = rect.left;
        initTop = rect.top;
        startX = clientX;
        startY = clientY;
        el.style.right = "auto";
        el.style.left = initLeft + "px";
        el.style.top = initTop + "px";
    }

    function onMove(clientX, clientY) {
        if (!dragging || !isCallMinimized) return;
        let newLeft = initLeft + (clientX - startX);
        let newTop = initTop + (clientY - startY);
        newLeft = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, newLeft));
        newTop = Math.max(0, Math.min(window.innerHeight - el.offsetHeight, newTop));
        el.style.left = newLeft + "px";
        el.style.top = newTop + "px";
    }

    function onEnd() { dragging = false; }

    el.addEventListener('touchstart', function(e) {
        if (e.target.tagName === 'BUTTON') return;
        onStart(e.touches.item(0).clientX, e.touches.item(0).clientY);
    }, { passive: true });

    window.addEventListener('touchmove', function(e) {
        if (dragging) onMove(e.touches.item(0).clientX, e.touches.item(0).clientY);
    }, { passive: true });

    window.addEventListener('touchend', onEnd);

    el.addEventListener('mousedown', function(e) {
        if (e.target.tagName === 'BUTTON') return;
        onStart(e.clientX, e.clientY);
    });
    window.addEventListener('mousemove', function(e) { if (dragging) onMove(e.clientX, e.clientY); });
    window.addEventListener('mouseup', onEnd);
}
let pc = null, localStream = null, remoteStreamObj = null, callUnsub = null, candUnsub = null;
const servers = {
    iceServers: [
        { urls: "stun:stun.l.google" + ".com:19302" },
        { urls: "stun:stun1.l.google" + ".com:19302" },
        {
            urls: "turn:a.relay.metered" + ".ca:80",
            username: "e8dd65b92f6dde540328311b",
            credential: "uWdWNmkhvyqTEAcO"
        },
        {
            urls: "turn:a.relay.metered" + ".ca:443",
            username: "e8dd65b92f6dde540328311b",
            credential: "uWdWNmkhvyqTEAcO"
        }
    ],
    iceCandidatePoolSize: 10
};

async function setupMediaAndPeer(isVideo) {
    restoreFullCallBox();
    document.getElementById('call-box').style.display = 'block';
    const titleEl = document.getElementById('call-peer-title');
    if (titleEl) titleEl.innerText = (isVideo ? "📹 " : "📞 ") + friend.name;

    const remoteVid = document.getElementById('remote-video');
    const localVid = document.getElementById('local-video');
    const remoteAud = document.getElementById('remote-audio');

    remoteVid.style.display = isVideo ? 'block' : 'none';
    localVid.style.display = isVideo ? 'block' : 'none';

    const audioUi = document.getElementById('audio-only-ui');
    audioUi.style.display = isVideo ? 'none' : 'flex';
    if (!isVideo) {
        document.getElementById('audio-call-avatar').src = picUrl(friend);
        document.getElementById('audio-call-name').innerText = friend.name;
    }

    try {
        localStream = await navigator.mediaDevices.getUserMedia({ video: isVideo, audio: true });
        if (isVideo) {
            localVid.srcObject = localStream;
            localVid.play().catch(function(){});
        }
    } catch (e) {
        alert("कृपया ब्राउझरमध्ये Camera आणि Microphone ला Allow करा!");
        closeCallUIOnly();
        return false;
    }

    pc = new RTCPeerConnection(servers);
    remoteStreamObj = new MediaStream();

    localStream.getTracks().forEach(function(track) {
        pc.addTrack(track, localStream);
    });

    pc.ontrack = function(event) {
        remoteStreamObj.addTrack(event.track);
        if (isVideo) {
            remoteVid.srcObject = remoteStreamObj;
            remoteVid.play().catch(function(){});
        }
        if (remoteAud) {
            remoteAud.srcObject = remoteStreamObj;
            remoteAud.play().catch(function(){});
        }
        document.getElementById('call-status').innerText = isVideo ? "🟢 व्हिडिओ व आवाज सुरू आहे" : "🟢 ऑडिओ कॉल सुरू आहे";
    };

    pc.oniceconnectionstatechange = function() {
        if (!pc) return;
        if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
            document.getElementById('call-status').innerText = isVideo ? "🟢 व्हिडिओ व आवाज सुरू आहे" : "🟢 ऑडिओ कॉल सुरू आहे";
        } else if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed') {
            closeCallUIOnly();
        }
    };
    return true;
}

async function startCall(mode) {
    const isVideo = (mode === 'video');
    const room = [me.id, friend.id].sort().join("_");
    const callDoc = db.collection('calls').doc(room);

    await callDoc.delete().catch(function(){});

    const ok = await setupMediaAndPeer(isVideo);
    if (!ok) return;

    document.getElementById('call-status').innerText = isVideo ? "🔔 व्हिडिओ कॉल लावला आहे..." : "🔔 ऑडिओ कॉल लावला आहे...";
    const offerCand = callDoc.collection('offerCandidates');
    const ansCand = callDoc.collection('answerCandidates');

    pc.onicecandidate = function(e) {
        if (e.candidate) offerCand.add(e.candidate.toJSON());
    };

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await callDoc.set({ offer: { sdp: offer.sdp, type: offer.type }, mode: mode, ts: Date.now() });

    db.collection("alerts").doc(friend.id).set({
        fromId: me.id,
        fromName: me.name,
        callMode: mode,
        text: isVideo ? "📹 व्हिडिओ कॉल करत आहे..." : "📞 ऑडिओ कॉल करत आहे...",
        time: Date.now()
    });

    let pending = new Array();
    callUnsub = callDoc.onSnapshot(async function(s) {
        if (!s.exists && pc && pc.currentRemoteDescription) {
            closeCallUIOnly();
            return;
        }
        const d = s.data();
        if (pc && !pc.currentRemoteDescription && d && d.answer) {
            await pc.setRemoteDescription(new RTCSessionDescription(d.answer));
            while (pending.length > 0) {
                pc.addIceCandidate(pending.shift()).catch(function(){});
            }
        }
    });

    candUnsub = ansCand.onSnapshot(function(s) {
        s.docChanges().forEach(function(c) {
            if (c.type === 'added' && pc) {
                const cand = new RTCIceCandidate(c.doc.data());
                if (pc.remoteDescription) pc.addIceCandidate(cand).catch(function(){});
                else pending.push(cand);
            }
        });
    });
}

async function answerIncomingCall(mode) {
    const isVideo = (mode === 'video');
    const room = [me.id, friend.id].sort().join("_");
    const callDoc = db.collection('calls').doc(room);

    const docSnap = await callDoc.get();
    if (!docSnap.exists || !docSnap.data().offer) {
        alert("समोरच्या व्यक्तीने कॉल बंद केला आहे.");
        return;
    }

    const ok = await setupMediaAndPeer(isVideo);
    if (!ok) return;

    document.getElementById('call-status').innerText = "🟢 कॉल जोडला जात आहे...";
    const offerCand = callDoc.collection('offerCandidates');
    const ansCand = callDoc.collection('answerCandidates');

    pc.onicecandidate = function(e) {
        if (e.candidate) ansCand.add(e.candidate.toJSON());
    };

    await pc.setRemoteDescription(new RTCSessionDescription(docSnap.data().offer));
    const ans = await pc.createAnswer();
    await pc.setLocalDescription(ans);
    await callDoc.update({ answer: { type: ans.type, sdp: ans.sdp } });

    callUnsub = callDoc.onSnapshot(function(s) {
        if (!s.exists) closeCallUIOnly();
    });

    candUnsub = offerCand.onSnapshot(function(s) {
        s.docChanges().forEach(function(c) {
            if (c.type === 'added' && pc) {
                pc.addIceCandidate(new RTCIceCandidate(c.doc.data())).catch(function(){});
            }
        });
    });
}

function closeCallUIOnly() {
    if (localStream) { localStream.getTracks().forEach(function(t) { t.stop(); }); localStream = null; }
    if (pc) { pc.close(); pc = null; }
    if (callUnsub) { callUnsub(); callUnsub = null; }
    if (candUnsub) { candUnsub(); candUnsub = null; }
    const rv = document.getElementById('remote-video'); if (rv) rv.srcObject = null;
    const lv = document.getElementById('local-video'); if (lv) lv.srcObject = null;
    const ra = document.getElementById('remote-audio'); if (ra) ra.srcObject = null;
    restoreFullCallBox();
    const cb = document.getElementById('call-box'); if (cb) cb.style.display = 'none';
}

async function endVideoCall() {
    closeCallUIOnly();
    if (me && friend) {
        await db.collection('calls').doc([me.id, friend.id].sort().join("_")).delete().catch(function(){});
        await db.collection("alerts").doc(friend.id).set({ fromId: me.id, callMode: 'ended', time: Date.now() }).catch(function(){});
    }
}

function goBack() {
    if (chatUnsub) { chatUnsub(); chatUnsub = null; }
    document.getElementById('emoji-box').style.display = 'none';
    document.getElementById('s3').style.display = 'none';
    document.getElementById('s2').style.display = 'block';
}
