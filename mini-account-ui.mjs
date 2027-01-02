// Loaded only when the administrator has configured Firebase. Credentials go
// directly to Firebase Auth SDK; the Sổ Tay Worker receives only ID tokens.
export async function mountAccount({host,api,config,onChange}){
 const [{initializeApp},f]=await Promise.all([
  import("https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js"),
  import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js")
 ]);
 const auth=f.initializeAuth(initializeApp(config,"bhh-sotay-chat"),{persistence:[f.browserLocalPersistence,f.browserSessionPersistence],popupRedirectResolver:f.browserPopupRedirectResolver});auth.languageCode="vi";
 const n=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
 const button=text=>{const e=n("button",text,"btn");e.type="button";return e};
 const section=n("section","","support-account support-form"),title=n("h3","Tài khoản thuyền trưởng"),info=n("p","Đăng nhập để giữ biệt danh; có thể đổi một lần mỗi 24 giờ. Email và mật khẩu được Firebase xử lý; Sổ Tay chỉ lưu mã định danh đã băm và biệt danh. Firebase ghi nhớ phiên trên thiết bị; hãy đăng xuất nếu dùng máy chung.","support-notice"),status=n("p","","support-status");
 status.setAttribute("role","status");section.append(title,info,status);host.append(section);
 let current=null,nickname=null,busy=false,mailCooldown=0,seq=0,renaming=false,nextChangeAt=0,profileState="restoring",mode="login";const vn=t=>new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});
 const say=s=>status.textContent=s;
 const loginForm=n("form","","support-form support-auth-form"),registerForm=n("form","","support-form support-auth-form"),email=n("input"),password=n("input"),registerEmail=n("input"),registerPassword=n("input"),confirmPassword=n("input"),login=n("button","Đăng nhập bằng email","btn primary"),registerSubmit=n("button","Tạo tài khoản","btn primary"),signup=button("Đăng ký"),modeLogin=button("Đăng nhập"),modeChoice=n("div","","support-account-modes"),google=button("Đăng nhập Google"),reset=button("Quên mật khẩu"),logout=button("Đăng xuất"),verify=button("Tôi đã xác minh email"),resend=button("Gửi lại email xác minh"),nickForm=n("form","","support-form"),nick=n("input"),save=n("button","Lưu biệt danh","btn primary"),rename=button("Đổi biệt danh"),cancelRename=button("Hủy đổi tên"),renameNote=n("p","","support-notice"),retry=button("Thử tải lại tài khoản");
 loginForm.id="bhh-login-form";registerForm.id="bhh-register-form";modeLogin.setAttribute("aria-controls",loginForm.id);signup.setAttribute("aria-controls",registerForm.id);
 for(const el of [email,registerEmail]){el.type="email";el.name="email";el.autocomplete="email";el.maxLength=254;el.required=true;el.placeholder="Email"}
 password.type="password";password.name="password";password.autocomplete="current-password";password.maxLength=128;password.required=true;password.placeholder="Mật khẩu";
 for(const el of [registerPassword,confirmPassword]){el.type="password";el.autocomplete="new-password";el.minLength=12;el.maxLength=128;el.required=true}
 registerPassword.name="new-password";registerPassword.placeholder="Mật khẩu từ 12 đến 128 ký tự";confirmPassword.name="confirm-password";confirmPassword.placeholder="Nhập lại mật khẩu";login.type="submit";registerSubmit.type="submit";
 function clearPasswords(){password.value="";registerPassword.value="";confirmPassword.value=""}
 nick.type="text";nick.maxLength=40;nick.required=true;nick.autocomplete="off";nick.placeholder="Biệt danh (2–20 ký tự)";save.type="submit";
 const label=(text,input)=>{const l=n("label",text,"support-field");l.append(input);return l};
 modeChoice.append(modeLogin,signup);
 loginForm.append(n("h4","Đăng nhập"),n("p","Dùng tài khoản hiện có hoặc Google.","support-notice"),label("Email",email),label("Mật khẩu",password),login,google,reset);
 registerForm.append(n("h4","Đăng ký tài khoản"),n("p","Dùng email chưa đăng ký. Sau khi tạo tài khoản, hãy xác minh email trong hộp thư.","support-notice"),label("Email",registerEmail),label("Mật khẩu mới",registerPassword),label("Nhập lại mật khẩu",confirmPassword),registerSubmit);
 nickForm.append(label("Biệt danh (2–20 ký tự)",nick),save,cancelRename);section.append(modeChoice,loginForm,registerForm,verify,resend,retry,renameNote,rename,nickForm,logout);
 function render(){const ready=profileState==="ready",loading=profileState==="restoring"||profileState==="loading";const signedOut=!current&&profileState==="signed-out";modeChoice.hidden=!signedOut;loginForm.hidden=!signedOut||mode!=="login";registerForm.hidden=!signedOut||mode!=="register";logout.hidden=!current;verify.hidden=profileState!=="unverified";resend.hidden=verify.hidden;retry.hidden=profileState!=="error"&&profileState!=="blocked";nickForm.hidden=!ready||!current?.emailVerified||!!nickname&&!renaming;rename.hidden=!ready||!nickname||renaming;cancelRename.hidden=!renaming;renameNote.hidden=!ready||!nickname;renameNote.textContent=nextChangeAt>Date.now()?"Có thể đổi lại sau "+vn(nextChangeAt)+" (giờ VN).":"Được đổi biệt danh một lần mỗi 24 giờ.";save.textContent=renaming?"Lưu tên mới":"Lưu biệt danh";
 onChange({signedIn:!!current,verified:!!current?.emailVerified&&ready,nickname:ready||profileState==="blocked"?nickname:null,blocked:profileState==="blocked",loading})}
 function error(e){const code=typeof e?.code==="string"?e.code:"";const messages={
 "auth/popup-blocked":"Thiết bị chặn cửa sổ Google. Mở Sổ Tay bằng Chrome hoặc trình duyệt mặc định rồi thử lại.",
 "auth/popup-closed-by-user":"Cửa sổ Google đã đóng trước khi hoàn tất đăng nhập. Hãy thử lại.",
 "auth/cancelled-popup-request":"Đang có yêu cầu đăng nhập khác. Hãy đóng cửa sổ cũ rồi thử lại.",
 "auth/unauthorized-domain":"Tên miền chưa được Google cho phép đăng nhập. Báo quản trị viên (GOOGLE-DOMAIN).",
 "auth/operation-not-allowed":"Phương thức đăng nhập chưa bật. Báo quản trị viên (AUTH-PROVIDER).",
 "auth/account-exists-with-different-credential":"Email này đã có tài khoản với phương thức đăng nhập khác. Hãy dùng phương thức đã đăng ký.",
 "auth/email-already-in-use":"Email đã được đăng ký. Hãy đăng nhập hoặc dùng Quên mật khẩu.",
 "auth/invalid-email":"Email không đúng định dạng.",
 "auth/invalid-credential":"Thông tin đăng nhập không đúng hoặc đã hết hạn. Hãy đăng nhập lại.",
 "auth/user-token-expired":"Phiên Google đã hết hạn. Hãy đăng xuất rồi đăng nhập lại.",
 "auth/web-storage-unsupported":"Trình duyệt không lưu được phiên đăng nhập. Hãy thử Chrome hoặc trình duyệt mặc định.",
 "auth/operation-not-supported-in-this-environment":"Môi trường này không hỗ trợ đăng nhập Google. Hãy mở trang bằng Chrome.",
 "auth/network-request-failed":"Mạng chưa ổn định, thử lại sau.",
 "auth/too-many-requests":"Thử lại sau; đã đạt giới hạn.",
 "auth/weak-password":"Mật khẩu chưa đủ mạnh. Dùng 12–128 ký tự.",
 "auth/password-does-not-meet-requirements":"Mật khẩu không đạt chính sách đăng ký 12–128 ký tự.",
 "auth/quota-exceeded":"Đã đạt giới hạn xác thực miễn phí. Vui lòng thử lại sau.",
 "auth/admin-restricted-operation":"Đăng ký đang bị giới hạn bởi quản trị viên.",
 "auth/invalid-api-key":"Cấu hình Firebase chưa hợp lệ. Báo quản trị viên (AUTH-CONFIG).",
 "auth/app-not-authorized":"Ứng dụng chưa được Firebase cho phép. Báo quản trị viên (AUTH-CONFIG)."};
 return messages[code]||"Chưa thực hiện được. Kiểm tra thông tin hoặc thử lại sau."}
 function profileError(e){if(e?.profileHttp===401)return "Phiên Google chưa được máy chủ xác thực (HỒ SƠ 401). Thử tải lại hoặc đăng nhập lại.";if(e?.profileHttp===403)return "Máy chủ từ chối xác thực hồ sơ (HỒ SƠ 403). Hãy mở đúng giftcode.bhh.io.vn và thử lại.";if(e?.profileHttp===429)return "Máy chủ đang giới hạn lượt tải (HỒ SƠ 429). Hãy thử lại sau.";if(typeof e?.profileHttp==="number")return "Máy chủ chưa tải được hồ sơ (HỒ SƠ "+e.profileHttp+"). Thử lại, không cần đặt tên mới.";if(typeof e?.code==="string"&&e.code.startsWith("auth/"))return error(e);return "Chưa kết nối được hồ sơ (HỒ SƠ MẠNG). Thử lại, không cần đặt tên mới."}
 async function run(fn){if(busy)return;busy=true;for(const e of [login,registerSubmit,signup,modeLogin,google,reset,verify,resend,save,logout,rename,cancelRename,retry ])e.disabled=true;try{await fn()}catch(e){say(error(e))}finally{busy=false;for(const e of [login,registerSubmit,signup,modeLogin,google,reset,verify,resend,save,logout,rename,cancelRename,retry ])e.disabled=false}}
 async function req(method="GET",body){const user=auth.currentUser;if(!user?.emailVerified)throw Error("not verified");
 const request=async(force=false)=>{const bearer=await user.getIdToken(force);if(auth.currentUser?.uid!==user.uid)throw Error("Session changed");return fetch(api+"/api/mini-account",{method,headers:{Authorization:"Bearer "+bearer,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{}),credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(12000)})};
 let r=await request(); // refresh an expired/rotated token at most once, only on read.
 if(method==="GET"&&r.status===401)r=await request(true);
 let x;try{x=await r.json()}catch{throw Object.assign(Error("account unavailable"),{profileHttp:r.status||503})}
 if(!r.ok)throw Object.assign(Error("account unavailable"),{message:typeof x.error==="string"?x.error:"Dịch vụ tài khoản chưa sẵn sàng.",profileHttp:r.status,nextNicknameChangeAt:x.nextNicknameChangeAt,nickname:x.nickname});return x}
 async function sync(user){const my=++seq,same=!!user&&current?.uid===user.uid;current=user;if(!same){nickname=null;nextChangeAt=0;if(user)clearPasswords()}renaming=false;nick.value="";
 if(!user){profileState="signed-out";say("Đăng nhập để gửi tin khi phòng yêu cầu tài khoản.");render();return}
 if(!user.emailVerified){profileState="unverified";say("Hãy mở thư xác minh của Firebase, sau đó bấm Tôi đã xác minh email.");render();return}
 profileState="loading";say("Đang tải biệt danh đã lưu…");render();
 try{const x=await req();if(my!==seq)return;if(x.available!==true||!Object.hasOwn(x,"nickname")||(x.nickname!==null&&(typeof x.nickname!=="string"||!x.nickname.trim())))throw Object.assign(Error("Hồ sơ chưa sẵn sàng"),{profileHttp:503});nickname=x.nickname;nextChangeAt=Number(x.nextNicknameChangeAt)||0;if(x.blocked===true){profileState="blocked";say("Tài khoản Sổ Tay đang bị khóa. Vẫn xem được giftcode và cẩm nang. Liên hệ quản trị để mở khóa, rồi bấm Thử tải lại tài khoản.");render();return}profileState="ready";let prior="";if(nickname===null){try{if(localStorage.getItem("bhh-mini-nickname-lock-v2")==="1"){const v=String(localStorage.getItem("bhh-mini-nickname-v1")||"").normalize("NFKC").trim();if([...v].length>=2&&[...v].length<=20&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} _.-]*$/u.test(v))prior=v}}catch{}if(prior)nick.value=prior}say(nickname?"Đã đăng nhập · "+nickname:prior?"Đây là biệt danh khách đã dùng trên thiết bị. Kiểm tra rồi bấm Lưu để dùng cho tài khoản Google.":"Đặt biệt danh công khai để tham gia chat.");render()}
 catch(e){if(my===seq){profileState="error";say(profileError(e));render()}}}
 retry.onclick=()=>run(()=>sync(auth.currentUser));
 function selectMode(next){mode=next;const register=mode==="register";modeLogin.setAttribute("aria-pressed",String(!register));signup.setAttribute("aria-pressed",String(register));modeLogin.className="btn"+(!register?" primary":"");signup.className="btn"+(register?" primary":"");clearPasswords();say("");render()}
 modeLogin.onclick=()=>{if(!busy)selectMode("login")};signup.onclick=()=>{if(!busy)selectMode("register")};selectMode("login");
 loginForm.addEventListener("submit",e=>{e.preventDefault();if(mode!=="login"||current||!email.reportValidity()||!password.reportValidity())return;return run(async()=>{try{await f.signInWithEmailAndPassword(auth,email.value.trim(),password.value)}catch(e){say(e?.code==="auth/invalid-credential"?"Email hoặc mật khẩu không đúng. Nếu chưa có tài khoản, chọn Đăng ký.":"Chưa đăng nhập được. "+error(e))}finally{password.value=""}})});
 registerForm.addEventListener("submit",e=>{e.preventDefault();if(mode!=="register"||current)return;return registerAccount()});
 const registerAccount=()=>run(async()=>{
 if(!registerEmail.reportValidity()){say("Hãy nhập email hợp lệ.");return}if(!registerPassword.reportValidity()||!confirmPassword.reportValidity()){say("Nhập đầy đủ mật khẩu 12–128 ký tự.");return}
 if([...registerPassword.value].length<12||[...registerPassword.value].length>128){say("Đăng ký cần mật khẩu 12–128 ký tự.");return}
 if(confirmPassword.value!==registerPassword.value){say("Hai mật khẩu chưa khớp.");confirmPassword.focus();return}
 if(auth.currentUser){say("Bạn đã đăng nhập. Đăng xuất nếu muốn dùng tài khoản khác.");return}
 let result;try{result=await f.createUserWithEmailAndPassword(auth,registerEmail.value.trim(),registerPassword.value)}catch(e){say(e?.code==="auth/invalid-credential"?"Firebase chưa chấp nhận đăng ký (ĐĂNG KÝ CREDENTIAL). Kiểm tra email/mật khẩu; nếu đã dùng Google, hãy đăng nhập Google.":"Chưa đăng ký được. "+error(e));return}finally{clearPasswords()}
 // The account exists even if sending the verification email fails. Do not create it again.
 await sync(result.user);if(result.user.emailVerified)return;
 mailCooldown=Date.now()+60000;try{await f.sendEmailVerification(result.user);say("Đã tạo tài khoản và gửi liên kết xác minh. Kiểm tra hộp thư và thư rác.")}catch(e){say("Tài khoản đã tạo, nhưng chưa gửi được thư xác minh. "+error(e)+" Sau một phút, bấm Gửi lại email xác minh.")}
 });
 google.onclick=()=>{if(mode!=="login"||current)return;return run(async()=>{clearPasswords();await f.signInWithPopup(auth,new f.GoogleAuthProvider())})};
 reset.onclick=()=>{if(mode!=="login"||current)return;return run(async()=>{if(!email.reportValidity())return;if(Date.now()<mailCooldown){say("Vui lòng đợi một phút trước khi gửi lại.");return}mailCooldown=Date.now()+60000;try{await f.sendPasswordResetEmail(auth,email.value.trim())}catch{}say("Nếu tài khoản tồn tại, Firebase sẽ gửi liên kết đặt lại mật khẩu.")})};
 verify.onclick=()=>run(async()=>{if(!auth.currentUser)return;await f.reload(auth.currentUser);await auth.currentUser.getIdToken(true);await sync(auth.currentUser)});
 resend.onclick=()=>run(async()=>{if(!auth.currentUser){say("Hãy đăng nhập trước khi gửi lại thư xác minh.");return}if(auth.currentUser.emailVerified){await sync(auth.currentUser);return}if(Date.now()<mailCooldown){say("Vui lòng đợi một phút trước khi gửi lại.");return}mailCooldown=Date.now()+60000;try{await f.sendEmailVerification(auth.currentUser);say("Đã gửi lại thư xác minh. Kiểm tra cả thư rác.")}catch(e){say("Chưa gửi được thư xác minh. "+error(e))}});
 logout.onclick=()=>run(async()=>{await f.signOut(auth);clearPasswords();email.value="";registerEmail.value="";selectMode("login");await sync(null)});
 rename.onclick=()=>{if(nextChangeAt>Date.now()){say("Có thể đổi lại sau "+vn(nextChangeAt)+" (giờ VN).");return}renaming=true;nick.value=nickname||"";render();nick.focus()};
 cancelRename.onclick=()=>{renaming=false;nick.value="";render();say("Chưa đổi biệt danh.")};
 nickForm.addEventListener("submit",e=>{e.preventDefault();run(async()=>{const value=nick.value.trim();if([...value].length<2||[...value].length>20){say("Biệt danh phải có 2–20 ký tự.");return}if(renaming&&value!==nickname&&!confirm("Đổi biệt danh? Sau khi đổi, cần chờ 24 giờ để đổi tiếp."))return;try{const x=await req("POST",{nickname:value});nickname=x.nickname;nextChangeAt=Number(x.nextNicknameChangeAt)||0;renaming=false;nick.value="";say("Đã lưu biệt danh.");render()}catch(err){if(typeof err.nickname==="string")nickname=err.nickname;if(Number.isFinite(err.nextNicknameChangeAt))nextChangeAt=err.nextNicknameChangeAt;render();say(err.message+(nextChangeAt>Date.now()?" Có thể đổi lại sau "+vn(nextChangeAt)+" (giờ VN).":""))}})});
 say("Đang khôi phục phiên đăng nhập…");render();f.onAuthStateChanged(auth,sync,()=>{profileState="error";say("Chưa khôi phục được phiên đăng nhập. Thử tải lại.");render()});
 return {clearCredentials(){clearPasswords()},reload(){return sync(auth.currentUser)},async header(requireNickname=true){if(!auth.currentUser?.emailVerified||profileState!=="ready"||(requireNickname&&!nickname))return {};return {Authorization:"Bearer "+await auth.currentUser.getIdToken()}},get state(){return {signedIn:!!current,verified:!!current?.emailVerified&&profileState==="ready",nickname:profileState==="ready"||profileState==="blocked"?nickname:null,blocked:profileState==="blocked",loading:profileState==="restoring"||profileState==="loading"}}}
}
