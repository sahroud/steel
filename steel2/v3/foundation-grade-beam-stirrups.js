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
  return {status:"geometry_only",bars,routes,totalStirrups:bars.length,warning:"این خروجی فقط حلقه بسته هندسی خاموت با شعاع محور خم ورودی و فاصله حداکثر اعلام‌شده است. قلاب‌های انتهایی، طول قلاب، وصله، ضوابط لرزه‌ای/برشی، حداقل و حداکثر فاصله آیین‌نامه‌ای، گوشه‌ها و تغییر تراز مسیر کنترل نشده‌اند. فاصله انتخابی ورودی کاربر است و تأیید آیین‌نامه‌ای محسوب نمی‌شود؛ خروجی نقشه اجرایی یا مجوز اجرا نیست."};
 }
 root.SahroudSteelGradeBeamStirrups={calculate};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.SahroudSteelGradeBeamStirrups;
})(typeof window!=="undefined"?window:globalThis);
