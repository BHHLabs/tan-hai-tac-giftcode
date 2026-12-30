import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import worker from "../cloudflare/admin-worker.mjs";

const src=fs.readFileSync(new URL("../app.js",import.meta.url),"utf-8");
const pwa=fs.readFileSync(new URL("../pwa.js",import.meta.url),"utf-8");
const isNew=vm.runInNewContext(src.slice(src.indexOf("const NEW_WINDOW="),src.indexOf("const activeAt="))+"\nisNewCode");
const newMessage=vm.runInNewContext(pwa.slice(pwa.indexOf(" function newMessage"),pwa.indexOf(" async function signal"))+"\nnewMessage");
const t=Date.parse("2026-12-30T21:13:01.000Z");
test("NEW is shown for 48h only, no retroactive dates",()=>{
 const x={addedAt:new Date(t).toISOString()};
 assert.equal(isNew(x,t-1),false);assert.equal(isNew(x,t),true);assert.equal(isNew(x,t+172800000-1),true);
 assert.equal(isNew(x,t+172800000),false);assert.equal(isNew({},t),false);assert.equal(isNew({addedAt:"invalid"},t),false);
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
 assert.equal(signals.length,1);assert.equal(signals[0].join(","),"NEW");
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
  assert.equal(saved[0].addedAt,undefined);assert.equal(saved[1].addedAt,old[1].addedAt);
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
