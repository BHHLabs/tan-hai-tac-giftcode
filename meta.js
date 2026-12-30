"use strict";
(() => {
 const grid=document.getElementById("meta-grid"), search=document.getElementById("meta-search"), role=document.getElementById("meta-role"), count=document.getElementById("meta-count"), controls=[...document.querySelectorAll("[data-mode]")];
 let rows=[], mode="pvp";
 function el(tag,cls,content){const e=document.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;return e}
 function normalize(s){return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/đ/g,"d")}
 function render(){
  const q=normalize(search.value.trim()), other=mode==="pvp"?"pve":"pvp", filtered=rows.filter(r=>normalize(r.name).includes(q)&&(!role.value||role.value===r.role)).sort((a,b)=>a[mode]-b[mode]||a.name.localeCompare(b.name));
  grid.replaceChildren();count.textContent=filtered.length+" / "+rows.length+" tướng chọn lọc";
  if(!filtered.length){grid.append(el("p","empty","Không tìm thấy tướng phù hợp."));return}
  for(const tier of [...new Set(filtered.map(r=>r[mode]))]){
   const section=el("section","tier-group tier-row t"+tier),heading=el("div","tier-heading");heading.append(el("span","tier-badge t"+tier,"T"+tier),el("h3","",(["Ưu tiên hàng đầu","Rất mạnh","Dùng tốt khi hợp đội","Theo tình huống","Hạn chế","Ưu tiên thấp"][tier])),el("small","tier-size",filtered.filter(x=>x[mode]===tier).length+" tướng"));section.append(heading);
   const list=el("div","tier-grid");
   for(const r of filtered.filter(x=>x[mode]===tier)){
    const card=el("article","meta-character"),portrait=el("div","portrait"),initial=el("span","portrait-fallback",r.name.split(" ").map(w=>w[0]).join("").slice(0,2));portrait.append(initial);
    if(typeof r.avatar==="string"&&/^https:\/\/guragon\.com\/assets\/tan-hai-tac-dai-chien\/herothumb\/\d+\.png$/.test(r.avatar)){const img=el("img","portrait-image");img.alt="";img.loading="lazy";img.width=180;img.height=248;img.referrerPolicy="no-referrer";img.addEventListener("error",()=>img.remove());img.src=r.avatar;portrait.append(img);}
    const name=el("div","meta-character-info");name.append(el("h4","",r.name),el("span","meta-role",r.role),el("span","meta-other",other.toUpperCase()+" · T"+r[other]+(r.name==="Ace"&&other==="pve"?"*":"")));const details=el("details","meta-details");details.append(el("summary","","Nhận xét"),el("p","",r.note));card.append(portrait,name,details);list.append(card);
   }section.append(list);grid.append(section);
  }
 }
 controls.forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.mode;controls.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));render()}));search.addEventListener("input",render);role.addEventListener("change",render);
 async function load(){try{const res=await fetch("../meta.json",{cache:"no-cache"});if(!res.ok)throw Error("HTTP");const data=await res.json();if(!Array.isArray(data.entries)||data.entries.some(r=>!r.name||!r.role||!r.note||![r.pvp,r.pve].every(n=>Number.isInteger(n)&&n>=0&&n<=5)))throw Error("data");rows=data.entries;render()}catch{grid.replaceChildren(el("p","empty","Chưa tải được bảng meta. Hãy tải lại trang."));}}load();
})();