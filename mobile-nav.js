/* Direct mobile hero link; the remaining destinations use one compact disclosure. */
"use strict";
(()=>{
const script=document.currentScript,nav=document.querySelector(".bhh-compact-nav");if(!script?.src||!nav||nav.classList.contains("bhh-nav-ready"))return;
const root=new URL(".",script.src),mobile=window.matchMedia("(max-width:700px)"),more=document.querySelector("#bhh-nav-toggle"),panel=nav.querySelector("#bhh-nav-panel"),heroes=nav.querySelector(".bhh-hero-primary");
if(!more||!panel||!heroes)return;
let opened=false;const all=[...nav.querySelectorAll("a[data-nav-route]")],related=new Set(["doi-hinh/","chien-ham/","vat-pham/"]);
function current(){const u=new URL(location.href),path=u.pathname;return {key:path.startsWith(root.pathname)?path.slice(root.pathname.length).replace(/index\.html$/,""):"",view:u.searchParams.get("view")||""}}
function language(){const en=window.BHHI18n?.language==="en";for(const n of nav.querySelectorAll("[data-nav-vi]"))n.textContent=en?n.dataset.navEn:n.dataset.navVi;more.setAttribute("aria-label",en?"More navigation":"Menu điều hướng");heroes.setAttribute("aria-label",en?"Hero roster":"Danh sách tướng")}
function active(){let {key,view}=current();const heroGroup=key==="meta/"||key==="doi-hinh/";if(!mobile.matches){if(related.has(key))key="meta/";view=""}else if(!(key==="meta/"&&view==="roster")&&!(key==="doi-hinh/"&&view==="suggest"))view="";
 for(const a of all){const primary=a===heroes,hiddenTeam=a.closest(".bhh-team-panel");const exact=primary?mobile.matches&&key==="meta/"&&view==="roster":(!mobile.matches||!hiddenTeam)&&a.dataset.navRoute===key&&(a.dataset.navView||"")===view;if(exact)a.setAttribute("aria-current","page");else if(primary&&mobile.matches&&heroGroup)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current")}
 heroes.classList.toggle("has-active-route",mobile.matches&&heroGroup);more.classList.toggle("has-active-route",mobile.matches&&all.some(a=>a.getAttribute("aria-current")==="page"&&panel.contains(a)))}
function show(on=false,focus=false){const previous=opened;opened=mobile.matches&&on;nav.dataset.menuOpen=opened?"more":"";more.setAttribute("aria-expanded",String(opened));if(focus&&previous&&!opened&&mobile.matches)more.focus()}
more.addEventListener("click",()=>show(!opened));nav.addEventListener("click",e=>{if(e.target.closest("a[data-nav-route]")&&opened)show(false,panel.contains(document.activeElement))});
document.addEventListener("click",e=>{if(opened&&!nav.contains(e.target)&&!more.contains(e.target))show(false,panel.contains(document.activeElement))});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&opened){e.preventDefault();show(false,true)}});
window.addEventListener("bhh:route-leave",()=>show());
window.addEventListener("bhh:route",()=>{show();active();language()});
window.addEventListener("popstate",()=>{show();active()});window.addEventListener("bhh:language",language);
mobile.addEventListener?.("change",()=>{show();active()});
nav.classList.add("bhh-nav-ready");show();active();language();
})();
