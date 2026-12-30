"use strict";
(() => {
 const grid=document.getElementById("meta-grid"),search=document.getElementById("meta-search"),role=document.getElementById("meta-role"),priority=document.getElementById("meta-priority"),count=document.getElementById("meta-count");
 const dialog=document.getElementById("hero-detail"),detail=document.getElementById("hero-detail-content"),close=document.getElementById("hero-close"),controls=[...document.querySelectorAll("[data-mode]")];
 let rows=[],mode="pvp",lastFocus;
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
  intro.append(stats,tag(group(r[mode])));header.append(portrait(r),intro);detail.append(header);
  const review=el("div","hero-assessment");review.append(el("h3","","Có nên đầu tư?"),el("p","",r.note),el("p","hero-subtle","Theo "+mode.toUpperCase()+": "+advice[group(r[mode])]+". Tùy số mảnh, đội hình và tài nguyên thực tế."));
  if(r.name==="Ace")review.append(el("p","hero-subtle","* PvE: bảng tổng T1, hồ sơ chi tiết T2; chưa thống nhất."));
  detail.append(review,el("h3","hero-skills-title","4 kỹ năng · 10★ / cấp 250"),el("p","hero-subtle","Tóm tắt tiếng Việt; tên tiếng Anh giữ theo nguồn. Kỹ năng sẽ khác theo sao và cấp."));
  const skills=el("div","hero-skills");for(const [i,skill] of r.skills.entries()){const entry=el("article","hero-skill"),icon=el("span","hero-skill-icon",String(i+1));if(iconOK(skill.icon))icon.append(image(skill.icon,"skill-image",64,64));const desc=el("div","");desc.append(el("h4","",skill.name),el("p","",skill.description));entry.append(icon,desc);skills.append(entry)}
  detail.append(skills);if(sourceOK(r.source)){const src=el("a","hero-source","Xem thông số & kỹ năng gốc ↗");src.href=r.source;src.target="_blank";src.rel="noopener noreferrer";detail.append(src)}
  dialog.showModal();close.focus();
 }
 function render(){
  const q=normalize(search.value.trim()),other=mode==="pvp"?"pve":"pvp",filtered=rows.filter(r=>normalize(r.name).includes(q)&&(!role.value||role.value===r.role)&&(!priority.value||priority.value===group(r[mode]))).sort((a,b)=>a[mode]-b[mode]||a.name.localeCompare(b.name));
  grid.replaceChildren();count.textContent=filtered.length+" / "+rows.length+" tướng chọn lọc";
  if(!filtered.length){grid.append(el("p","empty","Không tìm thấy tướng phù hợp."));return}
  for(const tier of [...new Set(filtered.map(r=>r[mode]))]){
   const section=el("section","tier-group tier-row t"+tier),heading=el("div","tier-heading");heading.append(el("span","tier-badge t"+tier,"T"+tier),el("h3","",levels[tier]),el("small","tier-size",filtered.filter(x=>x[mode]===tier).length+" tướng"));section.append(heading);
   const list=el("div","tier-grid");for(const r of filtered.filter(x=>x[mode]===tier)){
    const card=el("article","meta-character"),button=el("button","hero-card-button");button.type="button";button.setAttribute("aria-label","Xem kỹ năng và thông tin "+r.name);button.append(portrait(r));
    const name=el("div","meta-character-info");name.append(el("h4","",r.name),el("span","meta-role",r.rarity+" · "+r.role),tag(group(tier)),el("span","meta-other",other.toUpperCase()+" · "+tierText(r,other)),el("span","hero-card-action","Xem kỹ năng ↗"));button.append(name);button.addEventListener("click",()=>showHero(r,button));card.append(button);list.append(card);
   }section.append(list);grid.append(section);
  }
 }
 close.addEventListener("click",()=>dialog.close());dialog.addEventListener("click",e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});dialog.addEventListener("close",()=>{if(lastFocus?.isConnected)lastFocus.focus()});
 controls.forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.mode;controls.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));render()}));search.addEventListener("input",render);role.addEventListener("change",render);priority.addEventListener("change",render);
 async function load(){try{const res=await fetch("../meta.json",{cache:"no-cache"});if(!res.ok)throw Error("HTTP");const data=await res.json();if(!Array.isArray(data.entries)||data.entries.some(r=>!r.name||!r.role||!r.note||!r.rarity||!r.element||![r.pvp,r.pve].every(n=>Number.isInteger(n)&&n>=0&&n<=5)||!Array.isArray(r.skills)||r.skills.length!==4||r.skills.some(s=>!s.name||!s.description)))throw Error("data");rows=data.entries;render()}catch{grid.replaceChildren(el("p","empty","Chưa tải được bảng meta. Hãy tải lại trang."));}}load();
})();