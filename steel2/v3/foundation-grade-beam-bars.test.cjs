"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
global.SahroudSteelGradeBeamSection=require("./foundation-tie-beam-section.js");
const {calculate}=require("./foundation-grade-beam-bars.js");
const sectionInput={widthMm:500,heightMm:600,coverMm:40,stirrupDiaMm:10,clearSpacingMm:25,topCount:3,topDiaMm:14,bottomCount:3,bottomDiaMm:14};
const path={id:"GB01",description:"straight",supportNodeIds:["A","B"],points:[{x:0,y:0,z:0},{x:0,y:0,z:6}]};
function input(overrides={}){return {paths:[path],section:{widthMm:500,heightMm:600},sectionInput,bottomElevationM:0,...overrides};}
test("maps 3 top and 3 bottom bars into true 3D coordinates for a north-south route",()=>{
 const r=calculate(input());
 assert.equal(r.totalBars,6);
 assert.equal(r.bars.length,6);
 assert.equal(r.bars[0].points[0].x,-(500-2*(40+10)-14)/2);
 assert.equal(r.bars[0].points[0].y,600-40-10-7);
 assert.equal(r.bars[0].points[1].z,6000);
 assert.equal(r.status,"geometry_only");
});
test("rotates the section transverse axis for an east-west route",()=>{
 const p={...path,points:[{x:1,y:0,z:2},{x:7,y:0,z:2}]};
 const r=calculate(input({paths:[p]}));
 assert.equal(r.bars[0].points[0].x,1000);
 assert.ok(r.bars[0].points[0].z!==2000);
});
test("uses explicit bottom elevation",()=>{
 const r=calculate(input({bottomElevationM:-0.8}));
 assert.equal(r.bars[0].points[0].y,-800+600-40-10-7);
});
test("rejects a cornered route instead of inventing miter geometry",()=>{
 const p={...path,points:[{x:0,y:0,z:0},{x:0,y:0,z:3},{x:3,y:0,z:3}]};
 assert.throws(()=>calculate(input({paths:[p]})),/شکست\/گوشه/);
});
test("rejects sloped route, invalid section and missing elevation",()=>{
 assert.throws(()=>calculate(input({paths:[{...path,points:[{x:0,y:0,z:0},{x:0,y:0.1,z:6}]}]})),/تراز قائم/);
 assert.throws(()=>calculate(input({sectionInput:{...sectionInput,topCount:2}})),/حداقل‌های تعریف‌شده/);
 assert.throws(()=>calculate(input({bottomElevationM:undefined})),/تراز زیر شناژ/);
});
test("retains all intermediate collinear route points and unique bar marks",()=>{
 const p={...path,points:[{x:0,y:0,z:0},{x:0,y:0,z:2},{x:0,y:0,z:6}]};
 const r=calculate(input({paths:[p]}));
 assert.equal(r.bars[0].points.length,3);
 assert.equal(new Set(r.bars.map(b=>b.mark)).size,6);
});
console.log("foundation-grade-beam-bars: 6 test groups passed");
