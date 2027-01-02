import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {gifInfo,webpInfo,pngInfo,validateBrand,BRAND_CLIENT} from "../cloudflare/branding-admin.mjs";
import worker from "../cloudflare/admin-worker.mjs";
const read=f=>fs.readFileSync(new URL("../"+f,import.meta.url));
const webp=read("tests/fixtures/branding-test.webp"),gif=read("tests/fixtures/branding-test.gif"),still=read("tests/fixtures/branding-test.png");
const manifest=JSON.parse(read("manifest.webmanifest")),blank=JSON.parse(read("branding.json"));
const iconFiles={small:read("assets/handbook-icon-32.png"),apple:read("assets/handbook-icon-192.png"),large:read("assets/handbook-icon-512.png"),maskable:read("assets/handbook-icon-maskable-512.png")};
const b64=b=>Buffer.from(b).toString("base64");
test("GIF/PNG validation detects magic, truncated blocks, tampering; original icon dimensions and CRC checks",()=>{
 assert.deepEqual(gifInfo(gif),{width:64,height:32,frames:2});assert.deepEqual(pngInfo(still),{width:64,height:32});assert.deepEqual(webpInfo(webp),{width:64,height:32,frames:2});assert.deepEqual(webpInfo(read("assets/htdc-logo-wave-motion.webp")),{width:480,height:219,frames:96});assert.throws(()=>webpInfo(webp.subarray(0,webp.length-1)));
 assert.throws(()=>gifInfo(gif.subarray(0,gif.length-1)));assert.throws(()=>gifInfo(still));
 const invalid=Buffer.from(gif);invalid.writeUInt16LE(65535,6);assert.throws(()=>gifInfo(invalid));
 const crc=Buffer.from(still);crc[29]^=0xff;assert.throws(()=>pngInfo(crc));assert.throws(()=>pngInfo(gif));assert.throws(()=>pngInfo(still.subarray(0,still.length-1)));
 for(const [k,n] of [["small",32],["apple",192],["large",512],["maskable",512]])assert.deepEqual(pngInfo(iconFiles[k]),{width:n,height:n});
 assert.deepEqual(validateBrand(blank),blank);assert.throws(()=>validateBrand({...blank,logos:{"x":{}}}));
 for(const theme of ["new-year","valentine","women-day","reunification","labor-day","children-day","national-day","vn-women-day","teachers-day","hung-kings","doan-ngo","vu-lan"]){const logo={motion:"assets/brand/logo-motion-"+"a".repeat(64)+".webp",still:"assets/brand/logo-still-"+"a".repeat(64)+".png",width:64,height:32};assert.deepEqual(validateBrand({...blank,logos:{...blank.logos,[theme]:logo}}).logos[theme],logo)}
 assert.doesNotThrow(()=>new vm.Script(BRAND_CLIENT));
});
test("Branding Admin routes authenticated; CSRF and stale head guarded; immutable asset+manifest atomic publish and reset preserve other scopes",async()=>{
 const env={ADMIN_PASSWORD:"dummy-password-test-xxxxxxxx",GITHUB_TOKEN:"fixture-only"},header={Authorization:"Basic "+b64("admin:"+env.ADMIN_PASSWORD),Origin:"https://local.test","Content-Type":"application/json","X-BHH-Admin":"1"};
 let head="a".repeat(40),config=structuredClone(blank),m=structuredClone(manifest),commits=0,blobs=new Map(),trees=[],lastTree=[],refUpdates=0;
 const orig=globalThis.fetch;
 globalThis.fetch=async(url,opts={})=>{
  const u=new URL(url),p=u.pathname.replace("/repos/BHHLabs/tan-hai-tac-giftcode",""),j=opts.body?JSON.parse(opts.body):null;
  if(p==="/git/ref/heads/main")return Response.json({object:{sha:head}});
  if(p.startsWith("/contents/")){assert.equal(u.searchParams.get("ref"),head);return Response.json({encoding:"base64",content:b64(JSON.stringify(p.endsWith("branding.json")?config:m))})}
  if(/^\/git\/commits\/[a-f0-9]{40}$/.test(p))return Response.json({tree:{sha:"b".repeat(40)}});
  if(p==="/git/blobs"){let sha=(blobs.size+10).toString(16).padStart(40,"0");blobs.set(sha,Buffer.from(j.content,"base64"));return Response.json({sha})}
  if(p==="/git/trees"){assert.equal(j.base_tree,"b".repeat(40));lastTree=j.tree;assert.ok(j.tree.every(x=>x.mode==="100644"&&x.type==="blob"&&blobs.has(x.sha)));trees.push(j.tree);return Response.json({sha:"c".repeat(40)})}
  if(p==="/git/commits"){assert.deepEqual(j.parents,[head]);assert.equal(j.tree,"c".repeat(40));return Response.json({sha:(++commits).toString(16).padStart(40,"0")})}
  if(p==="/git/refs/heads/main"){assert.equal(j.force,false);head=j.sha;refUpdates++;for(const row of lastTree){const bytes=blobs.get(row.sha);if(row.path==="branding.json")config=JSON.parse(bytes);if(row.path==="manifest.webmanifest")m=JSON.parse(bytes)}return Response.json({object:{sha:head}})}
  throw Error("Unexpected "+p)
 };
 const req=(p,method="GET",body,h=header)=>worker.fetch(new Request("https://local.test"+p,{method,headers:h,...(body?{body:JSON.stringify(body)}:{})}),env);
 try{
  assert.equal((await req("/api/branding","GET",null,{})).status,401);
  assert.equal((await req("/branding-admin","GET",null,{})).status,401);
  const page=await req("/branding-admin");assert.match(page.headers.get("Content-Security-Policy"),/img-src[^;]*blob:/);assert.equal((await req("/branding-admin.css")).status,200);const html=await page.text();assert.doesNotMatch(html,/<style>/);assert.match(html,/logo-scope/);assert.match(html,/icon-file/);
  const home=await(await req("/")).text();assert.match(home,/\/branding-admin/);
  assert.equal((await req("/api/branding")).status,200);
  const logo={action:"logo",head,scope:"tet",gif:b64(gif),still:b64(still)};
  assert.equal((await req("/api/branding","PUT",logo,{...header,Origin:"https://evil.test"})).status,403);
  assert.equal((await req("/api/branding","PUT",{...logo,head:"f".repeat(40)})).status,409);
  assert.equal((await req("/api/branding","PUT",{...logo,still:b64(iconFiles.apple)})).status,400);
  assert.equal(refUpdates,0);
  assert.equal((await req("/api/branding","PUT",logo)).status,200);assert.equal(refUpdates,1);assert.match(config.logos.tet.motion,/^assets\/brand\/logo-motion-[a-f0-9]{64}\.gif$/);assert.deepEqual(m,manifest);assert.equal(trees[0].length,3);
  const oldPath=config.logos.tet.motion; const motion={action:"logo",head,scope:"christmas",motion:b64(webp),still:b64(still)};assert.equal((await req("/api/branding","PUT",{...motion,scope:"outside"})).status,400);assert.equal((await req("/api/branding","PUT",motion)).status,200);assert.match(config.logos.christmas.motion,/\.webp$/);assert.equal(config.logos.tet.motion,oldPath);
  const icon={action:"icon",head,...Object.fromEntries(Object.entries(iconFiles).map(([k,v])=>[k,b64(v)]))};
  let bad={...icon,small:b64(still)};assert.equal((await req("/api/branding","PUT",bad)).status,400);assert.equal(refUpdates,2);
  assert.equal((await req("/api/branding","PUT",icon)).status,200);assert.equal(refUpdates,3);assert.equal(config.logos.tet.motion,oldPath);assert.equal(m.id,manifest.id);assert.equal(m.start_url,manifest.start_url);assert.equal(m.icons[0].src,config.icon.apple);assert.equal(m.icons[2].purpose,"maskable");assert.equal(trees[2].length,6);
  assert.equal((await req("/api/branding","PUT",{action:"reset-logo",head,scope:"tet"})).status,200);assert.equal(config.logos.tet,undefined);assert.ok(config.icon);assert.equal(trees[3].length,1);
  assert.equal((await req("/api/branding","PUT",{action:"reset-icon",head})).status,200);assert.equal(config.icon,null);assert.deepEqual(m.icons,[{src:"assets/handbook-icon-192.png?v=4",sizes:"192x192",type:"image/png",purpose:"any"},{src:"assets/handbook-icon-512.png?v=4",sizes:"512x512",type:"image/png",purpose:"any"},{src:"assets/handbook-icon-maskable-512.png?v=4",sizes:"512x512",type:"image/png",purpose:"maskable"}]);assert.equal(trees[4].length,2);assert.equal(refUpdates,5);assert.ok(config.logos.christmas);
 }finally{globalThis.fetch=orig}
});
test("Front branding selection uses event scope, validates immutable local paths, updates icon and static/reduced-motion fallback",async()=>{
 const js=read("logo-motion.js").toString();let muted=false,changed,callbacks={},imgProbes=[];
 const href="https://giftcode.bhh.io.vn/",asset=(kind,ext="png")=>"assets/brand/"+kind+"-"+"a".repeat(64)+"."+ext;
 const defaultLogo={motion:asset("logo-motion","gif"),still:asset("logo-still")},event={motion:asset("logo-motion","webp").replace("a".repeat(64),"b".repeat(64)),still:asset("logo-still").replace("a".repeat(64),"b".repeat(64))};
 const config={version:"a".repeat(64),logos:{default:defaultLogo,tet:event,"national-day":event,christmas:{motion:"https://evil.invalid/logo.gif",still:"https://evil.invalid/poster.png"}},icon:{small:asset("icon-32"),apple:asset("icon-192"),large:asset("icon-512"),maskable:asset("icon-maskable")}};
 const link={icon:{},apple:{},manifest:{}},brand={src:"",classList:{toggle(){}},addEventListener(k,f){callbacks[k]=f}},root={dataset:{eventTheme:"tet"}};
 const reduced={get matches(){return muted},addEventListener(_,f){callbacks.reduce=f}};
 const doc={hidden:false,currentScript:{src:href+"logo-motion.js"},documentElement:root,querySelector:()=>brand,querySelectorAll:s=>[s.includes("apple-touch")?link.apple:s.includes("manifest")?link.manifest:link.icon],addEventListener(k,f){callbacks[k]=f}};
 class Image {set src(v){this.url=v;imgProbes.push(this)}};
 class MutationObserver{constructor(f){changed=f}observe(){}}
 const win={matchMedia:()=>reduced,addEventListener(k,f){callbacks[k]=f},MutationObserver};
 vm.runInNewContext(js,{document:doc,window:win,navigator:{},location:{pathname:"/"},Image,MutationObserver,URL,fetch:async()=>({ok:true,json:async()=>config}),setInterval(){}});
 await new Promise(r=>setImmediate(r));
 assert.equal(brand.src,href+event.still);assert.equal(imgProbes.at(-1).url,href+event.motion);
 imgProbes.at(-1).onload();assert.equal(brand.src,href+event.motion);
 muted=true;callbacks.reduce();assert.equal(brand.src,href+event.still);
 assert.equal(link.icon.href,href+config.icon.small);assert.equal(link.apple.href,href+config.icon.apple);assert.equal(win.BHHBrandIcon,href+config.icon.apple);
 assert.equal(link.manifest.href,href+"manifest.webmanifest?v=4");
 root.dataset.eventTheme="national-day";changed();assert.equal(brand.src,href+event.still);
 root.dataset.eventTheme="christmas";changed();assert.equal(brand.src,href+defaultLogo.still);
 root.dataset.eventTheme="default";changed();assert.equal(brand.src,href+defaultLogo.still);
});
