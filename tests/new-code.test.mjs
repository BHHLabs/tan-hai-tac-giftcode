import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import worker from "../cloudflare/admin-worker.mjs";

const src=fs.readFileSync(new URL("../app.js",import.meta.url),"utf-8");
const pwa=fs.readFileSync(new URL("../pwa.js",import.meta.url),"utf-8");
const isNew=vm.runInNewContext(src.slice(src.indexOf("const NEW_WINDOW="),src.indexOf("const activeAt="))+"\nisNewCode");
const newMessage=vm.runInNewContext(pwa.slice(pwa.indexOf("const noticeDefaults="),pwa.indexOf(" function noticeValidDay("))+"\n(codes)=>formatNotice(codes.length===1?noticeDefaults.automatic.single:noticeDefaults.automatic.multi,codes)");
const t=Date.parse("2026-12-30T21:13:01.000Z");
test("NEW is shown for 48h only, no retroactive dates",()=>{
 const x={addedAt:new Date(t).toISOString()};
 assert.equal(isNew(x,t-1),false);assert.equal(isNew(x,t),true);assert.equal(isNew(x,t+172800000-1),true);
 assert.equal(isNew(x,t+172800000),false);assert.equal(isNew({},t),false);assert.equal(isNew({addedAt:"invalid"},t),false);assert.equal(isNew({...x,newBadgeAt:null},t),false);assert.equal(isNew({newBadgeAt:new Date(t).toISOString()},t),true);assert.equal(isNew({newBadgeAt:new Date(t).toISOString()},t+172800000),false);
});
test("Notification generic single and multiple codes",()=>{
 assert.match(newMessage(["ANY_OTHER"]),/Mã ANY_OTHER vừa xuất hiện/);
 assert.doesNotMatch(newMessage(["ANY_OTHER"]),/CUNGNHAURAKHOI/);
 assert.match(newMessage(["A","B","C","D","E"]),/Có 5 mã mới: A, B, C, D và 1 mã nữa/);
});
test("Refresh does not notify known or already expired codes",async()=>{
 let stored=JSON.stringify(["OLD","EXPIRED"]),signals=[];
 const compare=vm.runInNewContext(pwa.slice(pwa.indexOf(" async function compare("),pwa.indexOf("\n const reminderKey"))+"\ncompare",{
   enabled:()=>true,read:()=>stored,write:(_,v)=>(stored=v,true),seenKey:"x",signal:async a=>signals.push([...a])
 });
 await compare(["OLD","NEW"],[{code:"OLD"},{code:"NEW"},{code:"EXPIRED"}]);
 await compare(["OLD","NEW","EXPIRED"],[{code:"OLD"},{code:"NEW"},{code:"EXPIRED"}]);
 await compare(["RENAMED","FRESH"],[{code:"RENAMED",suppressNewNotice:true},{code:"FRESH"}]);assert.equal(signals.length,2);assert.equal(signals[0].join(","),"NEW");assert.equal(signals[1].join(","),"FRESH");assert.ok(JSON.parse(stored).includes("RENAMED"));
});
test("Admin stamps first publication on server, preserves old timestamps and rejects stale writes",async()=>{
 const old=[{code:"OLD",expiresAt:null},{code:"RECENT",expiresAt:null,addedAt:new Date(t).toISOString()}];
 const SHA="a".repeat(40);let saved=null;const originalFetch=globalThis.fetch;
 globalThis.fetch=async (url,opts={})=>{
  assert.match(String(url),/api.github.com\/repos\/BHHLabs\/tan-hai-tac-giftcode\/contents\/giftcodes.json/);
  if(opts.method==="PUT"){saved=JSON.parse(Buffer.from(JSON.parse(opts.body).content,"base64").toString("utf8"));return Response.json({content:{sha:"b".repeat(40)},commit:{sha:"c".repeat(40)}})}
  return Response.json({encoding:"base64",content:Buffer.from(JSON.stringify(old)).toString("base64"),sha:SHA});
 };
 const env={ADMIN_PASSWORD:"dummy-password-for-tests-only",GITHUB_TOKEN:"fixture-only"};
 const headers={Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64"),Origin:"https://local.test","X-BHH-Admin":"1","Content-Type":"application/json"};
 const payload={sha:SHA,rows:[{...old[0],rewards:["A"],addedAt:new Date(t).toISOString()},{...old[1],rewards:["B"]},{code:"FRESH",expiresAt:null,addedAt:new Date(t).toISOString()}]};
 const req=body=>new Request("https://local.test/api/codes",{method:"PUT",headers,body:JSON.stringify(body)});
 try{
  const bad=await worker.fetch(req({...payload,sha:"d".repeat(40)}),env);assert.equal(bad.status,409);assert.equal(saved,null);
  const a=await worker.fetch(req(payload),env);assert.equal(a.status,200);
  const res=await a.json();assert.deepEqual(res.rows,saved);
  assert.equal(saved[0].addedAt,undefined);assert.equal(saved[0].suppressNewNotice,true);assert.equal(saved[1].addedAt,old[1].addedAt);assert.equal(saved[1].suppressNewNotice,true);
  assert.ok(Math.abs(Date.now()-Date.parse(saved[2].addedAt))<5000);
  const read=await worker.fetch(new Request("https://local.test/api/codes",{headers}),env);assert.equal(read.status,200);
 }finally{globalThis.fetch=originalFetch}
});
test("Current giftcode file keeps unique code names and canonical publication times",()=>{
 const rows=JSON.parse(fs.readFileSync(new URL("../giftcodes.json",import.meta.url)));
 assert.ok(Array.isArray(rows));
 assert.equal(new Set(rows.map(x=>x.code)).size,rows.length);
 for(const row of rows)if(row.addedAt!==undefined)assert.equal(new Date(Date.parse(row.addedAt)).toISOString(),row.addedAt);
});

test("Admin preserves renamed code identity, allows NEW toggle independent of notifications, and protects stale drafts",async()=>{
 const old=[{code:"MixedCase",expiresAt:null},{code:"RECENT",expiresAt:null,addedAt:new Date(t).toISOString()},{code:"KEEP",expiresAt:null}];
 const SHA="a".repeat(40);let saved=null,writes=0;const originalFetch=globalThis.fetch;
 globalThis.fetch=async (url,opts={})=>{
  assert.match(String(url),/api.github.com\/repos\/BHHLabs\/tan-hai-tac-giftcode\/contents\/giftcodes.json/);
  if(opts.method==="PUT"){writes++;saved=JSON.parse(Buffer.from(JSON.parse(opts.body).content,"base64").toString("utf8"));return Response.json({content:{sha:"b".repeat(40)},commit:{sha:"c".repeat(40)}})}
  return Response.json({encoding:"base64",content:Buffer.from(JSON.stringify(old)).toString("base64"),sha:SHA});
 };
 const env={ADMIN_PASSWORD:"dummy-password-for-tests-only",GITHUB_TOKEN:"fixture-only"};
 const headers={Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64"),Origin:"https://local.test","X-BHH-Admin":"1","Content-Type":"application/json"};
 const send=body=>worker.fetch(new Request("https://local.test/api/codes",{method:"PUT",headers,body:JSON.stringify(body)}),env);
 const rows=[{...old[0],code:"MIXEDCASE",rewards:["100 coins"]},{...old[1]},{...old[2]},{code:"GENUINE_NEW",expiresAt:null}];
 try{
  assert.equal((await send({sha:SHA,rows})).status,400);
  assert.equal((await send({sha:SHA,rows,origins:["MixedCase","MixedCase","KEEP",null],badgePrefs:[null,null,true,false]})).status,400);
  assert.equal((await send({sha:SHA,rows,origins:["MixedCase","RECENT","KEEP",null],badgePrefs:[null,null,"true",false]})).status,400);
  assert.equal(writes,0);
  const res=await send({sha:SHA,rows,origins:["MixedCase","RECENT","KEEP",null],badgePrefs:[null,false,true,false]});
  assert.equal(res.status,200);assert.equal(writes,1);assert.equal(saved[0].code,"MIXEDCASE");assert.equal(saved[0].addedAt,undefined);assert.equal(saved[0].suppressNewNotice,true);
  assert.equal(saved[1].addedAt,old[1].addedAt);assert.equal(saved[1].newBadgeAt,null);assert.equal(saved[1].suppressNewNotice,true);
  assert.equal(saved[2].addedAt,undefined);assert.equal(saved[2].suppressNewNotice,true);assert.ok(Math.abs(Date.now()-Date.parse(saved[2].newBadgeAt))<5000);assert.equal(isNew(saved[2],Date.now()),true);
  assert.equal(saved[3].suppressNewNotice,undefined);assert.ok(Math.abs(Date.now()-Date.parse(saved[3].addedAt))<5000);assert.equal(saved[3].newBadgeAt,null);assert.equal(isNew(saved[3],Date.now()),false);
 }finally{globalThis.fetch=originalFetch}
});

test("Admin editor checkbox and rename submit preserve original code identity",async()=>{
 const env={ADMIN_PASSWORD:"dummy-password-for-tests-only"};const res=await worker.fetch(new Request("https://local.test/admin.js",{headers:{Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64")}}),env);assert.equal(res.status,200);
 const code=await res.text(),start=code.indexOf('(()=>{const $=id=>document.getElementById(id),form=$("editor")'),end=code.indexOf("\n;(()=>{",start);assert.ok(start>=0&&end>start);
 class Node{constructor(){this.children=[];this.listeners={};this.value="";this.disabled=false;this.checked=false}
  append(...x){this.children.push(...x)}replaceChildren(){this.children=[]}addEventListener(n,fn){this.listeners[n]=fn}setAttribute(){}focus(){}reset(){}setCustomValidity(){}reportValidity(){}}
 const ids=["editor","code","kind","date","rewards","list","search","new-badge","status","date-error","bulk-count","apply","cancel","publish","export","copy","count","reload","publish-info","bulk-edit-form","bulk-rewards-enable","bulk-rewards-value","bulk-kind-enable","bulk-kind-value","bulk-date-value","bulk-new-enable","bulk-new-value","bulk-edit-apply","select-visible","clear-selection","selected-count","bulk-edit-status","group-form","group-name","group-create","admin-group-filter","code-group","bulk-group-enable","bulk-group-value","group-reload","group-status","group-delete","group-delete-select"];
 const nodes=Object.fromEntries(ids.map(id=>[id,new Node()]));
 const rows=[{code:"oldCode",kind:"starter",expiresAt:null},{code:"SECOND",expiresAt:"2027-01-03T00:00:00+07:00",rewards:["old gift"]},{code:"THIRD",expiresAt:null,rewards:["untouched"]}];let posted,categoryList=[],groupId="01234567-89ab-4def-8123-456789abcdef";
 const mockFetch=async(path,opts)=>{if(path==="/api/code-groups"){if(opts?.method==="DELETE"){assert.equal(JSON.parse(opts.body).id,groupId);const cleared=posted.rows.map(r=>{const x={...r};delete x.groupId;return x});categoryList=[];return Response.json({groups:[],sha:"e".repeat(40),codeSha:"f".repeat(40),rows:cleared,removedCount:2,writeReady:true})}if(opts?.method==="PUT"){assert.equal(JSON.parse(opts.body).name,"VIP10");categoryList=[{id:groupId,name:"VIP10"}];return Response.json({groups:categoryList,sha:"d".repeat(40),writeReady:true,created:groupId})}return Response.json({groups:categoryList,sha:"c".repeat(40),writeReady:true})}assert.equal(path,"/api/codes");if(opts?.method==="PUT"){posted=JSON.parse(opts.body);return Response.json({rows:posted.rows,sha:"b".repeat(40),commit:"c".repeat(40)})}return Response.json({rows,sha:"a".repeat(40),writeReady:true})};
 vm.runInNewContext(code.slice(start,end),{document:{getElementById:id=>nodes[id],createElement:()=>new Node()},window:{addEventListener(){}},confirm:()=>true,fetch:mockFetch});
 await new Promise(r=>setTimeout(r,15));nodes["group-name"].value="VIP10";await nodes["group-form"].listeners.submit({preventDefault(){}});assert.equal(nodes["code-group"].value,groupId);const edit=nodes.list.children[0].children[1].children[0];edit.onclick();assert.equal(nodes["new-badge"].checked,false);nodes.code.value="OLDCODE";nodes["new-badge"].checked=true;nodes.editor.listeners.submit({preventDefault(){}});
 assert.equal(nodes.publish.disabled,false);await nodes.publish.listeners.click();
 assert.deepEqual(posted.origins,["oldCode","SECOND","THIRD"]);assert.deepEqual(posted.badgePrefs,[true,null,null]);assert.equal(posted.rows[0].code,"OLDCODE");
 const check=i=>nodes.list.children[i].children[0].children[0].children[0];for(const i of [0,1]){const b=check(i);b.checked=true;b.listeners.change()}
 assert.match(nodes["selected-count"].textContent,/2 mã/);nodes["bulk-rewards-enable"].checked=true;nodes["bulk-rewards-value"].value="Kim Cương ×100\nBeli ×5000";nodes["bulk-rewards-enable"].listeners.change();nodes["bulk-group-enable"].checked=true;nodes["bulk-group-value"].value=groupId;nodes["bulk-group-enable"].listeners.change();assert.equal(nodes["bulk-edit-apply"].disabled,false);nodes["bulk-edit-form"].listeners.submit({preventDefault(){}});await nodes.publish.listeners.click();
 assert.deepEqual(posted.rows[0].rewards,["Kim Cương ×100","Beli ×5000"]);assert.deepEqual(posted.rows[1].rewards,posted.rows[0].rewards);assert.equal(posted.rows[0].groupId,groupId);assert.equal(posted.rows[1].groupId,groupId);assert.equal(posted.rows[2].groupId,undefined);assert.deepEqual(posted.rows[2].rewards,["untouched"]);assert.equal(posted.rows[0].kind,"starter");assert.equal(posted.rows[1].expiresAt,"2027-01-03T00:00:00+07:00");
 nodes["group-delete-select"].value=groupId;nodes["group-delete-select"].listeners.change();assert.equal(nodes["group-delete"].disabled,false);await nodes["group-delete"].listeners.click();assert.match(nodes["group-status"].textContent,/2 mã được chuyển về Chưa phân mục/);assert.equal(nodes.list.children.length,3);
});
