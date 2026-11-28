(function(root){
"use strict";
function assert(ok,message){if(!ok)throw new Error(message);}
function project(roofType){return {inputs:{roofType,span:12,length:36,frameSpacing:6,columnHeight:6,roofSlope:20,sideOverhang:0.8,endOverhang:0.8}};}
const inputs={deadLoad:0.35,liveLoad:0.6,snowLoad:1.2,snowRegion:6,snowImportance:1,snowExposure:0.9,snowThermal:1,roofSurface:"nonSlippery",roofSlope:20,windwardWallNet:0.8,leewardWallNet:0.35,windwardRoofNet:-0.9,leewardRoofNet:-0.55,windwardEndWallNet:0.75,leewardEndWallNet:-0.25};
function globalLoad(member,model,engine){
 const nodes=new Map(model.nodes.map(n=>[n.id,n])),a=nodes.get(member.start),b=nodes.get(member.end);
 const tr=engine.makeTransform([a.x,a.y,a.z],[b.x,b.y,b.z],[0,0,1]),q=member.analysisLoad&&member.analysisLoad.uniformLocal;
 assert(Array.isArray(q)&&q.length===3,"بار محلی عضو "+member.id+" موجود نیست.");
 return ["x","y","z"].map((k,i)=>tr.axes[k].map(v=>v*q[i])).reduce((a,b)=>a.map((v,i)=>v+b[i]),[0,0,0]);
}
function one(roofType){
 const built=root.SahroudSteelGeometry.build(project(roofType));
 assert(built.validation.valid,"هندسه "+roofType+" معتبر نیست.");
 const first=root.SahroudSteelLoads.generate(built.model,{...inputs},root.SahroudSteel3D);
 assert(first.snow.region===6,"منطقه برف ۶ پذیرفته نشد.");
 assert(first.cases.WIND_FROM_LEFT&&first.cases.WIND_FROM_RIGHT,"دو جهت باد تولید نشد.");
 assert(first.cases.WIND_FROM_FRONT&&first.cases.WIND_FROM_REAR,"دو جهت باد طولی تولید نشد.");
 assert(first.cases.DEAD_ROOF&&first.cases.LIVE_ROOF&&first.cases.BALANCED_SNOW_ROOF,"حالت‌های بار ثقلی ناقص‌اند.");
 const doubled=root.SahroudSteelLoads.generate(built.model,{...inputs,snowExposure:1.8},root.SahroudSteel3D);
 assert(Math.abs(doubled.snow.balancedRoof_kN_m2/first.snow.balancedRoof_kN_m2-2)<1e-9,"دو برابر کردن Ce بار برف را دو برابر نکرد.");
 const nodes=new Map(built.model.nodes.map(n=>[n.id,n]));
 for(const name of ["WIND_FROM_LEFT","WIND_FROM_RIGHT"]){
  const members=first.cases[name].model.members,loaded=members.filter(m=>m.analysisLoad);
  const cols=loaded.filter(m=>m.sectionKey==="column"&&m.axis==="transverse");
  const rafters=loaded.filter(m=>m.sectionKey==="rafter"&&m.axis==="transverse");
  assert(cols.length>0&&rafters.length>0,"بار باد روی ستون‌ها یا رفترهای عرضی تخصیص نیافت.");
  assert(loaded.every(m=>(m.sectionKey==="column"||m.sectionKey==="rafter")&&m.axis==="transverse"),"بار باد به عضو خارج از دامنه عرضی تخصیص یافته است.");
  cols.forEach(m=>{
   const a=nodes.get(m.start),q=globalLoad(m,built.model,root.SahroudSteel3D);
   const expected=name==="WIND_FROM_LEFT"?(Math.abs(a.x)<1e-6?1:-1):(Math.abs(a.x)<1e-6?-1:1);
   assert(q[0]*expected>0,"جهت نیروی باد ستون "+m.id+" با جهت باد انتخابی ناسازگار است.");
   assert(Math.abs(q[1])<1e-7&&Math.abs(q[2])<1e-7,"بار ستون باید در راستای X باشد.");
  });
  rafters.forEach(m=>assert(Math.hypot(...globalLoad(m,built.model,root.SahroudSteel3D))>0,"بار باد رفتر "+m.id+" صفر است."));
 }
 for(const [name,sign] of [["WIND_FROM_FRONT",1],["WIND_FROM_REAR",-1]]){
  const loaded=first.cases[name].model.members.filter(m=>m.analysisLoad);
  const girts=loaded.filter(m=>m.sectionKey==="endGirt");
  const heads=loaded.filter(m=>m.sectionKey==="rafter"&&m.axis==="endwall");
  assert(girts.length>0&&heads.length>0,"بار باد طولی به قیدها یا تیر لبه دیوار انتهایی تخصیص نیافت.");
  assert(loaded.every(m=>m.sectionKey==="endGirt"||(m.sectionKey==="rafter"&&m.axis==="endwall")),"باد طولی به عضو خارج از دیوار انتهایی تخصیص یافته است.");
  loaded.forEach(m=>{
   const q=globalLoad(m,built.model,root.SahroudSteel3D);
   assert(q[2]*sign>0,"علامت بار باد طولی در عضو "+m.id+" با جهت باد سازگار نیست.");
   assert(Math.abs(q[0])<1e-7&&Math.abs(q[1])<1e-7,"بار دیوار انتهایی باید در راستای Z باشد.");
  });
 }
 return {roofType,passed:true,region:first.snow.region,snowAtCe:first.snow.balancedRoof_kN_m2,snowAtDoubleCe:doubled.snow.balancedRoof_kN_m2,windLeftMembers:first.cases.WIND_FROM_LEFT.model.members.filter(m=>m.analysisLoad).length,windRightMembers:first.cases.WIND_FROM_RIGHT.model.members.filter(m=>m.analysisLoad).length,windFrontMembers:first.cases.WIND_FROM_FRONT.model.members.filter(m=>m.analysisLoad).length,windRearMembers:first.cases.WIND_FROM_REAR.model.members.filter(m=>m.analysisLoad).length};
}
function run(){const tests=[one("gable"),one("mono")];return {passed:tests.every(t=>t.passed),tests,scope:"آزمون تولید بار و تخصیص جهت باد؛ تعادل سازه‌ای و صحت فشارهای ورودی را اثبات نمی‌کند."};}
root.SahroudSteelLoadTests={run};
})(window);
