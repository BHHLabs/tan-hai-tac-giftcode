const REPO="https://api.github.com/repos/BHHLabs/tan-hai-tac-giftcode";
const ROOT="https://guragon.com/tan-hai-tac-dai-chien/";
const FILE="meta-update-request.json";
const CATALOGS={characters:"Tướng S/SS/SSS",equipment:"Trang bị",artifacts:"Bảo vật",stones:"Đá",pets:"Thú cưng"};
const gh=env=>({Authorization:"Bearer "+env.GITHUB_TOKEN,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","User-Agent":"BHH-Meta-Admin"});
const enc=new TextEncoder(),dec=new TextDecoder();
const from64=s=>dec.decode(Uint8Array.from(atob(s.replace(/\s/g,"")),c=>c.charCodeAt(0)));
const to64=s=>btoa(Array.from(enc.encode(s),c=>String.fromCharCode(c)).join(""));
const out=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const error=(message,status=400)=>out({error:message},status);
const iso=s=>typeof s==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s)&&Number.isFinite(Date.parse(s));
const uuid=s=>typeof s==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(s);
export function validateRequest(d){
 if(!d||Object.keys(d).sort().join()!=="completedAt,id,requestedAt,startedAt,status,summary"||!["idle","queued","running","done","failed"].includes(d.status)||typeof d.summary!=="string"||d.summary.length>2000)throw Error("Trạng thái cập nhật không hợp lệ.");
 if(d.status==="idle"){if(d.id!==null||d.requestedAt!==null||d.startedAt!==null||d.completedAt!==null)throw Error("Trạng thái rỗng không hợp lệ.")}
 else{if(!uuid(d.id)||!iso(d.requestedAt)||!(d.startedAt===null||iso(d.startedAt))||!(d.completedAt===null||iso(d.completedAt)))throw Error("Mốc cập nhật không hợp lệ.");
 if(d.status==="queued"&&(d.startedAt!==null||d.completedAt!==null)||d.status==="running"&&(!d.startedAt||d.completedAt!==null)||["done","failed"].includes(d.status)&&!d.completedAt)throw Error("Mốc cập nhật không khớp trạng thái.")}
 return d
}
async function read(env,path){
 const r=await fetch(REPO+"/contents/"+path+"?ref=main",{headers:gh(env),cache:"no-store",redirect:"error"});if(!r.ok)throw Error("Không đọc được dữ liệu GitHub.");
 const b=await r.json();if(!/^[a-f0-9]{40}$/.test(b.sha)||typeof b.content!=="string")throw Error("Dữ liệu GitHub thiếu phiên bản.");
 return {data:JSON.parse(from64(b.content)),sha:b.sha}
}
function slug(s,category){
 try{const u=new URL(s,ROOT);if(u.origin!=="https://guragon.com")return null;const m=u.pathname.match(new RegExp("^/tan-hai-tac-dai-chien/"+category+"/([a-z0-9-]+)/?$","i"));return m?m[1].toLowerCase():null}catch{return null}
}
const plain=s=>s.replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").slice(0,120);
export function parseCatalog(html,category){
 if(!Object.hasOwn(CATALOGS,category)||typeof html!=="string"||html.length>1500000)throw Error("Danh mục không hợp lệ.");
 const records=[],seen=new Set();
 for(const m of html.matchAll(/<article\b[^>]*class="[^"]*\bcharacter-card\b[^"]*"[^>]*>[\s\S]*?<\/article>/gi)){
  const block=m[0],head=block.slice(0,block.indexOf(">")+1);const rarity=head.match(/\bdata-rarity="([^"]+)"/i)?.[1]?.toUpperCase();
  const anchor=block.match(/<a\b[^>]*class="[^"]*\bcharacter-card-link\b[^"]*"[^>]*>/i)?.[0];
  const id=slug(anchor?.match(/\bhref="([^"]+)"/i)?.[1]||"",category),name=anchor?.match(/\baria-label="([^"]+)"/i)?.[1];
  if(!id||!name||!rarity||seen.has(id))throw Error("Cấu trúc danh mục thay đổi.");
  seen.add(id);records.push({id,name:plain(name),rarity});
 }
 if(!records.length||records.length>1000)throw Error("Không xác nhận được danh mục đầy đủ.");
 return records
}
export function compareCatalog(category,records,meta,items){
 const relevant=category==="characters"?records.filter(r=>["S","SS","SSS"].includes(r.rarity)):records;
 const current=category==="characters"?meta.entries:items.items.filter(i=>i.category===category);
 const known=new Map(current.map(i=>[slug(i.source,category),i]));if(known.has(null)||known.size!==current.length)throw Error("Dữ liệu website không đủ mã nguồn.");
 const source=new Map(relevant.map(r=>[r.id,r]));const added=relevant.filter(r=>!known.has(r.id));
 const missing=[...known].filter(([id])=>!source.has(id)).map(([id,r])=>({id,name:r.name}));
 return {category,label:CATALOGS[category],sourceCount:records.length,eligibleCount:relevant.length,websiteCount:current.length,added,missing,
  rarityChanged:category==="characters"?relevant.filter(r=>known.has(r.id)&&known.get(r.id).rarity!==r.rarity):[]}
}
async function fetchSource(category){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{
  const r=await fetch(ROOT+category,{redirect:"error",signal:controller.signal,headers:{Accept:"text/html","User-Agent":"BHH Catalog Checker"}});
  if(!r.ok||!/text\/html/i.test(r.headers.get("Content-Type")||"")||Number(r.headers.get("Content-Length")||0)>1500000)throw Error("Nguồn chưa phản hồi hợp lệ.");
  const reader=r.body.getReader();let total=0,chunks=[];while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>1500000){await reader.cancel();throw Error("Nguồn quá lớn.");}chunks.push(value)}
  const bytes=new Uint8Array(total);let offset=0;for(const v of chunks){bytes.set(v,offset);offset+=v.length}return parseCatalog(dec.decode(bytes),category)
 }finally{clearTimeout(timer)}
}
export async function checkCatalogs(env){
 const [meta,items]=await Promise.all([read(env,"meta.json"),read(env,"items.json")]);
 if(!Array.isArray(meta.data.entries)||!Array.isArray(items.data.items))throw Error("Dữ liệu website chưa hợp lệ.");
 const rows=await Promise.all(Object.keys(CATALOGS).map(async category=>{
  try{return compareCatalog(category,await fetchSource(category),meta.data,items.data)}
  catch{return {category,label:CATALOGS[category],error:"Chưa kiểm tra được nguồn; không kết luận có hay không có dữ liệu mới."}}
 }));
 return {checkedAt:new Date().toISOString(),complete:rows.every(r=>!r.error),rows,scope:"So sánh danh mục tướng S/SS/SSS và 4 nhóm vật phẩm. Không xác nhận thay đổi kỹ năng, chỉ số hoặc tier; mục Cập nhật sẽ yêu cầu kiểm tra sâu."}
}
export async function metaUpdateAdmin(req,env,url){
 if(!env.GITHUB_TOKEN)return error("Chưa có quyền GitHub.",503);
 if(!["GET","POST"].includes(req.method))return error("Phương thức không hợp lệ.",405);
 if(req.method==="POST"&&(req.headers.get("Origin")!==url.origin||req.headers.get("X-BHH-Admin")!=="1"||!/^application\/json(?:;|$)/i.test(req.headers.get("Content-Type")||"")))return error("Yêu cầu không hợp lệ.",403);
 try{
  if(req.method==="GET"&&url.searchParams.get("check")==="1")return out(await checkCatalogs(env));
  const current=await read(env,FILE);const state=validateRequest(current.data);
  if(req.method==="GET")return out({state,sha:current.sha});
  if(Number(req.headers.get("Content-Length")||0)>1024)return error("Yêu cầu quá lớn.",413);
  const raw=await req.text();if(raw.length>1024)return error("Yêu cầu quá lớn.",413);
  let body;try{body=JSON.parse(raw)}catch{return error("JSON không hợp lệ.")}
  if(!body||Object.keys(body).join()!=="sha"||body.sha!==current.sha)return error("Trạng thái đã đổi. Đọc lại trước khi gửi.",409);
  if(["queued","running"].includes(state.status)&&Date.now()-Date.parse(state.startedAt||state.requestedAt)<86400000)return error("Đã có yêu cầu đang chờ hoặc đang chạy.",409);
  if(state.requestedAt&&Date.now()-Date.parse(state.requestedAt)<60000)return error("Vui lòng đợi một phút trước khi gửi yêu cầu khác.",429);
  const next={id:crypto.randomUUID(),requestedAt:new Date().toISOString(),startedAt:null,completedAt:null,status:"queued",summary:"Đã gửi yêu cầu kiểm tra sâu và cập nhật dữ liệu đã xác minh."};
  const r=await fetch(REPO+"/contents/"+FILE,{method:"PUT",headers:{...gh(env),"Content-Type":"application/json"},body:JSON.stringify({message:"Queue verified HTDC catalog refresh from Admin",branch:"main",sha:current.sha,content:to64(JSON.stringify(next,null,2)+"\n")})});
  if(!r.ok)return error("Không gửi được yêu cầu. Đọc lại và thử lại.",[409,422].includes(r.status)?409:502);
  const saved=await r.json();if(!/^[a-f0-9]{40}$/.test(saved.content?.sha||""))return error("Chưa xác nhận được yêu cầu đã lưu; đọc lại trạng thái.",502);
  return out({state:next,sha:saved.content.sha});
 }catch{return error("Chưa đọc hoặc kiểm tra được dữ liệu. Thử lại sau.",502)}
}
export const META_UPDATE_HTML='<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Kiểm tra cập nhật Sổ Tay</title><link rel="stylesheet" href="/admin.css"><script defer src="/meta-update.js"></script><body><header><div><h1>Kiểm tra &amp; cập nhật</h1><p>Tướng, vật phẩm và dữ liệu Meta Tân Hải Tặc Đại Chiến.</p></div><a href="/">Quay lại Admin</a></header><main><section><h2>Kiểm tra danh mục</h2><p>So sánh ngay danh mục Sổ Tay với nguồn tham khảo. Không tự sửa dữ liệu khi nhấn kiểm tra.</p><div class="tools"><button id="check" type="button">Kiểm tra ngay</button></div><p id="check-status" role="status">Chưa kiểm tra.</p><div id="results"></div></section><section><h2>Cập nhật dữ liệu</h2><p>Gửi yêu cầu kiểm tra sâu và cập nhật những thông tin đã xác minh. Yêu cầu được xử lý ở lượt tự động kế tiếp, không phải cập nhật tức thì.</p><div class="tools"><button id="queue" type="button" disabled>Yêu cầu cập nhật</button><button id="reload" type="button" class="secondary">Đọc trạng thái</button></div><p id="queue-status" role="status">Đang đọc trạng thái…</p><p id="detail"></p></section><a href="https://giftcode.bhh.io.vn/meta/">Xem Sổ Tay HTDC ↗</a></main></body></html>';
export const META_UPDATE_CLIENT=`"use strict";(()=>{const $=id=>document.getElementById(id),check=$("check"),queue=$("queue"),reload=$("reload"),list=$("results");let sha="",state=null,busy=false;const fmt=s=>s?new Date(s).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
const labels={idle:"Chưa có yêu cầu",queued:"Đang chờ xử lý",running:"Đang kiểm tra sâu",done:"Hoàn tất",failed:"Chưa hoàn tất"};
function controls(){const pending=state&&["queued","running"].includes(state.status)&&Date.now()-Date.parse(state.startedAt||state.requestedAt)<86400000;queue.disabled=busy||!sha||pending;reload.disabled=busy}
function show(d){sha=d.sha;state=d.state;$("queue-status").textContent=labels[state.status]||"Không rõ";$("detail").textContent=state.summary+(state.requestedAt?" · Gửi: "+fmt(state.requestedAt):"")+(state.completedAt?" · Hoàn tất: "+fmt(state.completedAt):"");controls()}
async function request(suffix="",body){const r=await fetch("/api/meta-update"+suffix,{method:body?"POST":"GET",cache:"no-store",headers:body?{"Content-Type":"application/json","X-BHH-Admin":"1"}:{},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||"Không thực hiện được yêu cầu.");return d}
async function status(){if(busy)return;busy=true;controls();try{show(await request())}catch(e){sha="";$("queue-status").textContent=e.message}finally{busy=false;controls()}}
check.onclick=async()=>{check.disabled=true;list.replaceChildren();$("check-status").textContent="Đang đối chiếu các danh mục…";try{const d=await request("?check=1");$("check-status").textContent=(d.complete?"Đã kiểm tra danh mục":"Kiểm tra chưa đầy đủ")+" · "+fmt(d.checkedAt)+". "+d.scope;for(const r of d.rows){const box=document.createElement("article"),title=document.createElement("h3"),p=document.createElement("p");title.textContent=r.label;if(r.error)p.textContent=r.error;else {p.textContent="Website: "+r.websiteCount+" · Nguồn: "+r.sourceCount+(r.category==="characters"?" ("+r.eligibleCount+" tướng S/SS/SSS)":"")+" · Mới cần xác minh: "+r.added.length;for(const [name,arr] of [["Mới",r.added],["Nguồn chưa thấy (không xóa dữ liệu)",r.missing],["Đổi phẩm chất",r.rarityChanged]])if(arr.length){const note=document.createElement("p");note.textContent=name+": "+arr.map(x=>x.name).join(", ");box.append(note)}}box.prepend(title,p);list.append(box)}}catch(e){$("check-status").textContent=e.message}finally{check.disabled=false}};
queue.onclick=async()=>{if(busy||!sha)return;busy=true;controls();try{show(await request("",{sha}))}catch(e){$("queue-status").textContent=e.message;sha=""}finally{busy=false;controls()}};reload.onclick=status;status();setInterval(()=>{if(!document.hidden)status()},30000)})();`;
