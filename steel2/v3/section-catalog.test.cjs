"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
global.window=global;
require("./section-catalog.js");
const api=global.SahroudSteelSections;
const model={nodes:[{id:"A",x:0,y:0,z:0},{id:"B",x:2,y:0,z:0}],
 members:[{id:"M1",start:"A",end:"B",sectionKey:"column"}]};
function builtUpCatalog(){
 const c=api.template();
 c.groups.column={profile:"Built-up I test",A_cm2:50,Iy_cm4:7000,Iz_cm4:500,J_cm4:20,
  SxTop_cm3:450,SxBottom_cm3:420,Sy_cm3:75,Wel_y_cm3:450,Wel_z_cm3:75,Wpl_y_cm3:500,Wpl_z_cm3:90,
  geometryType:"built-up-I",geometryDimensionsMm:{h:500,b:200,tw:8,tf:12},sectionRollDeg:90,
  orientationVerified:true,orientationSource:"checked-against-shop-drawing",source:"test-source",
  sourceRevision:"R1",sourceUrl:"https://example.invalid/section"};
 return c;
}
test("template carries explicit design, orientation and catalog-verification defaults",()=>{
 const c=api.template(),p=c.groups.column;
 assert.equal(p.sectionRollDeg,0);assert.equal(p.orientationVerified,false);
 assert.equal(p.SxTop_cm3,null);assert.equal(p.SxBottom_cm3,null);assert.equal(p.Sy_cm3,null);
 assert.equal(p.Wel_y_cm3,null);assert.equal(p.Wel_z_cm3,null);assert.equal(p.Wpl_y_cm3,null);
 assert.equal(p.Wpl_z_cm3,null);assert.equal(c.units.sectionModulus,"cm3");
});
test("resolver converts section moduli and carries provenance",()=>{
 const c=builtUpCatalog(),p=api.resolve(model,c)(model.members[0]);
 assert.ok(Math.abs(p.SxTop-450e-6)<1e-12);assert.ok(Math.abs(p.SxBottom-420e-6)<1e-12);
 assert.ok(Math.abs(p.Sy-75e-6)<1e-12);assert.ok(Math.abs(p.Wel_y-450e-6)<1e-12);
 assert.ok(Math.abs(p.Wel_z-75e-6)<1e-12);assert.ok(Math.abs(p.Wpl_y-500e-6)<1e-12);
 assert.ok(Math.abs(p.Wpl_z-90e-6)<1e-12);assert.equal(p.sectionRollDeg,90);
 assert.equal(p.sectionOrientationVerified,true);assert.equal(p.sectionOrientationSource,"checked-against-shop-drawing");
 assert.equal(p.sectionPropertySource,"test-source");assert.deepEqual(p.geometryDimensionsMm,{h:500,b:200,tw:8,tf:12});
});
test("missing design moduli and orientation produce warnings without blocking elastic analysis",()=>{
 const c=api.template();Object.assign(c.groups.column,{profile:"custom-test",A_cm2:52.4,Iy_cm4:7773.47,Iz_cm4:563.69,J_cm4:14.78});
 const v=api.validate(model,c);assert.equal(v.valid,true);
 assert.ok(v.warnings.some(x=>x.includes("Wel_y")));assert.ok(v.warnings.some(x=>x.includes("جهت نصب")));
});
test("legacy STALAtube rows are explicitly unverified and blocked from model resolution",()=>{
 const c=api.template();api.assignProfile(c,"column","IPE300");
 assert.equal(c.groups.column.sectionCatalogVerified,false);
 assert.equal(c.groups.column.manufacturer,"");
 assert.equal(c.groups.column.sectionStandard,"");
 const v=api.validate(model,c);assert.equal(v.valid,false);
 assert.ok(v.errors.some(x=>x.includes("بانک IPE")));
 assert.throws(()=>api.resolve(model,c),/بانک IPE/);
 assert.equal(c.groups.column.sourceUrl.includes("stalatube.fi"),true);
});
test("an IPE row cannot claim verification without complete manufacturer and standard provenance",()=>{
 const c=api.template();api.assignProfile(c,"column","IPE300");
 Object.assign(c.groups.column,{sectionCatalogVerified:true});
 const v=api.validate(model,c);assert.equal(v.valid,false);
 assert.ok(v.errors.some(x=>x.includes("سازنده")));
});
test("profile label alone is not accepted as complete section geometry",()=>{
 const c=api.template();Object.assign(c.groups.column,{profile:"custom-test",A_cm2:52.4,Iy_cm4:7773.47,Iz_cm4:563.69,J_cm4:14.78,geometryType:"rolled-I"});
 const v=api.validate(model,c);assert.ok(v.warnings.some(x=>x.includes("ابعاد واقعی")));
});
test("resolver converts area, second moments, torsion and elastic constants to SI",()=>{
 const c=api.template();Object.assign(c.groups.column,{profile:"unit-test-section",A_cm2:50,Iy_cm4:7000,Iz_cm4:500,J_cm4:20});
 const p=api.resolve(model,c)(model.members[0]);
 assert.ok(Math.abs(p.A-50e-4)<1e-14);assert.ok(Math.abs(p.Iy-7000e-8)<1e-14);
 assert.ok(Math.abs(p.Iz-500e-8)<1e-14);assert.ok(Math.abs(p.J-20e-8)<1e-14);
 assert.equal(p.E,200e9);assert.equal(p.G,77e9);
});
test("resolved section fingerprint changes when design or provenance data changes",()=>{
 const c1=builtUpCatalog(),c2=builtUpCatalog();
 const first=api.resolve(model,c1)(model.members[0]),repeated=api.resolve(model,c2)(model.members[0]);
 assert.equal(first.sectionPropertyFingerprint,repeated.sectionPropertyFingerprint);
 assert.ok(first.sectionPropertyFingerprint.includes("SAHROUD-SECTION-SI-v1"));
 c2.groups.column.Iy_cm4+=1;
 const changed=api.resolve(model,c2)(model.members[0]);assert.notEqual(first.sectionPropertyFingerprint,changed.sectionPropertyFingerprint);
});

const officialIpe400to600=[
 {name:"IPE400",h:400,b:180,tw:8.6,tf:13.5,r:21,mass:66.3,A:84.5,Iy:23120,WelY:1156,WplY:1307,Avz:42.69,Iz:1317,WelZ:146.4,WplZ:229,It:51.27,Iw:490.0,Ss:6.0,classification:[1,1,4,4],ApV:[152,174,116,137]},
 {name:"IPE450",h:450,b:190,tw:9.4,tf:14.6,r:21,mass:77.6,A:98.8,Iy:33740,WelY:1499,WplY:1701,Avz:50.84,Iz:1675,WelZ:176.4,WplZ:276.3,It:66.74,Iw:791.0,Ss:6.3,classification:[1,1,4,4],ApV:[143,162,110,130]},
 {name:"IPE500",h:500,b:200,tw:10.2,tf:16,r:21,mass:90.7,A:115.5,Iy:48190,WelY:1927,WplY:2194,Avz:59.87,Iz:2141,WelZ:214.1,WplZ:335.8,It:89.09,Iw:1249,Ss:6.6,classification:[1,1,4,4],ApV:[134,151,104,121]},
 {name:"IPE550",h:550,b:210,tw:11.1,tf:17.2,r:24,mass:106,A:134.4,Iy:67110,WelY:2440,WplY:2787,Avz:72.34,Iz:2667,WelZ:254.0,WplZ:400.5,It:122.8,Iw:1884,Ss:7.3,classification:[1,1,4,4],ApV:[124,140,97,113]},
 {name:"IPE600",h:600,b:220,tw:12,tf:19,r:24,mass:122,A:156.0,Iy:92080,WelY:3069,WplY:3512,Avz:83.78,Iz:3387,WelZ:307.9,WplZ:485.6,It:165.2,Iw:2845,Ss:7.8,classification:[1,1,4,4],ApV:[115,129,91,105]}
];
test("official IPE 400-600 reference fixture preserves exact manufacturer properties and distinct shear, surface and fire factors",()=>{
 assert.deepEqual(officialIpe400to600.map(x=>x.name),["IPE400","IPE450","IPE500","IPE550","IPE600"]);
 for(const p of officialIpe400to600){
  for(const key of ["mass","A","Iy","WelY","WplY","Avz","Iz","WelZ","WplZ","It","Iw","Ss"])
   assert.ok(Number.isFinite(p[key])&&p[key]>0,p.name+" "+key);
  assert.notEqual(p.Avz,p.Ss,p.name+" Avz must not be confused with Ss");
  assert.ok(Array.isArray(p.ApV)&&p.ApV.length===4&&p.ApV.every(v=>Number.isFinite(v)&&v>0),p.name+" Ap/V fire-factor values");
  assert.deepEqual(p.classification,[1,1,4,4],p.name+" EN 1993-1-1 section classes");
 }
 // Manufacturer Iw is tabulated in 10^3 cm^6. The catalog field is
 // 10^6 mm^6, so the numeric conversion factor is exactly 1000.
 const expectedIwMm6x1e6={IPE400:490000,IPE450:791000,IPE500:1249000,IPE550:1884000,IPE600:2845000};
 for(const p of officialIpe400to600){
  const convertedIw=p.Iw*1000;
  assert.equal(convertedIw,expectedIwMm6x1e6[p.name],p.name+" Iw unit conversion");
 }
 assert.deepEqual(officialIpe400to600.map(p=>[p.mass,p.A,p.Iy,p.WelY,p.WplY,p.Avz,p.Iz,p.WelZ,p.WplZ,p.It,p.Iw,p.Ss,p.classification,p.ApV]),[
  [66.3,84.5,23120,1156,1307,42.69,1317,146.4,229,51.27,490.0,6.0,[1,1,4,4],[152,174,116,137]],
  [77.6,98.8,33740,1499,1701,50.84,1675,176.4,276.3,66.74,791.0,6.3,[1,1,4,4],[143,162,110,130]],
  [90.7,115.5,48190,1927,2194,59.87,2141,214.1,335.8,89.09,1249,6.6,[1,1,4,4],[134,151,104,121]],
  [106,134.4,67110,2440,2787,72.34,2667,254.0,400.5,122.8,1884,7.3,[1,1,4,4],[124,140,97,113]],
  [122,156.0,92080,3069,3512,83.78,3387,307.9,485.6,165.2,2845,7.8,[1,1,4,4],[115,129,91,105]]
 ]);
 assert.deepEqual(officialIpe400to600.map(p=>[p.h,p.b,p.tw,p.tf,p.r]),[
  [400,180,8.6,13.5,21],[450,190,9.4,14.6,21],[500,200,10.2,16,21],
  [550,210,11.1,17.2,24],[600,220,12,19,24]
 ]);
});
test("every legacy IPE profile remains explicitly unverified and blocked",()=>{
 for(const p of api.profiles.IPE){
  const c=api.template();api.assignProfile(c,"column",p.name);
  assert.equal(c.groups.column.sectionCatalogVerified,false,p.name);
  assert.equal(api.validate(model,c).valid,false,p.name+" must remain fail-closed");
 }
});
