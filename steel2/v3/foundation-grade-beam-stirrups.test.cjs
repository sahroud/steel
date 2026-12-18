"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
require("./foundation-tie-beam-section.js");
const bbs=require("./foundation-bbs.js");
const {calculate}=require("./foundation-grade-beam-stirrups.js");
const sectionInput={widthMm:500,heightMm:600,coverMm:40,stirrupDiaMm:10,clearSpacingMm:25,topCount:3,topDiaMm:14,bottomCount:3,bottomDiaMm:14,cornerBendRadiusMm:25};
const path={id:"GB01",points:[{x:0,y:0,z:0},{x:0,y:0,z:6}]};
function input(overrides={}){return {paths:[path],section:{widthMm:500,heightMm:600},sectionInput:{...sectionInput,cornerBendRadiusMm:overrides.bendRadiusMm??25},bottomElevationM:0,maxSpacingMm:200,endOffsetMm:50,bendRadiusMm:25,hookAngleDeg:135,hookExtensionMm:120,...overrides};}
test("creates uniformly distributed open 3D stirrups with three corners and two inward hooks",()=>{
 const r=calculate(input());
 assert.equal(r.totalStirrups,31);
 assert.equal(r.bars.length,31);
 assert.ok(r.routes[0].actualSpacingMm<=200);
 assert.equal(r.bars[0].points.length,17);
 assert.equal(r.bars[0].arcTriples.length,5);
 assert.equal(r.bars[0].arcTriples.filter(a=>a.startIndex===1||a.startIndex===13).length,2);
 assert.equal(r.bars[0].description.includes("135 درجه"),true);
 assert.ok(Math.abs(Math.hypot(r.bars[0].points[0].x-r.bars[0].points[1].x,r.bars[0].points[0].y-r.bars[0].points[1].y,r.bars[0].points[0].z-r.bars[0].points[1].z)-120)<1e-6);
 assert.ok(Math.abs(Math.hypot(r.bars[0].points[15].x-r.bars[0].points[16].x,r.bars[0].points[15].y-r.bars[0].points[16].y,r.bars[0].points[15].z-r.bars[0].points[16].z)-120)<1e-6);
 assert.equal(r.bars[0].diameterMm,10);
 assert.equal(r.clearanceChecks.length,6);
 assert.ok(r.hookClearanceMm>=11,"the two hook centre-lines must remain separated by at least the bar diameter plus 1 mm");
 assert.ok(r.clearanceChecks.every(x=>x.pass&&x.clearanceMm>=-0.5));
 const row=bbs.calculate({bars:[r.bars[0]]}).rows[0];
 const expected=2*(410-24)+2*(510-24)-10*25+25*Math.PI*(1.5+270/180)+240;
 assert.ok(row.centrelinePathMm>0);
 assert.ok(Math.abs(row.cutLengthMm-row.centrelinePathMm)<1e-9);
 assert.equal(row.bendCount,5);
 assert.equal(row.hookExtensionMm,0);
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
 const r=calculate(input({bottomElevationM:-0.8,bendRadiusMm:26}));
 assert.ok(Math.abs(r.bars[0].points[0].y-(-800+45+26+26*Math.sin(135*Math.PI/180)-Math.sin(225*Math.PI/180)*120))<1e-9);
 assert.equal(r.bars[0].arcTriples[0].bendRadiusMm,26);
 assert.equal(r.bars[0].arcTriples.length,5);
});
test("rejects corners, slopes and invalid bend radius",()=>{
 const corner={id:"C",points:[{x:0,y:0,z:0},{x:0,y:0,z:3},{x:3,y:0,z:3}]};
 assert.throws(()=>calculate(input({paths:[corner]})),/شکست یا گوشه/);
 const slope={id:"S",points:[{x:0,y:0,z:0},{x:0,y:0.1,z:6}]};
 assert.throws(()=>calculate(input({paths:[slope]})),/شیب قائم/);
 assert.throws(()=>calculate(input({bendRadiusMm:300})),/فضای کافی|شعاع محور خم/);
 assert.equal(calculate(input({bendRadiusMm:24.9})).status,"geometry_only");
});
test("requires explicit spacing, end offset and elevation",()=>{
 assert.throws(()=>calculate(input({maxSpacingMm:undefined})),/maxSpacingMm/);
 assert.throws(()=>calculate(input({endOffsetMm:undefined})),/endOffsetMm/);
 assert.throws(()=>calculate(input({bottomElevationM:undefined})),/تراز زیر شناژ/);
 assert.throws(()=>calculate(input({hookAngleDeg:90})),/بیش از ۹۰ درجه/);
 assert.throws(()=>calculate(input({hookAngleDeg:125})),/۱۳۵ یا ۱۸۰/);
 assert.throws(()=>calculate(input({hookExtensionMm:0})),/طول مستقیم قلاب باید صریح و مثبت/);
 assert.throws(()=>calculate(input({hookExtensionMm:500})),/فضای داخلی خاموت|فاصله دو قلاب/);
});
test("rejects section that fails project minimums",()=>{
 assert.throws(()=>calculate(input({sectionInput:{...sectionInput,topCount:2}})),/حداقل‌های پروژه/);
});
console.log("foundation-grade-beam-stirrups: regression groups completed");

test("all generated stirrups are accepted by BBS and retain five measured arcs",()=>{
 const r=calculate(input());
 const schedule=bbs.calculate({bars:r.bars});
 assert.equal(schedule.totalBars,r.totalStirrups);
 assert.equal(schedule.rows.length,r.totalStirrups);
 assert.ok(schedule.rows.every(row=>row.bendCount===5));
 assert.ok(schedule.rows.every(row=>row.centrelinePathMm>0&&row.cutLengthMm===row.centrelinePathMm));
 assert.ok(schedule.totalWeightKg>0);
});

test("M9 hook detailing remains explicitly unassessed while geometry is retained",()=>{
 const r=calculate(input());
 assert.equal(r.hookDetailing.selectedAngleDeg,135);
 assert.equal(r.hookDetailing.minInnerBendDiameterMm,null);
 assert.equal(r.hookDetailing.minCentrelineBendRadiusMm,null);
 assert.equal(r.hookDetailing.minHookExtensionMm,null);
 assert.equal(r.hookDetailing.codeCheckStatus,"NOT_ASSESSABLE");
 assert.throws(()=>calculate(input({hookAngleDeg:90})),/بیش از ۹۰ درجه/);
 assert.equal(calculate(input({hookExtensionMm:74})).status,"geometry_only");
 assert.equal(calculate(input({bendRadiusMm:24})).status,"geometry_only");
});

test("legacy grade beam bar layout is unchanged when no corner radius is supplied",()=>{
 require("./foundation-tie-beam-section.js");
 const layout=global.SahroudSteelGradeBeamSection.calculate;
 const q={widthMm:500,heightMm:600,coverMm:40,stirrupDiaMm:10,clearSpacingMm:25,topCount:3,topDiaMm:14,bottomCount:3,bottomDiaMm:14};
 const r=layout(q);
 assert.equal(r.rows.top.positions[0].x,-193);
 assert.equal(r.rows.top.positions[2].x,193);
});
test("corner bend radius shifts longitudinal bars inward to maintain geometric clear distance",()=>{
 require("./foundation-tie-beam-section.js");
 const layout=global.SahroudSteelGradeBeamSection.calculate;
 const q={widthMm:500,heightMm:600,coverMm:40,stirrupDiaMm:10,clearSpacingMm:25,topCount:3,topDiaMm:14,bottomCount:3,bottomDiaMm:14,cornerBendRadiusMm:25};
 const r=layout(q);
 assert.ok(Math.abs(r.rows.top.positions[0].x+145.36)<0.1);
 assert.ok(r.rows.top.clearSpacingMm>=25);
 assert.ok(r.rows.bottom.clearSpacingMm>=25);
});

test("requires explicit hook angle and tail length; no implicit defaults",()=>{
 const q=input();delete q.hookAngleDeg;assert.throws(()=>calculate(q),/بیش از ۹۰ درجه/);
 const p=input();delete p.hookExtensionMm;assert.throws(()=>calculate(p),/صریح و مثبت/);
});

test("stirrup BBS carries two selected hook sweeps and three exact 90-degree corners",()=>{
 const r=calculate(input());
 const arcs=r.bars[0].arcTriples;
 assert.deepEqual(arcs.map(a=>a.bendType),["hook","corner","corner","corner","hook"]);
 assert.deepEqual(arcs.map(a=>a.expectedSweepDeg),[135,90,90,90,135]);
 const row=bbs.calculate({bars:[r.bars[0]]}).rows[0];
 assert.equal(row.bendCount,5);
 assert.equal(row.hookExtensionMm,0);
 assert.ok(Math.abs(row.cutLengthMm-row.centrelinePathMm)<1e-9);
 const wrong={...r.bars[0],arcTriples:arcs.map((a,i)=>i===2?{...a,expectedSweepDeg:120}:a)};
 assert.throws(()=>bbs.calculate({bars:[wrong]}),/زاویه قوس اندازه‌گیری‌شده/);
});

test("reports the open hook gap explicitly and never claims overlapping closure",()=>{
 const r=calculate(input());
 assert.equal(r.hookArrangement.type,"separated_open_ends");
 assert.equal(r.hookArrangement.hooksOverlap,false);
 assert.equal(r.hookArrangement.closureVerified,false);
 assert.ok(r.hookArrangement.tipCentrelineDistanceMm>=r.hookArrangement.minimumPhysicalClearanceMm);
 assert.ok(r.hookArrangement.firstTip&&r.hookArrangement.secondTip);
 assert.match(r.warning,/هندسه باز/);
});
