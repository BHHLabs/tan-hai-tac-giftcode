const GH="https://api.github.com/repos/BHHLabs/tan-hai-tac-giftcode",SITE="https://giftcode.bhh.io.vn/",LIMIT=9*1024*1024;
const scopes=["default","tet","christmas","mid-autumn","halloween","new-year","valentine","women-day","reunification","labor-day","children-day","national-day","vn-women-day","teachers-day","hung-kings","doan-ngo","vu-lan"];
const SHA=/^[a-f0-9]{40}$/,HASH=/^[a-f0-9]{64}$/;
const enc=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true});
class Fault extends Error{constructor(message,status=400){super(message);this.status=status}}
const need=(value,msg,status)=>{if(!value)throw new Fault(msg,status)};
const shape=(x,keys)=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const sha=v=>{need(typeof v==="string"&&SHA.test(v),"GitHub trả SHA không hợp lệ.",502);return v};
const blank=()=>({version:"default",logos:{},icon:null});
const path=(p,type)=>typeof p==="string"&&new RegExp("^assets/brand/"+type+"-[a-f0-9]{64}\\.(gif|webp|png)$").test(p)&&(type==="logo-motion"?(/\.(gif|webp)$/.test(p)):p.endsWith(".png"));
export function validateBrand(x){
 need(shape(x,["version","logos","icon"])&&(x.version==="default"||typeof x.version==="string"&&HASH.test(x.version))&&x.logos&&typeof x.logos==="object"&&!Array.isArray(x.logos),"Cấu hình thương hiệu không hợp lệ.",502);
 for(const [key,value] of Object.entries(x.logos))need(scopes.includes(key)&&shape(value,["motion","still","width","height"])&&path(value.motion,"logo-motion")&&path(value.still,"logo-still")&&Number.isInteger(value.width)&&Number.isInteger(value.height)&&value.width>0&&value.height>0,"Cấu hình logo không hợp lệ.",502);
 if(x.icon!==null)need(shape(x.icon,["small","apple","large","maskable"])&&path(x.icon.small,"icon-32")&&path(x.icon.apple,"icon-192")&&path(x.icon.large,"icon-512")&&path(x.icon.maskable,"icon-maskable"),"Cấu hình icon không hợp lệ.",502);
 return x;
}
function to64(bytes){let s="";for(let i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(s)}
function from64(s,max){
 need(typeof s==="string"&&s.length>0&&s.length<=Math.ceil(max/3)*4&&s.length%4===0&&/^[A-Za-z0-9+/]*={0,2}$/.test(s),"Tệp mã hóa không hợp lệ hoặc quá lớn.",413);
 let b;try{b=Uint8Array.from(atob(s),c=>c.charCodeAt(0))}catch{throw new Fault("Base64 không hợp lệ.")}
 need(b.length<=max,"Tệp quá lớn.",413);return b;
}
const u16=(b,p)=>b[p]|b[p+1]<<8;
export function gifInfo(b){
 need(b.length>=14&&["GIF87a","GIF89a"].includes(String.fromCharCode(...b.subarray(0,6))),"Logo phải là GIF hợp lệ.");
 const width=u16(b,6),height=u16(b,8);
 need(width>=64&&height>=32&&width<=1600&&height<=1600&&width*height<=1300000,"GIF phải từ 64×32 đến 1600×1600, tối đa 1,3 triệu điểm ảnh.");
 let p=13+(b[10]&128?3*(1<<((b[10]&7)+1)):0),frames=0,pixels=0;
 function sub(){let size;do{need(p<b.length,"GIF thiếu dữ liệu.");size=b[p++];need(p+size<=b.length,"GIF bị cắt dữ liệu.");p+=size}while(size)}
 while(p<b.length){
  const tag=b[p++];if(tag===0x3b){need(p===b.length&&frames>0,"GIF thiếu khung hoặc có dữ liệu thừa.");return {width,height,frames}}
  if(tag===0x21){need(p<b.length,"GIF thiếu phần mở rộng.");p++;sub();continue}
  need(tag===0x2c&&p+9<=b.length,"Cấu trúc GIF không hợp lệ.");
  const x=u16(b,p),y=u16(b,p+2),w=u16(b,p+4),h=u16(b,p+6),flags=b[p+8];p+=9;
  need(w&&h&&x+w<=width&&y+h<=height,"Khung GIF ngoài kích thước ảnh.");
  frames++;pixels+=w*h;need(frames<=240&&pixels<=85000000,"GIF quá nhiều khung hoặc quá nặng khi giải mã.",413);
  if(flags&128)p+=3*(1<<((flags&7)+1));
  need(p<b.length&&b[p]>=2&&b[p]<=8,"GIF LZW không hợp lệ.");p++;sub();
 }
 throw new Fault("GIF thiếu dấu kết thúc.");
}
const u24=(b,p)=>b[p]|b[p+1]<<8|b[p+2]<<16;
const tag=(b,p)=>String.fromCharCode(...b.subarray(p,p+4));
export function webpInfo(b){
 need(b.length>=30&&tag(b,0)==="RIFF"&&tag(b,8)==="WEBP","Logo phải là WebP hoạt ảnh hợp lệ.");
 const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);need(dv.getUint32(4,true)+8===b.length,"WebP có kích thước RIFF không hợp lệ.");
 let p=12,width=0,height=0,frames=0,pixels=0,animated=false,anim=false;
 while(p<b.length){
  need(p+8<=b.length,"WebP thiếu khối.");const kind=tag(b,p),len=dv.getUint32(p+4,true),start=p+8,end=start+len;need(end+(len%2)<=b.length,"WebP bị cắt dữ liệu.");
  if(kind==="VP8X"){need(p===12&&len===10,"WebP VP8X không hợp lệ.");animated=!!(b[start]&2);width=u24(b,start+4)+1;height=u24(b,start+7)+1;need(width>=64&&height>=32&&width<=1600&&height<=1600&&width*height<=1300000,"Kích thước WebP không hợp lệ.")}
  if(kind==="ANIM"){need(animated&&len===6&&!anim,"WebP ANIM không hợp lệ.");anim=true}
  if(kind==="ANMF"){
   need(animated&&anim&&len>=24,"Khung WebP không hợp lệ.");
   const x=2*u24(b,start),y=2*u24(b,start+3),w=u24(b,start+6)+1,h=u24(b,start+9)+1;
   need(x+w<=width&&y+h<=height,"Khung WebP ngoài kích thước ảnh.");
   frames++;pixels+=w*h;need(frames<=240&&pixels<=85000000,"WebP quá nhiều khung hoặc quá nặng khi giải mã.",413);
   let fp=start+16,image=false;while(fp<end){need(fp+8<=end,"WebP thiếu dữ liệu khung.");const k=tag(b,fp),l=dv.getUint32(fp+4,true),z=fp+8+l+(l%2);need(z<=end&&["ALPH","VP8 ","VP8L"].includes(k),"WebP khung không hợp lệ.");if(k==="VP8 "||k==="VP8L"){need(!image&&l>0,"WebP chứa ảnh khung không hợp lệ.");image=true}fp=z}need(image&&fp===end,"WebP thiếu ảnh khung.");
  }
  p=end+(len%2);
 }
 need(width&&height&&animated&&anim&&frames>0,"Chỉ hỗ trợ WebP động có khung hoạt ảnh.");return {width,height,frames};
}
function motionInfo(bytes){if(tag(bytes,0)==="RIFF")return {...webpInfo(bytes),ext:"webp"};return {...gifInfo(bytes),ext:"gif"}}
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc(b,a,z){let n=0xffffffff;for(let i=a;i<z;i++)n=crcTable[(n^b[i])&255]^(n>>>8);return (n^0xffffffff)>>>0}
export function pngInfo(b){
 need(b.length>=45&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v),"Ảnh tĩnh phải là PNG hợp lệ.");
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength);let p=8,width=0,height=0,seenIDAT=false,chunks=0;
 while(p+12<=b.length){
  const len=v.getUint32(p),end=p+12+len;need(end<=b.length,"PNG bị cắt dữ liệu.");need(++chunks<=5000,"PNG có quá nhiều khối.");
  const kind=String.fromCharCode(...b.subarray(p+4,p+8));need(crc(b,p+4,p+8+len)===v.getUint32(p+8+len),"CRC PNG không hợp lệ.");
  if(chunks===1){need(kind==="IHDR"&&len===13,"PNG thiếu IHDR.");width=v.getUint32(p+8);height=v.getUint32(p+12);need(width>0&&height>0&&width<=1600&&height<=1600&&width*height<=1300000,"Kích thước PNG không hợp lệ.");need(b[p+18]===0&&b[p+19]===0&&b[p+20]<=1,"Mã hóa PNG không hợp lệ.")}
  need(!["acTL","fcTL","fdAT"].includes(kind),"PNG động không được hỗ trợ.");
  if(kind==="IDAT")seenIDAT=true;
  if(kind==="IEND"){need(len===0&&seenIDAT&&end===b.length,"PNG thiếu ảnh hoặc có dữ liệu thừa.");return {width,height}}
  p=end;
 }
 throw new Fault("PNG thiếu dấu kết thúc.");
}
async function hash(bytes){return [...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(x=>x.toString(16).padStart(2,"0")).join("")}
async function readBody(req){
 need(Number(req.headers.get("Content-Length")||0)<=LIMIT,"Dữ liệu quá lớn.",413);
 const reader=req.body?.getReader();need(reader,"Thiếu dữ liệu.");let n=0;const parts=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>LIMIT){await reader.cancel();throw new Fault("Dữ liệu quá lớn.",413)}parts.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(n);let pos=0;for(const p of parts){bytes.set(p,pos);pos+=p.length}try{return JSON.parse(dec.decode(bytes))}catch{throw new Fault("JSON không hợp lệ.")}
}
function headers(env){return {"Authorization":"Bearer "+env.GITHUB_TOKEN,"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","User-Agent":"BHH-Branding-Admin"}}
async function github(env,url,method="GET",body){
 const r=await fetch(GH+url,{method,headers:{...headers(env),...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
 need(r.ok,r.status===409||r.status===422?"GitHub đã thay đổi. Đọc lại và thử lại.":"GitHub chưa phản hồi thao tác thương hiệu.",r.status===409||r.status===422?409:502);return r.json();
}
async function getHead(env){const ref=await github(env,"/git/ref/heads/main");return sha(ref.object?.sha)}
async function content(env,filename,head){const r=await github(env,"/contents/"+filename+"?ref="+head);need(r.encoding==="base64"&&typeof r.content==="string","Không đọc được cấu hình GitHub.",502);try{return JSON.parse(dec.decode(Uint8Array.from(atob(r.content.replace(/\s/g,"")),c=>c.charCodeAt(0))))}catch{throw new Fault("JSON cấu hình trên GitHub không hợp lệ.",502)}}
function iconList(icon){
 if(!icon)return [{src:"assets/handbook-icon-192.png?v=4",sizes:"192x192",type:"image/png",purpose:"any"},{src:"assets/handbook-icon-512.png?v=4",sizes:"512x512",type:"image/png",purpose:"any"},{src:"assets/handbook-icon-maskable-512.png?v=4",sizes:"512x512",type:"image/png",purpose:"maskable"}];
 return [{src:icon.apple,sizes:"192x192",type:"image/png",purpose:"any"},{src:icon.large,sizes:"512x512",type:"image/png",purpose:"any"},{src:icon.maskable,sizes:"512x512",type:"image/png",purpose:"maskable"}]
}
async function save(env,j){
 need(j&&typeof j==="object"&&!Array.isArray(j)&&typeof j.head==="string"&&SHA.test(j.head),"Thiếu phiên bản đã đọc.");
 const head=await getHead(env);need(head===j.head,"Main đã thay đổi. Đọc lại rồi lưu.",409);
 const state=validateBrand(await content(env,"branding.json",head)),files=[];
 async function add(type,bytes,ext){const target="assets/brand/"+type+"-"+await hash(bytes)+"."+ext;files.push([target,bytes]);return target}
 if(j.action==="logo"){
  need((shape(j,["action","head","scope","gif","still"])||shape(j,["action","head","scope","motion","still"]))&&scopes.includes(j.scope),"Phạm vi logo không hợp lệ.");
  const motion=from64(j.motion??j.gif,3*1024*1024),still=from64(j.still,1300*1024),g=motionInfo(motion),p=pngInfo(still);need(g.width===p.width&&g.height===p.height,"Ảnh tĩnh không cùng kích thước logo.");
  state.logos[j.scope]={motion:await add("logo-motion",motion,g.ext),still:await add("logo-still",still,"png"),width:g.width,height:g.height};
 }else if(j.action==="reset-logo"){
  need(shape(j,["action","head","scope"])&&scopes.includes(j.scope),"Phạm vi logo không hợp lệ.");delete state.logos[j.scope];
 }else if(j.action==="icon"){
  need(shape(j,["action","head","small","apple","large","maskable"]),"Thiếu ảnh icon.");
  const result={};for(const [k,size,type] of [["small",32,"icon-32"],["apple",192,"icon-192"],["large",512,"icon-512"],["maskable",512,"icon-maskable"]]){
   const bytes=from64(j[k],1200*1024),p=pngInfo(bytes);need(p.width===size&&p.height===size,"Icon "+k+" phải đúng "+size+"×"+size+".");result[k]=await add(type,bytes,"png");
  }state.icon=result;
 }else if(j.action==="reset-icon"){need(shape(j,["action","head"]),"Dữ liệu không hợp lệ.");state.icon=null}
 else throw new Fault("Thao tác không hợp lệ.");
 // Immutable assets; no older path is overwritten or deleted. Manifest and config move in one commit.
 state.version=await hash(enc.encode(JSON.stringify({logos:state.logos,icon:state.icon})));
 validateBrand(state);files.push(["branding.json",enc.encode(JSON.stringify(state,null,2)+"\n")]);
 if(j.action==="icon"||j.action==="reset-icon"){
  const manifest=await content(env,"manifest.webmanifest",head);need(manifest&&typeof manifest==="object"&&!Array.isArray(manifest)&&Array.isArray(manifest.icons),"Manifest không hợp lệ.",502);manifest.icons=iconList(state.icon);files.push(["manifest.webmanifest",enc.encode(JSON.stringify(manifest,null,2)+"\n")])
 }
 const base=await github(env,"/git/commits/"+head),tree=[];
 for(const [target,bytes] of files){const blob=await github(env,"/git/blobs","POST",{content:to64(bytes),encoding:"base64"});tree.push({path:target,mode:"100644",type:"blob",sha:sha(blob.sha)})}
 const next=await github(env,"/git/trees","POST",{base_tree:sha(base.tree?.sha),tree}),commit=await github(env,"/git/commits","POST",{message:"Update public branding via BHH Admin ("+j.action+")",tree:sha(next.sha),parents:[head]});
 const nextHead=sha(commit.sha);await github(env,"/git/refs/heads/main","PATCH",{sha:nextHead,force:false});
 return {head:nextHead,config:state,writeReady:true};
}
const json=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export async function brandingAdmin(req,env,url){
 // Parent Worker performs Basic authentication before routing here.
 try{
 if(req.method==="GET"){
  if(!env.GITHUB_TOKEN)return json({config:blank(),head:null,writeReady:false},503);
  const head=await getHead(env);return json({head,config:validateBrand(await content(env,"branding.json",head)),writeReady:true});
 }
 need(req.method==="PUT","Phương thức không hợp lệ.",405);
 need(req.headers.get("Origin")===url.origin&&req.headers.get("X-BHH-Admin")==="1"&&/^application\/json(?:;|$)/i.test(req.headers.get("Content-Type")||""),"Yêu cầu không hợp lệ.",403);
 need(env.GITHUB_TOKEN,"Chưa có quyền ghi GitHub.",503);
 const j=await readBody(req);return json(await save(env,j));
 }catch(e){return json({error:e instanceof Fault?e.message:"Không xử lý được thay đổi thương hiệu."},e instanceof Fault?e.status:502)}
}
export const BRAND_CSP="default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; manifest-src 'self'; img-src 'self' https://giftcode.bhh.io.vn blob:; form-action 'none'; frame-ancestors 'none'; base-uri 'none'";
export const BRAND_CSS=`.brand-page{max-width:850px;margin:20px auto;padding:12px}.brand-preview{display:flex;flex-wrap:wrap;gap:12px;align-items:center;min-height:110px}.brand-preview img{object-fit:contain;background:#f1f4f5;border:1px solid #d3e2e8;border-radius:12px;max-width:100%}.brand-preview .wide{width:min(300px,100%);height:115px}.brand-preview .square{width:90px;height:90px}.brand-preview figure{margin:3px}.brand-preview figcaption{font-size:12px;text-align:center}`;
export const BRAND_HTML=`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Logo & Icon · Quản trị HTDC</title><link rel="stylesheet" href="/admin.css"><link rel="stylesheet" href="/branding-admin.css"><script defer src="/branding-admin.js"></script></head><body><header><div><small>BHH LABS / QUẢN TRỊ RIÊNG</small><h1>Logo &amp; Icon Sổ Tay</h1><p>Logo động GIF/WebP theo mùa, biểu tượng ứng dụng PWA.</p></div><div class="head-actions"><a href="/">Về Quản trị</a><a href="https://giftcode.bhh.io.vn/" target="_blank" rel="noopener">Xem website</a></div></header><main class="brand-page"><section><div class="row"><h2>Logo Sổ Tay</h2><button type="button" id="brand-reload" class="secondary">Đọc lại</button></div><label>Áp dụng logo<select id="logo-scope"><option value="default">Mặc định (mọi dịp chưa có logo riêng)</option><option value="tet">Tết</option><option value="christmas">Giáng sinh</option><option value="mid-autumn">Trung thu</option><option value="halloween">Halloween</option><option value="new-year">Tết Dương lịch · 1/1</option><option value="valentine">Valentine · 14/2</option><option value="women-day">Quốc tế Phụ nữ · 8/3</option><option value="reunification">Thống nhất đất nước · 30/4</option><option value="labor-day">Quốc tế Lao động · 1/5</option><option value="children-day">Quốc tế Thiếu nhi · 1/6</option><option value="national-day">Quốc khánh · 2/9</option><option value="vn-women-day">Phụ nữ Việt Nam · 20/10</option><option value="teachers-day">Nhà giáo Việt Nam · 20/11</option><option value="hung-kings">Giỗ Tổ Hùng Vương · 10/3 âm lịch</option><option value="doan-ngo">Tết Đoan Ngọ · 5/5 âm lịch</option><option value="vu-lan">Vu Lan · 15/7 âm lịch</option></select></label><label>Tải logo động (WebP hoặc GIF)<input id="logo-file" type="file" accept="image/gif,image/webp"></label><p class="hint">Tối đa 3 MiB, 240 khung; ưu tiên WebP động nhỏ để tải nhanh. Nên dùng ảnh ngang có nền trong; tạo ảnh tĩnh từ một khung logo để tôn trọng giảm chuyển động/tiết kiệm dữ liệu. Logo theo sự kiện chỉ hoạt động khi giao diện mùa đó đang bật.</p><div class="brand-preview"><figure><img class="wide" id="logo-current" alt="Logo đang dùng"><figcaption>Logo đang dùng</figcaption></figure><figure><img class="wide" id="logo-preview" alt="Logo động xem trước" hidden><figcaption>Logo mới</figcaption></figure><figure><img class="wide" id="still-preview" alt="Khung tĩnh" hidden><figcaption>Khung tĩnh</figcaption></figure></div><div class="tools"><button type="button" id="logo-save" disabled>Xuất bản logo</button><button type="button" id="logo-reset" class="secondary" disabled>Bỏ logo riêng</button></div></section><section><h2>Icon ứng dụng mặc định</h2><label>Tải ảnh PNG hoặc WebP vuông<input type="file" id="icon-file" accept="image/png,image/webp"></label><p class="hint">Từ 512×512 đến 2048×2048; tự tạo PNG 32, 192, 512 và maskable 512 (lề an toàn). Chỉ một icon mặc định dùng chung cho PWA. Thiết bị đã cài có thể chưa đổi icon ngay; có thể cần cài lại tùy hệ điều hành.</p><div class="brand-preview"><figure><img id="icon-current" class="square" alt="Icon đang dùng"><figcaption>Đang dùng</figcaption></figure><figure><img id="icon-preview" class="square" alt="Icon mới" hidden><figcaption>Icon mới</figcaption></figure><figure><img id="mask-preview" class="square" alt="Icon maskable" hidden><figcaption>Maskable</figcaption></figure></div><div class="tools"><button type="button" id="icon-save" disabled>Xuất bản icon</button><button type="button" id="icon-reset" class="secondary" disabled>Khôi phục icon gốc</button></div></section><p role="status" aria-live="polite" id="brand-status">Đang đọc cấu hình…</p><p class="hint">Chỉ xuất bản khi nhấn nút và xác nhận. Mọi tệp mới có đường dẫn bất biến theo hash, không xóa logo/icon trước đây; GitHub Pages cần một chút thời gian cập nhật.</p></main></body></html>`;
export const BRAND_CLIENT=`"use strict";
(()=> {
 const $=id=>document.getElementById(id),site="https://giftcode.bhh.io.vn/",status=$("brand-status"),scope=$("logo-scope"),logoFile=$("logo-file"),iconFile=$("icon-file");
 const defaultLogo=site+"assets/htdc-logo-wave-motion.webp?v=1",defaultIcon=site+"assets/handbook-icon-192.png?v=4";let head=null,config=null,busy=false,logo=null,icon=null,logoSeq=0,iconSeq=0;const urls=new Map();
 function show(el,blob){if(urls.has(el))URL.revokeObjectURL(urls.get(el));urls.delete(el);if(blob){const u=URL.createObjectURL(blob);urls.set(el,u);el.src=u;el.hidden=false}else{el.removeAttribute("src");el.hidden=true}}
 function controls(){$("brand-reload").disabled=busy;scope.disabled=busy;logoFile.disabled=iconFile.disabled=busy;$("logo-save").disabled=busy||!head||!logo;$("icon-save").disabled=busy||!head||!icon;$("logo-reset").disabled=busy||!head||!config?.logos[scope.value];$("icon-reset").disabled=busy||!head||!config?.icon}
 function current(){const v=config?.logos[scope.value]||config?.logos.default;$("logo-current").src=v?site+v.motion:defaultLogo;$("icon-current").src=config?.icon?site+config.icon.apple:defaultIcon;controls()}
 async function load(){busy=true;controls();try{const r=await fetch("/api/branding",{cache:"no-store"}),x=await r.json();if(!r.ok)throw Error(x.error);head=x.head;config=x.config;current();status.textContent="Đã đọc cấu hình mới nhất."}catch(e){head=null;status.textContent=e.message}finally{busy=false;controls()}}
 function read64(blob){return new Promise((ok,bad)=>{const r=new FileReader;r.onload=()=>ok(String(r.result).split(",")[1]);r.onerror=()=>bad(Error("Không đọc được ảnh."));r.readAsDataURL(blob)})}
 function decode(file){return new Promise((ok,bad)=>{const u=URL.createObjectURL(file),img=new Image;img.onload=()=>ok({img,release:()=>URL.revokeObjectURL(u)});img.onerror=()=>{URL.revokeObjectURL(u);bad(Error("Không giải mã được ảnh."))};img.src=u})}
 function canvasPng(img,w,h,mask=false){return new Promise((ok,bad)=>{const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d");if(mask){ctx.fillStyle="#12394e";ctx.fillRect(0,0,w,h);const side=Math.round(w*.56);ctx.drawImage(img,(w-side)/2,(h-side)/2,side,side)}else ctx.drawImage(img,0,0,w,h);c.toBlob(b=>b?ok(b):bad(Error("Không tạo được PNG.")),"image/png")})}
 logoFile.onchange=async()=>{const seq=++logoSeq,file=logoFile.files[0];logo=null;show($("logo-preview"),null);show($("still-preview"),null);controls();if(!file)return;try{if(file.size>3*1024*1024)throw Error("Logo vượt 3 MiB.");const sig=new Uint8Array(await file.slice(0,12).arrayBuffer()),gif=["GIF87a","GIF89a"].includes(String.fromCharCode(...sig.slice(0,6))),webp=String.fromCharCode(...sig.slice(0,4))==="RIFF"&&String.fromCharCode(...sig.slice(8,12))==="WEBP";if(!gif&&!webp)throw Error("Chọn GIF hoặc WebP động hợp lệ.");const {img,release}=await decode(file);try{const w=img.naturalWidth,h=img.naturalHeight;if(w<64||h<32||w>1600||h>1600||w*h>1300000)throw Error("Kích thước logo không phù hợp.");const still=await canvasPng(img,w,h);const prepared={motion:await read64(file),still:await read64(still)};if(seq!==logoSeq)return;logo=prepared;show($("logo-preview"),file);show($("still-preview"),still);status.textContent="Đã chuẩn bị "+w+"×"+h+". Chưa xuất bản."}finally{release()}}catch(e){if(seq===logoSeq)status.textContent=e.message}finally{controls()}};
 iconFile.onchange=async()=>{const seq=++iconSeq,file=iconFile.files[0];icon=null;show($("icon-preview"),null);show($("mask-preview"),null);controls();if(!file)return;try{if(file.size>5*1024*1024)throw Error("Ảnh vượt 5 MiB.");const sig=new Uint8Array(await file.slice(0,12).arrayBuffer()),png=[137,80,78,71,13,10,26,10].every((v,i)=>sig[i]===v),webp=String.fromCharCode(...sig.slice(0,4))==="RIFF"&&String.fromCharCode(...sig.slice(8,12))==="WEBP";if(!png&&!webp)throw Error("Chọn PNG hoặc WebP.");const {img,release}=await decode(file);try{const w=img.naturalWidth,h=img.naturalHeight;if(w!==h||w<512||w>2048)throw Error("Ảnh vuông 512–2048 px.");const [small,apple,large,maskable]=await Promise.all([canvasPng(img,32,32),canvasPng(img,192,192),canvasPng(img,512,512),canvasPng(img,512,512,true)]);const prepared={small:await read64(small),apple:await read64(apple),large:await read64(large),maskable:await read64(maskable)};if(seq!==iconSeq)return;icon=prepared;show($("icon-preview"),large);show($("mask-preview"),maskable);status.textContent="Đã tạo 4 PNG. Chưa xuất bản."}finally{release()}}catch(e){if(seq===iconSeq)status.textContent=e.message}finally{controls()}};
 async function save(action,fields){if(busy||!head||!confirm("Xuất bản thay đổi thương hiệu lên website công khai?"))return;busy=true;controls();status.textContent="Đang lưu…";try{const r=await fetch("/api/branding",{method:"PUT",headers:{"Content-Type":"application/json","X-BHH-Admin":"1"},body:JSON.stringify({action,head,...fields})}),x=await r.json();if(!r.ok)throw Error(x.error);head=x.head;config=x.config;current();if(action==="logo"||action==="reset-logo"){logo=null;logoFile.value="";show($("logo-preview"),null);show($("still-preview"),null)}else{icon=null;iconFile.value="";show($("icon-preview"),null);show($("mask-preview"),null)}status.textContent="Đã lưu. Chờ GitHub Pages triển khai."}catch(e){status.textContent=e.message}finally{busy=false;controls()}}
 scope.onchange=()=>{logoSeq++;logo=null;logoFile.value="";show($("logo-preview"),null);show($("still-preview"),null);current()};
 $("logo-save").onclick=()=>logo&&save("logo",{scope:scope.value,...logo});$("logo-reset").onclick=()=>save("reset-logo",{scope:scope.value});$("icon-save").onclick=()=>icon&&save("icon",icon);$("icon-reset").onclick=()=>save("reset-icon",{});$("brand-reload").onclick=load;load();
})();
`;
