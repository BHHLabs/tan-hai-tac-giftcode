"use strict";
(() => {
 const base=new URL("./",document.currentScript.src);let install,notify,status,banner,sound;const bound=new WeakSet();function refs(){install=document.getElementById("install-app");notify=document.getElementById("notify-codes");status=document.getElementById("app-status");banner=document.getElementById("new-code-alert");sound=document.getElementById("notify-sound")}refs();
 const key="bhh-gift-notify",seenKey="bhh-gift-seen",soundKey="bhh-gift-sound";let deferred=null,busy=false,registration=null;
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
 const granted=()=>typeof Notification!=="undefined"&&Notification.permission==="granted";
 const enabled=()=>read(key)==="on";
 const soundOn=()=>read(soundKey)==="on";
 let audioContext=null,lastRing=0;
 async function unlockSound(){if(!soundOn())return false;try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;if(!audioContext||audioContext.state==="closed")audioContext=new Audio();if(audioContext.state==="suspended")await audioContext.resume();return audioContext.state==="running"}catch{return false}}
 function ring(kind,preview=false){
  if(!soundOn()||(!preview&&!enabled())||document.hidden||audioContext?.state!=="running")return false;
  const now=Date.now();if(!preview&&now-lastRing<1200)return false;
  try{const t=audioContext.currentTime+.015;const f=kind==="expiry"?660:880;for(const delay of [0,.16]){const osc=audioContext.createOscillator(),gain=audioContext.createGain();osc.type="sine";osc.frequency.setValueAtTime(f,t+delay);gain.gain.setValueAtTime(.001,t+delay);gain.gain.exponentialRampToValueAtTime(.075,t+delay+.012);gain.gain.exponentialRampToValueAtTime(.001,t+delay+.19);osc.connect(gain);gain.connect(audioContext.destination);osc.onended=()=>{osc.disconnect();gain.disconnect()};osc.start(t+delay);osc.stop(t+delay+.2)}lastRing=now;return true}catch{return false}
 }
 function renderSound(){if(!sound)return;sound.textContent=soundOn()?"🔊 Tắt chuông":"🔈 Bật chuông";sound.setAttribute("aria-pressed",String(soundOn()))}
 // Unlock only from an actual user gesture; never replay old alerts on page load.
 window.addEventListener("pointerdown",()=>{if(soundOn())void unlockSound()},{passive:true});
 window.addEventListener("keydown",()=>{if(soundOn())void unlockSound()});

 function say(s){if(status)status.textContent=s}
 function renderNotify(){if(!notify)return;notify.textContent=enabled()?"🔔 Tắt thông báo":"🔔 Bật thông báo";notify.setAttribute("aria-pressed",String(enabled()));if(enabled())say(granted()?"Đang kiểm tra mã mới và mã sắp hết hạn mỗi phút khi ứng dụng mở.":"Đang bật thông báo trong trang; thông báo hệ thống chưa được cấp quyền.")}
 if("serviceWorker" in navigator)registration=navigator.serviceWorker.register(new URL("sw.js",base),{scope:base.pathname}).catch(()=>null);
 window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;if(install)install.textContent="⬇ Cài ứng dụng"});
 window.addEventListener("appinstalled",()=>{deferred=null;if(install){install.disabled=true;install.textContent="✓ Đã cài ứng dụng"}say("Ứng dụng đã được cài.")});
 function validate(rows){if(!Array.isArray(rows))throw Error("data");const seen=new Set();for(const x of rows){if(!x||typeof x.code!=="string"||!x.code.trim()||seen.has(x.code)||!(x.expiresAt===null||(typeof x.expiresAt==="string"&&Number.isFinite(Date.parse(x.expiresAt)))))throw Error("data");seen.add(x.code)}return rows}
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
async function readCodes(force=false){return validate(await sharedGiftRead(new URL("giftcodes.json",base),force))}
 function active(rows){return rows.filter(x=>x.expiresAt===null||Date.parse(x.expiresAt)>Date.now()).map(x=>x.code)}
 const noticeDefaults={automatic:{enabled:true,title:"🎁 Kho báu mới cập bến!",single:"Thuyền trưởng ơi! Mã {code} vừa xuất hiện. Mau mở Sổ Tay HTDC để nhận quà nhé!",multi:"Thuyền trưởng ơi! Có {count} mã mới: {codes}. Mau mở Sổ Tay HTDC để nhận quà nhé!"},announcement:{enabled:false,system:false,title:"",body:"",startDate:"",endDate:"",id:""}};
 let noticeSettings=noticeDefaults;
 function noticePlain(v,max){return typeof v==="string"&&v.length<=max&&!/[\u0000-\u001f\u007f-\u009f<>]/.test(v)}
 function noticeTemplate(v,max){return noticePlain(v,max)&&!!v.trim()&&!/[{}]/.test(v.replace(/\{(?:code|codes|count)\}/g,""))}
 function formatNotice(s,codes){const show=codes.slice(0,4).join(", ")+(codes.length>4?" và "+(codes.length-4)+" mã nữa":"");return s.replace(/\{(code|codes|count)\}/g,(_,k)=>k==="code"?codes[0]||"":k==="codes"?show:String(codes.length))}
 function noticeValidDay(s){return typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+"T00:00:00Z"))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s}
 function noticeParse(x){const a=x?.automatic,g=x?.announcement;let automatic=noticeDefaults.automatic,announcement=noticeDefaults.announcement;if(a&&typeof a.enabled==="boolean"&&noticeTemplate(a.title,80)&&noticeTemplate(a.single,320)&&noticeTemplate(a.multi,320))automatic={enabled:a.enabled,title:a.title,single:a.single,multi:a.multi};if(g&&typeof g.enabled==="boolean"&&typeof g.system==="boolean"&&noticePlain(g.title,80)&&noticePlain(g.body,400)&&(!g.enabled||g.title.trim()&&g.body.trim())&&typeof g.id==="string"&&(!g.enabled||/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(g.id))&&((g.startDate===""&&g.endDate==="")||(noticeValidDay(g.startDate)&&noticeValidDay(g.endDate)&&g.startDate<=g.endDate)))announcement={enabled:g.enabled,system:g.system,title:g.title,body:g.body,id:g.id,startDate:g.startDate,endDate:g.endDate};return {automatic,announcement}}
 function noticeToday(){return new Date(Date.now()+7*3600000).toISOString().slice(0,10)}
 function activeAnnouncement(g){const day=noticeToday();return g.enabled&&(!g.startDate||(day>=g.startDate&&day<=g.endDate))}
 function renderAnnouncement(){const g=noticeSettings.announcement,old=document.getElementById("bhh-general-notice");if(!activeAnnouncement(g)){old?.remove();return}if(old?.dataset.noticeId===g.id)return;old?.remove();const header=document.querySelector("header.header");if(!header)return;const box=document.createElement("aside");box.id="bhh-general-notice";box.className="shell general-notice";box.dataset.noticeId=g.id;box.setAttribute("aria-label","Thông báo chung");const icon=document.createElement("span");icon.className="general-notice-icon";icon.textContent="🔔";icon.setAttribute("aria-hidden","true");const content=document.createElement("div"),title=document.createElement("strong"),body=document.createElement("p");title.textContent=g.title;body.textContent=g.body;content.append(title,body);box.append(icon,content);header.after(box)}
 const announcementSeen="bhh-announcement-seen-v1";
 async function maybeAnnouncement(){const g=noticeSettings.announcement;if(!activeAnnouncement(g)||!g.system||!enabled()||!granted())return;
  const send=async()=>{let list;try{list=JSON.parse(read(announcementSeen)||"[]");if(!Array.isArray(list))list=[]}catch{list=[]}if(list.includes(g.id)||!write(announcementSeen,JSON.stringify([...list,g.id].slice(-100))))return;
   const tr=s=>window.BHHI18n?.t(s)||s,opts={body:tr(g.body),icon:window.BHHBrandIcon||new URL("assets/handbook-icon-192.png?v=4",base).href,tag:"bhh-announcement-"+g.id,data:{url:base.href}};
   try{const reg=registration&&await registration;if(reg?.showNotification)await reg.showNotification(tr(g.title),opts);else new Notification(tr(g.title),opts)}catch{}
  };
  if(navigator.locks?.request)await navigator.locks.request("bhh-general-notice",send);else await send();
 }
 async function readNotices(){
  try{const r=await fetch(new URL("notices.json",base),{cache:"no-store"});if(!r.ok)throw Error("HTTP");noticeSettings=noticeParse(await r.json())}catch{noticeSettings={automatic:noticeSettings.automatic,announcement:noticeDefaults.announcement}}
  renderAnnouncement();await maybeAnnouncement()
 }
 async function signal(codes){const a=noticeSettings.automatic;if(!a.enabled)return;const sounded=ring("new"),title=formatNotice(a.title,codes),body=formatNotice(codes.length===1?a.single:a.multi,codes);if(banner){banner.hidden=false;banner.textContent=title+" "+body}
  if(granted()){const tr=s=>window.BHHI18n?.t(s)||s,opts={body:tr(body),icon:window.BHHBrandIcon||new URL("assets/handbook-icon-192.png?v=4",base).href,tag:"bhh-giftcode-new",data:{url:base.href},...(sounded?{silent:true}:{})};
   try{const reg=registration&&await registration;if(reg?.showNotification)await reg.showNotification(tr(title),opts);else new Notification(tr(title),opts)}catch{say("Có mã mới; trình duyệt chưa hiển thị được thông báo hệ thống.")}}
 }
 async function compare(codes,rows){if(!enabled())return;let prev;try{prev=JSON.parse(read(seenKey))}catch{}const all=rows.map(x=>x.code);if(!Array.isArray(prev)){write(seenKey,JSON.stringify(all));return}
  const known=new Set(prev.filter(x=>typeof x==="string")),suppressed=new Set(rows.filter(x=>x.suppressNewNotice===true).map(x=>x.code)),fresh=codes.filter(c=>!known.has(c)&&!suppressed.has(c));if(!write(seenKey,JSON.stringify([...new Set([...known,...all])].slice(-5000))))return;if(fresh.length)await signal(fresh)}

 const reminderKey="bhh-expiry-reminders-v1",attempted=new Set();
 async function remindSoon(rows){if(!enabled()||(!granted()&&(!soundOn()||document.hidden)))return;const now=Date.now(),used=new Set();try{const v=JSON.parse(read("bhh-gift-used-v1")||"[]");if(Array.isArray(v))v.forEach(x=>{if(typeof x==="string")used.add(x)})}catch{}const soon=rows.filter(x=>!used.has(x.code)&&x.expiresAt!==null&&Date.parse(x.expiresAt)>now&&Date.parse(x.expiresAt)-now<=86400000);let previous=[];try{const x=JSON.parse(read(reminderKey)||"[]");if(Array.isArray(x))previous=x.filter(k=>typeof k==="string"&&Date.parse(k.split("|").at(-1))>now)}catch{}const keys=soon.map(x=>x.code+"|"+x.expiresAt),known=new Set(previous),fresh=soon.filter((x,i)=>!known.has(keys[i])&&!attempted.has(keys[i]));if(!fresh.length)return;const freshKeys=fresh.map(x=>x.code+"|"+x.expiresAt);const sounded=ring("expiry");if(!granted()&&!sounded)return;freshKeys.forEach(k=>attempted.add(k));const names=fresh.slice(0,3).map(x=>x.code).join(", ")+(fresh.length>3?" và "+(fresh.length-3)+" mã nữa":"");const opts={body:"Bạn ơi, "+names+" sắp hết hạn! Bạn đã nhập chưa? Nếu chưa, tranh thủ nhập đi nha.",icon:window.BHHBrandIcon||new URL("assets/handbook-icon-192.png?v=4",base).href,tag:"bhh-giftcode-expiring",data:{url:base.href},...(sounded?{silent:true}:{})};if(window.BHHI18n)opts.body=window.BHHI18n.t(opts.body);try{if(granted()){const reg=registration&&await registration;if(reg?.showNotification)await reg.showNotification(window.BHHI18n?.t("⚠️ Giftcode sắp hết hạn")||"⚠️ Giftcode sắp hết hạn",opts);else new Notification(window.BHHI18n?.t("⚠️ Giftcode sắp hết hạn")||"⚠️ Giftcode sắp hết hạn",opts)}write(reminderKey,JSON.stringify([...new Set([...previous,...freshKeys])].slice(-500)))}catch{}}
 let giftRefreshPending=null,latestGiftRefresh=null;
function refreshGiftCodes(force=false){
 if(giftRefreshPending&&!force)return giftRefreshPending;
 const work=Promise.resolve().then(async()=>{try{
  const rows=await readCodes(force);if(latestGiftRefresh!==work)return latestGiftRefresh;
  window.dispatchEvent(new CustomEvent("bhh:giftcodes",{detail:rows}));
  return {ok:true,rows};
 }catch{if(latestGiftRefresh!==work)return latestGiftRefresh;if(enabled())say("Chưa kiểm tra được mã mới; sẽ thử lại khi có kết nối.");return {ok:false}}finally{if(giftRefreshPending===work)giftRefreshPending=null}});
 latestGiftRefresh=work;giftRefreshPending=work;return work;
}
window.BHHGiftRefresh=refreshGiftCodes;
async function refresh(){if(busy)return;busy=true;try{await readNotices();if(!enabled()&&!document.getElementById("grid")&&!document.getElementById("bhh-mascot"))return;const result=await refreshGiftCodes();if(result.ok&&enabled()){const rows=result.rows,list=active(rows);if(navigator.locks?.request)await navigator.locks.request("bhh-giftcode-notify",()=>compare(list,rows));else await compare(list,rows);if(navigator.locks?.request)await navigator.locks.request("bhh-giftcode-expiry",()=>remindSoon(rows));else await remindSoon(rows)}}catch{if(enabled())say("Chưa kiểm tra được mã mới; sẽ thử lại khi có kết nối.")}finally{busy=false}}
 function bindControls(){refs();
 if(sound&&!bound.has(sound)){bound.add(sound);sound.addEventListener("click",async()=>{if(soundOn()){write(soundKey,"off");renderSound();say("Đã tắt chuông giftcode.");return}if(!write(soundKey,"on")){say("Không lưu được tùy chọn chuông.");return}renderSound();if(await unlockSound()){ring("new",true);say(enabled()?"Đã bật chuông cho thông báo giftcode.":"Đã bật chuông thử. Bật thông báo để nhận cảnh báo code.")}else say("Đã lưu tùy chọn chuông; thiết bị chưa cho phép phát âm thanh.")})}
 if(install&&!bound.has(install)){bound.add(install);const standalone=window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;if(standalone){install.disabled=true;install.textContent="✓ Đã cài ứng dụng"}install.addEventListener("click",async()=>{if(deferred){const prompt=deferred;deferred=null;try{await prompt.prompt();const choice=await prompt.userChoice;say(choice.outcome==="accepted"?"Đã chấp nhận cài ứng dụng.":"Anh có thể cài lại bất cứ lúc nào.")}catch{say("Hãy mở menu trình duyệt để cài ứng dụng.")}}else say("Chrome/Edge: mở menu ⋮ → Cài ứng dụng hoặc Thêm vào màn hình chính. Safari iPhone: nút Chia sẻ → Thêm vào MH chính.")})}

 if(notify&&!bound.has(notify)){bound.add(notify);notify.addEventListener("click",async()=>{const target=notify;if(enabled()){write(key,"off");renderNotify();say("Đã tắt thông báo mã mới.");if(banner)banner.hidden=true;return}target.disabled=true;try{if(typeof Notification!=="undefined"&&Notification.permission==="default"){try{await Notification.requestPermission()}catch{}}
  const rows=await readCodes();if(!write(seenKey,JSON.stringify(rows.map(x=>x.code)))||!write(key,"on"))throw Error("storage");window.dispatchEvent(new CustomEvent("bhh:giftcodes",{detail:rows}));renderNotify();say(granted()?"Đã bật thông báo mã mới và mã sắp hết hạn khi ứng dụng mở.":"Đã bật báo trong trang. Quyền thông báo hệ thống chưa được cấp.");if(navigator.locks?.request)await navigator.locks.request("bhh-giftcode-expiry",()=>remindSoon(rows));else await remindSoon(rows);await maybeAnnouncement();}catch{say("Chưa bật được. Kiểm tra mạng và quyền lưu dữ liệu trình duyệt.")}finally{target.disabled=false}});}

renderNotify();renderSound();refresh()}
 window.addEventListener("bhh:route",()=>{renderAnnouncement();bindControls()});
 window.addEventListener("storage",e=>{if(e.key===key)renderNotify();if(e.key===soundKey)renderSound()});window.addEventListener("focus",refresh);document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});setInterval(refresh,60000);bindControls();
})();

;(()=>{const base=new URL("./",document.currentScript.src),key="bhh-welcome-seen-v1";const platforms={zalo:["Zalo",["zalo.me"]],facebook:["Facebook",["facebook.com","www.facebook.com","m.facebook.com"]],tiktok:["TikTok",["tiktok.com","www.tiktok.com","vm.tiktok.com","vt.tiktok.com"]]};
function timeGreeting(x){try{const hour=Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",hourCycle:"h23"}).format(new Date()));if(!Number.isFinite(hour))return "";const value=x[hour>=23||hour<6?"nightMessage":hour<12?"morningMessage":hour<18?"afternoonMessage":"eveningMessage"];return typeof value==="string"&&value.length<=240?value.trim():""}catch{return ""}}
const HOLIDAYS={"01-01":"🎉 Chúc mừng năm mới! Chúc bạn và gia đình một năm mới an lành, nhiều niềm vui và may mắn!","03-08":"🌷 Chúc mừng ngày Quốc tế Phụ nữ! Chúc những người phụ nữ luôn vui vẻ, hạnh phúc và được yêu thương.","04-30":"🇻🇳 Chúc bạn và gia đình kỳ nghỉ 30/4 thật vui vẻ và bình an.","05-01":"💛 Chúc bạn một ngày Quốc tế Lao động trọn vẹn, nghỉ ngơi thật tốt nhé!","09-02":"🇻🇳 Chúc mừng Quốc khánh! Chúc bạn có kỳ nghỉ vui vẻ, bình an.","10-20":"🌷 Chúc mừng ngày Phụ nữ Việt Nam! Chúc chị em luôn mạnh khỏe, vui vẻ và hạnh phúc.","11-20":"📚 Chúc mừng ngày Nhà giáo Việt Nam! Kính chúc thầy cô luôn mạnh khỏe và hạnh phúc.","12-24":"🎄 Giáng sinh an lành! Chúc bạn và gia đình một đêm ấm áp.","12-25":"🎄 Giáng sinh vui vẻ! Mong bạn có một ngày thật ấm áp và bình an."};
function localDay(){try{const parts=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const x=Object.fromEntries(parts.map(p=>[p.type,p.value]));return x.year+"-"+x.month+"-"+x.day}catch{return ""}}
function updateHeroBanner(b){const render=()=>{const badge=document.getElementById("hero-event-banner");if(!badge)return;const day=localDay(),dateOK=b&&typeof b.startDate==="string"&&typeof b.endDate==="string"&&((!b.startDate&&!b.endDate)||(/^\d{4}-\d{2}-\d{2}$/.test(b.startDate)&&/^\d{4}-\d{2}-\d{2}$/.test(b.endDate)&&day&&day>=b.startDate&&day<=b.endDate));const visible=!!(b?.enabled===true&&typeof b.text==="string"&&b.text.trim()&&b.text.length<=80&&dateOK);badge.hidden=!visible;badge.textContent=visible?"✦ "+b.text.trim():""};render();setInterval(render,60000);window.addEventListener("bhh:route",render);document.addEventListener("visibilitychange",()=>{if(!document.hidden)render()})}
function eventGreeting(x){const d=localDay(),e=x.event;if(!d)return "";if(e?.enabled===true&&typeof e.message==="string"&&e.message.length<=240&&/^\d{4}-\d{2}-\d{2}$/.test(e.startDate||"")&&/^\d{4}-\d{2}-\d{2}$/.test(e.endDate||"")&&d>=e.startDate&&d<=e.endDate&&e.message.trim())return e.message.trim();return x.autoHolidays===true?(HOLIDAYS[d.slice(5)]||""):""}
function petals(type){
 const old=document.getElementById("bhh-falling-flowers"),reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 if(type==="off"||reduced){old?.remove();return}
 const count=window.matchMedia("(max-width: 620px)").matches?8:14;
 if(old?.dataset.effect===type&&old.children.length===count)return;
 old?.remove();
 const wrapper=document.createElement("div");wrapper.id="bhh-falling-flowers";wrapper.dataset.effect=type;wrapper.className="bhh-falling-flowers";wrapper.setAttribute("aria-hidden","true");
 const svgNS="http://www.w3.org/2000/svg",palettes={
  tet:[["flower","#ffd348"],["flower","#f48db6"],["coin","#f7ca55"]],
  christmas:[["snow","#e5f8ff"],["ornament","#ed6472"],["snow","#bfeaff"]],
  "mid-autumn":[["lantern","#f7c06a"],["moon","#ffe7a2"],["lantern","#e98b62"]],
  halloween:[["pumpkin","#ec9236"],["bat","#8f71ae"],["star","#e3b37e"]],
  "new-year":[["spark","#f7d67b"],["confetti","#9dd5ff"],["star","#ffe8b8"]],
  valentine:[["heart","#ee7e9b"],["heart","#db4e72"],["rose","#e87d9a"]],
  "women-day":[["tulip","#f49ec7"],["flower","#fbc975"],["petal","#f5b9d2"]],
  reunification:[["flag","#da353b"],["star","#f8cf58"],["ribbon","#e96658"]],
  "labor-day":[["gear","#e7b46b"],["ribbon","#ce985c"],["star","#f9d08c"]],
  "children-day":[["pinwheel","#f3b2e5"],["kite","#f5d15f"],["balloon","#86d8f4"]],
  "national-day":[["flag","#d93236"],["star","#ffe06b"],["spark","#e94d4d"]],
  "vn-women-day":[["lotus","#f0a2c1"],["petal","#f7bacd"],["rose","#d46d9d"]],
  "teachers-day":[["book","#f6d994"],["leaf","#e6ab6c"],["flower","#f6a7aa"]],
  "hung-kings":[["rice","#edc982"],["leaf","#96ad65"],["cloud","#ffe5b0"]],
  "doan-ngo":[["fruit","#d98277"],["leaf","#93ca78"],["ricecake","#6eaa61"]],
  "vu-lan":[["lotus","#e1a9da"],["floating-lantern","#f7c78e"],["petal","#b9a1e7"]]
 };
 function part(svg,tag,attrs){const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));svg.append(el);return el}
 function draw(svg,kind,color){
  const path=(d,fill=color,extra={})=>part(svg,"path",{d,fill,...extra});
  const circ=(cx,cy,r,fill=color,extra={})=>part(svg,"circle",{cx,cy,r,fill,...extra});
  const ellipse=(cx,cy,rx,ry,fill=color,extra={})=>part(svg,"ellipse",{cx,cy,rx,ry,fill,...extra});
  const line=(d,stroke=color,width=1.8,extra={})=>path(d,"none",{stroke,"stroke-width":width,"stroke-linecap":"round","stroke-linejoin":"round",...extra});
  if(kind==="flower"){
   const pink=color==="#f48db6",edge=pink?"#e96a9d":color==="#ffd348"?"#e4aa1f":"#dca355";
   for(let k=0;k<5;k++)ellipse(20,10,7.2,10,color,{transform:"rotate("+k*72+" 20 20)",stroke:edge,"stroke-width":.7});
   circ(20,20,4,pink?"#e54e8d":"#e99e12");
  }else if(kind==="snow"){
   for(let k=0;k<6;k++)line("M20 20V3M20 9L14 5M20 9L26 5",color,2.4,{transform:"rotate("+k*60+" 20 20)"});
  }else if(kind==="coin"){circ(20,20,15,color,{stroke:"#d49432","stroke-width":1.8});circ(20,20,11,"none",{stroke:"#fff0a0","stroke-width":1.2});part(svg,"rect",{x:15,y:15,width:10,height:10,rx:1,fill:"#ac6a2b"});}
  else if(kind==="ornament"){circ(20,23,13,color,{stroke:"#ac4153","stroke-width":1.2});path("M17 10V6H23V10","#e8c46b");line("M20 6Q13 0 20 1Q27 0 20 6","#f0d393",1.3);line("M12 18Q20 12 28 18","#fff0cf",2);}
  else if(kind==="lantern"){path("M12 8H28L31 15V27L26 32H14L9 27V15Z",color,{stroke:"#bc7449","stroke-width":1.3});line("M12 8H28M13 32H27","#90663e",2.5);line("M20 9V31M14 13V27M26 13V27","#fff1bf",1.2);line("M20 32V38M17 35H23","#d88c4a",1.5);}
  else if(kind==="moon"){path("M27 3C12 4 4 16 9 27C14 38 29 39 36 29C23 31 14 20 19 10Z",color);}
  else if(kind==="pumpkin"){ellipse(20,22,16,12,color,{stroke:"#b86c2d","stroke-width":1.2});ellipse(20,22,9,12,"#f4aa53");line("M20 10Q18 6 22 3","#73864f",3);path("M12 18L16 14L18 20ZM22 20L24 14L29 18ZM12 25Q20 31 28 25Q20 36 12 25Z","#583531");}
  else if(kind==="bat"){path("M20 17L16 8L13 14Q5 5 2 8L4 24Q11 18 14 30L20 33L26 30Q29 18 36 24L38 8Q30 5 27 14L24 8Z",color);circ(17,20,1.2,"#ffe4aa");circ(23,20,1.2,"#ffe4aa");}
  else if(kind==="star"){path("M20 2L25 14L38 15L28 24L31 37L20 30L9 37L12 24L2 15L15 14Z",color);}
  else if(kind==="spark"){path("M20 1L23 14L39 20L23 24L20 39L16 24L1 20L16 15Z",color);circ(20,20,3,"#fff4c9");}
  else if(kind==="confetti"){path("M4 6L11 3L19 14L25 19L36 14L38 21L26 28L15 20L8 9Z",color);}
  else if(kind==="ribbon"){path("M6 6Q22 0 34 14L27 21Q15 7 8 14Z",color);path("M16 16Q28 21 23 33L16 37L20 25L11 28Z","#f5c780");}
  else if(kind==="heart"){path("M20 35C10 28 2 21 3 12C4 3 15 2 20 12C25 2 36 3 37 12C38 21 30 28 20 35Z",color,{stroke:"#cd557b","stroke-width":.8});line("M8 12Q9 7 14 8","#ffdfeb",2);}
  else if(kind==="rose"){circ(20,20,16,color);path("M20 6C7 9 6 25 17 30C28 35 36 22 28 13C23 7 13 12 13 20C13 27 24 29 26 22C28 15 17 13 17 20","#c05576");circ(20,20,3,"#ed9cb0");}
  else if(kind==="tulip"){line("M20 24V36","#79ae6b",3);path("M19 34Q4 30 6 20Q16 22 19 34ZM21 31Q32 20 34 22Q34 32 21 34Z","#92b76d");path("M8 7Q15 4 20 14Q23 2 31 7Q37 24 20 26Q4 24 8 7Z",color);line("M20 14V23","#d7779e",1.2);}
  else if(kind==="petal"){path("M20 3C2 10 3 27 16 35Q35 32 33 15Q31 4 20 3Z",color);line("M10 30Q20 17 29 11","#fff0ee",1.1);}
  else if(kind==="flag"){line("M6 3V38","#b68d59",2);path("M7 5Q20 1 36 8V27Q20 19 7 24Z",color);path("M21 8L23 13L29 13L24 17L26 22L21 19L16 22L18 17L13 13L19 13Z","#ffe05d");}
  else if(kind==="gear"){path("M16 2H24L26 8L31 6L36 12L33 17L39 18V25L32 27L35 32L29 37L24 34L22 39H15L13 33L7 35L3 28L7 24L1 20L5 13L11 14L11 8Z",color);circ(20,20,9,"#a88966");circ(20,20,6,"#f8ddaa");}
  else if(kind==="pinwheel"){path("M20 20Q3 21 4 5L19 6Z","#e78faa");path("M20 20Q19 3 35 4L34 19Z","#f8ce62");path("M20 20Q37 19 36 35L21 34Z","#79cee9");path("M20 20Q21 37 5 36L6 21Z","#a5d78b");circ(20,20,3,"#f9f0c5");}
  else if(kind==="kite"){path("M20 2L36 14L20 32L4 14Z",color,{stroke:"#e3a44e","stroke-width":1});path("M20 2V32L4 14Z","#7acadd");line("M20 32Q28 36 21 38","#ed8da4",1.5);}
  else if(kind==="balloon"){ellipse(20,15,12,14,color);ellipse(15,10,3,5,"#dbf7ff");path("M20 28L16 33H24Z",color);line("M20 33Q25 36 20 39","#d8aa80",1.2);}
  else if(kind==="lotus"){path("M20 4Q7 16 20 31Q33 16 20 4Z",color);path("M4 11Q8 28 20 31Q19 13 4 11ZM36 11Q32 28 20 31Q21 13 36 11Z","#e6a0bc");path("M2 23Q8 38 20 34Q32 38 38 23Q28 28 20 31Q12 28 2 23Z","#f5c9dd");}
  else if(kind==="floating-lantern"){ellipse(20,27,17,9,"#a67cce",{stroke:"#d5b0e5","stroke-width":1});path("M4 21Q10 37 20 34Q30 37 36 21Q29 28 20 29Q11 28 4 21Z",color);path("M15 15L13 27Q20 32 27 27L25 15Z","#f9d693");path("M20 3Q27 13 20 18Q13 13 20 3Z","#ffb24d");path("M20 9Q23 14 20 16Q17 14 20 9Z","#fff5bc");}
  else if(kind==="book"){path("M4 8Q14 4 20 11Q26 4 36 8V31Q25 27 20 34Q15 27 4 31Z",color,{stroke:"#be955c","stroke-width":1.3});line("M20 11V33M8 15L16 17M8 21L16 23M24 17L32 15M24 23L32 21","#a88450",1.4);}
  else if(kind==="leaf"){path("M5 34Q4 9 34 4Q37 34 5 34Z",color);line("M4 37L31 9M15 25L10 18M22 18L29 23","#6e8055",1.5);}
  else if(kind==="rice"){line("M10 36Q24 22 29 3","#a98848",1.8);for(let i=0;i<4;i++){ellipse(14+i*4,27-i*5,3,6,color,{transform:"rotate(-48 "+(14+i*4)+" "+(27-i*5)+")"});ellipse(24+i*2,29-i*6,3,5,color,{transform:"rotate(45 "+(24+i*2)+" "+(29-i*6)+")"});}}
  else if(kind==="cloud"){path("M5 28C0 17 11 14 13 19C12 7 27 6 29 18C39 16 41 30 32 31H9Z",color);line("M12 27Q22 20 31 25","#d3b78a",1.2);}
  else if(kind==="fruit"){circ(20,23,14,color,{stroke:"#b96b65","stroke-width":1});path("M20 12Q17 3 28 3Q28 12 20 12Z","#88b46e");for(let i=0;i<4;i++)circ(13+(i%2)*9,18+Math.floor(i/2)*7,1.5,"#f3b4a1");}
  else if(kind==="ricecake"){path("M3 13L20 4L37 13V30L20 37L3 30Z",color,{stroke:"#4d854c","stroke-width":1});path("M20 4L20 37M3 13L37 30M37 13L3 30","none",{stroke:"#c4d0a0","stroke-width":2});}
 }
 for(let i=0;i<count;i++){
  const particle=document.createElement("span");particle.className="bhh-falling-flower";const svg=document.createElementNS(svgNS,"svg");svg.setAttribute("viewBox","0 0 40 40");
  let item=palettes[type]?.[i%3];if(!item)item=type==="snow"?["snow","#dff7ff"]:["flower",type==="dao"||type==="mixed"&&i%2===1?"#f48db6":"#ffd348"];
  particle.dataset.particle=item[0];const size=14+Math.round(Math.random()*14);
  particle.style.setProperty("--size",size+"px");particle.style.setProperty("--left",(Math.random()*100)+"%");particle.style.setProperty("--duration",(13+Math.random()*15)+"s");particle.style.setProperty("--delay",(-Math.random()*30)+"s");particle.style.setProperty("--drift",(Math.random()*120-60)+"px");particle.style.setProperty("--spin",(Math.random()>.5?1:-1)*(item[0]==="flag"?15+Math.random()*10:120+Math.random()*360)+"deg");
  draw(svg,...item);particle.append(svg);wrapper.append(particle)
 }
 document.body.append(wrapper)
}
// Seasonal decoration is opt-in and finite. Greeting/banner rendering remains independent.
function calendarDate(v){if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const t=Date.parse(v+"T00:00:00Z");return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===v}
function periodOf(value){return value?.enabled===true&&calendarDate(value.startDate)&&calendarDate(value.endDate)&&value.startDate<=value.endDate?{start:value.startDate,end:value.endDate}:null}
function seasonActive(x,day){if(x?.seasonSchedule==="always")return true;if(!calendarDate(day))return false;const period=periodOf(x?.banner)||periodOf(x?.event);return !!period&&day>=period.start&&day<=period.end}
function seasonalEnabled(x,day){return x?.petalsEnabled===true&&seasonActive(x,day)}
function seasonType(x,theme=x?.seasonTheme){const themes=["tet","christmas","mid-autumn","halloween","new-year","valentine","women-day","reunification","labor-day","children-day","national-day","vn-women-day","teachers-day","hung-kings","doan-ngo","vu-lan"];if(x?.petalsType==="auto")return themes.includes(theme)?theme:"off";return ["off","mixed","mai","dao","snow","tet","christmas","mid-autumn","halloween","new-year","valentine","women-day","reunification","labor-day","children-day","national-day","vn-women-day","teachers-day","hung-kings","doan-ngo","vu-lan"].includes(x?.petalsType)?x.petalsType:"mixed"}
function activeTheme(x,day){return seasonActive(x,day)&&["tet","christmas","mid-autumn","halloween","new-year","valentine","women-day","reunification","labor-day","children-day","national-day","vn-women-day","teachers-day","hung-kings","doan-ngo","vu-lan"].includes(x?.seasonTheme)?x.seasonTheme:"default"}
let seasonConfig=null,seasonPending=null,midnightTimer=null;
const seasonMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
function renderSeason(){
 const day=localDay(),on=seasonalEnabled(seasonConfig,day)&&!seasonMotion.matches,theme=activeTheme(seasonConfig,day);
 document.documentElement.dataset.seasonEffects=on?"on":"off";
 document.documentElement.dataset.eventTheme=theme;
 const animateArtwork=theme!=="default"&&!seasonMotion.matches&&document.hidden!==true&&!window.navigator?.connection?.saveData&&!window.matchMedia("(prefers-contrast: more)").matches&&!window.matchMedia("(forced-colors: active)").matches;
 document.documentElement.dataset.eventBackgroundMotion=animateArtwork&&seasonConfig?.backgroundMotion===true?"on":"off";
 document.documentElement.dataset.eventBannerMotion=animateArtwork&&seasonConfig?.bannerMotion===true?"on":"off";
 document.querySelectorAll(".hero-eff").forEach(e=>e.hidden=!on||seasonConfig?.fireworksEnabled===false);
 petals(on?seasonType(seasonConfig,theme):"off");
 clearTimeout(midnightTimer);
 if(calendarDate(day)){const next=Date.parse(day+"T00:00:00+07:00")+86400000;midnightTimer=setTimeout(renderSeason,Math.max(25,next-Date.now()+50))}
}
function readWelcome(){
 if(seasonPending)return seasonPending;
 const ac=new AbortController(),timeout=setTimeout(()=>ac.abort(),12000);
 seasonPending=Promise.resolve().then(async()=>{try{const r=await fetch(new URL("welcome.json",base),{cache:"no-store",signal:ac.signal});if(!r.ok)throw Error("welcome");const x=await r.json();if(!x||typeof x!=="object"||Array.isArray(x))throw Error("welcome");return x}finally{clearTimeout(timeout);seasonPending=null}});
 return seasonPending;
}
function groupLink(key,value){const domains=key==="zaloGroup"?["zalo.me"]:["facebook.com","www.facebook.com","m.facebook.com"],href=safeLink(value,domains);if(!href)return null;const u=new URL(href);return (key==="zaloGroup"?/^\/g\/[A-Za-z0-9_-]+\/?$/:/^\/(?:groups|share\/g)\/[^/]+(?:\/.*)?$/).test(u.pathname)?href:null}
function renderCommunityGroups(contacts){if(!contacts||typeof contacts!=="object")return;for(const el of document.querySelectorAll("a[data-bhh-group]")){const key=el.dataset.bhhGroup;if(!["zaloGroup","facebookGroup"].includes(key)||!Object.hasOwn(contacts,key))continue;const href=groupLink(key,contacts[key]);el.hidden=!href;if(href)el.href=href;else el.removeAttribute("href")}}
function setSeasonConfig(x){seasonConfig=x;renderSeason();if(x&&typeof x==="object"){window.BHHWelcomeConfig=x;renderCommunityGroups(x.contacts)}window.dispatchEvent(new CustomEvent("bhh:welcome-config",{detail:window.BHHWelcomeConfig||null}))}
async function refreshSeason(){try{setSeasonConfig(await readWelcome())}catch{setSeasonConfig(null)}}
function checkSeason(){renderSeason();renderCommunityGroups(window.BHHWelcomeConfig?.contacts);refreshSeason()}
renderSeason();
setInterval(refreshSeason,60000);
window.addEventListener("bhh:route",checkSeason);
window.addEventListener("focus",checkSeason);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkSeason()});
if(typeof seasonMotion.addEventListener==="function")seasonMotion.addEventListener("change",renderSeason);else seasonMotion.addListener?.(renderSeason);
for(const pref of ["(prefers-contrast: more)","(forced-colors: active)"]){const mq=window.matchMedia(pref);if(typeof mq.addEventListener==="function")mq.addEventListener("change",renderSeason);else mq.addListener?.(renderSeason)}
document.addEventListener("visibilitychange",renderSeason);
window.navigator?.connection?.addEventListener?.("change",renderSeason);
const seasonMobile=window.matchMedia("(max-width: 620px)");if(typeof seasonMobile.addEventListener==="function")seasonMobile.addEventListener("change",renderSeason);else seasonMobile.addListener?.(renderSeason);
function safeLink(v,domains){try{if(typeof v!=="string"||!v.trim()||v.length>250)return null;const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&domains.includes(u.hostname)&&u.pathname!=="/"?u.href:null}catch{return null}}
function contactLinks(contacts,container){let count=0;for(const [k,[label,domains]] of Object.entries(platforms)){const href=safeLink(contacts?.[k],domains);if(!href)continue;const link=document.createElement("a");link.href=href;link.target="_blank";link.rel="noopener noreferrer";link.className="contact-chip";link.textContent=label;link.setAttribute("aria-label","Liên hệ BHH Labs qua "+label);container.append(link);count++}return count}
const welcomeMamIds=new Set(["pirate","casual","tet","summer","festival","night","autumn","winter","christmas","halloween","mid-autumn","rain","spring","school","gala"]);
function welcomeMamAsset(id){id=welcomeMamIds.has(id)?id:"casual";const file=id==="pirate"?"hai-tac":id,version=id==="pirate"?3:id==="casual"?2:1;return new URL("assets/mam-"+file+".webp?v="+version,base).href}
function bindWelcomeMam(icon){
 const failed=new Set();
 function choose(id){const url=[welcomeMamAsset(id),welcomeMamAsset("casual"),welcomeMamAsset("pirate")].find(x=>!failed.has(x));if(!url){icon.style.visibility="hidden";return}icon.style.visibility="";if(icon.src!==url)icon.src=url}
 function update(){choose(window.BHHMamAppearance?.id)}
 icon.addEventListener("error",()=>{failed.add(icon.src);update()});
 icon.style.objectFit="contain";icon.style.objectPosition="center";window.addEventListener("bhh:mam-appearance",update);update();
 return ()=>window.removeEventListener("bhh:mam-appearance",update);
}

async function welcome(){try{const x=await readWelcome();setSeasonConfig(x);if(typeof x.enabled!=="boolean"||typeof x.title!=="string"||typeof x.message!=="string"||x.title.length>60||x.message.length>240)return;
updateHeroBanner(x.banner);
const foot=document.getElementById("bhh-contact"),footLinks=document.getElementById("bhh-contact-links");if(foot&&footLinks){footLinks.replaceChildren();foot.hidden=!contactLinks(x.contacts,footLinks)}
try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,"1")}catch{}if(!x.enabled)return;const box=document.createElement("aside");box.className="app-welcome";box.setAttribute("aria-label","Lời chào");const icon=document.createElement("img");icon.className="welcome-mam-icon";icon.width=48;icon.height=48;icon.alt="";const unbindMam=bindWelcomeMam(icon);const body=document.createElement("div");const title=document.createElement("strong"),msg=document.createElement("p");title.textContent=x.title;msg.textContent=x.message;msg.setAttribute("role","status");const brand=document.createElement("small");brand.className="welcome-brand";brand.textContent="Ứng dụng được phát triển bởi BHH Labs";body.append(title,msg);const timedMessage=timeGreeting(x);if(timedMessage){const reminder=document.createElement("p");reminder.className="welcome-night";reminder.textContent=timedMessage;body.append(reminder)}const holiday=eventGreeting(x);if(holiday){const event=document.createElement("p");event.className="welcome-event";event.textContent=holiday;body.append(event)}body.append(brand);const social=document.createElement("nav");social.className="welcome-contact";social.setAttribute("aria-label","Liên hệ BHH Labs");if(contactLinks(x.contacts,social))body.append(social);const close=document.createElement("button");close.type="button";close.setAttribute("aria-label","Đóng lời chào");close.textContent="×";box.append(icon,body,close);document.body.append(box);let timer;function dismiss(){clearTimeout(timer);unbindMam();box.remove()}timer=setTimeout(dismiss,timedMessage||holiday?12500:8500);close.addEventListener("click",dismiss);box.addEventListener("focusin",()=>clearTimeout(timer));box.addEventListener("mouseenter",()=>clearTimeout(timer));box.addEventListener("mouseleave",()=>{if(!box.contains(document.activeElement))timer=setTimeout(dismiss,3000)})}catch{}}welcome()})();


