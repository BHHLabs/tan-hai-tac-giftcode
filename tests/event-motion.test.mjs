import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import worker from "../cloudflare/admin-worker.mjs";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
const js=read("pwa.js"),code=js.slice(js.indexOf("function petals("),js.indexOf("function readWelcome("));
test("Background and banner motion are independently enabled, gated by existing event dates and accessibility/data preferences, never depend on falling particles",()=>{
 const root={dataset:{}},document={documentElement:root,getElementById:()=>null,querySelectorAll:()=>[],hidden:false};
 let day="2027-01-02",reduce=false,contrast=false,forced=false;
 const navigator={connection:{saveData:false}},window={navigator,matchMedia:q=>({get matches(){return q.includes("reduced-motion")?reduce:q.includes("prefers-contrast")?contrast:q.includes("forced-colors")?forced:false}})};
 const h=vm.runInNewContext(code+'\n({render(x){seasonConfig=x;renderSeason()}})',{window,document,localDay:()=>day,setTimeout(){},clearTimeout(){}});
 const config={petalsEnabled:false,seasonTheme:"tet",seasonSchedule:"always"},expect=(a,b)=>{assert.equal(root.dataset.eventBackgroundMotion,a?"on":"off");assert.equal(root.dataset.eventBannerMotion,b?"on":"off");assert.equal(root.dataset.seasonEffects,"off")};
 h.render(config);expect(false,false);
 for(const backgroundMotion of [true,false])for(const bannerMotion of [true,false]){h.render({...config,backgroundMotion,bannerMotion});expect(backgroundMotion,bannerMotion)}
 const both={...config,backgroundMotion:true,bannerMotion:true};
 for(const theme of ["tet","christmas","mid-autumn","halloween","new-year","valentine","women-day","reunification","labor-day","children-day","national-day","vn-women-day","teachers-day","hung-kings","doan-ngo","vu-lan"]){h.render({...both,seasonTheme:theme});expect(true,true)}
 h.render({...both,seasonTheme:"default"});expect(false,false);h.render({...both,seasonTheme:"invalid"});expect(false,false);
 const timed={...both,seasonSchedule:"event",event:{enabled:true,startDate:"2027-01-01",endDate:"2027-01-02"}};h.render(timed);expect(true,true);day="2027-01-03";h.render(timed);expect(false,false);
 reduce=true;h.render(both);expect(false,false);reduce=false;contrast=true;h.render(both);expect(false,false);contrast=false;forced=true;h.render(both);expect(false,false);forced=false;
 navigator.connection.saveData=true;h.render(both);expect(false,false);navigator.connection.saveData=false;document.hidden=true;h.render(both);expect(false,false);document.hidden=false;h.render(both);expect(true,true);
 const css=read("style.css");assert.match(css,/data-event-background-motion=on\] body::before\{/);assert.match(css,/data-event-banner-motion=on\] :is\(\.hero,#item-catalogue \.catalogue-hero\)::after\{/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\),\(prefers-contrast:more\),\(forced-colors:active\)/);
 assert.match(css,/@keyframes bhh-event-ambient\{[^\n]*translate3d/);assert.match(css,/@keyframes bhh-event-banner-breath\{[^\n]*translate3d/);
 assert.doesNotMatch(css,/animation:[^}]*bhh-event[^}]*background-position/);
});
test("Authenticated season save validates new booleans, preserves welcome/wardrobe and existing motion with legacy payloads",async t=>{
 const origin="https://local.test",env={ADMIN_PASSWORD:"fixture-password-for-motion-testing",GITHUB_TOKEN:"fixture-only"},headers={Origin:origin,Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64"),"X-BHH-Admin":"1","Content-Type":"application/json"};
 let current=JSON.parse(read("welcome.json")),sha="a".repeat(40),writes=0;delete current.backgroundMotion;delete current.bannerMotion;
 const before=globalThis.fetch;t.after(()=>globalThis.fetch=before);
 globalThis.fetch=async(url,opts={})=>{assert.match(String(url),/\/contents\/welcome\.json/);if(opts.method==="PUT"){const j=JSON.parse(opts.body);assert.equal(j.sha,sha);current=JSON.parse(Buffer.from(j.content,"base64"));sha=(++writes).toString(16).padStart(40,"0");return Response.json({content:{sha},commit:{sha:"c".repeat(40)}})}return Response.json({encoding:"base64",content:Buffer.from(JSON.stringify(current)).toString("base64"),sha})};
 const req=(p,opts={})=>worker.fetch(new Request(origin+p,{headers,...opts}),env),get=async()=>(await(await req("/api/welcome")).json()).config;
 const put=(section,config,s=sha)=>req("/api/welcome",{method:"PUT",body:JSON.stringify({section,config,sha:s})});
 const original=await get(),keys=["petalsEnabled","petalsType","fireworksEnabled","seasonTheme","seasonSchedule"],season=Object.fromEntries(keys.map(k=>[k,original[k]])),welcome=Object.fromEntries(Object.entries(original).filter(([k])=>!keys.includes(k)&&!["backgroundMotion","bannerMotion"].includes(k)));
 assert.equal(original.backgroundMotion,false);assert.equal(original.bannerMotion,false);
 assert.equal((await put("season",{...season,backgroundMotion:1})).status,400);assert.equal((await put("season",{...season,bannerMotion:"false"})).status,400);assert.equal((await put("welcome",{...welcome,backgroundMotion:true})).status,400);assert.equal(writes,0);
 assert.equal((await put("season",{...season,backgroundMotion:true,bannerMotion:false})).status,200);assert.equal((await get()).backgroundMotion,true);assert.equal((await get()).bannerMotion,false);
 assert.equal((await put("season",{...season,bannerMotion:true})).status,200);let now=await get();assert.equal(now.backgroundMotion,true);assert.equal(now.bannerMotion,true);
 assert.equal((await put("season",season)).status,200);now=await get();assert.equal(now.backgroundMotion,true);assert.equal(now.bannerMotion,true);
 for(const [k,v] of Object.entries(welcome))assert.deepEqual(now[k],v,k);
 assert.equal((await put("welcome",{...welcome,title:"Tiếp tục"})).status,200);now=await get();assert.equal(now.title,"Tiếp tục");assert.equal(now.backgroundMotion,true);assert.equal(now.bannerMotion,true);
 assert.equal((await put(undefined,{...welcome,...season})).status,200);now=await get();assert.equal(now.backgroundMotion,true);assert.equal(now.bannerMotion,true);
 const html=await(await req("/")).text();assert.match(html,/id="background-motion" type="checkbox"/);assert.match(html,/id="banner-motion" type="checkbox"/);assert.match(html,/id="season-art-visual"/);
 const client=await(await req("/admin.js")).text();assert.doesNotThrow(()=>new vm.Script(client));assert.match(client,/backgroundMotion:backgroundMotion.checked,bannerMotion:bannerMotion.checked/);
 const adminCSS=await(await req("/admin.css")).text();assert.match(adminCSS,/::after\{content:"";position:absolute/);
});
