/* SAHROUD STEEL V3 - straight grade-beam longitudinal bars to 3D BBS paths.
 * Route coordinates are metres (model X/Y/Z); section coordinates are mm.
 * Only straight, level-in-plan routes are accepted in this first safe release.
 * This is geometry/BBS preparation only, never structural or code approval.
 */
(function(root){
 "use strict";
 const finite=Number.isFinite, EPS=1e-7;
 function calculate(input){
  const q=input||{};
  if(!Array.isArray(q.paths)||!q.paths.length)throw new Error("حداقل یک مسیر کنترل‌شده شناژ لازم است.");
  if(!q.section||!q.sectionInput)throw new Error("مقطع و آرایش هندسی شناژ لازم است.");
  if(!finite(q.bottomElevationM))throw new Error("تراز زیر شناژ باید صریحاً بر حسب متر وارد شود.");
  if(!root.SahroudSteelGradeBeamSection)throw new Error("موتور جانمایی مقطع شناژ بارگذاری نشده است.");
  const sec=root.SahroudSteelGradeBeamSection.calculate(q.sectionInput);
  if(!sec.geometryPass)throw new Error("جانمایی هندسی میلگردهای مقطع شناژ مردود است.");
  if(!sec.projectMinimumsPass)throw new Error("حداقل‌های تعریف‌شده پروژه برای مقطع/آرماتور شناژ رعایت نشده است.");
  if(Math.abs(q.section.widthMm-q.sectionInput.widthMm)>EPS||Math.abs(q.section.heightMm-q.sectionInput.heightMm)>EPS)
   throw new Error("ابعاد مقطع با ورودی جانمایی مقطع یکسان نیست.");
  const marks=new Set(),bars=[],routes=[];
  q.paths.forEach((p,pi)=>{
   if(!p||typeof p.id!=="string"||!p.id.trim()||!Array.isArray(p.points)||p.points.length<2)
    throw new Error("مسیر شناژ شماره "+(pi+1)+" معتبر نیست.");
   const pts=p.points.map((v,i)=>{
    if(!v||![v.x,v.y,v.z].every(finite))throw new Error("مختصات مسیر "+p.id+" در نقطه "+(i+1)+" نامعتبر است.");
    return {x:v.x,y:v.y,z:v.z};
   });
   const a=pts[0],b=pts[pts.length-1],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
   if(!(len>EPS))throw new Error("طول افقی مسیر "+p.id+" باید مثبت باشد.");
   const tx=dx/len,tz=dz/len,nx=-tz,nz=tx;
   if(pts.some(v=>Math.abs(v.y-a.y)>EPS))throw new Error("مسیر "+p.id+" تراز قائم یکنواخت ندارد؛ شیب قائم فعلاً پشتیبانی نمی‌شود.");
   for(let i=1;i<pts.length-1;i++){
    const vx=pts[i].x-a.x,vz=pts[i].z-a.z;
    if(Math.abs(vx*tz-vz*tx)>EPS*Math.max(1,len)||vx*tx+vz*tz< -EPS||vx*tx+vz*tz>len+EPS)
     throw new Error("مسیر "+p.id+" دارای شکست/گوشه است؛ در این نسخه فقط مسیر مستقیم و هم‌راستا مجاز است.");
   }
   const actualLength=pts.reduce((sum,v,i)=>i?sum+Math.hypot(v.x-pts[i-1].x,v.y-pts[i-1].y,v.z-pts[i-1].z):0,0);
   const lengthDifference=Math.abs(actualLength-len);
   if(lengthDifference>EPS*Math.max(1,len))throw new Error("طول مسیر "+p.id+" با مسیر مستقیم افقی سازگار نیست.");
   const sectionRows=[["T",sec.rows.top],["B",sec.rows.bottom]];
   sectionRows.forEach(([rowCode,row])=>row.positions.forEach(pos=>{
    const mark="GB-"+p.id+"-"+rowCode+"-"+String(pos.mark.split("-").pop()).padStart(2,"0");
    if(marks.has(mark))throw new Error("شناسه تکراری میلگرد شناژ: "+mark);
    marks.add(mark);
    const points=pts.map(v=>({
     x:v.x*1000+nx*pos.x,
     y:q.bottomElevationM*1000+pos.y,
     z:v.z*1000+nz*pos.x
    }));
    bars.push({mark,description:"میلگرد طولی شناژ "+p.id+"، ردیف "+(rowCode==="T"?"بالا":"پایین")+"؛ مسیر مستقیم سه‌بعدی از محور مسیر و مختصات مقطع",diameterMm:row.diameterMm,quantity:1,points});
   }));
   routes.push({id:p.id,lengthM:actualLength,barCount:sec.rows.top.count+sec.rows.bottom.count});
  });
  return {status:"geometry_only",bars,routes,totalBars:bars.length,section:sec,
   warning:"فقط مسیر مستقیم و افقی شناژ با مختصات صریح و جانمایی هندسی مقطع به BBS تبدیل شد. گوشه‌ها، خاموت‌ها، وصله، مهاری، قلاب، برش، خمش، مقاومت و ضوابط آیین‌نامه‌ای کنترل نشده‌اند؛ این خروجی نقشه اجرایی یا مجوز اجرا نیست."};
 }
 root.SahroudSteelGradeBeamBars={calculate};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.SahroudSteelGradeBeamBars;
})(typeof window!=="undefined"?window:globalThis);
