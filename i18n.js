"use strict";
(() => {
 const KEY="bhh-ui-language-v1";let lang="vi";try{const stored=localStorage.getItem(KEY)||localStorage.getItem("bhh-core-language-v1");if(stored==="en")lang="en"}catch{}
 const priority=["Top tier","Very strong","Good","Situational","Limited","Low priority"],priorityVi=["Hàng đầu","Rất mạnh","Dùng tốt","Theo tình huống","Hạn chế","Ưu tiên thấp"];
 const T=window.BHH_EN_DICTIONARY||{},norm=s=>String(s).trim().replace(/\s+/g," ");
 const saved=new WeakMap(),attrs=new WeakMap(),bound=new WeakSet();
 function english(s){const k=norm(s);if(Object.prototype.hasOwnProperty.call(T,k))return T[k];
  let m;
  if(m=k.match(/^(Đấu người chơi|Vượt ải \/ boss): (.+?) \(T([0-5])\)(\*)?$/))return (m[1]==="Đấu người chơi"?"PvP":"PvE")+": "+priority[+m[3]]+" (T"+m[3]+")"+(m[4]||"");
  if(m=k.match(/^Rà soát (.+)$/))return "Reviewed "+m[1];
  if(m=k.match(/^Trước · (\d+)$/))return "Front · "+m[1];
  if(m=k.match(/^Sau · (\d+)$/))return "Back · "+m[1];
  if(m=k.match(/^Ô (\d+) · (\d+)★$/))return "Slot "+m[1]+" · "+m[2]+"★";
  if(m=k.match(/^Bậc (\d+)$/))return "Stage "+m[1];
  if(m=k.match(/^Cấp (\d+)$/))return "Level "+m[1];
  if(m=k.match(/^Nội tại (\d+)$/))return "Passive "+m[1];
  if(m=k.match(/^Mốc Haki (\d+)$/))return "Haki stage "+m[1];
  if(m=k.match(/^Ô ngọc (\d+)$/))return "Gem slot "+m[1];
  if(m=k.match(/^Ô Di truyền (\d+)$/))return "Genetics slot "+m[1];
  if(m=k.match(/^Phương án (\d+)$/))return "Option "+m[1];
  if(m=k.match(/^Phẩm (.+)$/))return "Rarity "+m[1];
  if(m=k.match(/^(\d+) mảnh$/))return m[1]+" shards";
  if(m=k.match(/^(\d+) mã$/))return m[1]+" codes";
  if(m=k.match(/^(\d+) tướng$/))return m[1]+" heroes";
  if(m=k.match(/^(\d+) \/ (\d+) tướng · (.+)$/))return m[1]+" / "+m[2]+" heroes · "+m[3];
  if(m=k.match(/^(\d+) \/ (\d+) đội hình$/))return m[1]+" / "+m[2]+" teams";
  if(m=k.match(/^(\d+) \/ (\d+) mã đã nhập$/))return m[1]+" / "+m[2]+" redeemed";
  if(m=k.match(/^(\d+) \/ (\d+) việc đã chọn$/))return m[1]+" / "+m[2]+" tasks checked";
  if(m=k.match(/^(\d+) đội hình · Trang (\d+)\/(\d+)$/))return m[1]+" teams · Page "+m[2]+"/"+m[3];
  if(m=k.match(/^Tướng còn thiếu:\s*(.+)$/))return "Missing heroes: "+m[1];
  if(m=k.match(/^Đã có (.+)$/))return "Own: "+m[1];
  if(m=k.match(/^Gỡ tướng (.+)$/))return "Remove hero: "+m[1];
  if(m=k.match(/^((?:Trang bị|Bảo vật|Đá|Thú cưng)) · (.+) · (.+)$/))return english(m[1])+" · "+english(m[2])+" · "+english(m[3]);
  if(m=k.match(/^([\d.,]+) kết quả · Trang (\d+)\/(\d+)$/))return m[1]+" results · Page "+m[2]+"/"+m[3];
  if(m=k.match(/^Xem hồ sơ (.+)$/))return "View profile: "+m[1];
  if(m=k.match(/^Xem kỹ năng và thông tin (.+)$/))return "View skills and profile: "+m[1];
  if(m=k.match(/^Xem hồ sơ nổi bật (.+)$/))return "Featured profile: "+m[1];
  if(m=k.match(/^Xem kỹ năng & nội tại (.+)$/))return "View active and passive skills: "+m[1];
  if(m=k.match(/^Sao chép mã (.+)$/))return "Copy code "+m[1];
  if(m=k.match(/^Đã nhập mã (.+)$/))return "Mark code "+m[1]+" as redeemed";
  if(m=k.match(/^Hạn dùng đến hết (.+)$/))return "Valid through "+m[1];
  if(m=k.match(/^Còn thiếu (.+) VIP EXP để đạt mốc VIP (.+)$/))return "Need "+m[1]+" VIP EXP to reach VIP "+m[2];
  if(m=k.match(/^Còn (.+)$/))return "Remaining "+m[1].replace(/ ngày /g,"d ").replace(/g /g,"h ").replace(/p /g,"m ");
  if(k==="Đã sao chép mã!")return "Code copied!";
  if(k==="Chúc thuyền trưởng nhận quà vui vẻ!")return "Enjoy your rewards, Captain!";
  if(k==="Đã chép mã! Chúc thuyền trưởng nhận quà vui vẻ!")return "Code copied! Enjoy your rewards, Captain!";
  if(m=k.match(/^✓ Đã sao chép: (.+)$/))return "✓ Copied: "+m[1];
  if(m=k.match(/^Đã sao chép: (.+) · Chúc thuyền trưởng nhận quà vui vẻ!$/))return "Copied: "+m[1]+" · Enjoy your rewards, Captain!";
  if(m=k.match(/^Bạn ơi, (.+) sắp hết hạn! Bạn đã nhập chưa\? Nếu chưa, tranh thủ nhập đi nha\.$/))return "Captain, "+m[1].replace(/ và (\d+) mã (nữa|khác)/," and $1 more codes")+" expire soon! Redeem them before they expire.";
  if(k==="Mời mình một ly nước nhé! ☕")return "Buy me a drink! ☕";
  if(k==="Nếu bạn yêu quý mình và thấy Sổ Tay HTDC hữu ích, bạn có thể mời mình một ly nước hoặc một gói bánh nhỏ. Đó là lời động viên để mình tiếp tục duy trì và cập nhật ứng dụng.")return "If you enjoy my work and find the HTDC Handbook useful, you can buy me a drink or a little snack. Your support encourages me to keep maintaining and updating the app.";
  if(k==="Mọi giftcode và cẩm nang vẫn hoàn toàn miễn phí. Ủng hộ là tự nguyện, không đổi lấy quyền lợi trong game. Trang cộng đồng không yêu cầu mật khẩu, OTP, thông tin tài khoản người gửi hay xác nhận giao dịch.")return "Giftcodes and the handbook remain free. Support is voluntary and provides no in-game benefits. This community site does not ask for passwords, OTPs or senders' account information, or confirm transactions.";
  if(k==="Cảm ơn bạn nhiều nhé!")return "Thank you so much!";
  if(k==="Cảm ơn bạn nhiều nhé! 💙")return "Thank you so much! 💙";
  if(k==="🎁 Kho báu mới cập bến!")return "🎁 New treasure has arrived!";
  if(k==="Mã mới")return "New code";
  if(k.startsWith("🎁 Kho báu mới cập bến! "))return "🎁 New treasure has arrived! "+english(k.slice("🎁 Kho báu mới cập bến! ".length));
  if(m=k.match(/^Thuyền trưởng ơi! Mã (.+) vừa xuất hiện\. Mau mở Sổ Tay HTDC để nhận quà nhé!$/))return "Captain! Code "+m[1]+" has just arrived. Open the HTDC Handbook to claim your rewards!";
  if(m=k.match(/^Thuyền trưởng ơi! Có (\d+) mã mới: (.+)\. Mau mở Sổ Tay HTDC để nhận quà nhé!$/))return "Captain! "+m[1]+" new codes: "+m[2].replace(/ và (\d+) mã nữa/," and $1 more codes")+". Open the HTDC Handbook to claim your rewards!";
  if(m=k.match(/^🎁 Có (\d+) giftcode mới: (.+)$/))return "🎁 "+m[1]+" new giftcodes: "+m[2];
  if(m=k.match(/^Liên hệ BHH Labs qua (.+)$/))return "Contact BHH Labs via "+m[1];
  if(m=k.match(/^Chỉ số tham chiếu · (.+) \/ cấp (\d+)$/))return "Reference stats · "+m[1]+" / Lv. "+m[2];
  if(m=k.match(/^Thiên phú: (.+)$/))return "Talent: "+english(m[1]);
  if(m=k.match(/^Lõi cho cả đội: (.*)$/))return "Team core: "+m[1];
  if(m=k.match(/^Chọn (Mũ|Quần|Áo|Giày|Đá|Bảo vật|Thú cưng)$/))return "Select "+english(m[1]);
  if(m=k.match(/^Mảnh mở khóa: (.+)$/))return "Unlock shards: "+m[1];
  if(m=k.match(/^Kích hoạt khi đấu người chơi: \+(.+)% sát thương, \+(.+)% giảm sát thương$/))return "PvP activation: +"+m[1]+"% damage, +"+m[2]+"% damage reduction";
  if(m=k.match(/^(\d+)★ · Nội tại cấp (\d+)$/))return m[1]+"★ · Passive Lv. "+m[2];
  if(m=k.match(/^(.+) · Cấp (\d+)$/))return m[1]+" · Lv. "+m[2];
  if(m=k.match(/^(.+) · (\d+) sao$/))return m[1]+" · "+m[2]+" stars";
  if(m=k.match(/^Bậc (\d+): (.+)$/))return "Rank "+m[1]+": "+m[2];
  if((m=k.match(/^(.+) \((\d+)\)$/))&&Object.prototype.hasOwnProperty.call(T,m[1]))return english(m[1])+" ("+m[2]+")";
  if(m=k.match(/^(.+) — mở thông tin nguồn Guragon$/))return m[1]+" — view Guragon source";
  if(m=k.match(/^Hạng (\d+) · Bậc (\d+)(.*)$/))return "Rank "+m[1]+" · Stage "+m[2]+m[3].replace(" · Đã đạt mốc cao nhất trong bảng."," · Highest milestone reached.").replace(/ · Còn (.+) điểm tới hạng (\d+) · bậc (\d+)/," · $1 points to rank $2 · stage $3");
  if(m=k.match(/^Đấu người chơi: (.+)\. Vượt ải \/ boss: (.+)\. Tùy đội hình và tài nguyên\.$/))return "PvP: "+english(m[1])+". PvE: "+english(m[2])+". Depends on team and resources.";
  if(m=k.match(/^Đang phát: (.+)$/))return "Playing: "+m[1];
  if(m=k.match(/^Chạm để phát: (.+)$/))return "Tap to play: "+m[1];
  if(m=k.match(/^Bật nhạc: (.+)$/))return "Enable music: "+m[1];
  if(m=k.match(/^Đang chọn: (.+)$/))return "Selected: "+m[1];
  if(m=k.match(/^Lượt truy cập: (.+)$/))return "Visits: "+m[1].replace(" hôm nay · "," today · ").replace("Chưa có đánh giá","No ratings yet");
  if(m=k.match(/^Cảm ơn bạn! Đã lưu (.+)$/))return "Thank you! Saved "+m[1].replace(" sao"," stars");
  if(m=k.match(/^Đánh giá của bạn: (.+) sao\. Bạn có thể sửa lại\.$/))return "Your rating: "+m[1]+" stars. You can edit it.";
  if(m=k.match(/^Còn thiếu (.+) VIP EXP để đạt mốc VIP (.+)$/))return "Need "+m[1]+" VIP EXP to reach VIP "+m[2];
  if(m=k.match(/^Đã đạt hoặc vượt mốc điểm VIP (.+)$/))return "You have reached or exceeded VIP "+m[1];
  if(m=k.match(/^Điểm tích lũy cần đạt: (.+) · Điểm đã nhập: (.+)\. Đây là đối chiếu điểm, không tính chi phí\.$/))return "Required cumulative EXP: "+m[1]+" · Entered: "+m[2]+". Point comparison only; no cost calculation.";
  if(m=k.match(/^Ngày (.+)$/))return "Date "+m[1];
  if(m=k.match(/^✦ (.+)$/))return "✦ "+english(m[1]);
  if(m=k.match(/^(.+) · tên Việt tham khảo$/))return m[1]+" · provisional Vietnamese name";
  if(m=k.match(/^(.+) · tên dịch tham khảo$/))return m[1]+" · provisional translation";
  if(m=k.match(/^(\d+) sao – (.+)$/))return m[1]+" stars – "+english(m[2]);
  if(m=k.match(/^Bật nhạc nền (.+)$/))return "Enable background music: "+m[1];
  if(m=k.match(/^Tắt nhạc nền (.+)$/))return "Disable background music: "+m[1];
  if(m=k.match(/^Ruby cần thêm: (.+?)(?: · Nếu chỉ dùng Ruby nguyên: (.+))?$/))return "Additional Ruby: "+m[1]+(m[2]?" · If whole Ruby only: "+m[2]:"");
  // Translate common reward names without altering giftcodes, account names or quantities.
  let out=k;for(const [vi,en] of [["Kim Cương","Diamonds"],["Cốc Bia Vàng","Golden Beer"],["Túi chọn tài nguyên cấp","Resource choice bag Lv."],["Đá cường hoá","Enhancement Stones"],["Đá Exp","EXP Stones"],["Đá EXP","EXP Stones"],["Đá cường hóa","Enhancement Stones"]])if(out.startsWith(vi+" ")||out===vi||/^[^\p{L}\p{N}]{1,8}\s/u.test(out)&&out.includes(vi+" "))out=out.replace(vi,en);
  return out===k?s:out;
 }
 function t(s){return lang==="en"?english(String(s)):String(s)}
 function textNode(n){const p=n.parentElement;if(!p||p.closest("script,style,svg,textarea,[data-core-name],[data-core-alt],[data-core-text],[data-no-i18n]"))return;let state=saved.get(n);if(!state||n.nodeValue!==state.last){state={original:n.nodeValue,last:n.nodeValue};saved.set(n,state)}let raw=state.original;if(!raw.trim())return;const out=lang==="en"?english(raw):raw;let next=out===raw?raw:raw.match(/^\s*/)[0]+out+raw.match(/\s*$/)[0];if(n.nodeValue!==next)n.nodeValue=next;state.last=next;}
 const names=["aria-label","title","placeholder","alt"];
 function attribute(el,k){if(!el.hasAttribute(k))return;let all=attrs.get(el);if(!all){all=new Map();attrs.set(el,all)}const now=el.getAttribute(k);let state=all.get(k);if(!state||now!==state.last){state={original:now,last:now};all.set(k,state)}const next=t(state.original);if(now!==next)el.setAttribute(k,next);state.last=next}
 function element(el){if(el.matches("script,style,svg,textarea,[data-no-i18n]"))return;if(el.tagName==="OPTION"&&!el.hasAttribute("value"))el.setAttribute("value",el.textContent);for(const k of names)attribute(el,k);if(el.matches('meta[name="description"]'))attribute(el,"content");if(el.matches("[data-site-language]")&&!bound.has(el)){bound.add(el);el.addEventListener("change",()=>setLanguage(el.value));el.value=lang}}
 function walk(root){if(!root)return;if(root.nodeType===3){textNode(root);return}if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;if(root.nodeType===1)element(root);const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode;if(n.nodeType===3)textNode(n);else element(n)}}
 function apply(){document.documentElement.lang=lang;walk(document.documentElement);for(const e of document.querySelectorAll("[data-site-language]"))e.value=lang;window.dispatchEvent(new CustomEvent("bhh:language",{detail:{lang}}))}
 function setLanguage(x){lang=x==="en"?"en":"vi";try{localStorage.setItem(KEY,lang);localStorage.setItem("bhh-core-language-v1",lang)}catch{}apply()}
 const observer=new MutationObserver(records=>{for(const rec of records){if(rec.type==="characterData")textNode(rec.target);else if(rec.type==="attributes")element(rec.target);else for(const n of rec.addedNodes)walk(n)}});
 function init(){apply();observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:[...names,"content"]})}
 window.BHHI18n={t,english,get language(){return lang},setLanguage};window.addEventListener("bhh:route",apply);window.addEventListener("storage",e=>{if(e.key===KEY){lang=e.newValue==="en"?"en":"vi";apply()}});
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init()
})();
