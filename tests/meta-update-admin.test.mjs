import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import worker from "../cloudflare/admin-worker.mjs";
import {parseCatalog,compareCatalog,validateRequest,META_UPDATE_CLIENT,checkCatalogs} from "../cloudflare/meta-update-admin.mjs";
const read=p=>JSON.parse(fs.readFileSync(new URL("../"+p,import.meta.url),"utf8"));
const sha="a".repeat(40),base={id:null,requestedAt:null,startedAt:null,completedAt:null,status:"idle",summary:""};
const card=(category,slug,name,rarity)=>`<article class="character-card searchable-card" data-rarity="${rarity}"><a href="/tan-hai-tac-dai-chien/${category}/${slug}" class="character-card-link" aria-label="${name}">X</a></article>`;
test("catalog parses only current game and S/SS/SSS; detects additions without deleting missing records",()=>{
 const s=card("characters","garp","Garp","sss")+card("characters","new-ss","New SS","ss")+card("characters","old-a","Old A","a");
 const source=parseCatalog(s,"characters"),meta={entries:[{name:"Garp",source:"https://guragon.com/tan-hai-tac-dai-chien/characters/garp",rarity:"SSS"},{name:"Missing",source:"https://guragon.com/tan-hai-tac-dai-chien/characters/missing",rarity:"SSS"}]};
 const r=compareCatalog("characters",source,meta,{items:[]});assert.equal(r.sourceCount,3);assert.equal(r.eligibleCount,2);assert.deepEqual(r.added.map(x=>x.id),["new-ss"]);assert.deepEqual(r.missing.map(x=>x.id),["missing"]);
 assert.throws(()=>parseCatalog(s+s,"characters"));assert.throws(()=>parseCatalog("<html>error</html>","characters"));assert.throws(()=>parseCatalog(s.replace("/tan-hai-tac-dai-chien/","/ocean-saga/"),"characters"));
 assert.throws(()=>validateRequest({...base,status:"queued"}));assert.doesNotThrow(()=>new Function(META_UPDATE_CLIENT));
});
test("Admin checks auth, CSRF, SHA and queues one request without altering the catalog",async()=>{
 const env={ADMIN_PASSWORD:"test-admin-password-long-enough",GITHUB_TOKEN:"fixture"};
 const headers={Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64"),Origin:"https://local.test","X-BHH-Admin":"1","Content-Type":"application/json"};
 const orig=globalThis.fetch;let current=base,currentSha=sha,writes=0;
 globalThis.fetch=async(url,opts={})=>{
  assert.match(String(url),/\/contents\/meta-update-request\.json/);
  if(opts.method==="PUT"){writes++;const b=JSON.parse(opts.body);assert.equal(b.sha,currentSha);assert.equal(b.branch,"main");current=JSON.parse(Buffer.from(b.content,"base64"));currentSha="b".repeat(40);return Response.json({content:{sha:currentSha}})}
  return Response.json({sha:currentSha,content:Buffer.from(JSON.stringify(current)).toString("base64")})
 };
 const req=(path,body,h=headers)=>worker.fetch(new Request("https://local.test"+path,{method:body?"POST":"GET",headers:h,...(body?{body:JSON.stringify(body)}:{})}),env);
 try{
  assert.equal((await req("/meta-update",null,{})).status,401);
  assert.equal((await req("/api/meta-update",null,{})).status,401);
  const page=await req("/meta-update");assert.equal(page.status,200);assert.match(await page.text(),/Kiểm tra ngay/);
  const home=await req("/");assert.match(await home.text(),/href="\/meta-update"/);
  assert.equal((await req("/api/meta-update",{sha},{...headers,Origin:"https://evil.test"})).status,403);
  assert.equal((await req("/api/meta-update",{sha:"f".repeat(40)})).status,409);
  assert.equal(writes,0);
  const saved=await req("/api/meta-update",{sha});assert.equal(saved.status,200);let data=await saved.json();assert.equal(data.state.status,"queued");validateRequest(data.state);
  assert.equal((await req("/api/meta-update",{sha:data.sha})).status,409);assert.equal(writes,1);
  const get=await req("/api/meta-update");assert.equal((await get.json()).state.id,data.state.id);
 }finally{globalThis.fetch=orig}
});
test("partial source failures are explicit and no writes occur during catalog checks",async()=>{
 const orig=globalThis.fetch;let writes=0;
 globalThis.fetch=async(url,opts={})=>{
  if(opts.method==="PUT")writes++;
  const target=String(url);
  if(target.includes("api.github.com")){
   const data=target.includes("meta.json")?read("meta.json"):read("items.json");
   return Response.json({sha,content:Buffer.from(JSON.stringify(data)).toString("base64")})
  }
  if(target.endsWith("/equipment"))return new Response(card("equipment","equipment-1","Trainee Pants","blue 1★"),{headers:{"Content-Type":"text/html"}});
  return new Response("unavailable",{status:503});
 };
 try{
  const d=await checkCatalogs({GITHUB_TOKEN:"test"});assert.equal(d.complete,false);assert.equal(d.rows.length,5);assert.equal(d.rows.filter(r=>r.error).length,4);assert.equal(d.rows.find(r=>r.category==="equipment").sourceCount,1);assert.equal(writes,0);
 }finally{globalThis.fetch=orig}
});
