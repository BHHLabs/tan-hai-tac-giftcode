"use strict";(()=>{
const root=new URL(".",document.currentScript.src),panel=document.querySelector("#donate-panel");if(!panel||panel.dataset.ready)return;panel.dataset.ready="1";
const $=id=>panel.querySelector("#"+id),status=$("donate-status"),details=$("donate-details"),qrbox=$("donate-qrbox");
function say(x){status.textContent=x}
function valid(x){return x&&x.enabled===true&&typeof x.bank==="string"&&x.bank.trim()&&x.bank.length<=80&&typeof x.account==="string"&&/^[0-9]{3,32}$/.test(x.account)&&typeof x.recipient==="string"&&x.recipient.trim()&&x.recipient.length<=100}
async function copy(value,label){try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value);else{const field=document.createElement("textarea");field.value=value;field.style.position="fixed";field.style.opacity="0";document.body.append(field);field.select();const ok=document.execCommand("copy");field.remove();if(!ok)throw Error("copy")}say("Đã sao chép "+label+".")}catch{say("Không sao chép tự động được, vui lòng chọn và sao chép số tài khoản.")}}
fetch(new URL("donate.json",root),{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("HTTP");return r.json()}).then(x=>{
 if(!panel.isConnected)return;if(!valid(x)){say("Hiện chưa mở thông tin ủng hộ.");return}
 $("donate-bank").textContent=x.bank;$("donate-account").textContent=x.account;$("donate-recipient").textContent=x.recipient;
 $("donate-copy").addEventListener("click",()=>copy(x.account,"số tài khoản"));details.hidden=false;
 if(typeof x.qr==="string"&&/^assets\/donate-qr-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.(png|jpg)$/.test(x.qr)){
  const image=$("donate-image");image.addEventListener("load",()=>{qrbox.hidden=false;$("donate-noqr").hidden=true},{once:true});image.addEventListener("error",()=>{qrbox.hidden=true;$("donate-noqr").hidden=false},{once:true});image.src=new URL(x.qr,root).href;
 }
 say("Cảm ơn anh em thuyền trưởng đã đồng hành.");
}).catch(()=>{if(panel.isConnected)say("Chưa tải được thông tin ủng hộ. Vui lòng thử lại sau.")})
})();
