/* SAHROUD STEEL V3 - geometry-only 3D grade-beam stirrups.
 * Requires explicit maximum spacing, end offset and centreline bend radius.
 * Straight, horizontal-in-plan grade-beam routes only; no code approval.
 */
(function(root){
 "use strict";
 const finite=Number.isFinite, EPS=1e-7;
 function calculate(q){
  q=q||{};
  if(!Array.isArray(q.paths)||!q.paths.length)throw new Error("حداقل یک مسیر کنترل‌شده شناژ لازم است.");
  if(!q.section||!q.sectionInput)throw new Error("ابعاد و ورودی مقطع شناژ الزامی است.");
  if(!finite(q.bottomElevationM))throw new Error("تراز زیر شناژ باید صریحاً وارد شود.");
  for(const k of ["maxSpacingMm","endOffsetMm","bendRadiusMm"])
   if(!finite(q[k])||q[k]<=0)throw new Error("ورودی "+k+" باید مثبت و صریح باشد.");
  if(!root.SahroudSteelGradeBeamSection)throw new Error("موتور جانمایی مقطع شناژ بارگذاری نشده است.");
  const sec=root.SahroudSteelGradeBeamSection.calculate(q.sectionInput);
  if(!sec.geometryPass||!sec.projectMinimumsPass)throw new Error("کنترل هندسی یا حداقل‌های پروژه برای مقطع شناژ مردود است.");
  const dia=q.sectionInput.stirrupDiaMm;
  const w=sec.stirrup.centrelineWidthMm,h=sec.stirrup.centrelineHeightMm;
  const hx=w/2,yb=q.sectionInput.coverMm+dia/2,yt=q.sectionInput.heightMm-yb;
  const r=q.bendRadiusMm;
  if(r<=0||r>=Math.min(w/2,(yt-yb)/2))throw new Error("شعاع محور خم خاموت باید مثبت و کوچک‌تر از نصف بعد داخلی مقطع باشد.");
  const hookAngleDeg=q.hookAngleDeg;
  const hookExtensionMm=q.hookExtensionMm;
  if(!finite(hookAngleDeg)||![135,180].includes(hookAngleDeg))
   throw new Error("برای این جزئیات خاموت، زاویه هر دو قلاب باید بیش از ۹۰ درجه و مطابق گزینه استاندارد ۱۳۵ یا ۱۸۰ درجه، با تأیید طراح باشد.");
  if(!finite(hookExtensionMm)||hookExtensionMm<=0)
   throw new Error("طول مستقیم قلاب باید صریح و مثبت وارد شود؛ مقدار پیش‌فرض وجود ندارد.");

  if(dia<10||dia>25)
   throw new Error("جدول ۲۱-۲ آبا برای این کنترل هندسی، قطر خاموت ۱۰ تا ۲۵ میلی‌متر را پوشش می‌دهد؛ قطر خارج از این بازه نیازمند بررسی جداگانه است.");
  const minInnerBendDiameter=dia<=16?4*dia:6*dia;
  const minCentrelineBendRadius=(minInnerBendDiameter+dia)/2;
  if(r+1e-9<minCentrelineBendRadius)
   throw new Error("شعاع محور خم کمتر از حداقل آبا است؛ حداقل قطر داخلی خم "+minInnerBendDiameter+" mm و حداقل شعاع محور "+minCentrelineBendRadius+" mm برای قطر خاموت "+dia+" mm لازم است.");
  const minHookExtension=Math.max(6*dia,75);
  if(hookExtensionMm+1e-9<minHookExtension)
   throw new Error("طول مستقیم پس از خم باید حداقل "+minHookExtension+" mm (بزرگ‌ترِ ۶db و ۷۵ mm) باشد.");
  const k=Math.SQRT1_2,rad=Math.PI/180,half=hookAngleDeg/2;
  const polar=(cx,cy,angle)=>[cx+r*Math.cos(angle*rad),cy+r*Math.sin(angle*rad)];
  // Open, continuous bar path: first inward hook, three 90-degree corners,
  // second inward hook. Every bend is represented by start/mid/end points.
  const hook1Center=[-hx+6*r,yb+r];
  const hook1Start=polar(hook1Center[0],hook1Center[1],270-hookAngleDeg);
  const hook1Mid=polar(hook1Center[0],hook1Center[1],270-hookAngleDeg/2);
  const hook1End=polar(hook1Center[0],hook1Center[1],270);
  const hook1Tangent=[Math.cos((360-hookAngleDeg)*rad),Math.sin((360-hookAngleDeg)*rad)];
  const hook1Tip=[hook1Start[0]-hook1Tangent[0]*hookExtensionMm,
                  hook1Start[1]-hook1Tangent[1]*hookExtensionMm];
  const hook2Center=[-hx+r,yb+6*r];
  const hook2Start=[-hx,yb+6*r];
  const hook2Mid=polar(hook2Center[0],hook2Center[1],180+hookAngleDeg/2);
  const hook2End=polar(hook2Center[0],hook2Center[1],180+hookAngleDeg);
  const hook2Tangent=[Math.cos((270+hookAngleDeg)*rad),Math.sin((270+hookAngleDeg)*rad)];
  const hook2Tip=[hook2End[0]+hook2Tangent[0]*hookExtensionMm,
                  hook2End[1]+hook2Tangent[1]*hookExtensionMm];
  const local=[
   hook1Tip,hook1Start,hook1Mid,hook1End,
   [hx-r,yb],[hx-r+r*k,yb+r-r*k],[hx,yb+r],
   [hx,yt-r],[hx-r+r*k,yt-r+r*k],[hx-r,yt],
   [-hx+r,yt],[-hx+r-r*k,yt-r+r*k],[-hx,yt-r],
   hook2Start,hook2Mid,hook2End,hook2Tip
  ];
  const arcTriples=[
   {startIndex:1,bendRadiusMm:r,bendType:"hook",expectedSweepDeg:hookAngleDeg},
   {startIndex:4,bendRadiusMm:r,bendType:"corner",expectedSweepDeg:90},
   {startIndex:7,bendRadiusMm:r,bendType:"corner",expectedSweepDeg:90},
   {startIndex:10,bendRadiusMm:r,bendType:"corner",expectedSweepDeg:90},
   {startIndex:13,bendRadiusMm:r,bendType:"hook",expectedSweepDeg:hookAngleDeg}
  ];
  const hookTipDistance=Math.hypot(hook1Tip[0]-hook2Tip[0],hook1Tip[1]-hook2Tip[1]);
  if(hookTipDistance<dia+1)
   throw new Error("دو انتهای قلاب در هندسه انتخابی به هم نزدیک یا متداخل‌اند؛ ابعاد مقطع، شعاع یا طول قلاب را بازبینی کنید.");
  function circumcircle(A,M,C){
   const ux=M[0]-A[0],uy=M[1]-A[1],vx=C[0]-A[0],vy=C[1]-A[1];
   const d=2*(ux*vy-uy*vx);
   if(Math.abs(d)<1e-9)throw new Error("سه نقطه قوس خاموت هم‌خط هستند.");
   const u2=ux*ux+uy*uy,v2=vx*vx+vy*vy;
   const ox=(u2*vy-v2*uy)/d,oy=(ux*v2-vx*u2)/d;
   return {x:A[0]+ox,y:A[1]+oy,radius:Math.hypot(ox,oy)};
  }
  const arcDefs=arcTriples.map(a=>{
   const c=circumcircle(local[a.startIndex],local[a.startIndex+1],local[a.startIndex+2]);
   return {...a,center:c};
  });
  const arcByStart=new Map(arcDefs.map(a=>[a.startIndex,a]));
  function segmentDistance(a,b,c,d){
   const orient=(p,q,t)=>(q[0]-p[0])*(t[1]-p[1])-(q[1]-p[1])*(t[0]-p[0]);
   const o1=orient(a,b,c),o2=orient(a,b,d),o3=orient(c,d,a),o4=orient(c,d,b);
   const on=(p,q,t)=>t[0]>=Math.min(p[0],q[0])-1e-8&&t[0]<=Math.max(p[0],q[0])+1e-8&&t[1]>=Math.min(p[1],q[1])-1e-8&&t[1]<=Math.max(p[1],q[1])+1e-8;
   if((o1*o2<0&&o3*o4<0)||(Math.abs(o1)<1e-8&&on(a,b,c))||
      (Math.abs(o2)<1e-8&&on(a,b,d))||(Math.abs(o3)<1e-8&&on(c,d,a))||
      (Math.abs(o4)<1e-8&&on(c,d,b)))return 0;
   return Math.min(pointSegmentDistance(a,c,d),pointSegmentDistance(b,c,d),
                   pointSegmentDistance(c,a,b),pointSegmentDistance(d,a,b));
  }
  function sampledArc(startIndex){
   const def=arcByStart.get(startIndex),A=local[startIndex],C=local[startIndex+2];
   const start=angleAt(A,def.center),end=angleAt(C,def.center);
   const sweep=(end-start+2*Math.PI)%(2*Math.PI),samples=[];
   for(let j=0;j<=32;j++){
    const angle=start+sweep*j/32;
    samples.push([def.center.x+def.center.radius*Math.cos(angle),def.center.y+def.center.radius*Math.sin(angle)]);
   }
   return samples;
  }
  const hookOne=[local[0],...sampledArc(1)];
  const hookTwo=[...sampledArc(13),local[16]];
  let hookClearanceMm=Infinity;
  for(let i=0;i<hookOne.length-1;i++)for(let j=0;j<hookTwo.length-1;j++)
   hookClearanceMm=Math.min(hookClearanceMm,segmentDistance(hookOne[i],hookOne[i+1],hookTwo[j],hookTwo[j+1]));
  if(hookClearanceMm<dia+1)
   throw new Error("فاصله دو قلاب کمتر از قطر خاموت به‌علاوه حاشیه کنترل است؛ محل خم‌ها، شعاع یا طول قلاب را بازبینی کنید.");
  function angleAt(p,c){let a=Math.atan2(p[1]-c.y,p[0]-c.x);return a<0?a+2*Math.PI:a;}
  function pointSegmentDistance(p,a,b){
   const dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy;
   const u=den?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/den)):0;
   return Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dy);
  }
  function pointArcDistance(p,a,m,c){
   const def=circumcircle(a,m,c),start=angleAt(a,def),mid=angleAt(m,def),end=angleAt(c,def);
   const mod=x=>(x+2*Math.PI)%(2*Math.PI);
   const sweep=mod(end-start),midSweep=mod(mid-start),candidate=mod(angleAt(p,def)-start);
   if(midSweep<=sweep+1e-8&&candidate<=sweep+1e-8)
    return Math.abs(Math.hypot(p[0]-def.x,p[1]-def.y)-def.radius);
   return Math.min(Math.hypot(p[0]-a[0],p[1]-a[1]),Math.hypot(p[0]-c[0],p[1]-c[1]));
  }
  function inside(point){
   const cx=Math.max(-hx+r,Math.min(hx-r,point[0]));
   const cy=Math.max(yb+r,Math.min(yt-r,point[1]));
   return Math.hypot(point[0]-cx,point[1]-cy)<=r+0.5;
  }
  if(!inside(local[0])||!inside(local[16]))
   throw new Error("طول مستقیم قلاب از فضای داخلی خاموت خارج می‌شود؛ طول دنباله یا هندسه قلاب را اصلاح کنید.");
  function clearanceToHoop(point){
   let min=Infinity;
   for(let i=0;i<local.length-1;){
    const arc=arcByStart.get(i);
    const d=arc?pointArcDistance(point,local[i],local[i+1],local[i+2]):pointSegmentDistance(point,local[i],local[i+1]);
    min=Math.min(min,d);i+=arc?2:1;
   }
   return min;
  }
  const clearanceChecks=[];
  for(const [rowName,row] of [["بالا",sec.rows.top],["پایین",sec.rows.bottom]]){
   for(const pos of row.positions){
    const point=[pos.x,pos.y],required=dia/2+row.diameterMm/2;
    const distance=clearanceToHoop(point),clearance=distance-required;
    const isInside=inside(point);
    clearanceChecks.push({row:rowName,mark:pos.mark,clearanceMm:clearance,insideHoop:isInside,pass:isInside&&clearance>=-0.5});
    if(!isInside||clearance< -0.5)
     throw new Error("تداخل هندسی میلگرد طولی "+pos.mark+" با مسیر خاموت یا قرارگیری خارج از حلقه خاموت؛ شعاع خم و آرایش مقطع را بازبینی کنید.");
   }
  }
  const bars=[],routes=[],marks=new Set();
  q.paths.forEach((p,pi)=>{
   if(!p||typeof p.id!=="string"||!p.id.trim()||!Array.isArray(p.points)||p.points.length<2)
    throw new Error("مسیر شناژ شماره "+(pi+1)+" معتبر نیست.");
   const pts=p.points.map((v,i)=>{
    if(!v||![v.x,v.y,v.z].every(finite))throw new Error("مختصات مسیر "+p.id+" نامعتبر است.");
    return {x:v.x,y:v.y,z:v.z};
   });
   const a=pts[0],b=pts[pts.length-1],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
   if(!(len>EPS))throw new Error("طول مسیر شناژ باید مثبت باشد.");
   const tx=dx/len,tz=dz/len,nx=-tz,nz=tx;
   if(pts.some(v=>Math.abs(v.y-a.y)>EPS))throw new Error("مسیر شناژ شیب قائم دارد؛ در این نسخه پشتیبانی نمی‌شود.");
   for(let i=1;i<pts.length-1;i++){
    const vx=pts[i].x-a.x,vz=pts[i].z-a.z;
    if(Math.abs(vx*tz-vz*tx)>EPS*Math.max(1,len)||vx*tx< -EPS||vx*tx>len+EPS)
     throw new Error("مسیر شناژ شکست یا گوشه دارد؛ خاموت‌گذاری خودکار در گوشه‌ها هنوز پشتیبانی نمی‌شود.");
   }
   const actual=pts.reduce((s,v,i)=>i?s+Math.hypot(v.x-pts[i-1].x,v.y-pts[i-1].y,v.z-pts[i-1].z):0,0);
   if(Math.abs(actual-len)>EPS*Math.max(1,len))throw new Error("طول مسیر با خط مستقیم سازگار نیست.");
   const usable=actual*1000-2*q.endOffsetMm;
   if(usable<0)throw new Error("فاصله انتهایی خاموت‌ها از طول مسیر بیشتر است.");
   const intervals=Math.max(1,Math.ceil(usable/q.maxSpacingMm));
   const count=intervals+1,actualSpacing=usable/intervals;
   if(count>2000)throw new Error("تعداد خاموت مسیر از سقف ۲۰۰۰ عدد بیشتر است؛ فاصله/طول مسیر را بررسی کنید.");
   for(let i=0;i<count;i++){
    const station=(q.endOffsetMm+i*actualSpacing)/1000;
    const mark="GB-"+p.id+"-ST-"+String(i+1).padStart(3,"0");
    if(marks.has(mark))throw new Error("شناسه تکراری خاموت: "+mark);
    marks.add(mark);
    const points=local.map(([x,y])=>({
     x:(a.x+tx*station)*1000+nx*x,
     y:q.bottomElevationM*1000+y,
     z:(a.z+tz*station)*1000+nz*x
    }));
    bars.push({mark,description:"خاموت باز پیوسته شناژ "+p.id+"؛ سه خم گوشه ۹۰ درجه و دو قلاب داخلی "+hookAngleDeg+" درجه با دنباله مستقیم "+hookExtensionMm+" mm؛ شعاع مشترک",diameterMm:dia,quantity:1,points,arcTriples});
   }
   routes.push({id:p.id,lengthM:actual,stirrupCount:count,maximumSpacingMm:q.maxSpacingMm,actualSpacingMm:actualSpacing,endOffsetMm:q.endOffsetMm});
  });
  const hookArrangement={
   type:"separated_open_ends",
   firstTip:{x:hook1Tip[0],y:hook1Tip[1]},
   secondTip:{x:hook2Tip[0],y:hook2Tip[1]},
   tipCentrelineDistanceMm:hookTipDistance,
   minimumPhysicalClearanceMm:dia+1,
   hooksOverlap:false,
   closureVerified:false,
   note:"این مدل دو انتهای بازِ جدا از هم دارد؛ هم‌پوشانی قلاب‌ها یا بسته‌شدن مربع را تأیید نمی‌کند."
  };
  return {status:"geometry_only",bars,routes,totalStirrups:bars.length,clearanceChecks,hookClearanceMm,hookArrangement,hookDetailing:{standardAnglesDeg:[90,135,180],selectedAngleDeg:hookAngleDeg,minInnerBendDiameterMm:minInnerBendDiameter,minCentrelineBendRadiusMm:minCentrelineBendRadius,providedCentrelineBendRadiusMm:r,minHookExtensionMm:minHookExtension,providedHookExtensionMm:hookExtensionMm,abaClause:"آبا ۱۴۰۰، جدول ۲۱-۲ و بند ۲۱-۲-۴-۴"},warning:"این خروجی هندسه بازِ یک میلگرد پیوسته با سه خم گوشه ۹۰ درجه، دو قوس قلاب "+hookAngleDeg+" درجه و دو دنباله مستقیم "+hookExtensionMm+" mm را نشان می‌دهد. شعاع محور خم با حداقل قطر داخلی جدول ۲۱-۲ آبا و طول مستقیم قلاب با بزرگ‌ترِ ۶db و ۷۵ mm کنترل هندسی شده است. این کنترل به‌تنهایی مهار کامل خاموت، الزامات ویژه فصل ۲۰، پیچش و تأیید نقشه اجرایی را اثبات نمی‌کند؛ خروجی مجوز اجرا نیست."};
 }
 root.SahroudSteelGradeBeamStirrups={calculate};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.SahroudSteelGradeBeamStirrups;
})(typeof window!=="undefined"?window:globalThis);
