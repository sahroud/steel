/* SAHROUD STEEL V3 - crane wheel action adapter.
 * Converts explicitly supplied per-wheel actions to global nodal loads (N,N.m).
 * No wheel reactions or load sharing are inferred. Requires a pre-meshed,
 * explicitly identified runway beam with wheel nodes exactly at action stations.
 */
(function(root){
 "use strict";
 const finite=(v,label)=>{if(v===undefined||v===null||String(v).trim()===""||!Number.isFinite(Number(v)))throw Error(label+" باید عدد متناهی باشد.");return Number(v);};
 function buildCases(model,actions,meta){
  if(!model||!Array.isArray(model.nodes)||!Array.isArray(model.members))throw Error("مدل سازه معتبر نیست.");
  if(!Array.isArray(actions)||!actions.length)throw Error("جدول نیروهای هر چرخ باید وارد شود.");
  if(!meta||!String(meta.sourceReference||"").trim()||!String(meta.edition||"").trim())throw Error("منبع و ویرایش مدارک سازنده الزامی است.");
  const nodes=new Map(model.nodes.map(n=>[String(n.id),n]));
  const members=new Map(model.members.map(m=>[String(m.id),m]));
  const groups=new Map();
  const seen=new Set();
  for(const [i,a] of actions.entries()){
   const label="ردیف "+(i+1);
   const caseId=String(a.caseId||"").trim(),wheelId=String(a.wheelId||"").trim();
   if(!caseId||!wheelId)throw Error(label+": شناسه حالت بار و چرخ الزامی است.");
   const key=caseId+"|"+wheelId;
   if(seen.has(key))throw Error(label+": چرخ تکراری در یک حالت بار ثبت شده است.");
   seen.add(key);
   const node=nodes.get(String(a.nodeId||"")),member=members.get(String(a.memberId||""));
   if(!node)throw Error(label+": گره محل چرخ در مدل وجود ندارد.");
   if(!member)throw Error(label+": تیر حمال معرفی‌شده در مدل وجود ندارد.");
   if(member.sectionKey!=="craneRunwayBeam")throw Error(label+": عضو انتخابی با شناسه craneRunwayBeam مشخص نشده است.");
   if(![member.start,member.end].map(String).includes(String(node.id)))throw Error(label+": گره چرخ باید دقیقاً یکی از گره‌های عضو حمال باشد؛ درون‌یابی بار مجاز نیست.");
   if(String(a.railId||"").trim()==="")throw Error(label+": شناسه ریل الزامی است.");
   const vertical=finite(a.vertical_kN,label+" نیروی قائم");
   if(vertical<0)throw Error(label+": مقدار نیروی قائم باید قدرمطلق واکنش رو به پایین و نامنفی باشد؛ جهت آن در محور Y به‌صورت منفی اعمال می‌شود.");
   const longitudinal=finite(a.longitudinal_kN??0,label+" نیروی طولی");
   const transverse=finite(a.transverse_kN??0,label+" نیروی عرضی");
   const force=[transverse*1000,-vertical*1000,longitudinal*1000,0,0,0];
   if(force.every(v=>v===0))throw Error(label+": هر سه مؤلفه نیرو صفر هستند.");
   if(!groups.has(caseId))groups.set(caseId,{caseId,nodalLoads:[],actions:[],sourceReference:String(meta.sourceReference).trim(),edition:String(meta.edition).trim(),status:"input_complete_unverified"});
   const g=groups.get(caseId);
   g.nodalLoads.push({nodeId:node.id,values:force,wheelId,railId:String(a.railId),memberId:member.id});
   g.actions.push({wheelId,railId:String(a.railId),memberId:member.id,nodeId:node.id,vertical_kN:vertical,longitudinal_kN:longitudinal,transverse_kN:transverse});
  }
  return {cases:Object.fromEntries([...groups.entries()].map(([id,g])=>[id,{...g,totalVertical_kN:g.actions.reduce((s,a)=>s+a.vertical_kN,0),totalLongitudinal_kN:g.actions.reduce((s,a)=>s+a.longitudinal_kN,0),totalTransverse_kN:g.actions.reduce((s,a)=>s+a.transverse_kN,0)}])),scope:"فقط نیروهای صریح هر چرخ در گره‌های دقیقاً منطبق با شبکه تیر حمال به بار گره‌ای جهانی حل‌گر تبدیل شده‌اند. هیچ توزیع بار بین چرخ‌ها، واکنش چرخ، ضریب دینامیکی یا ترکیب بار استنتاج نشده است؛ مدل ریل/تیر حمال و اتصالات آن باید جداگانه اعتبارسنجی شود."};
 }
 root.SahroudCraneWheelActions={buildCases};
 if(typeof module!=="undefined"&&module.exports)module.exports={buildCases};
})(typeof window!=="undefined"?window:globalThis);
