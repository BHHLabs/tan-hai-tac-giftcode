import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import fs from "node:fs";
import worker from "../cloudflare/admin-worker.mjs";
const ids=["12345678-1234-4123-8123-123456789abc","22345678-1234-4123-8123-123456789abc"];
const src="source:pvp-first-freeze", bhh="bhh:pvp-control-heal";
function fixture(){
 const sql=new DatabaseSync(":memory:");
 sql.exec(fs.readFileSync(new URL("../cloudflare/stats-schema.sql",import.meta.url),"utf8"));
 const db={prepare(q){const bound=args=>({first:async()=>sql.prepare(q).get(...args),all:async()=>({results:sql.prepare(q).all(...args)}),run:async()=>({meta:{changes:sql.prepare(q).run(...args).changes}})});return {...bound([]),bind:(...args)=>bound(args)}}};
 async function req(payload,origin="https://giftcode.bhh.io.vn"){const r=await worker.fetch(new Request("https://test.invalid/api/team-ratings",{method:payload?"POST":"GET",headers:{Origin:origin,"Content-Type":"application/json"},...(payload?{body:JSON.stringify(payload)}:{})}),{STATS_DB:db});return [r.status,await r.json()]}
 return {sql,req};
}
test("Anonymous team ratings persist, update, isolate teams and preserve site rating",async t=>{
 const existing=globalThis.fetch;t.after(()=>globalThis.fetch=existing);
 globalThis.fetch=async url=>{const path=new URL(url).pathname;assert.ok(["/team-members.json","/team-suggestions.json"].includes(path));return Response.json({teams:[{id:path.includes("members")?"pvp-first-freeze":"pvp-control-heal"}]})};
 const {sql,req}=fixture(),rate=(id,team,stars)=>req({action:"rate",id,team,stars});
 assert.deepEqual(await req(),[200,{ratings:{}}]);
 assert.equal((await rate(ids[0],src,5))[0],200);assert.equal((await rate(ids[1],src,3))[0],200);assert.equal((await rate(ids[0],bhh,2))[0],200);
 let [status,d]=await req({action:"list",id:ids[0]});assert.equal(status,200);assert.deepEqual(d.ratings[src],{average:4,count:2,mine:5});assert.deepEqual(d.ratings[bhh],{average:2,count:1,mine:2});
 assert.equal((await rate(ids[0],src,5))[1].ratings[src].count,2);
 assert.equal((await rate(ids[0],src,1))[0],429);
 sql.exec("UPDATE team_ratings SET updated_ms=0");d=(await rate(ids[0],src,1))[1];assert.deepEqual(d.ratings[src],{average:2,count:2,mine:1});
 assert.equal((await req())[1].ratings[src].mine,null);
 assert.equal(sql.prepare("SELECT COUNT(*) n FROM team_ratings WHERE voter=?").get(ids[0]).n,0);
 assert.equal(sql.prepare("SELECT rating_count FROM stats_totals").get().rating_count,0);
 assert.equal((await rate(ids[0],"source:fake",5))[0],404);
 const day=sql.prepare("SELECT day FROM team_rating_daily").get().day;sql.prepare("UPDATE team_rating_daily SET events=500 WHERE day=?").run(day);
 assert.equal((await rate(crypto.randomUUID(),src,5))[0],429);
});
test("Reject malformed vote, extra fields, invalid origin before database",async()=>{
 const {req}=fixture();
 for(const body of [{action:"rate",id:"fake",team:src,stars:5},{action:"rate",id:ids[0],team:src,stars:0},{action:"rate",id:ids[0],team:src,stars:6},{action:"rate",id:ids[0],team:src,stars:5,email:"x"},{action:"rate",id:ids[0],team:"fake",stars:5}])assert.equal((await req(body))[0],400);
 assert.equal((await req({action:"list",id:ids[0]},"https://other.test"))[0],403);
});
test("All three team card presentations share stable rating key and SPA version",()=>{
 const js=fs.readFileSync(new URL("../teams.js",import.meta.url),"utf8");assert.match(js,/rate\(card,"source:"\+card.id/);assert.match(js,/rate\(card,"source:"\+x.t.id/);assert.match(js,/rate\(card,"bhh:"\+t.id/);assert.match(js,/action:"rate",team,stars:selected/);assert.match(fs.readFileSync(new URL("../spa.js",import.meta.url),"utf8"),/teams\.js\?v=10/);
});
