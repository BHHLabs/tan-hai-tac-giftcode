const REPO="https://api.github.com/repos/BHHLabs/tan-hai-tac-giftcode",FILE="team-suggestions.json";
const enc=new TextEncoder(),dec=new TextDecoder();
const parse64=s=>dec.decode(Uint8Array.from(atob(s.replace(/\s/g,"")),c=>c.charCodeAt(0)));
const b64=s=>{let binary="";for(const x of enc.encode(s))binary+=String.fromCharCode(x);return btoa(binary)};
function fail(message,status=400){return Response.json({error:message},{status,headers:{"Cache-Control":"no-store"}})}
function result(body){return Response.json(body,{headers:{"Cache-Control":"no-store"}})}
export function validateTeams(data,ids){
 if(!data||Object.keys(data).join()!=="teams"||!Array.isArray(data.teams)||data.teams.length>40)throw Error("Danh sách tối đa 40 đội.");
 const seen=new Set();return {teams:data.teams.map(t=>{
  if(!t||Object.keys(t).sort().join()!=="id,members,mode,name,reason,weakness"||typeof t.id!=="string"||!/^[a-z0-9-]{1,80}$/.test(t.id)||seen.has(t.id)||!["PvP","PvE","Boss"].includes(t.mode)||!Array.isArray(t.members)||t.members.length!==6||new Set(t.members).size!==6||t.members.some(x=>!ids.has(x)))throw Error("Mỗi đội cần ID riêng, chế độ và sáu tướng khác nhau có trong danh sách.");
  seen.add(t.id);for(const [k,max] of [["name",80],["reason",700],["weakness",700]])if(typeof t[k]!=="string"||!t[k].trim()||t[k].length>max||/[\u0000-\u001f\u007f]/.test(t[k]))throw Error("Tên hoặc ghi chú không hợp lệ.");
  return {id:t.id,name:t.name.trim(),mode:t.mode,members:t.members,reason:t.reason.trim(),weakness:t.weakness.trim()}
 })}
}
async function read(env,path){const r=await fetch(REPO+"/contents/"+path+"?ref=main",{headers:gh(env)});if(!r.ok)throw Error("GitHub không đọc được "+path);const j=await r.json();return {data:JSON.parse(parse64(j.content)),sha:j.sha}}
const gh=env=>({Authorization:"Bearer "+env.GITHUB_TOKEN,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","User-Agent":"BHH-Team-Admin"});
export async function teamAdmin(req,env,url){
 if(!env.GITHUB_TOKEN)return fail("Chưa cấu hình quyền GitHub.",503);
 if(req.method!=="GET"&&req.method!=="PUT")return fail("Phương thức không hợp lệ.",405);
 if(req.method==="PUT"&&(req.headers.get("Origin")!==url.origin||req.headers.get("X-BHH-Admin")!=="1"||!/^application\/json(?:;|$)/i.test(req.headers.get("Content-Type")||"")))return fail("Yêu cầu không hợp lệ.",403);
 try{
  const [current,meta]=await Promise.all([read(env,FILE),read(env,"meta.json")]);
  const heroes=meta.data.entries.map(h=>({id:h.avatar.match(/\/herothumb\/(\d+)\.png$/)?.[1],name:h.name})).filter(h=>h.id),ids=new Set(heroes.map(h=>h.id));
  if(req.method==="GET")return result({...validateTeams(current.data,ids),heroes,sha:current.sha});
  if(Number(req.headers.get("Content-Length")||0)>100000)return fail("Dữ liệu quá lớn.",413);
  let body;try{const text=await req.text();if(text.length>100000)return fail("Dữ liệu quá lớn.",413);body=JSON.parse(text)}catch{return fail("JSON không hợp lệ.")}
  if(!body||Object.keys(body).sort().join()!=="sha,teams"||body.sha!==current.sha)return fail("Dữ liệu đã đổi. Đọc lại trước khi lưu.",409);
  let data;try{data=validateTeams({teams:body.teams},ids)}catch(e){return fail(e.message)}
  const r=await fetch(REPO+"/contents/"+FILE,{method:"PUT",headers:{...gh(env),"Content-Type":"application/json"},body:JSON.stringify({message:"Update BHH suggested lineups via Admin",branch:"main",sha:current.sha,content:b64(JSON.stringify(data,null,2)+"\n")})});
  if(!r.ok)return fail("Không lưu được đội hình. Đọc lại và thử lại.",r.status===409||r.status===422?409:502);
  const saved=await r.json();return result({...data,heroes,sha:saved.content.sha,commit:saved.commit.sha})
 }catch{return fail("Chưa đọc hoặc lưu được đội hình.",502)}
}
export const TEAM_HTML='<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Quản lý đội hình</title><link rel="stylesheet" href="/admin.css"><script defer src="/team-admin.js"></script><body><header><div><h1>Quản lý đội hình BHH</h1><p>Thêm, sửa, xóa đội đề xuất riêng. Không thay đổi bảng hạng nguồn.</p></div><a href="/">Quay lại Admin</a></header><main><section><h2>Danh sách đội</h2><label>Chọn đội<select id="team-list"></select></label><div class="tools"><button id="team-new" type="button">Thêm đội</button><button id="team-delete" type="button" class="danger">Xóa đội</button><button id="team-reload" type="button" class="secondary">Đọc lại</button></div><form id="team-form"><label>Tên đội<input id="team-name" maxlength="80" required></label><label>Chế độ<select id="team-mode"><option>PvP</option><option>PvE</option><option>Boss</option></select></label><div id="team-slots"></div><label>Phân tích phối hợp<textarea id="team-reason" maxlength="700" rows="4" required></textarea></label><label>Điểm yếu / điều kiện<textarea id="team-weakness" maxlength="700" rows="3" required></textarea></label><button id="team-save" type="submit" disabled>Lưu và cập nhật website</button></form><p id="team-status" role="status"></p></section><a href="https://giftcode.bhh.io.vn/doi-hinh/?view=suggest">Xem đội hình trên website ↗</a></main></body></html>';
export const TEAM_CLIENT=`"use strict";(()=>{const $=id=>document.getElementById(id),list=$("team-list"),form=$("team-form"),save=$("team-save"),status=$("team-status"),slot=$("team-slots");let rows=[],heroes=[],sha="",index=-1,busy=false;const selects=[];
function note(t){status.textContent=t}function controls(){save.disabled=busy||!sha;$("team-delete").disabled=busy||index<0;$("team-new").disabled=busy||!sha;list.disabled=busy;$("team-reload").disabled=busy}
function render(){list.replaceChildren();rows.forEach((r,i)=>{const o=new Option(r.name,String(i));list.append(o)});list.value=index<0?"":String(index);const r=rows[index];$("team-name").value=r?.name||"";$("team-mode").value=r?.mode||"PvP";$("team-reason").value=r?.reason||"";$("team-weakness").value=r?.weakness||"";slot.replaceChildren();selects.length=0;for(let i=0;i<6;i++){const l=document.createElement("label");l.textContent=(i<2?"Tuyến trước":"Tuyến sau")+" · "+(i+1);const s=document.createElement("select");s.required=true;s.append(new Option("Chọn tướng",""));for(const h of heroes)s.append(new Option(h.name,h.id));s.value=r?.members?.[i]||"";l.append(s);slot.append(l);selects.push(s)}controls()}
async function request(body){const r=await fetch("/api/team-suggestions",{method:body?"PUT":"GET",cache:"no-store",headers:body?{"Content-Type":"application/json","X-BHH-Admin":"1"}:{},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||"Không lưu được.");return d}
async function reload(){busy=true;controls();try{const d=await request();rows=d.teams;heroes=d.heroes;sha=d.sha;index=rows.length?0:-1;render();note("Đã tải "+rows.length+" đội đề xuất.")}catch(e){note(e.message)}finally{busy=false;controls()}}
async function publish(next,selected){busy=true;controls();try{const d=await request({sha,teams:next});rows=d.teams;sha=d.sha;index=selected;render();note("Đã lưu GitHub. Website cập nhật sau khi triển khai.")}catch(e){note(e.message)}finally{busy=false;controls()}}
list.addEventListener("change",()=>{index=Number(list.value);render()});$("team-new").addEventListener("click",()=>{index=-1;render();$("team-name").focus()});$("team-reload").addEventListener("click",reload);$("team-delete").addEventListener("click",()=>{if(index>=0&&confirm("Xóa đội "+rows[index].name+" khỏi danh sách đề xuất?"))publish(rows.filter((_,i)=>i!==index),rows.length>1?0:-1)});form.addEventListener("submit",e=>{e.preventDefault();const members=selects.map(s=>s.value);if(new Set(members).size!==6||members.some(x=>!x)){note("Chọn đủ sáu tướng khác nhau.");return}const row={id:index<0?crypto.randomUUID():rows[index].id,name:$("team-name").value.trim(),mode:$("team-mode").value,members,reason:$("team-reason").value.trim(),weakness:$("team-weakness").value.trim()};const next=[...rows],i=index<0?next.length:index;next[i]=row;publish(next,i)});reload()})();`;
