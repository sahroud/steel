"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
require("./engine-core.js");
const engine=globalThis.SahroudSteel3D;
const api=require("./member-demand-3d.js");
const E=200e9,G=77e9,A=0.01,I=8.333333333333333e-6,J=1.6e-5,L=2;
function makeModel(load=[0,0,0]){
 return {nodes:[{id:"A",x:0,y:0,z:0},{id:"B",x:L,y:0,z:0}],
  members:[{id:"AB",start:"A",end:"B",type:"test-beam",sectionKey:"test",
   analysisLoad:{uniformLocal:load},sectionPropertyFingerprint:"fp-test",
   sectionOrientationVerified:true,sectionRollDeg:0}]};
}
const options={sectionResolver:()=>({E,G,A,Iy:I,Iz:I,J}),
 supports:[{nodeId:"A",fixedDofs:[0,1,2,3,4,5]}]};
test("recovers six section actions from the V3 solver for a cantilever tip load",()=>{
 const model=makeModel(),result=engine.analyze(model,{...options,nodalLoads:[{nodeId:"B",values:[0,-1000,0,0,0,0]}]});
 const recovered=api.extractCase(result,model),member=recovered.members[0];
 assert.equal(recovered.success,true);
 assert.equal(member.localAxesVerified,true);
 assert.equal(member.sectionOrientationVerified,true);
 assert.equal(member.sectionPropertyFingerprint,"fp-test");
 assert.ok(Math.abs(member.extrema.Vy.absolute-1000)<1e-6);
 assert.ok(Math.abs(member.extrema.Mz.absolute-2000)<1e-6);
 assert.ok(Math.abs(member.extrema.Mz.x)<1e-9);
});
test("recovers distributed-load shear and moment including the zero-shear station",()=>{
 const model=makeModel([0,-500,0]),result=engine.analyze(model,options);
 const member=api.extractCase(result,model).members[0];
 const mid=member.samples.find(x=>Math.abs(x.x-1)<1e-9);
 const tip=member.samples.find(x=>Math.abs(x.x-L)<1e-9);
 assert.ok(mid,"midspan station must be included");
 assert.ok(tip,"physical free end must be included");
 assert.ok(Math.abs(Math.abs(mid.Vy)-500)<1e-5);
 assert.ok(Math.abs(Math.abs(mid.Mz)-250)<1e-5);
 assert.ok(Math.abs(tip.Vy)<1e-6);
 assert.ok(Math.abs(tip.Mz)<1e-6);
 assert.ok(Math.abs(member.extrema.Mz.absolute-1000)<1e-5);
});
test("envelopes use each combination's own distributed-load source model",()=>{
 const modelA=makeModel([0,-250,0]),modelB=makeModel([0,-500,0]);
 const a=engine.analyze(modelA,options),b=engine.analyze(modelB,options);
 const envelope=api.envelope([
  {...a,loadCase:"SLS-A",combinationModel:modelA},
  {...b,loadCase:"ULS-B",combinationModel:modelB}
 ],modelA);
 assert.equal(envelope.caseCount,2);
 assert.equal(envelope.memberCount,1);
 assert.equal(envelope.members[0].components.Mz.combination,"ULS-B");
 assert.ok(Math.abs(envelope.members[0].components.Mz.absolute-1000)<1e-5);
});
test("rejects incomplete or duplicated member result coverage",()=>{
 const model=makeModel(),result=engine.analyze(model,options);
 assert.throws(()=>api.extractCase({...result,members:[]},model),/وجود ندارد/);
 assert.throws(()=>api.extractCase({...result,members:[result.members[0],result.members[0]]},model),/تکراری/);
});
test("rejects invalid local axes instead of silently publishing member demand",()=>{
 const model=makeModel(),result=engine.analyze(model,options);
 const bad={...result,members:result.members.map(m=>({...m,localAxes:{x:[1,0,0],y:[0,1,0],z:[0,0,-1]}}))};
 assert.throws(()=>api.extractCase(bad,model),/محورهای محلی/);
});

test("exports all six simultaneous force components for every combination and station",()=>{
 const modelA=makeModel([0,-250,0]),modelB=makeModel([0,-500,0]);
 const a=engine.analyze(modelA,options),b=engine.analyze(modelB,options);
 const result=api.envelope([
  {...a,loadCase:"SLS-A",combinationModel:modelA},
  {...b,loadCase:"ULS-B",combinationModel:modelB}
 ],modelA);
 assert.deepEqual(result.caseIds,["SLS-A","ULS-B"]);
 const member=result.members[0];
 assert.ok(member.candidates.length>=42);
 assert.ok(member.candidates.some(x=>x.combinationId==="SLS-A"));
 assert.ok(member.candidates.some(x=>x.combinationId==="ULS-B"));
 assert.deepEqual(Object.keys(member.candidates[0].values),["N","Vy","Vz","T","My","Mz"]);
});

test("preserves the canonical resolved section fingerprint through demand recovery",()=>{
 const model=makeModel();
 const canonical='["SAHROUD-SECTION-SI-v1","IPE300",0.00524]';
 model.members[0].sectionProperties={profile:"IPE300",A:0.00524,sectionPropertyFingerprint:canonical};
 model.members[0].sectionPropertyFingerprint=canonical;
 const result=engine.analyze(model,options);
 const recovered=api.extractCase(result,model).members[0];
 assert.equal(recovered.sectionPropertyFingerprint,canonical);
 assert.equal(recovered.sectionProperties.sectionPropertyFingerprint,canonical);
});
