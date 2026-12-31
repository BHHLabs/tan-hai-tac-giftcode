/* Local logo art. The home route alone preloads motion; all other routes stay static. */
"use strict";
(()=>{
 const script=document.currentScript,brand=document.querySelector(".brand-wide-logo");if(!script?.src||!brand)return;
 const root=new URL("./",script.src),still=new URL("assets/htdc-logo-green.webp?v=1",root).href,motion=new URL("assets/htdc-logo-green-motion.webp?v=1",root).href,icon=new URL("assets/handbook-icon-192.png?v=3",root).href;
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)"),connection=navigator.connection;
 let pending=false,ready=false,failed=false,staticFailed=false;
 function wantsMotion(){return !reduced.matches&&!connection?.saveData&&!document.hidden&&location.pathname===root.pathname}
 function change(src){brand.classList.toggle("brand-icon-fallback",src===icon);if(brand.src!==src)brand.src=src}
 function render(){
  if(staticFailed&&!wantsMotion()){change(icon);return}
  if(!wantsMotion()||failed){change(staticFailed?icon:still);return}
  if(ready){change(motion);return}
  if(pending)return;pending=true;
  const probe=new Image();probe.onload=()=>{pending=false;ready=true;if(wantsMotion()&&!failed)change(motion)};probe.onerror=()=>{pending=false;failed=true;change(staticFailed?icon:still)};probe.src=motion;
 }
 brand.addEventListener("error",()=>{if(brand.src===motion){failed=true;change(staticFailed?icon:still)}else if(brand.src===still){staticFailed=true;brand.classList.add("brand-icon-fallback");change(icon)}});
 if(brand.complete&&brand.naturalWidth===0){staticFailed=true;change(icon)}
 window.addEventListener("bhh:route",render);
 reduced.addEventListener?.("change",render);connection?.addEventListener?.("change",render);
 document.addEventListener("visibilitychange",render);
 render();
})();
