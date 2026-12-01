/* SAHROUD STEEL V3 - explicit grade-beam route validation.
 * Coordinates are metres, matching the structural geometry model.
 * This module validates only the entered layout; it does not design beam sections or reinforcement.
 */
(function(root){
 "use strict";
 const finite=Number.isFinite, EPS=1e-6;
 function calculate(model,input){
  if(!model||!Array.isArray(model.foundation?.supports))throw new Error("ابتدا مدل هندسی معتبر سوله را تولید کنید.");
  if(!input||!Array.isArray(input.paths)||!input.paths.length)throw new Error("حداقل یک مسیر شناژ باید صریحاً تعریف شود.");
  if(input.paths.length>300)throw new Error("حداکثر ۳۰۰ مسیر شناژ در هر نوبت مجاز است.");
  const supports=new Map(model.foundation.supports.map(s=>[s.nodeId,s]));
  const ids=new Set(),rows=input.paths.map((p,i)=>{
   const label="مسیر "+(i+1);
   if(!p||typeof p.id!=="string"||!p.id.trim()||ids.has(p.id.trim()))throw new Error(label+": شناسه یکتا و غیرخالی لازم است.");
   ids.add(p.id.trim());
   if(!Array.isArray(p.supportNodeIds)||p.supportNodeIds.length<2)throw new Error(label+": دست‌کم دو گره تکیه‌گاهی لازم است.");
   if(!Array.isArray(p.points)||p.points.length<2||p.points.length>100)throw new Error(label+": مسیر باید ۲ تا ۱۰۰ نقطه سه‌بعدی داشته باشد.");
   const points=p.points.map((q,j)=>{
    if(!q||![q.x,q.y,q.z].every(finite))throw new Error(label+": مختصات نقطه "+(j+1)+" معتبر نیست.");
    return {x:q.x,y:q.y,z:q.z};
   });
   const nodes=p.supportNodeIds.map(id=>{
    if(typeof id!=="string"||!supports.has(id))throw new Error(label+": گره تکیه‌گاهی "+String(id)+" در مدل فعلی وجود ندارد.");
    return supports.get(id);
   });
   const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=EPS;
   if(!near(points[0],nodes[0])||!near(points[points.length-1],nodes[nodes.length-1]))
    throw new Error(label+": ابتدا و انتهای مسیر باید دقیقاً بر مختصات گره‌های تکیه‌گاهی اول و آخر منطبق باشد.");
   let last=-1;
   nodes.forEach((n,j)=>{
    const at=points.findIndex((q,k)=>k>last&&near(q,n));
    if(at<0)throw new Error(label+": مختصات گره "+n.nodeId+" به ترتیب در مسیر وارد نشده است.");
    last=at;
   });
   let lengthM=0;
   for(let j=1;j<points.length;j++){
    const d=Math.hypot(points[j].x-points[j-1].x,points[j].y-points[j-1].y,points[j].z-points[j-1].z);
    if(!(d>EPS))throw new Error(label+": دو نقطه متوالی یکسان یا بسیار نزدیک هستند.");
    lengthM+=d;
   }
   return {id:p.id.trim(),description:typeof p.description==="string"?p.description:"",supportNodeIds:[...p.supportNodeIds],points,lengthM,segmentCount:points.length-1};
  });
  return {status:"validated_layout_only",pathCount:rows.length,totalCentrelineLengthM:rows.reduce((s,p)=>s+p.lengthM,0),paths:rows,warning:"این خروجی فقط مسیرهای واردشده را از نظر انطباق با گره‌های تکیه‌گاهی و پیوستگی هندسی کنترل می‌کند؛ طراحی شناژ، ابعاد، آرماتور، خاموت، مهاری و وصله را تأیید نمی‌کند."};
 }
 root.SahroudSteelTieBeams={calculate};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.SahroudSteelTieBeams;
})(typeof window!=="undefined"?window:globalThis);
