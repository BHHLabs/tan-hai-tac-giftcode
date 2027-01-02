"use strict";
(() => {
 const src=document.currentScript?.src;
 if(!src||document.getElementById("bhh-mascot"))return;
 const costumes={"pirate":"assets/mam-hai-tac.webp?v=3","skin-giang-sinh":"assets/mam-wardrobe/skin-giang-sinh.webp","skin-halloween":"assets/mam-wardrobe/skin-halloween.webp","skin-hoa-sen":"assets/mam-wardrobe/skin-hoa-sen.webp","skin-mua-dong":"assets/mam-wardrobe/skin-mua-dong.webp","skin-mua-he":"assets/mam-wardrobe/skin-mua-he.webp","skin-nam-moi":"assets/mam-wardrobe/skin-nam-moi.webp","skin-phuc-sinh":"assets/mam-wardrobe/skin-phuc-sinh.webp","skin-quoc-khanh":"assets/mam-wardrobe/skin-quoc-khanh.webp","skin-sinh-nhat":"assets/mam-wardrobe/skin-sinh-nhat.webp","skin-tet-nguyen-dan":"assets/mam-wardrobe/skin-tet-nguyen-dan.webp","skin-trung-thu":"assets/mam-wardrobe/skin-trung-thu.webp","skin-valentine":"assets/mam-wardrobe/skin-valentine.webp","skin-ngoc-trai":"assets/mam-wardrobe/skin-ngoc-trai.webp","skin-rong-lua":"assets/mam-wardrobe/skin-rong-lua.webp","skin-san-ho":"assets/mam-wardrobe/skin-san-ho.webp","skin-thuyen-truong-bong-dem":"assets/mam-wardrobe/skin-thuyen-truong-bong-dem.webp","skin-hoa-anh-dao":"assets/mam-wardrobe/skin-hoa-anh-dao.webp","skin-nha-phat-minh":"assets/mam-wardrobe/skin-nha-phat-minh.webp","skin-phi-hanh-gia":"assets/mam-wardrobe/skin-phi-hanh-gia.webp","skin-rung-xanh":"assets/mam-wardrobe/skin-rung-xanh.webp","skin-hung-vuong":"assets/mam-wardrobe/skin-hung-vuong.webp","skin-nha-giao":"assets/mam-wardrobe/skin-nha-giao.webp","skin-phu-nu-viet-nam":"assets/mam-wardrobe/skin-phu-nu-viet-nam.webp","skin-thieu-nhi":"assets/mam-wardrobe/skin-thieu-nhi.webp"};
 const legacySkin={"casual":"pirate","tet":"skin-tet-nguyen-dan","summer":"skin-mua-he","festival":"skin-sinh-nhat","night":"skin-thuyen-truong-bong-dem","autumn":"pirate","winter":"skin-mua-dong","christmas":"skin-giang-sinh","halloween":"skin-halloween","mid-autumn":"skin-trung-thu","rain":"pirate","spring":"skin-hoa-anh-dao","school":"skin-nha-giao","gala":"skin-sinh-nhat"};
 const assetFor=id=>new URL(costumes[id]||costumes.pirate,src).href;
 const happyPirate=new URL("assets/mam-hai-tac-blink.webp?v=3",src).href;
 const validId=id=>typeof id==="string"?(Object.hasOwn(costumes,id)?id:Object.hasOwn(legacySkin,id)?legacySkin[id]:"pirate"):"pirate";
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
  // Actual independently painted sprites and exact exported timeline. Other wardrobe options keep their existing art.
  let handMove=null,rigReady=false,rigCanvas=null,rigController=null,rigSerial=0;
  let catalog={skins:[],props:[]},selectedSkin="",selectedProps={},propSerial=0;
  try{const pref=JSON.parse(localStorage.getItem("bhh-mam-outfit-v1")||"{}");selectedSkin=typeof pref.skin==="string"?pref.skin:"";selectedProps=pref.props&&typeof pref.props==="object"?pref.props:{}}catch{}
  let activeCostume="pirate",pendingCostume=null,costumeSerial=0,wardrobeConfig=window.BHHWelcomeConfig?.wardrobe||null;const failedUntil=new Map();
  async function mountRig(id){
   const serial=++rigSerial;rigController?.destroy();rigController=null;rigCanvas?.remove();rigCanvas=null;handMove=null;rigReady=false;visual.classList.remove("is-rigged");
   const skin=catalog.skins.find(x=>x.id===id);
   if(id!=="pirate"&&!skin){updateLabels();return;} // Wait for the new source catalog.
   const canvas=node("canvas","bhh-mascot-rig");canvas.setAttribute("aria-hidden","true");
   try{const {createRig}=await import(new URL("mam-rig.mjs?v=3",src).href);
    if(serial!==rigSerial)return;
    const opts={base:src,shouldAnimate:()=>allowMotion()};
    const controller=skin?await (await import(new URL("mam-skin.mjs?v=1",src).href)).createSkinRig(canvas,{...opts,skin}):await createRig(canvas,opts);
    if(serial!==rigSerial){controller.destroy();return}
    rigController=controller;rigCanvas=canvas;handMove={beginElement:()=>controller.play("wave"),endElement:()=>controller.play("idle")};
    visual.append(canvas);rigReady=true;visual.classList.add("is-rigged");updateLabels();applyProps();wave();scheduleBlink();
   }catch{/* Static supplied character stays visible if animation assets fail. */}
  }
  mountRig("pirate");
  const copy=node("span","bhh-mascot-copy"),name=node("strong"),hint=node("small");copy.append(name,hint);
  toggle.append(visual,copy);toggle.setAttribute("aria-controls","bhh-mascot-greeting");toggle.setAttribute("aria-expanded","false");
  const hide=button("bhh-mascot-hide");hide.textContent="−";
  const floatButton=button("bhh-mascot-float");floatButton.textContent="↗";
  const restore=button("bhh-mascot-restore");
  const speech=node("div","bhh-mascot-greeting");speech.id="bhh-mascot-greeting";speech.hidden=true;
  const greet=node("p"),close=button("bhh-mascot-close");close.textContent="×";
  const modePanel=node("div","bhh-mascot-mode"),dockButton=button("bhh-mascot-mode-button"),cornerButton=button("bhh-mascot-mode-button"),roamButton=button("bhh-mascot-mode-button"),walkButton=button("bhh-mascot-mode-button"),runButton=button("bhh-mascot-mode-button"),floatHide=button("bhh-mascot-mode-button");modePanel.append(dockButton,cornerButton,roamButton,floatHide,walkButton,runButton);modePanel.hidden=true;
  speech.append(greet,close,modePanel);
  const notice=node("div","bhh-mascot-notice"),status=node("span"),link=node("a");
  notice.hidden=true;status.setAttribute("role","status");status.setAttribute("aria-live","polite");link.href=new URL("./#grid",src).href;notice.append(status,link);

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
   probe.addEventListener("load",()=>{if(serial!==costumeSerial)return;pendingCostume=null;stopTravel();activeCostume=id;tapMotion?.cancel();blinkMotion?.cancel();try{handMove?.endElement?.()}catch{}img.hidden=false;img.src=assetFor(id);mountRig(id);publishAppearance();scheduleBlink();if(id!=="pirate"&&!catalog.skins.some(x=>x.id===id))wave()},{once:true});
   probe.addEventListener("error",()=>{if(serial!==costumeSerial)return;pendingCostume=null;failedUntil.set(id,Date.now()+300000);if(id!=="pirate")switchCostume("pirate")},{once:true});
   probe.src=assetFor(id);
  }
  function automaticSkin(){return effectiveCostume(wardrobeConfig)}
  function refreshWardrobe(){const id=selectedSkin?validId(selectedSkin):automaticSkin();if(id!=="pirate"&&!catalog.skins.length)return;switchCostume(id)}
  const wardrobeButton=button("bhh-mascot-mode-button");wardrobeButton.textContent="Tủ trang phục";wardrobeButton.setAttribute("aria-expanded","false");modePanel.append(wardrobeButton);
  const wardrobePanel=node("section","bhh-mam-wardrobe");wardrobePanel.hidden=true;
  const title=node("strong");title.textContent="Tủ đồ Bé Mầm";const skinSelect=node("select"),preview=node("img","bhh-mam-outfit-preview"),wardrobeStatus=node("p");preview.alt="";preview.width=100;preview.height=128;wardrobeStatus.setAttribute("role","status");
  function field(label,control){const el=node("label");el.append(document.createTextNode(label),control);return el}
  function option(value,label){const el=node("option");el.value=value;el.textContent=label;return el}
  const propSelects={};wardrobePanel.append(title,field("Trang phục",skinSelect),preview);
  for(const [slot,label] of [["L","Cầm tay"],["hat","Cài mũ"],["back","Đeo lưng"]]){const control=node("select");propSelects[slot]=control;wardrobePanel.append(field(label,control));control.addEventListener("change",()=>{selectedProps[slot]=control.value;saveOutfit();applyProps()})}
  const reset=button("bhh-mascot-mode-button");reset.textContent="Bỏ toàn bộ phụ kiện";reset.addEventListener("click",()=>{selectedProps={};for(const s of Object.values(propSelects))s.value="";saveOutfit();applyProps()});wardrobePanel.append(reset,wardrobeStatus);speech.append(wardrobePanel);
  wardrobeButton.addEventListener("click",()=>{wardrobePanel.hidden=!wardrobePanel.hidden;wardrobeButton.setAttribute("aria-expanded",String(!wardrobePanel.hidden));if(!wardrobePanel.hidden)syncOutfit()});
  function saveOutfit(){try{localStorage.setItem("bhh-mam-outfit-v1",JSON.stringify({skin:selectedSkin,props:selectedProps}))}catch{}}
  function syncOutfit(){skinSelect.value=selectedSkin;preview.src=assetFor(selectedSkin||automaticSkin());for(const [slot,control] of Object.entries(propSelects))control.value=selectedProps[slot]||""}
  skinSelect.addEventListener("change",()=>{selectedSkin=skinSelect.value;saveOutfit();syncOutfit();stopTravel();refreshWardrobe()});
  async function initWardrobe(){
   try{const res=await fetch(new URL("assets/mam-wardrobe/catalog.json?v=1",src));if(!res.ok)throw Error("Catalog");const data=await res.json();if(!Array.isArray(data.skins)||!Array.isArray(data.props))throw Error("Catalog");
    catalog=data;for(const item of catalog.skins)if(/^skin-[a-z-]+$/.test(item.id)&&/^assets\/mam-wardrobe\/skin-[a-z-]+\.webp$/.test(item.file))costumes[item.id]=item.file;
    skinSelect.replaceChildren(option("","Tự động theo sự kiện"),option("pirate","Hải tặc"));
    for(const group of [...new Set(catalog.skins.map(x=>x.group))]){const optgroup=node("optgroup");optgroup.label=group;for(const item of catalog.skins.filter(x=>x.group===group))optgroup.append(option(item.id,item.name));skinSelect.append(optgroup)}
    for(const [slot,control] of Object.entries(propSelects)){control.replaceChildren(option("","Không đeo / Không cầm"));for(const item of catalog.props.filter(x=>x.slot===slot))control.append(option(item.id,item.name))}
    if(selectedSkin)selectedSkin=validId(selectedSkin);for(const slot of Object.keys(propSelects))if(!catalog.props.some(x=>x.slot===slot&&x.id===selectedProps[slot]))delete selectedProps[slot];syncOutfit();refreshWardrobe();applyProps();
   }catch{wardrobeStatus.textContent="Tủ đồ chưa tải được, anh mở lại trang nhé."}
  }
  async function applyProps(){
   const serial=++propSerial,controller=rigController;if(!controller){wardrobeStatus.textContent="Trang phục này chưa có bộ chuyển động.";return}
   const items=await Promise.all(["L","hat","back"].map(async slot=>{const item=catalog.props.find(x=>x.slot===slot&&x.id===selectedProps[slot]);if(!item)return [slot,null];try{const image=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=new URL(item.file,src).href});const size=controller.size||800,ratio=slot==="hat"?.19:slot==="back"?(item.id.startsWith("canh")?.86:.60):.24,width=size*ratio;return [slot,{image,anchor:item.anchor.map(x=>x*width),width,height:width}]}catch{return [slot,null]}}));
   if(serial!==propSerial||controller!==rigController)return;for(const [slot,prop] of items)controller.setProp(slot,prop);wardrobeStatus.textContent="";
  }
  initWardrobe();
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
   const support=typeof window.BHHSupportOpen==="function";if(support)name.textContent=t.name+(lang()==="en"?" · Support":" · Hỗ trợ");toggle.setAttribute("aria-label",(support?(lang()==="en"?"Support with Bé Mầm":"Hỗ trợ cùng Bé Mầm"):(speech.hidden?t.open:t.close))+(floating&&fresh.length?(lang()==="vi"?" · Có Giftcode mới":" · New gift code"):""));
   if(support){toggle.setAttribute("aria-haspopup","dialog");toggle.removeAttribute("aria-controls");toggle.removeAttribute("aria-expanded")}else{toggle.removeAttribute("aria-haspopup");toggle.setAttribute("aria-controls","bhh-mascot-greeting");toggle.setAttribute("aria-expanded",String(!speech.hidden))}
   floatButton.textContent="⚙";
   floatButton.setAttribute("aria-label",lang()==="en"?"Mầm settings":"Cài đặt Mầm");floatButton.title=floatButton.getAttribute("aria-label");floatButton.setAttribute("aria-expanded",String(!speech.hidden));floatButton.setAttribute("aria-controls","bhh-mascot-greeting");dockButton.textContent=floating?t.dock:t.floating;cornerButton.textContent=t.corner;cornerButton.disabled=!floating;roamButton.textContent=roam?t.still:t.roam;roamButton.setAttribute("aria-pressed",String(roam));floatHide.textContent=t.hide;walkButton.textContent=lang()==="vi"?"Đi bộ ngay":"Walk now";runButton.textContent=lang()==="vi"?"Chạy ngay":"Run now";walkButton.disabled=runButton.disabled=!rigReady||motion?.matches===true;
   hide.setAttribute("aria-label",t.hide);hide.title=t.hide;
   const summary=fresh.length===1?t.newOne(fresh[0].code):fresh.length>1?(lang()==="vi"?"Có Giftcode mới!":"New gift codes!"):"";
   const restoreText=t.restore+(summary?(lang()==="vi"?" · Có Giftcode mới":" · New gift code"):"");
   if(restore.textContent!=="↗ "+restoreText)restore.textContent="↗ "+restoreText;
   restore.setAttribute("aria-label",restoreText);
   if(status.textContent!==summary)status.textContent=summary;link.textContent=t.view;notice.hidden=compact||!summary;
   close.setAttribute("aria-label",t.close);close.title=t.close;renderRating();announceLauncher();
  }
  function showGreeting(open,focus=false){speech.hidden=!open;toggle.setAttribute("aria-expanded",String(open));updateLabels();if(focus)toggle.focus()}
  function setCompact(value,save=false){if(save&&value){autoRoam=false;roam=false;saveFloat()}compact=value;root.dataset.compact=String(value);row.hidden=value;restore.hidden=!value;if(value){showGreeting(false);tapMotion?.cancel();blinkMotion?.cancel();stopTravel();try{handMove?.endElement?.()}catch{}}else{updateLabels();if(floating&&root.dataset.floating==="true"&&place(corner,false,false)===false)setFloating(false,true)}scheduleBlink();scheduleRoam();if(save)try{localStorage.setItem(key,value?"1":"0")}catch{}}
  let tapMotion=null,blinkMotion=null,blinkTimer,lastWave=-Infinity,roamTimer,drag=null,suppressClickUntil=0,lastInteraction=Date.now(),placementRAF=0,dockMotion=null,stepMotion=null,roamToward="t",touchActive=false;
  function allowMotion(){return !compact&&!document.hidden&&!drag&&!root.dataset.externalDrag&&!root.dataset.blocked&&!document.querySelector("dialog[open]")&&!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches}
  function blink(){/* Eye frames are authored in the idle and wave clips. */}
  function scheduleBlink(){clearTimeout(blinkTimer);rigController?.wake()}
  function wave(){
   if(!allowMotion()||img.hidden||root.dataset.traveling)return;
   const now=Date.now();if(now-lastWave<1500)return;lastWave=now;
   tapMotion?.cancel();if(rigReady&&handMove?.beginElement)try{handMove.beginElement()}catch{}blink();scheduleBlink();scheduleRoam()
  }
  toggle.addEventListener("click",()=>{if(Date.now()<suppressClickUntil)return;wave();if(typeof window.BHHSupportOpen==="function"){showGreeting(false);window.BHHSupportOpen("chat")}else showGreeting(speech.hidden)});
  const motion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  motion?.addEventListener?.("change",e=>{if(e.matches){tapMotion?.cancel();blinkMotion?.cancel();stopTravel();try{handMove?.endElement?.()}catch{}}updateLabels();scheduleBlink();scheduleRoam()});
  function saveFloat(){try{localStorage.setItem(floatKey,JSON.stringify({floating,corner,roam,autoRoam}))}catch{}}
  function viewport(){return {w:window.visualViewport?.width||window.innerWidth||0,h:window.visualViewport?.height||window.innerHeight||0}}
  function candidate(c){root.dataset.corner=c;const r=row.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}}
  const protectedSelectors="button,a[href],input,select,textarea,summary,[role=button],.donate-qrbox,dialog[open],#suggest-board,.app-welcome,.bhh-support-dialog[open]";
  function protectedRectClear(a){if(!document.querySelectorAll)return true;for(const el of document.querySelectorAll(protectedSelectors)){if(root.contains(el)||!el.getBoundingClientRect)continue;const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;if(a.x<r.left+r.width&&a.x+a.w>r.left&&a.y<r.top+r.height&&a.y+a.h>r.top)return false}return true}
  function safeCorner(c){const a=candidate(c);if(!a.w||!a.h)return false;if(!protectedRectClear(a))return false;if(!document.elementsFromPoint)return true;for(const [x,y] of [[a.x+a.w/2,a.y+a.h/2],[a.x+5,a.y+5],[a.x+a.w-5,a.y+5],[a.x+5,a.y+a.h-5],[a.x+a.w-5,a.y+a.h-5]]){
   for(const el of document.elementsFromPoint(x,y)){if(root.contains(el))continue;const action=el.closest?.("button,a[href],input,select,textarea,summary,[role=button],.donate-qrbox,dialog[open],#suggest-board");if(action&&!root.contains(action))return false;}
  }return true}
  function pickCorner(preferred){const side=preferred.slice(1),level=preferred[0],vertical=(level==="t"?"b":"t")+side;return [preferred,vertical,"m"+side,...positions.filter(c=>c!==preferred&&c!==vertical&&c!=="m"+side)].find(safeCorner)||null}
  function stopTravel(){if(root.dataset.traveling)rigController?.play("idle");delete root.dataset.facing;delete root.dataset.gait;const dock=dockMotion,step=stepMotion;dockMotion=null;stepMotion=null;dock?.cancel();step?.cancel();delete root.dataset.traveling;delete root.dataset.arrived}
  function place(preferred,animate=false,save=false,walk=false,run=false){
   if(!floating||compact)return;
   const before=animate?root.getBoundingClientRect():null;
   root.style.removeProperty("--mam-x");root.style.removeProperty("--mam-y");delete root.dataset.dragging;
   const chosen=walk?(safeCorner(preferred)?preferred:null):pickCorner(preferred);
   if(walk&&chosen===corner)return false;
   if(walk&&chosen&&before){const end=candidate(chosen),x=Math.min(before.left,end.x),y=Math.min(before.top,end.y);if(!protectedRectClear({x,y,w:Math.max(before.left+before.width,end.x+end.w)-x,h:Math.max(before.top+before.height,end.y+end.h)-y})){root.dataset.corner=corner;return false}}if(!chosen){root.dataset.corner=corner;if(walk)return false;root.dataset.blocked="true";announceLauncher();return false}
   delete root.dataset.blocked;corner=chosen;root.dataset.corner=corner;announceLauncher();if(save)saveFloat();
   if(before&&allowMotion()&&root.animate){const after=root.getBoundingClientRect(),dx=before.left-after.left,dy=before.top-after.top;if(Math.abs(dx)+Math.abs(dy)>2){stopTravel();root.dataset.traveling="true";const distance=Math.abs(dx)+Math.abs(dy),duration=walk?Math.min(18000,Math.max(1000,Math.hypot(dx,dy)/(run ? .085 : .044))):Math.min(650,Math.max(220,distance*.45));
     const anim=root.animate([{transform:"translate("+dx+"px,"+dy+"px)"},{transform:"none"}],{duration,easing:walk?"cubic-bezier(.25,.1,.75,.9)":"cubic-bezier(.2,.7,.35,1)"});dockMotion=anim;
     if(walk&&rigController){root.dataset.gait=run?"run":"walk";root.dataset.facing=dx>1?"left":dx< -1?"right":(corner.endsWith("l")?"right":"left");if(run)rigController.play("run");else rigController.play("walk");}
     const done=arrived=>{if(dockMotion!==anim)return;dockMotion=null;stepMotion=null;delete root.dataset.traveling;delete root.dataset.facing;delete root.dataset.gait;rigController?.play("idle");if(arrived&&allowMotion()){root.dataset.arrived="true";if(walk&&rigReady&&handMove?.beginElement)try{handMove.beginElement()}catch{}if(walk)blink()}};
     if(anim.finished)anim.finished.then(()=>done(true),()=>done(false));else done(true)}}return true;
  }
  function setFloating(value,save=false){
   floating=value;if(!value)stopTravel();root.dataset.floating=String(value);root.dataset.corner=corner;modePanel.hidden=false;showGreeting(false);
   if(value)speech.append(notice);else{root.insertBefore(notice,restore);delete root.dataset.blocked}
   if(value&&place(corner,false,false)===false){floating=false;root.dataset.floating="false";root.insertBefore(notice,restore);delete root.dataset.blocked;updateLabels()}if(save)saveFloat();scheduleRoam();return floating;
  }
  function roamingEnabled(){return roam&&(floating||autoRoam)&&!compact&&!document.hidden&&!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches&&!window.navigator?.connection?.saveData}
  function idleSafe(){return roamingEnabled()&&allowMotion()&&!root.dataset.traveling&&document.hasFocus?.()!==false&&!touchActive&&speech.hidden&&(!document.activeElement||!root.contains(document.activeElement))&&!document.activeElement?.closest?.("input,textarea,[contenteditable=true]")&&!document.querySelector(".app-welcome,dialog[open],[role=dialog][aria-modal=true]:not([hidden])")&&Date.now()-lastInteraction>=5000}
  function stroll(run=false){
   if(!floating||!rigReady||!allowMotion())return false;
   const side=corner.slice(1),level=corner[0],other=side==="l"?"r":"l",toward=level==="b"?"t":level==="t"?"b":roamToward;
   // Prefer nearby clear paths. The entire swept rect must avoid interactive controls.
   const choices=[level+other,"m"+side,toward+side,toward+other,...positions].filter((c,i,a)=>c!==corner&&a.indexOf(c)===i);
   for(const c of choices){if(place(c,true,false,true,run)){roamToward=toward==="t"?"b":"t";return true}}
   return false
  }
  function manualTravel(run){
   showGreeting(false);lastInteraction=Date.now();
   if(!rigReady||!allowMotion())return;
   if(!floating&&!setFloating(true,true))return;
   stopTravel();
   if(!stroll(run)){showGreeting(true);greet.textContent=lang()==="vi"?"Chỗ này hơi chật, anh cuộn tới khoảng trống để Mầm đi nhé!":"Not enough room here. Scroll to a clear area for Mầm."}
   scheduleRoam()
  }
  walkButton.addEventListener("click",()=>manualTravel(false));
  runButton.addEventListener("click",()=>manualTravel(true));
  function scheduleRoam(){
   clearTimeout(roamTimer);if(!roamingEnabled())return;
   roamTimer=setTimeout(()=>{if(idleSafe()){const starting=!floating;if(!rigReady){scheduleRoam();return}if(starting&&autoRoam)setFloating(true,false);if(floating&&!stroll(Math.random()<.35)&&starting&&autoRoam)setFloating(false,false);}scheduleRoam()},7000+Math.random()*11000);
  }
  function checkPlacement(){if(placementRAF||!floating||compact||drag||root.dataset.traveling||!speech.hidden)return;placementRAF=requestAnimationFrame(()=>{placementRAF=0;if(autoRoam&&!safeCorner(corner)){setFloating(false,false);return}place(corner,false,false);scheduleRoam()})}
  visual.addEventListener("animationend",e=>{if(e.animationName==="bhh-mam-arrive")delete root.dataset.arrived});
  floatButton.addEventListener("click",()=>showGreeting(speech.hidden));
  dockButton.addEventListener("click",()=>{if(floating){autoRoam=false;roam=false;setFloating(false,true);floatButton.focus()}else{autoRoam=false;setFloating(true,true);(floating?toggle:floatButton).focus()}});
  cornerButton.addEventListener("click",()=>{autoRoam=false;lastInteraction=Date.now();showGreeting(false);if(rigReady&&allowMotion()){stopTravel();stroll(false);saveFloat()}else place(corners[(corners.indexOf(corner)+1)%corners.length],true,true);toggle.focus()});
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


