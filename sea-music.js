"use strict";(()=>{
const anchor=document.currentScript,header=document.querySelector(".header-tools");if(!anchor||!header)return;
const root=new URL(".",anchor.src),audio=new Audio();audio.loop=true;audio.preload="none";audio.volume=.25;
const PREF="bhh-sea-music-choice-v2",POS="bhh-sea-music-position-v2";
let title="Nhạc nền",enabled=false,ready=false,busy=false,blocked=false,configuredURL="",userOff=false,lastSaved=0;
try{userOff=localStorage.getItem(PREF)==="off"}catch{}
const button=document.createElement("button");button.type="button";button.className="sea-music-toggle";button.hidden=true;button.setAttribute("aria-pressed","false");button.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13M9 18c0 1.4-1.5 2.5-3.5 2.5S2 19.4 2 18s1.5-2.5 3.5-2.5S9 16.6 9 18Zm12-2c0 1.4-1.5 2.5-3.5 2.5S14 17.4 14 16s1.5-2.5 3.5-2.5S21 14.6 21 16Z"/></svg><span>Nhạc</span>';header.append(button);
function sync(){const on=!audio.paused&&!audio.ended;button.setAttribute("aria-pressed",String(on));button.setAttribute("aria-label",(on?"Tắt":"Bật")+" nhạc nền "+title);button.title=on?"Đang phát: "+title:blocked?"Chạm để phát: "+title:"Bật nhạc: "+title;button.querySelector("span").textContent=on?"Đang phát":"Nhạc";button.hidden=!enabled||!ready}
function savePosition(){if(!configuredURL||!Number.isFinite(audio.currentTime))return;try{sessionStorage.setItem(POS,JSON.stringify({url:configuredURL,time:audio.currentTime}))}catch{}}
function restorePosition(){try{const x=JSON.parse(sessionStorage.getItem(POS)||"null");if(x?.url===configuredURL&&Number.isFinite(x.time)&&x.time>=0&&Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=x.time%audio.duration}catch{}}
function preference(off){userOff=off;try{localStorage.setItem(PREF,off?"off":"on")}catch{}}
async function tryPlay(){if(!ready||!enabled||userOff||busy||!audio.paused)return;busy=true;try{await audio.play();blocked=false;if(userOff||!enabled)audio.pause()}catch(e){blocked=e?.name==="NotAllowedError";if(!blocked){button.title="Chưa tải được nhạc; thử lại sau."}}finally{busy=false;sync()}}
function unlock(e){if(!ready||!enabled||userOff||!audio.paused||button.contains(e.target))return;tryPlay()}
document.addEventListener("click",unlock,true);document.addEventListener("keydown",unlock,true);
button.addEventListener("click",()=>{if(!enabled||!ready)return;if(!audio.paused){savePosition();preference(true);audio.pause();blocked=false;sync();return}preference(false);tryPlay()});
audio.addEventListener("loadedmetadata",restorePosition,{once:true});audio.addEventListener("playing",sync);audio.addEventListener("pause",sync);audio.addEventListener("ended",sync);audio.addEventListener("timeupdate",()=>{if(Date.now()-lastSaved>1500){lastSaved=Date.now();savePosition()}});
audio.addEventListener("error",()=>{sync();button.title="Chưa tải được nhạc, hãy thử lại."});
window.addEventListener("pagehide",savePosition);
window.addEventListener("pageshow",()=>{if(ready&&enabled&&!userOff&&audio.paused)tryPlay()});
window.addEventListener("storage",e=>{if(e.key===PREF){userOff=e.newValue==="off";if(userOff){savePosition();audio.pause();sync()}else if(!document.hidden)tryPlay()}});
document.addEventListener("visibilitychange",()=>{if(document.hidden)savePosition();else if(ready&&enabled&&!userOff&&audio.paused)tryPlay()});
fetch(new URL("music.json",root),{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("HTTP");return r.json()}).then(data=>{if(!data||data.src!=="assets/sea-music.mp3"||typeof data.enabled!=="boolean")return;enabled=data.enabled===true&&typeof data.title==="string"&&!!data.title.trim();if(!enabled)return;title=data.title.trim().slice(0,100);configuredURL=new URL("assets/sea-music.mp3?v="+encodeURIComponent(data.updatedAt||""),root).href;audio.src=configuredURL;ready=true;sync();if(!userOff)tryPlay()}).catch(()=>{ready=false;enabled=false;sync()});
})();