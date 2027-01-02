import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {makeFireworks,burstVectors,canShowFireworks} from '../season-fireworks.mjs';
test("Fireworks only on Tết, honors admin off and accessibility preferences",()=>{
 assert.equal(canShowFireworks('tet',{fireworksEnabled:true}),true);
 for(const theme of ['default','christmas','valentine','national-day','new-year'])assert.equal(canShowFireworks(theme,{}),false);
 assert.equal(canShowFireworks('tet',{fireworksEnabled:false}),false);
 for(const k of ['reduced','contrast','forced','saveData','hidden'])assert.equal(canShowFireworks('tet',{}, {[k]:true}),false);
 const w=JSON.parse(fs.readFileSync(new URL('../welcome.json',import.meta.url)));
 assert.equal(w.backgroundMotion,false);assert.equal(w.bannerMotion,false);assert.equal(w.fireworksEnabled,true);
});
test("Two independent rockets ascend then burst radially, no click interception",()=>{
 const doc={createElement(tag){return {tag,children:[],style:{setProperty(k,v){this[k]=v}},append(x){this.children.push(x)},setAttribute(k,v){this[k]=v}}}};
 for(const mobile of [true,false]){const layer=makeFireworks(doc,mobile);assert.equal(layer.children.length,2);for(const b of layer.children){assert.equal(b.children.length,mobile?13:19);assert.equal(b.children[0].className,'bhh-tet-rocket');assert.equal(b.children[1].className,'bhh-tet-spark')}}
 for(const [x,y] of burstVectors(18,71))assert.ok(Math.hypot(x,y)<=71.01);
 const css=fs.readFileSync(new URL('../season-fireworks.css',import.meta.url),'utf8');assert.match(css,/pointer-events:none/);assert.match(css,/translate3d\(0,160px,0\)/);assert.match(css,/bhh-tet-burst/);
 for(const p of ['index.html','meta/index.html','doi-hinh/index.html','cam-nang/index.html','chien-ham/index.html','vat-pham/index.html','huong-dan/index.html','tai-game/index.html','ung-ho/index.html'])assert.match(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'),/season-fireworks\.mjs\?v=1/);
});
