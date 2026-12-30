"use strict";
(() => {
 const base=new URL("./",document.currentScript.src), install=document.getElementById("install-app"), notify=document.getElementById("notify-codes"), status=document.getElementById("app-status"), banner=document.getElementById("new-code-alert");
 const key="bhh-gift-notify",seenKey="bhh-gift-seen";let deferred=null,busy=false,registration=null;
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
 const granted=()=>typeof Notification!=="undefined"&&Notification.permission==="granted";
 const enabled=()=>read(key)==="on";
 function say(s){if(status)status.textContent=s}
 function renderNotify(){if(!notify)return;notify.textContent=enabled()?"🔔 Tắt thông báo":"🔔 Bật thông báo";notify.setAttribute("aria-pressed",String(enabled()));if(enabled())say(granted()?"Đang kiểm tra mã mới mỗi phút khi ứng dụng mở.":"Đang bật thông báo trong trang; thông báo hệ thống chưa được cấp quyền.")}
 if("serviceWorker" in navigator)registration=navigator.serviceWorker.register(new URL("sw.js",base),{scope:base.pathname}).catch(()=>null);
 window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;if(install)install.textContent="⬇ Cài ứng dụng"});
 window.addEventListener("appinstalled",()=>{deferred=null;if(install){install.disabled=true;install.textContent="✓ Đã cài ứng dụng"}say("Ứng dụng đã được cài.")});
 if(install){const standalone=window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;if(standalone){install.disabled=true;install.textContent="✓ Đã cài ứng dụng"}install.addEventListener("click",async()=>{if(deferred){const prompt=deferred;deferred=null;try{await prompt.prompt();const choice=await prompt.userChoice;say(choice.outcome==="accepted"?"Đã chấp nhận cài ứng dụng.":"Anh có thể cài lại bất cứ lúc nào.")}catch{say("Hãy mở menu trình duyệt để cài ứng dụng.")}}else say("Chrome/Edge: mở menu ⋮ → Cài ứng dụng hoặc Thêm vào màn hình chính. Safari iPhone: nút Chia sẻ → Thêm vào MH chính.")})}
 function validate(rows){if(!Array.isArray(rows))throw Error("data");const seen=new Set();for(const x of rows){if(!x||typeof x.code!=="string"||!x.code.trim()||seen.has(x.code)||!(x.expiresAt===null||(typeof x.expiresAt==="string"&&Number.isFinite(Date.parse(x.expiresAt)))))throw Error("data");seen.add(x.code)}return rows}
 async function readCodes(){const res=await fetch(new URL("giftcodes.json",base),{cache:"no-store"});if(!res.ok)throw Error("HTTP");return validate(await res.json())}
 function active(rows){return rows.filter(x=>x.expiresAt===null||Date.parse(x.expiresAt)>Date.now()).map(x=>x.code)}
 async function signal(codes){if(banner){banner.hidden=false;banner.textContent="🎁 Có "+codes.length+" giftcode mới: "+codes.join(", ")}
  if(granted()){const opts={body:codes.length>4?codes.slice(0,4).join(", ")+" và "+(codes.length-4)+" mã nữa":codes.join(", "),icon:new URL("assets/icon-192.png",base).href,tag:"bhh-giftcode-new"};
   try{const reg=registration&&await registration;if(reg?.showNotification)await reg.showNotification("Có giftcode mới!",opts);else new Notification("Có giftcode mới!",opts)}catch{say("Có mã mới; trình duyệt chưa hiển thị được thông báo hệ thống.")}}
 }
 async function compare(codes){if(!enabled())return;let prev;try{prev=JSON.parse(read(seenKey))}catch{}if(!Array.isArray(prev)){write(seenKey,JSON.stringify(codes));return}
  const known=new Set(prev),fresh=codes.filter(c=>!known.has(c));if(!write(seenKey,JSON.stringify(codes)))return;if(fresh.length)await signal(fresh)}
 async function refresh(){if(busy||(!enabled()&&!document.getElementById("grid")))return;busy=true;try{const rows=await readCodes();window.dispatchEvent(new CustomEvent("bhh:giftcodes",{detail:rows}));if(enabled()){const list=active(rows);if(navigator.locks?.request)await navigator.locks.request("bhh-giftcode-notify",()=>compare(list));else await compare(list)}}catch{if(enabled())say("Chưa kiểm tra được mã mới; sẽ thử lại khi có kết nối.")}finally{busy=false}}
 if(notify)notify.addEventListener("click",async()=>{if(enabled()){write(key,"off");renderNotify();say("Đã tắt thông báo mã mới.");if(banner)banner.hidden=true;return}notify.disabled=true;try{if(typeof Notification!=="undefined"&&Notification.permission==="default"){try{await Notification.requestPermission()}catch{}}
  const rows=await readCodes();if(!write(seenKey,JSON.stringify(active(rows)))||!write(key,"on"))throw Error("storage");window.dispatchEvent(new CustomEvent("bhh:giftcodes",{detail:rows}));renderNotify();say(granted()?"Đã bật thông báo. Mã mới sẽ được báo khi ứng dụng đang mở.":"Đã bật báo trong trang. Quyền thông báo hệ thống chưa được cấp.");}catch{say("Chưa bật được. Kiểm tra mạng và quyền lưu dữ liệu trình duyệt.")}finally{notify.disabled=false}});
 window.addEventListener("storage",e=>{if(e.key===key)renderNotify()});window.addEventListener("focus",refresh);document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});setInterval(refresh,60000);renderNotify();refresh();
})();
