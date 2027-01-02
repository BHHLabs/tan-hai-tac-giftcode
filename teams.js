(function(){
  "use strict";
if(window.BHH_EN_DICTIONARY)Object.assign(window.BHH_EN_DICTIONARY,{"Trang đầu":"First page","Trang trước":"Previous page","Trang sau":"Next page","Trang cuối":"Last page","Chọn trang":"Choose page"});
  function fold(s){return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/đ/g,"d");}

  // Ship choice is a role-based heuristic, never a source-provided team ranking.
  const shipChoices={
    4:{name:"Perfume Yuda",why:"Hồi HP ở cấp đầu; các mốc sau hỗ trợ HP, thủ và công."},
    5:{name:"Snapper Head",why:"Hồi nộ cho đồng minh; có câm lặng ở mốc cấp tương ứng."},
    6:{name:"Thousand Sunny",why:"Có xác suất gây choáng; hỗ trợ sát thương chuẩn ở mốc cấp tương ứng."},
    7:{name:"Red Force",why:"Gây độc và tăng sát thương duy trì ở mốc cấp tương ứng."}
  };
  const coreReasons={
    1:"Hỗ trợ đội dùng hiệu ứng đốt.",
    2:"Tận dụng các loại đốt, độc và chảy máu.",
    3:"Hồi nộ và tăng công, sát thương gây ra cho đồng đội.",
    4:"Rút nộ địch và chuyển cho đồng minh công cao nhất.",
    5:"Hỗ trợ chủ lực và sát thương theo số địch còn lại.",
    6:"Dựa vào HP tối đa của đồng minh hàng trước.",
    7:"Giảm công và có xác suất câm lặng địch.",
    8:"Giảm nộ và hiệu quả hồi nộ của địch.",
    9:"Có xác suất gây sát thương chuẩn khi kích bẫy photon.",
    10:"Đánh địch ít HP nhất và tận dụng HP đã mất.",
    11:"Hỗ trợ gắn hiệu ứng đốt, độc hoặc chảy máu.",
    12:"Gây sát thương lên hàng trước.",
    13:"Gây sát thương lên hàng sau.",
    14:"Hỗ trợ hồi HP cho đồng minh ít HP nhất.",
    15:"Có xác suất làm thất bại đòn đánh của địch bị phong ấn.",
    16:"Hỗ trợ xóa sát thương duy trì và chống khống chế.",
    17:"Giảm tốc, hiệu quả hồi máu và công của địch."
  };
  function recommendShip(tags,coreId){
    const set=new Set(String(tags||"").split(/\s+/));
    if(set.has("dot")||set.has("poison")||set.has("bleed")||coreId===1||coreId===2||coreId===11)return 7;
    if(set.has("survival")||coreId===6||coreId===14||coreId===16)return 4;
    if(set.has("rage")||coreId===4||coreId===7||coreId===8)return 5;
    if(set.has("control")||set.has("area")||set.has("finish"))return 6;
    return coreId===3?5:null;
  }
  function readFleet(card){
    if(!card)return null;const anchor=card.querySelector(".team-core a"),label=anchor?.querySelector("[data-core-name]");let coreId=0;
    try{coreId=Number(new URL(anchor.href,location.href).searchParams.get("core"))}catch{}
    const core=coreReasons[coreId]&&label?.dataset.coreName?{id:coreId,name:label.dataset.coreName,why:coreReasons[coreId]}:null;
    const shipId=recommendShip(card.dataset.teamTags,coreId),ship=shipChoices[shipId]?{id:shipId,...shipChoices[shipId]}:null;
    return {ship,core};
  }
  function ratingControls(){
    const endpoint="https://bhh-giftcode-admin.buihuuhung.workers.dev/api/team-ratings",key="bhh-team-rating-browser-v1";
    const idRE=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    let id;for(const scope of ["localStorage","sessionStorage"]){try{const storage=window[scope];id=storage.getItem(key);if(!idRE.test(id||"")){id=crypto.randomUUID();storage.setItem(key,id)}break}catch{id=null}}
    if(!id)id=crypto.randomUUID();
    let results={},ready=false,error=false;const busy=new Set();
    const subscribers=new WeakMap();
    const en=()=>document.documentElement.lang==="en";
    const tx=(vi,eng)=>en()?eng:vi;
    const make=(tag,cls,t)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(t!==undefined)el.textContent=t;return el};
    const updateAll=team=>document.querySelectorAll(".team-community-rating").forEach(el=>{if(!team||el.dataset.ratingTeam===team)subscribers.get(el)?.()});
    async function request(body){const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,...body}),cache:"no-store"}),d=await r.json();if(!r.ok)throw Error(d.error||"HTTP");return d.ratings||{}}
    request({action:"list"}).then(d=>{results=d;ready=true;updateAll()}).catch(()=>{error=true;updateAll()});
    return function attach(card,team,name){
      if(!/^(source|bhh):[a-z0-9-]{1,80}$/.test(team)||card.querySelector(".team-community-rating"))return;
      const panel=make("div","team-community-rating");panel.dataset.ratingTeam=team;panel.dataset.noI18n="";
      const summary=make("div","team-rating-summary"),row=make("div","team-rating-row"),stars=make("div","team-rating-stars");stars.setAttribute("role","group");stars.setAttribute("aria-label",tx("Đánh giá đội "+name,"Rate "+name));
      const submit=make("button","team-rating-submit",tx("Gửi","Submit"));submit.type="button";
      const note=make("small","team-rating-note");note.setAttribute("role","status");
      const buttons=[];let choice=null;
      function paint(){
        const d=results[team]||{count:0,average:null,mine:null},value=choice??d.mine??0;
        summary.textContent=tx("Đánh giá cộng đồng: ","Community rating: ")+(error?tx("Chưa tải được","Unavailable"):!ready?tx("Đang tải…","Loading…"):d.count?("★ "+Number(d.average).toFixed(1)+"/5 · "+d.count+tx(" lượt"," votes")):tx("Chưa có đánh giá","No votes yet"));
        for(let i=0;i<5;i++){const b=buttons[i];b.classList.toggle("selected",i<value);b.setAttribute("aria-pressed",String(i+1===value));b.disabled=!ready||busy.has(team)}
        submit.disabled=!ready||busy.has(team)||choice===null||choice===d.mine;
        note.textContent=error?tx("Tải lại trang để thử lại.","Reload to retry."):d.mine?tx("Bạn đã chấm ","Your rating: ")+d.mine+tx("/5 sao · Có thể sửa","/5 · Editable"):tx("Không cần đăng nhập.","No login required.");
      }
      for(let i=1;i<=5;i++){const b=make("button","","★");b.type="button";b.setAttribute("aria-label",i+tx(" sao"," stars"));b.addEventListener("click",()=>{choice=i;paint()});buttons.push(b);stars.append(b)}
      submit.addEventListener("click",async()=>{if(submit.disabled)return;const selected=choice;busy.add(team);updateAll(team);try{const d=await request({action:"rate",team,stars:selected});Object.assign(results,d);choice=null;busy.delete(team);updateAll(team);if(panel.isConnected)note.textContent=tx("Đã lưu đánh giá của bạn.","Your rating was saved.")}catch(e){busy.delete(team);updateAll(team);if(panel.isConnected)note.textContent=e.message||tx("Không lưu được. Thử lại.","Could not save. Try again.")}});
      row.append(stars,submit);panel.append(summary,row,note);subscribers.set(panel,paint);card.append(panel);paint();
    };
  }
  function init(){
    const form=document.querySelector("#team-filters"), grid=document.querySelector("#team-grid");
    if(!form||!grid||form.dataset.ready)return;
    form.dataset.ready="1";
    const cards=[...grid.querySelectorAll("[data-team-focus]")],rate=ratingControls();
    for(const card of cards)rate(card,"source:"+card.id,card.querySelector("h3")?.textContent||card.id);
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
    if(new URLSearchParams(location.search).get("view")==="suggest")initSuggest(cards,rate);
  }
  function initSuggest(cards,rate){
    const $=s=>document.querySelector(s),main=$("#team-suggest");if(!main)return;
    main.hidden=false;for(const id of ["team-rank-intro","doi-hinh","team-rank-sources"])$("#"+id).hidden=true;
    $("#team-view-rank").removeAttribute("aria-current");$("#team-view-suggest").setAttribute("aria-current","page");
    $("#team-page-title").textContent="Gợi ý đội hình";$("#team-page-intro").textContent="Tự xếp đội và tìm đội tham khảo từ các tướng bạn đang có.";
    const root=new URL("../",location.href),controller=new AbortController();window.addEventListener("bhh:route-leave",()=>controller.abort(),{once:true});
    const n=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
    const ownKey="bhh-owned-heroes-v1",lineKey="bhh-custom-lineup-v1";let owned=new Set(),lineup=Array(6).fill(""),heroes=[],records=[],pending="",sourceSlot=-1,page=1,ready=false,element="";
    try{let raw=JSON.parse(localStorage.getItem(ownKey)||"[]");if(Array.isArray(raw))owned=new Set(raw.filter(x=>typeof x==="string"&&/^\d+$/.test(x)));raw=JSON.parse(localStorage.getItem(lineKey)||"[]");if(Array.isArray(raw)&&raw.length===6)lineup=raw.map(x=>typeof x==="string"&&/^\d+$/.test(x)?x:"")}catch{}
    const save=()=>{try{localStorage.setItem(ownKey,JSON.stringify([...owned]));localStorage.setItem(lineKey,JSON.stringify(lineup))}catch{$("#suggest-instruction").textContent="Không lưu được; chỉ giữ trong phiên."}};
    const idOf=h=>/^https:\/\/guragon\.com\/assets\/tan-hai-tac-dai-chien\/herothumb\/\d+\.png$/.test(h.avatar)?h.avatar.match(/(\d+)\.png$/)[1]:"";
    const hero=id=>heroes.find(x=>x.id===id);
    const avatar=(id,cls)=>{const img=n("img",cls);img.src=hero(id)?.avatar||"";img.alt="";img.width=180;img.height=248;img.loading="lazy";img.referrerPolicy="no-referrer";img.addEventListener("error",()=>img.remove(),{once:true});return img};
    const sourceByID=new Map(cards.map(c=>[c.id,c]));
    if(window.BHH_EN_DICTIONARY)Object.assign(window.BHH_EN_DICTIONARY,{
     "Tuyến trước · 2 vị trí":"Front line · 2 slots","Tuyến sau · 4 vị trí":"Back line · 4 slots","Hủy chọn":"Cancel selection","Đã xóa đội hình.":"Lineup cleared.","Chọn tướng từ danh sách trước.":"Select a hero from the roster first.","Chọn tướng để xếp vào đội.":"Select a hero to build the lineup.","Ô trống":"Empty slot",
     "Chiến hạm & lõi tham khảo":"Suggested ship & core","Chiến hạm gợi ý theo lối chơi":"Ship suggested by playstyle","Lõi nguồn đề xuất":"Source-recommended core",
     "Gợi ý tàu theo vai trò; lõi lấy từ đội hình nguồn. Chưa phải kết quả mô phỏng hay bảo đảm thắng.":"Ship suggestion is role-based; the core is from the reference lineup. This is not a simulated result or a win guarantee.",
     "Xếp tướng để đối chiếu đội hình tham khảo gần nhất.":"Place heroes to find the closest reference lineup.","Chưa tìm được đội hình nguồn khớp tướng đã xếp.":"No reference lineup matches the placed heroes.","Đội hình tham khảo gần nhất:":"Closest reference lineup:","Khớp tướng:":"Matching heroes:",
     "Đây là tàu và lõi của đội tham khảo, không khẳng định tối ưu cho đội tự xếp.":"These are ship and core suggestions for the reference team, not proven optimal for your custom lineup.",
     "Hồi HP ở cấp đầu; các mốc sau hỗ trợ HP, thủ và công.":"Restores HP at early levels; later milestones support HP, DEF and ATK.",
     "Hồi nộ cho đồng minh; có câm lặng ở mốc cấp tương ứng.":"Restores allied Rage; silence is available at the relevant level milestone.",
     "Có xác suất gây choáng; hỗ trợ sát thương chuẩn ở mốc cấp tương ứng.":"Chance to stun; supports true damage at the relevant level milestone.",
     "Gây độc và tăng sát thương duy trì ở mốc cấp tương ứng.":"Inflicts poison and boosts damage over time at the relevant level milestone.",
     "Hỗ trợ đội dùng hiệu ứng đốt.":"Supports burn-based teams.","Tận dụng các loại đốt, độc và chảy máu.":"Utilizes burn, poison and bleed.","Hồi nộ và tăng công, sát thương gây ra cho đồng đội.":"Restores Rage and boosts allied ATK and damage dealt.","Rút nộ địch và chuyển cho đồng minh công cao nhất.":"Drains enemy Rage and transfers it to the highest-ATK ally.","Hỗ trợ chủ lực và sát thương theo số địch còn lại.":"Supports the main attacker, with damage based on surviving enemies.","Dựa vào HP tối đa của đồng minh hàng trước.":"Uses the maximum HP of front-row allies.","Giảm công và có xác suất câm lặng địch.":"Reduces ATK and has a chance to silence enemies.","Giảm nộ và hiệu quả hồi nộ của địch.":"Reduces enemy Rage and Rage recovery.","Có xác suất gây sát thương chuẩn khi kích bẫy photon.":"Chance to deal true damage when a photon trap triggers.","Đánh địch ít HP nhất và tận dụng HP đã mất.":"Targets low-HP enemies and uses lost HP.","Hỗ trợ gắn hiệu ứng đốt, độc hoặc chảy máu.":"Applies burn, poison or bleed effects.","Gây sát thương lên hàng trước.":"Damages the front row.","Gây sát thương lên hàng sau.":"Damages the back row.","Hỗ trợ hồi HP cho đồng minh ít HP nhất.":"Restores HP to the lowest-HP ally.","Có xác suất làm thất bại đòn đánh của địch bị phong ấn.":"Chance to make attacks by sealed enemies fail.","Hỗ trợ xóa sát thương duy trì và chống khống chế.":"Removes damage-over-time effects and helps resist control.","Giảm tốc, hiệu quả hồi máu và công của địch.":"Reduces enemy SPD, healing effectiveness and ATK."
    });
    function fleetLink(kind,item){
      const row=n("p","team-core"),link=n("a",""),img=n("img",""),txt=n("span",""),title=n("strong","",item.name);link.href="../chien-ham/?"+kind+"="+item.id+(kind==="ship"?"#tau":"#loi");
      img.src="https://guragon.com/assets/tan-hai-tac-dai-chien/"+(kind==="ship"?"pethead/pet_"+item.id:"advanced/core-"+item.id)+".png";img.alt="";img.width=35;img.height=35;img.loading="lazy";img.referrerPolicy="no-referrer";img.addEventListener("error",()=>img.hidden=true,{once:true});
      if(kind==="core")window.BHHCoreNames?.label(title,item.name," · 15★");
      txt.append(n("small","",kind==="ship"?"Chiến hạm gợi ý theo lối chơi":"Lõi nguồn đề xuất"),title,n("small","",item.why));link.append(img,txt);row.append(link);return row
    }
    function addFleet(box,id){
      const rec=readFleet(sourceByID.get(id));if(!rec)return;
      const section=n("section","hero-team-details");section.append(n("h4","","Chiến hạm & lõi tham khảo"));
      if(rec.ship)section.append(fleetLink("ship",rec.ship));if(rec.core)section.append(fleetLink("core",rec.core));
      section.append(n("p","hero-subtle","Gợi ý tàu theo vai trò; lõi lấy từ đội hình nguồn. Chưa phải kết quả mô phỏng hay bảo đảm thắng."));box.append(section)
    }
    function renderLineupFleet(){
      const box=$("#suggest-fleet"),selected=new Set(lineup.filter(Boolean));if(!box)return;box.replaceChildren();if(!ready)return;
      if(!selected.size){box.append(n("p","hero-subtle","Xếp tướng để đối chiếu đội hình tham khảo gần nhất."));return}
      const candidates=records.map(t=>({t,fit:t.members.filter(m=>selected.has(m.id)).length})).filter(x=>x.fit>0).sort((a,b)=>b.fit-a.fit||a.t.name.localeCompare(b.t.name));
      if(!candidates.length){box.append(n("p","hero-subtle","Chưa tìm được đội hình nguồn khớp tướng đã xếp."));return}
      const {t,fit}=candidates[0],line=n("p","hero-subtle"),team=n("a","text-link",t.name);team.href="./?team="+encodeURIComponent(t.id)+"#"+encodeURIComponent(t.id);line.append(n("span","","Đội hình tham khảo gần nhất:"),n("span",""," "),team,n("span",""," · "),n("span","","Khớp tướng:"),n("strong",""," "+fit+"/6"));box.append(line);
      addFleet(box,t.id);box.append(n("p","hero-subtle","Đây là tàu và lõi của đội tham khảo, không khẳng định tối ưu cho đội tự xếp."))
    }

    let dragged="",placedSlot=-1;
    const board=$("#suggest-board"),instruction=$("#suggest-instruction");
    const positionLabel=i=>(i<2?"Trước":"Sau")+" · "+(i+1);
    const focusSlot=i=>board.querySelector('[data-slot-button="'+i+'"]')?.focus({preventScroll:true});
    function status(text){instruction.textContent=text}
    function clearDrag(){dragged="";for(const node of board.querySelectorAll(".drop-target"))node.classList.remove("drop-target")}
    function setPending(id,slot=-1,{keyboard=false}={}){
      if(id===pending&&slot===sourceSlot){id="";slot=-1}
      pending=id;sourceSlot=slot;
      status(id?"Đang chọn: "+hero(id)?.name+". Chạm vị trí để đặt hoặc đổi chỗ.":"Chọn tướng để xếp vào đội.");
      renderBoard();renderRoster();
      if(keyboard&&id&&slot<0)focusSlot(lineup.findIndex(x=>!x)>=0?lineup.findIndex(x=>!x):0);
    }
    function place(id,target){
      if(!ready||!hero(id)||target<0||target>=6)return;
      const old=lineup.indexOf(id),previous=lineup[target],swapped=old>=0&&old!==target&&!!previous;
      if(old>=0&&old!==target)lineup[old]=previous||"";
      lineup[target]=id;pending="";sourceSlot=-1;placedSlot=target;clearDrag();save();
      status(swapped?"Đã đổi chỗ "+hero(id)?.name+" và "+hero(previous)?.name+".":"Đã đặt "+hero(id)?.name+" vào "+positionLabel(target)+".");refresh();focusSlot(target);
    }
    function drag(e,id){if(!ready||!hero(id)||!e.dataTransfer)return;dragged=id;e.dataTransfer.setData("text/plain",id);e.dataTransfer.effectAllowed="move";status("Kéo "+hero(id)?.name+" vào vị trí muốn đặt.")}
    function renderBoard(){
      const focus=document.activeElement?.dataset?.slotButton,removeFocus=document.activeElement?.dataset?.removeSlot;
      board.replaceChildren();
      for(const [start,end,cls,title] of [[0,2,"front","Tuyến trước · 2 vị trí"],[2,6,"rear","Tuyến sau · 4 vị trí"]]){
        const row=n("section","formation-row formation-"+cls),heading=n("h4","formation-heading",title),grid=n("div","formation-slots");row.append(heading,grid);
        for(let i=start;i<end;i++){
          const id=lineup[i],h=hero(id),selected=sourceSlot===i||!!id&&pending===id,wrap=n("div","suggest-slot "+cls+(h?" filled":"")+(selected?" selected":"")+(pending&&!selected?" can-place":"")+(placedSlot===i?" placed":""));wrap.dataset.slot=String(i);
          const label=n("span","suggest-slot-label",positionLabel(i)),btn=n("button","suggest-slot-button");btn.type="button";btn.dataset.slotButton=String(i);btn.setAttribute("aria-label",positionLabel(i)+" · "+(h?h.name+" · "+(h.role||h.element):"Ô trống"));btn.setAttribute("aria-pressed",String(selected));
          if(h){btn.append(avatar(id,"suggest-slot-image"),n("span","slot-name",h.name),n("small","slot-role",h.role||h.element));btn.draggable=true;btn.addEventListener("dragstart",e=>drag(e,id));btn.addEventListener("dragend",clearDrag)}
          else btn.append(n("span","suggest-empty-slot","+"),n("span","slot-empty-label","Ô trống"));
          btn.addEventListener("click",()=>{if(!ready)return;if(pending){if(sourceSlot===i)setPending("");else place(pending,i);return}if(id)setPending(id,i);else status("Chọn tướng từ danh sách trước.")});
          wrap.addEventListener("dragover",e=>{if(ready&&dragged&&e.dataTransfer){e.preventDefault();e.dataTransfer.dropEffect="move";wrap.classList.add("drop-target")}});
          wrap.addEventListener("dragleave",e=>{if(!wrap.contains(e.relatedTarget))wrap.classList.remove("drop-target")});
          wrap.addEventListener("drop",e=>{e.preventDefault();wrap.classList.remove("drop-target");const incoming=e.dataTransfer?.getData("text/plain");if(dragged&&incoming===dragged)place(incoming,i);else clearDrag()});
          wrap.append(label,btn);
          if(h){const remove=n("button","suggest-remove","×");remove.type="button";remove.dataset.removeSlot=String(i);remove.setAttribute("aria-label","Gỡ tướng "+h.name);remove.addEventListener("click",()=>{lineup[i]="";pending="";sourceSlot=-1;save();status("Đã gỡ "+h.name+" khỏi đội.");refresh();focusSlot(i)});wrap.append(remove)}
          grid.append(wrap)
        }
        board.append(row)
      }
      placedSlot=-1;const total=lineup.filter(Boolean).length;$("#suggest-lineup-count").textContent=total+"/6";$("#suggest-progress").value=total;$("#suggest-cancel-pick").disabled=!pending;
      if(focus!==undefined)focusSlot(Number(focus));else if(removeFocus!==undefined)board.querySelector('[data-remove-slot="'+removeFocus+'"]')?.focus({preventScroll:true})
    }
    board.addEventListener("keydown",e=>{if(e.key==="Escape"&&pending){e.preventDefault();setPending("");return}const i=Number(e.target?.dataset?.slotButton);if(!Number.isInteger(i)||i<0||i>5)return;let target=i;
      if(e.key==="ArrowLeft")target=i===0?0:i===2?2:i-1;
      else if(e.key==="ArrowRight")target=i===1?1:i===5?5:i+1;
      else if(e.key==="ArrowDown")target=i<2?i+3:i;
      else if(e.key==="ArrowUp")target=i>=2?(i<4?0:1):i;
      else if(e.key==="Home")target=0;else if(e.key==="End")target=5;else return;e.preventDefault();focusSlot(target)});
    $("#suggest-cancel-pick").addEventListener("click",()=>setPending(""));
    function renderRoster(){
      const list=$("#suggest-roster"),focus=document.activeElement?.dataset?.heroPick,q=fold($("#suggest-search").value),only=$("#suggest-only-owned").checked;list.replaceChildren();const chosen=heroes.filter(h=>(!q||fold(h.name).includes(q))&&(!only||owned.has(h.id))&&(!element||h.element===element));
      for(const h of chosen){
        const wrap=n("div","suggest-hero"+(pending===h.id?" selected":"")),btn=n("button","suggest-hero-pick");btn.type="button";btn.dataset.heroPick=h.id;btn.draggable=true;btn.setAttribute("aria-label",h.name);btn.setAttribute("aria-pressed",String(pending===h.id));btn.append(avatar(h.id,"suggest-hero-image"),n("span","",h.name),n("small","suggest-hero-element",h.element));btn.addEventListener("dragstart",e=>drag(e,h.id));btn.addEventListener("dragend",clearDrag);btn.addEventListener("click",e=>setPending(h.id,-1,{keyboard:e.detail===0}));
        const label=n("label","suggest-own-label"),box=n("input");box.type="checkbox";box.checked=owned.has(h.id);box.setAttribute("aria-label","Đã có "+h.name);box.addEventListener("change",()=>{if(box.checked)owned.add(h.id);else owned.delete(h.id);save();page=1;$("#suggest-owned-count").textContent=String(owned.size);renderMatches();if(only&&!box.checked)renderRoster()});label.append(box,n("span","","Đã có"));const inTeam=lineup.indexOf(h.id);wrap.append(btn);if(inTeam>=0)wrap.append(n("small","hero-in-lineup","Vị trí "+(inTeam+1)));wrap.append(label);list.append(wrap)
      }
      if(!chosen.length)list.append(n("p","hero-subtle","Không tìm thấy tướng."));$("#suggest-owned-count").textContent=String(owned.size);if(focus!==undefined)list.querySelector('[data-hero-pick="'+focus+'"]')?.focus({preventScroll:true})
    }
    function renderMatches(){
      const list=$("#suggest-results"),status=$("#suggest-status"),pages=$("#suggest-pages"),mode=$("#suggest-mode").value,complete=$("#suggest-complete").checked,custom=new Set(lineup.filter(Boolean));list.replaceChildren();pages.replaceChildren();if(!ready)return;
      if(!owned.size&&!custom.size){status.textContent="Đánh dấu tướng hoặc xếp đội để nhận gợi ý.";return}
      const matches=records.map(t=>{const source=sourceByID.get(t.id),tier=source?.dataset[mode==="pve"?"teamPve":"teamPvp"]||"",missing=t.members.filter(m=>!owned.has(m.id));return {t,tier,missing,have:6-missing.length,fit:t.members.filter(m=>custom.has(m.id)).length}}).filter(x=>(x.have>0||x.fit>0)&&(!complete||x.have===6)).sort((a,b)=>b.have-a.have||b.fit-a.fit||a.tier.localeCompare(b.tier)||a.t.name.localeCompare(b.t.name));
      if(!matches.length){status.textContent="Chưa có đội hình phù hợp với lựa chọn.";return}
      const max=Math.ceil(matches.length/6);page=Math.max(1,Math.min(page,max));status.textContent=matches.length+" đội hình · Trang "+page+"/"+max;
      for(const x of matches.slice((page-1)*6,page*6)){
        const card=n("article","suggest-panel suggest-result-card"),top=n("div","owned-match-header"),link=n("a","text-link",x.t.name);link.href="./?team="+encodeURIComponent(x.t.id)+"#"+encodeURIComponent(x.t.id);top.append(link,n("strong","owned-score",x.tier||"—"));card.append(top);const ranks=n("div","team-ranks"),rankNames=["Hàng đầu","Rất mạnh","Dùng tốt","Theo tình huống"];for(const m of ["pvp","pve"]){const val=sourceByID.get(x.t.id)?.dataset[m==="pvp"?"teamPvp":"teamPve"];if(/^T[0-3]$/.test(val))ranks.append(n("span","team-rank-badge team-rank-t"+val.slice(1),(m==="pvp"?"Đấu người chơi":"Vượt ải / boss")+": "+rankNames[+val.slice(1)]+" ("+val+")"))}card.append(ranks);
        const scores=n("div","suggest-score-row");scores.append(n("span","owned-score","Sở hữu: "+x.have+"/6"),n("span","owned-score","Khớp đội: "+x.fit+"/6"));card.append(scores);
        const grid=n("div","suggest-result-heroes");for(const m of x.t.members){const tile=n("div","suggest-result-hero"+(owned.has(m.id)?" has":" lacks"));tile.append(avatar(m.id,"suggest-result-image"),n("span","",m.name),n("small","",owned.has(m.id)?"Đã có":"Còn thiếu"));grid.append(tile)}card.append(grid);
        card.append(n("p","owned-missing",x.missing.length?"Tướng còn thiếu: "+x.missing.map(m=>m.name).join(" · "):"Đủ 6 tướng"));addFleet(card,x.t.id);const detail=n("a","btn glass","Xem đội hình ↗");detail.href=link.href;card.append(detail);rate(card,"source:"+x.t.id,x.t.name);list.append(card)
      }
      if(max>1){pages.classList.add("bhh-pager");
       const go=(target,action)=>{page=Math.max(1,Math.min(target,max));renderMatches();status.scrollIntoView({block:"nearest"});(pages.querySelector('[data-page-action="'+action+'"]:not(:disabled)')||pages.querySelector("button:not(:disabled)"))?.focus({preventScroll:true})};
       const control=(label,target,action,description,disabled)=>{const btn=n("button","btn glass",label);btn.type="button";btn.disabled=disabled;btn.dataset.pageAction=action;btn.setAttribute("aria-label",description);btn.title=btn.getAttribute("aria-label");btn.addEventListener("click",()=>go(target,action));return btn};
       pages.append(control("«",1,"first","Trang đầu",page===1),control("‹",page-1,"prev","Trang trước",page===1),n("span","bhh-page-count",page+"/"+max),control("›",page+1,"next","Trang sau",page===max),control("»",max,"last","Trang cuối",page===max))}
    }
    function renderAnalyzed(data){
      const host=$("#suggest-analyzed"),list=$("#suggest-analyzed-list");if(!host||!list||!Array.isArray(data?.teams))return;list.replaceChildren();
      for(const t of data.teams){
        if(!t||typeof t.name!=="string"||!["PvP","PvE","Boss"].includes(t.mode)||typeof t.reason!=="string"||typeof t.weakness!=="string"||!Array.isArray(t.members)||t.members.length!==6||new Set(t.members).size!==6||!t.members.every(id=>hero(id)))continue;
        const card=n("article","suggest-panel suggest-result-card"),top=n("div","owned-match-header");top.append(n("h4","",t.name),n("span","owned-score",t.mode));card.append(top);
        const grid=n("div","suggest-result-heroes");for(const [index,id] of t.members.entries()){const tile=n("div","suggest-result-hero");tile.append(avatar(id,"suggest-result-image"),n("span","",hero(id).name),n("small","",positionLabel(index)));grid.append(tile)}card.append(grid,n("p","",t.reason),n("p","hero-subtle",t.weakness));
        const use=n("button","btn glass","Dùng đội hình này");use.type="button";use.addEventListener("click",()=>{if(!ready)return;lineup=[...t.members];pending="";sourceSlot=-1;save();refresh();status("Đã xếp đội đề xuất: "+t.name);board.scrollIntoView({block:"center",behavior:"smooth"});focusSlot(0)});card.append(use);rate(card,"bhh:"+t.id,t.name);list.append(card)
      }host.hidden=!list.children.length
    }
    function refresh(){page=1;renderBoard();renderRoster();renderMatches();renderLineupFleet()}
    const elementButtons=[...$("#suggest-elements").querySelectorAll("[data-element]")];for(const b of elementButtons)b.addEventListener("click",()=>{element=b.dataset.element;for(const other of elementButtons)other.setAttribute("aria-pressed",String(other===b));renderRoster()});$("#suggest-search").addEventListener("input",renderRoster);$("#suggest-only-owned").addEventListener("change",renderRoster);for(const id of ["suggest-mode","suggest-complete"])$("#"+id).addEventListener("change",()=>{page=1;renderMatches()});
    $("#suggest-clear-lineup").addEventListener("click",()=>{lineup.fill("");pending="";sourceSlot=-1;status("Đã xóa đội hình.");save();refresh()});$("#suggest-clear-owned").addEventListener("click",()=>{owned.clear();save();refresh()});
    Promise.all(["meta.json","team-members.json?v=2"].map(path=>fetch(new URL(path,root),{signal:controller.signal,cache:"no-cache"}).then(r=>{if(!r.ok)throw Error("HTTP");return r.json()}))).then(([meta,data])=>{
     if(!Array.isArray(meta.entries)||!Array.isArray(data.teams))throw Error("data");heroes=meta.entries.map(h=>({...h,id:idOf(h)})).filter(h=>h.id).sort((a,b)=>a.name.localeCompare(b.name));
     for(const b of elementButtons)b.querySelector("small").textContent=String(heroes.filter(h=>!b.dataset.element||h.element===b.dataset.element).length);const ids=new Set(heroes.map(h=>h.id));owned=new Set([...owned].filter(id=>ids.has(id)));const seen=new Set();lineup=lineup.map(id=>{if(!ids.has(id)||seen.has(id))return "";seen.add(id);return id});
     records=data.teams.filter(t=>sourceByID.has(t.id)&&typeof t.name==="string"&&Array.isArray(t.members)&&t.members.length===6&&new Set(t.members.map(m=>m.id)).size===6&&t.members.every(m=>ids.has(m.id)));ready=true;refresh();fetch(new URL("team-suggestions.json",root),{signal:controller.signal,cache:"no-cache"}).then(r=>{if(!r.ok)throw Error("HTTP");return r.json()}).then(renderAnalyzed).catch(()=>{})
    }).catch(e=>{if(e.name!=="AbortError")$("#suggest-status").textContent="Không tải được dữ liệu đội hình. Hãy tải lại trang."})
  }
  window.BHHTeams={init,recommendShip,readFleet};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();


