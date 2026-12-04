/* SAHROUD STEEL V3 - evidence-based anchorage/detail review.
 * This module compares engineer-approved input values only. It does NOT calculate
 * development, lap, hook, bend, or connection capacities and cannot approve drawings.
 */
(function(root){
 "use strict";
 const positive=v=>Number.isFinite(v)&&v>0;
 function review(items,packageMeta){
  const reasons=[],rows=[];
  if(!Array.isArray(items))return {status:"blocked",ready:false,reasons:["فهرست میلگردها معتبر نیست."],rows:[]};
  const uls=packageMeta&&packageMeta.classification==="ULS"&&packageMeta.status==="verified"&&typeof packageMeta.sourceReference==="string"&&packageMeta.sourceReference.trim();
  if(!uls)reasons.push("بسته تقاضای ULS هم‌زمان و تأییدشده با مرجع معتبر ارائه نشده است؛ کنترل مهاری/وصله قابل تأیید نیست.");
  const marks=new Set();
  items.forEach((item,index)=>{
   const mark=String(item&& (item.barMark||item.name)||("ردیف "+(index+1)));
   const row={mark,status:"incomplete",checks:[]};
   if(marks.has(mark)){row.checks.push("شناسه تکراری است.");} marks.add(mark);
   if(!item||typeof item!=="object"||!["starter_bar","rebar"].includes(item.type)){
    row.checks.push("نوع ردیف معتبر نیست؛ فقط starter_bar یا rebar مجاز است.");
    rows.push(row);return;
   }
   const a=item.anchorageReview;
   if(!a||typeof a!=="object"){row.checks.push("داده کنترل مهاری ثبت نشده است.");rows.push(row);return;}
   if(typeof a.sourceReference!=="string"||!a.sourceReference.trim())row.checks.push("مرجع محاسبه/نقشه مصوب مهاری ثبت نشده است.");
   if(typeof a.codeEdition!=="string"||!a.codeEdition.trim())row.checks.push("ویرایش آیین‌نامه/استاندارد ثبت نشده است.");
   if(typeof a.developmentRequired!=="boolean")row.checks.push("مشخص کنید طول مهاری برای این میلگرد لازم است یا خیر.");
   else if(a.developmentRequired){
    if(!positive(a.requiredDevelopmentLengthMm)||!positive(a.developmentLengthMm))
     row.checks.push("طول مهاری موردنیاز و تأمین‌شده باید هر دو مثبت و بر حسب mm باشند.");
    else if(a.developmentLengthMm+1e-8<a.requiredDevelopmentLengthMm)
     row.checks.push("طول مهاری تأمین‌شده از مقدار موردنیاز کمتر است.");
   }
   if(typeof a.lapSpliceRequired!=="boolean")row.checks.push("مشخص کنید برای این میلگرد وصله پوششی وجود دارد یا خیر.");
   else if(a.lapSpliceRequired){
    if(!positive(a.requiredLapSpliceLengthMm)||!positive(a.lapSpliceLengthMm))
     row.checks.push("طول وصله موردنیاز و تأمین‌شده باید هر دو مثبت و بر حسب mm باشند.");
    else if(a.lapSpliceLengthMm+1e-8<a.requiredLapSpliceLengthMm)
     row.checks.push("طول وصله تأمین‌شده از مقدار موردنیاز کمتر است.");
   }
   if(typeof a.bendRequired!=="boolean")row.checks.push("وجود یا نبود خم در جزئیات میلگرد باید مشخص شود.");
   else if(a.bendRequired){
    if(!positive(a.providedBendMandrelDiameterMm)||!positive(a.requiredBendMandrelDiameterMm))
     row.checks.push("قطر داخلی/ماندرل خمِ موردنیاز و تأمین‌شده ثبت نشده است.");
    else if(a.providedBendMandrelDiameterMm+1e-8<a.requiredBendMandrelDiameterMm)
     row.checks.push("قطر ماندرل خم از مقدار موردنیاز کمتر است.");
   }
   if(typeof a.hookRequired!=="boolean")row.checks.push("وجود یا نبود قلاب در جزئیات میلگرد باید مشخص شود.");
   else if(a.hookRequired){
    if(!Number.isFinite(a.providedHookAngleDeg)||!Number.isFinite(a.requiredHookAngleDeg))
     row.checks.push("زاویه قلاب موردنیاز و تأمین‌شده ثبت نشده است.");
    else if(a.providedHookAngleDeg+1e-8<a.requiredHookAngleDeg)
     row.checks.push("زاویه قلاب از مقدار موردنیاز کمتر است.");
   }
   if(row.checks.length===0&&uls){row.status="input-comparison-pass";row.checks.push("مقادیر ورودی با یکدیگر سازگارند؛ این نتیجه محاسبه مستقل یا تأیید آیین‌نامه‌ای نیست.");}
   else if(row.checks.length===0)row.checks.push("مقادیر ورودی کامل‌اند، اما بسته ULS تأییدشده موجود نیست.");
   rows.push(row);
  });
  const relevant=rows.length>0,allInputs= relevant&&rows.every(r=>r.status==="input-comparison-pass");
  if(!relevant)reasons.push("هیچ میلگرد انتظار/خم‌دار برای ممیزی مهاری در ورودی ثبت نشده است.");
  rows.filter(r=>r.status!=="input-comparison-pass").forEach(r=>reasons.push(r.mark+": "+r.checks.join(" ")));
  return {status:allInputs?"input-comparison-pass":"incomplete-or-unverified",ready:false,reasons,rows,
   note:"حتی در صورت سازگاری ورودی‌ها، این ممیزی جایگزین محاسبه طول مهاری/وصله، کنترل کشش و فشار، اندرکنش اتصال، گیرایی و نقشه مصوب نیست."};
 }
 root.SahroudFoundationAnchorageReview={review};
})(typeof window!=="undefined"?window:globalThis);
