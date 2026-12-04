"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {buildCases}=require("./crane-wheel-actions.js");
const model={nodes:[{id:"r1",x:0,y:5,z:0},{id:"r2",x:0,y:5,z:6},{id:"c1",x:0,y:0,z:0}],members:[{id:"rb1",start:"r1",end:"r2",sectionKey:"craneRunwayBeam"}]};
const meta={sourceReference:"سند سازنده، صفحه ۷",edition:"سری A، ویرایش ۱۴۰۵"};
test("builds separate wheel cases as global nodal loads in N",()=>{
 const r=buildCases(model,[{caseId:"CRANE_POS_A",wheelId:"W1",railId:"L",memberId:"rb1",nodeId:"r1",vertical_kN:80,longitudinal_kN:5,transverse_kN:3}],meta);
 const c=r.cases.CRANE_POS_A;
 assert.deepEqual(c.nodalLoads[0].values,[3000,-80000,5000,0,0,0]);
 assert.equal(c.totalVertical_kN,80);
 assert.equal(c.status,"input_complete_unverified");
});
test("rejects a node not exactly on a runway beam end",()=>{
 assert.throws(()=>buildCases(model,[{caseId:"A",wheelId:"W1",railId:"L",memberId:"rb1",nodeId:"c1",vertical_kN:80}],meta),/گره چرخ باید دقیقاً/);
});
test("rejects members not explicitly marked as crane runway beams",()=>{
 const m={...model,members:[{id:"rb1",start:"r1",end:"r2",sectionKey:"rafter"}]};
 assert.throws(()=>buildCases(m,[{caseId:"A",wheelId:"W1",railId:"L",memberId:"rb1",nodeId:"r1",vertical_kN:80}],meta),/craneRunwayBeam/);
});
test("rejects duplicate wheel ids within one case",()=>{
 const a=[{caseId:"A",wheelId:"W1",railId:"L",memberId:"rb1",nodeId:"r1",vertical_kN:80},{caseId:"A",wheelId:"W1",railId:"L",memberId:"rb1",nodeId:"r2",vertical_kN:80}];
 assert.throws(()=>buildCases(model,a,meta),/چرخ تکراری/);
});
test("requires manufacturer source and edition",()=>{
 assert.throws(()=>buildCases(model,[{caseId:"A",wheelId:"W1",railId:"L",memberId:"rb1",nodeId:"r1",vertical_kN:80}],{sourceReference:"",edition:"x"}),/منبع و ویرایش/);
});
test("rejects missing/non-finite wheel force values",()=>{
 assert.throws(()=>buildCases(model,[{caseId:"A",wheelId:"W1",railId:"L",memberId:"rb1",nodeId:"r1",vertical_kN:""}],meta),/نیروی قائم/);
});

test("rejects negative downward wheel reaction magnitude",()=>{
 assert.throws(()=>buildCases(model,[{caseId:"A",wheelId:"W1",railId:"L",memberId:"rb1",nodeId:"r1",vertical_kN:-80}],meta),/نامنفی باشد/);
});
