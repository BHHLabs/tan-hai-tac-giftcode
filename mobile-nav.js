/* Compact mobile navigation. Desktop keeps its original horizontal tabs. */
"use strict";
(()=>{
const script=document.currentScript,nav=document.querySelector(".bhh-compact-nav");if(!script?.src||!nav||nav.classList.contains("bhh-nav-ready"))return;
const root=new URL(".",script.src),toggle=nav.querySelector("#bhh-nav-toggle"),panel=nav.querySelector("#bhh-nav-panel");if(!toggle||!panel)return;
const mobile=window.matchMedia("(max-width:700px)");
let opened=false;const all=[...nav.querySelectorAll("a[data-nav-route]")];
const related=new Set(["doi-hinh/","chien-ham/","vat-pham/"]);
function route(){const path=location.pathname;return path.startsWith(root.pathname)?path.slice(root.pathname.length).replace(/index\.html$/,""):""}
function language(){const en=window.BHHI18n?.language==="en";for(const n of nav.querySelectorAll("[data-nav-vi]"))n.textContent=en?n.dataset.navEn:n.dataset.navVi;toggle.setAttribute("aria-label",en?"More navigation":"Mở thêm điều hướng")}
function active(){let key=route();if(!mobile.matches&&related.has(key))key="meta/";for(const a of all){if(a.dataset.navRoute===key)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")}const extra=all.some(a=>a.dataset.navRoute===key&&panel.contains(a));toggle.classList.toggle("has-active-route",mobile.matches&&extra)}
function show(value,focus=false){opened=!!value&&mobile.matches;nav.classList.toggle("is-menu-open",opened);toggle.setAttribute("aria-expanded",String(opened));if(focus&&!opened&&mobile.matches)toggle.focus()}
toggle.addEventListener("click",()=>show(!opened));
nav.addEventListener("click",e=>{if(e.target.closest("a[data-nav-route]")&&opened)show(false,panel.contains(document.activeElement))});
document.addEventListener("click",e=>{if(opened&&!nav.contains(e.target))show(false,panel.contains(document.activeElement))});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&opened){e.preventDefault();show(false,true)}});
window.addEventListener("bhh:route-leave",()=>show(false));
window.addEventListener("bhh:route",()=>{show(false);active();language()});
window.addEventListener("popstate",()=>{show(false);active()});
window.addEventListener("bhh:language",language);
mobile.addEventListener?.("change",()=>{show(false);active()});
nav.classList.add("bhh-nav-ready");show(false);active();language();
})();
