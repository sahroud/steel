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
    AsTension:read("gradeBeamShearAsTension"),stirrupDia:read("gradeBeamStirrupDia"),
    legs:read("gradeBeamStirrupLegs"),spacing:read("gradeBeamStirrupSpacing")
   });
   const status=r.status==="section_capacity_fail"?"مقطع بتن/ابعاد برای برش کافی نیست":r.status==="provided_stirrups_strength_pass"?"خاموت ورودی از نظر مقاومت برشی این مدل کافی است":"خاموت ورودی از نظر مقاومت برشی کافی نیست";
   out.textContent=[
    "غربال مقدماتی برش شناژ بر اساس آبا — "+status,
    "Vu="+fmt(r.Vu)+" kN | bw="+fmt(r.bw)+" mm | d="+fmt(r.d)+" mm | fc′="+fmt(r.fc)+" MPa | fyt="+fmt(r.fyt)+" MPa",
    "As کششی ورودی="+fmt(r.AsTension)+" mm² | ρw="+r.rho.toExponential(3)+" | λs="+fmt(r.lambdaS),
    "آستانه فعال‌شدن حداقل خاموت (0.083√fc bw d)="+fmt(r.minShearThreshold)+" kN؛ "+(r.minTrigger?"فعال":"غیرفعال"),
    "Vc مورد استفاده="+fmt(r.Vc)+" kN | Vc بدون حداقل="+fmt(r.vcWithoutMin)+" kN | Vc با حداقل="+fmt(r.vcWithMin)+" kN",
    "Av/s مقاومتی="+fmt(r.AvOverSStrength)+" mm²/mm | Av/s حداقل="+fmt(r.minTrigger?r.avMinPerS:0)+" mm²/mm | Av/s لازم="+fmt(r.AvOverSReq)+" mm²/mm",
    "خاموت انتخابی: Ø"+fmt(r.stirrupDia)+"، "+fmt(r.legs)+" ساق مؤثر، Av="+fmt(r.Av)+" mm²، فاصله="+fmt(r.spacing)+" mm",
    "حداکثر فاصله حاصل از مقاومت این انتخاب="+(r.requiredSpacingMm===null?"بدون نیاز مقاومتی":fmt(r.requiredSpacingMm)+" mm")+" | Av/s فراهم="+fmt(r.AvOverSProvided)+" mm²/mm | φ(Vc+Vs)="+fmt(r.phiVn)+" kN",
    "کنترل حداکثر ظرفیت برشی مقطع: "+(r.maxShearPass?"قبول":"رد"),
    "کنترل مقاومت با خاموت واردشده: "+(r.providedPass?"قبول":"رد"),
    "حداکثر فاصله آیین‌نامه‌ای خاموت، فاصله ساق‌ها در عرض، قلاب و مهاری هنوز تأیید نشده است؛ نتیجه برای طراحی نهایی کافی نیست.",
    r.scope
   ].join("\n");
   out.dataset.status=r.status;
  }catch(e){out.textContent="محاسبه برش شناژ انجام نشد: "+e.message;out.dataset.status="incomplete";}
 }
 btn.addEventListener("click",calculate);
 ["gradeBeamShearVu","gradeBeamEffectiveDepthMm","gradeBeamShearAsTension","gradeBeamStirrupLegs","gradeBeamStirrupSpacing","gradeBeamStirrupDia","gradeBeamWidth","gradeBeamHeight","footingFc","footingShearFy"].forEach(id=>{
  const e=form.elements.namedItem(id);e?.addEventListener("change",()=>{out.textContent="ورودی تغییر کرده است؛ برای محاسبه مجدد دکمه را بزنید.";out.dataset.status="stale";});
 });
})();
