"use strict";
(() => {
 const src=document.currentScript?.src;
 if(!src||document.getElementById("bhh-mascot"))return;
 const asset=new URL("assets/pirate-mascot.webp?v=1",src).href;
 const key="bhh-mascot-compact-v1";
 const words={
  vi:{name:"Thủy thủ BHH",hint:"Chạm để chào nhé!",open:"Mở lời chào nhân vật",close:"Đóng lời chào nhân vật",hide:"Thu gọn nhân vật",restore:"Hiện nhân vật",hello:"Chào thuyền trưởng! Chúc bạn luôn vui trên hành trình khám phá kho báu. Ghé Sổ Tay để xem mã quà, đội hình và cẩm nang nhé!"},
  en:{name:"BHH Sailor",hint:"Tap to say hello!",open:"Open mascot greeting",close:"Close mascot greeting",hide:"Minimize mascot",restore:"Show mascot",hello:"Ahoy, Captain! Enjoy your treasure hunt. Visit the Handbook for gift codes, teams and guides!"}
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
  row.append(toggle,hide);root.append(row,restore,speech);main.before(root);
  function lang(){return document.documentElement.lang==="en"?"en":"vi"}
  function updateLabels(){
   const t=words[lang()];root.setAttribute("aria-label",t.name);
   name.textContent=t.name;hint.textContent=t.hint;greet.textContent=t.hello;
   toggle.setAttribute("aria-label",speech.hidden?t.open:t.close);
   hide.setAttribute("aria-label",t.hide);hide.title=t.hide;
   restore.textContent="↗ "+t.restore;restore.setAttribute("aria-label",t.restore);
   close.setAttribute("aria-label",t.close);close.title=t.close;
  }
  function showGreeting(open,focus=false){speech.hidden=!open;toggle.setAttribute("aria-expanded",String(open));updateLabels();if(focus)toggle.focus()}
  function setCompact(value,save=false){compact=value;root.dataset.compact=String(value);row.hidden=value;restore.hidden=!value;if(value)showGreeting(false);if(save)try{localStorage.setItem(key,value?"1":"0")}catch{}}
  let tapMotion=null;
  function wave(){
   if(img.hidden||!img.animate||window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;
   tapMotion?.cancel();
   tapMotion=img.animate([{transform:"translateY(0) rotate(0)"},{transform:"translateY(-6px) rotate(-7deg)",offset:.4},{transform:"translateY(-2px) rotate(4deg)",offset:.72},{transform:"translateY(0) rotate(0)"}],{duration:500,easing:"ease-out"});
  }
  toggle.addEventListener("click",()=>{showGreeting(speech.hidden);wave()});
  const motion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  motion?.addEventListener?.("change",e=>{if(e.matches)tapMotion?.cancel()});
  close.addEventListener("click",()=>showGreeting(false,true));
  hide.addEventListener("click",()=>{setCompact(true,true);restore.focus()});
  restore.addEventListener("click",()=>{setCompact(false,true);toggle.focus()});
  root.addEventListener("keydown",e=>{if(e.key==="Escape"&&!speech.hidden){e.preventDefault();showGreeting(false,true)}});
  img.addEventListener("error",()=>{img.hidden=true;root.classList.add("bhh-mascot-noimage")});
  window.addEventListener("bhh:language",updateLabels);
  window.addEventListener("bhh:route-leave",()=>showGreeting(false));
  window.addEventListener("storage",e=>{if(e.key===key)setCompact(e.newValue==="1")});
  setCompact(compact);updateLabels();
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
