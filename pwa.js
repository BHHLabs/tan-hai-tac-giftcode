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
function petals(type){const old=document.getElementById("bhh-falling-flowers");if(old?.dataset.effect===type)return;old?.remove();if(type==="off"||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;const wrapper=document.createElement("div");wrapper.id="bhh-falling-flowers";wrapper.dataset.effect=type;wrapper.className="bhh-falling-flowers";wrapper.setAttribute("aria-hidden","true");const svgNS="http://www.w3.org/2000/svg",count=window.matchMedia("(max-width: 620px)").matches?9:16;for(let i=0;i<count;i++){const flower=document.createElement("span");flower.className="bhh-falling-flower";const size=14+Math.round(Math.random()*14),pink=type==="dao"||type==="mixed"&&i%2===1;flower.style.setProperty("--size",size+"px");flower.style.setProperty("--left",(Math.random()*100)+"%");flower.style.setProperty("--duration",(11+Math.random()*14)+"s");flower.style.setProperty("--delay",(-Math.random()*24)+"s");flower.style.setProperty("--drift",(Math.random()*100-50)+"px");flower.style.setProperty("--spin",(Math.random()>0.5?1:-1)*(180+Math.random()*400)+"deg");const svg=document.createElementNS(svgNS,"svg");svg.setAttribute("viewBox","0 0 40 40");if(type==="snow"){for(let k=0;k<6;k++){const p=document.createElementNS(svgNS,"path");p.setAttribute("d","M20 20V3M20 9L14 5M20 9L26 5");p.setAttribute("transform","rotate("+k*60+" 20 20)");p.setAttribute("fill","none");p.setAttribute("stroke","#dff7ff");p.setAttribute("stroke-width","2.4");p.setAttribute("stroke-linecap","round");svg.append(p)}}else{for(let k=0;k<5;k++){const p=document.createElementNS(svgNS,"ellipse");p.setAttribute("cx","20");p.setAttribute("cy","10");p.setAttribute("rx","7.2");p.setAttribute("ry","10");p.setAttribute("transform","rotate("+k*72+" 20 20)");p.setAttribute("fill",pink?"#f48db6":"#ffd348");p.setAttribute("stroke",pink?"#e96a9d":"#e4aa1f");p.setAttribute("stroke-width","0.7");svg.append(p)}const core=document.createElementNS(svgNS,"circle");core.setAttribute("cx","20");core.setAttribute("cy","20");core.setAttribute("r","4");core.setAttribute("fill",pink?"#e54e8d":"#e99e12");svg.append(core)}flower.append(svg);wrapper.append(flower)}document.body.append(wrapper)}
// Seasonal decoration is opt-in and finite. Greeting/banner rendering remains independent.
function calendarDate(v){if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const t=Date.parse(v+"T00:00:00Z");return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===v}
function periodOf(value){return value?.enabled===true&&calendarDate(value.startDate)&&calendarDate(value.endDate)&&value.startDate<=value.endDate?{start:value.startDate,end:value.endDate}:null}
function seasonActive(x,day){if(x?.seasonSchedule==="always")return true;if(!calendarDate(day))return false;const period=periodOf(x?.banner)||periodOf(x?.event);return !!period&&day>=period.start&&day<=period.end}
function seasonalEnabled(x,day){return x?.petalsEnabled===true&&seasonActive(x,day)}
function seasonType(x){return ["off","mixed","mai","dao","snow"].includes(x?.petalsType)?x.petalsType:"mixed"}
function activeTheme(x,day){return seasonActive(x,day)&&["tet","christmas","mid-autumn","halloween","new-year","valentine","women-day","reunification","labor-day","children-day","national-day","vn-women-day","teachers-day","hung-kings","doan-ngo","vu-lan"].includes(x?.seasonTheme)?x.seasonTheme:"default"}
let seasonConfig=null,seasonPending=null,midnightTimer=null;
const seasonMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
function renderSeason(){
 const day=localDay(),on=seasonalEnabled(seasonConfig,day)&&!seasonMotion.matches;
 document.documentElement.dataset.seasonEffects=on?"on":"off";
 document.documentElement.dataset.eventTheme=activeTheme(seasonConfig,day);
 document.querySelectorAll(".hero-eff").forEach(e=>e.hidden=!on||seasonConfig?.fireworksEnabled===false);
 petals(on?seasonType(seasonConfig):"off");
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


