/* SAHROUD STEEL V3 - isolated footing reinforcement geometry helper.
 * Pure calculations only; no code-minimum steel or capacity verification.
 */
(function(root){
 "use strict";
 function finitePositive(v){return Number.isFinite(v)&&v>0;}
 function axis(a,distributionCover,lengthCover,distributionMm,barLengthMm){
  if(!a||typeof a!=="object")throw new Error("تعریف راستای آرماتور معتبر نیست.");
  if(a.barLengthAxis!=="B"&&a.barLengthAxis!=="L")throw new Error("جهت طول میلگرد باید دقیقاً B یا L باشد.");
  if(!(finitePositive(a.req)))throw new Error("As موردنیاز راستای "+a.name+" باید عددی محدود و مثبت باشد.");
  if(!(Number.isFinite(a.dia)&&a.dia>=6&&a.dia<=50))throw new Error("قطر میلگرد راستای "+a.name+" باید عددی محدود و بین 6 تا 50 میلی‌متر باشد.");
  if(!(Number.isFinite(a.spacing)&&a.spacing>0&&a.spacing<=1000))throw new Error("فاصله میلگرد راستای "+a.name+" باید عددی محدود، بیشتر از صفر و حداکثر 1000 میلی‌متر باشد.");
  const area=Math.PI*a.dia*a.dia/4;
  const distributionOffset=distributionCover+a.dia/2;
  const lengthOffset=lengthCover+a.dia/2;
  const clearSpan=distributionMm-2*distributionOffset;
  const cutLength=barLengthMm-2*lengthOffset;
  if(!(Number.isFinite(clearSpan)&&clearSpan>0&&Number.isFinite(cutLength)&&cutLength>0))
   throw new Error("پوشش خالص و قطر میلگرد راستای "+a.name+" با ابعاد پی سازگار نیست؛ فاصله محور میلگرد تا لبه باید مثبت باشد.");
  const count=Math.ceil(clearSpan/a.spacing)+1;
  if(!Number.isSafeInteger(count)||count<2||count>1000)
   throw new Error("تعداد میلگرد راستای "+a.name+" خارج از محدوده قابل محاسبه است؛ فاصله انتخابی را بازبینی کنید.");
  const actualSpacing=clearSpan/(count-1);
  const clearSpacing=actualSpacing-a.dia;
  if(clearSpacing < -1e-9)throw new Error("فاصله محورهای میلگرد راستای "+a.name+" از قطر میلگرد کمتر است؛ میلگردها از نظر هندسی با هم تداخل دارند.");
  const provided=area*1000/actualSpacing;
  const ratio=provided/a.req;
  const totalM=count*cutLength/1000;
  const weight=totalM*(a.dia*a.dia/162);
  return {name:a.name,req:a.req,dia:a.dia,spacing:a.spacing,area,distributionOffset,lengthOffset,count,actualSpacing,clearSpacing,provided,ratio,cutLength,totalM,weight};
 }
 function shortDirectionDistribution(B,L,AsReq){
  if(!(finitePositive(B)&&finitePositive(L)&&B<=L&&finitePositive(AsReq)))throw new Error("برای توزیع ناحیه‌ای، B باید ضلع کوتاه‌تر یا مساوی L و As معتبر باشد.");
  const beta=L/B;
  const gamma=2/(beta+1);
  const centralBandWidth=B;
  const outsideTotalWidth=Math.max(0,L-centralBandWidth);
  const centralAs=gamma*beta*AsReq;
  const outsideAs=beta>1?(1-gamma)*beta/(beta-1)*AsReq:0;
  return {beta,gamma,centralBandWidth,outsideTotalWidth,centralSteelShare:gamma,outsideSteelShare:1-gamma,centralAsPerM:centralAs,outsideAsPerM:outsideAs};
 }
 function shortDirectionLayout(a,coverB,coverL,B,L){
  const d=shortDirectionDistribution(B,L,a.req);
  if(!d)return null;
  const area=Math.PI*a.dia*a.dia/4;
  const barLength=B*1000-2*(coverB+a.dia/2);
  if(!(Number.isFinite(barLength)&&barLength>0))throw new Error("طول میلگرد راستای کوتاه با پوشش و قطر انتخابی سازگار نیست.");
  const halfL=L*500,halfB=B*500;
  const specs=[
   {name:"نوار کناری چپ",from:-halfL,to:-halfB,required:d.outsideAsPerM},
   {name:"نوار مرکزی",from:-halfB,to:halfB,required:d.centralAsPerM},
   {name:"نوار کناری راست",from:halfB,to:halfL,required:d.outsideAsPerM}
  ];
  const edgeOffset=coverL+a.dia/2;
  const regions=specs.map((s,index)=>{
   const width=s.to-s.from;
   if(!(width>0&&finitePositive(s.required)))throw new Error("عرض یا فولاد موردنیاز یکی از نوارهای پی مستطیلی معتبر نیست.");
   const spacingFromSteel=area*1000/s.required;
   const targetSpacing=Math.min(a.spacing,spacingFromSteel);
   // Outer bands reserve the real concrete-cover offset at the footing edge.
   // Their remaining width is divided into equal cells; half-cell margins at
   // the internal band boundary prevent overlap with the central band.
   const usableWidth=width-(index===1?0:edgeOffset);
   if(!(usableWidth>0))throw new Error("عرض نوار کناری برای رعایت پوشش بتن کافی نیست.");
   const count=Math.max(1,Math.ceil(usableWidth/targetSpacing));
   if(!Number.isSafeInteger(count)||count>1000)throw new Error("تعداد میلگردهای ناحیه‌ای از حد مجاز محاسبه بیشتر است.");
   const actualSpacing=usableWidth/count;
   const clearSpacing=actualSpacing-a.dia;
   if(clearSpacing < -1e-9)throw new Error("فاصله میلگردهای نوار "+s.name+" از قطر میلگرد کمتر است؛ تداخل هندسی رخ می‌دهد.");
   let positions;
   if(index===0)positions=Array.from({length:count},(_,i)=>s.from+edgeOffset+actualSpacing*(i+0.5));
   else if(index===2)positions=Array.from({length:count},(_,i)=>s.to-edgeOffset-actualSpacing*(i+0.5)).sort((x,y)=>x-y);
   else positions=Array.from({length:count},(_,i)=>s.from+actualSpacing*(i+0.5));
   const provided=area*1000/actualSpacing;
   const totalM=count*barLength/1000;
   return {name:s.name,from:s.from,to:s.to,width,count,targetSpacing,actualSpacing,clearSpacing,required:s.required,provided,positions,edgeOffset:index===1?null:edgeOffset,cutLength:barLength,totalM,weight:totalM*a.dia*a.dia/162};
  });
  const requiredSteelTotal=regions.reduce((v,r)=>v+r.required*r.width,0);
  const totalBars=regions.reduce((v,r)=>v+r.count,0);
  // Count actual bars once; integrating a nominal intensity over full band widths
  // would overstate steel because outer bands reserve the edge-cover zone.
  const providedSteelTotal=totalBars*area;
  return {regions,totalBars,totalM:regions.reduce((v,r)=>v+r.totalM,0),weight:regions.reduce((v,r)=>v+r.weight,0),requiredSteelTotal,providedSteelTotal,steelSupplyRatio:providedSteelTotal/requiredSteelTotal,barLength,axis:"B",distributionAxis:"L"};
 }
 function calculate(input){
  const {B,L,cover,axes}=input||{};
  if(!(finitePositive(B)&&finitePositive(L)))throw new Error("ابعاد معتبر و محدود B و L پی را وارد کنید.");
  if(!(Number.isFinite(cover)&&cover>=0))throw new Error("پوشش خالص زیرین بتن باید عددی معتبر و نامنفی باشد.");
  const coverB=input.coverB===undefined?cover:input.coverB;
  const coverL=input.coverL===undefined?cover:input.coverL;
  if(!(Number.isFinite(coverB)&&coverB>=0&&Number.isFinite(coverL)&&coverL>=0))throw new Error("پوشش کناری در راستاهای B و L باید عددی معتبر و نامنفی باشد.");
  if(!Array.isArray(axes)||axes.length!==2)throw new Error("اطلاعات دو راستای آرماتور کامل نیست.");
  const results=axes.map(a=>{
   if(!a||typeof a!=="object")throw new Error("تعریف راستای آرماتور معتبر نیست.");
   if(a.barLengthAxis!=="B"&&a.barLengthAxis!=="L")throw new Error("جهت طول میلگرد باید دقیقاً B یا L باشد.");
   return axis(a,a.barLengthAxis==="B"?coverL:coverB,a.barLengthAxis==="B"?coverB:coverL,(a.barLengthAxis==="B"?L:B)*1000,(a.barLengthAxis==="B"?B:L)*1000);
  });
  const shortAxis=axes.find(a=>a.barLengthAxis==="B");
  const shortDirection=B<L&&shortAxis?shortDirectionDistribution(B,L,shortAxis.req):null;
  const shortLayout=B<L&&shortAxis?shortDirectionLayout(shortAxis,coverB,coverL,B,L):null;
  const v=input.verticalLayers||{};
  const verticalFields=["bottomAxis","topClearGapMm","topCoverMm","thicknessMm"];
  const verticalLabels={bottomAxis:"راستای لایه زیرین",topClearGapMm:"فاصله آزاد قائم",topCoverMm:"پوشش خالص رویی",thicknessMm:"ضخامت پی"};
  const verticalMissing=verticalFields.filter(k=>k==="bottomAxis"?!v[k]:!Number.isFinite(v[k]));
  let verticalLayerCheck={status:verticalMissing.length===verticalFields.length?"not_checked":"incomplete",missing:verticalMissing.map(k=>verticalLabels[k]),message:verticalMissing.length===verticalFields.length?"برای کنترل فاصله قائم، ترتیب لایه‌ها، فاصله آزاد قائم و پوشش رویی را وارد کنید.":"ورودی کنترل قائم ناقص است؛ موارد زیر را تکمیل کنید: "+verticalMissing.map(k=>verticalLabels[k]).join("، ")};
  if(verticalMissing.length===0){
   if(!["X","Z"].includes(v.bottomAxis))throw new Error("راستای لایه زیرین باید X یا Z باشد.");
   if(v.topClearGapMm<0)throw new Error("فاصله آزاد قائم باید نامنفی باشد.");
   if(v.topCoverMm<0)throw new Error("پوشش رویی باید نامنفی باشد.");
   if(v.thicknessMm<=0)throw new Error("ضخامت پی برای کنترل لایه‌ها معتبر نیست.");
   const bottom=results.find(a=>a.name===v.bottomAxis),top=results.find(a=>a.name!==v.bottomAxis);
   const centerToCenter=bottom.dia/2+v.topClearGapMm+top.dia/2;
   const bottomCenter=cover+bottom.dia/2;
   const topCenter=bottomCenter+centerToCenter;
   const topSurfaceCover=v.thicknessMm-(topCenter+top.dia/2);
   const fits=topSurfaceCover+1e-9>=v.topCoverMm;
   verticalLayerCheck={status:fits?"geometric_fit":"does_not_fit",bottomAxis:bottom.name,topAxis:top.name,clearGapMm:v.topClearGapMm,centerToCenterMm:centerToCenter,bottomCenterFromBottomMm:bottomCenter,topCenterFromBottomMm:topCenter,topSurfaceCoverMm:topSurfaceCover,requiredTopCoverMm:v.topCoverMm,bottomSurfaceCoverMm:cover,thicknessMm:v.thicknessMm,message:fits?"چیدمان قائم از نظر هندسی در ضخامت پی جا می‌گیرد؛ این نتیجه تأیید حداقل فاصله یا ضوابط اجرایی نیست.":"چیدمان قائم با ضخامت پی و پوشش رویی واردشده سازگار نیست."};
  }
  return {axes:results,shortDirectionDistribution:shortDirection,shortDirectionLayout:shortLayout,verticalLayerCheck};
 }
 root.SahroudSteelFoundationRebar={calculate};
})(window);
