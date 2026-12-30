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
    const likeCount = (me.likes || new Array()).length;
    document.getElementById('prof-likes-count').innerText = "❤️ " + likeCount + " Likes";
    updatePrivacyUI();
    renderMyPhotoGrid();
}

function uploadProfilePost() {
    const f = document.getElementById('post-upload-input').files[0];
    if (!f) return;
    const btn = document.getElementById('upload-post-btn');
    btn.innerText = "⏳ फोटो अपलोड होत आहे...";
    btn.disabled = true;

    const r = new FileReader();
    r.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            const c = document.createElement('canvas');
            const w = 350, h = img.height * (w / img.width);
            c.width = w; c.height = h;
            c.getContext('2d').drawImage(img, 0, 0, w, h);
            const postImg = c.toDataURL('image/jpeg', 0.65);

            const myPosts = me.posts || new Array();
            myPosts.unshift({ img: postImg, likes: new Array(), time: Date.now() });
            if (myPosts.length > 15) myPosts.pop();

            db.collection("users").doc(me.id).update({ posts: myPosts }).then(function() {
                btn.innerText = "➕ प्रोफाइलमध्ये फोटो टाका";
                btn.disabled = false;
            });
        };
        img.src = e.target.result;
    };
    r.readAsDataURL(f);
}

function deleteMyPost(idx) {
    if (!confirm("हा फोटो डिलीट करायचा का?")) return;
    const myPosts = me.posts || new Array();
    myPosts.splice(idx, 1);
    db.collection("users").doc(me.id).update({ posts: myPosts });
}

function renderMyPhotoGrid() {
    const grid = document.getElementById('my-photo-grid');
    const countSpan = document.getElementById('my-posts-count');
    if (!grid) return;
    const posts = me.posts || new Array();
    countSpan.innerText = posts.length;
    grid.innerHTML = "";
    if (posts.length === 0) {
        grid.innerHTML = "<small style='color:#94a3b8; grid-column:span 3; padding:10px;'>अजून कोणताही फोटो अपलोड केलेला नाही.</small>";
        return;
    }
    posts.forEach(function(p, index) {
        const item = document.createElement('div');
        item.className = 'grid-item';
        const im = document.createElement('img');
        im.src = p.img;
        const badge = document.createElement('span');
        badge.style.cssText = "position:absolute; bottom:4px; left:4px; background:rgba(0,0,0,0.7); color:#fff; font-size:10px; padding:2px 5px; border-radius:6px;";
        badge.textContent = "❤️ " + (p.likes || new Array()).length;
        const del = document.createElement('button');
        del.textContent = "✕";
        del.style.cssText = "position:absolute; top:4px; right:4px; background:rgba(220,38,38,0.85); color:#fff; width:20px; height:20px; padding:0; font-size:11px; border-radius:50%;";
        del.onclick = function() { deleteMyPost(index); };
        item.appendChild(im); item.appendChild(badge); item.appendChild(del);
        grid.appendChild(item);
    });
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
    const tabs = ['nearby', 'search', 'notif', 'profile'];
    tabs.forEach(function(t) {
        document.getElementById('tab-' + t).style.display = (t === tabName) ? 'block' : 'none';
        document.getElementById('nav-' + t).className = 'nav-item' + (t === tabName ? ' active' : '');
    });
    if (tabName === 'notif') document.getElementById('notif-dot').style.display = 'none';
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

function pushNotification(targetUserId, messageText) {
    const ref = db.collection("users").doc(targetUserId);
    ref.get().then(function(doc) {
        if (doc.exists) {
            const list = doc.data().notifs || new Array();
            list.unshift({ text: messageText, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
            if (list.length > 25) list.pop();
            ref.update({ notifs: list, hasNewNotif: true });
        }
    });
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
        updateMyProfileUI();
        renderList();
        renderBlocked();
        renderNotifications();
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
    const likes = u.likes || new Array();
    const hasAccess = !u.isPrivate || followers.includes(me.id);

    if (hasAccess) {
        picEl.style.filter = "none";
        document.getElementById('vp-locked-box').style.display = 'none';
        document.getElementById('vp-unlocked-box').style.display = 'block';
        const km = distKm(me.lat, me.lon, u.lat, u.lon);
        document.getElementById('vp-details').innerText = u.gender + " • वय: " + u.age + " • अंतर: " + km.toFixed(1) + " किमी";
        const likeBtn = document.getElementById('like-photo-btn');
        likeBtn.innerText = (likes.includes(me.id) ? "❤️ Liked (" : "🤍 प्रोफाइल लाईक करा (") + likes.length + ")";
        renderFriendPhotoGrid(u);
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

function renderFriendPhotoGrid(u) {
    const grid = document.getElementById('vp-photo-grid');
    const countSpan = document.getElementById('vp-posts-count');
    const posts = u.posts || new Array();
    countSpan.innerText = posts.length;
    grid.innerHTML = "";
    if (posts.length === 0) {
        grid.innerHTML = "<small style='color:#94a3b8; grid-column:span 3;'>अजून कोणताही फोटो नाही.</small>";
        return;
    }
    posts.forEach(function(p, idx) {
        const item = document.createElement('div');
        item.className = 'grid-item';
        const im = document.createElement('img');
        im.src = p.img;
        const pLikes = p.likes || new Array();
        const likeBtn = document.createElement('button');
        likeBtn.textContent = (pLikes.includes(me.id) ? "❤️ " : "🤍 ") + pLikes.length;
        likeBtn.style.cssText = "position:absolute; bottom:4px; left:4px; background:rgba(0,0,0,0.75); color:#fff; width:auto; font-size:11px; padding:3px 7px; border-radius:10px;";
        likeBtn.onclick = function() { likePostItem(u, idx); };
        item.appendChild(im); item.appendChild(likeBtn);
        grid.appendChild(item);
    });
}

function likePostItem(u, idx) {
    const posts = u.posts || new Array();
    if (!posts[idx]) return;
    if (!posts[idx].likes) posts[idx].likes = new Array();
    if (!posts[idx].likes.includes(me.id)) {
        posts[idx].likes.push(me.id);
        db.collection("users").doc(u.id).update({ posts: posts });
        pushNotification(u.id, "❤️ " + me.name + " (@" + me.id + ") ने तुमच्या फोटोला लाईक केले!");
    }
}

function likeUserPhoto() {
    if (!viewedUser) return;
    const likes = viewedUser.likes || new Array();
    if (!likes.includes(me.id)) {
        likes.push(me.id);
        db.collection("users").doc(viewedUser.id).update({ likes: likes });
        pushNotification(viewedUser.id, "❤️ " + me.name + " (@" + me.id + ") ने तुमच्या प्रोफाइलला लाईक केले!");
    }
}

function sendFollowRequest() {
    if (!viewedUser) return;
    const reqs = viewedUser.requests || new Array();
    if (!reqs.includes(me.id)) {
        reqs.push(me.id);
        db.collection("users").doc(viewedUser.id).update({ requests: reqs });
        pushNotification(viewedUser.id, "📩 " + me.name + " (@" + me.id + ") ने तुम्हाला फ्रेंड रिक्वेस्ट पाठवली आहे.");
    }
}

function acceptRequest(senderId) {
    const newReqs = (me.requests || new Array()).filter(function(x) { return x !== senderId; });
    const newFollowers = me.followers || new Array();
    if (!newFollowers.includes(senderId)) newFollowers.push(senderId);
    db.collection("users").doc(me.id).update({ requests: newReqs, followers: newFollowers });
    pushNotification(senderId, "✅ " + me.name + " (@" + me.id + ") ने तुमची फ्रेंड रिक्वेस्ट स्वीकारली! आता तुम्ही त्यांचा प्रोफाइल आणि फोटोज पाहू शकता.");
}

function rejectRequest(senderId) {
    const newReqs = (me.requests || new Array()).filter(function(x) { return x !== senderId; });
    db.collection("users").doc(me.id).update({ requests: newReqs });
}

function renderNotifications() {
    const reqArea = document.getElementById('notif-requests-area');
    const listArea = document.getElementById('notif-list');
    const dot = document.getElementById('notif-dot');
    if (!reqArea || !listArea) return;

    const reqs = me.requests || new Array();
    const notifs = me.notifs || new Array();

    if ((reqs.length > 0 || me.hasNewNotif) && document.getElementById('tab-notif').style.display !== 'block') {
        dot.style.display = 'block';
    }

    reqArea.innerHTML = "";
    if (reqs.length > 0) {
        const title = document.createElement('h4');
        title.textContent = "📩 आलेल्या फ्रेंड रिक्वेस्ट (" + reqs.length + ")";
        title.style.cssText = "margin:0 0 8px 0; color:#38bdf8; font-size:14px;";
        reqArea.appendChild(title);

        reqs.forEach(function(rId) {
            const card = document.createElement('div');
            card.className = 'user-card';
            card.style.borderColor = "#2563eb";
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

