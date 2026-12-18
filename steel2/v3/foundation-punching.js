/* SAHROUD STEEL V3 — restricted ABA two-way punching check.
 * ABA 120-1 (1400): 8-5-8-1, 8-5-2-1, 10-6-4-3, 10-4-6-5,
 * 10-7-2 and 15-3-1-7.
 * Scope: enclosed interior perimeter, square column, full linear soil contact,
 * normal-weight concrete, no openings/steps/shear reinforcement.
 * Moment transfer is limited to the square-column case and uses the ABA 60/40
 * flexure/eccentric-shear split. Edge/corner and non-square columns are rejected.
 */
(function(root){
 "use strict";
 function designLegacyAba(input){
  const {Pu,q,B,L,cx,cz,d,fc,fy,Mux=0,Muz=0,gx=0,gz=0}=input||{};
  for(const [name,v] of Object.entries({Pu,q,B,L,cx,cz,d,fc,fy,Mux,Muz,gx,gz}))
   if(!Number.isFinite(v))throw Error("ورودی "+name+" نامعتبر است.");
  if(!(Pu>0&&q>=0&&B>0&&L>0&&cx>0&&cz>0&&d>0&&fc>=17&&fc<=70&&fy>0&&fy<=550))
   throw Error("مقادیر بار، هندسه یا مصالح خارج از محدوده معتبرند.");
  if(cx>=B||cz>=L)throw Error("ابعاد ستون باید از ابعاد پی کوچک‌تر باشد.");
  if(Math.abs(cx-cz)>1e-6)throw Error("انتقال لنگر در این نسخه فقط برای ستون مربعی پشتیبانی می‌شود؛ برای ستون مستطیلی نتیجه پانچ صادر نمی‌شود.");
  if((B-cx)/2<d/2000||(L-cz)/2<d/2000)
   throw Error("محیط بحرانی پانچ تا لبه پی بریده می‌شود؛ این نسخه فقط محیط داخلی بسته را کنترل می‌کند.");
  const b0=2*(cx*1000+cz*1000+2*d);
  const ax=cx+d/1000,az=cz+d/1000;
  const area=ax*az;
  const soilInside=q*area;
  const Vu=Pu-soilInside;
  if(!(Vu>=-1e-8))throw Error("برش مستقیم پانچ نامعتبر است؛ واکنش خاک داخل محیط از بار ستون بیشتر شده است.");
  const vuv=Math.max(0,Vu)*1000/(b0*d);
  const beta=Math.max(cx,cz)/Math.min(cx,cz);
  const alphaS=40;
  const lambdaS=Math.min(1,Math.sqrt(2/(1+0.004*d)));
  const rootFc=Math.sqrt(Math.min(fc,68.89));
  const vcA=0.33*lambdaS*rootFc;
  const vcB=0.17*(1+2/beta)*lambdaS*rootFc;
  const vcP=0.083*(2+alphaS*d/b0)*lambdaS*rootFc;
  const vc=Math.min(vcA,vcB,vcP);
  const phi=0.75,phiVc=phi*vc;
  // Net moment crossing the critical perimeter: column moment less the
  // first moment of the linear soil reaction enclosed by that perimeter.
  const ix=ax*ax*ax*az/12; // m4
  const iz=ax*az*az*az/12; // m4
  const soilMomentZ=gx*ix; // kN.m, x-gradient
  const soilMomentX=gz*iz; // kN.m, z-gradient
  const MscX=Mux-soilMomentX;
  const MscZ=Muz-soilMomentZ;
  // Square critical section: b1=b2, hence gamma_f=0.60 and gamma_v=0.40.
  const gammaF=1/(1+(2/3)*Math.sqrt(1));
  const gammaV=1-gammaF;
  const c1=cx*1000,c2=cz*1000;
  const Jc=d*Math.pow(c1+d,3)/6+(c1+d)*Math.pow(d,3)/6+
           d*(c2+d)*Math.pow(c1+d,2)/6; // mm4
  const cEdge=(c1+d)/2; // mm, square column
  const shearFromMx=gammaV*Math.abs(MscX)*1e6*cEdge/Jc;
  const shearFromMz=gammaV*Math.abs(MscZ)*1e6*cEdge/Jc;
  // Conservative corner envelope for biaxial moment transfer.
  const vu=vuv+shearFromMx+shearFromMz;
  const minSteelThreshold=phi*0.17*lambdaS*rootFc;
  // ABA relation 3-10 explicitly uses direct shear stress v_uv.
  const relation3_10Applies=vuv>=minSteelThreshold;
  const AsMinRelation3_10=relation3_10Applies?
   5*vuv*1000*b0/(phi*alphaS*fy):0; // 1 m strip, mm2/m
  const screeningComparison=phiVc>=vu;
  const screeningRatio=phiVc>0?vu/phiVc:null;
  return {
   // The adopted moment-transfer analogy has not been validated for isolated footings.
   // Preserve the numeric screening comparison, but never expose a design PASS/FAIL.
   status:"not_assessable_scope_unverified",
   screeningComparison,screeningRatio,
   screeningStatus:screeningComparison?"screening_inequality_below_limit":"screening_inequality_above_limit",
   Vu,vuv,vu,b0,area,soilInside,beta,alphaS,lambdaS,lambda:1,
   vcA,vcB,vcP,vc,phi,phiVc,minSteelThreshold,relation3_10Applies,AsMinRelation3_10,
   MscX,MscZ,soilMomentX,soilMomentZ,gammaF,gammaV,
   flexuralTransferX:gammaF*MscX,flexuralTransferZ:gammaF*MscZ,
   Jc,cEdge,shearFromMx,shearFromMz,
   momentTransferStatus:(Math.abs(Mux)>1e-9||Math.abs(Muz)>1e-9)?"square_column_ABA_60_40_conservative_biaxial_corner_envelope":"no_unbalanced_moment",
   scope:"غربال مقدماتی برای ستون داخلی مربعی، محیط بسته، تماس کامل با فشار خطی، بتن معمولی و بدون آرماتور برشی؛ سهم لنگر با تقسیم پایه γf=0.60 و γv=0.40 و Jc محاسبه و گزارش می‌شود. این تقسیم از ضابطه اتصال دال دوطرفه به ستون در آبا (بند ۱۰-۶-۴-۳) اقتباس شده و تعمیم مستقیم آن به پی منفرد، بدون بررسی تخصصی دامنه کاربرد و ضوابط فصل شالوده‌ها، تأیید آیین‌نامه‌ای محسوب نمی‌شود. γfMsc فقط تقاضای انتقال خمشی است و ظرفیت خمشی آرماتورهای پی در عرض مؤثر هنوز کنترل نشده است. جمع قدرمطلق مؤلفه‌های دو‌محوره در گوشه صرفاً پوش محافظه‌کارانه است. ستون مستطیلی، لبه‌ای/گوشه‌ای، بازشو، پله/پاشنه، تماس جزئی، بتن سبک و اثر وزن پی/خاک خارج از دامنه‌اند."
  };
 }
 function design(){throw Error("موتور پانچ قدیمی مبتنی بر آبا غیرفعال است؛ تعمیم روابط برش دوطرفه به شالوده باید با فصل ۹-۱۵ و بندهای ۹-۸-۵ و ضوابط لرزه‌ای ۹-۲۰ مبحث نهم ویرایش ۱۳۹۹، از متن کامل و غلط‌نامه استخراج و مستقل اعتبارسنجی شود. تا آن زمان پانچ قابل ارزیابی نیست.");}
 root.SahroudSteelFoundationPunching={design};
})(typeof window!=="undefined"?window:globalThis);
