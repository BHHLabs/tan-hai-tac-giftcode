import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import {validateBrand,gifInfo,webpInfo,pngInfo} from "../cloudflare/branding-admin.mjs";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url));
test("Every configured branding asset is valid, bounded and content-addressed; manifest retains app identity",()=>{
 const b=validateBrand(JSON.parse(read("branding.json"))),m=JSON.parse(read("manifest.webmanifest")),paths=[];
 for(const l of Object.values(b.logos)){const motion=read(l.motion),info=l.motion.endsWith(".webp")?webpInfo(motion):gifInfo(motion);assert.equal(info.width,l.width);assert.equal(info.height,l.height);assert.ok(info.frames>0&&info.frames<=240&&motion.length<=3*1024*1024);assert.deepEqual(pngInfo(read(l.still)),{width:l.width,height:l.height});paths.push(l.motion,l.still)}
 if(b.icon){for(const [k,p] of Object.entries(b.icon)){const size=k==="small"?32:k==="apple"?192:512;assert.deepEqual(pngInfo(read(p)),{width:size,height:size});paths.push(p)}assert.equal(m.icons[0].src,b.icon.apple);assert.equal(m.icons[1].src,b.icon.large);assert.equal(m.icons[2].src,b.icon.maskable)}
 for(const p of paths)assert.ok(p.includes(crypto.createHash("sha256").update(read(p)).digest("hex")));
 assert.equal(m.id,"./");assert.equal(m.start_url,"./");assert.equal(m.icons[2].purpose,"maskable");
 for(const p of ["index.html","cam-nang/index.html","chien-ham/index.html","doi-hinh/index.html","huong-dan/index.html","meta/index.html","tai-game/index.html","ung-ho/index.html","vat-pham/index.html"]){const h=read(p).toString();assert.match(h,/logo-motion\.js\?v=4/);assert.match(h,/manifest\.webmanifest\?v=/)}
});
