import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import worker from "../cloudflare/admin-worker.mjs";
const src=fs.readFileSync(new URL("../app.js",import.meta.url),"utf8");
const helper=vm.runInNewContext(src.slice(src.indexOf("function normalizePublicGroups("),src.indexOf("function syncCategorySelect("))+"\n({normalizePublicGroups,displayCodeGroups})");
const groupId="01234567-89ab-4def-8123-456789abcdef",otherId="01234567-89ab-4def-8123-456789abcdee";
test("Group display keeps every code exactly once, preserves default groups and filters",()=>{
 const groups=helper.normalizePublicGroups({groups:[{id:groupId,name:"VIP10"},{id:otherId,name:"VIP11"}]});
 const rows=[{code:"A",groupId},{code:"B"},{code:"C",groupId},{code:"D",groupId:"unknown"}];
 const base=[["Giftcode tân thủ","starter",rows.slice(0,2)],["Giftcode có hạn","timed",rows.slice(2)]];
 const out=helper.displayCodeGroups(base,groups);
 assert.deepEqual(JSON.parse(JSON.stringify(out.map(g=>[g[0],g[2].map(r=>r.code)]))),[["VIP10",["A","C"]],["Giftcode tân thủ",["B"]],["Giftcode có hạn",["D"]]]);
 assert.equal(helper.displayCodeGroups(base,groups,groupId).length,1);assert.equal(helper.displayCodeGroups(base,groups,"").flatMap(g=>g[2]).length,2);
 assert.throws(()=>helper.normalizePublicGroups({groups:[{id:groupId,name:"VIP"},{id:groupId,name:"Duplicate"}]}));
});
test("Admin creates category separately; rejects duplicate, stale, malformed and unauthenticated updates",async()=>{
 const env={ADMIN_PASSWORD:"dummy-password-for-tests-only",GITHUB_TOKEN:"fixture-only"},heads={Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64"),Origin:"https://local.test","X-BHH-Admin":"1","Content-Type":"application/json"};
 const sha="a".repeat(40);let current={groups:[]},writes=0;const originalFetch=globalThis.fetch;globalThis.fetch=async(url,opts={})=>{
 assert.match(String(url),/\/contents\/giftcode-groups\.json/);
 if(opts.method==="PUT"){writes++;current=JSON.parse(Buffer.from(JSON.parse(opts.body).content,"base64"));return Response.json({content:{sha:"b".repeat(40)}})}
 return Response.json({encoding:"base64",content:Buffer.from(JSON.stringify(current)).toString("base64"),sha});
 };
 const req=(body,h=heads)=>new Request("https://local.test/api/code-groups",{method:"PUT",headers:h,body:JSON.stringify(body)});
 try{assert.equal((await worker.fetch(req({sha,name:"VIP10"},{...heads,Authorization:""}),env)).status,401);
 assert.equal((await worker.fetch(req({sha,name:"VIP10"},{...heads,Origin:"https://foreign.test"}),env)).status,403);
 assert.equal((await worker.fetch(req({sha:"c".repeat(40),name:"VIP10"}),env)).status,409);
 assert.equal((await worker.fetch(req({sha,name:"<script>"}),env)).status,400);
 const r=await worker.fetch(req({sha,name:" VIP10 "}),env);assert.equal(r.status,200);const d=await r.json();assert.equal(d.groups[0].name,"VIP10");assert.match(d.created,/^[0-9a-f-]{36}$/);assert.equal(writes,1);
 assert.equal((await worker.fetch(req({sha,name:"vip10"}),env)).status,400);assert.equal(writes,1);
 }finally{globalThis.fetch=originalFetch}
});
test("Assigning an existing code to a valid category suppresses NEW notice and preserves all other data",async()=>{
 const env={ADMIN_PASSWORD:"dummy-password-for-tests-only",GITHUB_TOKEN:"fixture-only"},headers={Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64"),Origin:"https://local.test","X-BHH-Admin":"1","Content-Type":"application/json"};
 const old=[{code:"EXISTING",expiresAt:null,kind:"starter",rewards:["A"]}],sha="a".repeat(40);
 let saved;const orig=globalThis.fetch;globalThis.fetch=async(url,opts={})=>{
 if(String(url).includes("giftcode-groups.json"))return Response.json({encoding:"base64",content:Buffer.from(JSON.stringify({groups:[{id:groupId,name:"VIP10"}]})).toString("base64"),sha});
 if(opts.method==="PUT"){saved=JSON.parse(Buffer.from(JSON.parse(opts.body).content,"base64"));return Response.json({content:{sha:"b".repeat(40)},commit:{sha:"c".repeat(40)}})}
 return Response.json({encoding:"base64",content:Buffer.from(JSON.stringify(old)).toString("base64"),sha});
 };
 const request=id=>new Request("https://local.test/api/codes",{method:"PUT",headers,body:JSON.stringify({sha,rows:[{...old[0],groupId:id}],origins:["EXISTING"],badgePrefs:[null]})});
 try{assert.equal((await worker.fetch(request(otherId),env)).status,400);assert.equal(saved,undefined);
 const r=await worker.fetch(request(groupId),env);assert.equal(r.status,200);assert.deepEqual(saved,[{...old[0],groupId,suppressNewNotice:true}]);}finally{globalThis.fetch=orig}
});
