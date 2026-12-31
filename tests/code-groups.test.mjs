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
 assert.deepEqual(JSON.parse(JSON.stringify(out.map(g=>[g[0],g[2].map(r=>r.code)]))),[["Giftcode tân thủ",["A","B"]],["Giftcode có hạn",["C","D"]]]);
 assert.deepEqual(JSON.parse(JSON.stringify(helper.displayCodeGroups(base,groups,groupId).map(g=>[g[0],g[2].map(r=>r.code)]))),[["VIP10",["A","C"]]]);assert.equal(helper.displayCodeGroups(base,groups,"").flatMap(g=>g[2]).length,2);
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
 const p=new URL(url).pathname.replace("/repos/BHHLabs/tan-hai-tac-giftcode","");
 if(p==="/contents/giftcode-groups.json")return Response.json({encoding:"base64",content:Buffer.from(JSON.stringify({groups:[{id:groupId,name:"VIP10"}]})).toString("base64"),sha});
 if(p==="/contents/giftcodes.json")return Response.json({encoding:"base64",content:Buffer.from(JSON.stringify(old)).toString("base64"),sha});
 if(p==="/git/ref/heads/main")return Response.json({object:{sha:"b".repeat(40)}});
 if(p==="/git/commits/"+"b".repeat(40))return Response.json({tree:{sha:"c".repeat(40)}});
 if(p==="/git/blobs"){saved=JSON.parse(Buffer.from(JSON.parse(opts.body).content,"base64"));return Response.json({sha:"d".repeat(40)})}
 if(p==="/git/trees"){assert.deepEqual(JSON.parse(opts.body).tree.map(x=>x.path),["giftcodes.json"]);return Response.json({sha:"e".repeat(40)})}
 if(p==="/git/commits")return Response.json({sha:"f".repeat(40)});
 if(p==="/git/refs/heads/main"){assert.equal(JSON.parse(opts.body).force,false);return Response.json({object:{sha:"f".repeat(40)}})}
 throw Error("unexpected "+p);
 };
 const request=id=>new Request("https://local.test/api/codes",{method:"PUT",headers,body:JSON.stringify({sha,rows:[{...old[0],groupId:id}],origins:["EXISTING"],badgePrefs:[null]})});
 try{assert.equal((await worker.fetch(request(otherId),env)).status,400);assert.equal(saved,undefined);
 const r=await worker.fetch(request(groupId),env);assert.equal(r.status,200);assert.deepEqual(saved,[{...old[0],groupId,suppressNewNotice:true}]);}finally{globalThis.fetch=orig}
});

test("Delete a populated category atomically, never delete codes or re-stamp NEW",async()=>{
 const env={ADMIN_PASSWORD:"dummy-password-for-tests-only",GITHUB_TOKEN:"fixture-only"},headers={Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64"),Origin:"https://local.test","X-BHH-Admin":"1","Content-Type":"application/json"};
 const gs="a".repeat(40),cs="b".repeat(40),head="c".repeat(40),emptyId="01234567-89ab-4def-8123-456789abcded",groups={groups:[{id:groupId,name:"VIP10"},{id:otherId,name:"VIP11"},{id:emptyId,name:"Empty"}]},rows=[{code:"OLD",expiresAt:null,groupId,kind:"starter",rewards:["A"],newBadgeAt:null},{code:"RECENT",expiresAt:null,groupId,addedAt:"2026-12-30T20:00:00.000Z"},{code:"KEEP",expiresAt:null,groupId:otherId}];
 const pending=new Map();let tree=[],patches=0,failPatch=false;const orig=globalThis.fetch;globalThis.fetch=async(url,opts={})=>{
 const u=new URL(url),p=u.pathname.replace("/repos/BHHLabs/tan-hai-tac-giftcode","");
 if(p==="/git/ref/heads/main")return Response.json({object:{sha:head}});
 if(p==="/contents/giftcode-groups.json"){assert.equal(u.searchParams.get("ref"),head);return Response.json({encoding:"base64",content:Buffer.from(JSON.stringify(groups)).toString("base64"),sha:gs})}
 if(p==="/contents/giftcodes.json"){assert.equal(u.searchParams.get("ref"),head);return Response.json({encoding:"base64",content:Buffer.from(JSON.stringify(rows)).toString("base64"),sha:cs})}
 if(p==="/git/commits/"+head)return Response.json({tree:{sha:"d".repeat(40)}});
 if(p==="/git/blobs"){const v=JSON.parse(opts.body),s=(pending.size+20).toString(16).padStart(40,"0");pending.set(s,JSON.parse(Buffer.from(v.content,"base64")));return Response.json({sha:s})}
 if(p==="/git/trees"){const x=JSON.parse(opts.body);assert.equal(x.base_tree,"d".repeat(40));tree=x.tree;return Response.json({sha:"e".repeat(40)})}
 if(p==="/git/commits"){assert.deepEqual(JSON.parse(opts.body).parents,[head]);return Response.json({sha:"f".repeat(40)})}
 if(p==="/git/refs/heads/main"){assert.equal(JSON.parse(opts.body).force,false);if(failPatch)return Response.json({}, {status:422});patches++;return Response.json({object:{sha:"f".repeat(40)}})}
 throw Error("unexpected "+p);
 };
 const req=(body,h=headers)=>new Request("https://local.test/api/code-groups",{method:"DELETE",headers:h,body:JSON.stringify(body)});
 try{
  assert.equal((await worker.fetch(req({sha:gs,codeSha:cs,id:groupId},{...headers,Authorization:""}),env)).status,401);
  assert.equal((await worker.fetch(req({sha:gs,codeSha:cs,id:groupId},{...headers,Origin:"https://foreign.test"}),env)).status,403);
  assert.equal((await worker.fetch(req({sha:gs,codeSha:"0".repeat(40),id:groupId}),env)).status,409);assert.equal(patches,0);
  failPatch=true;assert.equal((await worker.fetch(req({sha:gs,codeSha:cs,id:groupId}),env)).status,409);assert.equal(patches,0);
  failPatch=false;const r=await worker.fetch(req({sha:gs,codeSha:cs,id:groupId}),env);assert.equal(r.status,200);const x=await r.json();assert.equal(patches,1);assert.equal(x.removedCount,2);assert.equal(x.rows.length,3);assert.deepEqual(x.groups,[groups.groups[1],groups.groups[2]]);
  assert.equal(x.rows[0].groupId,undefined);assert.equal(x.rows[0].newBadgeAt,null);assert.equal(x.rows[0].suppressNewNotice,true);assert.deepEqual(x.rows[0].rewards,["A"]);
  assert.equal(x.rows[1].addedAt,rows[1].addedAt);assert.equal(x.rows[1].suppressNewNotice,true);assert.deepEqual(x.rows[2],rows[2]);
  assert.deepEqual(tree.map(x=>x.path).sort(),["giftcode-groups.json","giftcodes.json"]);assert.deepEqual(pending.get(tree.find(x=>x.path==="giftcodes.json").sha),x.rows);
 const empty=await worker.fetch(req({sha:gs,codeSha:cs,id:emptyId}),env);assert.equal(empty.status,200);const y=await empty.json();assert.equal(y.removedCount,0);assert.equal(y.codeSha,cs);assert.deepEqual(y.rows,rows);assert.deepEqual(tree.map(x=>x.path),["giftcode-groups.json"]);
 }finally{globalThis.fetch=orig}
});
