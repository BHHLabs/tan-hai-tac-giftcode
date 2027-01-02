"use strict";
(()=>{
let data=[],ready=false,filter="all",visibleKey="",toastTimeout,codeGroups=[],groupPending=null;
const appBase=new URL("./",document.currentScript.src),mascotToastAsset=new URL("assets/mam-hai-tac-blink.webp?v=3",appBase).href,giftcodeURL=new URL("giftcodes.json",appBase);
const usedKey="bhh-gift-used-v1";let used=new Set();
function loadUsed(){try{const v=JSON.parse(localStorage.getItem(usedKey)||"[]");if(Array.isArray(v))used=new Set(v.filter(x=>typeof x==="string").slice(-500))}catch{}}
loadUsed();
const onlyUnused=document.getElementById("only-unused"),usedCount=document.getElementById("used-count");
const categorySelect=document.getElementById("gift-category-filter"),categoryWrap=document.getElementById("gift-category-wrap");const grid=document.getElementById("grid"),search=document.getElementById("search"),filters=[...document.querySelectorAll(".filters button")];
if(!grid||!search)return;let toast=document.getElementById("toast");
// A direct-open non-home page has no global toast; SPA replaces only <main>.
// Create the persistent live region on first Giftcode mount, without reloading the site.
if(!toast){toast=document.createElement("div");toast.id="toast";toast.className="toast";toast.setAttribute("role","status");toast.setAttribute("aria-live","polite");document.body.append(toast)}
const controller=new AbortController(),signal=controller.signal;let ticker;window.addEventListener("bhh:route-leave",()=>{controller.abort();clearInterval(ticker);clearTimeout(toastTimeout);toast.replaceChildren()},{once:true});
const NEW_WINDOW=48*3600000;
function isNewCode(x,now){const v=Object.hasOwn(x,"newBadgeAt")?x.newBadgeAt:x.addedAt,t=typeof v==="string"?Date.parse(v):NaN;return Number.isFinite(t)&&t<=now&&now-t<NEW_WINDOW}
const activeAt=now=>data.filter(x=>x.expiresAt===null||Date.parse(x.expiresAt)>now);
function kind(x){return x.kind==="starter"&&x.expiresAt===null?"starter":x.expiresAt===null?"unknown":"timed"}
function create(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
const dateFmt=new Intl.DateTimeFormat("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",day:"2-digit",month:"2-digit",year:"numeric"});
function countdown(ms){const s=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return(d?d+" ngày ":"")+String(h).padStart(2,"0")+"g "+String(m).padStart(2,"0")+"p "+String(s%60).padStart(2,"0")+"s"}
function showToast(msg,successful=false){const line=create("span","toast-line");if(successful){const icon=create("img","toast-mascot");icon.src=window.BHHMamAppearance?.toastAsset||mascotToastAsset;icon.alt="";icon.width=42;icon.height=42;icon.decoding="async";line.append(create("strong","toast-title",msg),create("small","toast-subtitle","Chúc thuyền trưởng nhận quà vui vẻ!"));toast.replaceChildren(icon,line)}else{line.textContent=msg;toast.replaceChildren(line)}clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>toast.replaceChildren(),2500)}
function fallbackCopy(code){const t=document.createElement("textarea");t.value=code;Object.assign(t.style,{position:"fixed",opacity:"0"});t.setAttribute("readonly","");document.body.append(t);t.select();try{if(!document.execCommand("copy"))throw Error("copy")}finally{t.remove()}}
async function copyCode(x,b){if(x.expiresAt!==null&&Date.parse(x.expiresAt)<=Date.now()){tick();showToast("Mã đã hết hạn.");return}try{try{if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(x.code);else fallbackCopy(x.code)}catch{fallbackCopy(x.code)}b.classList.add("copied");b.lastChild.textContent="✓ Đã chép";showToast("Đã sao chép mã!",true);setTimeout(()=>{b.classList.remove("copied");b.lastChild.textContent="Chép mã"},1600)}catch{showToast("Chưa sao chép được. Hãy giữ vào mã để sao chép.")}}
function card(x,now){const k=kind(x),art=create("article","card "+k),top=create("div","card-top"),badge=create("span","badge "+k,k==="starter"?"TÂN THỦ":k==="timed"?"CÒN HẠN":"CHƯA RÕ HẠN");
top.append(badge);if(isNewCode(x,now)){const fresh=create("span","new-code-badge","NEW");fresh.setAttribute("aria-label","Mã mới");top.append(fresh);art.classList.add("new-code")}const code=create("div","code",x.code);const meta=create("div","meta",k==="starter"?"Không có hạn sử dụng":k==="unknown"?"Chưa có thông tin hạn dùng":"Hạn dùng đến hết "+dateFmt.format(new Date(Date.parse(x.expiresAt)-1)));
if(k==="timed"){const t=create("span","timer");t.dataset.expiry=x.expiresAt;meta.append(t)}const b=create("button","copy");b.type="button";b.setAttribute("aria-label","Sao chép mã "+x.code);b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><span>Chép mã</span>';b.addEventListener("click",()=>copyCode(x,b));art.append(top,code,meta);if(Array.isArray(x.rewards)&&x.rewards.length){const rewards=create("details","code-rewards"),summary=create("summary","","Phần quà trong code"),list=create("ul","");for(const value of x.rewards)if(typeof value==="string")list.append(create("li","",value));rewards.append(summary,list);art.append(rewards)}const done=create("label","code-used"),check=create("input","");check.type="checkbox";check.checked=used.has(x.code);check.dataset.code=x.code;check.setAttribute("aria-label","Đã nhập mã "+x.code);const label=create("span","","Đã nhập");done.append(check,label);check.addEventListener("change",()=>{if(check.checked)used.add(x.code);else used.delete(x.code);try{localStorage.setItem(usedKey,JSON.stringify([...used].slice(-500)))}catch{showToast("Chỉ đánh dấu trong phiên này; bộ nhớ trình duyệt không khả dụng.")}tick()});art.classList.toggle("redeemed",check.checked);art.append(done,b);return art}
function group(label,k,items,now){const wrap=create("section","code-group"),head=create("div","group-head"),title=create("h3","group-title");title.append(create("span","group-dot "+k),document.createTextNode(label));head.append(title,create("small","",items.length+" mã"));const g=create("div","grid");for(const x of items)g.append(card(x,now));wrap.append(head,g);return wrap}
function normalizePublicGroups(x){if(!x||!Array.isArray(x.groups)||x.groups.length>50)throw Error("groups");const seen=new Set();return x.groups.map(g=>{if(!g||typeof g.id!=="string"||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(g.id)||seen.has(g.id)||typeof g.name!=="string"||!g.name.trim()||g.name.length>40)throw Error("groups");seen.add(g.id);return {id:g.id,name:g.name}})}
function displayCodeGroups(base,groups,selected="all"){if(selected==="all")return base.filter(g=>g[2].length);const known=new Set(groups.map(g=>g.id));if(selected==="")return base.map(([name,type,items])=>[name,type,items.filter(r=>!known.has(r.groupId))]).filter(g=>g[2].length);const target=groups.find(g=>g.id===selected);if(!target)return base.filter(g=>g[2].length);const items=base.flatMap(g=>g[2]).filter(r=>r.groupId===selected);return items.length?[[target.name,"timed",items]]:[]}
function syncCategorySelect(){if(!categorySelect||!categoryWrap)return;const visible=activeAt(Date.now()),g=codeGroups.filter(x=>visible.some(r=>r.groupId===x.id));const current=categorySelect.dataset.groupList===undefined?"all":categorySelect.value;const signature=JSON.stringify(g);if(categorySelect.dataset.groupList!==signature){categorySelect.dataset.groupList=signature;categorySelect.replaceChildren();const add=(id,name)=>{const o=create("option","",name);o.value=id;categorySelect.append(o)};add("all","Tất cả mục");add("","Chưa phân mục");for(const x of g)add(x.id,x.name);categorySelect.value=current==="all"||current===""||g.some(x=>x.id===current)?current:"all"}categoryWrap.hidden=!g.length; if(!g.length)categorySelect.value="all"}
function loadCodeGroups(){if(groupPending)return groupPending;const url=new URL("giftcode-groups.json",appBase);url.searchParams.set("_refresh",Date.now());groupPending=fetch(url,{cache:"no-store",signal}).then(r=>{if(!r.ok)throw Error("groups");return r.json()}).then(x=>{if(signal.aborted)return;codeGroups=normalizePublicGroups(x);if(ready)tick()}).catch(()=>{}).finally(()=>{groupPending=null});return groupPending}
function tick(){if(!ready||!grid.isConnected||signal.aborted)return;const now=Date.now(),active=activeAt(now),freshFirst=(a,b)=>Number(isNewCode(b,now))-Number(isNewCode(a,now)),starter=active.filter(x=>kind(x)==="starter").sort(freshFirst),timed=active.filter(x=>kind(x)==="timed").sort((a,b)=>freshFirst(a,b)||Date.parse(a.expiresAt)-Date.parse(b.expiresAt)),unknown=active.filter(x=>kind(x)==="unknown").sort(freshFirst);
const reminder=document.getElementById("expiry-reminder");if(reminder){const expiring=timed.filter(x=>!used.has(x.code)&&Date.parse(x.expiresAt)-now<=86400000);const label=expiring.length?("Bạn ơi, "+expiring.slice(0,3).map(x=>x.code).join(", ")+(expiring.length>3?" và "+(expiring.length-3)+" mã khác":"")+" sắp hết hạn! Bạn đã nhập chưa? Nếu chưa, tranh thủ nhập đi nha.").trim():"";reminder.hidden=!label;if(reminder.textContent!==label)reminder.textContent=label}
document.getElementById("starter-count").textContent=starter.length;document.getElementById("timed-count").textContent=timed.length;document.getElementById("all-count").textContent="("+active.length+")";
if(usedCount)usedCount.textContent=active.filter(x=>used.has(x.code)).length+" / "+active.length+" mã đã nhập";
const q=search.value.trim().toLocaleLowerCase("vi"),match=x=>x.code.toLocaleLowerCase("vi").includes(q)&&(!onlyUnused?.checked||!used.has(x.code));
let groups=[];if(filter==="all"||filter==="starter")groups.push(["Giftcode tân thủ","starter",starter.filter(match)]);if(filter==="all"||filter==="timed")groups.push(["Giftcode có hạn","timed",timed.filter(match)]);if(filter==="all")groups.push(["Giftcode chưa rõ hạn","unknown",unknown.filter(match)]);
syncCategorySelect();const chosen=categorySelect?.value??"all";groups=displayCodeGroups(groups,codeGroups,chosen);const key=JSON.stringify([filter,chosen,q,groups,active.filter(x=>isNewCode(x,now)).map(x=>x.code)]);if(key!==visibleKey){visibleKey=key;grid.replaceChildren();if(!groups.length)grid.append(create("div","empty",active.length?"Không có mã phù hợp.":"Hiện chưa có giftcode."));else for(const g of groups)grid.append(group(...g,now))}
grid.querySelectorAll(".code-used input").forEach(e=>{e.checked=used.has(e.dataset.code);e.closest(".card")?.classList.toggle("redeemed",e.checked)});
grid.querySelectorAll(".timer").forEach(e=>{const ms=Date.parse(e.dataset.expiry)-now,soon=ms>0&&ms<=86400000;e.textContent="Còn "+countdown(ms);const card=e.closest(".card");if(card){card.classList.toggle("expiring",soon);const badge=card.querySelector(".badge");if(badge)badge.textContent=soon?"SẮP HẾT HẠN":"CÒN HẠN"}})}
function sharedGiftRead(url,force=false){
 const broker=window.BHHGiftData||(window.BHHGiftData={pending:null,current:null,serial:0});
 if(broker.pending&&!force)return broker.pending;
 const prior=broker.current,ac=new AbortController(),timer=setTimeout(()=>ac.abort(),force?8000:12000),request=new URL(url,location.href),entry={ac,promise:null};
 // Each real request has a fresh URL so later background reads cannot restore a stale CDN result.
 broker.serial=(broker.serial||0)+1;request.searchParams.set("_refresh",Date.now()+"-"+broker.serial);
 const run=Promise.resolve().then(async()=>{try{
   const res=await fetch(request,{cache:"no-store",signal:ac.signal});if(!res.ok)throw Error("HTTP");const rows=await res.json();if(!Array.isArray(rows))throw Error("data");const seen=new Set();for(const x of rows){if(!x||typeof x.code!=="string"||!x.code.trim()||seen.has(x.code)||!(x.expiresAt===null||(typeof x.expiresAt==="string"&&Number.isFinite(Date.parse(x.expiresAt)))))throw Error("data");seen.add(x.code)}
   return broker.current!==entry?broker.current.promise:rows;
 }catch(e){if(broker.current!==entry)return broker.current.promise;throw e}finally{clearTimeout(timer);if(broker.current===entry)broker.pending=null}});
 entry.promise=run;broker.current=entry;broker.pending=run;if(force&&prior&&prior!==entry)prior.ac?.abort();return run;
}
const refreshButton=document.getElementById("refresh-codes"),refreshStatus=document.getElementById("code-refresh-status");let loadPending=null;
if(window.BHH_EN_DICTIONARY)Object.assign(window.BHH_EN_DICTIONARY,{"Làm mới code":"Refresh codes","Đang làm mới…":"Refreshing…","Danh sách được kiểm tra định kỳ khi trang mở.":"The list is checked periodically while the page is open.","Đã làm mới danh sách code.":"Giftcode list refreshed.","Không làm mới được; vẫn hiển thị dữ liệu gần nhất.":"Refresh failed; showing the last valid list.","Chưa tải được giftcode. Hãy thử lại.":"Could not load giftcodes. Try again.","Mục giftcode":"Giftcode category","Tất cả mục":"All categories","Chưa phân mục":"Uncategorized"});
function refreshState(busy,status,state=""){
 if(refreshButton){refreshButton.disabled=busy;refreshButton.setAttribute("aria-busy",String(busy));const label=refreshButton.querySelector("span");if(label)label.textContent=busy?"Đang làm mới…":"Làm mới code"}
 if(refreshStatus){refreshStatus.textContent=status;refreshStatus.dataset.state=state}
}
function load(manual=false){
 if(loadPending)return loadPending;
 refreshState(true,"Đang làm mới…");
 loadPending=Promise.resolve().then(async()=>{try{
  const response=typeof window.BHHGiftRefresh==="function"?await window.BHHGiftRefresh(manual===true):{ok:true,rows:await sharedGiftRead(giftcodeURL,manual===true)};
  if(!response?.ok||!Array.isArray(response.rows))throw Error("refresh");
  if(signal.aborted||!grid.isConnected)return;data=response.rows;ready=true;tick();loadCodeGroups();refreshState(false,manual===true?"Đã làm mới danh sách code.":"Danh sách được kiểm tra định kỳ khi trang mở.","success");
 }catch{
  if(signal.aborted||!grid.isConnected)return;
  if(ready){tick();refreshState(false,"Không làm mới được; vẫn hiển thị dữ liệu gần nhất.","error");return}
  const error=create("div","empty","Chưa tải được giftcode. ");const b=create("button","btn primary","Thử lại");b.addEventListener("click",()=>load(true));error.append(b);grid.replaceChildren(error);refreshState(false,"Chưa tải được giftcode. Hãy thử lại.","error");
 }finally{loadPending=null}});
 return loadPending;
}
refreshButton?.addEventListener("click",()=>load(true),{signal});
window.addEventListener("bhh:giftcodes",event=>{if(Array.isArray(event.detail)){data=event.detail;ready=true;tick();loadCodeGroups()}},{signal});
categorySelect?.addEventListener("change",tick);onlyUnused?.addEventListener("change",tick);window.addEventListener("storage",e=>{if(e.key===usedKey){loadUsed();tick()}},{signal});search.addEventListener("input",tick);filters.forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.filter;filters.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));tick()}));document.addEventListener("visibilitychange",tick,{signal});window.addEventListener("focus",tick,{signal});ticker=setInterval(tick,1000);load();
})();

