/* SAHROUD STEEL V3 — grade beam shear UI. */
(function(){
 "use strict";
 const form=document.getElementById("projectForm");
 const out=document.getElementById("gradeBeamShearResult");
 const btn=document.getElementById("gradeBeamShearBtn");
 if(!form||!out||!btn||!window.SahroudSteelGradeBeamShear)return;
 const read=id=>{const e=form.elements.namedItem(id);return e&&String(e.value).trim()!==""?Number(e.value):NaN;};
 const fmt=n=>Number(n).toLocaleString("fa-IR",{maximumFractionDigits:2});
 function calculate(){
  try{
   const r=window.SahroudSteelGradeBeamShear.design({
    Vu:read("gradeBeamShearVu"),bw:read("gradeBeamWidth")*1000,h:read("gradeBeamHeight")*1000,
    d:read("gradeBeamEffectiveDepthMm"),fc:read("footingFc"),fyt:read("footingShearFy"),
    AsTension:read("gradeBeamShearAsTension"),stirrupDia:read("gradeBeamStirrupDia"),cover:read("gradeBeamCover"),
    legs:read("gradeBeamStirrupLegs"),spacing:read("gradeBeamStirrupSpacing")
   });
   const status=r.status==="section_capacity_fail"?"مقطع بتن/ابعاد برای برش کافی نیست":r.providedPass?"خاموت از نظر مقاومت و فاصله‌های این غربال کافی است":"خاموت از نظر مقاومت یا فاصله‌های مجاز کافی نیست";
   out.textContent=[
    "غربال مقدماتی برش شناژ بر اساس آبا — "+status,
    "وضعیت تأیید آیین‌نامه‌ای: "+r.verificationStatus+" | مجاز برای صدور طراحی اجرایی: خیر",
    "Vu="+fmt(r.Vu)+" kN | bw="+fmt(r.bw)+" mm | d="+fmt(r.d)+" mm | fc′="+fmt(r.fc)+" MPa | fyt="+fmt(r.fyt)+" MPa",
    "As کششی ورودی="+fmt(r.AsTension)+" mm² | ρw="+r.rho.toExponential(3)+" | λs="+fmt(r.lambdaS),
    "آستانه فعال‌شدن حداقل خاموت (0.083√fc bw d)="+fmt(r.minShearThreshold)+" kN؛ "+(r.minTrigger?"فعال":"غیرفعال"),
    "Vc مورد استفاده="+fmt(r.Vc)+" kN | Vc بدون حداقل="+fmt(r.vcWithoutMin)+" kN | Vc با حداقل="+fmt(r.vcWithMin)+" kN",
    "Av/s مقاومتی="+fmt(r.AvOverSStrength)+" mm²/mm | Av/s حداقل="+fmt(r.minTrigger?r.avMinPerS:0)+" mm²/mm | Av/s لازم="+fmt(r.AvOverSReq)+" mm²/mm",
    "خاموت انتخابی: Ø"+fmt(r.stirrupDia)+"، "+fmt(r.legs)+" ساق مؤثر، Av="+fmt(r.Av)+" mm²، فاصله="+fmt(r.spacing)+" mm",
    "حداکثر فاصله لازم از مقاومت این انتخاب="+(r.requiredSpacingMm===null?"بدون نیاز مقاومتی":fmt(r.requiredSpacingMm)+" mm")+" | Av/s فراهم="+fmt(r.AvOverSProvided)+" mm²/mm | φ(Vc+Vs)="+fmt(r.phiVn)+" kN",
    "کنترل حداکثر ظرفیت برشی مقطع: "+(r.maxShearPass?"قبول":"رد"),
    "کنترل مقاومت خاموت انتخابی: "+(r.providedStrengthPass?"قبول":"رد"),
    "شاخه فاصله‌گذاری آبا ۱۱-۵-۶-۳: "+(r.highVsSpacingBranch?"Vs > 0.33√fc bw d (محدودتر)":"Vs ≤ 0.33√fc bw d"),
    "حداکثر فاصله طولی مجاز="+fmt(r.maxLongitudinalSpacing)+" mm؛ فاصله انتخابی="+fmt(r.spacing)+" mm؛ "+(r.longitudinalSpacingPass?"قبول":"رد"),
    "فاصله تقریبی محور ساق‌ها در عرض (با فرض توزیع یکنواخت)="+fmt(r.transverseLegSpacing)+" mm؛ حداکثر مجاز="+fmt(r.maxTransverseLegSpacing)+" mm؛ "+(r.transverseSpacingPass?"قبول":"رد"),
    "کنترل فاصله خاموت‌ها: "+(r.spacingLimitStatus==="not_applicable"?"برای این برآورد، آرماتور برشی لازم تشخیص داده نشد":r.spacingLimitPass?"قبول":"رد"),
    "قلاب و مهاری، ضوابط لرزه‌ای فصل ۲۰، پیچش و جزئیات اجرایی هنوز کنترل نشده‌اند؛ نتیجه برای طراحی نهایی کافی نیست.",
    r.scope
   ].join("\n");
   out.dataset.status=r.status;
  }catch(e){out.textContent="محاسبه برش شناژ انجام نشد: "+e.message;out.dataset.status="incomplete";}
 }
 btn.addEventListener("click",calculate);
 ["gradeBeamShearVu","gradeBeamEffectiveDepthMm","gradeBeamShearAsTension","gradeBeamStirrupLegs","gradeBeamStirrupSpacing","gradeBeamStirrupDia","gradeBeamCover","gradeBeamWidth","gradeBeamHeight","footingFc","footingShearFy"].forEach(id=>{
  const e=form.elements.namedItem(id);e?.addEventListener("change",()=>{out.textContent="ورودی تغییر کرده است؛ برای محاسبه مجدد دکمه را بزنید.";out.dataset.status="stale";});
 });
})();
