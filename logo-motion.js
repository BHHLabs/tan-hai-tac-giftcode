/* Local branding: immutable custom media, seasonal logo selection and static fallback. */
"use strict";
(()=>{
 const script=document.currentScript,brand=document.querySelector(".brand-wide-logo");if(!script?.src||!brand)return;
 const root=new URL("./",script.src),original={still:"assets/htdc-logo-green.webp?v=1",motion:"assets/htdc-logo-wave-motion.webp?v=1"},originalIcon={small:"assets/handbook-icon-32.png?v=4",apple:"assets/handbook-icon-192.png?v=4"};
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)"),connection=navigator.connection;
 let config=null,current=null,serial=0,pending=false,ready=false,failed=false,staticFailed=false,refreshing=false;
 function safe(p,kind){return typeof p==="string"&&new RegExp("^assets/brand/"+kind+"-[a-f0-9]{64}\\.(gif|webp|png)$").test(p)&&(kind==="logo-motion"?(/\.(gif|webp)$/.test(p)):p.endsWith(".png"))}
 function checked(x){
  if(!x||typeof x!=="object"||!x.logos||typeof x.logos!=="object"||!(/^[a-f0-9]{64}$/.test(x.version)||x.version==="default"))return null;
  const logos={};for(const id of ["default","tet","christmas","mid-autumn","halloween","new-year","valentine","women-day","reunification","labor-day","children-day","national-day","vn-women-day","teachers-day","hung-kings","doan-ngo","vu-lan"]){const a=x.logos[id];if(a&&safe(a.still,"logo-still")&&safe(a.motion,"logo-motion"))logos[id]=a}
  const i=x.icon,icon=i&&safe(i.small,"icon-32")&&safe(i.apple,"icon-192")&&safe(i.large,"icon-512")&&safe(i.maskable,"icon-maskable")?i:null;
  return {version:x.version,logos,icon};
 }
 function select(x,theme){return x?.logos[theme]||x?.logos.default||original}
 function wantsMotion(){return !reduced.matches&&!connection?.saveData&&!document.hidden&&location.pathname===root.pathname}
 function change(src){brand.classList.toggle("brand-icon-fallback",src===current.icon);if(brand.src!==src)brand.src=src}
 function render(){
  if(!current)return;
  if(staticFailed&&!wantsMotion()){change(current.icon);return}
  if(!wantsMotion()||failed){change(staticFailed?current.icon:current.still);return}
  if(ready){change(current.motion);return}
  if(pending)return;pending=true;const token=serial;
  const probe=new Image();probe.onload=()=>{if(token!==serial)return;pending=false;ready=true;if(wantsMotion()&&!failed)change(current.motion)};probe.onerror=()=>{if(token!==serial)return;pending=false;failed=true;change(staticFailed?current.icon:current.still)};probe.src=current.motion;
 }
 function refreshSelection(){
  const a=select(config,document.documentElement.dataset.eventTheme||"default"),i=config?.icon||originalIcon,next={still:new URL(a.still,root).href,motion:new URL(a.motion,root).href,icon:new URL(i.apple,root).href};
  if(current&&current.still===next.still&&current.motion===next.motion&&current.icon===next.icon){render();return}
  serial++;current=next;pending=ready=failed=staticFailed=false;change(current.still);render();
 }
 let iconSignature="";
 function patchIcon(){
  const i=config?.icon||originalIcon;window.BHHBrandIcon=new URL(i.apple,root).href;const signature=JSON.stringify([config?.version||"default",i.small,i.apple]);if(iconSignature===signature)return;iconSignature=signature;
  for(const link of document.querySelectorAll('link[rel="icon"]')){link.href=new URL(i.small,root).href;link.type="image/png"}
  for(const link of document.querySelectorAll('link[rel="apple-touch-icon"]'))link.href=new URL(i.apple,root).href;
  for(const link of document.querySelectorAll('link[rel="manifest"]'))link.href=new URL("manifest.webmanifest?v=4",root).href;
 }
 async function readBrand(){if(refreshing)return;refreshing=true;try{const r=await fetch(new URL("branding.json",root),{cache:"no-store"});if(!r.ok)throw Error("brand");const x=checked(await r.json());if(x){config=x;patchIcon();refreshSelection()}}catch{/* Keep last verified custom branding or original. */}finally{refreshing=false}}
 brand.addEventListener("error",()=>{if(!current)return;if(brand.src===current.motion){failed=true;change(staticFailed?current.icon:current.still)}else if(brand.src===current.still){staticFailed=true;change(current.icon)}else if(brand.src===current.icon&&current.icon!==new URL(originalIcon.apple,root).href){brand.src=new URL(originalIcon.apple,root).href}});
 window.addEventListener("bhh:route",()=>{patchIcon();refreshSelection()});reduced.addEventListener?.("change",render);connection?.addEventListener?.("change",render);
 document.addEventListener("visibilitychange",()=>{render();if(!document.hidden)readBrand()});
 if(window.MutationObserver)new MutationObserver(refreshSelection).observe(document.documentElement,{attributes:true,attributeFilter:["data-event-theme"]});
 window.addEventListener("focus",readBrand);setInterval(()=>{if(!document.hidden)readBrand()},60000);
 refreshSelection();readBrand();
})();
