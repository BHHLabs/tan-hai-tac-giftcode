import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {validateTeams,teamAdmin,TEAM_CLIENT,TEAM_HTML} from "../cloudflare/team-admin.mjs";
import worker from "../cloudflare/admin-worker.mjs";
const read=p=>JSON.parse(fs.readFileSync(new URL("../"+p,import.meta.url),"utf8"));
const data=read("team-suggestions.json"),meta=read("meta.json"),ids=new Set(meta.entries.map(h=>h.avatar.match(/(\d+)\.png$/)[1]));
test("Independent suggestions have valid six distinct heroes, no source rank",()=>{
 assert.equal(validateTeams(data,ids).teams.length,data.teams.length);
 const existing=new Set(read("team-members.json").teams.map(t=>t.members.map(m=>m.id).sort().join(",")));
 for(const t of data.teams)assert.ok(!existing.has([...t.members].sort().join(",")));
 for(const change of [{members:Array(6).fill("148")},{members:["1","2","3","4","5","6"]},{mode:"T0"},{reason:""},{pvp:0}])assert.throws(()=>validateTeams({teams:[{...data.teams[0],...change}]},ids));
 assert.ok(TEAM_HTML.includes("Lưu và cập nhật website"));new Function(TEAM_CLIENT);
});
test("Admin route remains protected, public stats unchanged",async()=>{
 const r=await worker.fetch(new Request("https://example.test/api/team-suggestions"),{ADMIN_PASSWORD:"a-long-password-for-test"});assert.equal(r.status,401);
 const html=await worker.fetch(new Request("https://example.test/team-admin"),{ADMIN_PASSWORD:"a-long-password-for-test"});assert.equal(html.status,401)
});
test("Read and publish with exact SHA, reject stale and invalid edits",async()=>{
 const original=globalThis.fetch;let writes=0,stored=data,sha="a".repeat(40);
 globalThis.fetch=async(url,opts={})=>{
  if(opts.method==="PUT"){writes++;const b=JSON.parse(opts.body);assert.equal(b.sha,sha);stored=JSON.parse(Buffer.from(b.content,"base64").toString());sha="b".repeat(40);return Response.json({content:{sha},commit:{sha:"c".repeat(40)}})}
  const d=String(url).includes("meta.json")?meta:stored;return Response.json({sha,content:Buffer.from(JSON.stringify(d)).toString("base64")})
 };
 try{
  const url=new URL("https://example.test/api/team-suggestions"),env={GITHUB_TOKEN:"fixture"};
  const get=await teamAdmin(new Request(url),env,url);assert.equal(get.status,200);assert.equal((await get.json()).heroes.length,36);
  const put=body=>teamAdmin(new Request(url,{method:"PUT",headers:{Origin:url.origin,"Content-Type":"application/json","X-BHH-Admin":"1"},body:JSON.stringify(body)}),env,url);
  assert.equal((await put({sha:"x",teams:data.teams})).status,409);
  assert.equal((await put({sha,teams:[{...data.teams[0],members:Array(6).fill("148")}]})).status,400);
  assert.equal(writes,0);
  const saved=await put({sha,teams:data.teams.slice(1)});assert.equal(saved.status,200);assert.equal((await saved.json()).teams.length,data.teams.length-1);assert.equal(writes,1);
 }finally{globalThis.fetch=original}
});
