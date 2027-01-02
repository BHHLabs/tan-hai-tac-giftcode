import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import worker from "../cloudflare/admin-worker.mjs";
const pwa=fs.readFileSync(new URL("../pwa.js",import.meta.url),"utf8");
const code=pwa.slice(pwa.indexOf("function petals("),pwa.indexOf("function readWelcome("));
const day="2027-01-02", config={petalsEnabled:true,banner:{enabled:true,startDate:"2027-01-01",endDate:"2027-01-03"}};
test("seasonal controls: legacy mixed, independent theme, schedule, render changes and reduced motion",()=>{
 let nodes=[],motion=false,daily=day;const hero={hidden:true};const root={dataset:{}};
 const fake=(tag)=>({tag,dataset:{},attrs:{},children:[],style:{setProperty(){}},append(n){this.children.push(n)},setAttribute(k,v){this.attrs[k]=v},remove(){nodes=nodes.filter(n=>n!==this)}});
 const document={documentElement:root,getElementById:id=>nodes.find(n=>n.id===id),querySelectorAll:()=>[hero],createElement:fake,createElementNS:(_,tag)=>fake(tag),body:{append(n){nodes.push(n)}}};
 const window={matchMedia:q=>q.includes("reduced-motion")?{get matches(){return motion}}:{matches:false}};
 const h=vm.runInNewContext(code+'\n({seasonActive,seasonType,activeTheme,render(x){seasonConfig=x;renderSeason()}})',{window,document,localDay:()=>daily,setTimeout(){},clearTimeout(){}});
 assert.equal(h.seasonType(config),"mixed");h.render(config);
 assert.equal(nodes.length,1);assert.equal(nodes[0].children[0].children[0].children[0].attrs.fill,"#ffd348");assert.equal(nodes[0].children[1].children[0].children[0].attrs.fill,"#f48db6");
 h.render({...config,petalsType:"dao",seasonTheme:"tet",fireworksEnabled:false});assert.equal(nodes.length,1);assert.equal(nodes[0].dataset.effect,"dao");assert.ok(nodes[0].children.every(f=>f.children[0].children[0].attrs.fill==="#f48db6"));assert.equal(hero.hidden,true);assert.equal(root.dataset.eventTheme,"tet");
 h.render({...config,petalsType:"mai"});assert.ok(nodes[0].children.every(f=>f.children[0].children[0].attrs.fill==="#ffd348"));
 h.render({...config,petalsType:"snow"});assert.equal(nodes[0].children[0].children[0].children.length,6);assert.equal(nodes[0].children[0].children[0].children[0].tag,"path");
 h.render({...config,petalsType:"off"});assert.equal(nodes.length,0);assert.equal(hero.hidden,false);
 h.render({...config,petalsEnabled:false,seasonTheme:"christmas"});assert.equal(nodes.length,0);assert.equal(root.dataset.eventTheme,"christmas");motion=true;h.render({...config,seasonTheme:"mid-autumn"});assert.equal(hero.hidden,true);assert.equal(nodes.length,0);assert.equal(root.dataset.eventTheme,"mid-autumn");
 motion=false;daily="2027-01-04";h.render({...config,seasonTheme:"halloween"});assert.equal(nodes.length,0);assert.equal(hero.hidden,true);assert.equal(root.dataset.eventTheme,"default");
 h.render({...config,seasonSchedule:"always",seasonTheme:"halloween",petalsType:"mai"});assert.equal(nodes.length,1);assert.equal(root.dataset.eventTheme,"halloween");assert.equal(hero.hidden,false);
 h.render({seasonSchedule:"always",seasonTheme:"tet",petalsEnabled:false});assert.equal(nodes.length,0);assert.equal(root.dataset.eventTheme,"tet");
 for(const theme of ["new-year","valentine","women-day","reunification","labor-day","children-day","national-day","vn-women-day","teachers-day","hung-kings","doan-ngo","vu-lan"]) {h.render({seasonSchedule:"always",seasonTheme:theme,petalsEnabled:false});assert.equal(root.dataset.eventTheme,theme);assert.equal(nodes.length,0);h.render({...config,seasonTheme:theme});assert.equal(root.dataset.eventTheme,"default");}
 h.render({seasonSchedule:"event",seasonTheme:"tet",petalsEnabled:true});assert.equal(nodes.length,0);assert.equal(root.dataset.eventTheme,"default");
});
test("Welcome API new controls: schema, auth, CSRF, SHA and legacy writes preserve new fields",async()=>{
 const env={ADMIN_PASSWORD:"dummy-password-for-tests-only",GITHUB_TOKEN:"fixture-only"};
 const headers={Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64"),Origin:"https://local.test","X-BHH-Admin":"1","Content-Type":"application/json"};
 const sha="a".repeat(40);let current=JSON.parse(fs.readFileSync(new URL("../welcome.json",import.meta.url),"utf8")),writes=0;
 for(const k of ["petalsType","fireworksEnabled","seasonTheme","seasonSchedule"])delete current[k];
 const original=current.contacts.zaloGroup,origFetch=globalThis.fetch;
 globalThis.fetch=async(url,opts={})=>{assert.match(String(url),/\/contents\/welcome\.json/);if(opts.method==="PUT"){writes++;current=JSON.parse(Buffer.from(JSON.parse(opts.body).content,"base64"));return Response.json({content:{sha:"b".repeat(40)},commit:{sha:"c".repeat(40)}})}return Response.json({encoding:"base64",content:Buffer.from(JSON.stringify(current)).toString("base64"),sha})};
 const put=(config,h=headers,s=sha)=>worker.fetch(new Request("https://local.test/api/welcome",{method:"PUT",headers:h,body:JSON.stringify({config,sha:s})}),env);
 try{
  const html=await(await worker.fetch(new Request("https://local.test/",{headers}),env)).text();for(const id of ["petals-type","season-theme","fireworks-enabled","season-schedule"])assert.match(html,new RegExp('id="'+id+'"'));
  const js=await(await worker.fetch(new Request("https://local.test/admin.js",{headers}),env)).text();assert.doesNotThrow(()=>new vm.Script(js));
  const base=await(await worker.fetch(new Request("https://local.test/api/welcome",{headers}),env)).json();assert.equal(base.config.petalsType,"mixed");assert.equal(base.config.seasonTheme,"default");assert.equal(base.config.fireworksEnabled,true);assert.equal(base.config.seasonSchedule,"event");
  const cfg={...base.config,petalsType:"dao",seasonTheme:"tet",fireworksEnabled:false,seasonSchedule:"always"};
  assert.equal((await put(cfg,{...headers,Authorization:""})).status,401);
  assert.equal((await put(cfg,{...headers,Origin:"https://wrong.invalid"})).status,403);
  assert.equal((await put(cfg,headers,"f".repeat(40))).status,409);
  for(const bad of [{petalsType:"bad"},{fireworksEnabled:1},{seasonTheme:"bad"},{seasonSchedule:"bad"}])assert.equal((await put({...cfg,...bad})).status,400);
  assert.equal(writes,0);assert.equal((await put(cfg)).status,200);assert.equal(current.contacts.zaloGroup,original);assert.equal(current.petalsType,"dao");
  const old={...current};for(const k of ["petalsType","fireworksEnabled","seasonTheme","seasonSchedule"])delete old[k];assert.equal((await put(old)).status,200);
  assert.equal(current.seasonTheme,"tet");assert.equal(current.fireworksEnabled,false);assert.equal(current.petalsType,"dao");assert.equal(current.seasonSchedule,"always");
  for(const theme of ["new-year","valentine","women-day","reunification","labor-day","children-day","national-day","vn-women-day","teachers-day","hung-kings","doan-ngo","vu-lan"]){assert.equal((await put({...current,seasonTheme:theme})).status,200);assert.equal(current.seasonTheme,theme);assert.equal(current.contacts.zaloGroup,original)}
 }finally{globalThis.fetch=origFetch}
});
