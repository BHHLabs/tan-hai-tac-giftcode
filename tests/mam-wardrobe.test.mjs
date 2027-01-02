import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {pose,weights,offset,warpPixels,buildFields} from "../mam-skin.mjs";
const catalog=JSON.parse(fs.readFileSync(new URL("../assets/mam-wardrobe/catalog.json",import.meta.url)));
test("24 supplied skin images and 12 accessory images; unique, local WebP files, valid anchors",()=>{
 assert.equal(catalog.skins.length,24);assert.equal(catalog.props.length,12);const records=[...catalog.skins,...catalog.props];assert.equal(new Set(records.map(x=>x.file)).size,36);
 for(const x of records){assert.match(x.file,/^assets\/mam-wardrobe\/(skin|prop)-[a-z-]+\.webp$/);const b=fs.readFileSync(new URL("../"+x.file,import.meta.url));assert.equal(b.toString("ascii",8,12),"WEBP");assert.ok(b.length>1500&&b.length<80000)}
 for(const s of catalog.skins){assert.ok(s.center>=100&&s.center<=150);assert.ok(s.hands[0][0]<s.center&&s.hands[1][0]>s.center)}
 for(const p of catalog.props){assert.ok(p.anchor.every(x=>x>=0&&x<=1));assert.ok(["L","hat","back"].includes(p.slot))}
});
test("regional skin animation moves arm and feet independently, not whole-image translation",()=>{
 const c=128,p=pose("walk",.25),head=offset(weights(c,100,c),p),left=offset(weights(70,225,c),p),right=offset(weights(190,225,c),p),footL=offset(weights(105,315,c),p),footR=offset(weights(155,315,c),p);assert.notDeepEqual(left,right);assert.notDeepEqual(footL,footR);assert.notDeepEqual(head,left);
 assert.notEqual(pose("run",.25).feet,p.feet);
 const src=new Uint8ClampedArray(256*336*4),out=new Uint8ClampedArray(src.length);for(let i=0;i<src.length;i+=4){src[i]=(i/4)%256;src[i+3]=255}const fields=buildFields(c);warpPixels(src,out,fields,p);assert.ok(out.some((v,i)=>v!==src[i]));
 const js=fs.readFileSync(new URL("../mascot.js",import.meta.url),"utf8");assert.doesNotMatch(js,/badge\.textContent|toggle\.append\(badge\)/);assert.match(js,/Tủ trang phục/);assert.match(js,/Bỏ toàn bộ phụ kiện/);
});
test("Retired skins are physically removed; Admin lists exactly the new collection plus pirate",async()=>{
 const {default:worker}=await import("../cloudflare/admin-worker.mjs");
 const env={ADMIN_PASSWORD:"fixture-password-for-wardrobe-test"},headers={Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64")};
 const html=await(await worker.fetch(new Request("https://local.test/",{headers}),env)).text();
 for(const slot of ["default","night","active"]){
  const select=html.match(new RegExp('<select id="wardrobe-'+slot+'">([\\s\\S]*?)</select>'))?.[1];assert.ok(select);
  assert.deepEqual([...select.matchAll(/<option value="([^"]+)"/g)].map(x=>x[1]),["pirate",...catalog.skins.map(s=>s.id)]);
 }
 const retired=["casual","tet","summer","festival","night","autumn","winter","christmas","halloween","mid-autumn","rain","spring","school","gala"];
 const js=fs.readFileSync(new URL("../mascot.js",import.meta.url),"utf8"),admin=await(await worker.fetch(new Request("https://local.test/admin.js",{headers}),env)).text();
 for(const id of retired){const name="mam-"+id+".webp";assert.equal(fs.existsSync(new URL("../assets/"+name,import.meta.url)),false);assert.ok(!js.includes(name));assert.ok(!admin.includes(name))}
 for(const s of catalog.skins)assert.ok(admin.includes(s.file.replace("assets/","")));
});
test("Legacy stored outfit ids migrate to new artwork without breaking other settings",async()=>{
 const {default:worker}=await import("../cloudflare/admin-worker.mjs");const config=JSON.parse(fs.readFileSync(new URL("../welcome.json",import.meta.url)));
 config.wardrobe={default:"casual",active:"tet",enabled:true,startDate:"",endDate:"",dayNightEnabled:true,night:"night"};
 const previous=globalThis.fetch;globalThis.fetch=async()=>Response.json({encoding:"base64",content:Buffer.from(JSON.stringify(config)).toString("base64"),sha:"a".repeat(40)});
 try{const env={ADMIN_PASSWORD:"fixture-password-for-wardrobe-test",GITHUB_TOKEN:"fixture-only"},headers={Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64")};
 const r=await worker.fetch(new Request("https://local.test/api/welcome",{headers}),env);assert.equal(r.status,200);const j=await r.json();assert.equal(j.config.wardrobe.default,"pirate");assert.equal(j.config.wardrobe.active,"skin-tet-nguyen-dan");assert.equal(j.config.wardrobe.night,"skin-thuyen-truong-bong-dem");assert.equal(j.config.seasonTheme,config.seasonTheme)}finally{globalThis.fetch=previous}
});
