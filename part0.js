document.body.innerHTML += `
<div id="msg-toast" style="display:none; position:fixed; top:12px; left:50%; transform:translateX(-50%); width:92%; max-width:420px; background:linear-gradient(90deg, #1e3a8a, #2563eb); color:#fff; padding:12px 16px; border-radius:14px; box-shadow:0 8px 25px rgba(0,0,0,0.6); z-index:2000; border:1px solid #60a5fa; cursor:pointer; justify-content:space-between; align-items:center;">
    <div>
        <b id="toast-sender" style="font-size:14px; color:#93c5fd;">नवीन मेसेज</b><br>
        <span id="toast-text" style="font-size:13px;">मेसेज मजकूर...</span>
    </div>
    <span style="font-size:12px; background:rgba(255,255,255,0.2); padding:4px 8px; border-radius:8px;">उघडा 💬</span>
</div>

<div id="s1" class="app-wrap">
    <div class="brand-banner">
        <div class="logo-circle">💬</div>
        <h1>LocalFriend 50KM</h1>
        <p>तुमच्या ५० किमी परिसरातील नवीन मित्र बनवा</p>
    </div>

    <div id="login-box" class="card-box">
        <h3 style="margin:0 0 12px 0; color:#fff;">अकाउंट लॉगिन करा</h3>
        <input type="text" id="login-user" placeholder="युनिक ID किंवा Email टाका">
        <input type="password" id="login-pass" placeholder="पासवर्ड (Password)">
        <button id="login-btn" class="primary-btn" onclick="loginUser()">लॉगिन करा (Log In)</button>
        
        <div style="margin-top:10px; text-align:right;">
            <a href="#" onclick="showAuthForm('forgot'); return false;" style="color:#38bdf8; font-size:13px; text-decoration:none;">🔑 पासवर्ड विसरलात? (Email OTP)</a>
        </div>

        <div style="margin-top:14px; border-top:1px solid #334155; padding-top:12px;">
            <small style="color:#94a3b8;">नवीन युजर आहात का?</small><br>
            <button onclick="showAuthForm('signup')" style="background:#16a34a; margin-top:6px;">➕ नवीन अकाउंट बनवा (Sign Up)</button>
        </div>
    </div>

    <div id="signup-box" class="card-box" style="display:none;">
        <h3 style="margin:0 0 10px 0; color:#fff;">नवीन अकाउंट बनवा</h3>
        <img id="p-img" class="big-avatar" src="https://ui-avatars.com">
        <label for="p-file" class="pic-btn">📷 प्रोफाइल फोटो निवडा</label>
        <input type="file" id="p-file" accept="image/*" style="display:none;" onchange="loadPic()">
        
        <input type="text" id="uid" placeholder="युनिक ID निवडा (उदा. mayur_1997)">
        <input type="email" id="ucontact" placeholder="तुमचा खरा Email पत्ता टाका">
        <input type="password" id="upass" placeholder="नवीन पासवर्ड तयार करा">
        <input type="password" id="upass2" placeholder="पासवर्ड पुन्हा टाका (Retype Password)">
        <input type="text" id="uname" placeholder="तुमचे पूर्ण नाव">
        <input type="number" id="uage" placeholder="तुमचे वय (१८+)">
        <select id="ugender"><option>मुलगा</option><option>मुलगी</option></select>
        
        <button id="go-btn" class="primary-btn" onclick="signupUser()">अकाउंट तयार करा (Sign Up)</button>
        <button onclick="showAuthForm('login')" style="background:#334155; margin-top:8px;">⬅ आधीच अकाउंट आहे? लॉगिन करा</button>
    </div>

    <div id="forgot-box" class="card-box" style="display:none;">
        <h3 style="margin:0 0 8px 0; color:#fff;">🔑 Email OTP ने पासवर्ड बदला</h3>
        <p style="color:#94a3b8; font-size:12px; margin:0 0 12px 0;">तुमचा युनिक ID आणि नोंदणी केलेला Email टाका, त्यावर ६-अंकी OTP येईल.</p>
        
        <input type="text" id="fp-id" placeholder="तुमचा युनिक ID (उदा. mayur_1997)">
        <input type="email" id="fp-contact" placeholder="नोंदणी केलेला Email पत्ता">
        <button id="send-otp-btn" class="primary-btn" style="background:#2563eb;" onclick="sendResetOtp()">📩 Email वर OTP पाठवा</button>

        <div id="otp-verify-section" style="display:none; margin-top:12px; border-top:1px solid #334155; padding-top:12px;">
            <input type="number" id="fp-otp-input" placeholder="Email वर आलेला ६-अंकी OTP टाका">
            <input type="password" id="fp-newpass" placeholder="नवीन पासवर्ड टाका">
            <input type="password" id="fp-newpass2" placeholder="नवीन पासवर्ड पुन्हा टाका (Retype)">
            <button id="fp-btn" class="primary-btn" style="background:#16a34a;" onclick="verifyAndResetPassword()">✅ OTP तपासा आणि पासवर्ड बदला</button>
        </div>

        <button onclick="showAuthForm('login')" style="background:#334155; margin-top:10px;">⬅ लॉगिनवर परत जा</button>
    </div>
</div>
`;
