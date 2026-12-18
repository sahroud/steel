/* SAHROUD STEEL V3 — retired legacy anchorage calculator (historical ABA basis).
 * Scope: straight deformed bars in tension only; no hooks, compression, headed bars,
 * bundled bars, welded wire, group splices, seismic restrictions or connection capacity.
 * Ktr is deliberately set to zero (permitted by ABA) unless independently reviewed later.
 */
(function(root){
 "use strict";
 const positive=v=>Number.isFinite(v)&&v>0;
 const fail=reason=>({status:"not_assessable",ready:false,reasons:[reason]});
 function calculateLegacyAbaStraightTensionDevelopment(input){
  if(!input||typeof input!=="object")return fail("ورودی محاسبه مهاری معتبر نیست.");
  if(input.forceType!=="tension")return fail("محاسبه در این موتور فقط برای میلگرد مستقیم تحت کشش است؛ فشار و سایر حالت‌ها خارج از دامنه‌اند.");
  if(input.barSurface!=="deformed")return fail("این محاسبه فقط برای میلگرد آجدار است؛ میلگرد ساده خارج از دامنه است.");
  const db=Number(input.barDiameterMm),fy=Number(input.fyMpa),fc=Number(input.fcMpa);
  const cover=Number(input.clearCoverMm),spacing=Number(input.clearSpacingMm);
  if(![db,fy,fc,cover,spacing].every(Number.isFinite)||![db,fy,fc,cover,spacing].every(positive))
   return fail("قطر میلگرد، fy، مقاومت بتن، پوشش خالص و فاصله آزاد میلگردها باید مثبت و معتبر باشند.");
  if(db>34)return fail("قطر بیش از ۳۴ میلی‌متر خارج از دامنه این محاسبه محدود است.");
  const grade=String(input.barGrade||"");
  const gradeFactor=({S340:1,S350:1,S400:1,S420:1,S500:1.15,S520:1.15})[grade];
  if(!gradeFactor)return fail("رده فولاد باید یکی از S340، S350، S400، S420، S500 یا S520 باشد.");
  const gradeFy=Number(grade.slice(1));
  if(Math.abs(fy-gradeFy)>1e-6)return fail("fy باید با رده فولاد انتخاب‌شده تطابق داشته باشد؛ مقدار fy ناسازگار است.");
  const coating=String(input.coating||"");
  if(!["uncoated","galvanized","epoxy"].includes(coating))return fail("نوع پوشش میلگرد باید uncoated، galvanized یا epoxy مشخص شود.");
  const concrete=String(input.concreteType||"");
  if(!["normal","lightweight"].includes(concrete))return fail("نوع بتن باید normal یا lightweight مشخص شود.");
  const orientation=String(input.barOrientation||"");
  const freshBelow=Number(input.freshConcreteBelowMm);
  if(!["horizontal","vertical"].includes(orientation)||!Number.isFinite(freshBelow)||freshBelow<0)
   return fail("جهت میلگرد و ارتفاع بتن تازه زیر آن باید صریحاً مشخص شود.");
  const psiT=orientation==="horizontal"&&freshBelow>=300?1.3:1.0;
  const psiS=db<20?0.8:1.0;
  const psiE=coating==="epoxy"?(cover<3*db||spacing<6*db?1.5:1.2):1.0;
  const psiTeProduct=Math.min(psiT*psiE,1.7);
  const lambda=concrete==="normal"?1.0:0.75;
  const cb=Math.min(cover+db/2,(spacing+db)/2);
  const cbOverDb=Math.min(2.5,cb/db);
  const ktr=0;
  const sqrtFc=Math.min(Math.sqrt(fc),8.3);
  const ldRaw=(psiTeProduct*psiS*gradeFactor*0.9*fy*db)/(lambda*cbOverDb*sqrtFc);
  const ld=Math.max(300,ldRaw);
  const result={
   status:"calculated-unverified",ready:false,forceType:"tension",barType:"straight_deformed",
   requiredDevelopmentLengthMm:ld,rawDevelopmentLengthMm:ldRaw,
   factors:{psiT,psiE,psiTeProduct,psiS,psiG:gradeFactor,lambda},
   geometry:{cbMm:cb,cbOverDb,kTrMm:ktr,sqrtFcUsed:sqrtFc},
   code:{document:"ABA 1-120-1400, Volume 1",clauses:["21-3-2-1","21-2-3-2","Table 21-3","21-4-2-1","21-4-4-1"],pages:[492,493,503]},
   reasons:["محاسبه محدود طول گیرایی کششی میلگرد مستقیم انجام شد؛ خروجی نیازمند بازبینی مستقل است و مجوز اجرا یا چاپ نیست.","فاصله هندسی وصله غیرتماسی، محدودیت محل وصله و الزامات لرزه‌ای در این موتور کنترل نمی‌شوند."]
  };
  if(input.lapSplice&&input.lapSplice.required===true){
   const lap=input.lapSplice;
   const providedRatio=Number(lap.providedToRequiredSteelRatio),splicedFraction=Number(lap.splicedFraction);
   const providedLength=Number(lap.providedLengthMm);
   if(!positive(providedRatio)||!Number.isFinite(splicedFraction)||splicedFraction<0||splicedFraction>1||!positive(providedLength))
    return fail("برای وصله کششی، نسبت فولاد موجود به موردنیاز، کسر میلگردهای وصله‌شده و طول تأمین‌شده باید معتبر باشند.");
   if(!["contact","noncontact"].includes(lap.contactType))
    return fail("نوع وصله باید صریحاً contact یا noncontact مشخص شود.");
   const classA=providedRatio>=2&&splicedFraction<=0.5;
   const requiredLap=Math.max(300,(classA?1.0:1.3)*ld);
   result.lapSplice={class:classA?"A":"B",requiredLengthMm:requiredLap,providedLengthMm:providedLength,pass:providedLength+1e-8>=requiredLap,
    conditions:{providedToRequiredSteelRatio:providedRatio,splicedFraction,meetsClassA:classA,contactType:lap.contactType}};
   if(!result.lapSplice.pass)result.reasons.push("طول وصله تأمین‌شده از مقدار محاسبه‌شده کمتر است.");
   if(lap.contactType==="noncontact"){
    if(lap.memberType!=="flexural")
     return fail("کنترل فاصله وصله غیرتماسی در این دامنه فقط برای عضو خمشی طبق بند ۲۱-۴-۴-۱ آبا پیاده‌سازی شده است؛ سایر اعضا نیازمند مرجع و کنترل جداگانه‌اند.");
    const centerToCenter=Number(lap.centerToCenterMm);
    if(!positive(centerToCenter))
     return fail("برای وصله غیرتماسی عضو خمشی، فاصله عرضی مرکز تا مرکز باید مثبت و بر حسب میلی‌متر ثبت شود.");
    const maxSpacing=Math.min(requiredLap/5,150);
    const spacingPass=centerToCenter<=maxSpacing+1e-8;
    result.lapSplice.noncontactSpacing={memberType:"flexural",centerToCenterMm:centerToCenter,maximumAllowedMm:maxSpacing,pass:spacingPass,codeClause:"21-4-4-1"};
    if(!spacingPass)result.reasons.push("فاصله مرکز تا مرکز وصله غیرتماسی از حد مجاز کوچک‌ترِ یک‌پنجم طول وصله و ۱۵۰ میلی‌متر بیشتر است.");
   }
  }else if(input.lapSplice&&input.lapSplice.required===false){
   result.lapSplice={required:false};
  }else if(input.lapSplice!==undefined){
   return fail("نیاز یا عدم نیاز به وصله باید صریحاً با lapSplice.required مشخص شود.");
  }
  if(input.providedDevelopmentLengthMm!==undefined){
   const provided=Number(input.providedDevelopmentLengthMm);
   if(!positive(provided))return fail("طول مهاری تأمین‌شده باید مثبت باشد.");
   result.providedDevelopmentLengthMm=provided;
   result.developmentPass=provided+1e-8>=ld;
   if(!result.developmentPass)result.reasons.push("طول مهاری تأمین‌شده از طول محاسبه‌شده کمتر است.");
  }
  return result;
 }

 function calculateStraightTensionDevelopment(){
  return fail("محاسبه قدیمی مبتنی بر آبا غیرفعال شده است. موتور مهاری باید از نو و فقط بر اساس مبحث نهم ویرایش پنجم ۱۳۹۹، فصل ۲۱، استخراج و اعتبارسنجی شود؛ تا آن زمان طول مهاری/وصله محاسبه نمی‌شود.");
 }
 function checkNoncontactLapSpliceSpacing(input){
  if(!input||typeof input!=="object")return fail("ورودی کنترل هندسی وصله غیرتماسی معتبر نیست.");
  const length=Number(input.requiredLapLengthMm),spacing=Number(input.centerToCenterMm);
  if(!positive(spacing))return fail("فاصله محور تا محور باید مثبت و بر حسب میلی‌متر باشد.");
  let maximum;
  if(input.memberType==="flexural"){if(!positive(length))return fail("طول وصله لازم برای عضو خمشی باید مثبت و بر حسب میلی‌متر باشد.");maximum=Math.min(length/5,150);}
  else if(input.memberType==="other"){
   const smaller=Number(input.smallerBarDiameterMm);
   if(!positive(smaller))return fail("قطر میلگرد کوچک‌تر برای کنترل سایر اعضا باید ثبت شود.");
   maximum=5*smaller;
  }else return fail("نوع عضو باید flexural یا other مشخص شود.");
  const pass=spacing<=maximum+1e-8;
  return {status:"screening-unverified",ready:false,pass,centerToCenterMm:spacing,maximumAllowedMm:maximum,
   code:{document:"مبحث نهم مقررات ملی ساختمان، ویرایش پنجم ۱۳۹۹",clause:"۹-۲۱-۴-۱-۴ (نامزد؛ نیازمند تطبیق متن کامل و غلط‌نامه)"},
   reasons:pass?["فقط غربال هندسی با قاعده نامزدِ یک‌پنجم طول وصله و ۱۵۰ میلی‌متر انجام شد؛ شماره‌بند/شرایط آن هنوز با متن کامل و غلط‌نامه تطبیق نشده و هیچ کفایت آرماتور عرضی، طول وصله یا مهاری تأیید نمی‌شود."]:["فاصله محور تا محور از حد غربال هندسی نامزد بیشتر است؛ شماره‌بند/شرایط هنوز با متن کامل و غلط‌نامه تطبیق نشده است."]};
 }
 root.SahroudFoundationAnchorageCalc={calculateStraightTensionDevelopment,checkNoncontactLapSpliceSpacing};
})(typeof window!=="undefined"?window:globalThis);
