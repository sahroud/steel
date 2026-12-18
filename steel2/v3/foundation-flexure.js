/* SAHROUD STEEL V3 — M9-1399 rectangular-strip section capacity kernel.
 * Source basis: M9 v5 (1399), 9-8-2-2-3..8 and 9-7-4-2..4.
 * This is section-strength evaluation only; it is NOT a footing design engine.
 * Footing-specific minimum steel, critical sections, soil contact, punching,
 * shear, development, splice, seismic detailing and construction checks are excluded.
 */
(function(root){
 "use strict";
 const EPS_CU=0.003, ES=200000;
 function positive(v){return Number.isFinite(v)&&v>0;}
 function beta1(fc){
  if(fc<=28)return 0.85;
  return Math.max(0.65,0.85-(0.05/7)*(fc-28));
 }
 function evaluateSectionCapacity(input){
  const q=input||{};
  const As=Number(q.As),d=Number(q.d),b=q.b===undefined?1000:Number(q.b);
  const fc=Number(q.fc),fy=Number(q.fy),Mu=q.Mu===undefined?null:Number(q.Mu);
  const steelGrade=String(q.steelGrade||"");
  if(!positive(As))throw Error("سطح فولاد کششی As باید مثبت و بر حسب میلی‌متر مربع باشد.");
  if(!positive(b)||b>5000)throw Error("عرض نوار/مقطع b باید مثبت و حداکثر ۵۰۰۰ میلی‌متر باشد.");
  if(!positive(d)||d>1500)throw Error("عمق مؤثر d باید مثبت و حداکثر ۱۵۰۰ میلی‌متر باشد.");
  if(!positive(fc)||fc<20||fc>50)throw Error("این هسته فقط بتن معمولی در بازه ۲۰ تا ۵۰ مگاپاسکال را ارزیابی می‌کند؛ بتن‌های پرمقاومت نیازمند کنترل استثنای مستقل هستند.");
  if(!positive(fy)||fy>550)throw Error("مقاومت تسلیم میلگرد باید مثبت و حداکثر ۵۵۰ مگاپاسکال باشد.");
  if(Mu!==null&&!positive(Mu))throw Error("لنگر ضریب‌دار Mu در صورت ورود باید مثبت و بر حسب kN.m باشد.");
  const beta=beta1(fc),stress=0.85*fc;
  const forceBalance=c=>{
   const a=beta*c;
   const epsT=EPS_CU*(d-c)/c;
   const fs=Math.min(ES*epsT,fy);
   return stress*b*a-As*fs;
  };
  let lo=1e-8,hi=d*(1-1e-8);
  if(!(forceBalance(lo)<0&&forceBalance(hi)>0))
   throw Error("تعادل نیروی مقطع در دامنه کرنش مجاز برقرار نشد؛ نسبت فولاد/هندسه خارج از دامنه این هسته است.");
  for(let i=0;i<120;i++){
   const mid=(lo+hi)/2;
   if(forceBalance(mid)>0)hi=mid;else lo=mid;
  }
  const c=(lo+hi)/2,a=beta*c;
  const epsT=EPS_CU*(d-c)/c;
  const epsTy=steelGrade==="S420"?0.002:fy/ES;
  const fs=Math.min(ES*epsT,fy);
  let phi;
  if(epsT<=epsTy)phi=0.65;
  else if(epsT>=epsTy+0.003)phi=0.90;
  else phi=0.65+0.25*(epsT-epsTy)/0.003;
  const C=stress*b*a;
  const Mn=C*(d-a/2)/1e6;
  const phiMn=phi*Mn;
  const result={
   status:"section-strength-only-unverified",
   ready:false,
   As,b,d,fc,fy,steelGrade:steelGrade||"unspecified",
   beta1:beta,concreteStressFactor:0.85,stressBlockMpa:stress,
   neutralAxisDepthMm:c,compressionBlockDepthMm:a,
   epsilonCu:EPS_CU,epsilonT:epsT,epsilonTy:epsTy,
   steelStressMpa:fs,compressionForceN:C,
   MnKnm:Mn,phi,phiMnKnm:phiMn,
   code:{document:"مبحث نهم مقررات ملی ساختمان، ویرایش پنجم ۱۳۹۹",clauses:["۹-۸-۲-۲-۳","۹-۸-۲-۲-۴","۹-۸-۲-۲-۶","۹-۸-۲-۲-۸","۹-۷-۴-۲","۹-۷-۴-۳","۹-۷-۴-۴"]},
   scope:"فقط مقاومت خمشی یک مقطع مستطیلی/نوار بتن‌آرمه با یک لایه فولاد کششی، بر پایه سازگاری کرنش و بلوک تنش ۰٫۸۵fc ارزیابی شد. این نتیجه طراحی شالوده نیست؛ حداقل فولاد فصل ۹-۱۵، محل مقطع بحرانی، اثر فشار خاک، پانچ، برش، فولاد فشاری/چندلایه، مهاری، وصله، دوام، بهره‌برداری و ضوابط لرزه‌ای کنترل نشده‌اند."
  };
  if(Mu!==null){
   result.MuKnm=Mu;
   result.sectionStrengthPass=phiMn+1e-9>=Mu;
   result.status="section-strength-comparison-only";
  }
  return result;
 }
 function design(){
  throw Error("موتور طراحی خمشی شالوده هنوز کامل نیست؛ فقط هسته مستقل مقاومت مقطع فصل ۹-۸-۲ در دسترس است. تا استخراج و اعتبارسنجی حداقل فولاد و ضوابط فصل ۹-۱۵ و فصل ۹-۲۰، طراحی پی و As لازم محاسبه نمی‌شود.");
 }
 root.SahroudSteelFoundationFlexure={design,evaluateSectionCapacity};
})(typeof window!=="undefined"?window:globalThis);
