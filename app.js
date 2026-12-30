"use strict";
let data=[],ready=false;
const grid=document.getElementById("grid"),search=document.getElementById("search"),total=document.getElementById("total"),toast=document.getElementById("toast");
const activeAt=(now)=>data.filter(x=>x.expiresAt===null||Date.parse(x.expiresAt)>now);
let visibleKey="",toastTimeout;
function countdown(ms){const s=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return (d?d+" ngày ":"")+String(h).padStart(2,"0")+"g "+String(m).padStart(2,"0")+"p "+String(s%60).padStart(2,"0")+"s"}
const dateFmt=new Intl.DateTimeFormat("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",day:"2-digit",month:"2-digit",year:"numeric"});
function element(tag,cls,content){const e=document.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;return e}
function showToast(message){toast.textContent=message;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>toast.textContent="",2600)}
async function copyCode(code, button, expiresAt){if(expiresAt!==null&&Date.parse(expiresAt)<=Date.now()){tick();showToast("Mã đã hết hạn.");return}try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(code)}else{fallbackCopy(code)}button.lastChild.textContent="Đã sao chép";showToast("Đã sao chép: "+code);setTimeout(()=>{button.lastChild.textContent="Sao chép mã"},1500)}catch(e){try{fallbackCopy(code);showToast("Đã sao chép: "+code)}catch(e2){showToast("Chưa sao chép được. Hãy giữ vào mã để sao chép.")}}}
function fallbackCopy(code){const t=document.createElement("textarea");t.value=code;t.style.position="fixed";t.style.opacity="0";t.setAttribute("readonly","");document.body.append(t);t.select();try{if(!document.execCommand("copy"))throw Error("copy")}finally{t.remove()}}
function makeCard(x){const card=element("article","card");const top=element("div","card-top");top.append(element("span","code",x.code),element("span",x.expiresAt===null?"active unknown":"active",x.expiresAt===null?"Chưa rõ hạn":"Còn hạn"));const meta=element("div","meta",x.expiresAt===null?"Chưa có thông tin hạn dùng":"Hạn dùng đến hết "+dateFmt.format(new Date(Date.parse(x.expiresAt)-1)));if(x.expiresAt!==null){const timer=element("span","timer");timer.dataset.expiry=x.expiresAt;meta.append(timer)}const b=element("button","copy");b.type="button";b.setAttribute("aria-label","Sao chép mã "+x.code);b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><span>Sao chép mã</span>';b.addEventListener("click",()=>copyCode(x.code,b,x.expiresAt));card.append(top,meta,b);return card}
function tick(){if(!ready)return;const now=Date.now(),active=activeAt(now),q=search.value.trim().toLocaleLowerCase("vi"),shown=active.filter(x=>x.code.toLocaleLowerCase("vi").includes(q));total.textContent=active.length;const key=JSON.stringify([q,shown]);if(key!==visibleKey){visibleKey=key;grid.replaceChildren();if(!shown.length){grid.append(element("div","empty",active.length?"Không tìm thấy mã phù hợp.":"Hiện chưa có giftcode. Hãy quay lại khi có mã mới."))}else{shown.forEach(x=>grid.append(makeCard(x)))}}grid.querySelectorAll(".timer").forEach(e=>e.textContent="Còn "+countdown(Date.parse(e.dataset.expiry)-now))}
search.addEventListener("input",tick);document.addEventListener("visibilitychange",tick);window.addEventListener("focus",tick);setInterval(tick,1000);
async function loadGiftcodes(){
  try{
    const response=await fetch("giftcodes.json",{cache:"no-store"});
    if(!response.ok)throw new Error("HTTP "+response.status);
    const rows=await response.json();
    if(!Array.isArray(rows))throw new Error("Invalid data");
    const seen=new Set();
    for(const x of rows){
      if(!x||typeof x.code!=="string"||!x.code.trim()||seen.has(x.code)||!(x.expiresAt===null||(typeof x.expiresAt==="string"&&Number.isFinite(Date.parse(x.expiresAt)))))throw new Error("Invalid giftcode");
      seen.add(x.code);
    }
    data=rows;ready=true;visibleKey="";tick();
  }catch(err){ready=false;total.textContent="—";const message=element("div","empty","Chưa tải được danh sách giftcode.");const retry=element("button","retry","Thử lại");retry.type="button";retry.addEventListener("click",loadGiftcodes);message.append(retry);grid.replaceChildren(message)}
}
loadGiftcodes();
