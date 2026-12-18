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
  return {name:a.name,barLengthAxis:a.barLengthAxis,req:a.req,dia:a.dia,spacing:a.spacing,area,distributionOffset,lengthOffset,count,actualSpacing,clearSpacing,provided,ratio,cutLength,totalM,weight};
 }
 function shortDirectionDistribution(shortSide,longSide,AsReq){
  if(!(finitePositive(shortSide)&&finitePositive(longSide)&&shortSide<=longSide&&finitePositive(AsReq)))throw new Error("برای توزیع ناحیه‌ای، ضلع کوتاه باید کوچک‌تر یا مساوی ضلع بلند و As معتبر باشد.");
  const beta=longSide/shortSide;
  const gamma=2/(beta+1);
  const centralBandWidth=shortSide;
  const outsideTotalWidth=Math.max(0,longSide-centralBandWidth);
  const centralAs=gamma*beta*AsReq;
  const outsideAs=beta>1?(1-gamma)*beta/(beta-1)*AsReq:0;
  return {beta,gamma,centralBandWidth,outsideTotalWidth,centralSteelShare:gamma,outsideSteelShare:1-gamma,centralAsPerM:centralAs,outsideAsPerM:outsideAs};
 }
 function shortDirectionLayout(a,coverB,coverL,B,L,layoutAxis){
  const shortIsB=B<=L,shortSide=Math.min(B,L),longSide=Math.max(B,L);
  const d=shortDirectionDistribution(shortSide,longSide,a.req);
  const area=Math.PI*a.dia*a.dia/4;
  const lengthCover=shortIsB?coverB:coverL;
  const distributionCover=shortIsB?coverL:coverB;
  const barLength=shortSide*1000-2*(lengthCover+a.dia/2);
  if(!(Number.isFinite(barLength)&&barLength>0))throw new Error("طول میلگرد راستای کوتاه با پوشش و قطر انتخابی سازگار نیست.");
  const halfLong=longSide*500,halfShort=shortSide*500;
  const specs=[
   {name:"نوار کناری چپ",from:-halfLong,to:-halfShort,required:d.outsideAsPerM},
   {name:"نوار مرکزی",from:-halfShort,to:halfShort,required:d.centralAsPerM},
   {name:"نوار کناری راست",from:halfShort,to:halfLong,required:d.outsideAsPerM}
  ];
  const edgeOffset=distributionCover+a.dia/2;
  const regions=specs.map((s,index)=>{
   const width=s.to-s.from;
   if(!(width>0&&finitePositive(s.required)))throw new Error("عرض یا فولاد موردنیاز یکی از نوارهای پی مستطیلی معتبر نیست.");
   const spacingFromSteel=area*1000/s.required;
   const targetSpacing=Math.min(a.spacing,spacingFromSteel);
   const usableWidth=width-(index===1?0:edgeOffset);
   if(!(usableWidth>0))throw new Error("عرض نوار کناری برای رعایت پوشش بتن کافی نیست.");
   const count=Math.max(1,Math.ceil(width/targetSpacing));
   if(!Number.isSafeInteger(count)||count>1000)throw new Error("تعداد میلگردهای ناحیه‌ای از حد مجاز محاسبه بیشتر است.");
   const cellWidth=usableWidth/count;
   const actualSpacing=count>1?cellWidth:null;
   const clearSpacing=actualSpacing===null?null:actualSpacing-a.dia;
   if(clearSpacing!==null&&clearSpacing < -1e-9)throw new Error("فاصله میلگردهای نوار "+s.name+" از قطر میلگرد کمتر است؛ تداخل هندسی رخ می‌دهد.");
   let positions;
   if(index===0)positions=Array.from({length:count},(_,i)=>s.from+edgeOffset+cellWidth*(i+0.5));
   else if(index===2)positions=Array.from({length:count},(_,i)=>s.to-edgeOffset-cellWidth*(i+0.5)).sort((x,y)=>x-y);
   else positions=Array.from({length:count},(_,i)=>s.from+cellWidth*(i+0.5));
   const provided=count*area*1000/width;
   const totalM=count*barLength/1000;
   return {name:s.name,from:s.from,to:s.to,width,count,targetSpacing,actualSpacing,cellWidth,clearSpacing,required:s.required,provided,positions,edgeOffset:index===1?null:edgeOffset,cutLength:barLength,totalM,weight:totalM*a.dia*a.dia/162};
  });
  const requiredSteelTotal=regions.reduce((v,r)=>v+r.required*r.width/1000,0);
  const totalBars=regions.reduce((v,r)=>v+r.count,0);
  const providedSteelTotal=totalBars*area;
  return {regions,totalBars,totalM:regions.reduce((v,r)=>v+r.totalM,0),weight:regions.reduce((v,r)=>v+r.weight,0),requiredSteelTotal,providedSteelTotal,steelSupplyRatio:providedSteelTotal/requiredSteelTotal,barLength,axis:layoutAxis,distributionAxis:layoutAxis==="X"?"L":"B",shortSide,longSide};
 }
 function checkPlanObstacles(input,axes,B,L,coverB,coverL,shortLayout,verticalLayerCheck,cover){
  const raw=input.planObstacles;
  if(raw===undefined||raw===null||raw.length===0)return {status:"not_checked",checked:0,conflicts:[],message:"تداخل صفحه‌ای با موانع کنترل نشده است؛ ابعاد و مختصات موانع را وارد کنید."};
  if(!Array.isArray(raw))throw new Error("فهرست موانع صفحه‌ای باید آرایه باشد.");
  if(raw.length>100)throw new Error("تعداد موانع صفحه‌ای نباید از 100 مورد بیشتر باشد.");
  const Bmm=B*1000,Lmm=L*1000;
  const normalized=raw.map((o,oi)=>{
   if(!o||typeof o!=="object")throw new Error("تعریف مانع شماره "+(oi+1)+" معتبر نیست.");
   const shape=o.shape||"rectangle";
   if(shape==="cylinder"){
    if(![o.centerX,o.centerZ,o.radiusMm].every(Number.isFinite)||o.radiusMm<=0)
     throw new Error("مانع استوانه‌ای شماره "+(oi+1)+" باید centerX/centerZ و شعاع مثبت بر حسب میلی‌متر داشته باشد.");
    if(o.centerX-o.radiusMm < -Bmm/2||o.centerX+o.radiusMm>Bmm/2||o.centerZ-o.radiusMm < -Lmm/2||o.centerZ+o.radiusMm>Lmm/2)
     throw new Error("محدوده استوانه شماره "+(oi+1)+" از پلان پی خارج است.");
   }else if(shape==="rectangle"){
    if(![o.xMin,o.xMax,o.zMin,o.zMax].every(Number.isFinite)||o.xMax<=o.xMin||o.zMax<=o.zMin)
     throw new Error("مختصات مستطیل مانع شماره "+(oi+1)+" معتبر نیست؛ xMin/xMax/zMin/zMax باید میلی‌متر و دارای بازه مثبت باشند.");
    if(o.xMin < -Bmm/2 || o.xMax > Bmm/2 || o.zMin < -Lmm/2 || o.zMax > Lmm/2)
     throw new Error("مانع شماره "+(oi+1)+" از محدوده پلان پی خارج است؛ مختصات را نسبت به مرکز پی و بر حسب میلی‌متر بازبینی کنید.");
   }else if(shape==="polyline"){
    if(!Array.isArray(o.points)||o.points.length<2||o.points.length>50||!Number.isFinite(o.radiusMm)||o.radiusMm<=0)
     throw new Error("میلگرد خمیده شماره "+(oi+1)+" باید 2 تا 50 نقطه سه‌بعدی و شعاع مثبت داشته باشد.");
    const validPoint=(p,pi)=>{
     if(!p||![p.x,p.y,p.z].every(Number.isFinite)||p.y<0||p.x-o.radiusMm < -Bmm/2||p.x+o.radiusMm>Bmm/2||p.z-o.radiusMm < -Lmm/2||p.z+o.radiusMm>Lmm/2)
      throw new Error("مختصات نقطه "+(pi+1)+" از مسیر میلگرد خمیده شماره "+(oi+1)+" معتبر یا داخل پلان پی نیست.");
    };
    o.points.forEach((p,pi)=>{validPoint(p,pi);if(pi>0&&Math.hypot(p.x-o.points[pi-1].x,p.y-o.points[pi-1].y,p.z-o.points[pi-1].z)<=1e-9)throw new Error("دو نقطه متوالی مسیر میلگرد خمیده شماره "+(oi+1)+" نباید یکسان باشند.");});
    const arcs=Array.isArray(o.arcTriples)?o.arcTriples:[];
    if(arcs.length>24)throw new Error("تعداد قوس‌های مسیر میلگرد خمیده نباید از 24 بیشتر باشد.");
    const arcByStart=new Map();
    arcs.forEach((arc,ai)=>{
     if(!arc||!Number.isInteger(arc.startIndex)||arc.startIndex<0||arc.startIndex+2>=o.points.length||arcByStart.has(arc.startIndex)||!Number.isFinite(arc.sagittaMm??0.5)||(arc.sagittaMm??0.5)<=0||(arc.sagittaMm??0.5)>5)
      throw new Error("تعریف قوس شماره "+(ai+1)+" معتبر نیست؛ startIndex و sagittaMm را بازبینی کنید.");
     arcByStart.set(arc.startIndex,arc);
    });
    const arcStarts=[...arcByStart.keys()].sort((a,b)=>a-b);
    for(let ai=1;ai<arcStarts.length;ai++)if(arcStarts[ai]<arcStarts[ai-1]+2)
     throw new Error("قوس‌های مسیر نباید نقاط مشترک یا هم‌پوشان داشته باشند؛ تعریف قوس‌ها را بازبینی کنید.");
    const collisionPoints=[o.points[0]],segmentLengthsMm=[],segmentTypes=[],arcSummaries=[];
    let pathLengthMm=0,pointIndex=0;
    while(pointIndex<o.points.length-1){
     const arc=arcByStart.get(pointIndex);
     if(arc){
      const A=o.points[pointIndex],M=o.points[pointIndex+1],C=o.points[pointIndex+2];
      const sub=(u,v)=>[u.x-v.x,u.y-v.y,u.z-v.z],cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2],norm=u=>Math.hypot(...u);
      const u=sub(M,A),v=sub(C,A),n=cross(u,v),n2=dot(n,n);
      if(n2<=1e-12)throw new Error("سه نقطه قوس شماره "+(pointIndex+1)+" هم‌خط یا نامعتبر هستند.");
      const centerOffset=cross(v,n).map((x,k)=>x*dot(u,u)).map((x,k)=>x+cross(n,u)[k]*dot(v,v)).map(x=>x/(2*n2));
      const center={x:A.x+centerOffset[0],y:A.y+centerOffset[1],z:A.z+centerOffset[2]};
      const e1=sub(A,center),radius=norm(e1),normal=n.map(x=>x/Math.sqrt(n2)),e1u=e1.map(x=>x/radius),e2=cross(normal,e1u);
      const angleOf=P=>{const d=sub(P,center);let a=Math.atan2(dot(d,e2),dot(d,e1u));return a<0?a+2*Math.PI:a;};
      const midAngle=angleOf(M),endAngle=angleOf(C),sweep=endAngle>midAngle?endAngle:endAngle+2*Math.PI;
      if(!(radius>o.radiusMm/2&&sweep>1e-8&&sweep<2*Math.PI+1e-8))throw new Error("شعاع یا زاویه قوس شماره "+(pointIndex+1)+" معتبر نیست.");
      const sagitta=arc.sagittaMm??0.5,maxStep=2*Math.acos(Math.max(-1,Math.min(1,1-sagitta/radius)));
      const divisions=Math.max(2,Math.ceil(sweep/Math.max(maxStep,1e-4)));
      if(divisions>2000)throw new Error("تقسیم‌بندی قوس بیش از 2000 قطعه می‌شود؛ sagittaMm را افزایش دهید.");
      for(let k=1;k<=divisions;k++){
       const angle=sweep*k/divisions,ca=Math.cos(angle),sa=Math.sin(angle);
       const p={x:center.x+radius*(e1u[0]*ca+e2[0]*sa),y:center.y+radius*(e1u[1]*ca+e2[1]*sa),z:center.z+radius*(e1u[2]*ca+e2[2]*sa)};
       if(k===divisions){p.x=C.x;p.y=C.y;p.z=C.z;}
       validPoint(p,pointIndex+2);
       collisionPoints.push(p);
      }
      const tangentAt=(radial)=>{const tangent=cross(normal,radial),tn=norm(tangent);return tangent.map(v=>v/tn);};
      const startTangent=tangentAt(e1u),endRadial=e1u.map((v,k)=>v*Math.cos(sweep)+e2[k]*Math.sin(sweep)),endTangent=tangentAt(endRadial);
      const junctionAngle=(v,tangent)=>{const vn=norm(v);if(vn<=1e-12)return null;return Math.acos(Math.max(-1,Math.min(1,dot(v.map(x=>x/vn),tangent))))*180/Math.PI;};
      const incoming=pointIndex>0?sub(A,o.points[pointIndex-1]):null,outgoing=pointIndex+3<o.points.length?sub(o.points[pointIndex+3],C):null;
      const startTangentAngleDeg=incoming?junctionAngle(incoming,startTangent):null,endTangentAngleDeg=outgoing?junctionAngle(outgoing,endTangent):null;
      const tangentToleranceDeg=Number.isFinite(arc.tangentToleranceDeg)?arc.tangentToleranceDeg:2;
      if(tangentToleranceDeg<=0||tangentToleranceDeg>15)throw new Error("تلرانس زاویه اتصال قوس باید بزرگ‌تر از صفر و حداکثر ۱۵ درجه باشد.");
      const tangentChecks=[startTangentAngleDeg,endTangentAngleDeg].filter(v=>v!==null),tangentContinuous=tangentChecks.length>0&&tangentChecks.every(v=>v<=tangentToleranceDeg);
      if(arc.requireTangent===true&&(tangentChecks.length!==2||!tangentContinuous))throw new Error("اتصال مماسی قوس شماره "+(pointIndex+1)+" برقرار نیست؛ زاویه شکست ابتدا/انتها را اصلاح کنید.");
      const length=radius*sweep;segmentLengthsMm.push(length);segmentTypes.push("arc");pathLengthMm+=length;
      arcSummaries.push({startIndex:pointIndex,radiusMm:radius,sweepRad:sweep,sweepDeg:sweep*180/Math.PI,lengthMm:length,sagittaMm:sagitta,collisionDivisions:divisions,startTangentAngleDeg,endTangentAngleDeg,tangentToleranceDeg,tangentContinuous,checkedJunctions:tangentChecks.length});
      pointIndex+=2;
     }else{
      const P=o.points[pointIndex],Q=o.points[pointIndex+1],length=Math.hypot(Q.x-P.x,Q.y-P.y,Q.z-P.z);
      segmentLengthsMm.push(length);segmentTypes.push("line");pathLengthMm+=length;collisionPoints.push(Q);pointIndex++;
     }
    }
    o._collisionPoints=collisionPoints;
    o._pathMetrics={pathLengthMm,segmentLengthsMm,segmentTypes,arcSummaries,straightDistanceMm:Math.hypot(o.points[o.points.length-1].x-o.points[0].x,o.points[o.points.length-1].y-o.points[0].y,o.points[o.points.length-1].z-o.points[0].z),pointCount:o.points.length,collisionPointCount:collisionPoints.length};
   }else throw new Error("شکل مانع شماره "+(oi+1)+" پشتیبانی نمی‌شود؛ rectangle، cylinder یا polyline وارد کنید.");
   if(shape==="polyline"){
    if(o.barMark!==undefined&&(typeof o.barMark!=="string"||!o.barMark.trim()))throw new Error("شناسه barMark میلگرد باید متن غیرخالی باشد.");
    if(o.quantity!==undefined&&(!Number.isInteger(o.quantity)||o.quantity<=0))throw new Error("تعداد quantity میلگرد باید عدد صحیح مثبت باشد.");
    if(o.diameterMm!==undefined&&(!Number.isFinite(o.diameterMm)||o.diameterMm<=0))throw new Error("قطر اسمی diameterMm باید عددی مثبت بر حسب میلی‌متر باشد.");
    if(o.shopCutLengthMm!==undefined&&(!Number.isFinite(o.shopCutLengthMm)||o.shopCutLengthMm<=0))throw new Error("طول برش shopCutLengthMm باید عددی مثبت بر حسب میلی‌متر باشد.");
    if(o.steelGrade!==undefined&&(typeof o.steelGrade!=="string"||!o.steelGrade.trim()))throw new Error("گرید فولاد steelGrade باید متن غیرخالی باشد.");
   }
   const gap=o.clearanceMm===undefined?0:o.clearanceMm;
   if(!Number.isFinite(gap)||gap<0)throw new Error("فاصله آزاد مانع شماره "+(oi+1)+" باید عددی نامنفی باشد.");
   const hasYMin=o.yMin!==undefined,hasYMax=o.yMax!==undefined;
   if(shape!=="polyline"&&hasYMin!==hasYMax)throw new Error("برای مانع شماره "+(oi+1)+" هر دو تراز yMin و yMax باید وارد شوند.");
   if(shape!=="polyline"&&hasYMin&&(!Number.isFinite(o.yMin)||!Number.isFinite(o.yMax)||o.yMax<=o.yMin||o.yMin<0))
    throw new Error("ترازهای قائم مانع شماره "+(oi+1)+" معتبر نیست؛ yMin/yMax باید میلی‌متر، نامنفی و دارای بازه مثبت باشند.");
   return {source:o,shape,gap,is3D:shape==="polyline"||hasYMin,pathMetrics:o._pathMetrics||null};
  });
  const has3D=normalized.some(o=>o.is3D);
  const verticalReady=verticalLayerCheck&&["geometric_fit","does_not_fit"].includes(verticalLayerCheck.status);
  const conflicts=[];
  let checked2D=0,checked3D=0,planOnly=0,checked=0;
  const pointSegmentDistance2D=(px,pz,a,b)=>{
   const dx=b.x-a.x,dz=b.z-a.z,den=dx*dx+dz*dz;
   const t=den?Math.max(0,Math.min(1,((px-a.x)*dx+(pz-a.z)*dz)/den)):0;
   return Math.hypot(px-(a.x+t*dx),pz-(a.z+t*dz));
  };
  const segmentDistance3D=(p1,q1,p2,q2)=>{
   const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
   const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
   const d1=sub(q1,p1),d2=sub(q2,p2),r=sub(p1,p2),a=dot(d1,d1),e=dot(d2,d2),f=dot(d2,r);
   let x=0,y=0;
   if(a<=1e-12&&e<=1e-12)return Math.hypot(...r);
   if(a<=1e-12)y=Math.max(0,Math.min(1,f/e));
   else{
    const c=dot(d1,r);
    if(e<=1e-12)x=Math.max(0,Math.min(1,-c/a));
    else{
     const b=dot(d1,d2),den=a*e-b*b;
     if(den!==0)x=Math.max(0,Math.min(1,(b*f-c*e)/den));
     y=(b*x+f)/e;
     if(y<0){y=0;x=Math.max(0,Math.min(1,-c/a));}
     else if(y>1){y=1;x=Math.max(0,Math.min(1,(b-c)/a));}
    }
   }
   const delta=[r[0]+x*d1[0]-y*d2[0],r[1]+x*d1[1]-y*d2[1],r[2]+x*d1[2]-y*d2[2]];
   return Math.hypot(...delta);
  };
  const intersects=(bar,o,planOnlyMode)=>{
   if(o.shape==="polyline"){
    const pts=o.source._collisionPoints||o.source.points;
    // Arc paths are tessellated into chords; include the maximum sagitta in
    // the collision envelope so approximation cannot hide a near collision.
    const arcApproximationTolerance=(o.pathMetrics?.arcSummaries||[]).reduce((m,a)=>Math.max(m,a.sagittaMm||0),0);
    if(planOnlyMode){
     const r=o.source.radiusMm+bar.dia/2+o.gap+arcApproximationTolerance;
     for(let j=0;j<pts.length-1;j++){
      const a=pts[j],b=pts[j+1];
      if(bar.axis==="X"){
       if(bar.fixed>=Math.min(a.z,b.z)-r&&bar.fixed<=Math.max(a.z,b.z)+r&&bar.end>=Math.min(a.x,b.x)-r&&bar.start<=Math.max(a.x,b.x)+r)return true;
       if(pointSegmentDistance2D(bar.start,bar.fixed,a,b)<=r||pointSegmentDistance2D(bar.end,bar.fixed,a,b)<=r)return true;
      }else{
       if(bar.fixed>=Math.min(a.x,b.x)-r&&bar.fixed<=Math.max(a.x,b.x)+r&&bar.end>=Math.min(a.z,b.z)-r&&bar.start<=Math.max(a.z,b.z)+r)return true;
       if(pointSegmentDistance2D(bar.fixed,bar.start,a,b)<=r||pointSegmentDistance2D(bar.fixed,bar.end,a,b)<=r)return true;
      }
     }
     return false;
    }
    const p=bar.axis==="X"?[bar.start,bar.y,bar.fixed]:[bar.fixed,bar.y,bar.start];
    const q=bar.axis==="X"?[bar.end,bar.y,bar.fixed]:[bar.fixed,bar.y,bar.end];
    const limit=o.source.radiusMm+bar.dia/2+o.gap+arcApproximationTolerance;
    for(let j=0;j<pts.length-1;j++){
     const a=pts[j],b=pts[j+1];
     if(segmentDistance3D(p,q,[a.x,a.y,a.z],[b.x,b.y,b.z])<=limit)return true;
    }
    return false;
   }
   let plan=false;
   if(o.shape==="cylinder"){
    const along=bar.axis==="X"?o.source.centerX:o.source.centerZ;
    const perpendicular=bar.axis==="X"?o.source.centerZ:o.source.centerX;
    const nearest=Math.max(bar.start,Math.min(bar.end,along));
    const dx=nearest-along,dy=bar.fixed-perpendicular;
    const radius=o.source.radiusMm+bar.dia/2+o.gap;
    plan=dx*dx+dy*dy<=radius*radius;
   }else{
    const s=o.source;
    const x1=s.xMin-bar.dia/2-o.gap,x2=s.xMax+bar.dia/2+o.gap;
    const z1=s.zMin-bar.dia/2-o.gap,z2=s.zMax+bar.dia/2+o.gap;
    plan=bar.axis==="X"?bar.fixed>=z1&&bar.fixed<=z2&&bar.end>=x1&&bar.start<=x2:
     bar.fixed>=x1&&bar.fixed<=x2&&bar.end>=z1&&bar.start<=z2;
   }
   if(!plan)return false;
   if(!o.is3D)return true;
   const r=bar.dia/2+o.gap;
   return bar.y>=o.source.yMin-r&&bar.y<=o.source.yMax+r;
  };
  axes.forEach(a=>{
   const runX=a.barLengthAxis==="B";
   const Bmm=B*1000,Lmm=L*1000;
   const start=-(runX?Bmm:Lmm)/2+a.lengthOffset;
   const end=(runX?Bmm:Lmm)/2-a.lengthOffset;
   let positions;
   if(shortLayout&&a.name===shortLayout.axis)positions=shortLayout.regions.flatMap(r=>r.positions);
   else{
    const span=(runX?Lmm:Bmm)-2*a.distributionOffset;
    positions=Array.from({length:a.count},(_,i)=>-(runX?Lmm:Bmm)/2+a.distributionOffset+span*i/(a.count-1));
   }
   positions.forEach((fixed,index)=>{
    const barY=verticalReady?(verticalLayerCheck.bottomAxis===a.name?verticalLayerCheck.bottomCenterFromBottomMm:verticalLayerCheck.topCenterFromBottomMm):undefined;
    const bar={axis:runX?"X":"Z",fixed,start,end,y:barY,dia:a.dia};
    normalized.forEach((o,oi)=>{
     if(o.is3D&&!verticalReady){
      planOnly++;checked2D++;
      if(intersects({...bar,y:0},{...o,is3D:false},true))conflicts.push({axis:bar.axis,barIndex:index+1,obstacle:o.source.name||("مانع "+(oi+1)),obstacleType:o.source.type||"نامشخص",barCoordinateMm:fixed,clearanceMm:o.gap,dimension:"2D-only",shape:o.shape,note:"تراز لایه میلگرد مشخص نیست؛ فقط پلان بررسی شد."});
     }else{
      checked++;if(o.is3D)checked3D++;else checked2D++;
      if(intersects(bar,o,false))conflicts.push({axis:bar.axis,barIndex:index+1,obstacle:o.source.name||("مانع "+(oi+1)),obstacleType:o.source.type||o.shape,barCoordinateMm:fixed,barElevationMm:barY,clearanceMm:o.gap,dimension:o.is3D?"3D":"2D",shape:o.shape,pathLengthMm:o.pathMetrics?.pathLengthMm,straightDistanceMm:o.pathMetrics?.straightDistanceMm});
     }
    });
   });
  });
  const status=conflicts.length?"conflict":(has3D&&!verticalReady?"incomplete_3d":"clear");
  return {status,checked,checked2D,checked3D,planOnly,conflicts,geometrySummaries:normalized.filter(o=>o.pathMetrics).map(o=>({name:o.source.name||"میلگرد خمیده",barMark:o.source.barMark??null,type:o.source.type||"starter_bar",quantity:o.source.quantity??null,diameterMm:o.source.diameterMm??null,steelGrade:o.source.steelGrade??null,shopCutLengthMm:o.source.shopCutLengthMm??null,points:o.source.points.map(p=>({x:p.x,y:p.y,z:p.z})),pointCount:o.pathMetrics.pointCount,segmentLengthsMm:o.pathMetrics.segmentLengthsMm,segmentTypes:o.pathMetrics.segmentTypes,arcSummaries:o.pathMetrics.arcSummaries,collisionPointCount:o.pathMetrics.collisionPointCount,pathLengthMm:o.pathMetrics.pathLengthMm,straightDistanceMm:o.pathMetrics.straightDistanceMm,polylineExcessMm:o.pathMetrics.pathLengthMm-o.pathMetrics.straightDistanceMm})),message:conflicts.length?"برخورد میلگرد با یک یا چند مانع تشخیص داده شد.":has3D&&!verticalReady?"تراز شبکه‌ها کامل نیست؛ موانع دارای تراز قائم فقط در پلان قابل غربالگری‌اند.":"در محدوده موانع و ابعاد بررسی‌شده برخوردی تشخیص داده نشد."};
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
    const shortAxisName=B<L?"X":B>L?"Z":null;
  const shortAxis=shortAxisName?axes.find(a=>a.name===shortAxisName):null;
  const shortSide=Math.min(B,L),longSide=Math.max(B,L);
  const shortDirection=shortAxis?shortDirectionDistribution(shortSide,longSide,shortAxis.req):null;
  const shortLayout=shortAxis?shortDirectionLayout(shortAxis,coverB,coverL,B,L,shortAxisName):null;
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
  const planObstacleCheck=checkPlanObstacles(input,results,B,L,coverB,coverL,shortLayout,verticalLayerCheck,cover);
  return {axes:results,shortDirectionDistribution:shortDirection,shortDirectionLayout:shortLayout,verticalLayerCheck,planObstacleCheck};
 }
 function assessPrintReadiness(result,anchorageAudit){
  const reasons=[];
  if(!result||typeof result!=="object")return {ready:false,reasons:["نتیجه کنترل آرماتور موجود نیست."]};
  if(result.verticalLayerCheck?.status!=="geometric_fit")
   reasons.push("چیدمان قائم دو شبکه و پوشش رویی از نظر هندسی تأیید نشده است.");
  if(!Array.isArray(result.axes)||result.axes.length!==2)
   reasons.push("اطلاعات دو راستای آرماتور کامل نیست.");
  else result.axes.forEach(a=>{
   if(result.shortDirectionLayout&&result.shortDirectionLayout.axis===a.name){
    const regions=result.shortDirectionLayout.regions||[];
    if(!regions.length||regions.some(r=>!(Number.isFinite(r.provided)&&Number.isFinite(r.required)&&r.provided+1e-8>=r.required)))
     reasons.push("فولاد تأمین‌شده در یک یا چند نوار راستای "+a.name+" از مقدار ورودی موردنیاز کمتر است.");
   }else if(!(Number.isFinite(a.provided)&&Number.isFinite(a.req)&&a.provided+1e-8>=a.req)){
    reasons.push("فولاد تأمین‌شده راستای "+a.name+" از مقدار ورودی موردنیاز کمتر است.");
   }
  });
  const obstacleStatus=result.planObstacleCheck?.status;
  if(obstacleStatus==="conflict")reasons.push("تداخل میلگرد با مانع تشخیص داده شده است.");
  else if(obstacleStatus==="incomplete_3d")reasons.push("کنترل سه‌بعدی موانع ناقص است؛ تراز شبکه‌ها کامل نیست.");
  else if(obstacleStatus!=="clear")reasons.push("کنترل تداخل میلگرد با موانع باید کامل و با وضعیت clear ثبت شود؛ وضعیت فعلی: "+String(obstacleStatus||"ثبت‌نشده")+".");
  if(anchorageAudit?.status!=="verified"||anchorageAudit?.ready!==true)
   reasons.push("ممیزی مستقل مهاری/وصله با وضعیت verified در دسترس نیست؛ چاپ نقشه تا تکمیل محاسبه و تأیید مهاری/وصله مسدود است.");
  return {ready:reasons.length===0,reasons};
 }
 root.SahroudSteelFoundationRebar={calculate,assessPrintReadiness};
})(window);
