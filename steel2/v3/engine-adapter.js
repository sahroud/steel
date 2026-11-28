(function(root){
"use strict";
function num(x){const n=Number(x);return Number.isFinite(n)?n:null;}
function toLegacyPayload(project){
 const x=project?.inputs||{};
 const span=num(x.span),length=num(x.length),spacing=num(x.frameSpacing),height=num(x.columnHeight),slope=num(x.roofSlope);
 const rise=span&&slope?(x.roofType==="mono"?span*slope/100:span/2*slope/100):null;
 const avg=(a,b)=>{const aa=num(a),bb=num(b);return aa===null||bb===null?null:(aa+bb)/2;};
 return {
  schema:"sahroud-steel-legacy-engine-bridge",version:1,
  project:{projectName:x.projectName||"",owner:x.owner||"",designer:x.designer||"",city:x.city||""},
  geometry:{span,length,spacing,height,rise,roofType:x.roofType||"gable",roofSlope:slope,frameCount:span&&length&&spacing?Math.ceil(length/spacing)+1:null},
  supports:{baseConnection:x.baseCondition==="fixed"?"fixed":"pinned"},
  material:{steelGrade:x.steelGrade||"ST37",Fy_MPa:num(x.steelFy),E_GPa:num(x.steelE),concreteGrade:x.concreteGrade||"C25"},
  loads:{
   deadLeft:num(x.deadLoad),deadRight:num(x.deadLoad),liveLeft:num(x.liveLoad),liveRight:num(x.liveLoad),
   snowLeft:num(x.snowLoad),snowRight:num(x.snowLoad),
   windLeft:null,windRight:null,windWall:null,windEndFront:null,windEndBack:null,
   climate:{city:x.city||"",groundSnow_kN_m2:num(x.snowLoad),snowRegion:num(x.snowRegion),basicWind_kmh:num(x.windSpeed),basicWindPressure_kN_m2:num(x.windPressure),elevation_m:num(x.climateElevation),latitude:num(x.climateLatitude),longitude:num(x.climateLongitude),terrain:x.terrain||"",openingState:x.enclosure||"enclosed",source:x.climateSource||""},
   legacyAverages:{dead:avg(x.deadLoad,x.deadLoad),live:avg(x.liveLoad,x.liveLoad),snow:avg(x.snowLoad,x.snowLoad)}
  },
  foundation:{soilType:x.soilType||"",soilQa:num(x.soilQa),soilQaBasis:x.soilQaBasis||"",soilSource:x.soilSource||""},
  compatibility:{legacy3DModelSupportsGableOnly:true,independentGeometryEngineSupportsMonoSlope:true,monoSlopeAnalysisIntegrationVerified:false,windLoadsRequireVerifiedSurfacePressures:true,sectionDatabaseMustBePopulated:true,codeLoadCombinationsRequireVerification:true}
 };
}
function validateForEngine(project){
 const p=toLegacyPayload(project),errors=[],warnings=[];
 if(!p.geometry.span||!p.geometry.length||!p.geometry.spacing||!p.geometry.height)errors.push("ابعاد اصلی هندسه کامل نیست.");
 if(!p.material.Fy_MPa||!p.material.E_GPa)errors.push("خواص فولاد کامل نیست.");
 if(p.geometry.roofType==="mono")warnings.push("هندسه تک‌شیب در مولد مستقل V3 پشتیبانی می‌شود؛ اما اتصال کامل آن به بارگذاری، تخصیص مقاطع و زنجیره تحلیل هنوز باید جداگانه اعتبارسنجی شود. موتور/مدل قدیمی فقط دوشیب را پشتیبانی می‌کند.");
 if(p.loads.climate.basicWind_kmh===null||!p.loads.climate.source)warnings.push("سرعت مبنای باد یا منبع اقلیمی وارد نشده؛ بار باد قابل تولید نیست.");
 if(p.loads.climate.groundSnow_kN_m2===null||p.loads.climate.snowRegion===null)warnings.push("بار برف زمین یا منطقه برف ثبت نشده؛ بار برف بام و ترکیبات برف قابل تأیید نیستند.");
 if(!p.foundation.soilType||!p.foundation.soilQa)warnings.push("داده ژئوتکنیک ناقص است؛ کنترل نهایی فونداسیون قابل انجام نیست.");
 return {payload:p,errors,warnings,ready:errors.length===0};
}
root.SahroudEngineAdapter={toLegacyPayload,validateForEngine};
})(window);