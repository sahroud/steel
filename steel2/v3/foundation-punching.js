/* SAHROUD STEEL V3 — preliminary interior-footing punching check.
 * ABA 120-1 (1400): clauses 8-5-2, 8-5-8-1, 7-4 Table 7-2 and 10-7-2.
 * Restricted to a fully enclosed interior critical perimeter, concentric axial load,
 * normal-weight concrete (lambda=1). Eccentric moment transfer and edge/corner sections
 * are intentionally rejected rather than approximated.
 */
(function(root){
 "use strict";
 const positive=v=>Number.isFinite(v)&&v>0;
 function design(input){
  const {Pu,q,B,L,cx,cz,d,fc,fy}=input||{};
  for(const [name,v] of Object.entries({Pu,q,B,L,cx,cz,d,fc,fy}))if(!Number.isFinite(v))throw Error("ورودی "+name+" نامعتبر است.");
  if(!(Pu>0&&q>=0&&B>0&&L>0&&cx>0&&cz>0&&d>0&&fc>=17&&fc<=70&&fy>0&&fy<=550))throw Error("مقادیر بار، هندسه یا مصالح خارج از محدوده معتبرند.");
  if(cx>=B||cz>=L)throw Error("ابعاد ستون باید از ابعاد پی کوچک‌تر باشد.");
  if((B-cx)/2<d/2000||(L-cz)/2<d/2000)throw Error("محیط بحرانی پانچ تا لبه پی بریده می‌شود؛ این نسخه فقط محیط داخلی بسته را کنترل می‌کند.");
  const b0=2*(cx*1000+cz*1000+2*d); // mm
  const area=(cx+d/1000)*(cz+d/1000); // m2, critical section offset d/2
  const soilInside=q*area; // kN, uniform pressure only
  const Vu=Math.max(0,Pu-soilInside); // kN
  const vu=Vu*1000/(b0*d); // MPa
  const beta=Math.max(cx,cz)/Math.min(cx,cz);
  const alphaS=40; // fully enclosed interior column
  const lambdaS=Math.min(1,Math.sqrt(2/(1+0.004*d)));
  const rootFc=Math.sqrt(Math.min(fc,68.89)); // sqrt(fc) limited to 8.3 MPa
  const vcA=0.33*lambdaS*rootFc;
  const vcB=0.17*(1+2/beta)*lambdaS*rootFc;
  const vcP=0.083*(2+alphaS*d/b0)*lambdaS*rootFc;
  const vc=Math.min(vcA,vcB,vcP);
  const phi=0.75;
  const phiVc=phi*vc;
  const minSteelThreshold=phi*0.17*lambdaS*rootFc;
  const relation3_10Applies=vu>=minSteelThreshold;
  const AsMinRelation3_10=relation3_10Applies?5*vu*1000*b0/(phi*alphaS*fy):0; // mm2 per 1 m slab strip
  return {status:phiVc>=vu?"punching_pass":"punching_fail",Vu,vu,b0,area,soilInside,beta,alphaS,lambdaS,lambda:1,vcA,vcB,vcP,vc,phi,phiVc,minSteelThreshold,relation3_10Applies,AsMinRelation3_10,scope:"فقط پانچ ستون داخلی با بار محوری مرکزی، فشار یکنواخت خاک، محیط بحرانی بسته و بتن معمولی؛ انتقال لنگر، ستون لبه‌ای/گوشه‌ای، تماس جزئی، بازشو، پله/پاشنه و وزن خاک/پی در این کنترل منظور نشده‌اند."};
 }
 root.SahroudSteelFoundationPunching={design};
})(typeof window!=="undefined"?window:globalThis);
