// Loaded only when the administrator has configured Firebase. Credentials go
// directly to Firebase Auth SDK; the Sổ Tay Worker receives only ID tokens.
export async function mountAccount({host,api,config,onChange}){
 const [{initializeApp},f]=await Promise.all([
  import("https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js"),
  import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js")
 ]);
 const auth=f.initializeAuth(initializeApp(config,"bhh-sotay-chat"),{persistence:f.browserSessionPersistence,popupRedirectResolver:f.browserPopupRedirectResolver});auth.languageCode="vi";
 const n=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
 const button=text=>{const e=n("button",text,"btn");e.type="button";return e};
 const section=n("section","","support-account support-form"),title=n("h3","Tài khoản thuyền trưởng"),info=n("p","Đăng nhập để giữ biệt danh. Email và mật khẩu được Firebase xử lý; Sổ Tay chỉ lưu mã định danh đã băm và biệt danh.","support-notice"),status=n("p","","support-status");
 status.setAttribute("role","status");section.append(title,info,status);host.append(section);
 let current=null,nickname=null,busy=false,mailCooldown=0,seq=0;
 const say=s=>status.textContent=s;
 const form=n("form","","support-form"),email=n("input"),password=n("input"),login=n("button","Đăng nhập","btn primary"),signup=button("Đăng ký bằng email"),google=button("Đăng nhập Google"),reset=button("Quên mật khẩu"),logout=button("Đăng xuất"),verify=button("Tôi đã xác minh email"),resend=button("Gửi lại email xác minh"),nickForm=n("form","","support-form"),nick=n("input"),save=n("button","Lưu biệt danh","btn primary");
 email.type="email";email.autocomplete="email";email.maxLength=254;email.required=true;email.placeholder="Email";password.type="password";password.autocomplete="current-password";password.maxLength=128;password.required=true;password.placeholder="Mật khẩu";login.type="submit";
 nick.type="text";nick.maxLength=20;nick.required=true;nick.autocomplete="off";nick.placeholder="Biệt danh (2–20 ký tự)";save.type="submit";
 const label=(text,input)=>{const l=n("label",text,"support-field");l.append(input);return l};
 form.append(label("Email",email),label("Mật khẩu",password),login,signup,google,reset);nickForm.append(label("Biệt danh (chỉ đặt một lần)",nick),save);section.append(form,verify,resend,nickForm,logout);
 function render(){form.hidden=!!current;logout.hidden=!current;verify.hidden=!current||current.emailVerified;resend.hidden=verify.hidden;nickForm.hidden=!current?.emailVerified||!!nickname;
 onChange({signedIn:!!current,verified:!!current?.emailVerified,nickname})}
 function error(e){const code=e?.code||"";return code.includes("too-many-requests")?"Thử lại sau; đã đạt giới hạn.":code.includes("popup-blocked")?"Thiết bị chặn cửa sổ Google. Hãy mở web trong trình duyệt hoặc dùng email.":code.includes("weak-password")?"Mật khẩu chưa đủ mạnh.":code.includes("network")?"Mạng chưa ổn định, thử lại sau.":"Chưa thực hiện được. Kiểm tra thông tin hoặc thử lại sau."}
 async function run(fn){if(busy)return;busy=true;for(const e of [login,signup,google,reset,verify,resend,save,logout])e.disabled=true;try{await fn()}catch(e){say(error(e))}finally{busy=false;for(const e of [login,signup,google,reset,verify,resend,save,logout])e.disabled=false}}
 async function req(method="GET",body){const user=auth.currentUser;if(!user?.emailVerified)throw Error("not verified");const bearer=await user.getIdToken();const r=await fetch(api+"/api/mini-account",{method,headers:{Authorization:"Bearer "+bearer,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{}),credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(12000)}),x=await r.json();if(!r.ok)throw Object.assign(Error("account unavailable"),{message:x.error||"Dịch vụ tài khoản chưa sẵn sàng."});return x}
 async function sync(user){const my=++seq;current=user;nickname=null;render();if(!user){say("Đăng nhập để gửi tin khi phòng yêu cầu tài khoản.");return}if(!user.emailVerified){say("Hãy mở thư xác minh của Firebase, sau đó bấm Tôi đã xác minh email.");return}
 try{const x=await req();if(my!==seq)return;nickname=typeof x.nickname==="string"?x.nickname:null;say(nickname?"Đã đăng nhập · "+nickname:"Đặt biệt danh công khai để tham gia chat.");render()}catch{if(my===seq)say("Chưa kiểm tra được tài khoản trên Sổ Tay. Thử đăng nhập lại.")}}
 form.addEventListener("submit",e=>{e.preventDefault();run(async()=>{try{await f.signInWithEmailAndPassword(auth,email.value.trim(),password.value)}finally{password.value=""}})});
 signup.onclick=()=>run(async()=>{if(!email.reportValidity()||!password.reportValidity())return;if([...password.value].length<12){say("Đăng ký cần mật khẩu tối thiểu 12 ký tự.");return}try{const result=await f.createUserWithEmailAndPassword(auth,email.value.trim(),password.value);await f.sendEmailVerification(result.user);mailCooldown=Date.now()+60000;say("Đã gửi liên kết xác minh. Kiểm tra hộp thư và thư rác.")}finally{password.value=""}});
 google.onclick=()=>run(async()=>{password.value="";await f.signInWithPopup(auth,new f.GoogleAuthProvider())});
 reset.onclick=()=>run(async()=>{if(!email.reportValidity())return;if(Date.now()<mailCooldown){say("Vui lòng đợi một phút trước khi gửi lại.");return}mailCooldown=Date.now()+60000;try{await f.sendPasswordResetEmail(auth,email.value.trim())}catch{}say("Nếu tài khoản tồn tại, Firebase sẽ gửi liên kết đặt lại mật khẩu.")});
 verify.onclick=()=>run(async()=>{if(!auth.currentUser)return;await f.reload(auth.currentUser);await auth.currentUser.getIdToken(true);await sync(auth.currentUser)});
 resend.onclick=()=>run(async()=>{if(!auth.currentUser||Date.now()<mailCooldown){say("Vui lòng đợi một phút trước khi gửi lại.");return}mailCooldown=Date.now()+60000;await f.sendEmailVerification(auth.currentUser);say("Đã gửi lại thư xác minh.")});
 logout.onclick=()=>run(async()=>{await f.signOut(auth);password.value="";email.value="";await sync(null)});
 nickForm.addEventListener("submit",e=>{e.preventDefault();run(async()=>{try{const x=await req("POST",{nickname:nick.value.trim()});nickname=x.nickname;say("Đã lưu biệt danh.");render()}catch(err){say(err.message)}})});
 f.onAuthStateChanged(auth,sync,()=>say("Dịch vụ đăng nhập tạm thời không khả dụng."));render();
 return {async header(){if(!auth.currentUser?.emailVerified||!nickname)return {};return {Authorization:"Bearer "+await auth.currentUser.getIdToken()}},get state(){return {signedIn:!!current,verified:!!current?.emailVerified,nickname}}}
}
