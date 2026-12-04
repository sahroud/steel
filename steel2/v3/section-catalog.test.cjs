"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
global.window=global;
require("./section-catalog.js");
const api=global.SahroudSteelSections;
const model={nodes:[{id:"A",x:0,y:0,z:0},{id:"B",x:2,y:0,z:0}],
 members:[{id:"M1",start:"A",end:"B",sectionKey:"column"}]};
test("section catalog template carries explicit design and orientation metadata defaults",()=>{
 const c=api.template(),p=c.groups.column;
 assert.equal(p.sectionRollDeg,0);
 assert.equal(p.orientationVerified,false);
 assert.equal(p.SxTop_cm3,null);
 assert.equal(p.SxBottom_cm3,null);
 assert.equal(p.Sy_cm3,null);
 assert.equal(p.Wel_y_cm3,null);
 assert.equal(p.Wel_z_cm3,null);
 assert.equal(p.Wpl_y_cm3,null);
 assert.equal(c.units.sectionModulus,"cm3");
});
test("resolver converts section moduli to SI and carries source and orientation provenance",()=>{
 const c=api.template();
 c.groups.column={profile:"Built-up I test",A_cm2:50,Iy_cm4:7000,Iz_cm4:500,J_cm4:20,
   SxTop_cm3:450,SxBottom_cm3:420,Sy_cm3:75,Wel_y_cm3:450,Wel_z_cm3:75,Wpl_y_cm3:500,Wpl_z_cm3:90,geometryType:"built-up-I",
  geometryDimensionsMm:{h:500,b:200,tw:8,tf:12},sectionRollDeg:90,orientationVerified:true,
  orientationSource:"checked-against-shop-drawing",source:"test-source",sourceRevision:"R1",sourceUrl:"https://example.invalid/section"};
 const p=api.resolve(model,c)(model.members[0]);
 assert.ok(Math.abs(p.SxTop-450e-6)<1e-12);
 assert.ok(Math.abs(p.SxBottom-420e-6)<1e-12);
 assert.ok(Math.abs(p.Sy-75e-6)<1e-12);
 assert.ok(Math.abs(p.Wel_y-450e-6)<1e-12);
 assert.ok(Math.abs(p.Wel_z-75e-6)<1e-12);
 assert.ok(Math.abs(p.Wpl_y-500e-6)<1e-12);
 assert.ok(Math.abs(p.Wpl_z-90e-6)<1e-12);
 assert.equal(p.sectionRollDeg,90);
 assert.equal(p.sectionOrientationVerified,true);
 assert.equal(p.sectionOrientationSource,"checked-against-shop-drawing");
 assert.equal(p.sectionPropertySource,"test-source");
 assert.deepEqual(p.geometryDimensionsMm,{h:500,b:200,tw:8,tf:12});
});
test("missing design moduli and orientation produce warnings without blocking elastic analysis",()=>{
 const c=api.template();
 Object.assign(c.groups.column,{profile:"IPE300",A_cm2:52.4,Iy_cm4:7773.47,Iz_cm4:563.69,J_cm4:14.78});
 const v=api.validate(model,c);
 assert.equal(v.valid,true);
 assert.ok(v.warnings.some(x=>x.includes("Wel_y")));
 assert.ok(v.warnings.some(x=>x.includes("جهت نصب")));
});
test("assignProfile never invents strength moduli or verified orientation",()=>{
 const c=api.template();
 api.assignProfile(c,"column","IPE300");
 assert.equal(c.groups.column.SxTop_cm3,null);
 assert.ok(c.groups.column.Wel_y_cm3>0);
 assert.ok(c.groups.column.Wel_z_cm3>0);
 assert.ok(c.groups.column.Wpl_y_cm3>0);
 assert.ok(c.groups.column.Wpl_z_cm3>0);
 assert.deepEqual(c.groups.column.geometryDimensionsMm,{h:300,b:150,tw:8,tf:10});
 assert.ok(c.groups.column.sourceUrl.includes("stalatube.fi"));
 assert.equal(c.groups.column.orientationVerified,false);
 assert.equal(c.groups.column.sectionRollDeg,0);
});

test("IPE300 tabulated geometry and elastic plastic moduli match the source table",()=>{
 const c=api.template();api.assignProfile(c,"column","IPE300");
 const p=api.resolve(model,c)(model.members[0]);
 assert.equal(p.profile,"IPE300");
 assert.ok(Math.abs(p.Wel_y-518.23e-6)<1e-12);
 assert.ok(Math.abs(p.Wel_z-75.16e-6)<1e-12);
 assert.ok(Math.abs(p.Wpl_y-591.80e-6)<1e-12);
 assert.ok(Math.abs(p.Wpl_z-116.98e-6)<1e-12);
 assert.equal(p.Av_over_V_1_m,226);
 assert.ok(Math.abs(p.Iw_m6-118516.80e-12)<1e-18);
 assert.deepEqual(p.geometryDimensionsMm,{h:300,b:150,tw:8,tf:10});
 assert.equal(p.sectionPropertySource,"STALAtube Full Cross Section Properties");
 assert.equal(p.sectionPropertyRevision,"2019");
});

test("profile label alone is not accepted as complete section geometry",()=>{
 const c=api.template();
 Object.assign(c.groups.column,{profile:"IPE300",A_cm2:52.4,Iy_cm4:7773.47,Iz_cm4:563.69,J_cm4:14.78,geometryType:"rolled-I"});
 const v=api.validate(model,c);
 assert.ok(v.warnings.some(x=>x.includes("ابعاد واقعی")));
});

test("resolver converts area, second moments, torsion constant, and elastic constants to SI",()=>{
 const c=api.template();
 Object.assign(c.groups.column,{profile:"unit-test-section",A_cm2:50,Iy_cm4:7000,Iz_cm4:500,J_cm4:20});
 const p=api.resolve(model,c)(model.members[0]);
 assert.ok(Math.abs(p.A-50e-4)<1e-14,"cm2 must convert to m2");
 assert.ok(Math.abs(p.Iy-7000e-8)<1e-14,"cm4 Iy must convert to m4");
 assert.ok(Math.abs(p.Iz-500e-8)<1e-14,"cm4 Iz must convert to m4");
 assert.ok(Math.abs(p.J-20e-8)<1e-14,"cm4 J must convert to m4");
 assert.equal(p.E,200e9,"GPa must convert to Pa");
 assert.equal(p.G,77e9,"GPa must convert to Pa");
});

test("resolved section properties expose a stable fingerprint that changes when design data changes",()=>{
 const c1=api.template();api.assignProfile(c1,"column","IPE300");
 const c2=api.template();api.assignProfile(c2,"column","IPE300");
 const first=api.resolve(model,c1)(model.members[0]);
 const repeated=api.resolve(model,c2)(model.members[0]);
 assert.equal(first.sectionPropertyFingerprint,repeated.sectionPropertyFingerprint);
 assert.ok(first.sectionPropertyFingerprint.startsWith("[\\"SAHROUD-SECTION-SI-v1\\""));
 c2.groups.column.Iy_cm4+=1;
 const changed=api.resolve(model,c2)(model.members[0]);
 assert.notEqual(first.sectionPropertyFingerprint,changed.sectionPropertyFingerprint);
});
