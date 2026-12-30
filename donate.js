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

;(()=>{
const panel=document.querySelector("#thanks-board");if(!panel||panel.dataset.ready)return;panel.dataset.ready="1";
const url="https://bhh-giftcode-admin.buihuuhung.workers.dev/api/donation-thanks-public",status=panel.querySelector("#thanks-state"),list=panel.querySelector("#thanks-list"),refresh=panel.querySelector("#thanks-refresh");
const isEN=()=>window.BHHI18n?.language==="en";const t=(vi,en)=>isEN()?en:vi;
let rows=[],state="loading",busy=false;
function valid(r){return r&&typeof r.nickname==="string"&&r.nickname.trim()&&[...r.nickname].length<=40&&(r.amount===null||Number.isSafeInteger(r.amount)&&r.amount>0)&&typeof r.day==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(r.day)}
function draw(){if(!panel.isConnected)return;panel.querySelector("#thanks-title").textContent=t("Bảng tri ân thuyền trưởng","Captains' appreciation board");panel.querySelector("#thanks-intro").textContent=t("Cảm ơn mọi sự động viên, dù lớn hay nhỏ. Chỉ đăng biệt danh đã được đồng ý. Ủng hộ không mang lại đặc quyền.","Thank you for every kind gesture, big or small. Only consented nicknames are listed. Donations provide no perks.");refresh.textContent=t("Làm mới","Refresh");refresh.disabled=busy;status.textContent=state==="loading"?t("Đang đọc bảng tri ân…","Loading appreciation board…"):state==="error"?t("Chưa tải được bảng. Vui lòng thử lại.","Unable to load the board. Please retry."):!rows.length?t("Chưa có lời tri ân công khai. Cảm ơn bạn đã đồng hành!","No public acknowledgements yet. Thanks for sailing with us!"):"";list.replaceChildren();let rank=0,last=null,position=0;const fmt=new Intl.NumberFormat(isEN()?"en-US":"vi-VN");
 for(const r of rows){const item=document.createElement("li"),badge=document.createElement("span"),name=document.createElement("strong"),details=document.createElement("span");item.className="thanks-row";badge.className="thanks-rank";if(r.amount===null){badge.textContent="♥";badge.setAttribute("aria-label",t("Tri ân","Appreciation"))}else{position++;if(r.amount!==last){rank=position;last=r.amount}badge.textContent="#"+rank}
 name.textContent=r.nickname;details.className="thanks-detail";const date=r.day.split("-").reverse().join("/");details.textContent=(r.amount===null?t("Ủng hộ riêng tư","Private amount"):fmt.format(r.amount)+" ₫")+" · "+date;item.append(badge,name,details);list.append(item)}
}
async function load(){if(busy)return;busy=true;state="loading";draw();try{const r=await fetch(url,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw Error("HTTP");const j=await r.json();if(!Array.isArray(j.rows)||j.rows.length>1000||!j.rows.every(valid))throw Error("DATA");rows=j.rows;state="loaded"}catch{state="error"}finally{busy=false;draw()}}
refresh.addEventListener("click",load);const language=()=>{if(panel.isConnected)draw()};const route=()=>{if(panel.isConnected)return;window.removeEventListener("bhh:language",language);window.removeEventListener("bhh:route",route)};window.addEventListener("bhh:language",language);window.addEventListener("bhh:route",route);load();
})();
