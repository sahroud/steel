(function(root){"use strict";
const GROUPS={column:"ستون",rafter:"رفتر",roofPurlin:"پرلین سقف",wallGirt:"قید دیوار",endPost:"ستونک انتهایی",endGirt:"قید انتهایی",wallBrace:"مهاربند دیوار",roofBrace:"مهاربند سقف",craneRunwayBeam:"تیر حمال جرثقیل"};
const FIELDS=["A_cm2","Iy_cm4","Iz_cm4","J_cm4"];
// Tabulated hot-rolled IPE properties. Source table: STALA full cross-section properties.
// A in cm2; Iy/Iz/J in cm4; Wel/Wpl in cm3; dimensions in mm. Principal y-y/z-z remain explicit; sectionRollDeg maps them to member axes.
const IPE=[
 {name:"IPE200",H_mm:200,B_mm:100,Tw_mm:6,Tf_mm:8,mass_kg_m:21.36,A_cm2:27.04,Iy_cm4:1786.89,Iz_cm4:133.66,Wel_y_cm3:178.69,Wel_z_cm3:26.73,Wpl_y_cm3:204.38,Wpl_z_cm3:41.66,J_cm4:4.74,Av_over_V_1_m:291,Iw_mm6_x1e6:12318.52},
 {name:"IPE220",H_mm:220,B_mm:110,Tw_mm:6,Tf_mm:10,mass_kg_m:26.86,A_cm2:34.00,Iy_cm4:2827.33,Iz_cm4:222.19,Wel_y_cm3:257.03,Wel_z_cm3:40.40,Wpl_y_cm3:291.00,Wpl_z_cm3:62.30,J_cm4:8.77,Av_over_V_1_m:255,Iw_mm6_x1e6:24496.82},
 {name:"IPE240",H_mm:240,B_mm:120,Tw_mm:6,Tf_mm:10,mass_kg_m:29.39,A_cm2:37.20,Iy_cm4:3708.40,Iz_cm4:288.40,Wel_y_cm3:309.03,Wel_z_cm3:48.07,Wpl_y_cm3:348.60,Wpl_z_cm3:73.98,J_cm4:9.58,Av_over_V_1_m:255,Iw_mm6_x1e6:38140.37},
 {name:"IPE270",H_mm:270,B_mm:135,Tw_mm:8,Tf_mm:10,mass_kg_m:37.13,A_cm2:47.00,Iy_cm4:5606.92,Iz_cm4:411.13,Wel_y_cm3:415.33,Wel_z_cm3:60.91,Wpl_y_cm3:476.00,Wpl_z_cm3:95.13,J_cm4:13.27,Av_over_V_1_m:226,Iw_mm6_x1e6:69480.83},
 {name:"IPE300",H_mm:300,B_mm:150,Tw_mm:8,Tf_mm:10,mass_kg_m:41.40,A_cm2:52.40,Iy_cm4:7773.47,Iz_cm4:563.69,Wel_y_cm3:518.23,Wel_z_cm3:75.16,Wpl_y_cm3:591.80,Wpl_z_cm3:116.98,J_cm4:14.78,Av_over_V_1_m:226,Iw_mm6_x1e6:118516.80},
 {name:"IPE330",H_mm:330,B_mm:160,Tw_mm:8,Tf_mm:12,mass_kg_m:49.68,A_cm2:62.88,Iy_cm4:11622.69,Iz_cm4:820.51,Wel_y_cm3:704.41,Wel_z_cm3:102.56,Wpl_y_cm3:797.83,Wpl_z_cm3:158.50,J_cm4:23.65,Av_over_V_1_m:204,Iw_mm6_x1e6:207432.02},
 {name:"IPE360",H_mm:360,B_mm:170,Tw_mm:8,Tf_mm:12,mass_kg_m:53.47,A_cm2:67.68,Iy_cm4:14886.37,Iz_cm4:984.03,Wel_y_cm3:827.02,Wel_z_cm3:115.77,Wpl_y_cm3:935.71,Wpl_z_cm3:178.78,J_cm4:25.32,Av_over_V_1_m:204,Iw_mm6_x1e6:297926.01},
 {name:"IPE400",H_mm:400,B_mm:180,Tw_mm:8,Tf_mm:15,mass_kg_m:66.04,A_cm2:83.60,Iy_cm4:23397.37,Iz_cm4:1459.58,Wel_y_cm3:1169.87,Wel_z_cm3:162.18,Wpl_y_cm3:1313.30,Wpl_z_cm3:248.92,J_cm4:46.81,Av_over_V_1_m:180,Iw_mm6_x1e6:540865.12},
 {name:"IPE450",H_mm:450,B_mm:190,Tw_mm:10,Tf_mm:15,mass_kg_m:78.21,A_cm2:99.00,Iy_cm4:33149.25,Iz_cm4:1718.25,Wel_y_cm3:1473.30,Wel_z_cm3:180.87,Wpl_y_cm3:1680.75,Wpl_z_cm3:281.25,J_cm4:56.75,Av_over_V_1_m:166,Iw_mm6_x1e6:812839.64},
 {name:"IPE500",H_mm:500,B_mm:200,Tw_mm:10,Tf_mm:15,mass_kg_m:84.53,A_cm2:107.00,Iy_cm4:43946.92,Iz_cm4:2003.92,Wel_y_cm3:1757.88,Wel_z_cm3:200.39,Wpl_y_cm3:2007.25,Wpl_z_cm3:311.75,J_cm4:60.67,Av_over_V_1_m:166,Iw_mm6_x1e6:1178428.24},
 {name:"IPE550",H_mm:550,B_mm:210,Tw_mm:12,Tf_mm:16,mass_kg_m:102.19,A_cm2:129.36,Iy_cm4:61819.73,Iz_cm4:2477.06,Wel_y_cm3:2247.99,Wel_z_cm3:235.91,Wpl_y_cm3:2599.21,Wpl_z_cm3:371.45,J_cm4:87.18,Av_over_V_1_m:148,Iw_mm6_x1e6:1765870.73},
 {name:"IPE600",H_mm:600,B_mm:220,Tw_mm:12,Tf_mm:20,mass_kg_m:122.61,A_cm2:155.20,Iy_cm4:91598.93,Iz_cm4:3557.40,Wel_y_cm3:3053.30,Wel_z_cm3:323.40,Wpl_y_cm3:3492.80,Wpl_z_cm3:504.16,J_cm4:149.59,Av_over_V_1_m:132,Iw_mm6_x1e6:2991771.16}
].map(p=>({...p,series:"IPE",geometryType:"rolled-I",source:"STALAtube Full Cross Section Properties",sourceRevision:"2019",sourceUrl:"https://stalatube.fi/wp-content/uploads/2022/10/2019_Stalatube_FullCrossSectionProperties_table_web.pdf"}));
function template(){const groups={};Object.keys(GROUPS).forEach(k=>groups[k]={profile:"",A_cm2:null,Iy_cm4:null,Iz_cm4:null,J_cm4:null, SxTop_cm3:null,SxBottom_cm3:null,Sy_cm3:null,Wel_y_cm3:null,Wel_z_cm3:null,Wpl_y_cm3:null,Wpl_z_cm3:null,mass_kg_m:null,Av_over_V_1_m:null,Iw_mm6_x1e6:null,geometryType:"",geometryDimensionsMm:null,sectionRollDeg:0,orientationVerified:false,orientationSource:"",source:"",sourceRevision:"",sourceUrl:""});return {schema:"sahroud-steel-section-catalog",version:1,units:{area:"cm2",inertia:"cm4",sectionModulus:"cm3",geometry:"mm",rotation:"deg",mass:"kg/m"},material:{grade:"S235 / ST37",E_GPa:200,G_GPa:77,Fy_MPa:235},materials:{steel:{density_kg_m3:7850,grades:[{name:"ST37 / S235",standard:"EN 10025-2 / معادل‌سازی نیازمند گواهی",fy_by_thickness_MPa:[{max_mm:16,value:235},{max_mm:40,value:225},{max_mm:100,value:215}]},{name:"ST44 / S275",standard:"EN 10025-2 / معادل‌سازی نیازمند گواهی",fy_by_thickness_MPa:[{max_mm:16,value:275},{max_mm:40,value:265},{max_mm:63,value:255},{max_mm:80,value:245},{max_mm:100,value:235}]},{name:"ST52 / S355",standard:"EN 10025-2 / معادل‌سازی نیازمند گواهی",fy_by_thickness_MPa:[{max_mm:16,value:355},{max_mm:40,value:345},{max_mm:63,value:335},{max_mm:80,value:325},{max_mm:100,value:315}]}]},concrete:[{grade:"C25",fck_MPa:25},{grade:"C30",fck_MPa:30},{grade:"C35",fck_MPa:35}],reinforcement:[{grade:"A2 / S340",fy_MPa:340},{grade:"A3 / S400",fy_MPa:400},{grade:"A4 / S500",fy_MPa:500}]},groups};}
function validate(model,c){
 const errors=[],warnings=[],members=Array.isArray(model?.members)?model.members:[],nodes=Array.isArray(model?.nodes)?model.nodes:[],keys=[...new Set(members.map(m=>m.sectionKey))];
 if(c?.schema!=="sahroud-steel-section-catalog"||c.version!==1)errors.push("ساختار یا نسخه بانک مقاطع معتبر نیست.");
 if(c?.units?.area!=="cm2"||c?.units?.inertia!=="cm4")errors.push("واحدها باید cm2 و cm4 باشند.");
 for(const k of ["E_GPa","G_GPa"])if(!(Number.isFinite(Number(c?.material?.[k]))&&Number(c.material[k])>0))errors.push("مقدار معتبر "+k+" لازم است.");
 if(!(Number(c?.material?.Fy_MPa)>0))warnings.push("Fy برای تحلیل الاستیک لازم نیست؛ برای طراحی مقاومت لازم است.");
 if(!members.length)errors.push("مدل هیچ عضوی ندارد؛ تخصیص مقاطع ممکن نیست.");
 if(!nodes.length)errors.push("مدل هیچ گره‌ای ندارد.");
 const nodeIds=new Set();
 nodes.forEach((n,i)=>{
  if(n?.id===undefined||n?.id===null||nodeIds.has(String(n.id)))errors.push("شناسه گره در ردیف "+(i+1)+" خالی یا تکراری است.");
  else nodeIds.add(String(n.id));
  for(const axis of ["x","y","z"])if(!Number.isFinite(Number(n?.[axis])))errors.push("مختصات "+axis+" گره "+String(n?.id??i+1)+" معتبر نیست.");
 });
 const memberIds=new Set();
 members.forEach((m,i)=>{
  if(m?.id===undefined||m?.id===null||memberIds.has(String(m.id)))errors.push("شناسه عضو در ردیف "+(i+1)+" خالی یا تکراری است.");
  else memberIds.add(String(m.id));
  if(!nodeIds.has(String(m?.start))||!nodeIds.has(String(m?.end)))errors.push("اتصال عضو "+String(m?.id??i+1)+" به گره ناموجود است.");
  if(String(m?.start)===String(m?.end))errors.push("دو انتهای عضو "+String(m?.id??i+1)+" یکسان است.");
  if(!GROUPS[m?.sectionKey])errors.push("گروه مقطع عضو "+String(m?.id??i+1)+" ناشناخته است.");
 });
 keys.forEach(k=>{
  if(!GROUPS[k]){errors.push("گروه ناشناخته: "+k);return;}
  const p=c?.groups?.[k];
  if(!p){errors.push("مقطع "+GROUPS[k]+" تعریف نشده است.");return;}
  FIELDS.forEach(f=>{if(!(Number(p[f])>0&&Number.isFinite(Number(p[f]))))errors.push(GROUPS[k]+": "+f+" ناقص یا نامعتبر است.");});
  const rawRoll=p.sectionRollDeg??0;
  const validRoll=(typeof rawRoll==="number"&&Number.isFinite(rawRoll))||(typeof rawRoll==="string"&&rawRoll.trim()!==""&&Number.isFinite(Number(rawRoll)));
  if(!validRoll)errors.push(GROUPS[k]+": زاویه چرخش مقطع معتبر نیست.");
  if(!(Number(p.Wel_y_cm3)>0&&Number.isFinite(Number(p.Wel_y_cm3))))warnings.push(GROUPS[k]+": Wel_y برای طراحی الاستیک ثبت نشده است.");
  if(!(Number(p.Wel_z_cm3)>0&&Number.isFinite(Number(p.Wel_z_cm3))))warnings.push(GROUPS[k]+": Wel_z برای طراحی الاستیک ثبت نشده است.");
  if(!(Number(p.Wpl_y_cm3)>0&&Number.isFinite(Number(p.Wpl_y_cm3))))warnings.push(GROUPS[k]+": Wpl_y برای کنترل پلاستیک ثبت نشده است.");
  if(!(Number(p.Wpl_z_cm3)>0&&Number.isFinite(Number(p.Wpl_z_cm3))))warnings.push(GROUPS[k]+": Wpl_z برای کنترل پلاستیک ثبت نشده است.");
  const dims=p.geometryDimensionsMm&&typeof p.geometryDimensionsMm==="object"?Object.values(p.geometryDimensionsMm):[];
  if(!String(p.geometryType||"").trim()||dims.length<3||dims.some(v=>!(Number(v)>0&&Number.isFinite(Number(v)))))warnings.push(GROUPS[k]+": نوع و ابعاد واقعی مقطع کامل/معتبر نیست.");
  if(p.orientationVerified!==true)warnings.push(GROUPS[k]+": جهت نصب مقطع هنوز تأیید نشده است.");
  else if(!String(p.orientationSource||"").trim())errors.push(GROUPS[k]+": برای تأیید جهت نصب، مرجع نقشه/دیتاشیت باید ثبت شود.");
  if(!String(p.profile||"").trim())warnings.push(GROUPS[k]+": نام/شناسه مقطع ثبت نشده است؛ مشخصات عددی موجود است اما قابلیت ردیابی مقطع ضعیف خواهد بود.");
  if(/^IPE\\d+$/i.test(String(p.profile||""))&&p.sectionCatalogVerified!==true)errors.push(GROUPS[k]+": بانک IPE تا تطبیق ردیف‌به‌ردیف با کاتالوگ رسمی سازنده تأیید نشده است؛ تخصیص برای تحلیل متوقف شد.");
  if(p.sectionCatalogVerified===true&&(!String(p.sectionStandard||"").trim()||!String(p.manufacturer||"").trim()||!String(p.catalogueEdition||"").trim()||!String(p.propertySource||"").trim()))errors.push(GROUPS[k]+": تأیید بانک مقطع بدون استاندارد، سازنده، ویرایش کاتالوگ و مرجع خواص مجاز نیست.");
  if(p.advancedColdFormed===true)errors.push(GROUPS[k]+": مقطع سردنورد Z/C تا پیاده‌سازی مرکز برش، پیچش خارج از مرکز، محورهای اصلی در دستگاه عضو و کمانش موضعی/اعوجاجی، برای تحلیل خودکار مجاز نیست.");
 });
 return {valid:errors.length===0,errors,warnings,groups:keys};
}
function resolve(model,c){
 const v=validate(model,c);if(!v.valid)throw Error(v.errors.join(" "));
 const E=Number(c.material.E_GPa)*1e9,G=Number(c.material.G_GPa)*1e9,map={};
 const cm3=value=>Number.isFinite(Number(value))&&Number(value)>0?Number(value)*1e-6:null;
 v.groups.forEach(k=>{
  const p=c.groups[k],resolved={E,G,A:Number(p.A_cm2)*1e-4,Iy:Number(p.Iy_cm4)*1e-8,
   Iz:Number(p.Iz_cm4)*1e-8,J:Number(p.J_cm4)*1e-8,profile:String(p.profile||""),
   SxTop:cm3(p.SxTop_cm3),SxBottom:cm3(p.SxBottom_cm3),Sy:cm3(p.Sy_cm3),
   Wel_y:cm3(p.Wel_y_cm3),Wel_z:cm3(p.Wel_z_cm3),Wpl_y:cm3(p.Wpl_y_cm3),Wpl_z:cm3(p.Wpl_z_cm3),
   mass_kg_m:Number(p.mass_kg_m)||null,Av_over_V_1_m:Number(p.Av_over_V_1_m)||null,
   Iw_m6:Number(p.Iw_mm6_x1e6)>0?Number(p.Iw_mm6_x1e6)*1e-12:null,
   geometryType:String(p.geometryType||""),geometryDimensionsMm:p.geometryDimensionsMm||null,
   sectionRollDeg:Number(p.sectionRollDeg??0),sectionOrientationVerified:p.orientationVerified===true,
   sectionOrientationSource:String(p.orientationSource||""),sectionPropertySource:String(p.source||""),
   sectionPropertyRevision:String(p.sourceRevision||""),sectionPropertyUrl:String(p.sourceUrl||""),sectionCatalogVerified:p.sectionCatalogVerified===true,sectionStandard:String(p.sectionStandard||""),manufacturer:String(p.manufacturer||""),catalogueEdition:String(p.catalogueEdition||""),propertySource:String(p.propertySource||"")};
  // Canonical equality token, not a cryptographic integrity hash. It lets the demand
  // audit detect stale section data without silently accepting changed properties.
  const dimensions=Object.entries(resolved.geometryDimensionsMm||{}).sort((a,b)=>a[0].localeCompare(b[0]));
  resolved.sectionPropertyFingerprint=JSON.stringify(["SAHROUD-SECTION-SI-v1",resolved.profile,
   resolved.A,resolved.Iy,resolved.Iz,resolved.J,resolved.E,resolved.G,resolved.SxTop,
   resolved.SxBottom,resolved.Sy,resolved.Wel_y,resolved.Wel_z,resolved.Wpl_y,resolved.Wpl_z,
   resolved.mass_kg_m,resolved.Av_over_V_1_m,resolved.Iw_m6,resolved.geometryType,dimensions,
   resolved.sectionRollDeg,resolved.sectionOrientationVerified,resolved.sectionOrientationSource,
   resolved.sectionPropertySource,resolved.sectionPropertyRevision,resolved.sectionPropertyUrl,resolved.sectionCatalogVerified,resolved.sectionStandard,resolved.manufacturer,resolved.catalogueEdition,resolved.propertySource]);
  map[k]=resolved;
 });
 return m=>map[m.sectionKey]||null;
}
function supports(model,condition){const fixedDofs=condition==="fixed"?[0,1,2,3,4,5]:[0,1,2];return (model.supportNodes||[]).map(nodeId=>({nodeId,fixedDofs:[...fixedDofs]}));}
function assignProfile(catalog,group,profileName){const p=IPE.find(x=>x.name===profileName);if(!p)throw Error("مقطع در بانک استاندارد IPE یافت نشد.");if(!GROUPS[group])throw Error("گروه عضو نامعتبر است.");catalog.groups[group]={profile:p.name,A_cm2:p.A_cm2,Iy_cm4:p.Iy_cm4,Iz_cm4:p.Iz_cm4,J_cm4:p.J_cm4,SxTop_cm3:null,SxBottom_cm3:null,Sy_cm3:null,Wel_y_cm3:p.Wel_y_cm3,Wel_z_cm3:p.Wel_z_cm3,Wpl_y_cm3:p.Wpl_y_cm3,Wpl_z_cm3:p.Wpl_z_cm3,mass_kg_m:p.mass_kg_m,Av_over_V_1_m:p.Av_over_V_1_m,Iw_mm6_x1e6:p.Iw_mm6_x1e6,geometryType:p.geometryType,geometryDimensionsMm:{h:p.H_mm,b:p.B_mm,tw:p.Tw_mm,tf:p.Tf_mm},sectionRollDeg:0,orientationVerified:false,orientationSource:"",source:p.source,sourceRevision:p.sourceRevision,sourceUrl:p.sourceUrl,sectionCatalogVerified:false,manufacturer:"",catalogueEdition:"",sectionStandard:"",propertySource:""};return catalog;}
root.SahroudSteelSections={groups:GROUPS,profiles:{IPE},template,validate,resolve,supports,assignProfile};
})(window);
