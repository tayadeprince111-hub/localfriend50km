document.body.innerHTML += `
<div id="s2" class="app-wrap" style="display:none; padding-bottom: 75px;">
    <div class="top-header">
        <div class="row">
            <span class="mini-logo">💬</span>
            <div><b style="font-size:16px; color:#fff;">LocalFriend 50KM</b><br><small style="color:#38bdf8;">● ऑनलाइन</small></div>
        </div>
        <span id="my-tag" class="id-pill">@id</span>
    </div>
    <div id="ad-banner-slot" class="ad-box"><small>📢 जाहिरात (Ad Space)</small></div>
    <div id="tab-nearby" class="tab-content"><h3 class="sec-title">📍 ५० किमी आतील मित्र</h3><div id="list">लोकेशन शोधत आहे...</div></div>
    <div id="tab-search" class="tab-content" style="display:none;"><h3 class="sec-title">🔍 मित्र शोधा</h3><input type="text" id="q" placeholder="मित्राचा ID किंवा नाव टाका..." onkeyup="findUser()"><div id="q-res"></div></div>
    <div id="tab-notif" class="tab-content" style="display:none;">
        <div style="display:flex; justify-content:space-between; align-items:center;"><h3 class="sec-title">🔔 नोटिफिकेशन्स</h3><button onclick="clearNotifications()" style="width:auto; padding:5px 10px; font-size:11px; background:#334155;">सर्व पुसा</button></div>
        <div id="notif-requests-area"></div><div id="notif-list"><p style="color:#94a3b8; font-size:14px;">नवीन नोटिफिकेशन नाही.</p></div>
    </div>
    <div id="tab-profile" class="tab-content" style="display:none;">
        <div class="card-box" style="position:relative; text-align:center;">
            <button onclick="toggleSettingsPanel()" style="position:absolute; top:14px; right:14px; width:auto; background:#334155; padding:8px 11px; border-radius:50%; font-size:18px; margin:0;">⚙️</button>
            <img id="prof-pic" class="big-avatar"><h3 id="prof-name" style="margin:5px 0;">नाव</h3><p id="prof-id" style="color:#38bdf8; margin:0 0 6px 0;">@id</p>
            <span id="privacy-badge" style="display:inline-block; padding:4px 12px; border-radius:20px; font-size:12px; background:#1e3a8a; color:#93c5fd; margin-bottom:8px;">🌍 Public Account</span>
            <p id="prof-details" style="color:#94a3b8; font-size:14px; margin:4px 0;"></p><p id="prof-likes-count" style="color:#f43f5e; font-weight:bold; font-size:14px; margin:6px 0;">❤️ 0 Likes</p>
            <input type="file" id="post-upload-input" accept="image/*" style="display:none;" onchange="uploadProfilePost()">
            <button id="upload-post-btn" onclick="document.getElementById('post-upload-input').click()" class="primary-btn" style="margin-top:10px; background:linear-gradient(90deg, #ec4899, #8b5cf6);">➕ प्रोफाइलमध्ये फोटो टाका</button>
        </div>
        <div class="card-box" style="margin-top:12px;"><h4 style="margin:0; color:#fff; font-size:14px; text-align:left;">🖼️ माझे फोटोज (<span id="my-posts-count">0</span>)</h4><div id="my-photo-grid" class="photo-grid"></div></div>
        <div id="settings-panel" class="card-box" style="display:none; margin-top:12px; text-align:left;">
            <h4 style="margin:0 0 12px 0; color:#fff; border-bottom:1px solid #334155; padding-bottom:8px;">⚙️ Account Settings</h4>
            <div style="display:flex; justify-content:space-between; align-items:center; background:#0f172a; padding:12px; border-radius:10px; margin-bottom:12px; border:1px solid #334155;">
                <div><b style="font-size:14px; color:#fff;">🔒 Private Account</b><br><small style="color:#94a3b8; font-size:11px;">चालू केल्यास परवानगीशिवाय कोणीही प्रोफाइल/फोटोज पाहू शकणार नाही.</small></div>
                <input type="checkbox" id="private-toggle" onchange="togglePrivacy()" style="width:22px; height:22px; accent-color:#2563eb; cursor:pointer; margin:0;">
            </div>
            <div style="background:#0f172a; padding:12px; border-radius:10px; margin-bottom:12px; border:1px solid #334155;"><h5 style="margin:0 0 8px 0; color:#f87171; font-size:13px;">🚫 ब्लॉक केलेले युजर्स</h5><div id="blk-box">कोणीही ब्लॉक नाही</div></div>
            <button class="danger-btn" onclick="logoutNow()">🚪 लॉगआउट (बाहेर पडा)</button>
        </div>
    </div>
    <div class="bottom-nav">
        <button id="nav-nearby" class="nav-item active" onclick="switchTab('nearby')">📍<br>जवळचे</button>
        <button id="nav-search" class="nav-item" onclick="switchTab('search')">🔍<br>शोधा</button>
        <button id="nav-notif" class="nav-item" onclick="switchTab('notif')" style="position:relative;">🔔<span id="notif-dot" style="display:none; position:absolute; top:2px; right:26%; width:9px; height:9px; background:#ef4444; border-radius:50%;"></span><br>नोटिफिकेशन</button>
        <button id="nav-profile" class="nav-item" onclick="switchTab('profile')">👤<br>प्रोफाइल</button>
    </div>
</div>
<div id="s-view-profile" class="app-wrap" style="display:none;">
    <div class="chat-top"><button class="icon-btn" onclick="closeProfileView()">⬅ मागे</button><b id="vp-header-id" style="color:#fff;">@id</b><button class="blk-btn" onclick="blockFromProfile()">🚫</button></div>
    <div class="card-box" style="margin-top:15px; text-align:center;">
        <img id="vp-pic" class="big-avatar"><h3 id="vp-name" style="margin:6px 0;">नाव</h3><p id="vp-id" style="color:#38bdf8; margin:0 0 10px 0;">@id</p>
        <div id="vp-locked-box" style="display:none; background:#0f172a; padding:20px; border-radius:12px; border:1px solid #334155; margin-top:10px;">
            <div style="font-size:36px; margin-bottom:8px;">🔒</div><b style="color:#fff; font-size:16px;">This Account is Private</b>
            <p style="color:#94a3b8; font-size:13px; margin:6px 0 15px;">प्रोफाइल पाहण्यासाठी Follow Request पाठवा.</p>
            <button id="req-action-btn" class="primary-btn" onclick="sendFollowRequest()">➕ Follow Request पाठवा</button>
        </div>
        <div id="vp-unlocked-box" style="display:none;">
            <p id="vp-details" style="color:#e2e8f0; font-size:15px; background:#0f172a; padding:10px; border-radius:10px; border:1px solid #334155;"></p>
            <button id="like-photo-btn" onclick="likeUserPhoto()" style="background:#e11d48; width:auto; padding:8px 18px; border-radius:20px; margin:10px 0;">❤️ प्रोफाइल लाईक करा (0)</button>
            <div style="display:flex; gap:6px; margin-top:10px;">
                <button class="primary-btn" style="margin:0;" onclick="proceedToChat()">💬 मेसेज</button>
                <button class="call-btn" style="width:100%; padding:12px; background:#0284c7;" onclick="proceedToAudioCall()">📞 ऑडिओ</button>
                <button class="call-btn" style="width:100%; padding:12px;" onclick="proceedToCall()">📹 व्हिडिओ</button>
            </div>
            <div style="margin-top:16px; border-top:1px solid #334155; padding-top:12px; text-align:left;"><b style="font-size:14px; color:#fff;">🖼️ फोटोज (<span id="vp-posts-count">0</span>)</b><div id="vp-photo-grid" class="photo-grid"></div></div>
        </div>
    </div>
</div>
<div id="s3" class="app-wrap" style="display:none;">
    <div class="chat-top">
        <div class="row"><button class="icon-btn" onclick="goBack()">⬅</button><img id="f-pic" class="avatar"><div><b id="f-name" style="color:#fff; font-size:14px;">नाव</b><br><small id="f-id" style="color:#38bdf8;">@id</small></div></div>
        <div class="row" style="gap:5px;"><button class="call-btn" style="background:#0284c7;" onclick="startCall('audio')">📞</button><button class="call-btn" onclick="startCall('video')">📹</button><button class="blk-btn" onclick="blockNow()">🚫</button></div>
    </div>
    <div id="msgs" class="chat-area"></div>
    <div id="emoji-box" style="display:none; background:#1e293b; border:1px solid #334155; border-radius:12px; padding:8px; margin-bottom:6px; max-height:130px; overflow-y:auto; flex-wrap:wrap; gap:6px; justify-content:center;"></div>
    <div class="chat-footer">
        <input type="file" id="chat-pic" accept="image/*" style="display:none;" onchange="sendPic()">
        <button class="icon-btn" onclick="document.getElementById('chat-pic').click()">📷</button>
        <button class="icon-btn" onclick="toggleEmojiPicker()">😊</button>
        <input type="text" id="txt" placeholder="मेसेज लिहा..." onkeypress="if(event.key==='Enter') sendTxt()">
        <button class="send-btn" onclick="sendTxt()">➤</button>
    </div>
</div>
<div id="call-box">
    <div class="call-header"><button onclick="endVideoCall()" class="icon-btn">⬅ चॅट</button><span id="call-status" style="font-weight:bold; font-size:13px;">📞 कॉल जोडत आहे...</span><button onclick="endVideoCall()" class="danger-btn" style="width:auto; padding:6px 12px; margin:0;">❌ बंद करा</button></div>
    <div class="video-stage">
        <div id="audio-only-ui" style="display:none; flex-direction:column; align-items:center; justify-content:center; height:100%; color:#fff;">
            <img id="audio-call-avatar" style="width:120px; height:120px; border-radius:50%; border:4px solid #38bdf8; object-fit:cover; margin-bottom:15px;">
            <h2 id="audio-call-name" style="margin:0;">नाव</h2><p style="color:#38bdf8; margin-top:6px;">📞 ऑडिओ कॉल सुरू आहे...</p>
        </div>
        <video id="remote-video" autoplay playsinline></video><video id="local-video" autoplay muted playsinline></video>
    </div>
</div>
`;
