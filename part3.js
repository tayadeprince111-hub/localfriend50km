function makeUserCard(u, extraText) {
    const card = document.createElement('div');
    card.className = 'user-card';
    const unreadList = me.unreadFrom || new Array();
    const hasUnread = unreadList.includes(u.id);
    if (hasUnread) {
        card.style.borderColor = "#22c55e";
        card.style.background = "#0f291e";
    }

    const left = document.createElement('div'); left.className = 'row';
    const img = document.createElement('img'); img.className = 'avatar'; img.src = picUrl(u);
    const isFriend = (u.followers || new Array()).includes(me.id);
    if (u.isPrivate && !isFriend) img.style.filter = "blur(3px)";

    const info = document.createElement('div');
    const title = document.createElement('b'); title.style.color = "#fff"; title.textContent = u.name + (u.isPrivate ? " 🔒" : "");
    const idSpan = document.createElement('small'); idSpan.style.color = "#38bdf8"; idSpan.textContent = " @" + u.id;
    info.appendChild(title); info.appendChild(idSpan);

    if (hasUnread) {
        const badge = document.createElement('span');
        badge.textContent = " 🟢 नवीन मेसेज";
        badge.style.cssText = "background:#16a34a; color:#fff; font-size:10px; padding:2px 6px; border-radius:10px; margin-left:5px; font-weight:bold;";
        info.appendChild(badge);
    }

    const sub = document.createElement('small');
    sub.style.color = hasUnread ? "#4ade80" : "#94a3b8";
    sub.textContent = hasUnread ? "नवीन मेसेज आला आहे • उघडून पहा" : ((u.isPrivate && !isFriend) ? "Private Account • प्रोफाइल पहा" : extraText);
    info.appendChild(document.createElement('br')); info.appendChild(sub);
    left.appendChild(img); left.appendChild(info);

    const btn = document.createElement('button');
    btn.className = 'chat-open-btn';
    btn.textContent = hasUnread ? "💬 मेसेज पहा" : "प्रोफाइल पहा";
    if (hasUnread) btn.style.background = "#16a34a";
    btn.onclick = function() {
        if (hasUnread) {
            clearUnreadFrom(u.id);
            openChat(u);
        } else {
            viewUserProfile(u);
        }
    };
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
        if (typeof listenAllIncomingMessages === 'function') listenAllIncomingMessages();
        if (viewedUser && document.getElementById('s-view-profile').style.display === 'block') {
            const updatedV = all.find(function(x) { return x.id === viewedUser.id; });
            if (updatedV) viewUserProfile(updatedV);
        }
    });
}

function renderList() {
    const div = document.getElementById('list'); div.innerHTML = "";
    const myB = me.blocked || new Array();
    const unreadList = me.unreadFrom || new Array();
    let nearbyUsers = new Array();

    all.forEach(function(u) {
        const uB = u.blocked || new Array();
        if (u.id !== me.id && !myB.includes(u.id) && !uB.includes(me.id)) {
            const km = distKm(me.lat, me.lon, u.lat, u.lon);
            if (km <= 50) nearbyUsers.push({ user: u, km: km, unread: unreadList.includes(u.id) });
        }
    });

    nearbyUsers.sort(function(a, b) { return (b.unread ? 1 : 0) - (a.unread ? 1 : 0); });

    nearbyUsers.forEach(function(item) {
        div.appendChild(makeUserCard(item.user, item.user.gender + ", " + item.user.age + " • " + item.km.toFixed(1) + " किमी दूर"));
    });
    if (nearbyUsers.length === 0) div.innerHTML = "<p style='color:#94a3b8; font-size:14px;'>सध्या ५० किमी परिसरात कोणी नाही.</p>";
}

function findUser() {
    const q = document.getElementById('q').value.trim().toLowerCase().replace(/^@/, '');
    const res = document.getElementById('q-res'); res.innerHTML = "";
    if (!q) return;
    const myB = me.blocked || new Array();
    all.forEach(function(u) {
        const uB = u.blocked || new Array();
        if (u.id !== me.id && !myB.includes(u.id) && !uB.includes(me.id)) {
            if (u.id.includes(q) || u.name.toLowerCase().includes(q)) res.appendChild(makeUserCard(u, u.gender + ", वय: " + u.age));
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
    const picEl = document.getElementById('vp-pic'); picEl.src = picUrl(u);
    const hasAccess = !u.isPrivate || (u.followers || new Array()).includes(me.id);
    if (hasAccess) {
        picEl.style.filter = "none";
        document.getElementById('vp-locked-box').style.display = 'none';
        document.getElementById('vp-unlocked-box').style.display = 'block';
        document.getElementById('vp-details').innerText = u.gender + " • वय: " + u.age + " • अंतर: " + distKm(me.lat, me.lon, u.lat, u.lon).toFixed(1) + " किमी";
        const likes = u.likes || new Array();
        document.getElementById('like-photo-btn').innerText = (likes.includes(me.id) ? "❤️ Liked (" : "🤍 प्रोफाइल लाईक करा (") + likes.length + ")";
        renderFriendPhotoGrid(u);
    } else {
        picEl.style.filter = "blur(6px)";
        document.getElementById('vp-unlocked-box').style.display = 'none';
        document.getElementById('vp-locked-box').style.display = 'block';
        const reqBtn = document.getElementById('req-action-btn');
        if ((u.requests || new Array()).includes(me.id)) { reqBtn.innerText = "⏳ विनंती पाठवली आहे"; reqBtn.disabled = true; reqBtn.style.background = "#475569"; }
        else { reqBtn.innerText = "➕ Follow Request पाठवा"; reqBtn.disabled = false; reqBtn.style.background = "#2563eb"; }
    }
}

function renderFriendPhotoGrid(u) {
    const grid = document.getElementById('vp-photo-grid');
    const posts = u.posts || new Array();
    document.getElementById('vp-posts-count').innerText = posts.length;
    grid.innerHTML = "";
    if (posts.length === 0) { grid.innerHTML = "<small style='color:#94a3b8; grid-column:span 3;'>फोटो नाही.</small>"; return; }
    posts.forEach(function(p, idx) {
        const item = document.createElement('div'); item.className = 'grid-item';
        const im = document.createElement('img'); im.src = p.img;
        const pLikes = p.likes || new Array();
        const likeBtn = document.createElement('button');
        likeBtn.textContent = (pLikes.includes(me.id) ? "❤️ " : "🤍 ") + pLikes.length;
        likeBtn.style.cssText = "position:absolute; bottom:4px; left:4px; background:rgba(0,0,0,0.75); color:#fff; width:auto; font-size:11px; padding:3px 7px; border-radius:10px;";
        likeBtn.onclick = function() { likePostItem(u, idx); };
        item.appendChild(im); item.appendChild(likeBtn); grid.appendChild(item);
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
        pushNotification(viewedUser.id, "📩 " + me.name + " (@" + me.id + ") ने फ्रेंड रिक्वेस्ट पाठवली आहे.");
    }
}

function acceptRequest(senderId) {
    const newReqs = (me.requests || new Array()).filter(function(x) { return x !== senderId; });
    const newFollowers = me.followers || new Array();
    if (!newFollowers.includes(senderId)) newFollowers.push(senderId);
    db.collection("users").doc(me.id).update({ requests: newReqs, followers: newFollowers });
    pushNotification(senderId, "✅ " + me.name + " (@" + me.id + ") ने तुमची फ्रेंड रिक्वेस्ट स्वीकारली!");
}

function rejectRequest(senderId) {
    const newReqs = (me.requests || new Array()).filter(function(x) { return x !== senderId; });
    db.collection("users").doc(me.id).update({ requests: newReqs });
}

function renderNotifications() {
    const reqArea = document.getElementById('notif-requests-area'), listArea = document.getElementById('notif-list'), dot = document.getElementById('notif-dot');
    if (!reqArea || !listArea) return;
    const reqs = me.requests || new Array(), notifs = me.notifs || new Array();
    if ((reqs.length > 0 || me.hasNewNotif) && document.getElementById('tab-notif').style.display !== 'block') dot.style.display = 'block';
    reqArea.innerHTML = "";
    reqs.forEach(function(rId) {
        const card = document.createElement('div'); card.className = 'user-card'; card.style.borderColor = "#2563eb";
        const sp = document.createElement('span'); sp.innerHTML = "<b>@" + rId + "</b> ने रिक्वेस्ट पाठवली";
        const btns = document.createElement('div'); btns.className = 'row';
        const acc = document.createElement('button'); acc.textContent = "✓ स्वीकार"; acc.style.cssText = "padding:6px 10px; font-size:12px; background:#16a34a;"; acc.onclick = function() { acceptRequest(rId); };
        const rej = document.createElement('button'); rej.textContent = "✕"; rej.style.cssText = "padding:6px 8px; font-size:12px; background:#dc2626;"; rej.onclick = function() { rejectRequest(rId); };
        btns.appendChild(acc); btns.appendChild(rej); card.appendChild(sp); card.appendChild(btns); reqArea.appendChild(card);
    });
    listArea.innerHTML = (notifs.length === 0 && reqs.length === 0) ? "<p style='color:#94a3b8; font-size:14px;'>नवीन नोटिफिकेशन नाही.</p>" : "";
    notifs.forEach(function(n) {
        const item = document.createElement('div'); item.className = 'user-card'; item.style.flexDirection = 'column'; item.style.alignItems = 'flex-start';
        item.innerHTML = "<span style='font-size:14px; color:#f8fafc;'>" + n.text + "</span><small style='color:#64748b; margin-top:4px;'>" + (n.time || "") + "</small>";
        listArea.appendChild(item);
    });
}

function clearNotifications() { db.collection("users").doc(me.id).update({ notifs: new Array(), hasNewNotif: false }); }
function closeProfileView() { document.getElementById('s-view-profile').style.display = 'none'; document.getElementById('s2').style.display = 'block'; }
function proceedToChat() { document.getElementById('s-view-profile').style.display = 'none'; openChat(viewedUser); }
