"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const api=require("./member-stability-input.js");
const model=()=>({members:[{id:"M1",length:6},{id:"M2",length:4}]});
test("template follows actual member IDs and leaves every engineering choice blank",()=>{
 const p=api.createTemplate(model());
 assert.equal(p.schema,api.SCHEMA);
 assert.deepEqual(Object.keys(p.members),["M1","M2"]);
 assert.deepEqual(p.memberLengths,{M1:6,M2:4});
 assert.equal(p.members.M1.compression.applicable,null);
 assert.equal(p.members.M1.compression.effectiveLengthY_m,"");
 assert.equal(p.members.M1.lateralTorsional.unbracedLength_m,"");
 assert.equal(p.members.M1.torsional.restraintVerified,false);
});
test("template refuses blank or duplicate model member identity",()=>{
 assert.throws(()=>api.createTemplate({members:[{id:"M1"},{id:"M1"}]}),/خالی یا تکراری/);
 assert.throws(()=>api.createTemplate({members:[{id:""}]}),/خالی یا تکراری/);
});
test("attaches member stability data by exact ID without mutating source model",()=>{
 const m=model(),payload=api.createTemplate(m);
 payload.members.M1.compression.applicable=true;
 const out=api.attach(m,payload);
 assert.equal(out.members[0].stability.compression.applicable,true);
 assert.equal(out.members[1].stability.compression.applicable,null);
 assert.equal(m.members[0].stability,undefined);
});
test("missing member data stays absent so readiness audit can fail closed",()=>{
 const m=model(),out=api.attach(m,{schema:api.SCHEMA,members:{M1:{}}});
 assert.deepEqual(out.members[0].stability,{});
 assert.equal(out.members[1].stability,undefined);
});
test("rejects wrong schema and IDs not present in the current model",()=>{
 assert.throws(()=>api.attach(model(),{schema:"old",members:{}}),/schema/);
 assert.throws(()=>api.attach(model(),{schema:api.SCHEMA,members:{M9:{}}}),/خارج از مدل/);
});


test("v1.1 template exposes explicit end conditions, effective-length method and restraint station fields without defaults",()=>{
 const p=api.createTemplate(model()),s=p.members.M1;
 assert.equal(p.schema,"SAHROUD-V3-MEMBER-STABILITY-1.1");
 assert.equal(s.schemaVersion,p.schema);
 assert.equal(s.compression.effectiveLengthMethod,"");
 assert.equal(s.compression.effectiveLengthFactorY,"");
 assert.equal(s.compression.endConditions.y.start.restraintType,null);
 assert.deepEqual(s.lateralTorsional.segments,[]);
 assert.deepEqual(s.lateralTorsional.restraintPoints,[]);
 assert.equal(s.lateralTorsional.loadApplication.position,null);
 assert.equal(s.torsional.requiresWarpingConstant,null);
});

test("detailed compression validation requires both end conditions, K factors and cited method",()=>{
 const m={id:"M1",length:6,stability:api.createTemplate(model()).members.M1};
 const s=m.stability.compression;s.applicable=true;
 assert.ok(api.detailedIssues(m,"compression").some(x=>x.includes("روش تعیین طول مؤثر")));
 s.effectiveLengthMethod="effective-length-factor";s.effectiveLengthMethodSource="approved calculation note";
 s.effectiveLengthFactorY=1;s.effectiveLengthFactorZ=1;
 for(const axis of ["y","z"])for(const end of ["start","end"]){
  s.endConditions[axis][end]={restraintType:"pinned",source:"connection drawing D-01"};
 }
 assert.deepEqual(api.detailedIssues(m,"compression"),[]);
 s.endConditions.y.start.restraintType="unknown";
 assert.ok(api.detailedIssues(m,"compression").some(x=>x.includes("نامشخص/نامعتبر")));
 s.endConditions.y.start.restraintType="partially-restrained";
 assert.ok(api.detailedIssues(m,"compression").some(x=>x.includes("سختی، واحد و جزئیات")));
 s.endConditions.y.start.stiffnessValue=1250;
 s.endConditions.y.start.stiffnessUnit="kN.m/rad";
 s.endConditions.y.start.connectionDetail="semi-rigid end-plate connection detail D-05";
 assert.deepEqual(api.detailedIssues(m,"compression"),[]);
});

test("detailed LTB validation requires contiguous member coverage and verified physical restraint details",()=>{
 const m={id:"M1",length:6,stability:api.createTemplate(model()).members.M1};
 const s=m.stability.lateralTorsional;s.applicable=true;
 assert.ok(api.detailedIssues(m,"lateralTorsional").length>0);
 s.segments=[{startStation_m:0,endStation_m:3,source:"shop drawing D-02"},{startStation_m:3,endStation_m:6,source:"shop drawing D-02"}];
 s.restraintPoints=[{station_m:3,direction:"lateral",restraintType:"discrete",stiffnessValue:1000,stiffnessUnit:"N/m",connectionDetail:"brace-to-rafter bolted detail D-02",verified:true,source:"approved shop drawing D-02"}];
 s.loadApplication={position:"top-flange",eccentricityFromShearCenter_m:0.15,source:"load application detail D-03"};
 assert.deepEqual(api.detailedIssues(m,"lateralTorsional"),[]);
 s.restraintPoints[0].restraintType="";
 assert.ok(api.detailedIssues(m,"lateralTorsional").some(x=>x.includes("نوع مهار")));
 s.restraintPoints[0].restraintType="discrete";
 assert.deepEqual(api.detailedIssues(m,"lateralTorsional"),[]);
 s.segments[1].startStation_m=3.2;
 assert.ok(api.detailedIssues(m,"lateralTorsional").some(x=>x.includes("هم‌پوشان")));
});

test("detailed torsional mode requires explicit warping applicability and complete restraint evidence",()=>{
 const m={id:"M1",length:6,stability:api.createTemplate(model()).members.M1};
 const s=m.stability.torsional;s.applicable=true;s.requiresWarpingConstant=null;
 assert.ok(api.detailedIssues(m,"torsional").some(x=>x.includes("Iw صریحاً تعیین نشده")));
 s.requiresWarpingConstant=true;
 s.segments=[{startStation_m:0,endStation_m:6,source:"approved restraint layout"}];
 s.restraintPoints=[{station_m:0,direction:"torsional",restraintType:"diaphragm",stiffnessValue:2000,stiffnessUnit:"N.m/rad",connectionDetail:"diaphragm connection D-04",verified:true,source:"approved detail D-04"}];
 s.requiresWarpingConstant=true;
 assert.deepEqual(api.detailedIssues(m,"torsional"),[]);
});

test("keeps previously saved v1.0 payloads attachable without rewriting their engineering values",()=>{
 const m=model();
 const legacy={schema:"SAHROUD-V3-MEMBER-STABILITY-1.0",members:{M1:{compression:{applicable:null},lateralTorsional:{applicable:null},torsional:{applicable:null}}}};
 const out=api.attach(m,legacy);
 assert.deepEqual(out.members[0].stability,legacy.members.M1);
});
