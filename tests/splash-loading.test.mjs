import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
const source=read("splash.js"),css=read("splash.css");
function fixture({navigation="navigate",reduced=false,readyState="loading",standalone=false}={}){
 const nodes=[],docEvents=new Map(),windowEvents=new Map(),timers=new Map();let handle=0;
 function node(tag){return {tag,children:[],classes:new Set(),attrs:{},className:"",append(...args){this.children.push(...args)},setAttribute(k,v){this.attrs[k]=v},classList:{add(k){this.owner.classes.add(k)}},addEventListener(k,f){this[k]=f},remove(){this.removed=true}}}
 const document={readyState,currentScript:{src:"https://giftcode.bhh.io.vn/splash.js?v=4"},body:{prepend(n){n.classList.owner=n;nodes.push(n)}},createElement:node,addEventListener(k,f){docEvents.set(k,f)},removeEventListener(k){docEvents.delete(k)}};
 const window={navigator:{standalone},location:{href:"https://giftcode.bhh.io.vn/doi-hinh/"},performance:{getEntriesByType:()=>[{type:navigation}]},matchMedia:()=>({matches:reduced}),addEventListener(k,f){windowEvents.set(k,f)},removeEventListener(k){windowEvents.delete(k)}};
 const sandbox={window,document,URL,setTimeout(f,ms){timers.set(++handle,{f,ms});return handle},clearTimeout(k){timers.delete(k)}};
 const run=()=>vm.runInNewContext(source,sandbox);
 return {run,nodes,docEvents,windowEvents,timers};
}
test("Decorated loading veil on website and PWA full entry; skip reload and history",()=>{
 for(const standalone of [false,true]){const x=fixture({standalone});x.run();x.run();assert.equal(x.nodes.length,1);const mark=x.nodes[0].children[0];assert.ok(mark.children.some(x=>x.textContent==="Sổ Tay HTDC"));assert.equal(mark.children[1].children[1].src,"https://giftcode.bhh.io.vn/assets/mam-hai-tac.webp?v=3");assert.match(mark.children.at(-1).textContent,/Đang mở/)}
 for(const navigation of ["reload","back_forward"]){const x=fixture({navigation});x.run();assert.equal(x.nodes.length,0)}
 const late=fixture({readyState:"interactive"});late.run();assert.equal(late.nodes.length,0);
});
test("Real readiness hides instantly with reduced motion, otherwise short fade and hard timeout",()=>{
 const x=fixture();x.run();assert.equal([...x.timers.values()][0].ms,1100);x.docEvents.get("DOMContentLoaded")();assert.ok(x.nodes[0].classes.has("htdc-launch-leave"));assert.ok([...x.timers.values()].some(t=>t.ms===200));x.nodes[0].transitionend();assert.equal(x.nodes[0].removed,true);assert.equal(x.timers.size,0);
 const r=fixture({reduced:true});r.run();r.docEvents.get("DOMContentLoaded")();assert.equal(r.nodes[0].removed,true);assert.equal(r.timers.size,0);
 const slow=fixture();slow.run();[...slow.timers.values()][0].f();assert.equal(slow.nodes[0].removed,true);
});
test("All nine pages load the illustrated splash, no external media, no pointer blocking",()=>{
 assert.match(css,/pointer-events:none/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/assets\/loading-ocean\.webp/);
 const art=fs.readFileSync(new URL("../assets/loading-ocean.webp",import.meta.url));assert.ok(art.length<180000);assert.equal(art.toString("ascii",8,12),"WEBP");
 for(const p of ["index.html","cam-nang/index.html","chien-ham/index.html","doi-hinh/index.html","huong-dan/index.html","meta/index.html","tai-game/index.html","ung-ho/index.html","vat-pham/index.html"]){const html=read(p);assert.match(html,/splash\.js\?v=4/);assert.match(html,/splash\.css\?v=3/);assert.match(html,/mascot\.js\?v=11/);assert.match(html,/mascot\.css\?v=10/)}
});
