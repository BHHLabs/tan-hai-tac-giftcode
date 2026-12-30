"use strict";
(()=>{
 const script=document.currentScript,root=new URL(".",script.src),main=document.querySelector("#item-catalogue");
 if(!main)return;
 if(!document.getElementById("catalogue-css")){
  const style=document.createElement("link");style.id="catalogue-css";style.rel="stylesheet";style.href=new URL("vat-pham.css?v=3",root);document.head.append(style);
 }
 const $=s=>main.querySelector(s),query=$("#item-search"),type=$("#item-type"),rarity=$("#item-rarity"),grid=$("#item-grid"),status=$("#item-status"),paging=$("#item-pagination");
 let records=[],page=1,selected="",active=null,loaded=false;const size=12,fmt=new Intl.NumberFormat("vi-VN");
 const categories={equipment:"Trang bị",artifacts:"Bảo vật",stones:"Đá",pets:"Thú cưng"};
 const types={clogs:"Guốc",hat:"Mũ",pants:"Quần",sandals:"Dép",shirt:"Áo",shoes:"Giày",skirt:"Váy",artifacts:"Bảo vật",stones:"Đá",atk:"Tấn công (ATK)",hp:"Sinh lực (HP)",spd:"Tốc độ (SPD)"};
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
 function card(r){
  const a=node("a","catalogue-card"),pic=node("div","catalogue-thumb"),img=document.createElement("img");
  a.href=r.source;a.target="_blank";a.rel="noopener noreferrer";a.setAttribute("aria-label",r.name+" — mở thông tin nguồn Guragon");
  img.src=r.icon;img.alt="";img.width=72;img.height=72;img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";
  img.addEventListener("error",()=>{img.remove();pic.textContent="◆";pic.classList.add("catalogue-fallback")},{once:true});pic.append(img);
  const content=node("div","catalogue-content"),heading=node("h2","",r.name),meta=node("div","catalogue-tags");
  meta.append(node("span","catalogue-tag",types[r.type]||r.type),node("span","catalogue-tag rarity",rarityName(r.rarity)));
  content.append(heading,meta,node("span","catalogue-source","Xem nguồn ↗"));a.append(pic,content);return a;
 }
 function render(){
  const q=norm(query.value),matched=records.filter(r=>(!selected||r.category===selected)&&(!type.value||r.type===type.value)&&(!rarity.value||r.rarity===rarity.value)&&(!q||norm([r.name,categories[r.category],types[r.type],r.type,r.rarity,rarityName(r.rarity)].join(" ")).includes(q)));
  const pages=Math.max(1,Math.ceil(matched.length/size));page=Math.min(page,pages);
  grid.replaceChildren(...matched.slice((page-1)*size,page*size).map(card));
  status.textContent=matched.length?fmt.format(matched.length)+" kết quả · Trang "+page+"/"+pages:"Không tìm thấy vật phẩm phù hợp.";
  if(!matched.length)grid.append(node("p","catalogue-empty","Thử một từ khóa khác hoặc bỏ bớt bộ lọc."));
  paging.replaceChildren();if(pages<=1)return;
  const btn=(text,p,disabled=false)=>{let b=node("button","",text);b.type="button";b.disabled=disabled;b.addEventListener("click",()=>{page=p;render();status.scrollIntoView({behavior:"instant",block:"nearest"})});return b;};
  paging.append(btn("‹ Trước",page-1,page===1),node("span","",page+"/"+pages),btn("Sau ›",page+1,page===pages));
 }
 const controller=new AbortController();
 const map={"tat-ca":"","trang-bi":"equipment","bao-vat":"artifacts","da":"stones","thu-cung":"pets"};
 const extra=["thien-phu","bo-trang-bi","cong-huong","thong-thao"],nav=$("#catalogue-nav"),list=$("#item-list"),title=$("#item-list-title");
 const tabs=[...nav.querySelectorAll("[data-catalogue-tab]")];
 function selectTab(){
  const key=location.hash.slice(1),next=Object.hasOwn(map,key)||extra.includes(key)?key:"tat-ca";
  if(next===active)return;
  active=next;const isList=Object.hasOwn(map,next);
  for(const a of tabs){if(a.dataset.catalogueTab===next)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")}
  list.hidden=!isList;
  for(const id of extra)$("#"+id).hidden=id!==next;
  if(isList){selected=map[next];title.textContent=selected?categories[selected]:"Tất cả";page=1;query.value="";type.value="";rarity.value="";if(loaded){setFilters();render()}}
 }
 function onHash(){selectTab();requestAnimationFrame(()=>{if(main.isConnected)nav.scrollIntoView({behavior:"instant",block:"start"})})}
 window.addEventListener("hashchange",onHash);
 window.addEventListener("bhh:route-leave",()=>{controller.abort();window.removeEventListener("hashchange",onHash)},{once:true});
 selectTab();
 fetch(new URL("items.json?v=2",root),{signal:controller.signal,cache:"no-cache"}).then(r=>{if(!r.ok)throw Error("HTTP");return r.json()}).then(data=>{
  if(!Array.isArray(data.items))throw Error("data");
  records=data.items.filter(r=>r&&typeof r.name==="string"&&categories[r.category]&&typeof r.type==="string"&&typeof r.rarity==="string"&&expected(r.icon)&&expected(r.source));
  $("#item-count").textContent=fmt.format(records.length);
  loaded=true;for(const a of tabs){const k=map[a.dataset.catalogueTab],count=a.querySelector("[data-catalogue-count]");if(k!==undefined&&count)count.textContent=fmt.format(k?records.filter(r=>r.category===k).length:records.length)}
  if(!list.hidden){setFilters();render()}main.querySelector(".catalogue-controls").disabled=false;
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
