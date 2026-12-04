/* SAHROUD STEEL V3 - foundation bar bending schedule geometry.
 * Geometry-only BBS: no code-prescribed anchorage, lap, hook, or bend-radius rules.
 * All dimensions are mm; supply the approved bar-centreline radius explicitly.
 */
(function(root){
 "use strict";
 const finite=v=>Number.isFinite(v);
 const sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const norm=a=>Math.hypot(...a);
 function arcLength(A,M,C,radiusMm){
  const u=sub(M,A),v=sub(C,A),n=cross(u,v),n2=dot(n,n);
  if(n2<=1e-12)throw new Error("سه نقطه قوس خم هم‌خط یا نامعتبر هستند.");
  const offset=cross(v,n).map(x=>x*dot(u,u)).map((x,i)=>x+cross(n,u)[i]*dot(v,v)).map(x=>x/(2*n2));
  const center=A.map((x,i)=>x+offset[i]),e1=sub(A,center),r=norm(e1);
  if(!finite(r)||Math.abs(r-radiusMm)>Math.max(0.5,radiusMm*0.02))
   throw new Error("شعاع قوس حاصل از هندسه با bendRadiusMm اعلام‌شده سازگار نیست.");
  const normal=n.map(x=>x/Math.sqrt(n2)),e1u=e1.map(x=>x/r),e2=cross(normal,e1u);
  const angle=P=>{const d=sub(P,center);let a=Math.atan2(dot(d,e2),dot(d,e1u));return a<0?a+2*Math.PI:a;};
  const am=angle(M),ac=angle(C),sweep=ac>am?ac:ac+2*Math.PI;
  if(!(sweep>1e-8&&sweep<2*Math.PI-1e-8))throw new Error("زاویه قوس خم معتبر نیست.");
  return {lengthMm:radiusMm*sweep,sweepDeg:sweep*180/Math.PI};
 }
 function calculate(input){
  if(!input||!Array.isArray(input.bars)||!input.bars.length)throw new Error("فهرست میلگردهای BBS وارد نشده است.");
  if(input.bars.length>500)throw new Error("حداکثر 500 ردیف میلگرد در هر محاسبه مجاز است.");
  const rows=input.bars.map((b,i)=>{
   const label="ردیف "+(i+1);
   if(!b||typeof b.mark!=="string"||!b.mark.trim())throw new Error(label+": شناسه barMark الزامی است.");
   if(!Number.isInteger(b.quantity)||b.quantity<1)throw new Error(label+": تعداد باید عدد صحیح مثبت باشد.");
   if(!finite(b.diameterMm)||b.diameterMm<6||b.diameterMm>50)throw new Error(label+": قطر باید بین 6 تا 50 میلی‌متر باشد.");
   if(!Array.isArray(b.points)||b.points.length<2||b.points.length>100)throw new Error(label+": مسیر باید 2 تا 100 نقطه داشته باشد.");
   const pts=b.points.map((p,j)=>{
    if(!p||![p.x,p.y,p.z].every(finite))throw new Error(label+": مختصات نقطه "+(j+1)+" معتبر نیست.");
    return [p.x,p.y,p.z];
   });
   const arcs=Array.isArray(b.arcTriples)?b.arcTriples:[];
   const byStart=new Map();
   arcs.forEach((a,j)=>{
    if(!a||!Number.isInteger(a.startIndex)||a.startIndex<0||a.startIndex+2>=pts.length||byStart.has(a.startIndex))
     throw new Error(label+": تعریف قوس "+(j+1)+" معتبر نیست.");
    byStart.set(a.startIndex,a);
   });
   let path=0,index=0,bends=0;
   while(index<pts.length-1){
    const arc=byStart.get(index);
    if(arc){
     if(!finite(arc.bendRadiusMm)||arc.bendRadiusMm<=0)throw new Error(label+": شعاع محور خم باید مثبت باشد.");
     const measured=arcLength(pts[index],pts[index+1],pts[index+2],arc.bendRadiusMm);
     if(arc.expectedSweepDeg!==undefined&&
        (!finite(arc.expectedSweepDeg)||Math.abs(measured.sweepDeg-arc.expectedSweepDeg)>1))
      throw new Error(label+": زاویه قوس اندازه‌گیری‌شده با زاویه خم مورد انتظار سازگار نیست.");
     path+=measured.lengthMm;
     index+=2;bends++;
    }else{
     const d=norm(sub(pts[index+1],pts[index]));
     if(d<=1e-9)throw new Error(label+": دو نقطه متوالی یکسان هستند.");
     path+=d;index++;
    }
   }
   const hook=b.hookExtensionMm===undefined?0:b.hookExtensionMm;
   const lap=b.lapLengthMm===undefined?0:b.lapLengthMm;
   if(!finite(hook)||hook<0||!finite(lap)||lap<0)throw new Error(label+": طول افزوده قلاب/وصله باید نامنفی باشد.");
   const cut=path+hook+lap;
   const unitWeight=b.diameterMm*b.diameterMm/162;
   return {barMark:b.mark.trim(),description:b.description||"",diameterMm:b.diameterMm,quantity:b.quantity,bendCount:bends,centrelinePathMm:path,hookExtensionMm:hook,lapLengthMm:lap,cutLengthMm:cut,cutLengthM:cut/1000,totalLengthM:cut*b.quantity/1000,unitWeightKgM:unitWeight,totalWeightKg:cut*b.quantity/1000*unitWeight};
  });
  const totalWeightKg=rows.reduce((s,r)=>s+r.totalWeightKg,0);
  return {status:"geometry_only",units:"mm, m, kg",rows,totalBars:rows.reduce((s,r)=>s+r.quantity,0),totalWeightKg,warning:"طول قوس بر اساس مسیر محور میلگرد و شعاع خم ورودی محاسبه شده است. طول مهاری، وصله و قلاب باید پس از تعیین ضوابط آیین‌نامه‌ای و جزئیات اتصال تأیید شوند؛ این ماژول به‌تنهایی تأیید سازه‌ای صادر نمی‌کند."};
 }
 root.SahroudSteelFoundationBBS={calculate};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.SahroudSteelFoundationBBS;
})(typeof window!=="undefined"?window:globalThis);
