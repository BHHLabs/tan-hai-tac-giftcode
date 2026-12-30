"use strict";
(() => {
 const src=document.currentScript?.src;
 if(!src||document.getElementById("bhh-mascot"))return;
 const costumes={pirate:"assets/mam-hai-tac.webp?v=2",casual:"assets/mam-casual.webp?v=2",tet:"assets/mam-tet.webp?v=1",summer:"assets/mam-summer.webp?v=1",festival:"assets/mam-festival.webp?v=1",night:"assets/mam-night.webp?v=1",autumn:"assets/mam-autumn.webp?v=1",winter:"assets/mam-winter.webp?v=1",christmas:"assets/mam-christmas.webp?v=1",halloween:"assets/mam-halloween.webp?v=1","mid-autumn":"assets/mam-mid-autumn.webp?v=1",rain:"assets/mam-rain.webp?v=1",spring:"assets/mam-spring.webp?v=1",school:"assets/mam-school.webp?v=1",gala:"assets/mam-gala.webp?v=1"};
 const rigAmplitude={pirate:5,casual:3,tet:3,festival:3,autumn:3,christmas:3,rain:3,spring:3,school:3,halloween:3};const blinkOnly=new Set(["mid-autumn","gala"]);
 const assetFor=id=>new URL(costumes[id]||costumes.pirate,src).href;
 const happyPirate=new URL("assets/mam-hai-tac-blink.webp?v=1",src).href;
 const validId=id=>typeof id==="string"&&Object.prototype.hasOwnProperty.call(costumes,id)?id:"pirate";
 function validDay(x){return typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+"T00:00:00Z"))&&new Date(x+"T00:00:00Z").toISOString().slice(0,10)===x}
 function effectiveCostume(w,now=Date.now()){
  if(!w||typeof w!=="object"||Array.isArray(w))return "pirate";
  let day="",hour=12;try{const parts=Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"}).formatToParts(new Date(now)).map(x=>[x.type,x.value]));day=parts.year+"-"+parts.month+"-"+parts.day;hour=Number(parts.hour)}catch{}
  const active=w.enabled===true&&((w.startDate===""&&w.endDate==="")||(validDay(w.startDate)&&validDay(w.endDate)&&w.startDate<=w.endDate&&day>=w.startDate&&day<=w.endDate));
  if(active)return validId(w.active);
  if(w.dayNightEnabled===true&&(hour>=18||hour<6))return validId(w.night);
  return validId(w.default);
 }
 const key="bhh-mascot-compact-v1",floatKey="bhh-mascot-floating-v1",freshWindow=48*60*60*1000;
 const guides={
  vi:{meta:"Chạm vào tướng để xem kỹ năng, trang bị và đội hình nhé!",suggest:"Chạm hoặc kéo tướng vào sân để xếp đội hình nhé!",teams:"Chọn một đội hình để xem cách bố trí nhé!",handbook:"Chọn chủ đề cẩm nang muốn khám phá nhé!",items:"Tìm vật phẩm hoặc lọc theo loại để tra cứu nhé!",fleet:"Chọn chiến hạm hoặc lõi để xem chi tiết nhé!",guide:"Xem các bước nhập Giftcode nhé!",download:"Chọn nơi tải game chính thức phù hợp thiết bị nhé!",donate:"Cảm ơn thuyền trưởng đã ghé thăm!"},
  en:{meta:"Tap a hero to see skills, equipment and teams!",suggest:"Tap or drag heroes onto the board to build a team!",teams:"Choose a team to see its lineup!",handbook:"Choose a handbook topic to explore!",items:"Search or filter items to learn more!",fleet:"Choose a ship or core to see details!",guide:"See how to redeem gift codes!",download:"Choose an official game download for your device!",donate:"Thank you for visiting, Captain!"}
 };
 function contextGuide(language){
  try{const u=new URL(location.href),base=new URL("./",src),path=u.pathname.slice(base.pathname.length).replace(/\/+$/,"");
   const route=path==="doi-hinh"?(u.searchParams.get("view")==="suggest"?"suggest":"teams"):({"meta":"meta","cam-nang":"handbook","vat-pham":"items","chien-ham":"fleet","huong-dan":"guide","tai-game":"download","ung-ho":"donate"})[path];
   return guides[language][route]||"";
  }catch{return ""}
 }
 const words={
  vi:{name:"Mầm Hải Tặc",hint:"Chào thuyền trưởng!",newOne:code=>"Mã mới: "+code,newMany:n=>"Có "+n+" mã mới!",view:"Xem Giftcode",open:"Mở lời chào nhân vật",close:"Đóng lời chào nhân vật",hide:"Thu gọn nhân vật",restore:"Hiện nhân vật",floating:"Thả nổi Mầm",dock:"Về đầu trang",corner:"Đổi góc đứng",roam:"Cho Mầm đi dạo",still:"Đứng yên",hello:"Mầm chào thuyền trưởng! Chúc bạn luôn vui trên hành trình khám phá kho báu. Ghé Sổ Tay để xem mã quà, đội hình và cẩm nang nhé!"},
  en:{name:"Pirate Mầm",hint:"Ahoy, Captain!",newOne:code=>"New code: "+code,newMany:n=>n+(n===1?" new code!":" new codes!"),view:"View gift codes",open:"Open mascot greeting",close:"Close mascot greeting",hide:"Minimize mascot",restore:"Show mascot",floating:"Float Mầm",dock:"Return to header",corner:"Change corner",roam:"Let Mầm roam",still:"Stand still",hello:"Mầm says ahoy, Captain! Enjoy your treasure hunt. Visit the Handbook for gift codes, teams and guides!"}
 };
 let compact=false,floating=false,corner="br",roam=false,autoRoam=false;
 const corners=["tl","tr","br","bl"],positions=[...corners,"ml","mr"];
 try{const hiddenPref=localStorage.getItem(key),floatPref=localStorage.getItem(floatKey);compact=hiddenPref==="1";const f=JSON.parse(floatPref||"null");if(f){floating=f.floating===true;corner=positions.includes(f.corner)?f.corner:"br";roam=f.roam===true;autoRoam=f.autoRoam===true&&roam}else if(hiddenPref==null&&floatPref==null){roam=true;autoRoam=true}}catch{}
 function node(tag,cls){const el=document.createElement(tag);if(cls)el.className=cls;return el}
 function button(cls){const el=node("button",cls);el.type="button";return el}
 function init(){
  const main=document.querySelector("main");if(!main||document.getElementById("bhh-mascot"))return;
  const root=node("aside","bhh-mascot");root.id="bhh-mascot";root.setAttribute("data-no-i18n","");
  const row=node("div","bhh-mascot-row"),toggle=button("bhh-mascot-toggle"),img=node("img","bhh-mascot-img");
  img.src=assetFor("pirate");img.alt="";img.width=112;img.height=112;img.decoding="async";
  const visual=node("span","bhh-mascot-visual");visual.append(img);
  // Two clipped presentations of the same approved PNG/WebP: wrist pivot is exact.
  // The full image remains visible until both SVG layers load successfully.
  let handMove=null,blinkLayer=null,blinkReady=false,rigReady=false,rigSvg=null,rigSerial=0;
  let activeCostume="pirate",pendingCostume=null,costumeSerial=0,wardrobeConfig=window.BHHWelcomeConfig?.wardrobe||null;const failedUntil=new Map();
  function mountRig(id){
   const serial=++rigSerial;rigSvg?.remove();rigSvg=null;handMove=null;blinkLayer=null;blinkReady=false;rigReady=false;visual.classList.remove("is-rigged");
   const amplitude=rigAmplitude[id]||0;if((!amplitude&&!blinkOnly.has(id))||!document.createElementNS)return;
   const asset=assetFor(id);
   const ns="http://www.w3.org/2000/svg",svgNode=(tag,attrs={})=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n};
   const outline="M 800 640 Q 806 622 813 617 Q 815 589 826 589 Q 836 587 845 601 Q 846 579 855 563 Q 862 550 874 552 Q 888 554 888 572 L 879 589 Q 897 568 910 569 Q 927 571 925 586 L 916 597 Q 931 590 941 600 Q 948 610 934 621 Q 949 620 951 632 Q 948 648 927 657 L 908 665 L 878 692 L 855 713 L 836 711 L 821 701 L 808 684 Z";
   const svg=svgNode("svg",{class:"bhh-mascot-rig",viewBox:"0 0 1199 1312","aria-hidden":"true",focusable:"false"});rigSvg=svg;
   const defs=svgNode("defs"),baseClip=svgNode("clipPath",{id:"bhh-mam-base"}),handClip=svgNode("clipPath",{id:"bhh-mam-hand"}),eyeClip=svgNode("clipPath",{id:"bhh-mam-eyes"});
   baseClip.append(svgNode("path",{"clip-rule":"evenodd",d:"M0 0H1199V1312H0Z "+outline}));
   handClip.append(svgNode("path",{d:outline}));
   eyeClip.append(svgNode("path",{d:"M426 441 Q455 421 492 423 L570 448 Q590 481 592 522 Q590 576 573 599 L463 604 Q421 585 418 549 Q416 485 426 441Z M662 418 Q696 398 743 410 Q787 427 798 455 L792 544 Q785 575 749 581 L668 572 Q646 555 645 513 Q645 454 662 418Z"}));
   defs.append(baseClip,handClip,eyeClip);
   const hand=svgNode("g"),layer=(clip)=>svgNode("image",{href:asset,width:1199,height:1312,"clip-path":"url(#"+clip+")"});
   const moving=amplitude?layer("bhh-mam-hand"):null,fixed=amplitude?layer("bhh-mam-base"):svgNode("image",{href:asset,width:1199,height:1312});
   if(amplitude)handMove=svgNode("animateTransform",{attributeName:"transform",type:"rotate",begin:"indefinite",dur:"1.05s",values:"0 848 696;"+(-amplitude)+" 848 696;"+amplitude+" 848 696;"+(-Math.max(2,amplitude-1))+" 848 696;0 848 696",keyTimes:"0;.22;.5;.78;1",calcMode:"spline",keySplines:".35 .1 .4 1;.42 0 .58 1;.42 0 .58 1;.35 .1 .4 1"});
   if(amplitude)hand.append(moving,handMove);
   blinkLayer=svgNode("image",{href:happyPirate,width:1199,height:1312,opacity:"0","clip-path":"url(#bhh-mam-eyes)"});
   blinkLayer.addEventListener("load",()=>{if(serial!==rigSerial)return;blinkReady=true;scheduleBlink()},{once:true});
   if(amplitude)svg.append(defs,hand,fixed,blinkLayer);else svg.append(defs,fixed,blinkLayer);visual.append(svg);
   let loaded=0,failed=false;const layerReady=()=>{if(serial!==rigSerial||failed||++loaded!==(amplitude?2:1))return;rigReady=true;visual.classList.add("is-rigged");wave();scheduleBlink()};
   for(const layerImg of amplitude?[moving,fixed]:[fixed]){layerImg.addEventListener("load",layerReady,{once:true});layerImg.addEventListener("error",()=>{if(serial!==rigSerial)return;failed=true;rigReady=false;visual.classList.remove("is-rigged")},{once:true})}
  }
  mountRig("pirate");
  const copy=node("span","bhh-mascot-copy"),name=node("strong"),hint=node("small");copy.append(name,hint);
  toggle.append(visual,copy);toggle.setAttribute("aria-controls","bhh-mascot-greeting");toggle.setAttribute("aria-expanded","false");
  const hide=button("bhh-mascot-hide");hide.textContent="−";
  const floatButton=button("bhh-mascot-float");floatButton.textContent="↗";
  const restore=button("bhh-mascot-restore");
  const speech=node("div","bhh-mascot-greeting");speech.id="bhh-mascot-greeting";speech.hidden=true;
  const greet=node("p"),close=button("bhh-mascot-close");close.textContent="×";
  const modePanel=node("div","bhh-mascot-mode"),dockButton=button("bhh-mascot-mode-button"),cornerButton=button("bhh-mascot-mode-button"),roamButton=button("bhh-mascot-mode-button"),floatHide=button("bhh-mascot-mode-button");modePanel.append(dockButton,cornerButton,roamButton,floatHide);modePanel.hidden=true;
  speech.append(greet,close,modePanel);
  const notice=node("div","bhh-mascot-notice"),status=node("span"),link=node("a");
  notice.hidden=true;status.setAttribute("role","status");status.setAttribute("aria-live","polite");link.href=new URL("./#grid",src).href;notice.append(status,link);
  const badge=node("span","bhh-mascot-badge");badge.hidden=true;badge.setAttribute("aria-hidden","true");toggle.append(badge);
  row.append(toggle,floatButton,hide);root.append(row,notice,restore,speech);main.before(root);
  let rows=[],fresh=[],expiryTimer,ratingStars=0,ratingNote=null,ratingRenderKey="",lastLauncher=null;
  function publishAppearance(){
   root.dataset.costume=activeCostume;
   const art={id:activeCostume,asset:assetFor(activeCostume),toastAsset:activeCostume==="pirate"?happyPirate:assetFor(activeCostume)};
   window.BHHMamAppearance=art;window.dispatchEvent?.(new CustomEvent("bhh:mam-appearance",{detail:art}));renderRating();
  }
  function switchCostume(id){
   id=validId(id);if((failedUntil.get(id)||0)>Date.now())id="pirate";
   if(id===activeCostume){if(pendingCostume){costumeSerial++;pendingCostume=null}return}
   if(pendingCostume===id)return;pendingCostume=id;const serial=++costumeSerial,probe=node("img");
   probe.addEventListener("load",()=>{if(serial!==costumeSerial)return;pendingCostume=null;activeCostume=id;tapMotion?.cancel();blinkMotion?.cancel();try{handMove?.endElement?.()}catch{}img.hidden=false;img.src=assetFor(id);mountRig(id);publishAppearance();scheduleBlink();if(!rigAmplitude[id])wave()},{once:true});
   probe.addEventListener("error",()=>{if(serial!==costumeSerial)return;pendingCostume=null;failedUntil.set(id,Date.now()+300000);if(id!=="pirate")switchCostume("pirate")},{once:true});
   probe.src=assetFor(id);
  }
  function refreshWardrobe(){switchCostume(effectiveCostume(wardrobeConfig))}
  function renderRating(){
   if(!ratingStars||compact){ratingNote?.remove();ratingNote=null;ratingRenderKey="";return}
   const panel=document.getElementById("site-rating"),status=panel?.querySelector(".site-rating-status");if(!status)return;const key=ratingStars+"|"+lang()+"|"+activeCostume;if(ratingNote&&ratingRenderKey===key)return;ratingRenderKey=key;
   if(!ratingNote){ratingNote=node("div","bhh-mam-rating");ratingNote.setAttribute("data-no-i18n","");ratingNote.setAttribute("role","status");status.after(ratingNote)}
   const high=ratingStars>=4,icon=node("img","bhh-mam-rating-icon"),text=node("span");icon.alt="";icon.width=40;icon.height=40;icon.src=high?(window.BHHMamAppearance?.toastAsset||happyPirate):assetFor(activeCostume);
   text.textContent=lang()==="en"?(high?"Thank you for your feedback, Captain!":"Thanks for your feedback, Captain. Mầm will keep improving!"):(high?"Cảm ơn thuyền trưởng đã đánh giá!":"Cảm ơn thuyền trưởng đã góp ý. Mầm sẽ cố gắng tốt hơn!");
   ratingNote.classList.toggle("bhh-mam-rating-happy",high);ratingNote.replaceChildren(icon,text);
  }
  function announceLauncher(){
   const available=typeof window.BHHSupportOpen==="function"&&!compact&&!(floating&&(root.dataset.blocked||root.dataset.externalDrag));
   if(lastLauncher===available)return;lastLauncher=available;window.BHHSupportLauncherAvailable?.(available);window.dispatchEvent?.(new Event("bhh:mam-launcher"));
  }
  function lang(){return document.documentElement.lang==="en"?"en":"vi"}
  function updateLabels(){
   const t=words[lang()];root.setAttribute("aria-label",t.name);
   name.textContent=t.name;const guide=contextGuide(lang());hint.textContent=guide||t.hint;greet.textContent=guide===guides[lang()].donate?(lang()==="vi"?"Nếu thấy Sổ Tay hữu ích, thuyền trưởng có thể mời Mầm một ly nước hoặc gói bánh nhỏ nhé! 💛 Ủng hộ tự nguyện, không liên quan đến Giftcode.":"If the Handbook helps you, you can treat Mầm to a drink or little snack! 💛 Support is voluntary and unrelated to gift codes."):guide?t.hint+" "+guide:t.hello;
   const support=typeof window.BHHSupportOpen==="function";if(support)name.textContent=t.name+(lang()==="en"?" · Support":" · Hỗ trợ");toggle.setAttribute("aria-label",(support?(lang()==="en"?"Support with Bé Mầm":"Hỗ trợ cùng Bé Mầm"):(speech.hidden?t.open:t.close))+(floating&&fresh.length?" · "+t.newMany(fresh.length):""));
   if(support){toggle.setAttribute("aria-haspopup","dialog");toggle.removeAttribute("aria-controls");toggle.removeAttribute("aria-expanded")}else{toggle.removeAttribute("aria-haspopup");toggle.setAttribute("aria-controls","bhh-mascot-greeting");toggle.setAttribute("aria-expanded",String(!speech.hidden))}
   floatButton.textContent="⚙";
   floatButton.setAttribute("aria-label",lang()==="en"?"Mầm settings":"Cài đặt Mầm");floatButton.title=floatButton.getAttribute("aria-label");floatButton.setAttribute("aria-expanded",String(!speech.hidden));floatButton.setAttribute("aria-controls","bhh-mascot-greeting");dockButton.textContent=floating?t.dock:t.floating;cornerButton.textContent=t.corner;cornerButton.disabled=!floating;roamButton.textContent=roam?t.still:t.roam;roamButton.setAttribute("aria-pressed",String(roam));floatHide.textContent=t.hide;badge.hidden=!floating||!fresh.length;badge.textContent=String(fresh.length);
   hide.setAttribute("aria-label",t.hide);hide.title=t.hide;
   const summary=fresh.length===1?t.newOne(fresh[0].code):fresh.length>1?t.newMany(fresh.length):"";
   const restoreText=t.restore+(summary?" · "+(fresh.length===1?t.newMany(1):summary):"");
   if(restore.textContent!=="↗ "+restoreText)restore.textContent="↗ "+restoreText;
   restore.setAttribute("aria-label",restoreText);
   if(status.textContent!==summary)status.textContent=summary;link.textContent=t.view;notice.hidden=compact||!summary;
   close.setAttribute("aria-label",t.close);close.title=t.close;renderRating();announceLauncher();
  }
  function showGreeting(open,focus=false){speech.hidden=!open;toggle.setAttribute("aria-expanded",String(open));updateLabels();if(focus)toggle.focus()}
  function setCompact(value,save=false){if(save&&value){autoRoam=false;roam=false;saveFloat()}compact=value;root.dataset.compact=String(value);row.hidden=value;restore.hidden=!value;if(value){showGreeting(false);tapMotion?.cancel();blinkMotion?.cancel();stopTravel();try{handMove?.endElement?.()}catch{}}else{updateLabels();if(floating&&root.dataset.floating==="true"&&place(corner,false,false)===false)setFloating(false,true)}scheduleBlink();scheduleRoam();if(save)try{localStorage.setItem(key,value?"1":"0")}catch{}}
  let tapMotion=null,blinkMotion=null,blinkTimer,lastWave=-Infinity,roamTimer,drag=null,suppressClickUntil=0,lastInteraction=Date.now(),placementRAF=0,dockMotion=null,stepMotion=null,roamToward="t",touchActive=false;
  function allowMotion(){return !compact&&!document.hidden&&!drag&&!root.dataset.externalDrag&&!root.dataset.blocked&&!document.querySelector("dialog[open]")&&!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches}
  function blink(){
   if(!allowMotion()||!rigReady||!blinkReady||!blinkLayer?.animate)return;
   blinkMotion?.cancel();blinkMotion=blinkLayer.animate([{opacity:0},{opacity:1,offset:.13},{opacity:1,offset:.84},{opacity:0}],{duration:150,easing:"linear"});
  }
  function scheduleBlink(){
   clearTimeout(blinkTimer);if(!allowMotion()||!rigReady||!blinkReady)return;
   blinkTimer=setTimeout(()=>{blink();scheduleBlink()},5000+Math.random()*4000);
  }
  function wave(){
   if(!allowMotion()||img.hidden||root.dataset.traveling)return;
   const now=Date.now();if(now-lastWave<1500)return;lastWave=now;
   tapMotion?.cancel();if(rigReady&&handMove?.beginElement)try{handMove.beginElement()}catch{}blink();scheduleBlink();scheduleRoam()
   if(visual.animate)tapMotion=visual.animate([{transform:"translateY(0) rotate(0) scale(1)"},{transform:"translateY(-3px) rotate(-1deg) scale(1.018)",offset:.33},{transform:"translateY(-1px) rotate(1deg) scale(1.006)",offset:.7},{transform:"translateY(0) rotate(0) scale(1)"}],{duration:820,easing:"cubic-bezier(.25,.7,.35,1)"});
  }
  toggle.addEventListener("click",()=>{if(Date.now()<suppressClickUntil)return;wave();if(typeof window.BHHSupportOpen==="function"){showGreeting(false);window.BHHSupportOpen("chat")}else showGreeting(speech.hidden)});
  const motion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  motion?.addEventListener?.("change",e=>{if(e.matches){tapMotion?.cancel();blinkMotion?.cancel();stopTravel();try{handMove?.endElement?.()}catch{}}scheduleBlink();scheduleRoam()});
  function saveFloat(){try{localStorage.setItem(floatKey,JSON.stringify({floating,corner,roam,autoRoam}))}catch{}}
  function viewport(){return {w:window.visualViewport?.width||window.innerWidth||0,h:window.visualViewport?.height||window.innerHeight||0}}
  function candidate(c){root.dataset.corner=c;const r=row.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}}
  const protectedSelectors="button,a[href],input,select,textarea,summary,[role=button],.donate-qrbox,dialog[open],#suggest-board,.app-welcome,.bhh-support-dialog[open]";
  function protectedRectClear(a){if(!document.querySelectorAll)return true;for(const el of document.querySelectorAll(protectedSelectors)){if(root.contains(el)||!el.getBoundingClientRect)continue;const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;if(a.x<r.left+r.width&&a.x+a.w>r.left&&a.y<r.top+r.height&&a.y+a.h>r.top)return false}return true}
  function safeCorner(c){const a=candidate(c);if(!a.w||!a.h)return false;if(!protectedRectClear(a))return false;if(!document.elementsFromPoint)return true;for(const [x,y] of [[a.x+a.w/2,a.y+a.h/2],[a.x+5,a.y+5],[a.x+a.w-5,a.y+5],[a.x+5,a.y+a.h-5],[a.x+a.w-5,a.y+a.h-5]]){
   for(const el of document.elementsFromPoint(x,y)){if(root.contains(el))continue;const action=el.closest?.("button,a[href],input,select,textarea,summary,[role=button],.donate-qrbox,dialog[open],#suggest-board");if(action&&!root.contains(action))return false;}
  }return true}
  function pickCorner(preferred){const side=preferred.slice(1),level=preferred[0],vertical=(level==="t"?"b":"t")+side;return [preferred,vertical,"m"+side,...positions.filter(c=>c!==preferred&&c!==vertical&&c!=="m"+side)].find(safeCorner)||null}
  function stopTravel(){const dock=dockMotion,step=stepMotion;dockMotion=null;stepMotion=null;dock?.cancel();step?.cancel();delete root.dataset.traveling;delete root.dataset.arrived}
  function place(preferred,animate=false,save=false,walk=false){
   if(!floating||compact)return;
   const before=animate?root.getBoundingClientRect():null;
   root.style.removeProperty("--mam-x");root.style.removeProperty("--mam-y");delete root.dataset.dragging;
   const chosen=walk?(safeCorner(preferred)?preferred:null):pickCorner(preferred);
   if(walk&&chosen&&before){const end=candidate(chosen),x=Math.min(before.left,end.x),y=Math.min(before.top,end.y);if(!protectedRectClear({x,y,w:Math.max(before.left+before.width,end.x+end.w)-x,h:Math.max(before.top+before.height,end.y+end.h)-y})){root.dataset.corner=corner;return false}}if(!chosen){root.dataset.corner=corner;if(walk)return false;root.dataset.blocked="true";announceLauncher();return false}
   delete root.dataset.blocked;corner=chosen;root.dataset.corner=corner;announceLauncher();if(save)saveFloat();
   if(before&&allowMotion()&&root.animate){const after=root.getBoundingClientRect(),dx=before.left-after.left,dy=before.top-after.top;if(Math.abs(dx)+Math.abs(dy)>2){stopTravel();root.dataset.traveling="true";const distance=Math.abs(dx)+Math.abs(dy),duration=walk?Math.min(2600,Math.max(1000,distance*2.7)):Math.min(650,Math.max(220,distance*.45));
     const anim=root.animate([{transform:"translate("+dx+"px,"+dy+"px)"},{transform:"none"}],{duration,easing:walk?"cubic-bezier(.35,.05,.3,1)":"cubic-bezier(.2,.7,.35,1)"});dockMotion=anim;
     if(walk&&visual.animate){const steps=Math.max(4,Math.round(duration/190)),frames=[];for(let i=0;i<=steps;i++){const end=i===0||i===steps;frames.push({offset:i/steps,transform:end?"translateY(0) rotate(0)":i%2?"translateX(-1px) rotate(-1.5deg)":"translateX(1px) rotate(1.5deg)"})}stepMotion=visual.animate(frames,{duration,easing:"ease-in-out"})}
     const done=arrived=>{if(dockMotion!==anim)return;dockMotion=null;stepMotion=null;delete root.dataset.traveling;if(arrived&&allowMotion()){root.dataset.arrived="true";if(walk&&rigReady&&handMove?.beginElement)try{handMove.beginElement()}catch{}if(walk)blink()}};
     if(anim.finished)anim.finished.then(()=>done(true),()=>done(false));else done(true)}}return true;
  }
  function setFloating(value,save=false){
   floating=value;if(!value)stopTravel();root.dataset.floating=String(value);root.dataset.corner=corner;modePanel.hidden=false;showGreeting(false);
   if(value)speech.append(notice);else{root.insertBefore(notice,restore);delete root.dataset.blocked}
   if(value&&place(corner,false,false)===false){floating=false;root.dataset.floating="false";root.insertBefore(notice,restore);delete root.dataset.blocked;updateLabels()}if(save)saveFloat();scheduleRoam();return floating;
  }
  function roamingEnabled(){return roam&&(floating||autoRoam)&&!compact&&!document.hidden&&!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches&&!window.navigator?.connection?.saveData}
  function idleSafe(){return roamingEnabled()&&allowMotion()&&document.hasFocus?.()!==false&&!touchActive&&speech.hidden&&(!document.activeElement||!root.contains(document.activeElement))&&!document.activeElement?.closest?.("input,textarea,[contenteditable=true]")&&!document.querySelector(".app-welcome,dialog[open],[role=dialog][aria-modal=true]:not([hidden])")&&Date.now()-lastInteraction>=5000}
  function stroll(){const side=corner.slice(1),level=corner[0],toward=level==="b"?"t":level==="t"?"b":roamToward;
   if(place(toward+side,true,false,true)){roamToward=toward==="t"?"b":"t";return true}
   if(level!=="m"&&place("m"+side,true,false,true)){roamToward=toward;return true}
   if(level==="m"&&place((toward==="t"?"b":"t")+side,true,false,true)){roamToward=toward;return true}
   return false
  }
  function scheduleRoam(){
   clearTimeout(roamTimer);if(!roamingEnabled())return;
   roamTimer=setTimeout(()=>{if(idleSafe()){const starting=!floating;if(starting&&autoRoam)setFloating(true,false);if(floating&&!stroll()&&starting&&autoRoam)setFloating(false,false);if(!floating&&autoRoam&&allowMotion()&&visual.animate){tapMotion?.cancel();tapMotion=visual.animate([{transform:"translateX(0) rotate(0)"},{transform:"translateX(-4px) rotate(-1deg)",offset:.22},{transform:"translateX(3px) rotate(1deg)",offset:.5},{transform:"translateX(-2px) rotate(-.5deg)",offset:.75},{transform:"translateX(0) rotate(0)"}],{duration:1200,easing:"ease-in-out"})}}scheduleRoam()},20000+Math.random()*40000);
  }
  function checkPlacement(){if(placementRAF||!floating||compact||drag||!speech.hidden)return;placementRAF=requestAnimationFrame(()=>{placementRAF=0;if(autoRoam&&!safeCorner(corner)){setFloating(false,false);return}place(corner,false,false);scheduleRoam()})}
  visual.addEventListener("animationend",e=>{if(e.animationName==="bhh-mam-arrive")delete root.dataset.arrived});
  floatButton.addEventListener("click",()=>showGreeting(speech.hidden));
  dockButton.addEventListener("click",()=>{if(floating){autoRoam=false;roam=false;setFloating(false,true);floatButton.focus()}else{autoRoam=false;setFloating(true,true);(floating?toggle:floatButton).focus()}});
  cornerButton.addEventListener("click",()=>{autoRoam=false;lastInteraction=Date.now();showGreeting(false);place(corners[(corners.indexOf(corner)+1)%corners.length],true,true);toggle.focus()});
  roamButton.addEventListener("click",()=>{roam=!roam;autoRoam=roam&&!floating;saveFloat();updateLabels();if(!roam)stopTravel();scheduleRoam()});
  floatHide.addEventListener("click",()=>{setCompact(true,true);restore.focus()});
  toggle.addEventListener("pointerdown",e=>{if(!floating||compact||e.isPrimary===false||e.button!==0)return;const rect=root.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:rect.left,top:rect.top,moved:false};lastInteraction=Date.now();stopTravel();try{toggle.setPointerCapture(e.pointerId)}catch{}});
  toggle.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<8)return;drag.moved=true;showGreeting(false);root.dataset.dragging="true";const v=viewport(),r=row.getBoundingClientRect();root.style.setProperty("--mam-x",Math.max(10,Math.min(v.w-r.width-10,drag.left+dx))+"px");root.style.setProperty("--mam-y",Math.max(10,Math.min(v.h-r.height-10,drag.top+dy))+"px")});
  function endDrag(e){if(!drag||drag.id!==e.pointerId)return;const moved=drag.moved;drag=null;if(moved){autoRoam=false;suppressClickUntil=Date.now()+450;const r=root.getBoundingClientRect(),v=viewport(),chosen=(r.top+r.height/2<v.h/2?"t":"b")+(r.left+r.width/2<v.w/2?"l":"r");place(chosen,true,true)}try{toggle.releasePointerCapture(e.pointerId)}catch{}scheduleRoam()}
  toggle.addEventListener("pointerup",endDrag);toggle.addEventListener("pointercancel",endDrag);toggle.addEventListener("lostpointercapture",endDrag);
  window.addEventListener("resize",checkPlacement,{passive:true});window.visualViewport?.addEventListener("resize",checkPlacement,{passive:true});
  document.addEventListener("scroll",()=>{lastInteraction=Date.now();stopTravel();checkPlacement()},{passive:true,capture:true});
  document.addEventListener("dragstart",e=>{if(!root.contains(e.target)){lastInteraction=Date.now();root.dataset.externalDrag="true";stopTravel();announceLauncher()}},{passive:true});
  for(const type of ["dragend","drop"])document.addEventListener(type,()=>{delete root.dataset.externalDrag;announceLauncher();lastInteraction=Date.now();checkPlacement()},{passive:true});
  // React only to meaningful click controls; do not consume any gameplay/library events.
  let pointer=null,dragged=false;
  document.addEventListener("pointerdown",e=>{touchActive=true;lastInteraction=Date.now();stopTravel();if(e.isPrimary===false||e.button!==0)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY};dragged=false},{passive:true});
  document.addEventListener("pointermove",e=>{if(pointer&&pointer.id===e.pointerId&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>12)dragged=true},{passive:true});
  for(const type of ["pointerup","pointercancel"])document.addEventListener(type,()=>{touchActive=false;lastInteraction=Date.now();scheduleRoam()},{passive:true});
  document.addEventListener("pointercancel",()=>{pointer=null;dragged=true},{passive:true});
  document.addEventListener("keydown",()=>{lastInteraction=Date.now();stopTravel();scheduleRoam()},{passive:true});
  window.navigator?.connection?.addEventListener?.("change",()=>{if(window.navigator?.connection?.saveData)stopTravel();scheduleRoam()});
  document.addEventListener("dragstart",()=>{dragged=true},{passive:true});
  document.addEventListener("click",e=>{const skip=dragged&&e.detail!==0;pointer=null;dragged=false;if(skip||root.contains(e.target))return;
   const control=e.target.closest?.("button,a[href],summary,[role=button],input[type=checkbox],input[type=radio],select");
   if(!control||control.disabled||control.getAttribute("aria-disabled")==="true")return;wave();
  },{passive:true});
  close.addEventListener("click",()=>showGreeting(false,true));
  hide.addEventListener("click",()=>{setCompact(true,true);restore.focus()});
  restore.addEventListener("click",()=>{setCompact(false,true);toggle.focus()});
  root.addEventListener("keydown",e=>{if(e.key==="Escape"&&!speech.hidden){e.preventDefault();showGreeting(false,true)}});
  img.addEventListener("error",()=>{if(!rigReady){img.hidden=true;root.classList.add("bhh-mascot-noimage")}});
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
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){refreshFresh();checkPlacement();refreshWardrobe()}else{touchActive=false;tapMotion?.cancel();blinkMotion?.cancel();stopTravel();try{handMove?.endElement?.()}catch{}}scheduleBlink();scheduleRoam()});
  window.addEventListener("bhh:language",updateLabels);
  window.addEventListener("bhh:route-leave",()=>{showGreeting(false);stopTravel();drag=null;touchActive=false;delete root.dataset.dragging;delete root.dataset.externalDrag;lastInteraction=Date.now();root.style.removeProperty("--mam-x");root.style.removeProperty("--mam-y")});
  window.addEventListener("bhh:route",()=>{updateLabels();checkPlacement();refreshWardrobe();scheduleRoam()});
  window.addEventListener("bhh:support-ready",()=>{lastLauncher=null;updateLabels()});
  window.addEventListener("bhh:welcome-config",e=>{if(e.detail&&typeof e.detail==="object")wardrobeConfig=e.detail.wardrobe||null;refreshWardrobe()});
  window.addEventListener("bhh:rating-saved",e=>{const stars=Number(e.detail?.stars);if(!Number.isInteger(stars)||stars<1||stars>5)return;ratingStars=stars;renderRating();if(stars>=4)wave()});
  window.addEventListener("storage",e=>{if(e.key===key)setCompact(e.newValue==="1");if(e.key===floatKey)try{const f=JSON.parse(e.newValue||"null");if(f){corner=positions.includes(f.corner)?f.corner:"br";roam=f.roam===true;autoRoam=f.autoRoam===true&&roam;setFloating(f.floating===true)}}catch{}});
  setCompact(compact);setFloating(floating);updateLabels();publishAppearance();refreshWardrobe();window.BHHGiftRefresh?.();
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();


