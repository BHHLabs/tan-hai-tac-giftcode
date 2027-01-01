import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("All 26 stone types and exact reference rolls present, levels 1–6",()=>{
 const src=read("meta.js"),catalog=JSON.parse(src.match(/const stoneCatalogue=(\[.*?\]);\n/)[1]);
 const items=JSON.parse(read("items.json")).items.filter(x=>x.category==="stones"),details=JSON.parse(read("item-details.json")).items;
 const expected=items.flatMap(i=>details[i.id].stats.filter(([k])=>k.startsWith("Possible roll ")).map(([k,v])=>({name:i.name,url:i.source,img:i.icon,stat:k+" · "+v})));
 assert.deepEqual(catalog,expected);assert.equal(new Set(catalog.map(x=>x.name)).size,26);assert.equal(catalog.length,211);
 assert.deepEqual([...new Set(catalog.map(x=>x.name.match(/(\d)★$/)[1]))].sort(),["1","2","3","4","5","6"]);
});
