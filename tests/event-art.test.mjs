import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import worker from "../cloudflare/admin-worker.mjs";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url));
const themes=["tet","christmas","mid-autumn","halloween","new-year","valentine","women-day","reunification","labor-day","children-day","national-day","vn-women-day","teachers-day","hung-kings","doan-ngo","vu-lan"];
test("All sixteen illustrated backgrounds are small valid distinct WebP assets",()=>{
 const hashes=new Set();
 for(const theme of themes){
  const b=read("assets/events/"+theme+".webp");
  assert.equal(b.toString("ascii",0,4),"RIFF");assert.equal(b.toString("ascii",8,12),"WEBP");
  assert.ok(b.length>10000&&b.length<150000);hashes.add(b.toString("base64"));
 }
 assert.equal(hashes.size,themes.length);
});
test("Global background and hero artwork apply to all nine routes, including item catalogue",()=>{
 const css=read("style.css").toString();
 assert.doesNotMatch(css,/html\[data-event-theme\]:not\(\[data-event-theme=default\]\) body\{background:/);
 for(const theme of themes)assert.ok(css.includes('assets/events/'+theme+'.webp'));
 assert.match(css,/body\{\s*background-color:var\(--bg\);\s*background-image:[\s\S]*?var\(--event-art\)/);
 assert.match(css,/\.hero\{\s*background-image:var\(--event-art\)/);
 assert.match(css,/#item-catalogue \.catalogue-hero\{[\s\S]*?var\(--event-art\)/);
 for(const page of ["index.html","cam-nang/index.html","chien-ham/index.html","doi-hinh/index.html","huong-dan/index.html","meta/index.html","tai-game/index.html","ung-ho/index.html","vat-pham/index.html"]){
  const h=read(page).toString();assert.match(h,/style\.css\?v=62/);assert.match(h,/pwa\.js\?v=26/);
 }
});
test("Authenticated Admin preview is present and maps only fixed local artwork",async()=>{
 const env={ADMIN_PASSWORD:"fixture-long-password-123456"};const header={Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64")};
 const page=await worker.fetch(new Request("https://local.test/",{headers:header}),env);assert.equal(page.status,200);assert.match(await page.text(),/id="season-theme-preview"/);
 const r=await worker.fetch(new Request("https://local.test/admin.js",{headers:header}),env);const js=await r.text();new Function(js);
 const brand=await worker.fetch(new Request("https://local.test/branding-admin",{headers:header}),env);assert.equal(brand.status,200);const brandHTML=await brand.text();for(const t of themes)assert.ok(brandHTML.includes('value="'+t+'"'));
 for(const t of themes)assert.ok(js.includes("events/"+t+".webp"));
 assert.equal((await worker.fetch(new Request("https://local.test/admin.js"),env)).status,401);
});
