import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import worker from "../cloudflare/admin-worker.mjs";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
const pwa=read("pwa.js"),code=pwa.slice(pwa.indexOf("function petals("),pwa.indexOf("function readWelcome("));
const patterns={
 tet:["flower","flower","coin"],christmas:["snow","ornament","snow"],"mid-autumn":["lantern","moon","lantern"],halloween:["pumpkin","bat","star"],"new-year":["spark","confetti","star"],valentine:["heart","heart","rose"],"women-day":["tulip","flower","petal"],reunification:["flag","star","ribbon"],"labor-day":["gear","ribbon","star"],"children-day":["pinwheel","kite","balloon"],"national-day":["flag","star","spark"],"vn-women-day":["lotus","petal","rose"],"teachers-day":["book","leaf","flower"],"hung-kings":["rice","leaf","cloud"],"doan-ngo":["fruit","leaf","ricecake"],"vu-lan":["lotus","floating-lantern","petal"]
};
const cfg={petalsEnabled:true,seasonSchedule:"always",petalsType:"auto"};
test("Sixteen distinct event falling patterns actually render; auto follows active theme; mobile budget, reduced motion and manual overrides",()=>{
 let nodes=[],motion=false,mobile=false,daily="2027-01-02";
 const root={dataset:{}},hero={hidden:true},fake=tag=>({tag,dataset:{},attrs:{},children:[],style:{vars:{},setProperty(k,v){this.vars[k]=v}},append(n){this.children.push(n)},setAttribute(k,v){this.attrs[k]=v},remove(){nodes=nodes.filter(n=>n!==this)}});
 const document={documentElement:root,getElementById:id=>nodes.find(x=>x.id===id),querySelectorAll:()=>[hero],createElement:fake,createElementNS:(_,tag)=>fake(tag),body:{append(n){nodes.push(n)}}};
 const window={matchMedia:q=>({get matches(){return q.includes("reduced-motion")?motion:mobile}})};
 const h=vm.runInNewContext(code+'\n({seasonType,render(x){seasonConfig=x;renderSeason()}})',{window,document,localDay:()=>daily,setTimeout(){},clearTimeout(){}});
 for(const [theme,pattern] of Object.entries(patterns)){
  h.render({...cfg,seasonTheme:theme});assert.equal(root.dataset.eventTheme,theme);assert.equal(nodes.length,1);
  const layer=nodes[0];assert.equal(layer.dataset.effect,theme);assert.equal(layer.attrs["aria-hidden"],"true");assert.equal(layer.children.length,14);
  assert.deepEqual(layer.children.slice(0,3).map(x=>x.dataset.particle),pattern);
  for(const item of layer.children){assert.ok(item.children[0].children.length);assert.equal(item.children[0].attrs.viewBox,"0 0 40 40");assert.match(item.style.vars["--duration"],/s$/);if(item.dataset.particle==="flag")assert.ok(Math.abs(parseFloat(item.style.vars["--spin"]))<=25)}
  h.render({...cfg,seasonTheme:theme});assert.equal(nodes[0],layer);
  mobile=true;h.render({...cfg,seasonTheme:theme});assert.equal(nodes[0].children.length,8);assert.notEqual(nodes[0],layer);mobile=false;
 }
 h.render({...cfg,seasonTheme:"default"});assert.equal(nodes.length,0);
 h.render({...cfg,seasonTheme:"tet",petalsType:"valentine",fireworksEnabled:false});assert.equal(nodes[0].dataset.effect,"valentine");assert.equal(hero.hidden,true);assert.equal(root.dataset.eventTheme,"tet");
 motion=true;h.render({...cfg,seasonTheme:"tet"});assert.equal(nodes.length,0);assert.equal(hero.hidden,true);
 motion=false;h.render({...cfg,seasonTheme:"tet"});assert.equal(nodes[0].dataset.effect,"tet");
 h.render({...cfg,seasonTheme:"tet",petalsEnabled:false});assert.equal(nodes.length,0);
 h.render({...cfg,seasonTheme:"tet",petalsType:"off"});assert.equal(nodes.length,0);
 h.render({...cfg,seasonTheme:"tet",seasonSchedule:"event",event:{enabled:true,startDate:"2027-01-05",endDate:"2027-01-05"}});assert.equal(nodes.length,0);
 daily="2027-01-05";h.render({...cfg,seasonTheme:"tet",seasonSchedule:"event",event:{enabled:true,startDate:daily,endDate:daily}});assert.equal(nodes[0].dataset.effect,"tet");
 h.render({...cfg,seasonTheme:"unknown",petalsType:"unknown"});assert.equal(nodes[0].dataset.effect,"mixed");assert.equal(root.dataset.eventTheme,"default");
});
test("Admin supports every effect independently without changing unrelated settings; unknown enum rejected before writes",async t=>{
 const origin="https://local.test",env={ADMIN_PASSWORD:"fixture-secret-only-123456",GITHUB_TOKEN:"dummy-token"};
 const headers={Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64"),Origin:origin,"X-BHH-Admin":"1","Content-Type":"application/json"};
 let current=JSON.parse(read("welcome.json")),sha="a".repeat(40),writes=0;
 const old=globalThis.fetch;t.after(()=>globalThis.fetch=old);
 globalThis.fetch=async(url,opts={})=>{assert.match(String(url),/\/contents\/welcome\.json/);if(opts.method==="PUT"){const j=JSON.parse(opts.body);assert.equal(j.sha,sha);current=JSON.parse(Buffer.from(j.content,"base64"));sha=(++writes).toString(16).padStart(40,"0");return Response.json({content:{sha},commit:{sha:"b".repeat(40)}})}return Response.json({encoding:"base64",content:Buffer.from(JSON.stringify(current)).toString("base64"),sha})};
 const request=(p,options={})=>worker.fetch(new Request(origin+p,{headers,...options}),env);
 let html=await(await request("/")).text();const choices=html.match(/<select id="petals-type">([\s\S]*?)<\/select>/)?.[1]||"";for(const id of ["auto",...Object.keys(patterns)])assert.ok(choices.includes('value="'+id+'"'),id);
 const base=(await(await request("/api/welcome")).json()).config,keys=["petalsEnabled","petalsType","fireworksEnabled","seasonTheme","seasonSchedule"],part=Object.fromEntries(keys.map(k=>[k,base[k]]));
 const put=petalsType=>request("/api/welcome",{method:"PUT",body:JSON.stringify({section:"season",config:{...part,petalsType},sha})});
 assert.equal((await put("invalid-choice")).status,400);assert.equal(writes,0);
 for(const id of ["auto",...Object.keys(patterns),"mixed","mai","dao","snow","off"]){assert.equal((await put(id)).status,200,id);const latest=(await(await request("/api/welcome")).json()).config;assert.equal(latest.petalsType,id);for(const [k,v] of Object.entries(base))if(k!=="petalsType")assert.deepEqual(latest[k],v,k)}
 const js=await(await request("/admin.js")).text();assert.doesNotThrow(()=>new vm.Script(js));
});
