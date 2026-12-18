"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const api=require("./member-design-readiness.js");
function fixture(){
 const members=[{id:"C1",length:6,sectionKey:"column",sectionOrientationVerified:true,sectionOrientationSource:"verified-fabrication-input",sectionPropertyFingerprint:"fp-C1",sectionRollDeg:0,localAxes:{x:[1,0,0],y:[0,1,0],z:[0,0,1]},localAxesVerified:true,
  sectionProperties:{profile:"Built-up I",A:.02,Iy:.00008,Iz:.0009,J:.000001,E:200e9,G:77e9,Wel_y:.00008,Wel_z:.00002,SxTop:.00008,SxBottom:.00009,Sy:.00002,geometryType:"built-up-I",geometryDimensionsMm:{h:600,b:300,tw:10,tf:16},sectionPropertyFingerprint:"fp-C1",sectionPropertySource:"test-source",sectionPropertyRevision:"R1",sectionOrientationVerified:true,sectionOrientationSource:"verified-fabrication-input"},stability:{schemaVersion:"SAHROUD-V3-MEMBER-STABILITY-1.1",compression:{applicable:true,effectiveLengthY_m:6,effectiveLengthZ_m:6,effectiveLengthMethod:"effective-length-factor",effectiveLengthMethodSource:"verified-frame-analysis-note",effectiveLengthFactorY:1,effectiveLengthFactorZ:1,endConditions:{y:{start:{restraintType:"pinned",source:"verified-end-detail"},end:{restraintType:"pinned",source:"verified-end-detail"}},z:{start:{restraintType:"pinned",source:"verified-end-detail"},end:{restraintType:"pinned",source:"verified-end-detail"}}},restraintVerified:true,endConditionSource:"verified-end-detail",restraintSource:"verified-bracing-detail"},lateralTorsional:{applicable:false,applicabilityRationale:"برای این عضو در مدل تعریف‌شده کنترل مربوط قابل اعمال تشخیص داده نشده است.",applicabilitySource:"member-engineering-classification-v1"},torsional:{applicable:false,applicabilityRationale:"برای این عضو در مدل تعریف‌شده کنترل مربوط قابل اعمال تشخیص داده نشده است.",applicabilitySource:"member-engineering-classification-v1"}}}];
 const demand={success:true,caseCount:1,caseIds:["ULS-1"],members:[{id:"C1",sectionPropertyFingerprint:"fp-C1",sectionOrientationVerified:true,sectionOrientationSource:"verified-fabrication-input",sectionRollDeg:0,localAxes:{x:[1,0,0],y:[0,1,0],z:[0,0,1]},localAxesVerified:true,candidates:[{combinationId:"ULS-1",x:0,values:{N:-1000,Vy:200,Vz:300,T:10,My:400,Mz:500}},{combinationId:"ULS-1",x:6,values:{N:-900,Vy:100,Vz:200,T:8,My:300,Mz:400}}]}]};
 return {model:{members},demand};
}
test("audits complete model-to-demand member coverage without claiming design approval",()=>{
 const {model,demand}=fixture(),r=api.audit(model,demand);
 assert.equal(r.success,true);assert.equal(r.complete,true,JSON.stringify({errors:r.errors,issues:r.rows[0]?.issues}));
 assert.equal(r.memberCount,1);assert.equal(r.inputReadyCount,1);
 assert.equal(r.designAssessableCount,0);assert.equal(r.designComplete,false);
 assert.equal(r.rows[0].designStatus,"NOT_ASSESSABLE");
});
test("reports missing member demand and extra demand identifiers",()=>{
 const {model,demand}=fixture();demand.members[0].id="OTHER";
 const r=api.audit(model,demand);
 assert.equal(r.complete,false);
 assert.ok(r.errors.some(x=>x.includes("تقاضا موجود نیست")));
 assert.ok(r.errors.some(x=>x.includes("خارج از مدل")));
});
test("rejects duplicate and blank model member identifiers in the audit",()=>{
 const {model,demand}=fixture();model.members.push({...model.members[0]});
 assert.equal(api.audit(model,demand).complete,false);
 model.members[1].id="";
 assert.equal(api.audit(model,demand).complete,false);
});
test("marks missing section properties and unverified orientation as incomplete",()=>{
 const {model,demand}=fixture();delete model.members[0].sectionProperties;model.members[0].sectionOrientationVerified=false;
 const r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("مقطع")));
 assert.ok(r.rows[0].issues.some(x=>x.includes("جهت نصب")));
});
test("requires all six simultaneous force components for every demand candidate",()=>{
 const {model,demand}=fixture();delete demand.members[0].candidates[0].values.Mz;
 const r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("بردار تقاضا")));
});
test("rejects demand stations outside member length and candidates without combination IDs",()=>{
 const {model,demand}=fixture();demand.members[0].candidates[0].x=7;delete demand.members[0].candidates[1].combinationId;
 const r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("خارج از طول")));
 assert.ok(r.rows[0].issues.some(x=>x.includes("شناسه ترکیب")));
});
test("rejects non-positive section properties and missing section geometry identity",()=>{
 const {model,demand}=fixture();model.members[0].sectionProperties.J=0;delete model.members[0].sectionProperties.geometryType;
 const r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("خاصیت مقطع J")));
 assert.ok(r.rows[0].issues.some(x=>x.includes("شناسنامه هندسی")));
});
test("requires valid local axes and confirmed section orientation",()=>{
 const {model,demand}=fixture();model.members[0].localAxesVerified=false;model.members[0].sectionOrientationVerified=false;
 const r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("محورهای محلی")));
 assert.ok(r.rows[0].issues.some(x=>x.includes("جهت نصب")));
});
test("rejects null and empty strings instead of silently treating them as zero",()=>{
 const {model,demand}=fixture();demand.members[0].candidates[0].values.Vy=null;demand.members[0].candidates[1].x="";
 const r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("تهی/غیرعددی")));
 assert.ok(r.rows[0].issues.some(x=>x.includes("ایستگاه")));
});
test("requires coverage of every load combination declared by the 3D demand package",()=>{
 const {model,demand}=fixture();demand.caseCount=2;
 const r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("پوشش ترکیبات بار")));
});
test("rejects duplicate combination-station candidates",()=>{
 const {model,demand}=fixture();demand.members[0].candidates.push({...demand.members[0].candidates[0]});
 const r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("تکراری")));
});
test("rejects boolean and whitespace force components and station coordinates",()=>{
 const {model,demand}=fixture();
 for(const bad of [true,false,"   "]){
  demand.members[0].candidates[0].values.Vy=bad;
  assert.equal(api.audit(model,demand).rows[0].inputStatus,"INCOMPLETE");
 }
 const x=fixture();x.demand.members[0].candidates[0].x=false;
 assert.equal(api.audit(x.model,x.demand).rows[0].inputStatus,"INCOMPLETE");
});
test("throws when the model or design-demand package is absent",()=>{
 assert.throws(()=>api.audit({members:[]},{}),/مدل اعضا/);
 const {model}=fixture();assert.throws(()=>api.audit(model,null),/بسته تقاضا/);
});

test("rejects unknown combination identifiers even when their count matches",()=>{
 const {model,demand}=fixture();demand.caseIds=["ULS-1","ULS-2"];demand.caseCount=2;
 demand.members[0].candidates.push({...demand.members[0].candidates[0],combinationId:"FAKE-2",x:3});
 const r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("در فهرست ترکیبات واقعی")));
 assert.ok(r.rows[0].issues.some(x=>x.includes("ترکیبات واقعی تحلیل")));
});
test("blocks missing, duplicate, or blank expected combination identity lists",()=>{
 const {model,demand}=fixture();delete demand.caseIds;
 assert.equal(api.audit(model,demand).complete,false);
 demand.caseIds=["ULS-1","ULS-1"];demand.caseCount=2;
 assert.equal(api.audit(model,demand).complete,false);
 demand.caseIds=["ULS-1",""];demand.caseCount=2;
 assert.equal(api.audit(model,demand).complete,false);
});

test("blocks stale section properties after analysis and changed local axes",()=>{const {model,demand}=fixture();demand.members[0].sectionPropertyFingerprint="old-fingerprint";let r=api.audit(model,demand);assert.equal(r.rows[0].inputStatus,"INCOMPLETE");assert.ok(r.rows[0].issues.some(x=>x.includes("پس از تحلیل تغییر")));demand.members[0].sectionPropertyFingerprint="fp-C1";demand.members[0].localAxes={x:[0,1,0],y:[-1,0,0],z:[0,0,1]};r=api.audit(model,demand);assert.ok(r.rows[0].issues.some(x=>x.includes("محورهای محلی مدل فعلی")));});
test("blocks missing analysis-time section fingerprints",()=>{const {model,demand}=fixture();delete demand.members[0].sectionPropertyFingerprint;const r=api.audit(model,demand);assert.equal(r.rows[0].inputStatus,"INCOMPLETE");assert.ok(r.rows[0].issues.some(x=>x.includes("زمان تحلیل")));});

test("rejects non-orthonormal or left-handed local axes",()=>{const {model,demand}=fixture();model.members[0].localAxes={x:[1,0,0],y:[0,1,0],z:[0,0,-1]};const r=api.audit(model,demand);assert.equal(r.rows[0].inputStatus,"INCOMPLETE");assert.ok(r.rows[0].issues.some(x=>x.includes("یکه، متعامد و راست‌گرد")));});
test("rejects disagreement between member and section property fingerprints",()=>{const {model,demand}=fixture();model.members[0].sectionProperties.sectionPropertyFingerprint="different";const r=api.audit(model,demand);assert.ok(r.rows[0].issues.some(x=>x.includes("ناسازگار")));});

test("requires section property source revision and orientation evidence before readiness",()=>{
 const {model,demand}=fixture();
 delete model.members[0].sectionProperties.sectionPropertySource;
 delete model.members[0].sectionProperties.sectionPropertyRevision;
 delete model.members[0].sectionOrientationSource;
 delete model.members[0].sectionProperties.sectionOrientationSource;
 delete demand.members[0].sectionOrientationSource;
 const r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("منبع خواص مقطع")));
 assert.ok(r.rows[0].issues.some(x=>x.includes("ویرایش/تاریخ منبع")));
 assert.ok(r.rows[0].issues.some(x=>x.includes("مرجع تأیید جهت نصب")));
});

test("blocks a section when a profile label exists but real dimensions are missing",()=>{
 const {model,demand}=fixture();
 delete model.members[0].sectionProperties.geometryDimensionsMm;
 const r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("ابعاد واقعی")));
});

test("prepares audit members with resolver properties, canonical fingerprints and analysis axes",()=>{
 const {model,demand}=fixture();
 const prepared=api.prepareAuditModel(model,demand,member=>member.sectionProperties);
 assert.equal(prepared.members[0].sectionPropertyFingerprint,"fp-C1");
 assert.equal(prepared.members[0].sectionProperties,model.members[0].sectionProperties);
 assert.deepEqual(prepared.members[0].localAxes,demand.members[0].localAxes);
 assert.equal(prepared.members[0].localAxesVerified,true);
 assert.equal(api.audit(prepared,demand).complete,true);
});
test("stops audit preparation when section resolver cannot resolve a member",()=>{
 const {model,demand}=fixture();
 assert.throws(()=>api.prepareAuditModel(model,demand,()=>null),/خواص مقطع عضو/);
});

test("does not accept legacy stability payloads as current detailed evidence",()=>{
 const {model,demand}=fixture();
 model.members[0].stability.schemaVersion="SAHROUD-V3-MEMBER-STABILITY-1.0";
 const r=api.audit(model,demand);
 assert.equal(r.complete,false);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("نسخه داده‌های پایداری عضو قدیمی")));
});
test("blocks readiness when stability and restraint evidence is absent",()=>{
 const {model,demand}=fixture();delete model.members[0].stability;
 const r=api.audit(model,demand);
 assert.equal(r.complete,false);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("پایداری و مهاربندی")));
});
test("requires explicit verified effective lengths and restraint evidence for applicable stability checks",()=>{
 const {model,demand}=fixture();
 model.members[0].stability.compression.effectiveLengthY_m=null;
 model.members[0].stability.compression.restraintVerified=false;
 model.members[0].stability.lateralTorsional={applicable:true,unbracedLength_m:7,restraintVerified:false,restraintSource:""};
 const r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("effectiveLengthY_m")));
 assert.ok(r.rows[0].issues.some(x=>x.includes("تأیید نشده")));
 assert.ok(r.rows[0].issues.some(x=>x.includes("طول فیزیکی عضو بیشتر است")));
});
test("requires documented applicability decisions when a stability mode is declared not applicable",()=>{
 const {model,demand}=fixture();
 model.members[0].stability.torsional={applicable:false,applicabilityRationale:"",applicabilitySource:""};
 const r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("دلیل عدم شمول")));
 assert.ok(r.rows[0].issues.some(x=>x.includes("مرجع تعیین عدم شمول")));
});

test("allows effective buckling lengths above physical member length when explicitly specified",()=>{
 const {model,demand}=fixture();
 model.members[0].stability.compression.effectiveLengthY_m=7.2;
 model.members[0].stability.compression.effectiveLengthZ_m=6.5;
 const r=api.audit(model,demand);
 assert.equal(r.rows[0].issues.some(x=>x.includes("effectiveLengthY_m")),false);
 assert.equal(r.rows[0].issues.some(x=>x.includes("effectiveLengthZ_m")),false);
});

test("does not accept candidate geometry braces as verified member restraint evidence",()=>{
 const {model,demand}=fixture();
 model.members[0].candidateBraces=[
  {id:"BRACE-CANDIDATE-1",candidate:true,memberId:"C1",restraintDirection:"lateral"},
  {id:"BRACE-CANDIDATE-2",candidate:true,memberId:"C1",restraintDirection:"torsional"}
 ];
 model.members[0].stability.compression.restraintVerified=false;
 model.members[0].stability.lateralTorsional={applicable:true,unbracedLength_m:3,restraintVerified:false,restraintSource:""};
 model.members[0].stability.torsional={applicable:true,unbracedLength_m:3,restraintVerified:false,restraintSource:""};
 const r=api.audit(model,demand);
 assert.equal(r.complete,false);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("مهار/شرایط انتهایی")));
 assert.ok(r.rows[0].issues.some(x=>x.includes("با جزئیات واقعی تأیید نشده")));
 assert.equal(r.designComplete,false);
 assert.equal(r.rows[0].designStatus,"NOT_ASSESSABLE");
});


test("v1.1 detailed stability schema fails closed until end conditions, K factors, restraint stations and load position are documented",()=>{
 const {model,demand}=fixture(),s=model.members[0].stability;
 s.schemaVersion="SAHROUD-V3-MEMBER-STABILITY-1.1";
 s.compression.endConditions={y:{start:{},end:{}},z:{start:{},end:{}}};
 delete s.compression.effectiveLengthFactorY;delete s.compression.effectiveLengthFactorZ;
 s.compression.effectiveLengthMethod="effective-length-factor";
 s.compression.effectiveLengthMethodSource="approved calculation note";
 s.lateralTorsional={applicable:true,unbracedLength_m:6,restraintVerified:true,restraintSource:"approved drawing"};
 let r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("ضریب طول مؤثر")));
 assert.ok(r.rows[0].issues.some(x=>x.includes("بازه‌بندی طول مهارنشده")));
 assert.ok(r.rows[0].issues.some(x=>x.includes("محل اعمال بار نسبت به مرکز برش")));
 s.compression.effectiveLengthFactorY=1;s.compression.effectiveLengthFactorZ=1;
 for(const axis of ["y","z"])for(const end of ["start","end"])
  s.compression.endConditions[axis][end]={restraintType:"pinned",source:"connection drawing D-01"};
 s.lateralTorsional.segments=[{startStation_m:0,endStation_m:6,source:"approved drawing D-02"}];
 s.lateralTorsional.restraintPoints=[{station_m:3,direction:"lateral",restraintType:"discrete",stiffnessValue:1000,stiffnessUnit:"N/m",connectionDetail:"brace-to-rafter connection D-02",verified:true,source:"approved drawing D-02"}];
 s.lateralTorsional.loadApplication={position:"top-flange",eccentricityFromShearCenter_m:0.1,source:"load application detail D-03"};
 r=api.audit(model,demand);
 assert.equal(r.rows[0].issues.some(x=>x.includes("ضریب طول مؤثر")),false);
 assert.equal(r.rows[0].issues.some(x=>x.includes("بازه‌بندی طول مهارنشده")),false);
 assert.equal(r.rows[0].issues.some(x=>x.includes("محل اعمال بار نسبت به مرکز برش")),false);
 s.torsional={applicable:true,unbracedLength_m:6,restraintVerified:true,restraintSource:"approved torsional restraint drawing",
  requiresWarpingConstant:true,segments:[{startStation_m:0,endStation_m:6,source:"approved torsional restraint drawing"}],
  restraintPoints:[{station_m:0,direction:"torsional",restraintType:"other",stiffnessValue:2000,stiffnessUnit:"N.m/rad",connectionDetail:"diaphragm detail D-04",verified:true,source:"approved torsional restraint drawing"}]};
 r=api.audit(model,demand);
 assert.ok(r.rows[0].issues.some(x=>x.includes("ثابت تابیدگی Iw")));
 model.members[0].sectionProperties.Iw_m6=1e-8;
 r=api.audit(model,demand);
 assert.equal(r.rows[0].issues.some(x=>x.includes("ثابت تابیدگی Iw")),false);
 assert.equal(r.designComplete,false);
 assert.equal(r.rows[0].designStatus,"NOT_ASSESSABLE");
});

test("requires explicit verification of geometric purlin-piece continuity before readiness",()=>{
 const {model,demand}=fixture();
 model.members[0].sectionKey="roofPurlin";
 model.members[0].pieceId="PURLIN-ROW-1";
 model.members[0].pieceContinuityVerified=false;
 model.members[0].pieceContinuitySource="geometric-row-continuity-assumption";
 const r=api.audit(model,demand);
 assert.equal(r.complete,false);
 assert.ok(r.rows[0].issues.some(x=>x.includes("پیوستگی پرلین")));
});


test("readiness gate rejects under-specified semi-rigid end evidence and accepts only complete documented fields",()=>{
 const {model,demand}=fixture(),s=model.members[0].stability;
 s.compression.endConditions.y.start={restraintType:"partially-restrained",source:"connection drawing D-05"};
 let r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("سختی، واحد و جزئیات اتصال")));
 assert.equal(r.designComplete,false);
 assert.equal(r.rows[0].designStatus,"NOT_ASSESSABLE");
 Object.assign(s.compression.endConditions.y.start,{stiffnessValue:1250,stiffnessUnit:"kN.m/rad",connectionDetail:"approved semi-rigid end-plate detail D-05"});
 r=api.audit(model,demand);
 assert.equal(r.rows[0].issues.some(x=>x.includes("سختی، واحد و جزئیات اتصال")),false);
 assert.equal(r.designComplete,false);
 assert.equal(r.rows[0].designStatus,"NOT_ASSESSABLE");
});

test("readiness gate rejects unrecognized restraint point types even when other evidence is present",()=>{
 const {model,demand}=fixture(),s=model.members[0].stability;
 s.lateralTorsional={applicable:true,unbracedLength_m:6,restraintVerified:true,restraintSource:"approved drawing",
  segments:[{startStation_m:0,endStation_m:6,source:"approved drawing"}],
  restraintPoints:[{station_m:3,direction:"lateral",restraintType:"brace",stiffnessValue:1000,stiffnessUnit:"N/m",connectionDetail:"connection D-02",verified:true,source:"approved drawing"}],
  loadApplication:{position:"top-flange",eccentricityFromShearCenter_m:0.1,source:"load application detail"}};
 let r=api.audit(model,demand);
 assert.equal(r.rows[0].inputStatus,"INCOMPLETE");
 assert.ok(r.rows[0].issues.some(x=>x.includes("نوع مهار، جزئیات اتصال")));
 s.lateralTorsional.restraintPoints[0].restraintType="discrete";
 r=api.audit(model,demand);
 assert.equal(r.rows[0].issues.some(x=>x.includes("نوع مهار، جزئیات اتصال")),false);
 assert.equal(r.designComplete,false);
 assert.equal(r.rows[0].designStatus,"NOT_ASSESSABLE");
});
