(function(){
  "use strict";
  function fold(s){return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/đ/g,"d");}
  function init(){
    const form=document.querySelector("#team-filters"), grid=document.querySelector("#team-grid");
    if(!form||!grid||form.dataset.ready)return;
    form.dataset.ready="1";
    const cards=[...grid.querySelectorAll("[data-team-focus]")];
    const search=form.querySelector("#team-search"), mode=form.querySelector("#team-mode"), tier=form.querySelector("#team-tier"), focus=form.querySelector("#team-focus");
    const playstyle=form.querySelector("#team-playstyle");
    const count=document.querySelector("#team-count"), empty=document.querySelector("#team-empty");
    function update(){
      let n=0, q=fold(search.value.trim()), key=mode.value==="pve"?"teamPve":"teamPvp";
      cards.slice().sort((a,b)=>a.dataset[key].localeCompare(b.dataset[key])).forEach(card=>{
        const show=(!q||fold(card.textContent+" "+[...card.querySelectorAll("[data-core-name]")].map(e=>e.dataset.coreName).join(" ")).includes(q))&&(!tier.value||card.dataset[key]===tier.value)&&(!focus.value||card.dataset.teamFocus===focus.value)&&(!playstyle?.value||(card.dataset.teamTags||"").split(" ").includes(playstyle.value));
        card.hidden=!show;if(show)n++;grid.append(card);
      });
      count.textContent=n+" / "+cards.length+" đội hình";empty.hidden=n!==0;
    }
    form.addEventListener("input",update);form.addEventListener("change",update);
    form.addEventListener("submit",e=>e.preventDefault());form.addEventListener("reset",()=>setTimeout(update,0));update();
  }
  window.BHHTeams={init};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();

