import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {PARTS,validateRig,getSocket,drawRigFrame,makeRunClip} from "../mam-rig.mjs";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url));
const config=JSON.parse(read("assets/mam-rig/animation.json"));
test("Supplied 17 independent parts, all 104 authored affine frames and two sockets",()=>{
 const rig=validateRig(config);
 assert.equal(PARTS.length,17);
 assert.deepEqual(Object.entries(rig.clips).map(([id,x])=>[id,x.frames.length]),[["idle",48],["wave",32],["walk",24]]);
 assert.ok(read("assets/mam-rig/animation.json").length<125000);
 let size=0;
 const assets={};
 for(const p of PARTS){const b=read("assets/mam-rig/parts/"+p+".webp");assert.equal(b.toString("ascii",8,12),"WEBP");size+=b.length;assets[p]={name:p}}
 assert.ok(size<140000);
 const ctx={canvas:{width:250,height:320},setTransform(){},clearRect(){},drawImage(im){this.calls.push(im.name)},calls:[]};
 for(const [clip,c] of Object.entries(rig.clips)){for(let i=0;i<c.frames.length;i++){ctx.calls=[];drawRigFrame(ctx,rig,assets,clip,i);assert.deepEqual(ctx.calls,c.frames[i].layers.map(l=>l.name));for(const side of ["L","R"])assert.ok(Number.isFinite(getSocket(rig,clip,i,side).angle))}}
 assert.notDeepEqual(getSocket(rig,"wave",0,"L").palm,getSocket(rig,"wave",12,"L").palm);
 assert.throws(()=>validateRig({...rig,parts:{}}));
 const broken=JSON.parse(JSON.stringify(rig));broken.clips.idle.frames[0].layers[0].name="../bad";assert.throws(()=>validateRig(broken));
});
test("Optional prop is aligned at live hand socket and drawn just before hand; no item by default",()=>{
 const rig=validateRig(config),assets=Object.fromEntries(PARTS.map(p=>[p,{name:p}]));
 const ctx={canvas:{width:250,height:320},setTransform(){},clearRect(){},save(){},restore(){},translate(...point){this.point=point},rotate(r){this.rotation=r},drawImage(im){this.calls.push(im.name)},calls:[]};
 drawRigFrame(ctx,rig,assets,"wave",12,{L:{image:{name:"item"},anchor:[5,10],width:30,height:30}});
 const item=ctx.calls.indexOf("item");assert.ok(item>=0);assert.ok(["wave_L","hand_L"].includes(ctx.calls[item+1]));assert.deepEqual(ctx.point,getSocket(rig,"wave",12,"L").palm);
 ctx.calls=[];drawRigFrame(ctx,rig,assets,"wave",12);assert.ok(!ctx.calls.includes("item"));
 const js=read("mascot.js").toString();assert.match(js,/rigController\.play\("walk"\)/);assert.match(js,/controller\.play\("wave"\)/);assert.match(js,/id!=="pirate"/);assert.match(js,/prefers-reduced-motion/);
});

test("Run is a faster articulated gait; every part stays inside the canvas and sockets transform with hands",()=>{
 const rig=validateRig(config),walk=rig.clips.walk,run=makeRunClip(walk);
 assert.equal(run.fps,36);assert.equal(run.frames.length,walk.frames.length);
 assert.notDeepEqual(run.frames[6],walk.frames[6]);assert.notEqual(run.frames[0].layers[0].matrix[0],walk.frames[0].layers[0].matrix[0]);
 for(const [i,f] of run.frames.entries()){
  for(const l of f.layers){const [a,b,c,d,e,g]=l.matrix,[w,h]=rig.parts[l.name];for(const [x,y] of [[0,0],[w,0],[0,h],[w,h]]){const X=a*x+c*y+e,Y=b*x+d*y+g;assert.ok(X>=0&&X<=800&&Y>=0&&Y<=1024)}}
  for(const side of ["L","R"]){const h=f.hands[side],old=walk.frames[i].hands[side];for(const k of ["palm","wrist"]){const [x,y]=old[k];assert.equal(h[k][0],x+.035*(900-y));assert.ok(h[k][1]<=y&&h[k][1]>=y-10)}}
 }
 assert.equal(walk.fps,24);assert.equal(config.clips.run,undefined);
});
test("Transparent mascot and user-controlled walk/run keep safe paths, no animation for static costumes",()=>{
 const css=read("mascot.css").toString(),js=read("mascot.js").toString();
 assert.match(css,/\.bhh-mascot-row\{background:transparent;border-color:transparent;box-shadow:none\}/);
 assert.match(css,/\.bhh-mascot-visual::after\{display:none!important\}/);
 assert.match(js,/walkButton\.addEventListener\("click",\(\)=>manualTravel\(false\)\)/);
 assert.match(js,/runButton\.addEventListener\("click",\(\)=>manualTravel\(true\)\)/);
 assert.match(js,/rigController\.play\("run"\)/);
 assert.match(js,/if\(!floating\|\|!rigReady\|\|!allowMotion\(\)\|\|!screenPos\|\|travel\)return false/);
 assert.match(js,/pathClear\(state.pos,next,nav\)/);
});
