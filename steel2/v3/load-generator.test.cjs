"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {generate}=require("./load-generator.js");
const model=(roofType="gable")=>{
 const nodes=[],members=[];
 [0,6,12].forEach((x,i)=>{
  const y=x===6?6:0;
  nodes.push({id:"P"+i+"A",x,y,z:0},{id:"P"+i+"B",x,y,z:6});
  members.push({id:"PURLIN-"+i,start:"P"+i+"A",end:"P"+i+"B",sectionKey:"roofPurlin",row:"R"+i});
 });
 return {nodes,members,geometry:{span:12,roofType,frames:[0,6]}};
};
const inputs=extra=>({
 deadLoad:.5,liveLoad:.75,snowLoad:1,snowRegion:3,snowImportance:1,snowExposure:1,
 snowThermal:1,roofSurface:"slippery",roofSlope:20,
 windwardWallNet:0,leewardWallNet:0,windwardRoofNet:0,leewardRoofNet:0,
 windwardEndWallNet:0,leewardEndWallNet:0,...extra
});
const engine={makeTransform(){return {axes:{x:[1,0,0],y:[0,1,0],z:[0,0,1]}};}};
const rowLoad=(result,row)=>result.cases.SNOW_UNBALANCED_LEFT.model.members.find(m=>m.row===row).analysisLoad.uniformLocal[1];
test("no asymmetric snow cases are generated without explicit user factors",()=>{
 const out=generate(model(),inputs({}),engine);
 assert.ok(out.cases.BALANCED_SNOW_ROOF);
 assert.equal(out.cases.SNOW_UNBALANCED_LEFT,undefined);
 assert.equal(out.cases.SNOW_UNBALANCED_RIGHT,undefined);
});
test("asymmetric snow cases use explicit side factors and tributary overlap at ridge",()=>{
 const out=generate(model(),inputs({
  snowUnbalancedLeftFactor:0,snowUnbalancedRightFactor:2,
  snowUnbalancedEdition:"۱۳۹۸",snowUnbalancedReference:"مبحث ششم، بند و شکل مربوط"
 }),engine);
 assert.ok(out.cases.SNOW_UNBALANCED_LEFT);
 assert.ok(out.cases.SNOW_UNBALANCED_RIGHT);
 assert.ok(Math.abs(rowLoad(out,"R0"))<1e-9);
 assert.ok(rowLoad(out,"R2")<0);
 const reverse=out.cases.SNOW_UNBALANCED_RIGHT.model.members.find(m=>m.row==="R0").analysisLoad.uniformLocal[1];
 assert.ok(reverse<0);
 assert.ok(Math.abs(reverse-rowLoad(out,"R2"))<1e-9);
 const center=out.cases.SNOW_UNBALANCED_LEFT.model.members.find(m=>m.row==="R1").analysisLoad.uniformLocal[1];
 const reverseCenter=out.cases.SNOW_UNBALANCED_RIGHT.model.members.find(m=>m.row==="R1").analysisLoad.uniformLocal[1];
 assert.ok(Math.abs(center-reverseCenter)<1e-9);
 assert.equal(out.cases.SNOW_UNBALANCED_LEFT.factors.left,0);
 assert.equal(out.cases.SNOW_UNBALANCED_LEFT.factors.right,2);
 assert.match(out.cases.SNOW_UNBALANCED_LEFT.basis,/user-entered factors/);
});
test("asymmetric snow factors require both slopes and a traceable reference",()=>{
 assert.throws(()=>generate(model(),inputs({snowUnbalancedLeftFactor:1}),engine),/هر دو شیب/);
 assert.throws(()=>generate(model(),inputs({snowUnbalancedLeftFactor:1,snowUnbalancedRightFactor:1}),engine),/مرجع و ویرایش/);
 assert.throws(()=>generate(model(),inputs({snowUnbalancedLeftFactor:-1,snowUnbalancedRightFactor:1,snowUnbalancedEdition:"۱۳۹۸",snowUnbalancedReference:"مبحث ششم"}),engine),/نامنفی/);
});
test("asymmetric gable snow pattern is rejected for mono-slope roofs",()=>{
 assert.throws(()=>generate(model("mono"),inputs({
  snowUnbalancedLeftFactor:1,snowUnbalancedRightFactor:1,
  snowUnbalancedEdition:"۱۳۹۸",snowUnbalancedReference:"مبحث ششم"
 }),engine),/سقف تک‌شیب/);
});
