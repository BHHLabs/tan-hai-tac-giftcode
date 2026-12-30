"use strict";
(() => {
 const grid=document.getElementById("meta-grid"),search=document.getElementById("meta-search"),role=document.getElementById("meta-role"),priority=document.getElementById("meta-priority"),rarity=document.getElementById("meta-rarity"),count=document.getElementById("meta-count");
 const dialog=document.getElementById("hero-detail"),detail=document.getElementById("hero-detail-content"),close=document.getElementById("hero-close"),controls=[...document.querySelectorAll("[data-mode]")];
 if(!grid||!search||!dialog)return;const controller=new AbortController(),signal=controller.signal;window.addEventListener("bhh:route-leave",()=>{controller.abort();if(dialog.open)dialog.close()},{once:true});
 const params=new URLSearchParams(location.search),roster=params.get("view")==="roster";if(roster&&params.get("hero"))search.value=params.get("hero").slice(0,80);
 let rows=[],builds={},mode=params.get("mode")==="pve"?"pve":"pvp",lastFocus;controls.forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.mode===mode)));
 const levels=["Ưu tiên hàng đầu","Rất mạnh","Dùng tốt khi hợp đội","Theo tình huống","Hạn chế","Ưu tiên thấp"];
 const advice={high:"Nên ưu tiên",situational:"Cân nhắc theo đội",low:"Chưa nên ưu tiên"};
 const group=t=>t<=1?"high":t<=3?"situational":"low";
 function el(tag,cls,content){const e=document.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;return e}
 function normalize(s){return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/đ/g,"d")}
 const avatarOK=u=>typeof u==="string"&&/^https:\/\/guragon\.com\/assets\/tan-hai-tac-dai-chien\/herothumb\/\d+\.png$/.test(u);
 const iconOK=u=>typeof u==="string"&&/^https:\/\/guragon\.com\/assets\/tan-hai-tac-dai-chien\/skillicon\/[\w.-]+\.png$/.test(u);
 const sourceOK=u=>typeof u==="string"&&/^https:\/\/guragon\.com\/tan-hai-tac-dai-chien\/characters\/[a-z0-9-]+$/.test(u);
 function image(url,cls,w,h){const img=el("img",cls);img.alt="";img.width=w;img.height=h;img.loading="lazy";img.referrerPolicy="no-referrer";img.addEventListener("error",()=>img.remove());img.src=url;return img}
 function portrait(r){const box=el("div","portrait"),fallback=el("span","portrait-fallback",r.name.split(" ").map(w=>w[0]).join("").slice(0,2));fallback.setAttribute("aria-hidden","true");box.append(fallback);if(avatarOK(r.avatar))box.append(image(r.avatar,"portrait-image",180,248));return box}
 function tag(key){return el("span","investment "+key,advice[key])}
 function tierText(r,m){return "T"+r[m]+(r.name==="Ace"&&m==="pve"?"*":"")}
 function showHero(r,button){
  lastFocus=button;detail.replaceChildren();
  const header=el("div","hero-detail-head"),intro=el("div","hero-detail-intro"),title=el("h2","",r.name);title.id="hero-detail-title";
  intro.append(title,el("p","hero-profile",r.rarity+" · "+r.element+" · "+r.role));
  const stats=el("div","hero-mode-badges");stats.append(el("span","meta-other","PvP · "+tierText(r,"pvp")),el("span","meta-other","PvE · "+tierText(r,"pve")));
  intro.append(stats);if(!roster)intro.append(tag(group(r[mode])));header.append(portrait(r),intro);detail.append(header);
  const review=el("div","hero-assessment");review.append(el("h3","","Có nên đầu tư?"),el("p","",r.note),el("p","hero-subtle",(roster?"PvP: "+advice[group(r.pvp)]+". PvE: "+advice[group(r.pve)]+".":"Theo "+mode.toUpperCase()+": "+advice[group(r[mode])]+".")+" Tùy số mảnh, đội hình và tài nguyên thực tế."));
  if(r.name==="Ace")review.append(el("p","hero-subtle","* PvE: bảng tổng T1, hồ sơ chi tiết T2; chưa thống nhất."));
  detail.append(review);appendBuild(r);detail.append(el("h3","hero-skills-title","4 kỹ năng · 10★ / cấp 250"),el("p","hero-subtle","Tóm tắt tiếng Việt; tên tiếng Anh giữ theo nguồn. Kỹ năng sẽ khác theo sao và cấp."));
  const skills=el("div","hero-skills");for(const [i,skill] of r.skills.entries()){const entry=el("article","hero-skill"),icon=el("span","hero-skill-icon",String(i+1));if(iconOK(skill.icon))icon.append(image(skill.icon,"skill-image",64,64));const desc=el("div","");desc.append(el("h4","",skill.name),el("p","",skill.description));entry.append(icon,desc);skills.append(entry)}
  detail.append(skills);if(sourceOK(r.source)){const src=el("a","hero-source","Xem thông số & kỹ năng gốc ↗");src.href=r.source;src.target="_blank";src.rel="noopener noreferrer";detail.append(src)}
  dialog.showModal();close.focus();
 }


 function appendBuild(r){
  const box=el("section","hero-build"),title=el("h3","","Build tướng · đá, đồ, bảo vật");box.append(title);
  const slug=sourceOK(r.source)?r.source.split("/").pop():"",opts=builds[slug];
  if(!Array.isArray(opts)||!opts.length){box.append(el("p","hero-subtle","Chưa có build đã đối chiếu cho tướng này. Xem hồ sơ nguồn phía dưới; không nên chọn đồ chỉ theo phẩm."));detail.append(box);return}
  const intro=el("p","hero-subtle","Gợi ý từ Guragon ở các mốc phát triển cao. Tên vật phẩm giữ nguyên tiếng Anh để tra cứu; số liệu không phải chỉ số của đồ cấp thấp.");
  const select=el("select","hero-build-picker");select.setAttribute("aria-label","Chọn phương án build");opts.forEach((o,i)=>{const option=el("option","",i===0?"Ưu tiên chính":"Phương án "+i);option.value=String(i);select.append(option)});
  const content=el("div","hero-build-content");
  const labels={stone:"Đá",artifact:"Bảo vật",equipment:"Trang bị",pet:"Thú cưng"};
  function viStat(s){return s.replace(/Possible roll/g,"Dòng chỉ số").replace(/Stage/g,"Bậc").replace(/Healing received/g,"Hồi máu nhận").replace(/Control resistance/g,"Kháng khống chế").replace(/DMG reduction/g,"Giảm sát thương").replace(/Crit rate/g,"Tỷ lệ chí mạng").replace(/Crit DMG/g,"Sát thương chí mạng").replace(/DEF penetration/g,"Xuyên thủ").replace(/True DMG/g,"Sát thương chuẩn").replace(/Skill DMG/g,"Sát thương kỹ năng").replace(/Accuracy/g,"Chính xác").replace(/Block/g,"Đỡ đòn").replace(/Rage/g,"Nộ").replace(/SPD/g,"Tốc").replace(/ATK/g,"Công").replace(/DEF/g,"Thủ")}
  function renderBuild(){const o=opts[Number(select.value)]||opts[0];content.replaceChildren();
   for(const k of Object.keys(labels)){const group=el("div","hero-build-group");group.append(el("h4","",labels[k]));const list=el("div","hero-build-items");for(const item of o[k]||[]){const a=el("a","hero-build-item");if(typeof item.url==="string"&&/^https:\/\/guragon\.com\/tan-hai-tac-dai-chien\/[a-z-]+\/[a-z0-9-]+$/.test(item.url)){a.href=item.url;a.target="_blank";a.rel="noopener noreferrer"}if(typeof item.img==="string"&&/^https:\/\/guragon\.com\/assets\/tan-hai-tac-dai-chien\/[\w-]+\/[\w.-]+\.png$/.test(item.img))a.append(image(item.img,"hero-build-icon",40,40));const txt=el("div","");txt.append(el("strong","",item.name));if(item.stat)txt.append(el("small","",viStat(item.stat)));a.append(txt);list.append(a)}group.append(list);content.append(group)}
   if(o.core||o.talent){const g=el("div","hero-build-group");g.append(el("h4","","Thiên phú & lõi đề xuất"));if(o.talent)g.append(el("p","", "Nhánh thiên phú: "+(o.talent==="Attack"?"Tấn công":o.talent==="Defense"?"Phòng thủ":o.talent==="Support"?"Hỗ trợ":o.talent)));if(o.core)g.append(el("p","","Lõi cho cả đội: "+o.core));const link=el("a","text-link","Xem cách chọn tàu và lõi ↗");link.href="../chien-ham/";link.addEventListener("click",()=>{lastFocus=null;dialog.close()});g.append(link);content.append(g)}
  } select.addEventListener("change",renderBuild);box.append(intro,select,content);detail.append(box);renderBuild()
 }
 const motifs=[
 '<path d="M26 49l-6-24 17 12 13-23 13 23 17-12-6 24z" fill="var(--emblem-bright)" stroke="var(--emblem-edge)" stroke-width="2"/><path d="M27 54h46l-3 9H30z" fill="var(--emblem-bright)"/><circle cx="50" cy="39" r="4" fill="#fff8d7"/>',
 '<path d="M50 17l8 17 19 3-14 13 3 19-16-9-16 9 3-19-14-13 19-3z" fill="var(--emblem-bright)" stroke="var(--emblem-edge)" stroke-width="2"/><path d="M50 22v35M27 39l23 18 23-18" fill="none" stroke="var(--emblem-edge)" stroke-width="2" opacity=".55"/>',
 '<circle cx="50" cy="43" r="24" fill="none" stroke="var(--emblem-bright)" stroke-width="3"/><path d="M50 20l7 17 17 6-17 7-7 17-7-17-17-7 17-6z" fill="var(--emblem-bright)" stroke="var(--emblem-edge)" stroke-width="2"/><circle cx="50" cy="43" r="4" fill="var(--emblem-dark)"/>',
 '<path d="M24 20l37 34 7-7-35-37-9 1zM76 20L39 54l-7-7 35-37 9 1z" fill="var(--emblem-bright)" stroke="var(--emblem-edge)" stroke-width="2"/><path d="M54 61l15-15M31 46l15 15M64 56l9 9M36 56l-9 9" fill="none" stroke="var(--emblem-bright)" stroke-width="5" stroke-linecap="round"/>',
 '<circle cx="50" cy="20" r="7" fill="none" stroke="var(--emblem-bright)" stroke-width="5"/><path d="M50 27v38M35 38h30M23 51q2 17 27 17t27-17M23 51l-6 8m6-8 8 6m46-6 6 8m-6-8-8 6" stroke="var(--emblem-bright)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
 '<path d="M35 19v48" stroke="var(--emblem-bright)" stroke-width="5" stroke-linecap="round"/><path d="M36 20q9-7 19 0t18-2v31q-9 7-18 1t-19 0z" fill="var(--emblem-bright)" stroke="var(--emblem-edge)" stroke-width="2"/><path d="M45 32h19M45 39h13" stroke="var(--emblem-dark)" stroke-width="2.8" stroke-linecap="round"/>'
 ];
 function emblem(tier){
  const wrap=el("div","rank-emblem r"+tier);
  const art=el("span","rank-art");
  art.innerHTML='<svg viewBox="0 0 100 108" aria-hidden="true"><path d="M50 5L91 17 88 65Q83 87 50 103 17 87 12 65L9 17z" fill="var(--emblem-dark)" stroke="var(--emblem-edge)" stroke-width="3"/><path d="M50 11l35 10-3 43Q78 83 50 96 22 83 18 64l-3-43z" fill="var(--emblem-bg)" stroke="var(--emblem-bright)" stroke-width="1.8"/><path d="M20 23l30-9 30 9M22 65q6 15 28 27 22-12 28-27" stroke="var(--emblem-bright)" stroke-width="1.3" fill="none" opacity=".65"/>'+motifs[tier]+'<path d="M26 73h48l-4 15H30z" fill="var(--emblem-dark)" stroke="var(--emblem-edge)" stroke-width="1.5"/></svg>';
  wrap.append(art,el("span","rank-number","T"+tier));return wrap
 }
 function renderFeatured(){
  const container=document.getElementById("meta-highlights");container.replaceChildren();
  const groups=[{names:["Kuma"],title:"Kuma",note:"Ứng viên đa dụng",cls:"all"},{names:["Aokiji","Boa Hancock"],title:"Aokiji · Boa",note:"Ưu tiên PvP",cls:"pvp"},{names:["Akainu","Zoro N.W"],title:"Akainu · Zoro N.W",note:"Ưu tiên PvE",cls:"pve"}];
  for(const g of groups){const card=el("article","summary featured-card "+g.cls),avatars=el("div","featured-avatars");for(const name of g.names){const r=rows.find(x=>x.name===name);if(!r)continue;const button=el("button","featured-avatar");button.type="button";button.setAttribute("aria-label","Xem hồ sơ nổi bật "+name);button.title=name;button.append(portrait(r));button.addEventListener("click",()=>showHero(r,button));avatars.append(button)}const label=el("div","featured-text");label.append(el("strong","small-strong",g.title),el("span","",g.note));card.append(avatars,label);container.append(card)}
 }
 function render(){
  const title=document.getElementById("meta-list-title"); title.textContent=roster?"Danh sách tướng":"Bảng xếp hạng tướng";
  document.getElementById("view-rank").setAttribute("aria-current",roster?"false":"page");document.getElementById("view-roster").setAttribute("aria-current",roster?"page":"false");
  document.getElementById("rank-controls").hidden=roster;document.getElementById("rank-priority").hidden=roster;document.getElementById("rank-legend").hidden=roster;document.getElementById("rank-explanation").textContent=roster?"Danh sách tướng đã xác minh theo phẩm chất; bấm vào từng tướng để xem kỹ năng, vai trò và tier.":"Đây là gợi ý theo chế độ đang chọn, không phải yêu cầu nạp hoặc loại bỏ tướng đang dùng.";
  const q=normalize(search.value.trim()),other=mode==="pvp"?"pve":"pvp",filtered=rows.filter(r=>normalize(r.name).includes(q)&&(!role.value||role.value===r.role)&&(!rarity.value||rarity.value===r.rarity)&&(roster||!priority.value||priority.value===group(r[mode]))).sort((a,b)=>a[mode]-b[mode]||a.name.localeCompare(b.name));
  grid.replaceChildren();const totals=["SSS","SS","S"].map(x=>rows.filter(r=>r.rarity===x).length+" "+x).join(" · ");count.textContent=filtered.length+" / "+rows.length+" tướng · "+totals;
  if(!filtered.length){grid.append(el("p","empty","Không tìm thấy tướng phù hợp."));return}
  if(roster){for(const [i,grade] of ["SSS","SS","S"].entries()){
   const members=filtered.filter(r=>r.rarity===grade).sort((a,b)=>a.name.localeCompare(b.name));if(!members.length)continue;
   const section=el("section","tier-group tier-row t"+i+" roster-group"),heading=el("div","tier-heading");heading.append(el("span","roster-grade",grade),el("h3","","Phẩm "+grade),el("small","tier-size",members.length+" tướng"));section.append(heading);
   const list=el("div","tier-grid");for(const r of members){const card=el("article","meta-character"),button=el("button","hero-card-button");button.type="button";button.setAttribute("aria-label","Xem kỹ năng và thông tin "+r.name);button.append(portrait(r));const name=el("div","meta-character-info");name.append(el("h4","",r.name),el("span","meta-role",r.element+" · "+r.role),el("span","meta-other","PvP · "+tierText(r,"pvp")),el("span","meta-other","PvE · "+tierText(r,"pve")),el("span","hero-card-action","Kỹ năng & build ↗"));button.append(name);button.addEventListener("click",()=>showHero(r,button));card.append(button);list.append(card)}section.append(list);grid.append(section)}return}
  for(const tier of [...new Set(filtered.map(r=>r[mode]))]){
   const section=el("section","tier-group tier-row t"+tier),heading=el("div","tier-heading");heading.append(emblem(tier),el("h3","",levels[tier]),el("small","tier-size",filtered.filter(x=>x[mode]===tier).length+" tướng"));section.append(heading);
   const list=el("div","tier-grid");for(const r of filtered.filter(x=>x[mode]===tier)){
    const card=el("article","meta-character"),button=el("button","hero-card-button");button.type="button";button.setAttribute("aria-label","Xem kỹ năng và thông tin "+r.name);button.append(portrait(r));
    const name=el("div","meta-character-info");name.append(el("h4","",r.name),el("span","meta-role",r.rarity+" · "+r.role),tag(group(tier)),el("span","meta-other",other.toUpperCase()+" · "+tierText(r,other)),el("span","hero-card-action","Kỹ năng & build ↗"));button.append(name);button.addEventListener("click",()=>showHero(r,button));card.append(button);list.append(card);
   }section.append(list);grid.append(section);
  }
 }
 close.addEventListener("click",()=>dialog.close());dialog.addEventListener("click",e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});dialog.addEventListener("close",()=>{if(lastFocus?.isConnected)lastFocus.focus()});
 controls.forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.mode;controls.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));render()}));search.addEventListener("input",render);role.addEventListener("change",render);priority.addEventListener("change",render);rarity.addEventListener("change",render);
 async function load(){try{const res=await fetch("../meta.json",{cache:"no-cache",signal});if(!res.ok)throw Error("HTTP");const data=await res.json();if(!Array.isArray(data.entries)||data.entries.some(r=>!r.name||!r.role||!r.note||!r.rarity||!r.element||![r.pvp,r.pve].every(n=>Number.isInteger(n)&&n>=0&&n<=5)||!Array.isArray(r.skills)||r.skills.length!==4||r.skills.some(s=>!s.name||!s.description)))throw Error("data");rows=data.entries;try{const br=await fetch("../hero-builds.json",{cache:"no-cache",signal});if(br.ok){const b=await br.json();if(b&&typeof b.entries==="object")builds=b.entries}}catch{}if(signal.aborted||!grid.isConnected)return;const d=document.getElementById("meta-review-date");if(d&&/^\d{4}-\d{2}-\d{2}$/.test(data.reviewed||""))d.textContent="Rà soát "+data.reviewed.split("-").reverse().join("/");renderFeatured();render()}catch{if(!signal.aborted&&grid.isConnected)grid.replaceChildren(el("p","empty","Chưa tải được bảng meta. Hãy tải lại trang."));}}load();
})();

(()=>{const select=document.getElementById("ship-strategy"),out=document.getElementById("ship-result");if(!select||!out)return;const choices={rage:["Snapper Head + Stella-06 Network","Hồi nộ để đội tung tuyệt kỹ đều hơn."],control:["Snapper Head hoặc Thousand Sunny + Vegaforce-01 Chamber","Kìm nộ hoặc gây choáng; thay lõi Synthetic Green Blood nếu cần câm lặng."],damage:["Thousand Sunny + Pacifista Mark-III","Ưu tiên sát thương; xem Sunny đã đạt mốc buff sát thương chuẩn chưa và boss có miễn choáng không."],dot:["Red Force + Cloud Brain","Hợp khi đội có nhiều loại DoT. Nếu chưa có đủ hiệu ứng, thử Magnetic Armor."],burn:["Red Force + Thermal Reactor","Tận dụng hiệu ứng đốt thật sự; Flare của Ace không tự được tính là Burn."],survival:["Perfume Yuda + Sea Beast","Hỗ trợ hàng trước nhiều HP. Nếu đối phương nhiều DoT/khống chế, thử Frontier Dome Shield."]};function render(){const [name,reason]=choices[select.value]||choices.rage;out.querySelector("strong").textContent=name;out.querySelector("p").textContent=reason}select.addEventListener("change",render);render()})();
