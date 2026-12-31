import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import worker from "../cloudflare/admin-worker.mjs";

const ids=["default","01234567-89ab-4def-8123-456789abcdef"];
const initial={enabled:true,selectedId:ids[0],tracks:[
 {id:ids[0],title:"Fixture A",src:"assets/sea-music.mp3",updatedAt:"2026-01-01T00:00:00.000Z"},
 {id:ids[1],title:"Fixture B",src:"assets/music/"+ids[1]+".mp3",updatedAt:"2026-01-01T00:00:00.000Z"}
],updatedAt:"2026-01-01T00:00:00.000Z"};
const clone=x=>JSON.parse(JSON.stringify(x));
const publicSrc=fs.readFileSync(new URL("../sea-music.js",import.meta.url),"utf8");
const norm=vm.runInNewContext(publicSrc.slice(publicSrc.indexOf("function norm("),publicSrc.indexOf("function savePosition("))+"\nnorm");
test("Public player preserves legacy tracks and skips disabled tracks, not audio files",()=>{
 assert.equal(norm(initial).tracks.length,2);
 const x=clone(initial);
 x.tracks[0].enabled=false;x.selectedId=ids[1];
 assert.equal(norm(x).tracks.length,1);assert.equal(norm(x).tracks[0].id,ids[1]);
 x.tracks[1].enabled=false;x.selectedId=null;
 assert.equal(norm(x).tracks.length,0);
 const legacy={enabled:true,title:"Fixture",src:"assets/sea-music.mp3",updatedAt:""};
 assert.equal(norm(legacy).tracks.length,1);
});
test("Authenticated track toggles are metadata-only, preserve global state, select playable default and reject stale requests",async()=>{
 const env={ADMIN_PASSWORD:"dummy-password-for-tests-only",GITHUB_TOKEN:"fixture-only"};
 const headers={Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64"),Origin:"https://local.test","X-BHH-Admin":"1","Content-Type":"application/json"};
 let config=clone(initial),sha="a".repeat(40),head="b".repeat(40),pending,tree,blobCount=0,writes=0;
 const originalFetch=globalThis.fetch;
 globalThis.fetch=async (url,opts={})=>{
  const u=new URL(url);assert.match(u.pathname,/^\/repos\/BHHLabs\/tan-hai-tac-giftcode\//);
  const p=u.pathname.replace("/repos/BHHLabs/tan-hai-tac-giftcode","");
  if(p==="/git/ref/heads/main")return Response.json({object:{sha:head}});
  if(p==="/contents/music.json")return Response.json({encoding:"base64",content:Buffer.from(JSON.stringify(config)).toString("base64"),sha});
  if(p==="/git/commits/"+head)return Response.json({tree:{sha:"c".repeat(40)}});
  if(p==="/git/blobs"){const v=JSON.parse(opts.body);assert.equal(v.encoding,"base64");pending=JSON.parse(Buffer.from(v.content,"base64").toString("utf8"));blobCount++;return Response.json({sha:(blobCount+16).toString(16).padStart(40,"0")})}
  if(p==="/git/trees"){tree=JSON.parse(opts.body).tree;assert.equal(tree.length,1);assert.equal(tree[0].path,"music.json");assert.ok(tree[0].sha);return Response.json({sha:"d".repeat(40)})}
  if(p==="/git/commits"){assert.equal(JSON.parse(opts.body).parents[0],head);return Response.json({sha:(writes+64).toString(16).padStart(40,"0")})}
  if(p==="/git/refs/heads/main"){const body=JSON.parse(opts.body);assert.equal(body.force,false);head=body.sha;sha=tree[0].sha;config=pending;writes++;return Response.json({object:{sha:head}})}
  throw Error("Unexpected GitHub call "+p);
 };
 const req=(path,body,h=headers)=>new Request("https://local.test/api/music"+path,{method:"PUT",headers:h,body:JSON.stringify(body)});
 const send=async(path,body,code=200,h=headers)=>{const r=await worker.fetch(req(path,body,h),env);assert.equal(r.status,code);return r.json()};
 try{
  const a=await send("/track-state",{sha,id:ids[0],enabled:false});
  assert.equal(a.config.selectedId,ids[1]);assert.equal(a.config.tracks[0].enabled,false);assert.equal(a.config.enabled,true);assert.equal(a.config.tracks[0].src,initial.tracks[0].src);assert.equal(a.config.tracks[0].updatedAt,initial.tracks[0].updatedAt);
  assert.equal(writes,1);
  await send("/track-state",{sha:"a".repeat(40),id:ids[1],enabled:false},409);assert.equal(writes,1);
  await send("/track-state",{sha,id:ids[1],enabled:"false"},400);
  await send("/default",{sha,id:ids[0]},400);
  const notAuth=await worker.fetch(req("/track-state",{sha,id:ids[1],enabled:false},{...headers,Authorization:""}),env);assert.equal(notAuth.status,401);
  await send("/track-state",{sha,id:ids[1],enabled:false},403,{...headers,Origin:"https://foreign.test"});
  assert.equal(writes,1);
  const b=await send("/track-state",{sha,id:ids[1],enabled:false});assert.equal(b.config.selectedId,null);assert.equal(b.config.tracks.length,2);assert.equal(b.config.enabled,true);assert.equal(norm(b.config).tracks.length,0);
  const noOp=await send("/track-state",{sha,id:ids[1],enabled:false});assert.equal(noOp.sha,sha);assert.equal(writes,2);
  await send("/state",{sha,enabled:false});
  const c=await send("/track-state",{sha,id:ids[0],enabled:true});assert.equal(c.config.selectedId,ids[0]);assert.equal(c.config.enabled,false);
  const d=await send("/state",{sha,enabled:true});assert.equal(d.config.enabled,true);assert.equal(norm(d.config).tracks.length,1);
  assert.equal(writes,5);assert.equal(blobCount,5);
 }finally{globalThis.fetch=originalFetch}
});
test("Malformed enabled flags are rejected by worker read",async()=>{
 const originalFetch=globalThis.fetch;const env={ADMIN_PASSWORD:"dummy-password-for-tests-only",GITHUB_TOKEN:"fixture-only"};
 const x=clone(initial);x.tracks[1].enabled="false";
 globalThis.fetch=async()=>Response.json({encoding:"base64",content:Buffer.from(JSON.stringify(x)).toString("base64"),sha:"a".repeat(40)});
 try{const r=await worker.fetch(new Request("https://local.test/api/music",{headers:{Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64")}}),env);assert.equal(r.status,502)}finally{globalThis.fetch=originalFetch}
});

test("Admin list renders per-track controls, sends toggle request and updates status",async()=>{
 const env={ADMIN_PASSWORD:"dummy-password-for-tests-only"};
 const r=await worker.fetch(new Request("https://local.test/admin.js",{headers:{Authorization:"Basic "+Buffer.from("admin:"+env.ADMIN_PASSWORD).toString("base64")}}),env);
 assert.equal(r.status,200);
 const src=await r.text();
 const start=src.indexOf(';(()=>{const $=id=>document.getElementById(id),form=$("music-form")');
 const stop=src.indexOf("\n\n;(()=>",start+1);
 assert.ok(start>=0&&stop>start);
 class Node {
  constructor(){this.children=[];this.listeners={};this.value="";this.files=[];this.checked=false;this.disabled=false}
  addEventListener(name,fn){this.listeners[name]=fn}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(){this.children=[]}
 }
 const names=["music-form","music-title","music-file","music-rights","music-save","music-toggle","music-status","music-current","music-tracks","music-reload"];
 const nodes=Object.fromEntries(names.map(x=>[x,new Node()]));
 const document={getElementById:id=>nodes[id],createElement:()=>new Node()};
 let config=clone(initial),sha="a".repeat(40),request;
 const fetch=async(path,opts)=>{
  if(path==="/api/music")return Response.json({config,sha,writeReady:true});
  assert.equal(path,"/api/music/track-state");assert.equal(opts.method,"PUT");
  request=JSON.parse(opts.body);config.tracks[0].enabled=request.enabled;config.selectedId=ids[1];sha="b".repeat(40);
  return Response.json({config,sha,writeReady:true});
 };
 vm.runInNewContext(src.slice(start,stop),{document,fetch,confirm:()=>true});
 await new Promise(resolve=>setTimeout(resolve,20));
 const first=nodes["music-tracks"].children[0];const button=first.children[1].children.find(n=>n.textContent==="Tắt bài");assert.ok(button);assert.equal(button.disabled,false);
 button.listeners.click();
 await new Promise(resolve=>setTimeout(resolve,20));
 assert.deepEqual(request,{sha:"a".repeat(40),id:ids[0],enabled:false});
 const row=nodes["music-tracks"].children[0];assert.equal(row.children[0].textContent,"Đã tắt");
 assert.ok(row.children[1].children.some(n=>n.textContent==="Bật bài"));
 assert.ok(row.children[1].children.find(n=>n.textContent==="Chọn mặc định").disabled);
});
