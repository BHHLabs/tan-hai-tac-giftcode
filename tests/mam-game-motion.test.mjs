import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8"),js=read("mascot.js");
const core=js.slice(js.indexOf(" const clamp="),js.indexOf(" let compact=false"));
const {pathClear,pointClear,planMotion,advanceMotion}=vm.runInNewContext(core+"\n({pathClear,pointClear,planMotion,advanceMotion})");
test("Game paths are screen coordinates, not corner jumps; all swept segments avoid controls and safe boundaries",()=>{
 let seed=1234;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);
 const nav={minX:12,minY:24,maxX:312,maxY:690,obstacles:[{left:80,top:155,right:240,bottom:290},{left:8,top:455,right:190,bottom:570}]};
 let accepted=0;for(let i=0;i<450;i++){
  const from={x:nav.minX+rng()*(nav.maxX-nav.minX),y:nav.minY+rng()*(nav.maxY-nav.minY)};if(!pointClear(from,nav))continue;
  const run=i%2===0,path=planMotion(from,nav,run,rng);if(!path)continue;accepted++;
  assert.ok(path.length<=2);let before=from;
  for(const p of path){assert.ok(pointClear(p,nav));assert.ok(pathClear(before,p,nav));before=p}
  let state={pos:from,path,index:0,speed:0,run,facing:"right",done:false};
  for(let f=0;f<2000&&!state.done;f++){
   const next=advanceMotion(state,1/60,nav);assert.ok(!next.blocked);assert.ok(pathClear(state.pos,next.pos,nav));assert.ok(Math.hypot(next.pos.x-state.pos.x,next.pos.y-state.pos.y)<=((run?142:66)/60+.3));state=next
  }
  assert.equal(state.done,true);assert.ok(Math.hypot(state.pos.x-path.at(-1).x,state.pos.y-path.at(-1).y)<.01);
 }
 assert.ok(accepted>100,accepted);assert.equal(pathClear({x:40,y:210},{x:290,y:210},nav),false);assert.equal(pathClear({x:240,y:210},{x:250,y:210},nav),true);
 const open={minX:0,minY:0,maxX:400,maxY:400,obstacles:[]};
 function elapsed(run){let s={pos:{x:50,y:50},path:[{x:280,y:50}],index:0,speed:0,run,facing:"right"};let frame=0;while(!s.done&&frame<1000){s=advanceMotion(s,1/60,open);frame++}return frame}
 assert.ok(elapsed(true)<elapsed(false)*.7);
 const s={pos:{x:90,y:20},path:[{x:200,y:20}],index:0,speed:142,run:true,facing:"right"},newNav={...open,obstacles:[{left:92,top:0,right:120,bottom:90}]};
 const stopped=advanceMotion(s,1,newNav);assert.equal(stopped.blocked,true);assert.equal(stopped.pos,s.pos); // delayed frame cannot leap through a new obstacle
});
test("Actual RAF locomotion freezes exact position on pause/cancel, resumes from that point and changes rig gait",()=>{
 let nextId=0,queue=new Map(),gaits=[],writes=[],allowed=true,blocked=false;
 let nav={minX:12,minY:12,maxX:500,maxY:700,obstacles:[]};
 const root={dataset:{}},ctx={root,rigController:{play:s=>gaits.push(s)},positionPoint:p=>writes.push({...p}),navigation:()=>nav,pointClear,pathClear,planMotion,advanceMotion,requestAnimationFrame:f=>{queue.set(++nextId,f);return nextId},cancelAnimationFrame:id=>queue.delete(id),clearTimeout(){},setTimeout(){return 1},allowMotion:()=>allowed,touchActive:false,speech:{hidden:true},window:{navigator:{}},announceLauncher(){},markBlocked:v=>{blocked=v},rememberPosition(){},wave(){gaits.push("wave")},scheduleRoam(){}};
 const stop=js.slice(js.indexOf("  function stopTravel()"),js.indexOf("  function place(")),stroll=js.slice(js.indexOf("  function stroll("),js.indexOf("  function manualTravel("));
 // Position writer here is the real coordinate contract substituted with an in-memory screen.
 const harness=vm.runInNewContext('let floating=true,rigReady=true,screenPos={x:110,y:210},travel=null,travelRAF=0,landingTimer=0;const store=positionPoint;positionPoint=(p)=>{screenPos={...p};store(p)};'+stop+stroll+'\n({start:stroll,stop:stopTravel,get pos(){return screenPos},get moving(){return !!travel}})',ctx);
 const frame=t=>{const entries=[...queue];queue.clear();entries.forEach(([,f])=>f(t))};
 assert.equal(harness.start(false),true);frame(0);for(let t=16;t<800;t+=16)frame(t);
 const before={...harness.pos};assert.ok(writes.length>10);assert.equal(root.dataset.gait,"walk");allowed=false;frame(816);assert.equal(harness.moving,false);assert.deepEqual({...harness.pos},before);assert.equal(queue.size,0);assert.equal(gaits.at(-1),"idle");
 allowed=true;assert.equal(harness.start(true),true);assert.deepEqual({...harness.pos},before);frame(1000);frame(1016);assert.equal(root.dataset.gait,"run");const current={...harness.pos};harness.stop();frame(5000);assert.deepEqual({...harness.pos},current);assert.equal(queue.size,0);
 assert.equal(blocked,false);assert.ok(gaits.includes("walk")&&gaits.includes("run")&&gaits.includes("idle"));
});
test("Manual drag stores exact normalized safe spot and switches to stay; mascot-only menu and no duplicate chat launcher",()=>{
 const css=read("mascot.css"),support=read("support.js");
 assert.match(js,/if\(pathClear\(screenPos,p,nav\)\)positionPoint\(p,nav\)/);
 assert.match(js,/if\(moved\)\{autoRoam=false;roam=false;suppressClickUntil=/);
 assert.match(js,/rememberPosition\(nav\);markBlocked\(!pointClear\(screenPos,nav\)\)/);
 assert.match(js,/spot:savedSpot/);assert.match(js,/if\(Date.now\(\)<suppressClickUntil\)return;const open=speech.hidden;showGreeting\(open\)/);
 assert.match(js,/chatButton.addEventListener\("click",\(\)=>\{showGreeting\(false\);window.BHHSupportOpen/);
 assert.match(css,/\.bhh-mascot-float\[hidden\],[^\n]*display:none!important/);
 assert.match(css,/data-positioned=true\]\{left:var\(--mam-x\);top:var\(--mam-y\);right:auto;bottom:auto\}/);
 assert.match(support,/fallback.hidden=launcherAvailable;/);assert.match(support,/if\(launcherAvailable\)window.BHHMamFocus/);
});
