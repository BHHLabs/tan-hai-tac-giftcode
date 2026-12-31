"use strict";
if(window.BHH_EN_DICTIONARY)Object.assign(window.BHH_EN_DICTIONARY,{"Trang đầu":"First page","Trang trước":"Previous page","Trang sau":"Next page","Trang cuối":"Last page","Chọn trang":"Choose page"});
(()=>{
 const script=document.currentScript,root=new URL(".",script.src),main=document.querySelector("#item-catalogue");
 if(!main)return;
 if(!document.getElementById("catalogue-css")){
  const style=document.createElement("link");style.id="catalogue-css";style.rel="stylesheet";style.href=new URL("vat-pham.css?v=6",root);document.head.append(style);
 }
 const $=s=>main.querySelector(s),query=$("#item-search"),type=$("#item-type"),rarity=$("#item-rarity"),grid=$("#item-grid"),status=$("#item-status"),paging=$("#item-pagination");
 let records=[],page=1,selected="",active=null,loaded=false;const size=12,fmt=new Intl.NumberFormat("vi-VN");
 const categories={equipment:"Trang bị",artifacts:"Bảo vật",stones:"Đá",pets:"Thú cưng"};
 const types={clogs:"Guốc",hat:"Mũ",pants:"Quần",sandals:"Dép",shirt:"Áo",shoes:"Giày",skirt:"Váy",artifacts:"Bảo vật",stones:"Đá",atk:"Tấn công (ATK)",hp:"Sinh lực (HP)",spd:"Tốc độ (SPD)"};
 const gearAlias=n=>({"Overlord Set":"Bộ Hải Âu","Seagull Pants":"Quần Hải Âu","Seagull Shirt":"Áo Hải Âu","Seagull Shoes":"Giày Hải Âu","Seagull Hat":"Mũ Hải Âu"})[n]||n;
 const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").trim();
 const colorNames={blue:"Lam",green:"Lục",yellow:"Vàng",purple:"Tím",orange:"Cam",red:"Đỏ"};
 function rarityName(s){return String(s).replace(/^(Blue|Green|Yellow|Purple|Orange|Red)/i,c=>colorNames[c.toLowerCase()]);}
 const node=(tag,cls,t)=>{let e=document.createElement(tag);if(cls)e.className=cls;if(t!==undefined)e.textContent=t;return e};
 const option=(value,label)=>new Option(label,value);
 const expected=url=>{try {const u=new URL(url);return u.origin==="https://guragon.com"&&/^\/(?:assets\/)?tan-hai-tac-dai-chien\//.test(u.pathname)}catch{return false}};
 function fillOptions(sel,values,label,localize){
  const old=sel.value;sel.replaceChildren(option("",label));
  for(const value of values)sel.add(option(value,localize(value)));
  if(values.includes(old))sel.value=old;
 }
 function setFilters(){
  const available=records.filter(r=>!selected||r.category===selected);
  fillOptions(type,[...new Set(available.map(r=>r.type))].sort(),"Tất cả loại",v=>types[v]||v);
  fillOptions(rarity,[...new Set(available.map(r=>r.rarity))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})),"Tất cả phẩm chất",rarityName);
 }
 let detailPromise=null,modal=null,trigger=null,detailSerial=0;
 const infoLabels={"ATK":"Tấn công (ATK)","HP":"Sinh lực (HP)","DEF":"Phòng thủ (DEF)","SPD":"Tốc độ (SPD)","Intelligence":"Trí lực","Shards":"Mảnh","Sell price":"Giá bán","Forge cost":"Chi phí rèn","Material ID":"Mã nguyên liệu","Upgrade: Gold":"Nâng cấp: vàng","Upgrade: Dust":"Nâng cấp: bụi","Convert: Gold":"Chuyển đổi: vàng","Convert: Dust":"Chuyển đổi: bụi","Keep effect: Gems":"Giữ hiệu ứng: đá quý"};
 function statLabel(label){return infoLabels[label]||label.replace(/^Stats (\d+)$/,"Chỉ số $1").replace(/^Stage (\d+)$/,"Bậc $1").replace(/^Possible roll (\d+)$/,"Thuộc tính có thể nhận $1")}
 function loadDetails(){
  if(!detailPromise)detailPromise=fetch(new URL("item-details.json?v=1",root),{signal:controller.signal,cache:"no-cache"}).then(r=>{if(!r.ok)throw Error("HTTP");return r.json()}).then(d=>d.items||{}).catch(e=>{detailPromise=null;throw e});
  return detailPromise;
 }
 function itemImage(r,cls){
  const pic=node("span",cls||"catalogue-thumb"),img=document.createElement("img");
  img.src=r.icon;img.alt="";img.width=72;img.height=72;img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";
  img.addEventListener("error",()=>{img.remove();pic.textContent="◆";pic.classList.add("catalogue-fallback")},{once:true});pic.append(img);return pic;
 }
 function closeItem(){if(modal?.open)modal.close()}
 function openItem(r,button){
  if(!modal){
   modal=document.createElement("dialog");modal.className="catalogue-dialog";modal.setAttribute("aria-labelledby","item-dialog-title");
   modal.addEventListener("close",()=>{detailSerial++;trigger?.focus();trigger=null});
   modal.addEventListener("click",e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeItem()}});
   main.append(modal);
  }
  trigger=button;const id=++detailSerial;
  const top=node("div","catalogue-dialog-top"),heading=node("h2","",gearAlias(r.name)),close=node("button","catalogue-dialog-close","×");
  if(r.category==="stones"){const name=r.name.match(/^(Blue|Green|Yellow|Purple|Orange|Red|Golden) Stone (\d+)★$/),colors={Blue:"Lam",Green:"Lục",Yellow:"Vàng",Purple:"Tím",Orange:"Cam",Red:"Đỏ",Golden:"Hoàng kim"};if(name){heading.textContent="Đá "+colors[name[1]];heading.title=r.name;const badge=node("span","catalogue-stone-stars",name[2]+"★");badge.setAttribute("aria-label",name[2]+" sao");heading.append(badge)}}
  heading.id="item-dialog-title";close.type="button";close.setAttribute("aria-label","Đóng");close.addEventListener("click",closeItem);
  const profile=node("div","catalogue-dialog-profile"),copy=node("div");copy.append(heading);if(gearAlias(r.name)!==r.name)copy.append(node("p","catalogue-detail-note",r.name));copy.append(node("p","catalogue-dialog-category",categories[r.category]+" · "+(types[r.type]||r.type)+" · "+rarityName(r.rarity)));profile.append(itemImage(r,"catalogue-thumb"),copy);top.append(profile,close);
  const content=node("div","catalogue-dialog-content"),notice=node("p","catalogue-detail-note","Đang tải chi tiết vật phẩm…");notice.setAttribute("role","status");content.append(notice);
  const footer=node("div","catalogue-dialog-footer"),source=node("a","catalogue-source","Xem nguồn tham khảo ↗");
  source.href=r.source;source.target="_blank";source.rel="noopener noreferrer";footer.append(source);
  modal.replaceChildren(top,content,footer);if(!modal.open)modal.showModal();close.focus();
  loadDetails().then(details=>{
   if(!modal.open||id!==detailSerial)return;
   const d=details[r.id];content.replaceChildren();
   if(!d){content.append(node("p","catalogue-detail-note","Chưa có thông tin chi tiết được xác minh."));return}
   if(Array.isArray(d.stats)&&d.stats.length){
    const drawStats=rows=>{const stats=node("dl","catalogue-detail-stats");for(const row of rows){if(!Array.isArray(row)||row.length!==2)continue;const cell=node("div");cell.append(node("dt","",statLabel(String(row[0]))),node("dd","",String(row[1])));stats.append(cell)}return stats};
    if(r.category==="stones"){
     const rolls=d.stats.filter(x=>Array.isArray(x)&&/^Possible roll \d+$/.test(x[0])),costs=d.stats.filter(x=>!Array.isArray(x)||!/^Possible roll \d+$/.test(x[0]));
     const names={ATK:"Tấn công (ATK)",HP:"Sinh lực (HP)",DEF:"Phòng thủ (DEF)",SPD:"Tốc độ (SPD)","Healing received":"Hồi máu nhận","Control resistance":"Kháng khống chế"};
     content.append(node("h3","","Các tổ hợp thuộc tính"),node("p","catalogue-detail-note","Mỗi tổ hợp là một kết quả có thể nhận. Không cộng dồn các tổ hợp bên dưới."));
     const deck=node("div","catalogue-stone-rolls");
     for(const [label,value] of rolls){const card=node("article","catalogue-stone-roll"),num=label.match(/\d+$/)[0];card.append(node("h4","","Tổ hợp #"+num));const list=node("dl","catalogue-stone-stat-list");for(const raw of String(value).split(/,\s+/)){const pair=raw.match(/^(.+?)\s+([+-]\d+(?:\.\d+)?%?)$/),line=node("div","catalogue-stone-stat-row");line.append(node("dt","",pair?(names[pair[1]]||pair[1]):raw),node("dd","",pair?pair[2]:""));list.append(line)}card.append(list);deck.append(card)}
     content.append(deck);if(costs.length)content.append(node("h3","","Chi phí nâng cấp và chuyển đổi"),drawStats(costs));
    }else content.append(node("h3","","Chỉ số & công dụng"),drawStats(d.stats))
   }
   if(Array.isArray(d.skills)&&d.skills.length){const skills=node("div","catalogue-detail-skills");for(const sk of d.skills){const row=node("article","catalogue-detail-skill"),body=node("div");body.append(node("small","",String(sk.type||"").replace(/^Passive (\d+)$/,"Bị động $1")),node("strong","",sk.name||""));if(sk.effectVi)body.append(node("p","",sk.effectVi));if(sk.effect){const detail=node("details"),summary=node("summary","","Mô tả gốc");detail.append(summary,node("p","",sk.effect));if(!sk.effectVi)detail.open=true;body.append(detail)}if(expected(sk.icon))row.append(itemImage({icon:sk.icon},"catalogue-thumb"));row.append(body);skills.append(row)}content.append(node("h3","","Kỹ năng"),skills)}
   if(!content.children.length)content.append(node("p","catalogue-detail-note","Nguồn chưa có chỉ số hoặc kỹ năng cho vật phẩm này."));
   content.append(node("p","catalogue-detail-note","Dữ liệu tham khảo; đối chiếu trong game trước khi sử dụng."));
  }).catch(e=>{if(e.name!=="AbortError"&&modal.open&&id===detailSerial){notice.textContent="Không tải được chi tiết. Hãy mở lại vật phẩm để thử lại."}});
 }
 function card(r){
  const a=node("button","catalogue-card"),pic=itemImage(r);
  a.type="button";a.dataset.itemId=r.id;a.setAttribute("aria-label",gearAlias(r.name));a.setAttribute("aria-haspopup","dialog");a.addEventListener("click",()=>openItem(r,a));
  const content=node("span","catalogue-content"),heading=node("strong","catalogue-item-name",gearAlias(r.name)),meta=node("span","catalogue-tags");
  meta.append(node("span","catalogue-tag",types[r.type]||r.type),node("span","catalogue-tag rarity",rarityName(r.rarity)));
  content.append(heading,meta,node("span","catalogue-source","Xem chi tiết"));a.append(pic,content);return a;
 }
 function render(){
  const q=norm(query.value),matched=records.filter(r=>(!selected||r.category===selected)&&(!type.value||r.type===type.value)&&(!rarity.value||r.rarity===rarity.value)&&(!q||norm([r.name,gearAlias(r.name),categories[r.category],types[r.type],r.type,r.rarity,rarityName(r.rarity)].join(" ")).includes(q)));
  const pages=Math.max(1,Math.ceil(matched.length/size));page=Math.max(1,Math.min(page,pages));
  grid.replaceChildren(...matched.slice((page-1)*size,page*size).map(card));
  status.textContent=matched.length?fmt.format(matched.length)+" kết quả · Trang "+page+"/"+pages:"Không tìm thấy vật phẩm phù hợp.";
  if(!matched.length)grid.append(node("p","catalogue-empty","Thử một từ khóa khác hoặc bỏ bớt bộ lọc."));
  paging.replaceChildren();if(pages<=1)return;
  paging.classList.add("bhh-pager");
  const go=(target,action)=>{page=Math.max(1,Math.min(target,pages));render();status.scrollIntoView({behavior:"instant",block:"nearest"});(paging.querySelector('[data-page-action="'+action+'"]:not(:disabled)')||paging.querySelector("button:not(:disabled)"))?.focus({preventScroll:true})};
  const btn=(text,p,action,description,disabled)=>{const b=node("button","",text);b.type="button";b.disabled=disabled;b.dataset.pageAction=action;b.setAttribute("aria-label",description);b.title=b.getAttribute("aria-label");b.addEventListener("click",()=>go(p,action));return b};
  let marker=node("span","bhh-page-count",page+"/"+pages);
  if(pages>=8){marker=node("select","bhh-page-jump");marker.dataset.pageAction="select";marker.setAttribute("aria-label","Chọn trang");for(let p=1;p<=pages;p++){const option=node("option","",p+"/"+pages);option.value=String(p);marker.append(option)}marker.value=String(page);marker.addEventListener("change",()=>go(Number(marker.value),"select"))}
  paging.append(btn("«",1,"first","Trang đầu",page===1),btn("‹",page-1,"prev","Trang trước",page===1),marker,btn("›",page+1,"next","Trang sau",page===pages),btn("»",pages,"last","Trang cuối",page===pages));
 }
 const controller=new AbortController();
 const map={"tat-ca":"","trang-bi":"equipment","bao-vat":"artifacts","da":"stones","thu-cung":"pets"};
 const extra=["thien-phu","bo-trang-bi","cong-huong","thong-thao"],nav=$("#catalogue-nav"),list=$("#item-list"),title=$("#item-list-title");
 const tabs=[...nav.querySelectorAll("[data-catalogue-tab]")];
 function selectTab(){
  const key=location.hash.slice(1),has=Object.hasOwn(map,key)||extra.includes(key);if(key&&!has&&active!==null)return;const next=has?key:"tat-ca";
  if(next===active)return;closeItem();
  active=next;const isList=Object.hasOwn(map,next);
  for(const a of tabs){if(a.dataset.catalogueTab===next)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")}
  list.hidden=!isList;
  for(const id of extra)$("#"+id).hidden=id!==next;
  if(isList){selected=map[next];title.textContent=selected?categories[selected]:"Tất cả";page=1;query.value="";type.value="";rarity.value="";if(loaded){setFilters();render()}}
 }
 function onHash(){selectTab();const key=location.hash.slice(1);if(key&&!Object.hasOwn(map,key)&&!extra.includes(key))return;requestAnimationFrame(()=>{if(main.isConnected)nav.scrollIntoView({behavior:"instant",block:"start"})})}
 window.addEventListener("hashchange",onHash);
 window.addEventListener("bhh:route-leave",()=>{closeItem();controller.abort();window.removeEventListener("hashchange",onHash)},{once:true});
 selectTab();
 fetch(new URL("items.json?v=2",root),{signal:controller.signal,cache:"no-cache"}).then(r=>{if(!r.ok)throw Error("HTTP");return r.json()}).then(data=>{
  if(!Array.isArray(data.items))throw Error("data");
  records=data.items.filter(r=>r&&typeof r.name==="string"&&categories[r.category]&&typeof r.type==="string"&&typeof r.rarity==="string"&&expected(r.icon)&&expected(r.source));
  $("#item-count").textContent=fmt.format(records.length);
  loaded=true;for(const a of tabs){const k=map[a.dataset.catalogueTab],count=a.querySelector("[data-catalogue-count]");if(k!==undefined&&count)count.textContent=fmt.format(k?records.filter(r=>r.category===k).length:records.length)}
  if(!list.hidden){setFilters();render()}main.querySelector(".catalogue-controls").disabled=false;
  const item=new URLSearchParams(location.search).get("item"),record=item&&records.find(r=>r.id===item);
  if(record&&!list.hidden&&(!selected||record.category===selected)){
   const visible=records.filter(r=>!selected||r.category===selected),index=visible.findIndex(r=>r.id===item);
   if(index>=0){page=Math.floor(index/size)+1;render();const trigger=[...grid.querySelectorAll("[data-item-id]")].find(b=>b.dataset.itemId===record.id);if(trigger)openItem(record,trigger)}
  }
 }).catch(e=>{if(e.name!=="AbortError"){status.textContent="Không tải được danh mục. Vui lòng tải lại trang hoặc xem nguồn bên dưới.";grid.replaceChildren()}});

 for(const el of [query,type,rarity])el.addEventListener(el===query?"input":"change",()=>{page=1;render()});
 $("#item-reset").addEventListener("click",()=>{query.value="";type.value="";rarity.value="";page=1;setFilters();render();query.focus()});
})();

/* Mastery uses the verified, cumulative point thresholds rendered in the table. */
;(()=>{
 const main=document.querySelector("#item-catalogue"),input=main?.querySelector("#mastery-points"),output=main?.querySelector("#mastery-result");if(!input||!output)return;
 const rows=[...main.querySelectorAll("[data-master-points]")].map(el=>({rank:Number(el.dataset.masterRank),step:Number(el.dataset.masterStep),points:Number(el.dataset.masterPoints)}));
 const fmt=new Intl.NumberFormat("vi-VN");
 function update(){const raw=input.value.trim(),p=Number(raw);
  if(!raw){output.textContent="Nhập điểm để đối chiếu hạng, bậc và số điểm còn thiếu.";return;}
  if(!Number.isSafeInteger(p)||p<0){output.textContent="Điểm phải là số nguyên không âm.";return;}
  let at={rank:1,step:0},next=null;
  for(const row of rows){if(p>=row.points)at=row;else{next=row;break;}}
  output.textContent="Hạng "+at.rank+" · Bậc "+at.step+(next?" · Còn "+fmt.format(next.points-p)+" điểm tới hạng "+next.rank+", bậc "+next.step+".":" · Đã đạt mốc cao nhất trong bảng.");
 }
 input.addEventListener("input",update);
})();

