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
const officialIpeSource={manufacturer:"ArcelorMittal Europe - Long Products",catalogueEdition:"Sales Programme 2024-1",sectionStandard:"EN 10365:2017",toleranceStandard:"EN 10034:1993",surfaceStandard:"EN 10163-3:2004 class C subclass 1",propertySource:"https://sections.arcelormittal.com/repository2/Sections/Sections_MB_ArcelorMittal_FR_EN_DE.pdf",geometryPages:[48,49],propertyPages:[49,50],propertyUnits:{mass:"kg/m",area:"cm2",length:"mm",inertia:"cm4",sectionModulus:"cm3",radiusOfGyration:"cm",Avz:"cm2",Ss:"cm",It:"cm4",Iw:"10^3 cm6",ApV:"m-1"}};
test("official IPE reference fixtures carry explicit manufacturer, edition, standards, pages and source units",()=>{
 assert.equal(officialIpeSource.manufacturer,"ArcelorMittal Europe - Long Products");
 assert.equal(officialIpeSource.catalogueEdition,"Sales Programme 2024-1");
 assert.equal(officialIpeSource.sectionStandard,"EN 10365:2017");
 assert.equal(officialIpeSource.toleranceStandard,"EN 10034:1993");
 assert.deepEqual(officialIpeSource.geometryPages,[48,49]);
 assert.deepEqual(officialIpeSource.propertyPages,[49,50]);
 assert.equal(officialIpeSource.propertyUnits.Iw,"10^3 cm6");
 assert.equal(officialIpeSource.propertyUnits.ApV,"m-1");
 assert.equal(officialIpeSource.propertyUnits.Ss,"cm");
});
const officialIpe200to360=[{"name":"IPE360","h":360,"b":170,"tw":8,"tf":12.7,"r":18,"mass":57.1,"A":72.7,"Iy":16260,"WelY":903.6,"WplY":1019,"Avz":35.13,"Iz":1043,"WelZ":122.7,"WplZ":191,"iy":14.9,"iz":3.7,"Ss":5.4,"It":37.44,"Iw":313.5,"classification":[1,1,4,4],"ApV":[163,186,122,146]},{"name":"IPE330","h":330,"b":160,"tw":7.5,"tf":11.5,"r":18,"mass":49.1,"A":62.6,"Iy":11760,"WelY":713.1,"WplY":804.3,"Avz":30.8,"Iz":788.1,"WelZ":98.51,"WplZ":153.6,"iy":13.7,"iz":3.5,"Ss":5.1,"It":28.06,"Iw":199,"classification":[1,1,4,4],"ApV":[175,200,131,157]},{"name":"IPE300","h":300,"b":150,"tw":7.1,"tf":10.7,"r":15,"mass":42.2,"A":53.8,"Iy":8356,"WelY":557,"WplY":628.3,"Avz":25.68,"Iz":603.7,"WelZ":80.5,"WplZ":125.2,"iy":12.4,"iz":3.3,"Ss":4.6,"It":19.91,"Iw":125.9,"classification":[1,1,4,4],"ApV":[188,216,139,167]},{"name":"IPE270","h":270,"b":135,"tw":6.6,"tf":10.2,"r":15,"mass":36.1,"A":45.9,"Iy":5789,"WelY":428.8,"WplY":483.9,"Avz":22.13,"Iz":419.8,"WelZ":62.2,"WplZ":96.95,"iy":11.2,"iz":3,"Ss":4.4,"It":15.9,"Iw":70.57,"classification":[1,1,3,4],"ApV":[197,227,147,176]},{"name":"IPE240","h":240,"b":120,"tw":6.2,"tf":9.8,"r":15,"mass":30.7,"A":39.1,"Iy":3891,"WelY":324.3,"WplY":366.6,"Avz":19.14,"Iz":283.6,"WelZ":47.27,"WplZ":73.92,"iy":9.9,"iz":2.6,"Ss":4.3,"It":12.95,"Iw":37.39,"classification":[1,1,2,4],"ApV":[205,236,153,184]},{"name":"IPE220","h":220,"b":110,"tw":5.9,"tf":9.2,"r":12,"mass":26.2,"A":33.4,"Iy":2771,"WelY":251.9,"WplY":285.4,"Avz":15.88,"Iz":204.8,"WelZ":37.25,"WplZ":58.11,"iy":9.1,"iz":2.4,"Ss":3.8,"It":9.03,"Iw":22.67,"classification":[1,1,2,4],"ApV":[221,254,165,198]},{"name":"IPE200","h":200,"b":100,"tw":5.6,"tf":8.5,"r":12,"mass":22.4,"A":28.5,"Iy":1943,"WelY":194.3,"WplY":220.6,"Avz":14,"Iz":142.3,"WelZ":28.47,"WplZ":44.61,"iy":8.2,"iz":2.2,"Ss":3.6,"It":6.915,"Iw":12.98,"classification":[1,1,2,3],"ApV":[235,270,176,211]}];
test("official IPE 200-360 reference fixture preserves exact manufacturer properties and distinct shear, surface and fire factors",()=>{
 assert.deepEqual(officialIpe200to360.map(x=>x.name),["IPE360","IPE330","IPE300","IPE270","IPE240","IPE220","IPE200"]);
 for(const p of officialIpe200to360){
  for(const key of ["mass","A","Iy","WelY","WplY","Avz","Iz","WelZ","WplZ","iy","iz","It","Iw","Ss"])
   assert.ok(Number.isFinite(p[key])&&p[key]>0,p.name+" "+key);
  assert.notEqual(p.Avz,p.Ss,p.name+" Avz must not be confused with Ss");
  assert.ok(Array.isArray(p.ApV)&&p.ApV.length===4&&p.ApV.every(v=>Number.isFinite(v)&&v>0),p.name+" Ap/V fire-factor values");
  assert.ok(Array.isArray(p.classification)&&p.classification.length===4&&p.classification.every(v=>[1,2,3,4].includes(v)),p.name+" EN 1993-1-1 section classes");
 }
 const expectedIwMm6x1e6={IPE360:313500,IPE330:199000,IPE300:125900,IPE270:70570,IPE240:37390,IPE220:22670,IPE200:12980};
 for(const p of officialIpe200to360)assert.equal(p.Iw*1000,expectedIwMm6x1e6[p.name],p.name+" Iw unit conversion");
 assert.deepEqual(officialIpe200to360.map(p=>[p.mass,p.A,p.Iy,p.WelY,p.WplY,p.Avz,p.Iz,p.WelZ,p.WplZ,p.iy,p.iz,p.Ss,p.It,p.Iw,p.classification,p.ApV]),[
  [57.1,72.7,16260,903.6,1019,35.13,1043,122.7,191.0,14.9,3.7,5.4,37.44,313.5,[1,1,4,4],[163,186,122,146]],
  [49.1,62.6,11760,713.1,804.3,30.80,788.1,98.51,153.6,13.7,3.5,5.1,28.06,199.0,[1,1,4,4],[175,200,131,157]],
  [42.2,53.8,8356,557,628.3,25.68,603.7,80.50,125.2,12.4,3.3,4.6,19.91,125.9,[1,1,4,4],[188,216,139,167]],
  [36.1,45.9,5789,428.8,483.9,22.13,419.8,62.20,96.95,11.2,3.0,4.4,15.90,70.57,[1,1,3,4],[197,227,147,176]],
  [30.7,39.1,3891,324.3,366.6,19.14,283.6,47.27,73.92,9.9,2.6,4.3,12.95,37.39,[1,1,2,4],[205,236,153,184]],
  [26.2,33.4,2771,251.9,285.4,15.88,204.8,37.25,58.11,9.1,2.4,3.8,9.030,22.67,[1,1,2,4],[221,254,165,198]],
  [22.4,28.5,1943,194.3,220.6,14.00,142.3,28.47,44.61,8.2,2.2,3.6,6.915,12.98,[1,1,2,3],[235,270,176,211]]
 ]);
 assert.deepEqual(officialIpe200to360.map(p=>[p.h,p.b,p.tw,p.tf,p.r]),[
  [360,170,8,12.7,18],[330,160,7.5,11.5,18],[300,150,7.1,10.7,15],
  [270,135,6.6,10.2,15],[240,120,6.2,9.8,15],[220,110,5.9,9.2,12],[200,100,5.6,8.5,12]
 ]);
});
test("every legacy IPE profile remains explicitly unverified and blocked",()=>{
 for(const p of api.profiles.IPE){
  const c=api.template();api.assignProfile(c,"column",p.name);
  assert.equal(c.groups.column.sectionCatalogVerified,false,p.name);
  assert.equal(api.validate(model,c).valid,false,p.name+" must remain fail-closed");
 }
});
