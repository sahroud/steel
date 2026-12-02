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
   if(!item||!["starter_bar","rebar"].includes(item.type))return;
   const a=item.anchorageReview;
   const mark=String(item.barMark||item.name||("میلگرد "+(index+1)));
   const row={mark,status:"incomplete",checks:[]};
   if(marks.has(mark)){row.checks.push("شناسه تکراری است.");} marks.add(mark);
   if(!a||typeof a!=="object"){row.checks.push("داده کنترل مهاری ثبت نشده است.");rows.push(row);return;}
   if(typeof a.sourceReference!=="string"||!a.sourceReference.trim())row.checks.push("مرجع محاسبه/نقشه مصوب مهاری ثبت نشده است.");
   if(typeof a.codeEdition!=="string"||!a.codeEdition.trim())row.checks.push("ویرایش آیین‌نامه/استاندارد ثبت نشده است.");
   const pairs=[
    ["developmentLengthMm","requiredDevelopmentLengthMm","طول مهاری"],
    ["lapSpliceLengthMm","requiredLapSpliceLengthMm","طول وصله"]
   ];
   pairs.forEach(([providedKey,requiredKey,label])=>{
    const required=a[requiredKey],provided=a[providedKey];
    if(required===null&&provided===null)return;
    if(!positive(required)||!positive(provided))row.checks.push(label+": مقدار موردنیاز و تأمین‌شده باید هر دو مثبت و با واحد mm باشند.");
    else if(provided+1e-8<required)row.checks.push(label+": مقدار تأمین‌شده از مقدار موردنیاز کمتر است.");
   });
   if(!positive(a.providedBendMandrelDiameterMm)||!positive(a.requiredBendMandrelDiameterMm))
    row.checks.push("قطر داخلی/ماندرل خمِ موردنیاز و تأمین‌شده ثبت نشده است.");
   else if(a.providedBendMandrelDiameterMm+1e-8<a.requiredBendMandrelDiameterMm)
    row.checks.push("قطر ماندرل خم از مقدار موردنیاز کمتر است.");
   if(!Number.isFinite(a.providedHookAngleDeg)||!Number.isFinite(a.requiredHookAngleDeg))
    row.checks.push("زاویه قلاب موردنیاز و تأمین‌شده ثبت نشده است.");
   else if(a.providedHookAngleDeg+1e-8<a.requiredHookAngleDeg)
    row.checks.push("زاویه قلاب از مقدار موردنیاز کمتر است.");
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
