/* Decorative Tết fireworks: separate from the still illustrated background and banner. */
export function canShowFireworks(theme,config,preferences={}){
 return theme==="tet"&&config!=null&&config.fireworksEnabled!==false&&!preferences.reduced&&!preferences.contrast&&!preferences.forced&&!preferences.saveData&&!preferences.hidden
}
export function burstVectors(count,radius,seed=0){
 return Array.from({length:count},(_,i)=>{const a=(i/count)*Math.PI*2+seed,r=radius*(i%2?.76:1);return [Math.cos(a)*r,Math.sin(a)*r]})
}
export function makeFireworks(doc,mobile){
 const layer=doc.createElement("div");layer.id="bhh-tet-fireworks";layer.setAttribute("aria-hidden","true");
 const specs=mobile?[[.73,.35,0,48],[.24,.48,4.5,38]]:[[.78,.32,0,71],[.26,.46,4.5,58]];
 for(const [x,y,delay,r] of specs){
  const blast=doc.createElement("div");blast.className="bhh-tet-blast";blast.style.setProperty("--x",x*100+"%");blast.style.setProperty("--y",y*100+"%");blast.style.setProperty("--delay",delay+"s");
  const rocket=doc.createElement("i");rocket.className="bhh-tet-rocket";blast.append(rocket);
  burstVectors(mobile?12:18,r,delay).forEach(([dx,dy],i)=>{
   const spark=doc.createElement("i");spark.className="bhh-tet-spark";spark.style.setProperty("--dx",dx.toFixed(1)+"px");spark.style.setProperty("--dy",dy.toFixed(1)+"px");
   spark.style.setProperty("--spark",["#ffe4a4","#ffb84f","#ff7778","#fff5da"][i%4]);blast.append(spark)
  });layer.append(blast)
 }return layer
}
function init(){
 const root=document.documentElement,reduce=matchMedia("(prefers-reduced-motion: reduce)"),contrast=matchMedia("(prefers-contrast: more)"),forced=matchMedia("(forced-colors: active)"),mobile=matchMedia("(max-width: 620px)");let layer=null,small=null;
 function sync(){
  const enabled=canShowFireworks(root.dataset.eventTheme,window.BHHWelcomeConfig,{reduced:reduce.matches,contrast:contrast.matches,forced:forced.matches,saveData:navigator.connection?.saveData,hidden:document.hidden});
  if(!enabled){layer?.remove();layer=null;root.dataset.eventFireworks="off";return}
  if(layer&&small===mobile.matches){root.dataset.eventFireworks="on";return}
  layer?.remove();small=mobile.matches;layer=makeFireworks(document,small);document.body.append(layer);root.dataset.eventFireworks="on"
 }
 for(const m of [reduce,contrast,forced,mobile])m.addEventListener?.("change",sync);
 addEventListener("bhh:welcome-config",sync);addEventListener("bhh:route",sync);document.addEventListener("visibilitychange",sync);navigator.connection?.addEventListener?.("change",sync);
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:["data-event-theme"]});sync()
}
if(typeof document!=="undefined"){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init()}
