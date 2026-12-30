"use strict";
(() => {
 const src=document.currentScript?.src;
 if(!src||document.getElementById("bhh-mascot"))return;
 const asset=new URL("assets/mam-hai-tac.webp?v=1",src).href;
 const key="bhh-mascot-compact-v1",freshWindow=48*60*60*1000;
 const words={
  vi:{name:"Mầm Hải Tặc",hint:"Chào thuyền trưởng!",newOne:code=>"Mã mới: "+code,newMany:n=>"Có "+n+" mã mới!",view:"Xem Giftcode",open:"Mở lời chào nhân vật",close:"Đóng lời chào nhân vật",hide:"Thu gọn nhân vật",restore:"Hiện nhân vật",hello:"Mầm chào thuyền trưởng! Chúc bạn luôn vui trên hành trình khám phá kho báu. Ghé Sổ Tay để xem mã quà, đội hình và cẩm nang nhé!"},
  en:{name:"Pirate Mầm",hint:"Ahoy, Captain!",newOne:code=>"New code: "+code,newMany:n=>n+(n===1?" new code!":" new codes!"),view:"View gift codes",open:"Open mascot greeting",close:"Close mascot greeting",hide:"Minimize mascot",restore:"Show mascot",hello:"Mầm says ahoy, Captain! Enjoy your treasure hunt. Visit the Handbook for gift codes, teams and guides!"}
 };
 let compact=false;
 try{compact=localStorage.getItem(key)==="1"}catch{}
 function node(tag,cls){const el=document.createElement(tag);if(cls)el.className=cls;return el}
 function button(cls){const el=node("button",cls);el.type="button";return el}
 function init(){
  const main=document.querySelector("main");if(!main||document.getElementById("bhh-mascot"))return;
  const root=node("aside","bhh-mascot");root.id="bhh-mascot";root.setAttribute("data-no-i18n","");
  const row=node("div","bhh-mascot-row"),toggle=button("bhh-mascot-toggle"),img=node("img","bhh-mascot-img");
  img.src=asset;img.alt="";img.width=112;img.height=112;img.decoding="async";
  const copy=node("span","bhh-mascot-copy"),name=node("strong"),hint=node("small");copy.append(name,hint);
  toggle.append(img,copy);toggle.setAttribute("aria-controls","bhh-mascot-greeting");toggle.setAttribute("aria-expanded","false");
  const hide=button("bhh-mascot-hide");hide.textContent="−";
  const restore=button("bhh-mascot-restore");
  const speech=node("div","bhh-mascot-greeting");speech.id="bhh-mascot-greeting";speech.hidden=true;
  const greet=node("p"),close=button("bhh-mascot-close");close.textContent="×";speech.append(greet,close);
  const notice=node("div","bhh-mascot-notice"),status=node("span"),link=node("a");
  notice.hidden=true;status.setAttribute("role","status");status.setAttribute("aria-live","polite");link.href=new URL("./#grid",src).href;notice.append(status,link);
  row.append(toggle,hide);root.append(row,notice,restore,speech);main.before(root);
  let rows=[],fresh=[],expiryTimer;
  function lang(){return document.documentElement.lang==="en"?"en":"vi"}
  function updateLabels(){
   const t=words[lang()];root.setAttribute("aria-label",t.name);
   name.textContent=t.name;hint.textContent=t.hint;greet.textContent=t.hello;
   toggle.setAttribute("aria-label",speech.hidden?t.open:t.close);
   hide.setAttribute("aria-label",t.hide);hide.title=t.hide;
   const summary=fresh.length===1?t.newOne(fresh[0].code):fresh.length>1?t.newMany(fresh.length):"";
   const restoreText=t.restore+(summary?" · "+(fresh.length===1?t.newMany(1):summary):"");
   if(restore.textContent!=="↗ "+restoreText)restore.textContent="↗ "+restoreText;
   restore.setAttribute("aria-label",restoreText);
   if(status.textContent!==summary)status.textContent=summary;link.textContent=t.view;notice.hidden=compact||!summary;
   close.setAttribute("aria-label",t.close);close.title=t.close;
  }
  function showGreeting(open,focus=false){speech.hidden=!open;toggle.setAttribute("aria-expanded",String(open));updateLabels();if(focus)toggle.focus()}
  function setCompact(value,save=false){compact=value;root.dataset.compact=String(value);row.hidden=value;restore.hidden=!value;if(value)showGreeting(false);else updateLabels();if(save)try{localStorage.setItem(key,value?"1":"0")}catch{}}
  let tapMotion=null;
  function wave(){
   if(img.hidden||!img.animate||window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;
   tapMotion?.cancel();
   tapMotion=img.animate([{transform:"translateY(0) rotate(0) scale(1)"},{transform:"translateY(-4px) rotate(-3deg) scale(1.025)",offset:.32},{transform:"translateY(-2px) rotate(2deg) scale(1.01)",offset:.7},{transform:"translateY(0) rotate(0) scale(1)"}],{duration:720,easing:"cubic-bezier(.25,.7,.35,1)"});
  }
  toggle.addEventListener("click",()=>{showGreeting(speech.hidden);wave()});
  const motion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  motion?.addEventListener?.("change",e=>{if(e.matches)tapMotion?.cancel()});
  close.addEventListener("click",()=>showGreeting(false,true));
  hide.addEventListener("click",()=>{setCompact(true,true);restore.focus()});
  restore.addEventListener("click",()=>{setCompact(false,true);toggle.focus()});
  root.addEventListener("keydown",e=>{if(e.key==="Escape"&&!speech.hidden){e.preventDefault();showGreeting(false,true)}});
  img.addEventListener("error",()=>{img.hidden=true;root.classList.add("bhh-mascot-noimage")});
  // Active, recently added codes only. No permission request, audio or duplicate notifications.
  function refreshFresh(){
   clearTimeout(expiryTimer);const now=Date.now(),seen=new Set();
   fresh=rows.filter(x=>{const added=typeof x?.addedAt==="string"?Date.parse(x.addedAt):NaN,end=x?.expiresAt===null?Infinity:Date.parse(x?.expiresAt);
    if(typeof x?.code!=="string"||!x.code.trim()||seen.has(x.code)||!Number.isFinite(added)||added>now||now-added>=freshWindow||!(end>now))return false;seen.add(x.code);return true;
   }).sort((a,b)=>Date.parse(b.addedAt)-Date.parse(a.addedAt));
   updateLabels();
   if(fresh.length){const next=fresh.reduce((min,x)=>Math.min(min,Date.parse(x.addedAt)+freshWindow,x.expiresAt===null?Infinity:Date.parse(x.expiresAt)),Infinity);expiryTimer=setTimeout(refreshFresh,Math.max(20,next-now+20))}
  }
  window.addEventListener("bhh:giftcodes",e=>{if(Array.isArray(e.detail)){rows=e.detail;refreshFresh()}});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshFresh()});
  window.addEventListener("bhh:language",updateLabels);
  window.addEventListener("bhh:route-leave",()=>showGreeting(false));
  window.addEventListener("storage",e=>{if(e.key===key)setCompact(e.newValue==="1")});
  setCompact(compact);updateLabels();window.BHHGiftRefresh?.();
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
