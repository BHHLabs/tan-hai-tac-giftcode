import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import worker from "../cloudflare/admin-worker.mjs";
const pwa=fs.readFileSync(new URL("../pwa.js",import.meta.url),"utf8");
const a=pwa.indexOf("function groupLink("),b=pwa.indexOf("function setSeasonConfig(",a);
const c=pwa.indexOf("function safeLink("),d=pwa.indexOf("function contactLinks(",c);
test("Community links accept only group URLs; hide/remove href on blank and preserve fallback when old config lacks keys",()=>{
 const node=(group,href,hidden=false)=>({dataset:{bhhGroup:group},href,hidden,removeAttribute(k){delete this[k]}});
 const z=node("zaloGroup","https://zalo.me/g/old"),f=node("facebookGroup",undefined,true);
 const h=vm.runInNewContext(pwa.slice(c,d)+pwa.slice(a,b)+"\n({groupLink,renderCommunityGroups})",{URL,document:{querySelectorAll:()=>[z,f]}});
 h.renderCommunityGroups({zalo:"https://zalo.me/user"});assert.equal(z.href,"https://zalo.me/g/old");
 h.renderCommunityGroups({zaloGroup:"https://zalo.me/g/new",facebookGroup:"https://www.facebook.com/groups/123"});
 assert.equal(z.href,"https://zalo.me/g/new");assert.equal(f.hidden,false);
 h.renderCommunityGroups({zaloGroup:"",facebookGroup:"https://evil.invalid/groups/123"});assert.equal(z.hidden,true);assert.equal(z.href,undefined);assert.equal(f.hidden,true);
 assert.equal(h.groupLink("facebookGroup","https://www.facebook.com/share/g/abc/"),"https://www.facebook.com/share/g/abc/");
 assert.equal(h.groupLink("zaloGroup","https://zalo.me/personal"),null)
});
test("Welcome Admin reads old config and saves separate validated community groups; guards auth, origin and stale SHA",async()=>{
 const env={ADMIN_PASSWORD:"dummy-password-for-tests-only",GITHUB_TOKEN:"fixture-only"};
 const headers={Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64"),Origin:"https://local.test","X-BHH-Admin":"1","Content-Type":"application/json"};
 const sha="a".repeat(40);let current=JSON.parse(fs.readFileSync(new URL("../welcome.json",import.meta.url),"utf8")),writes=0;const personal=current.contacts.zalo;delete current.contacts.zaloGroup;delete current.contacts.facebookGroup;
 const orig=globalThis.fetch;globalThis.fetch=async(url,opts={})=>{
  assert.match(String(url),/\/contents\/welcome\.json/);
  if(opts.method==="PUT"){writes++;current=JSON.parse(Buffer.from(JSON.parse(opts.body).content,"base64"));return Response.json({content:{sha:"b".repeat(40)},commit:{sha:"c".repeat(40)}})}
  return Response.json({encoding:"base64",content:Buffer.from(JSON.stringify(current)).toString("base64"),sha})
 };
 const put=(config,h=headers,s=sha)=>worker.fetch(new Request("https://local.test/api/welcome",{method:"PUT",headers:h,body:JSON.stringify({config,sha:s})}),env);
 try{
  const base=await (await worker.fetch(new Request("https://local.test/api/welcome",{headers}),env)).json();
  assert.equal(base.config.contacts.zaloGroup,"");assert.equal(base.config.contacts.facebookGroup,"");
  const config={...base.config,contacts:{...base.config.contacts,zaloGroup:"https://zalo.me/g/abc",facebookGroup:"https://www.facebook.com/groups/123/"}};
  assert.equal((await put(config,{...headers,Authorization:""})).status,401);
  assert.equal((await put(config,{...headers,Origin:"https://foreign.test"})).status,403);
  assert.equal((await put(config,headers,"f".repeat(40))).status,409);
  assert.equal((await put({...config,contacts:{...config.contacts,zaloGroup:"https://zalo.me/personal"}})).status,400);
  assert.equal((await put({...config,contacts:{...config.contacts,facebookGroup:"https://facebook.com/profile.php?id=1"}})).status,400);
  assert.equal(writes,0);assert.equal((await put(config)).status,200);assert.equal(writes,1);assert.equal(current.contacts.zalo,personal);assert.equal(current.contacts.facebookGroup,"https://www.facebook.com/groups/123/");
  const updated={...current,contacts:{...current.contacts,zaloGroup:"",facebookGroup:""}};assert.equal((await put(updated)).status,200);assert.equal(current.contacts.zaloGroup,"");assert.equal(current.contacts.zalo,personal)
 }finally{globalThis.fetch=orig}
});
