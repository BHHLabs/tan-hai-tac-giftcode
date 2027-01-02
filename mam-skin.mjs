/* Source skin artwork is a single painted PNG. Bounded regional deformation animates
   the head, arms and legs independently; no substituted art or body-slide animation. */
const W=256,H=336,TAU=2*Math.PI;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export function pose(mode,t){
 const phase=t*TAU;
 if(mode==="wave"){const k=Math.min(1,t*5,(1-t)*5);return {head:1.2*Math.sin(phase),breath:0,left:0,right:-Math.max(0,k)*(9+3*Math.sin(phase*3)),feet:0}}
 if(mode==="walk"||mode==="run"){const run=mode==="run";return {head:(run?2:1)*Math.sin(phase),breath:-(run?2:1)*Math.abs(Math.sin(phase)),left:4*Math.sin(phase),right:-4*Math.sin(phase),feet:(run?8:5.5)*Math.sin(phase)}}
 return {head:1.3*Math.sin(phase),breath:1.6*Math.sin(phase),left:.8*Math.sin(phase),right:-.8*Math.sin(phase),feet:0}
}
export function weights(x,y,center){
 const arm=smooth(169,198,y)*(1-smooth(241,264,y))*smooth(34,67,Math.abs(x-center));
 return {head:1-smooth(164,195,y),body:smooth(163,187,y)*(1-smooth(255,304,y)),armL:x<center?arm:0,armR:x>=center?arm:0,foot:smooth(270,318,y)*(x<center?1:-1)}
}
export function offset(w,p){return [w.head*p.head+(w.armR*p.right-w.armL*p.left)*.4, w.body*p.breath+w.armL*p.left+w.armR*p.right+w.foot*p.feet]}
export function warpPixels(src,out,fields,p){
 for(let i=0,k=0;i<W*H;i++,k+=4){
  const x=i%W,y=Math.floor(i/W),j=i*5;
  const dx=fields[j]*p.head+(fields[j+3]*p.right-fields[j+2]*p.left)*.4;
  const dy=fields[j+1]*p.breath+fields[j+2]*p.left+fields[j+3]*p.right+fields[j+4]*p.feet;
  const sx=x-dx,sy=y-dy,ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
  if(ix<0||ix>=W-1||iy<0||iy>=H-1){out[k]=out[k+1]=out[k+2]=out[k+3]=0;continue}
  const a=(iy*W+ix)*4,c=a+W*4,b=a+4,d=c+4,wa=(1-fx)*(1-fy)*src[a+3],wb=fx*(1-fy)*src[b+3],wc=(1-fx)*fy*src[c+3],wd=fx*fy*src[d+3],alpha=wa+wb+wc+wd;
  out[k+3]=alpha;
  if(alpha<.01){out[k]=out[k+1]=out[k+2]=0;continue}
  for(let channel=0;channel<3;channel++)out[k+channel]=(src[a+channel]*wa+src[b+channel]*wb+src[c+channel]*wc+src[d+channel]*wd)/alpha;
 }
}
export function buildFields(center){
 const arr=new Float32Array(W*H*5);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const w=weights(x,y,center);arr.set([w.head,w.body,w.armL,w.armR,w.foot],(y*W+x)*5)}return arr
}
function image(url){return new Promise((resolve,reject)=>{const a=new Image();a.onload=()=>resolve(a);a.onerror=reject;a.src=url})}
export async function createSkinRig(canvas,{base,skin,shouldAnimate=()=>true}){
 const im=await image(new URL(skin.file,base)),buffer=document.createElement("canvas");buffer.width=W;buffer.height=H;const b=buffer.getContext("2d",{willReadFrequently:true});canvas.width=W;canvas.height=H;const ctx=canvas.getContext("2d");b.drawImage(im,0,0,W,H);const src=b.getImageData(0,0,W,H),out=b.createImageData(W,H),fields=buildFields(skin.center),props={};
 let mode="idle",start=0,raf=0,timer=0,disposed=false,last=0,current=pose("idle",0),previous=current,transition=0;
 function prop(slot,x,y,p){const a=props[slot];if(!a)return;const [dx,dy]=offset(weights(x,y,skin.center),p);ctx.drawImage(a.image,x+dx-a.anchor[0],y+dy-a.anchor[1],a.width,a.height)}
 function render(p){current=p;warpPixels(src.data,out.data,fields,p);b.putImageData(out,0,0);ctx.clearRect(0,0,W,H);prop("back",skin.center,209,p);ctx.drawImage(buffer,0,0);prop("hat",skin.center+18,68,p);prop("L",...skin.hands[1],p)}
 function tick(now){raf=0;if(disposed)return;if(!shouldAnimate()){start=now;timer=setTimeout(()=>{timer=0;if(!disposed)raf=requestAnimationFrame(tick)},250);return}const period=mode==="run"?480:mode==="walk"?720:mode==="wave"?1500:2600;if(!start)start=now;let t=(now-start)/period;if(mode==="wave"&&t>=1){mode="idle";start=now;t=0}
  if(now-last>=1000/24){const next=pose(mode,t%1),blend=Math.min(1,(now-transition)/150);render(Object.fromEntries(Object.keys(next).map(k=>[k,previous[k]*(1-blend)+next[k]*blend])));last=now}raf=requestAnimationFrame(tick)}
 function play(m){if(!["idle","walk","run","wave"].includes(m)||disposed)return;previous=current;transition=performance.now();mode=m;start=0}
 render(current);raf=requestAnimationFrame(tick);
 return {play,wake(){},destroy(){disposed=true;cancelAnimationFrame(raf);clearTimeout(timer)},setProp(slot,p){if(p)props[slot]=p;else delete props[slot];render(current)},size:W}
}
