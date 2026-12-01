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
  const k=Math.SQRT1_2;
  const local=[
   [hx-r,yb],[hx-r+r*k,yb+r-r*k],[hx,yb+r],
   [hx,yt-r],[hx-r+r*k,yt-r+r*k],[hx-r,yt],
   [-hx+r,yt],[-hx+r-r*k,yt-r+r*k],[-hx,yt-r],
   [-hx,yb+r],[-hx+r-r*k,yb+r-r*k],[-hx+r,yb]
  ];
  const arcTriples=[0,3,6,9].map(startIndex=>({startIndex,bendRadiusMm:r}));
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
  function angleAt(p,c){let a=Math.atan2(p[1]-c.y,p[0]-c.x);return a<0?a+2*Math.PI:a;}
  function pointSegmentDistance(p,a,b){
   const dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy;
   const u=den?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/den)):0;
   return Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dy);
  }
  function pointArcDistance(p,a,m,c){
   const def=circumcircle(a,m,c),start=angleAt(a,[def.x,def.y]),mid=angleAt(m,[def.x,def.y]),end=angleAt(c,[def.x,def.y]);
   const mod=x=>(x+2*Math.PI)%(2*Math.PI);
   const sweep=mod(end-start),midSweep=mod(mid-start),candidate=mod(angleAt(p,[def.x,def.y])-start);
   if(midSweep<=sweep+1e-8&&candidate<=sweep+1e-8)
    return Math.abs(Math.hypot(p[0]-def.x,p[1]-def.y)-def.radius);
   return Math.min(Math.hypot(p[0]-a[0],p[1]-a[1]),Math.hypot(p[0]-c[0],p[1]-c[1]));
  }
  const boundary=[];
  for(let i=0;i<local.length-1;){
   const arc=arcByStart.get(i);
   if(arc){
    const A=local[i],M=local[i+1],C=local[i+2],def=arc.center;
    const start=angleAt(A,[def.x,def.y]),end=angleAt(C,[def.x,def.y]);
    const mod=x=>(x+2*Math.PI)%(2*Math.PI),sweep=mod(end-start);
    for(let k=0;k<=12;k++){const a=start+sweep*k/12;boundary.push([def.x+def.radius*Math.cos(a),def.y+def.radius*Math.sin(a)]);}
    i+=2;
   }else{boundary.push(local[i]);i++;}
  }
  function inside(point){
   let hit=false;
   for(let i=0,j=boundary.length-1;i<boundary.length;j=i++){
    const a=boundary[i],b=boundary[j];
    if(((a[1]>point[1])!==(b[1]>point[1]))&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;
   }
   return hit;
  }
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
    const points=local.concat([local[0]]).map(([x,y])=>({
     x:(a.x+tx*station)*1000+nx*x,
     y:q.bottomElevationM*1000+y,
     z:(a.z+tz*station)*1000+nz*x
    }));
    bars.push({mark,description:"خاموت بسته هندسی شناژ "+p.id+"؛ جایگاه "+(i+1)+" از "+count+"؛ قوس‌های محور با شعاع ورودی",diameterMm:dia,quantity:1,points,arcTriples});
   }
   routes.push({id:p.id,lengthM:actual,stirrupCount:count,maximumSpacingMm:q.maxSpacingMm,actualSpacingMm:actualSpacing,endOffsetMm:q.endOffsetMm});
  });
  return {status:"geometry_only",bars,routes,totalStirrups:bars.length,clearanceChecks,warning:"این خروجی فقط حلقه بسته هندسی خاموت با شعاع محور خم ورودی و فاصله حداکثر اعلام‌شده است. موقعیت میلگردهای طولی در برابر حلقه خاموت از نظر قرارگیری داخل حلقه و فاصله هندسی کنترل شده است. قلاب‌های انتهایی، طول قلاب، وصله، ضوابط لرزه‌ای/برشی، حداقل و حداکثر فاصله آیین‌نامه‌ای، گوشه‌ها و تغییر تراز مسیر کنترل نشده‌اند. فاصله انتخابی ورودی کاربر است و تأیید آیین‌نامه‌ای محسوب نمی‌شود؛ خروجی نقشه اجرایی یا مجوز اجرا نیست."};
 }
 root.SahroudSteelGradeBeamStirrups={calculate};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.SahroudSteelGradeBeamStirrups;
})(typeof window!=="undefined"?window:globalThis);
