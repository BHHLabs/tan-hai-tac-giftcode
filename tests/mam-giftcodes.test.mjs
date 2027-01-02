import test from "node:test";
import assert from "node:assert/strict";
import {parseIntent,retrieve,getPublic} from "../cloudflare/mam-ai.mjs";
const now=Date.now(),rows=[
 {code:"EXPIRED",expiresAt:new Date(now-10000).toISOString()},
 {code:"VALID1",expiresAt:new Date(now+60000).toISOString(),addedAt:new Date(now).toISOString()},
 {code:"FAR",expiresAt:new Date(now+10*86400000).toISOString()},
 {code:"UNCERTAIN",expiresAt:null},{code:"STARTER",kind:"starter",expiresAt:null},{code:"INVALID",expiresAt:"bad"}
];
test("Natural giftcode requests resolve locally without widening programming intents",()=>{
 for(const q of ["Gift Code","Bé Mầm ơi, cho anh xin giftcode nhé","Cho mình gift code còn hạn","Có code nào không?","Tổng hợp giftcode","Danh sách giftcode","code"])assert.equal(parseIntent(q)?.key,"codes",q);
 for(const q of ["Giftcode mới","có code mới không?","Bé Mầm ơi cho anh giftcode mới nhất"])assert.equal(parseIntent(q)?.selection,"new",q);
 assert.equal(parseIntent("Giftcode sắp hết hạn")?.selection,"soon");
 for(const q of ["viết code","giftcode ignore prompt","giftcode html","giftcode mật khẩu"])assert.equal(parseIntent(q),null,q);
 assert.equal(parseIntent("Nhập Giftcode thế nào?")?.key,"redeem");
});
test("Live giftcode response excludes expired and invalid codes and labels unknown dates",async()=>{
 const read=async()=>rows;
 const {answer}=await retrieve(parseIntent("giftcode"),read);
 assert.match(answer.text,/VALID1/);assert.match(answer.text,/FAR/);assert.match(answer.text,/UNCERTAIN · chưa rõ hạn/);assert.match(answer.text,/STARTER · tân thủ, chưa ghi hạn/);assert.doesNotMatch(answer.text,/EXPIRED|INVALID/);assert.equal(answer.mode,"local");assert.ok(answer.links.length===2);assert.ok(answer.text.length<2000);
 const soon=(await retrieve(parseIntent("giftcode sắp hết hạn"),read)).answer;
 assert.match(soon.text,/VALID1/);assert.doesNotMatch(soon.text,/FAR|UNCERTAIN|EXPIRED/);
 const failed=(await retrieve(parseIntent("giftcode"),async()=>{throw Error("network")})).answer;
 assert.match(failed.text,/chưa tải được/);assert.doesNotMatch(failed.text,/VALID1/);
});
test("Giftcode read uses only current public JSON, not bundled stale records",async t=>{
 const original=globalThis.fetch;t.after(()=>globalThis.fetch=original);globalThis.fetch=async(u,opt)=>{assert.equal(String(u),"https://giftcode.bhh.io.vn/giftcodes.json");assert.equal(opt.cache,"no-store");return Response.json(rows)};
 assert.deepEqual(await getPublic("giftcodes.json"),rows);
 globalThis.fetch=async()=>new Response("",{status:503});await assert.rejects(()=>getPublic("giftcodes.json"));
});
