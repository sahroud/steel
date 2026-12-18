/* SAHROUD STEEL V3 - preliminary rectangular-strip flexural strength solver.
 * Based on ABA 120-1 (1400), clauses 8-2-2-6, 7-4-1/2, 9-6-1 and 15-3-1-7.
 * This module calculates strip flexural strength and a baseline 0.0018Ag minimum.
 * A separately validated caller may supply AsMinOverride; this module does not derive
 * the punching threshold or ABA 10-7-2 relation 3-10 by itself.
 */
(function(root){
 "use strict";
 const EPS_CU=0.003, ES=200000, B=1000;
 function positive(v){return Number.isFinite(v)&&v>0;}
 function beta1(fc){return fc<=28?0.85:Math.max(0.65,0.85-(0.05/7)*(fc-28));}
 function alpha1(fc){return fc<=55?0.85:Math.max(0.7,0.85-(0.0022/7)*(fc-55));}
 function section(As,d,fc,fy){
  const beta=beta1(fc),alpha=alpha1(fc),stress=alpha*fc;
  let lo=1e-8,hi=d*(1-1e-8);
  const equilibrium=c=>{
   const a=beta*c,eps=EPS_CU*(d-c)/c,fs=Math.min(ES*eps,fy);
   return stress*B*a-As*fs;
  };
  if(equilibrium(lo)>=0||equilibrium(hi)<=0)throw Error("تعادل نیروی مقطع برای این مقدار فولاد برقرار نشد.");
  for(let i=0;i<100;i++){const mid=(lo+hi)/2;if(equilibrium(mid)>0)hi=mid;else lo=mid;}
  const c=(lo+hi)/2,a=beta*c,epsT=EPS_CU*(d-c)/c,epsY=fy/ES;
  const phi=epsT<=epsY?0.65:epsT>=epsY+0.003?0.90:0.65+0.25*(epsT-epsY)/0.003;
  const C=stress*B*a,Mn=C*(d-a/2)/1e6;
  return {As,c,a,epsT,epsY,phi,Mn,phiMn:phi*Mn,fs:Math.min(ES*epsT,fy),beta1:beta,alpha1:alpha};
 }
 function designLegacyAba(input){
  const {Mu,d,h,fc,fy,AsMinOverride}=input||{};
  if(!positive(Mu))throw Error("لنگر خمشی ضریب‌دار هر نوار باید مثبت و محدود باشد.");
  if(!positive(d)||d>1500)throw Error("عمق مؤثر باید مثبت و حداکثر 1500 میلی‌متر باشد.");
  if(!positive(h)||h<d||h>2000)throw Error("ضخامت کل پی باید مثبت، حداقل برابر عمق مؤثر و حداکثر 2000 میلی‌متر باشد.");
  if(!positive(fc)||fc<17||fc>55)throw Error("این محاسبه برای بتن معمولی با مقاومت مشخصه 17 تا 55 مگاپاسکال تعریف شده است.");
  if(!positive(fy)||fy>550)throw Error("مقاومت تسلیم میلگرد باید مثبت و حداکثر 550 مگاپاسکال باشد.");
  let lo=1e-6,hi=B*d*0.20;
  const high=section(hi,d,fc,fy);
  if(high.phiMn+1e-9<Mu)throw Error("ظرفیت خمشی با دامنه جستجوی عددی این ابزار به لنگر موردنیاز نمی‌رسد؛ ابعاد، مصالح و مدل را بازبینی کنید.");
  for(let i=0;i<100;i++){const mid=(lo+hi)/2,s=section(mid,d,fc,fy);if(s.phiMn>=Mu)hi=mid;else lo=mid;}
  const strength=section(hi,d,fc,fy);
  const AsMin=Math.max(0.0018*B*h,positive(AsMinOverride)?AsMinOverride:0);
  const governingAs=Math.max(strength.As,AsMin);
  const governing=section(governingAs,d,fc,fy);
  return {...strength,AsStrength:strength.As,AsMin,As:governingAs,governingPhiMn:governing.phiMn,governingPhi:governing.phi,governingEpsT:governing.epsT,minimumControls:AsMin>=strength.As,minimumSteelStatus:positive(AsMinOverride)&&AsMinOverride>0.0018*B*h?"external_minimum_override_applied":"baseline_0018Ag_only",Mu,b:B,h,fc,fy,stressBlock:"ABA 120-1 (1400), 8-2-2-6",phiRule:"ABA 120-1 (1400), Table 7-2 and 7-4-2",status:governing.phiMn+1e-6>=Mu?"strength_pass":"fail",scope:"بزرگترِ فولاد مقاومت خمشی و حداقل پایه 0.0018Ag؛ اگر فراخواننده AsMinOverride ارائه کند، فقط همان حداقل خارجی اعمال می‌شود و این موتور به‌تنهایی آستانه پانچ یا رابطه 3-10 آبا را محاسبه/تأیید نمی‌کند. فاصله، مهاری، وصله و بهره‌برداری نیز کنترل نشده‌اند."};
 }
 function design(){throw Error("موتور خمش قدیمی مبتنی بر آبا غیرفعال است؛ تا استخراج روابط مقاومت خمشی فصل ۹-۸-۲، ضوابط شالوده فصل ۹-۱۵ و الزامات لرزه‌ای فصل ۹-۲۰ مبحث نهم ویرایش ۱۳۹۹، طراحی خمشی پی قابل ارزیابی نیست.");}
 root.SahroudSteelFoundationFlexure={design};
})(typeof window!=="undefined"?window:globalThis);
