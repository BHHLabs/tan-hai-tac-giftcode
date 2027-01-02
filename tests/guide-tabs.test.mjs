import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const code=fs.readFileSync(new URL("../guide-tabs.js",import.meta.url),"utf8");
const html=fs.readFileSync(new URL("../huong-dan/index.html",import.meta.url),"utf8");
const ids=["nhap-giftcode","tam-tinh-dai-chien"];
function setup(hash=""){
 const events=new Map(),attrs=()=>new Map();
 const links=ids.map(id=>({dataset:{guideTopic:id},events:new Map(),attr:attrs(),addEventListener(k,f){this.events.set(k,f)},setAttribute(k,v){this.attr.set(k,v)},removeAttribute(k){this.attr.delete(k)}}));
 const panels=ids.map(id=>({dataset:{guidePanel:id},hidden:false}));
 let url=new URL("https://giftcode.bhh.io.vn/huong-dan/"+hash),scrolls=0,push=0;
 const loc={get href(){return url.href},get hash(){return url.hash},set hash(v){url.hash=v;window.dispatchEvent({type:"hashchange"})}};
 const nav={querySelectorAll:()=>links};
 const main={dataset:{},querySelector:()=>nav,querySelectorAll:()=>panels};
 const window={BHH_EN_DICTIONARY:{},scrollY:0,scrollTo(){scrolls++},addEventListener(k,f){events.set(k,f)},dispatchEvent(e){events.get(e.type)?.(e)}};
 const history={state:{},replaceState(state,_title,href){this.state=state;url=new URL(href)},pushState(state,_title,href){this.state=state;url=new URL(href);push++}};
 class HashChangeEvent{constructor(type,props){this.type=type;Object.assign(this,props)}}
 vm.runInNewContext(code,{document:{querySelector:()=>main},window,history,location:loc,URL,AbortController,HashChangeEvent});
 return {links,panels,main,loc,window,history,counts:()=>({push,scrolls}),click(i){let prevented=false;links[i].events.get("click")({button:0,preventDefault(){prevented=true}});assert.equal(prevented,true)},navigate(hash){url.hash=hash;window.dispatchEvent({type:"popstate"})}};
}
test("Guide has two real linked panels and retains official content",()=>{
 for(const id of ids){assert.match(html,new RegExp('id="'+id+'" href="#'+id+'"'));assert.match(html,new RegExp('data-guide-panel="'+id+'"'))}
 assert.equal((html.match(/class="step"/g)||[]).length,4);
 assert.match(html,/Hướng dẫn tham gia Tam Tinh Đại Chiến/);
 assert.match(html,/guide-tabs.js\?v=1/);
 assert.match(fs.readFileSync(new URL("../spa.js",import.meta.url),"utf8"),/\["huong-dan\/","guide-tabs\.js\?v=1"\]/);
});
test("Default giftcode, switching 3v3 hides giftcode and does not scroll",()=>{
 const x=setup();assert.deepEqual(x.panels.map(p=>p.hidden),[false,true]);assert.equal(x.links[0].attr.get("aria-current"),"location");
 x.click(1);assert.deepEqual(x.panels.map(p=>p.hidden),[true,false]);assert.equal(x.loc.hash,"#tam-tinh-dai-chien");assert.equal(x.links[1].attr.get("aria-current"),"location");
 x.click(1);assert.deepEqual(x.counts(),{push:1,scrolls:0});x.click(0);assert.deepEqual(x.panels.map(p=>p.hidden),[false,true]);
});
test("Direct 3v3 deep link and browser history preserve guide selection",()=>{
 const x=setup("#tam-tinh-dai-chien");assert.deepEqual(x.panels.map(p=>p.hidden),[true,false]);x.navigate("#nhap-giftcode");assert.deepEqual(x.panels.map(p=>p.hidden),[false,true]);x.navigate("#tam-tinh-dai-chien");assert.deepEqual(x.panels.map(p=>p.hidden),[true,false]);x.navigate("#unknown");assert.deepEqual(x.panels.map(p=>p.hidden),[false,true]);
});
