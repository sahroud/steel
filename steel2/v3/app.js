(function(){
"use strict";
const form=document.getElementById("projectForm");
const pages=[...document.querySelectorAll(".page")];
const nav=[...document.querySelectorAll("[data-step]")];
let index=0,timer=null;
const key="sahroudSteel.v3.project";
const field=name=>form.elements.namedItem(name);
function data(){const out={schema:"sahroud-steel-project",version:3,updatedAt:new Date().toISOString(),inputs:{}};for(const el of form.elements){if(!el.name)continue;out.inputs[el.name]=el.value;}if(window.SahroudEngineAdapter)out.engineBridge=window.SahroudEngineAdapter.toLegacyPayload(out);return out;}
function buildProjectGeometry(){const result=window.SahroudSteelGeometry.build(data());if(String(field("crane").value||"none")!=="none"){if(!window.SahroudCraneRunwayGeometry)throw Error("ماژول هندسه تیر حمال جرثقیل بارگذاری نشده است.");const runway=window.SahroudCraneRunwayGeometry.attach(result.model,data().inputs);result.model=runway.model;result.craneRunway=runway;result.groups=result.model.members.reduce((o,m)=>(o[m.sectionKey]=(o[m.sectionKey]||0)+1,o),{});result.validation.nodeCount=result.model.nodes.length;result.validation.memberCount=result.model.members.length;result.validation.valid=result.validation.valid&&runway.status==="geometry_only_unverified";}if(!window.SahroudCandidateBracingApproval)throw Error("ماژول تأیید مستند مهاربندهای پیشنهادی بارگذاری نشده است.");const approvalField=field("candidateBracingApprovalInput");const approvalPayload=approvalField&&approvalField.value.trim()?JSON.parse(approvalField.value):null;result.model=window.SahroudCandidateBracingApproval.attach(result.model,approvalPayload);return result;}
function setStatus(s){document.getElementById("saveState").textContent=s;}
function saveLocal(){try{localStorage.setItem(key,JSON.stringify(data()));setStatus("ذخیره خودکار انجام شد");}catch(e){setStatus("ذخیره خودکار در این مرورگر در دسترس نیست؛ فایل JSON بگیرید");}}
function schedule(){clearTimeout(timer);setStatus("در حال ذخیره…");timer=setTimeout(saveLocal,450);}
function load(d){const x=d?.inputs||d;for(const [k,v] of Object.entries(x||{})){const el=field(k);if(el&&v!==undefined)el.value=String(v);}const stability=field("memberStabilityInput");if(stability)stability.dispatchEvent(new Event("change",{bubbles:true}));updateGeometry();schedule();}
function go(n){index=Math.max(0,Math.min(pages.length-1,n));pages.forEach((p,i)=>p.classList.toggle("active",i===index));nav.forEach((b,i)=>b.classList.toggle("active",i===index));document.getElementById("prevBtn").disabled=index===0;document.getElementById("nextBtn").textContent=index===pages.length-1?"پایان مراحل":"مرحله بعد";document.getElementById("progressFill").style.width=((index+1)/pages.length*100)+"%";window.scrollTo({top:0,behavior:"smooth"});}
function updateGeometry(){const span=Number(field("span").value),length=Number(field("length").value),spacing=Number(field("frameSpacing").value),height=Number(field("columnHeight").value),slope=Number(field("roofSlope").value),type=field("roofType").value;if(!(span>0&&length>0&&spacing>0&&height>0&&slope>0))return;const bays=Math.ceil(length/spacing),rise=type==="mono"?span*slope/100:span/2*slope/100;field("frameCount").value=bays+1;field("ridgeHeight").value=(height+rise).toFixed(2);document.getElementById("geometrySummary").textContent=span+" × "+length+" متر | شیب "+slope+"٪ | "+(bays+1)+" قاب";drawFrame(span,height,rise,type);}
function drawFrame(span,height,rise,type){const svg=document.getElementById("framePreview");svg.innerHTML="";const ns="http://www.w3.org/2000/svg";const el=(tag,attrs)=>{const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));svg.appendChild(e);return e;};const left=130,right=510,base=218,top=base- Math.min(145,height*18),peak=base-Math.min(205,(height+rise)*18),mid=(left+right)/2;el("line",{x1:40,y1:base,x2:600,y2:base,stroke:"#8a9ca5","stroke-width":2});el("line",{x1:left,y1:base,x2:left,y2:top,stroke:"#176b9b","stroke-width":8,"stroke-linecap":"round"});el("line",{x1:right,y1:base,x2:right,y2:top,stroke:"#176b9b","stroke-width":8,"stroke-linecap":"round"});if(type==="mono"){el("line",{x1:left,y1:top,x2:right,y2:peak,stroke:"#d97706","stroke-width":8,"stroke-linecap":"round"});}else{el("line",{x1:left,y1:top,x2:mid,y2:peak,stroke:"#d97706","stroke-width":8,"stroke-linecap":"round"});el("line",{x1:mid,y1:peak,x2:right,y2:top,stroke:"#d97706","stroke-width":8,"stroke-linecap":"round"});}const t=el("text",{x:320,y:25,"text-anchor":"middle",fill:"#345766","font-size":14});t.textContent=type==="mono"?"قاب تک‌شیب":"قاب دوشیب";const gallery=document.getElementById("galleryFramePreview");if(gallery)gallery.innerHTML=svg.innerHTML;}
function invalidateAnalysisResults(){
 if(window.SahroudSteelV3AnalysisResults){
  window.SahroudSteelV3AnalysisInvalidatedAt=new Date().toISOString();
  window.SahroudSteelV3AnalysisInvalidationReason="ورودی‌های پروژه پس از آخرین تحلیل تغییر کرده‌اند.";
  window.SahroudSteelV3AnalysisResults=null;
  window.SahroudSteelV3LoadCases=null;
  window.SahroudSteelV3ReactionCombos=null;
  window.SahroudSteelV3CombinationResults=null;
  window.SahroudSteelV3MemberDemand=null;
  window.SahroudSteelV3MemberReadiness=null;
  const ids=["roofGravityAnalysisResult","foundationReactionResult","reactionComboResult","reactionComboEnvelopeResult"];
  ids.forEach(id=>{const el=document.getElementById(id);if(el)el.textContent="ورودی‌های پروژه تغییر کرده‌اند؛ تحلیل قبلی باطل شد. برای استفاده از واکنش‌ها، تحلیل را دوباره اجرا کنید.";});
  const node=document.getElementById("foundationReactionNode");
  if(node){node.innerHTML="";node.add(new Option("ابتدا تحلیل بار را دوباره اجرا کنید",""));}
 }
}
const isAnalysisAffectingInput=target=>{
 const id=String(target?.id||"");
 if(id==="reactionComboName"||/^factor(?:DEAD_ROOF|LIVE_ROOF|BALANCED_SNOW_ROOF|WIND_FROM_LEFT|WIND_FROM_RIGHT|WIND_FROM_FRONT|WIND_FROM_REAR)$/.test(id))return false;
 if(id==="foundationReactionCase"||id==="foundationReactionNode"||id==="reactionCandidateImportFile"||id==="foundationSlsPackageImportFile")return false;
 return true;
};
const handleProjectFieldChange=e=>{
 if(isAnalysisAffectingInput(e.target)){
  window.SahroudSteelV3Model=null;
  invalidateAnalysisResults();
 }
 updateGeometry();
 schedule();
};
form.addEventListener("input",handleProjectFieldChange);
form.addEventListener("change",handleProjectFieldChange);
// مدیریت پروفایل اقلیمی شهر فقط در climate-profile.js انجام می‌شود تا دو منبع متعارض فعال نباشند.
nav.forEach((b,i)=>b.addEventListener("click",()=>go(i)));
document.getElementById("prevBtn").addEventListener("click",()=>go(index-1));
document.getElementById("nextBtn").addEventListener("click",()=>{if(index<pages.length-1)go(index+1);else{saveLocal();setStatus("ورودی‌ها ذخیره شدند؛ موتور محاسباتی در مرحله اتصال قرار دارد.");}});
document.getElementById("buildGeometryBtn").addEventListener("click",()=>{
 const out=document.getElementById("geometryResult");
 try{
  const result=buildProjectGeometry();
  window.SahroudSteelV3Model=result.model;
  const g=result.model.geometry;
  const groups=Object.entries(result.groups).map(([k,v])=>k+": "+v).join("، ");
  out.textContent=(result.validation.valid?"مدل هندسی تولید شد. ":"مدل تولید شد اما خطای اعتبارسنجی دارد. ")+
   "تعداد قاب: "+g.frameCount+" | گره‌ها: "+result.validation.nodeCount+
   " | اعضا: "+result.validation.memberCount+" | تکیه‌گاه‌های هندسی: "+result.validation.supportCount+
   " | گروه اعضا: "+groups+" | نوع سقف: "+(g.roofType==="mono"?"تک‌شیب":"دوشیب")+
   " . "+result.model.scope+(result.validation.errors.length?" خطاها: "+result.validation.errors.join("؛ "):"");
 }catch(error){out.textContent="تولید مدل هندسی متوقف شد: "+error.message;}
});
function renderProfileAssignments(){
 const host=document.getElementById("sectionProfileAssignments");
 if(!host||!window.SahroudSteelSections)return;
 host.innerHTML="";
 Object.entries(window.SahroudSteelSections.groups).forEach(([key,label])=>{
  const wrap=document.createElement("label");
  if(!["column","rafter","endPost","endGirt"].includes(key)){
   wrap.textContent=label+" — ورود دستی مقطع واقعی Z/C/نبشی/میلگرد در JSON";
   const note=document.createElement("small");note.textContent="کتابخانه IPE برای این گروه به‌عنوان پیش‌فرض پیشنهاد نمی‌شود.";wrap.appendChild(note);host.appendChild(wrap);return;
  }
  wrap.textContent=label+" — انتخاب مقطع IPE";
  const select=document.createElement("select");select.dataset.sectionGroup=key;
  const empty=document.createElement("option");empty.value="";empty.textContent="انتخاب نشده";select.appendChild(empty);
  window.SahroudSteelSections.profiles.IPE.forEach(p=>{const o=document.createElement("option");o.value=p.name;o.textContent=p.name+" | A="+p.A_cm2+" cm²";select.appendChild(o);});
  select.addEventListener("change",()=>{
   if(!select.value)return;
   try{
    const c=JSON.parse(document.getElementById("sectionCatalogInput").value);
    window.SahroudSteelSections.assignProfile(c,key,select.value);
    document.getElementById("sectionCatalogInput").value=JSON.stringify(c,null,2);
    document.getElementById("sectionCatalogResult").textContent=label+": "+select.value+" از جدول مرجع به بانک اضافه شد؛ جهت‌گیری و تناسب کاربرد باید کنترل شود.";
   }catch(e){document.getElementById("sectionCatalogResult").textContent="ابتدا بانک پایه را بسازید: "+e.message;}
  });
  wrap.appendChild(select);host.appendChild(wrap);
 });
}
renderProfileAssignments();
document.getElementById("coldGenerateBtn").addEventListener("click",()=>{
 const out=document.getElementById("coldGenerateResult");
 try{
  const result=window.SahroudColdFormed.make({type:document.getElementById("coldType").value,h:document.getElementById("coldH").value,b1:document.getElementById("coldB1").value,b2:document.getElementById("coldB2").value,t:document.getElementById("coldT").value,lip:document.getElementById("coldLip").value});
  document.getElementById("customSectionName").value=result.name;
  document.getElementById("customSectionPolygon").value=JSON.stringify(result.points);
  document.getElementById("customSectionResult").textContent="مختصات تولید شد. اکنون «محاسبه خواص هندسی» را بزنید و سپس J معتبر را جداگانه وارد کنید.";
  out.textContent=result.note+" مختصات به محاسبه‌گر پایین منتقل شد.";
 }catch(e){out.textContent="ساخت مقطع انجام نشد: "+e.message;}
});
function readCustomSection(){
 const points=JSON.parse(document.getElementById("customSectionPolygon").value);
 return window.SahroudSectionGeometry.calculate(points);
}
document.getElementById("customSectionCalcBtn").addEventListener("click",()=>{
 const out=document.getElementById("customSectionResult");
 try{
  const p=readCustomSection();
  out.textContent="مساحت: "+p.A_cm2.toFixed(3)+" cm² | مرکز سطح: ("+p.cx_mm.toFixed(2)+", "+p.cy_mm.toFixed(2)+") mm | Ix: "+p.Iy_cm4.toFixed(2)+" cm⁴ | Iy: "+p.Iz_cm4.toFixed(2)+" cm⁴ | Ixy: "+p.Ixy_cm4.toFixed(2)+" cm⁴ | ممان‌های اصلی: "+p.principalI1_cm4.toFixed(2)+" و "+p.principalI2_cm4.toFixed(2)+" cm⁴ | زاویه محور اصلی: "+p.principalAngle_deg.toFixed(2)+" درجه. این محورها به نگاشت محلی حل‌گر اعمال نشده‌اند؛ J و مرکز برش/کمانش موضعی نیز محاسبه نشده‌اند.";
 }catch(e){out.textContent="محاسبه انجام نشد: "+e.message;}
});
document.getElementById("customSectionApplyBtn").addEventListener("click",()=>{
 const out=document.getElementById("customSectionResult");
 try{
  const p=readCustomSection(),J=Number(document.getElementById("customSectionJ").value);
  if(!(J>0&&Number.isFinite(J)))throw Error("برای ثبت مقطع در مدل، J معتبر باید جداگانه وارد شود؛ محاسبه‌گر آن را حدس نمی‌زند.");
  const area=document.getElementById("sectionCatalogInput"),c=JSON.parse(area.value);
  const group=document.getElementById("customSectionGroup").value;
  const isCold=/^[CZ]/i.test(document.getElementById("customSectionName").value.trim());
  c.groups[group]={profile:document.getElementById("customSectionName").value.trim()||"مقطع سفارشی",A_cm2:p.A_cm2,Iy_cm4:p.Iy_cm4,Iz_cm4:p.Iz_cm4,J_cm4:J,Ixy_cm4:p.Ixy_cm4,principalI1_cm4:p.principalI1_cm4,principalI2_cm4:p.principalI2_cm4,principalAngle_deg:p.principalAngle_deg,advancedColdFormed:isCold};
  area.value=JSON.stringify(c,null,2);
  out.textContent="مقطع در بانک ثبت شد. "+(isCold?"هشدار: Z/C سردنورد به علت مرکز برش خارج از مرکز، کمانش موضعی/اعوجاجی و اثر پیچش، فعلاً برای تحلیل سازه‌ای خودکار مسدود است؛ ثبت آن فقط برای بانک هندسی است. ":"")+"مقدار J و جهت‌گیری باید از مرجع معتبر کنترل شوند.";
 }catch(e){out.textContent="ثبت انجام نشد: "+e.message;}
});
document.getElementById("sectionTemplateBtn").addEventListener("click",()=>{
 const area=document.getElementById("sectionCatalogInput");
 const c=window.SahroudSteelSections.template();
 const grade=field("steelGrade").value;
 c.material.grade=grade==="ST52"?"ST52 / S355":(grade==="ST44"?"ST44 / S275":"ST37 / S235");
 c.material.Fy_MPa=grade==="ST52"?355:(grade==="ST44"?275:235);
 field("steelFy").value=String(c.material.Fy_MPa);
 c.material.E_GPa=200;c.material.G_GPa=77;
 area.value=JSON.stringify(c,null,2);
 document.querySelectorAll("[data-section-group]").forEach(s=>s.value="");
 document.getElementById("sectionCatalogResult").textContent="بانک پایه بارگذاری شد. E=200 و G=77 گیگاپاسکال؛ Fy اولیه برای ضخامت تا ۱۶ میلی‌متر درج شده است. مقطع هر گروه را جداگانه انتخاب کنید.";
});
document.getElementById("sectionValidateBtn").addEventListener("click",()=>{
 const out=document.getElementById("sectionCatalogResult");
 try{
  const catalog=JSON.parse(document.getElementById("sectionCatalogInput").value);
  const model=buildProjectGeometry().model;
  const result=window.SahroudSteelSections.validate(model,catalog);
  out.textContent=(result.valid?"خواص تمام گروه‌های استفاده‌شده کامل است. ":"اعتبارسنجی متوقف شد. ")+result.errors.concat(result.warnings).join("؛ ");
  if(result.valid){
   window.SahroudSteelV3SectionResolver=window.SahroudSteelSections.resolve(model,catalog);
   window.SahroudSteelV3SectionCatalog=catalog;
   out.textContent+=" نگاشت خواص به واحد SI آماده است؛ تحلیل سوله هنوز اجرا نشده است.";
  }
 }catch(error){out.textContent="بانک مقاطع قابل اعتبارسنجی نیست: "+error.message;}
});
document.getElementById("stabilityScreenBtn").addEventListener("click",()=>{
 const out=document.getElementById("stabilityScreenResult");
 try{
  if(!window.SahroudSteel3D||!window.SahroudSteelSections)throw Error("موتور تحلیل یا بانک مقاطع بارگذاری نشده است.");
  if(field("roofType").value==="mono")throw Error("غربال پایداری این مسیر فقط برای قاب دوشیب قابل استفاده است؛ اتصال و اعتبارسنجی کامل قاب تک‌شیب به حل‌گر هنوز انجام نشده و برای جلوگیری از نتیجه گمراه‌کننده، تحلیل متوقف شد.");
  const catalog=JSON.parse(document.getElementById("sectionCatalogInput").value);
  const built=buildProjectGeometry();
  if(!built.validation.valid)throw Error("هندسه معتبر نیست: "+built.validation.errors.join("؛ "));
  if(built.craneRunway)throw Error("تحلیل جرثقیل تا زمان مدل‌سازی ریل، خروج از محور/کنسول، مهار جانبی و آزادسازی واقعی اتصال تیر حمال مسدود است. هندسه فعلی فقط برای بازبینی سه‌بعدی است.");
  const model=built.model;
  const resolver=window.SahroudSteelSections.resolve(model,catalog);
  const supports=window.SahroudSteelSections.supports(model,field("baseCondition").value);
  if(supports.length!==model.supportNodes.length||!supports.length)throw Error("تعداد یا تعریف تکیه‌گاه‌ها معتبر نیست.");
  const result=window.SahroudSteel3D.analyze(model,{sectionResolver:resolver,supports,nodalLoads:[]});
  if(!result.success)throw Error("حل‌گر نتیجه موفق اعلام نکرد.");
  if(!result.equilibrium||!result.equilibrium.ok)throw Error("کنترل تعادل داخلی حل‌گر موفق نبود.");
  out.textContent="حل ماتریس سختی بدون بارگذاری موفق شد. "+result.nodeCount+" گره، "+result.memberCount+" عضو، "+supports.length+" تکیه‌گاه؛ درجات آزادی آزاد: "+result.equilibrium.freeDofCount+". با این حال این فقط غربال اولیه است و پایداری فیزیکی، مهاربندی واقعی، بارها، آزادسازی‌ها و ضوابط آیین‌نامه‌ای را تأیید نمی‌کند.";
 }catch(error){out.textContent="غربال اولیه متوقف شد: "+error.message+" هیچ نتیجه طراحی تولید نشد.";}
});
document.getElementById("loadGeneratorTestBtn").addEventListener("click",()=>{
 const out=document.getElementById("loadGeneratorTestResult");
 try{
  const r=window.SahroudSteelLoadTests.run();
  out.textContent=(r.passed?"آزمون تولید بار و جهت باد موفق بود. ":"آزمون ناموفق بود. ")+
   r.tests.map(t=>(t.roofType==="gable"?"دوشیب":"تک‌شیب")+": منطقه برف "+t.region+"؛ برف با Ce فعلی "+t.snowAtCe.toFixed(3)+" و با دوبرابر کردن Ce "+t.snowAtDoubleCe.toFixed(3)+" kN/m²؛ اعضای باد چپ "+t.windLeftMembers+" و باد راست "+t.windRightMembers+"؛ باد طولی پیشانی/انتها "+t.windFrontMembers+"/"+t.windRearMembers).join(" | ")+
   ". "+r.scope;
 }catch(error){out.textContent="آزمون تولید بار ناموفق: "+error.message;}
});
document.getElementById("geometryTestBtn").addEventListener("click",()=>{
 const out=document.getElementById("geometryTestResult");
 try{
  const r=window.SahroudSteelGeometryTests.run();
  out.textContent=(r.passed?"هر دو آزمون هندسه موفق بودند. ":"آزمون هندسه ناموفق بود. ")+
   r.tests.map(t=>(t.roofType==="gable"?"دوشیب":"تک‌شیب")+": "+t.frames+" قاب، "+t.nodes+" گره، "+t.members+" عضو، "+t.supports+" تکیه‌گاه، خیز "+t.riseM+" متر").join(" | ")+
   " . "+r.scope;
 }catch(error){out.textContent="آزمون هندسه ناموفق: "+error.message;}
});
document.getElementById("solverTestBtn").addEventListener("click",()=>{
 const out=document.getElementById("solverTestResult");
 try{
  const result=window.SahroudSteelEngineTests.run();
  const t=result.tests[0];
  out.innerHTML="<h3>"+(result.passed?"آزمون مرجع با موفقیت گذشت":"آزمون مرجع ناموفق بود")+"</h3><p>تغییرمکان نوک تیر: "+t.actualTipDeflectionM.toExponential(5)+" متر؛ مقدار نظری: "+t.expectedTipDeflectionM.toExponential(5)+" متر.</p><p>خطای نسبی تغییرمکان: "+(t.displacementRelativeError*100).toExponential(3)+"٪؛ واکنش تکیه‌گاهی: "+t.supportReactionYN.toFixed(3)+" نیوتن.</p><p>"+(t.equilibrium.ok?"تعادل نیرو و لنگر برقرار است.":"کنترل تعادل ناموفق است.")+"</p><p>این نتیجه فقط اعتبارسنجی اولیه حل‌گر با یک مثال مرجع است؛ مدل سوله هنوز به این موتور متصل نشده است.</p>";
 }catch(error){out.textContent="اجرای آزمون با خطا متوقف شد: "+error.message;}
});
document.getElementById("engineCheckBtn").addEventListener("click",()=>{const result=window.SahroudEngineAdapter?.validateForEngine?.(data());const out=document.getElementById("engineReadiness");if(!result){out.textContent="ماژول اتصال موتور بارگذاری نشده است.";return;}out.innerHTML="<h3>"+(result.ready?"ورودی‌های پایه از نظر ساختاری آماده‌اند":"ورودی‌های پایه ناقص‌اند")+"</h3>"+(result.errors.length?("<b>موارد مانع:</b><ul>"+result.errors.map(x=>"<li>"+x+"</li>").join("")+"</ul>"):"")+(result.warnings.length?("<b>هشدارها و محدودیت‌ها:</b><ul>"+result.warnings.map(x=>"<li>"+x+"</li>").join("")+"</ul>"):"")+"<p>این بررسی فقط آمادگی داده‌ها را می‌سنجد و به‌معنای اجرای تحلیل یا تأیید سازه نیست.</p>";});
document.getElementById("roofGravityLoadBtn").addEventListener("click",()=>{
 const out=document.getElementById("roofGravityLoadResult");
 try{
  if(!window.SahroudSteelLoads||!window.SahroudSteelGeometry||!window.SahroudSteel3D)throw Error("ماژول تولید بار، هندسه یا موتور تحلیل بارگذاری نشده است.");
  const built=buildProjectGeometry();
  if(!built.validation.valid)throw Error("هندسه معتبر نیست: "+built.validation.errors.join("؛ "));
  const r=window.SahroudSteelLoads.generate(built.model,{deadLoad:field("deadLoad").value,liveLoad:field("liveLoad").value,snowLoad:field("snowLoad").value,snowRegion:field("snowRegion").value,snowImportance:field("snowImportance").value,snowExposure:field("snowExposure").value,snowThermal:field("snowThermal").value,roofSurface:field("roofSurface").value,roofSlope:field("roofSlope").value,snowUnbalancedLeftFactor:field("snowUnbalancedLeftFactor").value,snowUnbalancedRightFactor:field("snowUnbalancedRightFactor").value,snowUnbalancedEdition:field("snowUnbalancedEdition").value,snowUnbalancedReference:field("snowUnbalancedReference").value,windwardWallNet:field("windwardWallNet").value,leewardWallNet:field("leewardWallNet").value,windwardRoofNet:field("windwardRoofNet").value,leewardRoofNet:field("leewardRoofNet").value,windwardEndWallNet:field("windwardEndWallNet").value,leewardEndWallNet:field("leewardEndWallNet").value},window.SahroudSteel3D);
  window.SahroudSteelV3LoadCases=r.cases;
  const d=r.cases.DEAD_ROOF.totalVertical_kN,l=r.cases.LIVE_ROOF.totalVertical_kN,sn=r.cases.BALANCED_SNOW_ROOF.totalVertical_kN;
  const snowCases=Object.keys(r.cases).filter(k=>k.includes("SNOW"));
  out.textContent="حالت‌های بار مستقل تولیدشده: "+Object.keys(r.cases).length+". مرده: "+d.toFixed(2)+" kN | زنده: "+l.toFixed(2)+" kN | برف متوازن: "+sn.toFixed(2)+" kN (Pr="+r.snow.balancedRoof_kN_m2.toFixed(3)+" kN/m²، Cs="+r.snow.slopeFactor.toFixed(3)+") | حالات برف: "+snowCases.join("، ")+" | ردیف پرلین: "+r.rows.length+". "+r.scope;
 }catch(error){out.textContent="تولید بار سقف متوقف شد: "+error.message;}
});
document.getElementById("roofGravityAnalyzeBtn").addEventListener("click",()=>{
 const out=document.getElementById("roofGravityAnalysisResult");
 try{
  if(!window.SahroudSteel3D||!window.SahroudSteelSections||!window.SahroudSteelGeometry||!window.SahroudSteelLoads)throw Error("موتور تحلیل، بانک مقاطع، مولد هندسه یا مولد بارگذاری بارگذاری نشده است.");
  const built=buildProjectGeometry();
  if(!built.validation.valid)throw Error("هندسه معتبر نیست: "+built.validation.errors.join("؛ "));
  if(built.craneRunway)throw Error("تحلیل بارگذاری جرثقیل تا تکمیل مدل ریل، اتصال، مهار جانبی و اثر خروج از محور مجاز نیست.");
  // Rebuild load cases from the current form values to prevent stale geometry or loads.
  const generated=window.SahroudSteelLoads.generate(built.model,{
   deadLoad:field("deadLoad").value,liveLoad:field("liveLoad").value,snowLoad:field("snowLoad").value,snowRegion:field("snowRegion").value,snowImportance:field("snowImportance").value,snowExposure:field("snowExposure").value,snowThermal:field("snowThermal").value,roofSurface:field("roofSurface").value,roofSlope:field("roofSlope").value,snowUnbalancedLeftFactor:field("snowUnbalancedLeftFactor").value,snowUnbalancedRightFactor:field("snowUnbalancedRightFactor").value,snowUnbalancedEdition:field("snowUnbalancedEdition").value,snowUnbalancedReference:field("snowUnbalancedReference").value,windwardWallNet:field("windwardWallNet").value,leewardWallNet:field("leewardWallNet").value,windwardRoofNet:field("windwardRoofNet").value,leewardRoofNet:field("leewardRoofNet").value,windwardEndWallNet:field("windwardEndWallNet").value,leewardEndWallNet:field("leewardEndWallNet").value
  },window.SahroudSteel3D);
  const cases=generated.cases;
  window.SahroudSteelV3LoadCases=cases;
  const catalog=JSON.parse(document.getElementById("sectionCatalogInput").value);
  const check=window.SahroudSteelSections.validate(built.model,catalog);
  if(!check.valid)throw Error("تحلیل به علت نقص مقاطع متوقف شد: "+check.errors.slice(0,8).join("؛ ")+(check.errors.length>8?" و "+(check.errors.length-8)+" مورد دیگر.":""));
  const resolver=window.SahroudSteelSections.resolve(built.model,catalog);
  const supports=window.SahroudSteelSections.supports(built.model,field("baseCondition").value);
  if(!supports.length||supports.length!==built.model.supportNodes.length)throw Error("تکیه‌گاه‌ها ناقص یا نامعتبرند.");
  const results={};
  for(const name of ["DEAD_ROOF","LIVE_ROOF","BALANCED_SNOW_ROOF","WIND_FROM_LEFT","WIND_FROM_RIGHT","WIND_FROM_FRONT","WIND_FROM_REAR"]){
   const r=window.SahroudSteel3D.analyze(cases[name].model,{
    sectionResolver:resolver,supports,nodalLoads:[],releasePurlinRafterRotation:true
   });
   if(!r.success)throw Error("حل‌گر برای "+name+" موفق نشد.");
   if(!r.equilibrium||!r.equilibrium.ok)throw Error("کنترل تعادل نیرو یا لنگر در "+name+" ناموفق است.");
   results[name]=r;
  }
  window.SahroudSteelV3AnalysisResults=results;
  const fmt=v=>Number(v).toExponential(3);
  const describe=(name,label)=>{
   const r=results[name],m=r.maxDisplacement;
   const rf=r.equilibrium.supportReactionN.map(v=>(v/1000).toFixed(2)).join("/");
   const rm=r.equilibrium.supportMomentNm.map(v=>(v/1000).toFixed(2)).join("/");
   return label+": بیشینه انتقال "+fmt(r.maxTranslation*1000)+" mm در گره "+(m?m.nodeId:"—")+
    "؛ تعداد واکنش‌های غیرصفر "+r.reactions.length+"؛ مجموع واکنش تکیه‌گاهی Fx/Fy/Fz="+rf+" kN و Mx/My/Mz="+rm+" kN·m"+
    "؛ باقیمانده نسبی تعادل نیرو "+fmt(r.equilibrium.relativeForceResidual)+" و لنگر "+fmt(r.equilibrium.relativeMomentResidual);
  };
  out.textContent="تحلیل خطی هفت حالت بارگذاری با داده‌های فعلی فرم انجام شد. "+describe("DEAD_ROOF","بار مرده")+
   " | "+describe("LIVE_ROOF","بار زنده")+" | "+describe("BALANCED_SNOW_ROOF","برف متوازن")+" | "+describe("WIND_FROM_LEFT","باد از چپ")+" | "+describe("WIND_FROM_RIGHT","باد از راست")+" | "+describe("WIND_FROM_FRONT","باد از پیشانی")+" | "+describe("WIND_FROM_REAR","باد از انتها")+
   ". بار برف متوازن محاسبه‌شده "+generated.snow.balancedRoof_kN_m2.toFixed(3)+" kN/m² (Cs="+generated.snow.slopeFactor.toFixed(3)+"). بار مرده کل برآوردشده "+generated.cases.DEAD_ROOF.totalVertical_kN.toFixed(2)+
   " kN، بار زنده "+generated.cases.LIVE_ROOF.totalVertical_kN.toFixed(2)+" kN و برف متوازن کل "+generated.cases.BALANCED_SNOW_ROOF.totalVertical_kN.toFixed(2)+
   " kN است. نتایج خام در window.SahroudSteelV3AnalysisResults نگهداری شد. این تحلیل خطی اکنون هر چهار جهت باد عرضی و طولی را جداگانه حل می‌کند؛ با این حال بدون ترکیبات آیین‌نامه‌ای، برف نامتوازن/جزئی/انباشتگی/لغزش، باد طولی سقف و اثرات دینامیکی، جرثقیل، P-Delta، کمانش و طراحی مقاومت/اتصالات است و تأیید نهایی سازه محسوب نمی‌شود.";
 }catch(error){out.textContent="تحلیل بار سقف متوقف شد: "+error.message+" هیچ نتیجه طراحی یا تأیید سازه‌ای صادر نشد.";}
});
document.getElementById("loadCombinationAnalyzeBtn").addEventListener("click",()=>{
 const out=document.getElementById("loadCombinationAnalysisResult");
 const download=document.getElementById("downloadCombinationReactionsBtn");
 try{
  if(!window.SahroudSteelCombinations||!window.SahroudSteelLoads||!window.SahroudSteel3D||!window.SahroudSteelSections)throw Error("موتور ترکیب بار یا یکی از موتورهای تحلیل بارگذاری نشده است.");
  const payload=JSON.parse(document.getElementById("loadCombinationsInput").value||"{}");
  if(!Array.isArray(payload.combinations)||!payload.combinations.length)throw Error("آرایه combinations را با حداقل یک ترکیب مستند وارد کنید.");
  const built=buildProjectGeometry();
  if(!built.validation.valid)throw Error("هندسه معتبر نیست: "+built.validation.errors.join("؛ "));
  if(built.craneRunway)throw Error("تحلیل ترکیبات بار با جرثقیل تا تأیید مسیر بار، ریل و اتصالات مسدود است.");
  const generated=window.SahroudSteelLoads.generate(built.model,{
   deadLoad:field("deadLoad").value,liveLoad:field("liveLoad").value,snowLoad:field("snowLoad").value,
   snowRegion:field("snowRegion").value,snowImportance:field("snowImportance").value,snowExposure:field("snowExposure").value,
   snowThermal:field("snowThermal").value,roofSurface:field("roofSurface").value,roofSlope:field("roofSlope").value,
   snowUnbalancedLeftFactor:field("snowUnbalancedLeftFactor").value,snowUnbalancedRightFactor:field("snowUnbalancedRightFactor").value,
   snowUnbalancedEdition:field("snowUnbalancedEdition").value,snowUnbalancedReference:field("snowUnbalancedReference").value,
   windwardWallNet:field("windwardWallNet").value,leewardWallNet:field("leewardWallNet").value,
   windwardRoofNet:field("windwardRoofNet").value,leewardRoofNet:field("leewardRoofNet").value,
   windwardEndWallNet:field("windwardEndWallNet").value,leewardEndWallNet:field("leewardEndWallNet").value
  },window.SahroudSteel3D);
  const catalog=JSON.parse(document.getElementById("sectionCatalogInput").value);
  const check=window.SahroudSteelSections.validate(built.model,catalog);
  if(!check.valid)throw Error("تحلیل ترکیبات به علت نقص مقاطع متوقف شد: "+check.errors.slice(0,8).join("؛ "));
  const resolver=window.SahroudSteelSections.resolve(built.model,catalog);
  const fingerprint=properties=>String(properties?.sectionPropertyFingerprint||"").trim();
  Object.values(generated.cases).forEach(item=>{
   if(!item?.model||!Array.isArray(item.model.members))throw Error("مدل عضو برای ثبت شناسنامه مقطع در حالت بار موجود نیست.");
   item.model.members=item.model.members.map(member=>{
    const properties=resolver(member);
    if(!properties)throw Error("خواص مقطع برای عضو "+member.id+" قابل بازیابی نیست.");
    const id=fingerprint(properties);
    if(!id)throw Error("شناسه پایدار خواص مقطع برای عضو "+member.id+" تولید نشده است؛ تحلیل ترکیبات متوقف شد.");
    const sectionProperties={...properties,sectionPropertyFingerprint:id};
    return {...member,sectionProperties,sectionPropertyFingerprint:id,sectionOrientationVerified:properties.sectionOrientationVerified===true,sectionRollDeg:properties.sectionRollDeg??0,sectionOrientationSource:properties.sectionOrientationSource||"not-confirmed"};
   });
  });
  const supports=window.SahroudSteelSections.supports(built.model,field("baseCondition").value);
  if(!supports.length||supports.length!==built.model.supportNodes.length)throw Error("تکیه‌گاه‌ها ناقص یا نامعتبرند.");
  const batch=window.SahroudSteelCombinations.analyzeBatch({
   cases:generated.cases,combinations:payload.combinations,engine:window.SahroudSteel3D,
   solverOptions:{sectionResolver:resolver,supports,releasePurlinRafterRotation:true}
  });
  window.SahroudSteelV3CombinationResults=batch.results;
  window.SahroudSteelV3AnalysisInvalidatedAt=null;
  window.SahroudSteelV3AnalysisInvalidationReason=null;
  window.SahroudSteelV3MemberDemand=null;
  window.SahroudSteelV3MemberReadiness=null;
  const lines=batch.results.map(r=>{
   const eq=r.equilibrium?.ok?"تعادل برقرار":"تعادل ناموفق";
   const status=r.combinationStatus==="USER_ATTESTED"?"اظهار بازبینی کاربر ثبت شده؛ تأیید مستقل نشده":"مرجع/بازبینی تأییدنشده";
   const ledger=r.supportReactionLedgerAudit?.complete?"دفتر واکنش کامل":"دفتر واکنش ناقص";
   return r.loadCase+" ("+r.combinationClassification+") — "+status+" — "+eq+" — "+ledger+" — "+r.supportReactionLedger.length+" پایه";
  });
  out.textContent=lines.join("\n")+"\n\n"+batch.scope+"\nتوجه: تأیید بازبین، اظهارنظر ثبت‌شده کاربر است؛ نرم‌افزار صحت مستقل ضرایب یا کفایت همه حالت‌های بار را گواهی نمی‌کند. دامنه فعلی مولد بار شامل مرده، زنده، برف متوازن و چهار جهت باد است؛ برف نامتوازن/جزئی، جرثقیل، زلزله، بارهای نصب و سایر حالات خارج از این مجموعه‌اند.";
  download.disabled=!batch.results.some(r=>r.supportReactionLedgerAudit?.complete);
 }catch(error){window.SahroudSteelV3CombinationResults=null;out.textContent="تحلیل ترکیبات متوقف شد: "+error.message+" هیچ نتیجه طراحی اجرایی صادر نشد.";download.disabled=true;}
});
document.getElementById("downloadCombinationReactionsBtn").addEventListener("click",()=>{
 const results=window.SahroudSteelV3CombinationResults||[];
 const payload=results.filter(r=>r.supportReactionLedgerAudit?.complete).map(r=>({
  loadCase:r.loadCase,loadCaseLabel:r.loadCaseLabel,combinationClassification:r.combinationClassification,
  combinationStatus:r.combinationStatus,verificationBasis:r.verificationBasis,sourceReference:r.sourceReference,
  combinationFactors:r.combinationFactors,combinationReference:r.combinationReference,
  combinationReviewer:r.combinationReviewer,combinationReviewedAt:r.combinationReviewedAt,
  equilibrium:r.equilibrium,supportReactionLedger:r.supportReactionLedger,
  supportReactionLedgerAudit:r.supportReactionLedgerAudit,
  limitation:"دفتر واکنش ترکیب خطی با حل‌گر مرتبه اول؛ نه تأیید طراحی نهایی یا نقشه اجرایی."
 }));
 if(!payload.length)return;
 const blob=new Blob([JSON.stringify({schema:"SAHROUD-V3-COMBINATION-REACTIONS-1.0",createdAt:new Date().toISOString(),results:payload},null,2)],{type:"application/json"});
 const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="sahroud-steel-combination-reactions.json";a.click();URL.revokeObjectURL(url);
});
document.getElementById("candidateBracingTemplateBtn").addEventListener("click",()=>{
 const out=document.getElementById("candidateBracingTemplateResult");
 try{
  const built=buildProjectGeometry();
  if(!built.validation.valid)throw Error("ابتدا هندسه معتبر پروژه را تولید کنید: "+built.validation.errors.join("؛ "));
  if(!window.SahroudCandidateBracingApproval)throw Error("ماژول تأیید مهاربندها بارگذاری نشده است.");
  const payload=window.SahroudCandidateBracingApproval.createTemplate(built.model);
  field("candidateBracingApprovalInput").value=JSON.stringify(payload,null,2);
  schedule();
  out.textContent="قالب برای "+Object.keys(payload.members).length+" مهاربند پیشنهادی ساخته شد. هر مهاربند فقط پس از تأیید جزئیات اتصال/مسیر بار و ثبت شماره نقشه یا مدرک قابل تأیید است؛ پیش‌فرض همه رد/تأییدنشده است.";
 }catch(error){out.textContent="ساخت قالب تأیید مهاربند متوقف شد: "+error.message;}
});
document.getElementById("memberStabilityTemplateBtn").addEventListener("click",()=>{
 const out=document.getElementById("memberStabilityTemplateResult");
 try{
  const built=buildProjectGeometry();
  if(!built.validation.valid)throw Error("ابتدا هندسه معتبر پروژه را تولید کنید: "+built.validation.errors.join("؛ "));
  if(!window.SahroudMemberStabilityInput)throw Error("ماژول ورودی پایداری بارگذاری نشده است.");
  const payload=window.SahroudMemberStabilityInput.createTemplate(built.model);
  field("memberStabilityInput").value=JSON.stringify(payload,null,2);
  field("memberStabilityInput").dispatchEvent(new Event("change",{bubbles:true}));
  schedule();
  out.textContent="قالب برای "+built.model.members.length+" عضو با شناسه‌های واقعی مدل ساخته شد. برای هر مود، applicable را صریحاً true یا false کنید؛ طول‌ها، تأیید مهار و مراجع را با مدارک واقعی تکمیل کنید. مقادیر خالی عمداً پیش‌فرض مهندسی ندارند.";
 }catch(error){out.textContent="ساخت قالب متوقف شد: "+error.message;}
});
document.getElementById("memberDemandRecoverBtn").addEventListener("click",()=>{
 const out=document.getElementById("memberDemandResult");
 try{
  const results=window.SahroudSteelV3CombinationResults||[];
  if(!window.SahroudMemberDemand3D)throw Error("موتور بازیابی تقاضای اعضا بارگذاری نشده است.");
  if(!results.length)throw Error("ابتدا حداقل یک ترکیب بار را با حل‌گر تحلیل کنید.");
  const referenceModel=results[0].combinationModel;
  const packageResult=window.SahroudMemberDemand3D.envelope(results,referenceModel);
  if(!packageResult.success||!packageResult.members.length)throw Error("بسته تقاضای داخلی اعضا کامل نیست.");
  window.SahroudSteelV3MemberDemand=packageResult;
  if(!window.SahroudMemberDesignReadiness)throw Error("ممیزی آمادگی طراحی اعضا بارگذاری نشده است.");
  const demandById=new Map(packageResult.members.map(member=>[String(member.id),member]));
  const currentCatalog=JSON.parse(document.getElementById("sectionCatalogInput").value);
  const currentSectionResolver=window.SahroudSteelSections.resolve(referenceModel,currentCatalog);
  const auditModel=window.SahroudMemberDesignReadiness.prepareAuditModel(referenceModel,packageResult,currentSectionResolver);
  if(!window.SahroudMemberStabilityInput)throw Error("ماژول ورودی پایداری بارگذاری نشده است.");
  const stabilityPayload=JSON.parse(field("memberStabilityInput").value||"{}");
  const withStability=window.SahroudMemberStabilityInput.attach(auditModel,stabilityPayload);
  auditModel.members=withStability.members;
  const readiness=window.SahroudMemberDesignReadiness.audit(auditModel,packageResult);
  window.SahroudSteelV3MemberReadiness=readiness;
  const readinessLines=readiness.rows.map(row=>row.memberId+": "+(row.issues.length?row.issues.join("؛ "):"داده‌های ورودی موجود است؛ کنترل ظرفیت هنوز اجرا نشده"));
  const rows=packageResult.members.map(m=>{
   const c=m.components;
   const show=(key,unit)=>key+"="+c[key].value.toFixed(2)+" "+unit+" @ "+c[key].combination+" (x="+c[key].x.toFixed(3)+" m)";
   return m.id+" | "+show("N","N")+" | "+show("Vy","N")+" | "+show("Vz","N")+" | "+show("T","N.m")+" | "+show("My","N.m")+" | "+show("Mz","N.m");
  });
  const unverified=packageResult.members.some(m=>!m.sectionOrientationVerified||!m.sectionPropertyFingerprint);
  out.textContent="بازیابی تقاضا موفق: "+packageResult.memberCount+" عضو از "+packageResult.caseCount+" ترکیب بار.\n"+rows.join("\n")+
   "\n\n"+packageResult.note+
   (unverified?"\nهشدار: جهت نصب مقطع هنوز تأیید نشده است؛ خروجی فقط تقاضای مقدماتی است.":"\nجهت نصب و شناسنامه مقطع در داده‌های تحلیل موجود است.")+"\n\nدروازه آمادگی طراحی اعضا: "+(readiness.complete?"ورودی‌ها کامل":"طراحی ظرفیت مسدود؛ داده‌های زیر باید تکمیل شوند")+"\n"+readinessLines.join("\n")+"\n"+readiness.limitation;
 }catch(error){window.SahroudSteelV3MemberDemand=null;out.textContent="بازیابی تقاضای اعضا متوقف شد: "+error.message;}
});
document.getElementById("saveBtn").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(data(),null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="sahroud-steel-project.json";a.click();URL.revokeObjectURL(url);setStatus("فایل پشتیبان پروژه آماده شد");});
document.getElementById("openBtn").addEventListener("click",()=>document.getElementById("fileInput").click());
document.getElementById("fileInput").addEventListener("change",async e=>{const f=e.target.files?.[0];if(!f)return;try{load(JSON.parse(await f.text()));setStatus("پروژه بارگذاری شد");}catch(err){setStatus("فایل پروژه معتبر نیست");}e.target.value="";});
try{const saved=localStorage.getItem(key);if(saved)load(JSON.parse(saved));}catch(e){setStatus("پروژه ذخیره‌شده قابل بازیابی نبود");}
updateGeometry();go(0);
})();