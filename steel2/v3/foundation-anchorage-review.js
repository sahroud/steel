/* SAHROUD STEEL V3 - evidence-based anchorage/detail review.
 * Calculated straight-bar tension lengths are limited-scope and remain UNVERIFIED.
 * No drawing approval, compression anchorage, hook development, or connection capacity is claimed.
 */
(function(root){
 "use strict";
 const positive=v=>Number.isFinite(v)&&v>0;
 function review(items,packageMeta){
  const reasons=[],rows=[];
  if(!Array.isArray(items))return {status:"blocked",ready:false,reasons:["فهرست میلگردها معتبر نیست."],rows:[]};
  const uls=packageMeta&&packageMeta.classification==="ULS"&&packageMeta.status==="verified"&&typeof packageMeta.sourceReference==="string"&&packageMeta.sourceReference.trim();
  if(!uls)reasons.push("بسته تقاضای ULS هم‌زمان و تأییدشده با مرجع معتبر ارائه نشده است؛ ممیزی نهایی مهاری قابل تأیید نیست.");
  const marks=new Set();
  items.forEach((item,index)=>{
   const mark=String(item&&(item.barMark||item.name)||("ردیف "+(index+1)));
   const row={mark,status:"incomplete",checks:[]};
   if(marks.has(mark))row.checks.push("شناسه تکراری است.");
   marks.add(mark);
   if(!item||typeof item!=="object"||!["starter_bar","rebar"].includes(item.type)){
    row.checks.push("نوع ردیف معتبر نیست؛ فقط starter_bar یا rebar مجاز است.");rows.push(row);return;
   }
   const a=item.anchorageReview;
   if(!a||typeof a!=="object"){row.checks.push("داده کنترل مهاری ثبت نشده است.");rows.push(row);return;}
   if(typeof a.sourceReference!=="string"||!a.sourceReference.trim())row.checks.push("مرجع محاسبه/نقشه مصوب مهاری ثبت نشده است.");
   if(typeof a.codeEdition!=="string"||!a.codeEdition.trim())row.checks.push("ویرایش آیین‌نامه/استاندارد ثبت نشده است.");
   const calcInput=a.calculationInputs;
   if(calcInput){
    const engine=root.SahroudFoundationAnchorageCalc;
    if(!engine||typeof engine.calculateStraightTensionDevelopment!=="function"){
     row.checks.push("موتور محاسبه محدود مهاری بارگذاری نشده است.");rows.push(row);return;
    }
    const calculation=engine.calculateStraightTensionDevelopment(calcInput);
    row.calculation=calculation;
    if(calculation.status!=="calculated-unverified"){
     row.checks.push(...(calculation.reasons||["ورودی محاسبه مهاری خارج از دامنه یا ناقص است."]));
    }else{
     if(calculation.developmentPass===undefined)row.checks.push("طول مهاری تأمین‌شده در calculationInputs ثبت نشده است.");
     else if(!calculation.developmentPass)row.checks.push("طول مهاری تأمین‌شده از مقدار محاسبه‌شده کمتر است.");
     if(!calcInput.lapSplice||typeof calcInput.lapSplice.required!=="boolean")row.checks.push("نیاز یا عدم نیاز به وصله باید صریحاً در calculationInputs مشخص شود.");
     else if(calcInput.lapSplice.required&&(!calculation.lapSplice||!calculation.lapSplice.pass))row.checks.push("طول وصله تأمین‌شده از مقدار محاسبه‌شده کمتر است یا داده وصله ناقص است.");
     if(calculation.lapSplice?.noncontactSpacing&&!calculation.lapSplice.noncontactSpacing.pass)row.checks.push("فاصله مرکز تا مرکز وصله غیرتماسی از حد مجاز آبا بیشتر است.");
     if(typeof a.bendRequired!=="boolean")row.checks.push("وجود یا نبود خم در جزئیات میلگرد باید مشخص شود.");
     else if(a.bendRequired){
      if(!positive(a.providedBendMandrelDiameterMm)||!positive(a.requiredBendMandrelDiameterMm))row.checks.push("قطر داخلی/ماندرل خمِ موردنیاز و تأمین‌شده ثبت نشده است.");
      else if(a.providedBendMandrelDiameterMm+1e-8<a.requiredBendMandrelDiameterMm)row.checks.push("قطر ماندرل خم از مقدار موردنیاز کمتر است.");
     }
     if(typeof a.hookRequired!=="boolean")row.checks.push("وجود یا نبود قلاب در جزئیات میلگرد باید مشخص شود.");
     else if(a.hookRequired){
      if(!Number.isFinite(a.providedHookAngleDeg)||!Number.isFinite(a.requiredHookAngleDeg))row.checks.push("زاویه قلاب موردنیاز و تأمین‌شده ثبت نشده است.");
      else if(a.providedHookAngleDeg+1e-8<a.requiredHookAngleDeg)row.checks.push("زاویه قلاب از مقدار موردنیاز کمتر است.");
     }
     if(row.checks.length===0){
      row.status="calculated-unverified";
      row.checks.push("طول گیرایی کششی میلگرد مستقیم طبق دامنه محدود آبا محاسبه شد؛ این نتیجه هنوز بازبینی مستقل و تأیید ULS ندارد.");
     }
    }
   }else{
    if(typeof a.developmentRequired!=="boolean")row.checks.push("مشخص کنید طول مهاری برای این میلگرد لازم است یا خیر.");
    else if(a.developmentRequired){
     if(!positive(a.requiredDevelopmentLengthMm)||!positive(a.developmentLengthMm))row.checks.push("طول مهاری موردنیاز و تأمین‌شده باید هر دو مثبت و بر حسب mm باشند.");
     else if(a.developmentLengthMm+1e-8<a.requiredDevelopmentLengthMm)row.checks.push("طول مهاری تأمین‌شده از مقدار موردنیاز کمتر است.");
    }
    if(typeof a.lapSpliceRequired!=="boolean")row.checks.push("مشخص کنید برای این میلگرد وصله پوششی وجود دارد یا خیر.");
    else if(a.lapSpliceRequired){
     if(!positive(a.requiredLapSpliceLengthMm)||!positive(a.lapSpliceLengthMm))row.checks.push("طول وصله موردنیاز و تأمین‌شده باید هر دو مثبت و بر حسب mm باشند.");
     else if(a.lapSpliceLengthMm+1e-8<a.requiredLapSpliceLengthMm)row.checks.push("طول وصله تأمین‌شده از مقدار موردنیاز کمتر است.");
    }
    if(typeof a.bendRequired!=="boolean")row.checks.push("وجود یا نبود خم در جزئیات میلگرد باید مشخص شود.");
    else if(a.bendRequired){
     if(!positive(a.providedBendMandrelDiameterMm)||!positive(a.requiredBendMandrelDiameterMm))row.checks.push("قطر داخلی/ماندرل خمِ موردنیاز و تأمین‌شده ثبت نشده است.");
     else if(a.providedBendMandrelDiameterMm+1e-8<a.requiredBendMandrelDiameterMm)row.checks.push("قطر ماندرل خم از مقدار موردنیاز کمتر است.");
    }
    if(typeof a.hookRequired!=="boolean")row.checks.push("وجود یا نبود قلاب در جزئیات میلگرد باید مشخص شود.");
    else if(a.hookRequired){
     if(!Number.isFinite(a.providedHookAngleDeg)||!Number.isFinite(a.requiredHookAngleDeg))row.checks.push("زاویه قلاب موردنیاز و تأمین‌شده ثبت نشده است.");
     else if(a.providedHookAngleDeg+1e-8<a.requiredHookAngleDeg)row.checks.push("زاویه قلاب از مقدار موردنیاز کمتر است.");
    }
    if(row.checks.length===0&&uls){row.status="input-comparison-pass";row.checks.push("مقادیر ورودی با یکدیگر سازگارند؛ این نتیجه محاسبه مستقل یا تأیید آیین‌نامه‌ای نیست.");}
    else if(row.checks.length===0)row.checks.push("مقادیر ورودی کامل‌اند، اما بسته ULS تأییدشده موجود نیست.");
   }
   rows.push(row);
  });
  const relevant=rows.length>0;
  if(!relevant)reasons.push("هیچ میلگرد انتظار/خم‌دار برای ممیزی مهاری در ورودی ثبت نشده است.");
  rows.filter(r=>!["input-comparison-pass"].includes(r.status)).forEach(r=>reasons.push(r.mark+": "+r.checks.join(" ")));
  const allCalculated=relevant&&rows.every(r=>r.status==="calculated-unverified");
  const allInputs=relevant&&rows.every(r=>r.status==="input-comparison-pass");
  const status=allCalculated?"calculated-unverified":allInputs?"input-comparison-pass":"incomplete-or-unverified";
  return {status,ready:false,reasons,rows,
   note:"محاسبه مستقیم کششی فقط برای میلگرد آجدار مستقیم در دامنه محدود آبا انجام می‌شود. فشار، قلاب، میلگرد سردار، مهار مکانیکی، اثرات لرزه‌ای، وصله‌های خاص، اندرکنش اتصال و ظرفیت صفحه‌ستون/انکر خارج از دامنه‌اند. حتی خروجی محاسبه‌شده نیازمند بازبینی مستقل و بسته ULS تأییدشده است و مجوز اجرا یا چاپ نیست."};
 }
 root.SahroudFoundationAnchorageReview={review};
})(typeof window!=="undefined"?window:globalThis);
