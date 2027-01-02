import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8"),js=read("mascot.js"),core=js.slice(js.indexOf(" const clamp="),js.indexOf(" let compact=false"));
const {pathClear,pointClear,planJump,jumpPoint,advanceJump,autoAction}=vm.runInNewContext(core+"\n({pathClear,pointClear,planJump,jumpPoint,advanceJump,autoAction})");
test("Real short parabolic hop checks the whole footprint and keeps intermediate screen coordinates safe",()=>{
 const open={minX:12,minY:18,maxX:330,maxY:680,obstacles:[]},from={x:145,y:260};
 const plan=planJump(from,open,()=>.8);assert.ok(plan);assert.equal(plan.height,36);assert.equal(plan.to.y,from.y);assert.ok(plan.to.x>from.x);
 assert.equal(jumpPoint(plan,.5).y,from.y-36);assert.equal(jumpPoint(plan,1).y,from.y);
 let s={pos:from,jump:plan,elapsed:0,done:false},min=s.pos.y;for(let i=0;i<100&&!s.done;i++){const next=advanceJump(s,1/60,open);assert.ok(!next.blocked);assert.ok(pathClear(s.pos,next.pos,open));min=Math.min(min,next.pos.y);s=next}
 assert.ok(s.done);assert.ok(min<from.y-35);assert.equal(s.pos.x,plan.to.x);assert.equal(s.pos.y,from.y);
 assert.equal(planJump({x:150,y:25},open),null);
 // Low ceiling spanning viewport prevents all candidate arcs, including in-place hop.
 const ceiling={...open,obstacles:[{left:0,right:500,top:200,bottom:250}]};assert.equal(planJump(from,ceiling),null);
 // A new obstacle entering the next swept segment freezes at the last actual point.
 const obstacle={...open,obstacles:[{left:0,right:500,top:0,bottom:256}]},start={pos:from,jump:plan,elapsed:0};
 const next=advanceJump(start,5,obstacle);assert.equal(next.blocked,true);assert.equal(next.pos,from);
 // Random crowded screens: every accepted path remains within legal bounds.
 let seed=77;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);let accepted=0;
 const nav={...open,obstacles:[{left:80,right:220,top:110,bottom:240},{left:170,right:350,top:410,bottom:550}]};
 for(let i=0;i<300;i++){const p={x:open.minX+rng()*(open.maxX-open.minX),y:open.minY+rng()*(open.maxY-open.minY)};if(!pointClear(p,nav))continue;const j=planJump(p,nav,rng);if(!j)continue;accepted++;let prev=p;for(let k=1;k<=100;k++){const q=jumpPoint(j,k/100);assert.ok(pathClear(prev,q,nav));prev=q}}
 assert.ok(accepted>80,accepted);
});
test("RAF jump uses supplied run pose, lands once, and never snaps back when stopped in midair",()=>{
 let id=0,queue=new Map(),timers=new Map(),gaits=[],written=[],allowed=true,nav={minX:12,minY:12,maxX:500,maxY:700,obstacles:[]};
 const root={dataset:{}},ctx={root,rigController:{play:s=>gaits.push(s)},positionPoint:p=>written.push({...p}),navigation:()=>nav,pointClear,pathClear,planJump,advanceJump,planMotion:()=>null,advanceMotion:()=>null,requestAnimationFrame:f=>{queue.set(++id,f);return id},cancelAnimationFrame:id=>queue.delete(id),setTimeout:f=>{timers.set(++id,f);return id},clearTimeout:id=>timers.delete(id),allowMotion:()=>allowed,touchActive:false,speech:{hidden:true},window:{navigator:{}},announceLauncher(){},markBlocked(){},rememberPosition(){},wave(){gaits.push("wave")},scheduleRoam(){}};
 const stop=js.slice(js.indexOf("  function stopTravel()"),js.indexOf("  function place(")),stroll=js.slice(js.indexOf("  function stroll("),js.indexOf("  function manualTravel("));
 const game=vm.runInNewContext('let floating=true,rigReady=true,screenPos={x:155,y:280},travel=null,travelRAF=0,landingTimer=0;const writer=positionPoint;positionPoint=p=>{screenPos={...p};writer(p)};'+stop+stroll+'\n({start:stroll,stop:stopTravel,get pos(){return screenPos},get moving(){return !!travel}})',ctx),frame=t=>{const work=[...queue];queue.clear();work.forEach(([,f])=>f(t))};
 assert.equal(game.start(false,false,true),true);assert.equal(root.dataset.gait,"jump");assert.equal(gaits.at(-1),"run");
 for(let t=0;t<=360;t+=16)frame(t);assert.ok(game.pos.y<247);const mid={...game.pos};allowed=false;frame(380);assert.equal(game.moving,false);assert.deepEqual({...game.pos},mid);assert.equal(root.dataset.landing,undefined);assert.equal(queue.size,0);
 allowed=true;assert.equal(game.start(false,false,true),true);for(let t=1000;t<=1800;t+=16)frame(t);assert.equal(game.moving,false);assert.equal(game.pos.y,mid.y);assert.equal(root.dataset.landing,"true");assert.equal(gaits.at(-1),"idle");assert.equal(timers.size,1);
 const final={...game.pos};game.stop();assert.deepEqual({...game.pos},final);assert.equal(root.dataset.landing,undefined);assert.equal(timers.size,0);
 const css=read("mascot.css");assert.match(css,/@keyframes bhh-mam-land/);assert.match(css,/prefers-reduced-motion:reduce[^\n]+bhh-mascot-visual\.is-rigged\{animation:none!important/);
});
test("Auto toggle dispatches walk/run/jump, refuses work when disabled, falls back safely and remembers stay position",()=>{
 assert.equal(autoAction(()=>.1),"walk");assert.equal(autoAction(()=>.7),"run");assert.equal(autoAction(()=>.99),"jump");
 let action="walk",safe=true,enabled=true,calls=[],timer,blocked=false;
 const schedule=js.slice(js.indexOf("  function scheduleRoam("),js.indexOf("  function checkPlacement("));
 const ctx={roamingEnabled:()=>enabled,idleSafe:()=>safe,rigReady:true,floating:true,autoRoam:true,setFloating(){},autoAction:()=>action,stroll:(...args)=>{calls.push(args);return !blocked||args.length===1&&args[0]===false},clearTimeout(){},setTimeout:f=>{timer=f;return 1}};
 const go=vm.runInNewContext("let roamTimer=0;"+schedule+"\nscheduleRoam",ctx);
 go(10);timer();assert.deepEqual(calls,[[false]]);calls=[];action="run";timer();assert.deepEqual(calls,[[true]]);calls=[];action="jump";timer();assert.deepEqual(calls,[[false,false,true]]);
 calls=[];blocked=true;timer();assert.deepEqual(calls,[[false,false,true],[false]]);calls=[];safe=false;timer();assert.deepEqual(calls,[]);enabled=false;timer=null;go();assert.equal(timer,null);
 assert.match(js,/Tự động: Bật/);assert.match(js,/Tự động: Tắt · ở đây/);assert.match(js,/if\(!roam\)\{stopTravel\(\);if\(screenPos\)rememberPosition/);assert.match(js,/if\(moved\)\{autoRoam=false;roam=false/);
});
