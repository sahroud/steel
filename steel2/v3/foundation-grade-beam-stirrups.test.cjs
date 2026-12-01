"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
require("./foundation-tie-beam-section.js");
const bbs=require("./foundation-bbs.js");
const {calculate}=require("./foundation-grade-beam-stirrups.js");
const sectionInput={widthMm:500,heightMm:600,coverMm:40,stirrupDiaMm:10,clearSpacingMm:25,topCount:3,topDiaMm:14,bottomCount:3,bottomDiaMm:14};
const path={id:"GB01",points:[{x:0,y:0,z:0},{x:0,y:0,z:6}]};
function input(overrides={}){return {paths:[path],section:{widthMm:500,heightMm:600},sectionInput,bottomElevationM:0,maxSpacingMm:200,endOffsetMm:50,bendRadiusMm:12,...overrides};}
test("creates uniformly distributed closed 3D stirrups and respects maximum spacing",()=>{
 const r=calculate(input());
 assert.equal(r.totalStirrups,31);
 assert.equal(r.bars.length,31);
 assert.ok(r.routes[0].actualSpacingMm<=200);
 assert.equal(r.bars[0].points.length,13);
 assert.equal(r.bars[0].arcTriples.length,4);
 assert.equal(r.bars[0].diameterMm,10);\n assert.equal(r.clearanceChecks.length,6);\n assert.ok(r.clearanceChecks.every(x=>x.pass&&x.clearanceMm>=-0.5));
 const row=bbs.calculate({bars:[r.bars[0]]}).rows[0];
 const expected=2*(410-24)+2*(510-24)+2*Math.PI*12;
 assert.ok(Math.abs(row.centrelinePathMm-expected)<1e-6);
 assert.equal(r.bars[0].points[0].z,50);
 assert.equal(r.bars[30].points[0].z,5950);
});
test("rotates stirrup section plane for east-west route",()=>{
 const p={id:"GB02",points:[{x:1,y:0,z:2},{x:7,y:0,z:2}]};
 const r=calculate(input({paths:[p]}));
 assert.notEqual(r.bars[0].points[0].z,2000);
 assert.equal(r.bars[0].points[0].x,1050);
});
test("uses explicit bottom elevation and entered centreline radius",()=>{
 const r=calculate(input({bottomElevationM:-0.8,bendRadiusMm:15}));
 assert.equal(r.bars[0].points[0].y,-800+45);
 assert.equal(r.bars[0].arcTriples[0].bendRadiusMm,15);
});
test("rejects corners, slopes and invalid bend radius",()=>{
 const corner={id:"C",points:[{x:0,y:0,z:0},{x:0,y:0,z:3},{x:3,y:0,z:3}]};
 assert.throws(()=>calculate(input({paths:[corner]})),/شکست یا گوشه/);
 const slope={id:"S",points:[{x:0,y:0,z:0},{x:0,y:0.1,z:6}]};
 assert.throws(()=>calculate(input({paths:[slope]})),/شیب قائم/);
 assert.throws(()=>calculate(input({bendRadiusMm:300})),/شعاع محور خم/);\n assert.throws(()=>calculate(input({bendRadiusMm:25})),/تداخل هندسی میلگرد طولی/);
});
test("requires explicit spacing, end offset and elevation",()=>{
 assert.throws(()=>calculate(input({maxSpacingMm:undefined})),/maxSpacingMm/);
 assert.throws(()=>calculate(input({endOffsetMm:undefined})),/endOffsetMm/);
 assert.throws(()=>calculate(input({bottomElevationM:undefined})),/تراز زیر شناژ/);
});
test("rejects section that fails project minimums",()=>{
 assert.throws(()=>calculate(input({sectionInput:{...sectionInput,topCount:2}})),/حداقل‌های پروژه/);
});
console.log("foundation-grade-beam-stirrups: 6 test groups passed");
