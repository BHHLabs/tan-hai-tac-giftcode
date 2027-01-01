import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import fs from "node:fs";
import worker from "../cloudflare/admin-worker.mjs";
const schema=fs.readFileSync(new URL("../cloudflare/stats-schema.sql",import.meta.url),"utf8");
function fixture(){
 const sql=new DatabaseSync(":memory:");sql.exec(schema);
 const db={prepare(q){return {bind(...args){return {first:async()=>sql.prepare(q).get(...args),run:async()=>({meta:{changes:sql.prepare(q).run(...args).changes}})}},first:async()=>sql.prepare(q).get(),run:async()=>({meta:{changes:sql.prepare(q).run().changes}})}}};
 async function req(payload,headers={}){const r=await worker.fetch(new Request("https://example.test/api/public-stats",{method:payload?"POST":"GET",headers:{Origin:"https://giftcode.bhh.io.vn","Content-Type":"application/json",...headers},...(payload?{body:JSON.stringify(payload)}:{})}),{STATS_DB:db});return [r.status,await r.json()]}
 return {sql,req};
}
const id="12345678-1234-4123-8123-123456789abc";
test("Guest can load, rate 5, reload, deduplicate and change after cooldown without losing old ratings",async()=>{
 const {sql,req}=fixture();
 sql.prepare("INSERT INTO site_ratings VALUES(?,?,?,?)").run("legacy-hash",4,"2026-12-31",0);
 sql.prepare("INSERT INTO site_ratings VALUES(?,?,?,?)").run("acct:old",3,"2026-12-31",0);
 let [status,data]=await req({action:"rating",id});assert.equal(status,200);assert.equal(data.myRating,null);
 [status,data]=await req({action:"rate",id,stars:5});assert.equal(status,200);assert.equal(data.myRating,5);assert.equal(data.ratingCount,3);assert.equal(data.guestRatingCount,1);assert.equal(data.legacyRatingCount,1);assert.equal(data.verifiedRatingCount,1);assert.equal(data.average,4);
 [status,data]=await req({action:"rating",id});assert.equal(data.myRating,5);
 [status,data]=await req({action:"rate",id,stars:5});assert.equal(data.ratingCount,3);
 [status]=await req({action:"rate",id,stars:2});assert.equal(status,429);
 sql.exec("UPDATE site_ratings SET updated_ms=0 WHERE id LIKE 'guest:%'");
 [status,data]=await req({action:"rate",id,stars:2});assert.equal(status,200);assert.equal(data.ratingCount,3);assert.equal(data.average,3);
 assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM site_ratings WHERE id=?").get(id).n,0);
});
test("Reject invalid ID, invalid stars, unexpected fields, foreign origin and invalid bearer",async()=>{
 const {req}=fixture();
 for(const body of [{action:"rate",id:"fake",stars:5},{action:"rate",id,stars:6},{action:"rate",id,stars:0},{action:"rate",id,stars:5,email:"x"},{action:"rating",id:"fake"}])assert.equal((await req(body))[0],400);
 assert.equal((await req({action:"rate",id,stars:5},{Origin:"https://unknown.example"}))[0],403);
 assert.notEqual((await req({action:"rate",id,stars:5},{Authorization:"Bearer invalid"}))[0],200);
});
test("Guest rate limit is enforced on new ratings, no duplicate count",async()=>{
 const {sql,req}=fixture();
 const day=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 sql.prepare("INSERT INTO stats_daily(day,rating_events) VALUES(?,500)").run(day);
 assert.equal((await req({action:"rate",id,stars:5}))[0],429);
 assert.equal((await req())[1].ratingCount,0);
});
