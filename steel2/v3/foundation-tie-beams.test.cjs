"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const tie=require("./foundation-tie-beams.js");
const model={foundation:{supports:[
 {nodeId:"N1",x:0,y:0,z:0},{nodeId:"N2",x:0,y:0,z:6},{nodeId:"N3",x:12,y:0,z:6}
]}};
test("accepts explicitly defined route through real support coordinates",()=>{
 const r=tie.calculate(model,{paths:[{id:"GB-01",supportNodeIds:["N1","N2"],points:[{x:0,y:0,z:0},{x:0,y:0,z:6}]}]});
 assert.equal(r.pathCount,1);assert.equal(r.paths[0].lengthM,6);
});
test("rejects endpoints not coincident with support nodes",()=>{
 assert.throws(()=>tie.calculate(model,{paths:[{id:"GB-01",supportNodeIds:["N1","N2"],points:[{x:1,y:0,z:0},{x:0,y:0,z:6}]}]}),/ابتدا و انتهای مسیر/);
});
test("rejects unknown support IDs",()=>{
 assert.throws(()=>tie.calculate(model,{paths:[{id:"GB-01",supportNodeIds:["N1","NX"],points:[{x:0,y:0,z:0},{x:0,y:0,z:6}]}]}),/وجود ندارد/);
});
test("rejects missing intermediate support point",()=>{
 assert.throws(()=>tie.calculate(model,{paths:[{id:"GB-01",supportNodeIds:["N1","N2","N3"],points:[{x:0,y:0,z:0},{x:12,y:0,z:6}]}]}),/به ترتیب/);
});
test("rejects duplicate route IDs",()=>{
 assert.throws(()=>tie.calculate(model,{paths:[
 {id:"GB-01",supportNodeIds:["N1","N2"],points:[{x:0,y:0,z:0},{x:0,y:0,z:6}]},
 {id:"GB-01",supportNodeIds:["N1","N2"],points:[{x:0,y:0,z:0},{x:0,y:0,z:6}]}
 ]}),/شناسه یکتا/);
});
