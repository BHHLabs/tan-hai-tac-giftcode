"use strict";(()=>{
const script=document.currentScript,root=new URL(".",script.src),routes=new Map([["", "app.js?v=15"],["huong-dan/",null],["tai-game/",null],["meta/","meta.js?v=20"],["vat-pham/","vat-pham.js?v=5"],["doi-hinh/",["teams.js?v=7","meta.js?v=20"]],["chien-ham/","fleet.js?v=6"],["cam-nang/","cam-nang.js?v=8"],["ung-ho/","donate.js?v=1"]]);let current=new URL(location.href),pending=null,serial=0;
function route(u){if(u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return null;const path=u.pathname.slice(root.pathname.length);return routes.has(path)?path:null}
if(route(current)===null||!document.querySelector("main"))return;
function absolute(container,url){for(const node of container.querySelectorAll("[href],[src]"))for(const attr of ["href","src"]){const val=node.getAttribute(attr);if(!val||/^(data:|blob:|javascript:)/i.test(val))continue;try{node.setAttribute(attr,new URL(val,url).href)}catch{}}}
absolute(document.head,current);absolute(document.querySelector("header"),current);absolute(document.querySelector("footer"),current);
function setNav(u){for(const a of document.querySelectorAll(".tabs a")){const path=route(new URL(a.href));if(path===route(u)||(["chien-ham/","vat-pham/","doi-hinh/"].includes(route(u))&&path==="meta/"))a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")}}
function scrollToTarget(url,y){requestAnimationFrame(()=>{if(Number.isFinite(y)){window.scrollTo({top:y,behavior:"instant"});return}if(/^#(?:tat-ca|trang-bi|bao-vat|da|thu-cung|thien-phu|bo-trang-bi|cong-huong|thong-thao)$/.test(url.hash)&&route(url)==="vat-pham/"){const nav=document.getElementById("catalogue-nav");if(nav){nav.scrollIntoView({behavior:"instant",block:"start"});return}}if(url.hash){try{const target=document.getElementById(decodeURIComponent(url.hash.slice(1)));if(target){target.scrollIntoView({behavior:"instant"});return}}catch{}}window.scrollTo({top:0,behavior:"instant"})})}
async function loadRouteScript(path,id,signal){const entry=routes.get(path);if(!entry)return;for(const name of Array.isArray(entry)?entry:[entry]){if(id!==serial||signal.aborted)return;await new Promise((resolve,reject)=>{const el=document.createElement("script");el.src=new URL(name,root).href;el.dataset.bhhRouteScript="";el.onload=()=>resolve();el.onerror=()=>reject(Error("route script"));document.body.append(el)})}}
function saveScroll(){try{history.replaceState({...history.state,bhhScroll:window.scrollY},"",current.href)}catch{}}
history.scrollRestoration="manual";
async function go(url,{pop=false,scroll}={}){
 const path=route(url);if(path===null)return;
 if(url.pathname===current.pathname&&url.search===current.search){if(pending){pending.abort();pending=null;serial++;document.querySelector("main")?.removeAttribute("aria-busy");document.documentElement.classList.remove("bhh-route-loading")}if(!pop){saveScroll();if(url.href!==current.href)history.pushState({bhhScroll:0},"",url.href)}current=url;scrollToTarget(url,scroll);return}
 if(pending)pending.abort();const controller=new AbortController();pending=controller;const id=++serial;
 const oldMain=document.querySelector("main");oldMain?.setAttribute("aria-busy","true");document.documentElement.classList.add("bhh-route-loading");
 try{
  const fetchURL=new URL(url.href);fetchURL.hash="";const res=await fetch(fetchURL,{cache:"no-cache",signal:controller.signal});if(!res.ok)throw Error("HTTP");const parsed=new DOMParser().parseFromString(await res.text(),"text/html"),incoming=parsed.querySelector("main");if(!incoming||id!==serial||controller.signal.aborted)throw Error("route missing");
  absolute(incoming,url);for(const tag of incoming.querySelectorAll("script"))tag.remove();if(!pop){saveScroll();history.pushState({bhhScroll:0},"",url.href)}
  window.dispatchEvent(new Event("bhh:route-leave"));for(const tag of document.querySelectorAll("script[data-bhh-route-script]"))tag.remove();const main=document.importNode(incoming,true);oldMain.replaceWith(main);current=url;document.title=parsed.title||document.title;
  const canonical=document.querySelector('link[rel="canonical"]'),newCanonical=parsed.querySelector('link[rel="canonical"]');if(canonical&&newCanonical)canonical.href=new URL(newCanonical.getAttribute("href"),url).href;
  const desc=document.querySelector('meta[name="description"]'),newDesc=parsed.querySelector('meta[name="description"]');if(desc&&newDesc)desc.content=newDesc.content;
  setNav(url);await loadRouteScript(path,id,controller.signal);if(id!==serial)return;window.dispatchEvent(new CustomEvent("bhh:route",{detail:{pathname:path}}));scrollToTarget(url,scroll);
 }catch(e){if(controller.signal.aborted||id!==serial)return;location.assign(url.href)}finally{if(id===serial){pending=null;document.querySelector("main")?.removeAttribute("aria-busy");document.documentElement.classList.remove("bhh-route-loading")}}
}
document.addEventListener("click",e=>{if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const a=e.target.closest?.("a[href]");if(!a||a.target&&a.target!=="_self"||a.hasAttribute("download"))return;let url;try{url=new URL(a.href)}catch{return}if(route(url)===null)return;if(url.pathname===current.pathname&&url.search===current.search&&url.hash&&url.hash!==current.hash)return;e.preventDefault();go(url)});
window.addEventListener("popstate",e=>{const url=new URL(location.href);if(route(url)!==null)go(url,{pop:true,scroll:e.state?.bhhScroll})});
window.addEventListener("hashchange",()=>{if(location.pathname===current.pathname&&location.search===current.search)current=new URL(location.href)});
})();

