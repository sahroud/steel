/* SAHROUD STEEL V3 — restricted ABA one-way shear check for isolated footings.
 * ABA 120-1 (1400): 8-4-4-2 / 8-13, 8-14, 8-18, 9-4-2-3, 9-5-3.
 * Uses the smaller effective depth for both directions and user-supplied flexural As.
 * Assumes no transverse shear reinforcement initially; does not detail stirrups.
 */
(function(root){
 "use strict";
 function designLegacyAba(input){
  const {VuX,VuZ,d,fc,AsX,AsZ,B,L,fyt=400,lambda=1,phi=0.75}=input||{};
  for(const [name,v] of Object.entries({VuX,VuZ,d,fc,AsX,AsZ,B,L,fyt,lambda,phi}))
   if(!Number.isFinite(v))throw Error("ورودی "+name+" نامعتبر است.");
  if(!(VuX>=0&&VuZ>=0&&d>0&&fc>=17&&fc<=70&&AsX>0&&AsZ>0&&B>0&&L>0&&fyt>0&&fyt<=420&&lambda>0&&lambda<=1&&phi>0&&phi<=1))
   throw Error("مقادیر تقاضا، عمق مؤثر، فولاد یا مصالح خارج از محدوده معتبرند.");
  const sqrtFc=Math.sqrt(Math.min(fc,68.89));
  const lambdaS=Math.min(1,Math.sqrt(2/(1+d/250)));
  function direction(Vu,AsPerM,bwMm,axis){
   const rho=AsPerM/(1000*d);
   if(!(rho>0&&rho<0.08))throw Error("نسبت فولاد طولی در راستای "+axis+" نامعتبر یا خارج از محدوده غربال است.");
   const vcStress=0.66*lambdaS*lambda*Math.cbrt(rho)*sqrtFc;
   const vcStressMax=0.42*lambda*sqrtFc;
   const vcStressUsed=Math.min(vcStress,vcStressMax);
   const Vc=vcStressUsed*bwMm*d/1000; // kN
   const phiVc=phi*Vc;
   const VsReq=Math.max(0,Vu/phi-Vc); // kN
   const AvOverSStrength=VsReq*1000/(fyt*d); // mm2/mm
   /* Footing one-way action follows ABA Chapter 9 (9-6-2), not the beam trigger in 11-5-1-2.
      If Vu > phi Vc, provide Av,min per Chapter 11 relations 11-2-a/b. */
   const shearMinThreshold=phiVc; // kN; ABA 9-6-2
   const minShearTrigger=Vu>shearMinThreshold;
   const AvOverSMin=minShearTrigger?Math.max(0.062*sqrtFc*bwMm/fyt,0.35*bwMm/fyt):0;
   const AvOverSReq=Math.max(AvOverSStrength,AvOverSMin);
   const status=Vu>phiVc?"one_way_shear_fail":"one_way_shear_pass";
   return {axis,Vu,AsPerM,bwMm,rho,lambdaS,vcStress,vcStressMax,vcStressUsed,Vc,phi,phiVc,
    status,
    VsReq,AvOverSStrength,AvOverSMin,AvOverSReq,shearMinThreshold,minShearTrigger,
    note:Vu>phiVc?"طبق بند ۹-۶-۲ آبا، چون Vu از φVc بیشتر است، حداقل آرماتور برشی فصل ۱۱ نیز لازم است؛ مقدار نهایی Av/s برابر بزرگ‌ترِ تقاضای مقاومتی و حداقل روابط ۱۱-۲-الف/ب است. ظرفیت بتن فعلی با مدل بدون فولاد برشی محاسبه شده و بازبینی ظرفیت پس از انتخاب خاموت و جزئیات آن لازم است.":"در این مقطع Vu از φVc بیشتر نیست؛ طبق غربال بند ۹-۶-۲ حداقل آرماتور برشی لازم شناخته نشد. کنترل کامل سایر ضوابط و جزئیات همچنان لازم است."
   };
  }
  const x=direction(VuX,AsX,L*1000,"X");
  const z=direction(VuZ,AsZ,B*1000,"Z");
  const statuses=[x.status,z.status];
  const overallStatus=statuses.includes("one_way_shear_fail")?"one_way_shear_fail":"one_way_shear_pass";
  return {status:overallStatus,
   d,fc,lambda,phi,lambdaS,X:x,Z:z,
   scope:"برش یک‌طرفه در مقطع d از وجه ستون، تماس کامل و فشار خطی، بتن معمولی، بدون فولاد برشی اولیه و با کمترین d دو راستا؛ وزن پی/خاک، تماس جزئی، بار متمرکز بین وجه ستون و مقطع، اثر پله/ماهیچه، مهاری آرماتور طولی و طراحی/حداقل خاموت برشی کامل نیستند."};
 }
 function design(){throw Error("موتور برش یک‌طرفه قدیمی مبتنی بر آبا غیرفعال است؛ تا استخراج و اعتبارسنجی روابط برش یک‌طرفه و دوطرفه فصل ۹-۸-۴ و ۹-۸-۵، ضوابط کاربردی شالوده فصل ۹-۱۵ و الزامات لرزه‌ای فصل ۹-۲۰ مبحث نهم ویرایش ۱۳۹۹، کنترل برش قابل ارزیابی نیست.");}
 root.SahroudSteelFoundationOneWayShear={design};
})(typeof window!=="undefined"?window:globalThis);
