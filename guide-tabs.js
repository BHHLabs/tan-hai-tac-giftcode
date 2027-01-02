"use strict";
(()=>{const main=document.querySelector(".guide-workbench"),nav=main?.querySelector(".guide-topic-tabs");if(!main||!nav||main.dataset.guideReady)return;
const links=[...nav.querySelectorAll("[data-guide-topic]")],panels=[...main.querySelectorAll("[data-guide-panel]")],map=new Map(panels.map(panel=>[panel.dataset.guidePanel,panel]));
if(links.length!==map.size||!map.has("nhap-giftcode")||links.some(a=>!map.has(a.dataset.guideTopic)))return;
if(window.BHH_EN_DICTIONARY)Object.assign(window.BHH_EN_DICTIONARY,{"Chọn hướng dẫn cần xem":"Choose a guide","Nhập Giftcode":"Redeem gift codes","Tam Tinh 3vs3":"Tam Tinh 3v3","Mở mục cần xem để tra cứu nhanh, không cần cuộn qua hướng dẫn khác.":"Choose a topic without scrolling through unrelated guides.","Chọn mục hướng dẫn":"Guide topics"});
const controller=new AbortController(),signal=controller.signal;window.addEventListener("bhh:route-leave",()=>controller.abort(),{once:true});
function target(){try{const hash=decodeURIComponent(location.hash.slice(1));return map.has(hash)?hash:"nhap-giftcode"}catch{return "nhap-giftcode"}}
function show(key){if(!map.has(key))key="nhap-giftcode";main.dataset.guideReady="1";main.dataset.guideActive=key;for(const panel of panels)panel.hidden=panel.dataset.guidePanel!==key;for(const link of links){if(link.dataset.guideTopic===key)link.setAttribute("aria-current","location");else link.removeAttribute("aria-current")}}
function choose(key){const old=location.href;show(key);const u=new URL(old);u.hash=key;if(u.href!==old){try{history.replaceState({...history.state,bhhScroll:window.scrollY},"",old);history.pushState({bhhScroll:window.scrollY},"",u.href);window.dispatchEvent(new HashChangeEvent("hashchange",{oldURL:old,newURL:u.href}))}catch{location.hash=key}}}
for(const link of links)link.addEventListener("click",e=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();choose(link.dataset.guideTopic)},{signal});
for(const name of ["hashchange","popstate"])window.addEventListener(name,()=>show(target()),{signal});show(target());
})();
