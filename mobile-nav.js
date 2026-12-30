/* Compact mobile navigation with grouped heroes & teams. Desktop retains five tabs. */
"use strict";
(()=>{
const script=document.currentScript,nav=document.querySelector(".bhh-compact-nav");if(!script?.src||!nav||nav.classList.contains("bhh-nav-ready"))return;
const root=new URL(".",script.src),mobile=window.matchMedia("(max-width:700px)"),buttons={team:nav.querySelector("#bhh-team-toggle"),more:document.querySelector("#bhh-nav-toggle")},panels={team:nav.querySelector("#bhh-team-panel"),more:nav.querySelector("#bhh-nav-panel")};
if(!buttons.team||!buttons.more||!panels.team||!panels.more)return;
let opened="";const all=[...nav.querySelectorAll("a[data-nav-route]")],related=new Set(["doi-hinh/","chien-ham/","vat-pham/"]);
function current(){const u=new URL(location.href),path=u.pathname;return {key:path.startsWith(root.pathname)?path.slice(root.pathname.length).replace(/index\.html$/,""):"",view:u.searchParams.get("view")||""}}
function language(){const en=window.BHHI18n?.language==="en";for(const n of nav.querySelectorAll("[data-nav-vi]"))n.textContent=en?n.dataset.navEn:n.dataset.navVi;buttons.more.setAttribute("aria-label",en?"More navigation":"Menu điều hướng");buttons.team.setAttribute("aria-label",en?"Heroes and teams":"Tướng và đội hình")}
function active(){let {key,view}=current();if(!mobile.matches){if(related.has(key))key="meta/";view=""}else if(!(key==="meta/"&&view==="roster")&&!(key==="doi-hinh/"&&view==="suggest"))view="";
 for(const a of all){if(a.dataset.navRoute===key&&(a.dataset.navView||"")===view)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")}
 for(const k of Object.keys(buttons)){buttons[k].classList.toggle("has-active-route",mobile.matches&&all.some(a=>a.getAttribute("aria-current")==="page"&&panels[k].contains(a)))}
}
function show(key="",focus=false){const previous=opened;opened=mobile.matches&&Object.hasOwn(buttons,key)?key:"";nav.dataset.menuOpen=opened;for(const k of Object.keys(buttons))buttons[k].setAttribute("aria-expanded",String(opened===k));if(focus&&previous&&!opened&&mobile.matches)buttons[previous].focus()}
for(const k of Object.keys(buttons))buttons[k].addEventListener("click",()=>show(opened===k?"":k));
nav.addEventListener("click",e=>{if(e.target.closest("a[data-nav-route]")&&opened)show("",panels[opened].contains(document.activeElement))});
document.addEventListener("click",e=>{if(opened&&!nav.contains(e.target)&&!buttons.more.contains(e.target))show("",panels[opened].contains(document.activeElement))});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&opened){e.preventDefault();show("",true)}});
window.addEventListener("bhh:route-leave",()=>show(""));
window.addEventListener("bhh:route",()=>{show("");active();language()});
window.addEventListener("popstate",()=>{show("");active()});
window.addEventListener("bhh:language",language);
mobile.addEventListener?.("change",()=>{show("");active()});
nav.classList.add("bhh-nav-ready");show("");active();language();
})();
