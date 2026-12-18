/* SAHROUD STEEL V3 — preliminary grade-beam one-way shear and stirrup sizing.
 * ABA 120-1 (1400): 8-4-2, 8-4-4, 8-4-5, 11-5-1-2, 11-5-2.
 * Nu is restricted to zero; any explicitly supplied nonzero axial force is rejected. This is not a full member design.\n * Member classification, seismic detailing,
 * member classification, seismic detailing, hooks/anchorage and torsion are not certified by this restricted module.
 */
(function(root){
 "use strict";
 const area=d=>Math.PI*d*d/4;
 function designLegacyAba(q){
  const {Vu,bw,h,d,fc,fyt,AsTension,stirrupDia,legs=2,spacing,cover=40,lambda=1,phi=0.75}=q||{};
  if(q&&Object.prototype.hasOwnProperty.call(q,"Nu")&&(!Number.isFinite(q.Nu)||Math.abs(q.Nu)>1e-9))
   throw Error("این موتور فقط برای Nu=0 اعتبارسنجی شده است؛ نیروی محوری غیرصفر را نمی‌توان نادیده گرفت.");
  const vals={Vu,bw,h,d,fc,fyt,AsTension,stirrupDia,legs,spacing,cover,lambda,phi};
  for(const [k,v] of Object.entries(vals))if(!Number.isFinite(v))throw Error("ورودی "+k+" نامعتبر است.");
  if(!(Vu>=0&&bw>0&&h>0&&d>0&&d<h&&fc>=17&&fc<=55&&fyt>0&&fyt<=420&&AsTension>0&&stirrupDia>=6&&stirrupDia<=25&&Number.isInteger(legs)&&legs>=2&&legs<=8&&spacing>0&&cover>=0&&bw>2*cover+stirrupDia&&lambda>0&&lambda<=1&&phi>0&&phi<=1))
   throw Error("ابعاد، مصالح، فولاد طولی یا مشخصات خاموت خارج از محدوده معتبرند.");
  const sqrtFc=Math.sqrt(fc),rho=AsTension/(bw*d);
  if(!(rho>0&&rho<0.08))throw Error("نسبت فولاد طولی کششی خارج از محدوده غربال است.");
  const av=legs*area(stirrupDia);
  const avMinPerS=Math.max(0.062*sqrtFc*bw/fyt,0.35*bw/fyt);
  const minTrigger=Vu>0.083*sqrtFc*bw*d/1000;
  const lambdaS=Math.min(1,Math.sqrt(2/(1+d/250)));
  const vcWithoutMin=Math.min(0.66*lambdaS*lambda*Math.cbrt(rho)*sqrtFc,0.42*lambda*sqrtFc)*bw*d/1000;
  const vcWithMin=Math.min(0.17*lambda*sqrtFc,0.42*lambda*sqrtFc)*bw*d/1000;
  const Vc=minTrigger?vcWithMin:vcWithoutMin;
  const VsReq=Math.max(0,Vu/phi-Vc);
  const AvOverSStrength=VsReq*1000/(fyt*d);
  const AvOverSReq=Math.max(AvOverSStrength,minTrigger?avMinPerS:0);
  const requiredSpacing=AvOverSReq>0?av/AvOverSReq:Infinity;
  const AvOverSProvided=av/spacing;
  const VsProvided=AvOverSProvided*fyt*d/1000;
  const phiVn=phi*(Vc+VsProvided);
  const maxVs=0.66*sqrtFc*bw*d/1000;
  const maxShearPass=Vu<=phi*(Vc+maxVs)+1e-9;
  const providedStrengthPass=phiVn+1e-9>=Vu && (!minTrigger||AvOverSProvided+1e-12>=avMinPerS);
  // ABA 120-1 (1400), 11-5-6-3: shear-reinforcement spacing limits.
  const shearReinforcementRequired=minTrigger||VsReq>0;
  const highVsSpacingBranch=VsReq>0.33*sqrtFc*bw*d/1000;
  const maxLongitudinalSpacing=highVsSpacingBranch?Math.min(d/4,300):Math.min(d/2,600);
  const maxTransverseLegSpacing=highVsSpacingBranch?Math.min(d/2,300):Math.min(d,600);
  const transverseCoreWidth=bw-2*cover-stirrupDia;
  // Assumes effective vertical legs are uniformly distributed across the stirrup core.
  const transverseLegSpacing=legs>1?transverseCoreWidth/(legs-1):Infinity;
  const longitudinalSpacingPass=!shearReinforcementRequired||spacing<=maxLongitudinalSpacing+1e-9;
  const transverseSpacingPass=!shearReinforcementRequired||transverseLegSpacing<=maxTransverseLegSpacing+1e-9;
  const spacingLimitPass=longitudinalSpacingPass&&transverseSpacingPass;
  const providedPass=providedStrengthPass&&spacingLimitPass;
  return {
   status:!maxShearPass?"section_capacity_fail":providedPass?"provided_stirrups_strength_pass":"provided_stirrups_insufficient",
   verificationStatus:"UNVERIFIED",designReleaseEligible:false,axialForceAssumedZero:true,
   Vu,bw,h,d,fc,fyt,AsTension,rho,stirrupDia,legs,Av:av,spacing,cover,
   minTrigger,minShearThreshold:0.083*sqrtFc*bw*d/1000,avMinPerS,
   lambdaS,Vc,vcWithoutMin,vcWithMin,VsReq,AvOverSStrength,AvOverSReq,
   requiredSpacingMm:Number.isFinite(requiredSpacing)?requiredSpacing:null,
   AvOverSProvided,VsProvided,phiVn,maxVs,maxShearPass,providedStrengthPass,providedPass,
   shearReinforcementRequired,highVsSpacingBranch,maxLongitudinalSpacing,maxTransverseLegSpacing,transverseCoreWidth,transverseLegSpacing,longitudinalSpacingPass,transverseSpacingPass,spacingLimitPass,
   spacingLimitStatus:shearReinforcementRequired?(spacingLimitPass?"pass":"fail"):"not_applicable",
   scope:"غربال مقدماتی برش یک‌طرفه شناژ با Nu=0، بتن معمولی، خاموت قائم دو یا چندساق و بدون پیچش؛ فاصله‌های طولی و عرضی طبق بند ۱۱-۵-۶-۳ غربال شده‌اند، اما طبقه‌بندی عضو، استثناهای جدول حداقل خاموت، قلاب و مهاری، ضوابط لرزه‌ای فصل ۲۰، برش-پیچش، ترک و جزئیات اجرایی کامل نشده است. نتیجه مجوز اجرا نیست."
  };
 }
 function design(){throw Error("موتور برش شناژ قدیمی مبتنی بر آبا غیرفعال است؛ تا استخراج و اعتبارسنجی روابط مقاومت مقطع فصل ۹-۸، جزئیات تیر و خاموت فصل ۹-۱۱، ضوابط شالوده فصل ۹-۱۵ و الزامات لرزه‌ای فصل ۹-۲۰ مبحث نهم ویرایش ۱۳۹۹، کنترل برش و خاموت شناژ قابل ارزیابی نیست.");}
 root.SahroudSteelGradeBeamShear={design};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.SahroudSteelGradeBeamShear;
})(typeof window!=="undefined"?window:globalThis);
