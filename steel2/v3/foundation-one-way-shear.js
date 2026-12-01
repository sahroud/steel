/* SAHROUD STEEL V3 — restricted ABA one-way shear check for isolated footings.
 * ABA 120-1 (1400): 8-4-4-2 / 8-13, 8-14, 8-18, 9-4-2-3, 9-5-3.
 * Uses the smaller effective depth for both directions and user-supplied flexural As.
 * Assumes no transverse shear reinforcement initially; does not detail stirrups.
 */
(function(root){
 "use strict";
 function design(input){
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
   const AvOverSReq=VsReq*1000/(fyt*d); // mm2/mm
   const shearMinThreshold=0.083*sqrtFc*bwMm*d/1000; // kN
   const minShearTrigger=Vu>shearMinThreshold;
   const status=Vu>phiVc?"one_way_shear_fail":(minShearTrigger?"one_way_shear_minimum_reinforcement_review":"one_way_shear_pass");
   return {axis,Vu,AsPerM,bwMm,rho,lambdaS,vcStress,vcStressMax,vcStressUsed,Vc,phi,phiVc,
    status,
    VsReq,AvOverSReq,shearMinThreshold,minShearTrigger,
    note:Vu>phiVc?"ظرفیت بتن کافی نیست؛ آرماتور برشی لازم یا افزایش عمق پی باید بررسی شود. مقدار Av/s فقط تقاضای مقاومتی است و حداقل آرماتور و جزئیات فصل ۱۱ باید جداگانه کنترل شوند.":(minShearTrigger?"با وجود تأمین φVc، آستانه غربال حداقل آرماتور برشی فصل ۱۱ فعال شده و معافیت‌های جدول ۱۱-۲ باید بررسی شود.":"در این غربال، نیاز مقاومتی به آرماتور برشی از بتن بیشتر نیست.")
   };
  }
  const x=direction(VuX,AsX,L*1000,"X");
  const z=direction(VuZ,AsZ,B*1000,"Z");
  const statuses=[x.status,z.status];
  const overallStatus=statuses.includes("one_way_shear_fail")?"one_way_shear_fail":(statuses.includes("one_way_shear_minimum_reinforcement_review")?"one_way_shear_minimum_reinforcement_review":"one_way_shear_pass");
  return {status:overallStatus,
   d,fc,lambda,phi,lambdaS,X:x,Z:z,
   scope:"برش یک‌طرفه در مقطع d از وجه ستون، تماس کامل و فشار خطی، بتن معمولی، بدون فولاد برشی اولیه و با کمترین d دو راستا؛ وزن پی/خاک، تماس جزئی، بار متمرکز بین وجه ستون و مقطع، اثر پله/ماهیچه، مهاری آرماتور طولی و طراحی/حداقل خاموت برشی کامل نیستند."};
 }
 root.SahroudSteelFoundationOneWayShear={design};
})(typeof window!=="undefined"?window:globalThis);
