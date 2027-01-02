/* Bé Mầm: supplied 17 independently painted sprites, original 24 fps affine timelines. */
export const PARTS=["head","hair","hat","body","arm_R","arm_L","leg_R","leg_L","hand_R","hand_L","wave_L","eye_open_R","eye_open_L","eye_closed_R","eye_closed_L","mouth_closed","mouth_open"];
const COUNTS={idle:48,wave:32,walk:24},DIR="assets/mam-rig/";
const validNumber=v=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)<=4096;
const point=v=>Array.isArray(v)&&v.length===2&&v.every(validNumber);
export function validateRig(x){
 if(!x||x.version!==1||x.logicalSize?.[0]!==800||x.logicalSize?.[1]!==1024||Object.keys(x.parts||{}).length!==PARTS.length||!PARTS.every(k=>point(x.parts[k])&&x.parts[k].every(v=>Number.isInteger(v)&&v>0&&v<=1024)))throw Error("Rig parts");
 for(const [id,count] of Object.entries(COUNTS)){
  const clip=x.clips?.[id];if(clip?.fps!==24||clip.frames?.length!==count)throw Error("Rig timeline");
  for(const frame of clip.frames){if(!Array.isArray(frame.layers)||frame.layers.length<10||frame.layers.length>17||!frame.layers.every(l=>PARTS.includes(l.name)&&Array.isArray(l.matrix)&&l.matrix.length===6&&l.matrix.every(validNumber)))throw Error("Rig layer");
   if(!["L","R"].every(s=>point(frame.hands?.[s]?.palm)&&point(frame.hands?.[s]?.wrist)))throw Error("Rig hand sockets");
  }
 }
 return x
}
export function getSocket(rig,clip,index,side){
 if(!["L","R"].includes(side))return null;
 const frames=rig.clips[clip]?.frames;if(!frames||!Number.isInteger(index)||index<0||index>=frames.length)return null;
 const h=frames[index].hands[side];return {palm:[...h.palm],wrist:[...h.wrist],angle:Math.atan2(h.palm[1]-h.wrist[1],h.palm[0]-h.wrist[0])}
}
export function drawRigFrame(ctx,rig,assets,clip,index,props={}){
 const frame=rig.clips[clip].frames[index],s=ctx.canvas.width/rig.logicalSize[0],sy=ctx.canvas.height/rig.logicalSize[1];
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
 function drawAttached(slot,layer,x,y){const p=props[slot];if(!p||!layer)return;const [a,b,c,d,e,f]=layer.matrix;ctx.setTransform(s,0,0,sy,0,0);ctx.save();ctx.translate(a*x+c*y+e,b*x+d*y+f);ctx.rotate(Math.atan2(b,a));ctx.drawImage(p.image,-p.anchor[0],-p.anchor[1],p.width,p.height);ctx.restore()}
 drawAttached("back",frame.layers.find(l=>l.name==="body"),196,115);
 for(const l of frame.layers){
  const side=l.name==="hand_R"?"R":l.name==="hand_L"||l.name==="wave_L"?"L":null;
  // Optional attached item follows the real palm/wrist pose, immediately behind hand.
  if(side&&props[side]){const p=props[side],h=getSocket(rig,clip,index,side);
   ctx.setTransform(s,0,0,sy,0,0);ctx.save();ctx.translate(...h.palm);ctx.rotate(h.angle*.16+(p.rotation||0));ctx.drawImage(p.image,-p.anchor[0],-p.anchor[1],p.width,p.height);ctx.restore()}
  const [a,b,c,d,e,f]=l.matrix,[w,h]=rig.parts[l.name];ctx.setTransform(a*s,b*sy,c*s,d*sy,e*s,f*sy);ctx.drawImage(assets[l.name],0,0,w,h)
 }
 drawAttached("hat",frame.layers.find(l=>l.name==="hat"),340,136);
 ctx.setTransform(1,0,0,1,0,0);
}
// Faster gait derived from the supplied articulated walk, with a brief airborne
// phase and forward lean. Every sprite and hand socket receives the same transform.
export function makeRunClip(walk){
 const frames=walk.frames.map((frame,i)=>{
  const phase=i/walk.frames.length, lift=10*Math.abs(Math.sin(phase*2*Math.PI)),lean=.035;
  const map=([x,y])=>[x+lean*(900-y),y-lift];
  return {layers:frame.layers.map(l=>{const [a,b,c,d,e,f]=l.matrix;return {...l,matrix:[a-lean*b,b,c-lean*d,d,...map([e,f])]}}),hands:Object.fromEntries(["L","R"].map(side=>[side,{palm:map(frame.hands[side].palm),wrist:map(frame.hands[side].wrist)}]))}
 });
 return {fps:36,frames}
}
function loadImage(url){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error("Rig image"));im.src=url})}
export async function createRig(canvas,{base,shouldAnimate=()=>true}){
 const ctx=canvas.getContext("2d",{alpha:true});if(!ctx)throw Error("Canvas");
 const url=new URL(DIR+"animation.json?v=1",base),res=await fetch(url,{cache:"force-cache"});if(!res.ok)throw Error("Rig config");
 const text=await res.text();if(text.length>200000)throw Error("Rig size");
 const rig=validateRig(JSON.parse(text));rig.clips.run=makeRunClip(rig.clips.walk);const assets=Object.fromEntries(await Promise.all(PARTS.map(async p=>[p,await loadImage(new URL(DIR+"parts/"+p+".webp?v=1",base))])));
 canvas.width=250;canvas.height=320;let mode="idle",start=null,last=-1,raf=0,timer=0,disposed=false,paused=false,index=0;const props={};
 function cancel(){if(raf)cancelAnimationFrame(raf);if(timer)clearTimeout(timer);raf=timer=0}
 function schedule(){if(!disposed&&!raf&&!timer){if(shouldAnimate())raf=requestAnimationFrame(tick);else timer=setTimeout(()=>{timer=0;schedule()},300)}}
 function tick(now){raf=0;if(disposed)return;
  if(!shouldAnimate()){paused=true;schedule();return}
  if(start===null||paused){start=now-index*1000/rig.clips[mode].fps;paused=false}
  let clip=rig.clips[mode],step=Math.floor((now-start)*clip.fps/1000);
  if(mode==="wave"&&step>=clip.frames.length){mode="idle";start=now;step=0;clip=rig.clips.idle;last=-1}
  index=Math.max(0,step)%clip.frames.length;if(index!==last){drawRigFrame(ctx,rig,assets,mode,index,props);last=index}
  schedule()
 }
 function play(clip){if(disposed||!Object.hasOwn(rig.clips,clip))return;mode=clip;start=null;index=0;last=0;drawRigFrame(ctx,rig,assets,mode,index,props);schedule()}
 function wake(){cancel();schedule()}
 drawRigFrame(ctx,rig,assets,"idle",0,props);schedule();
 return {size:800,play,wake,destroy(){disposed=true;cancel()},getSocket(side){return getSocket(rig,mode,index,side)},setProp(side,p){
  if(!["L","R","hat","back"].includes(side))throw Error("Socket");if(p===null)delete props[side];else if(!p.image||!point(p.anchor)||!validNumber(p.width)||!validNumber(p.height)||p.width<=0||p.height<=0||(p.rotation!==undefined&&!validNumber(p.rotation)))throw Error("Item sprite");else props[side]=p;drawRigFrame(ctx,rig,assets,mode,index,props)
 }}
}
