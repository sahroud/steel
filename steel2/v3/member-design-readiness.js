/* SAHROUD STEEL — member design coverage and input-readiness audit.
 * This module does NOT calculate resistance. It prevents incomplete member coverage
 * or incomplete demand/section data from being reported as a completed design.
 * Units: N, N.m, m, Pa, m2, m4, m3.
 */
(function(root){
 "use strict";
 const ACTIONS=["N","Vy","Vz","T","My","Mz"];
 const POSITIVE_SECTION=["A","Iy","Iz","J","E","G"];
 const MODULI=["Wel_y","Wel_z"];
 const finitePositive=v=>((typeof v==="number"&&Number.isFinite(v))||
  (typeof v==="string"&&v.trim()!==""&&Number.isFinite(Number(v))))&&Number(v)>0;
 const finiteValue=v=>(typeof v==="number"&&Number.isFinite(v))||
  (typeof v==="string"&&v.trim()!==""&&Number.isFinite(Number(v)));
 function validAxes(axes){
  if(!axes||typeof axes!=="object")return false;
  const names=["x","y","z"],v=names.map(k=>axes[k]);
  if(v.some(a=>!Array.isArray(a)||a.length!==3||a.some(x=>!finiteValue(x))))return false;
  const a=v.map(x=>x.map(Number)),dot=(x,y)=>x.reduce((s,n,i)=>s+n*y[i],0);
  const cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
  const norm=x=>Math.hypot(...x);
  return a.every(x=>Math.abs(norm(x)-1)<=1e-6)&&
   Math.abs(dot(a[0],a[1]))<=1e-6&&Math.abs(dot(a[0],a[2]))<=1e-6&&
   Math.abs(dot(a[1],a[2]))<=1e-6&&cross(a[0],a[1]).every((x,i)=>Math.abs(x-a[2][i])<=1e-6);
 }
 function validSectionGeometry(section){
  if(!section||!String(section.geometryType||"").trim())return false;
  const dims=section.geometryDimensionsMm;
  if(dims&&typeof dims==="object"&&!Array.isArray(dims)){
   const values=Object.values(dims);
   if(values.length>=3&&values.every(finitePositive))return true;
  }
  const geo=section.geometricProperties;
  if(geo&&typeof geo==="object"&&!Array.isArray(geo)){
   const values=Object.values(geo);
   if(values.length>=3&&values.every(finitePositive))return true;
  }
  return false;
 }
 function sameAxes(a,b){
  if(!validAxes(a)||!validAxes(b))return false;
  return ["x","y","z"].every(k=>a[k].every((v,i)=>Math.abs(Number(v)-Number(b[k][i]))<=1e-8));
 }
 function prepareAuditModel(model,demandRun,sectionResolver){
  if(!model||!Array.isArray(model.members)||typeof sectionResolver!=="function")
   throw new Error("مدل اعضا و resolver معتبر مقاطع برای آماده‌سازی ممیزی لازم است.");
  if(!demandRun||!Array.isArray(demandRun.members))
   throw new Error("بسته تقاضای عضو برای اتصال محورهای زمان تحلیل موجود نیست.");
  const demandById=new Map(demandRun.members.map(row=>[String(row?.id??""),row]));
  return {...model,members:model.members.map(member=>{
   const sectionProperties=sectionResolver(member);
   if(!sectionProperties)throw new Error("خواص مقطع عضو "+String(member?.id??"")+" برای ممیزی قابل بازیابی نیست.");
   const demand=demandById.get(String(member?.id??""));
   return {...member,sectionProperties,
    sectionPropertyFingerprint:sectionProperties.sectionPropertyFingerprint||member.sectionPropertyFingerprint||"",
    sectionOrientationVerified:sectionProperties.sectionOrientationVerified===true,
    sectionOrientationSource:sectionProperties.sectionOrientationSource||"",
    sectionRollDeg:sectionProperties.sectionRollDeg??0,
    localAxes:demand?.localAxes||null,
    localAxesVerified:demand?.localAxesVerified===true};
  })};
 }
 function stabilityIssues(member){
  const issues=[],s=member?.stability;
  if(!s||typeof s!=="object"){issues.push("داده‌های پایداری و مهاربندی عضو ثبت نشده است.");return issues;}
  const stabilityApi=root.SahroudMemberStabilityInput||(typeof require==="function"?require("./member-stability-input.js"):null);
  if(stabilityApi&&s.schemaVersion!==stabilityApi.SCHEMA)issues.push("نسخه داده‌های پایداری عضو قدیمی یا نامعتبر است؛ قالب جاری 1.1 را دوباره بسازید و همه شواهد را تطبیق دهید.");
  const checks=[
   {key:"compression",label:"کمانش محوری",lengths:["effectiveLengthY_m","effectiveLengthZ_m"],evidence:["endConditionSource","restraintSource"]},
   {key:"lateralTorsional",label:"کمانش پیچشی-جانبی",lengths:["unbracedLength_m"],evidence:["restraintSource"]},
   {key:"torsional",label:"کمانش پیچشی/خمشی-پیچشی",lengths:["unbracedLength_m"],evidence:["restraintSource"]}
  ];
  checks.forEach(check=>{
   const item=s[check.key];
   if(!item||typeof item!=="object"){issues.push("وضعیت کاربرد و داده‌های "+check.label+" مشخص نشده است.");return;}
   if(typeof item.applicable!=="boolean"){issues.push("وضعیت پایداری/قابلیت اعمال کنترل "+check.label+" صریحاً تعیین نشده است.");return;}
   if(item.applicable){
    check.lengths.forEach(field=>{const overMember=field==="unbracedLength_m"&&Number(item[field])>Number(member.length)+1e-8;if(!finitePositive(item[field])||overMember)issues.push("طول/طول مؤثر "+field+" برای "+check.label+" نامعتبر است"+(field==="unbracedLength_m"?" یا از طول فیزیکی عضو بیشتر است.":"."));});
    if(item.restraintVerified!==true)issues.push("مهار/شرایط انتهایی "+check.label+" با جزئیات واقعی تأیید نشده است.");
    check.evidence.forEach(field=>{if(!String(item[field]||"").trim())issues.push("مرجع مستند "+field+" برای "+check.label+" ثبت نشده است.");});
   }else{
    if(!String(item.applicabilityRationale||"").trim())issues.push("دلیل عدم شمول کنترل "+check.label+" ثبت نشده است.");
    if(!String(item.applicabilitySource||"").trim())issues.push("مرجع تعیین عدم شمول کنترل "+check.label+" ثبت نشده است.");
   }
  });
  const stabilityApi=root.SahroudMemberStabilityInput||
   (typeof require==="function"?require("./member-stability-input.js"):null);
  if(stabilityApi&&typeof stabilityApi.detailedIssues==="function"){
   ["compression","lateralTorsional","torsional"].forEach(mode=>{
    issues.push(...stabilityApi.detailedIssues(member,mode));
   });
   if(member?.stability?.schemaVersion===stabilityApi.SCHEMA&&
      member.stability.torsional?.applicable===true&&
      member.stability.torsional.requiresWarpingConstant===true){
    const section=member.sectionProperties||member.initialSection||member.sectionData;
    if(!finitePositive(section?.Iw_m6))issues.push("ثابت تابیدگی Iw موردنیاز روش انتخابی در خواص مقطع موجود یا معتبر نیست.");
   }
  }
  return issues;
 }
 function audit(model,demandRun){
  const errors=[],members=Array.isArray(model?.members)?model.members:[];
  if(!members.length)throw new Error("مدل اعضای فولادی خالی یا ناموجود است.");
  if(!demandRun||demandRun.success!==true||!Array.isArray(demandRun.members))
   throw new Error("بسته تقاضای طراحی سه‌بعدی معتبر در دسترس نیست.");
  const expectedCaseCount=Number(demandRun.caseCount);
  const caseCountValid=Number.isInteger(expectedCaseCount)&&expectedCaseCount>0;
  const expectedCaseIds=Array.isArray(demandRun.caseIds)?demandRun.caseIds.map(v=>String(v??"").trim()):[];
  const expectedCaseSet=new Set(expectedCaseIds);
  const caseIdentityValid=caseCountValid&&expectedCaseIds.length===expectedCaseCount&&expectedCaseSet.size===expectedCaseCount&&expectedCaseIds.every(Boolean);
  if(!caseCountValid)errors.push("تعداد ترکیبات بار مورد انتظار در بسته تقاضا معتبر نیست.");
  if(!caseIdentityValid)errors.push("فهرست شناسه‌های یکتای ترکیبات بار برای تطبیق دقیق موجود یا معتبر نیست.");
  const modelById=new Map();
  members.forEach(m=>{
   const id=String(m?.id??"").trim();
   if(!id||modelById.has(id))errors.push("شناسه عضو خالی یا تکراری است: "+id);
   else modelById.set(id,m);
  });
  const demandById=new Map();
  demandRun.members.forEach(row=>{
   const id=String(row?.id??"").trim();
   if(!id||demandById.has(id))errors.push("شناسه تقاضای عضو خالی یا تکراری است: "+id);
   else demandById.set(id,row);
  });
  const missingDemand=[...modelById.keys()].filter(id=>!demandById.has(id));
  const extraDemand=[...demandById.keys()].filter(id=>!modelById.has(id));
  if(missingDemand.length)errors.push("برای اعضای مدل تقاضا موجود نیست: "+missingDemand.join("، "));
  if(extraDemand.length)errors.push("تقاضا برای اعضای خارج از مدل وجود دارد: "+extraDemand.join("، "));
  const rows=[];
  for(const [id,m] of modelById){
   const issues=[];
   const length=Number(m.length),section=m.sectionProperties||m.initialSection||m.sectionData;
   if(!finitePositive(m.length))issues.push("طول عضو معتبر نیست.");
   if(!section)issues.push("مشخصات مقطع به عضو تخصیص نیافته است.");
   else{
    POSITIVE_SECTION.forEach(k=>{if(!finitePositive(section[k]))issues.push("خاصیت مقطع "+k+" ناموجود یا نامعتبر است.");});
    MODULI.forEach(k=>{if(!finitePositive(section[k]))issues.push("مدول مقطع "+k+" ناموجود یا نامعتبر است.");});
    if(!section.profile&&!section.designation&&!section.name)issues.push("شناسه/نام مقطع ثبت نشده است.");
   if(!validSectionGeometry(section))issues.push("شناسنامه هندسی/ابعاد واقعی مقطع ناقص یا نامعتبر است.");
   if(!String(section.sectionPropertySource||"").trim())issues.push("منبع خواص مقطع ثبت نشده است.");
   if(!String(section.sectionPropertyRevision||"").trim())issues.push("ویرایش/تاریخ منبع خواص مقطع ثبت نشده است.");
   }
   const demand=demandById.get(id);
   if(!demand)issues.push("بسته تقاضای شش‌مؤلفه‌ای عضو وجود ندارد.");
   else{
    if(!Array.isArray(demand.candidates)||!demand.candidates.length)issues.push("هیچ بردار تقاضای هم‌زمان برای عضو ثبت نشده است.");
    else{
     const combinations=new Set(),stations=new Set();
     demand.candidates.forEach((candidate,index)=>{
      if(!candidate||!candidate.values||ACTIONS.some(k=>!finiteValue(candidate.values[k])))
       issues.push("بردار تقاضای شماره "+(index+1)+" ناقص یا دارای مقدار تهی/غیرعددی است.");
      const xValid=finiteValue(candidate?.x);
      const x=xValid?Number(candidate.x):NaN;
      if(!xValid||x< -1e-9||x>length+1e-9)
       issues.push("مختصات ایستگاه تقاضای شماره "+(index+1)+" خارج از طول عضو یا نامعتبر است.");
      const combo=String(candidate?.combinationId??"").trim();
      if(!combo)issues.push("شناسه ترکیب بار در تقاضای شماره "+(index+1)+" ثبت نشده است.");
      else { combinations.add(combo); if(caseIdentityValid&&!expectedCaseSet.has(combo))issues.push("شناسه ترکیب بار "+combo+" در فهرست ترکیبات واقعی تحلیل وجود ندارد."); }
      if(combo&&xValid){
       const stationKey=combo+"@"+x.toPrecision(12);
       if(stations.has(stationKey))issues.push("ایستگاه تقاضای تکراری برای ترکیب "+combo+" در عضو "+id+" ثبت شده است.");
       stations.add(stationKey);
      }
     });
     if(caseCountValid&&combinations.size!==expectedCaseCount)
      issues.push("پوشش ترکیبات بار عضو کامل نیست: "+combinations.size+" از "+expectedCaseCount+" ترکیب.");
     if(caseIdentityValid){
      const missingCases=expectedCaseIds.filter(caseId=>!combinations.has(caseId));
      if(missingCases.length)issues.push("ترکیبات واقعی تحلیل برای عضو مفقودند: "+missingCases.join("، "));
     }
    }
   }
   if(m.sectionKey==="roofPurlin"){
    if(!String(m.pieceId||"").trim())issues.push("شناسه قطعه پیوسته پرلین برای مونتاژ صحیح دوران در تکیه‌گاه ثبت نشده است.");
    if(m.pieceContinuityVerified!==true)issues.push("پیوستگی پرلین/وصله‌های آن در تکیه‌گاه با جزئیات واقعی تأیید نشده است.");
    if(!String(m.pieceContinuitySource||"").trim())issues.push("مرجع مستند پیوستگی قطعه پرلین ثبت نشده است.");
   }
   if(m.sectionOrientationVerified!==true)issues.push("جهت نصب مقطع با مرجع واقعی تأیید نشده است.");
   else if(!String(m.sectionOrientationSource||section?.sectionOrientationSource||"").trim())issues.push("مرجع تأیید جهت نصب مقطع ثبت نشده است.");
   if(!validAxes(m.localAxes)||m.localAxesVerified!==true)issues.push("محورهای محلی عضو باید یکه، متعامد و راست‌گرد و به مدل طراحی پیوندخورده باشند.");
   issues.push(...stabilityIssues(m));
   const memberFingerprint=String(m.sectionPropertyFingerprint||"").trim();
   const sectionFingerprint=String(section?.sectionPropertyFingerprint||"").trim();
   const modelFingerprint=sectionFingerprint||memberFingerprint;
   if(memberFingerprint&&sectionFingerprint&&memberFingerprint!==sectionFingerprint)
    issues.push("اثر انگشت مشخصات مقطع عضو با شناسنامه خواص مقطع آن ناسازگار است.");
   const demandFingerprint=String(demand?.sectionPropertyFingerprint||"").trim();
   if(!modelFingerprint)issues.push("اثر انگشت مشخصات مقطع فعلی عضو موجود نیست.");
   if(!demandFingerprint)issues.push("اثر انگشت مقطع زمان تحلیل در بسته تقاضا موجود نیست.");
   else if(modelFingerprint&&demandFingerprint!==modelFingerprint)
    issues.push("مشخصات مقطع پس از تحلیل تغییر کرده است؛ تقاضای قدیمی با مقطع فعلی قابل استفاده نیست.");
   if(demand){
    if(demand.sectionOrientationVerified!==true)issues.push("تأیید جهت نصب مقطع در بسته تقاضای تحلیل موجود نیست.");
    else if(!String(demand.sectionOrientationSource||"").trim())issues.push("مرجع تأیید جهت نصب در زمان تحلیل ثبت نشده است.");
    if(!validAxes(demand.localAxes)||!demand.localAxesVerified)issues.push("محورهای محلی زمان تحلیل در بسته تقاضا موجود نیست یا معتبر نیست.");
    else if(validAxes(m.localAxes)&&!sameAxes(demand.localAxes,m.localAxes))
     issues.push("محورهای محلی مدل فعلی با دستگاه مختصات زمان تحلیل یکسان نیستند.");
    if(demand.sectionRollDeg!==m.sectionRollDeg&&
       Number(demand.sectionRollDeg)!==Number(m.sectionRollDeg))
     issues.push("زاویه چرخش مقطع فعلی با زاویه زمان تحلیل متفاوت است.");
   }
   const key=String(m.sectionKey||m.role||m.type||"unspecified");
   rows.push({memberId:id,sectionKey:key,lengthM:finitePositive(m.length)?length:null,
    sectionProfile:section?.profile||section?.designation||section?.name||null,
    demandCandidateCount:Array.isArray(demand?.candidates)?demand.candidates.length:0,
    inputStatus:issues.length?"INCOMPLETE":"INPUTS_PRESENT",
    designStatus:"NOT_ASSESSABLE",
    issues,
    requiredCodeChecks:["axial","biaxial-flexure","shear-y","shear-z","torsion","axial-flexure-interaction","local-buckling","lateral-torsional-buckling","member-stability","serviceability"],
    limitation:"این ممیزی فقط پوشش اعضا و کفایت داده ورودی را بررسی می‌کند؛ هیچ مقاومت، نسبت بهره‌برداری یا قبولی آیین‌نامه‌ای محاسبه نمی‌شود."
   });
  }
  const complete=errors.length===0&&rows.length===members.length&&rows.every(r=>r.inputStatus==="INPUTS_PRESENT");
  return {success:true,complete,designComplete:false,memberCount:members.length,checkedMemberCount:rows.length,
   inputReadyCount:rows.filter(r=>r.inputStatus==="INPUTS_PRESENT").length,
   inputIncompleteCount:rows.filter(r=>r.inputStatus==="INCOMPLETE").length,
   designAssessableCount:0,designNotAssessableCount:rows.length,
   expectedCaseCount:caseCountValid?expectedCaseCount:null,errors,rows,units:{force:"N",moment:"N.m",length:"m"},
   limitation:"وجود داده ورودی کافی به معنی انجام کنترل ظرفیت نیست. تا اتصال موتورهای ظرفیت آیین‌نامه‌ای برای همه گروه‌های عضو، designStatus عمداً NOT_ASSESSABLE باقی می‌ماند."};
 }
 const api={actions:ACTIONS.slice(),audit,prepareAuditModel};
 root.SahroudMemberDesignReadiness=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof globalThis!=="undefined"?globalThis:this);
