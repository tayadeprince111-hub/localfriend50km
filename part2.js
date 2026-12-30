function uploadProfilePost() {
    const f = document.getElementById('post-upload-input').files.item(0);
    if (!f) return;
    const btn = document.getElementById('upload-post-btn');
    btn.innerText = "⏳ अपलोड होत आहे...";
    btn.disabled = true;
    const r = new FileReader();
    r.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            const c = document.createElement('canvas');
            const w = 350, h = img.height * (w / img.width);
            c.width = w; c.height = h;
            c.getContext('2d').drawImage(img, 0, 0, w, h);
            const myPosts = me.posts || new Array();
            myPosts.unshift({ img: c.toDataURL('image/jpeg', 0.65), likes: new Array(), time: Date.now() });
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
    if (!grid) return;
    const posts = me.posts || new Array();
    document.getElementById('my-posts-count').innerText = posts.length;
    grid.innerHTML = "";
    if (posts.length === 0) {
        grid.innerHTML = "<small style='color:#94a3b8; grid-column:span 3; padding:10px;'>अजून फोटो नाही.</small>";
        return;
    }
    posts.forEach(function(p, index) {
        const item = document.createElement('div');
        item.className = 'grid-item';
        const im = document.createElement('img'); im.src = p.img;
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
    ['nearby', 'search', 'notif', 'profile'].forEach(function(t) {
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
            list.unshift({ text: messageText, time: new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) });
            if (list.length > 25) list.pop();
            ref.update({ notifs: list, hasNewNotif: true });
        }
    });
}
