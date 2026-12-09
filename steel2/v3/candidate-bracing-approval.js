(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.SahroudCandidateBracingApproval=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const SCHEMA="SAHROUD-V3-CANDIDATE-BRACING-APPROVAL-1.0";
 function candidateIds(model){
  if(!model||!Array.isArray(model.members))throw new Error("مدل هندسی اعضا برای بررسی تأیید مهاربندها معتبر نیست.");
  const ids=model.members.filter(m=>m?.candidate===true).map(m=>String(m.id??"").trim());
  if(ids.some(x=>!x)||new Set(ids).size!==ids.length)throw new Error("شناسه مهاربندهای پیشنهادی خالی یا تکراری است.");
  return ids;
 }
 function createTemplate(model){
  const ids=candidateIds(model),members={};
  ids.forEach(id=>members[id]={approved:false,source:""});
  return {schema:SCHEMA,members};
 }
 function attach(model,payload){
  const ids=candidateIds(model),allowed=new Set(ids);
  if(payload==null||payload==="")payload=createTemplate(model);
  if(!payload||payload.schema!==SCHEMA||!payload.members||typeof payload.members!=="object"||Array.isArray(payload.members))
   throw new Error("ساختار یا نسخه قالب تأیید مهاربندها معتبر نیست.");
  const unknown=Object.keys(payload.members).filter(id=>!allowed.has(id));
  if(unknown.length)throw new Error("شناسه مهاربند خارج از مدل فعلی است: "+unknown.join("، "));
  const approvals={};
  ids.forEach(id=>{
   const item=payload.members[id]||{approved:false,source:""};
   if(typeof item.approved!=="boolean")throw new Error("وضعیت تأیید مهاربند "+id+" باید صریحاً true یا false باشد.");
   const source=String(item.source||"").trim();
   if(item.approved&&!source)throw new Error("تأیید مهاربند "+id+" بدون مرجع مستند پذیرفته نیست.");
   approvals[id]={approved:item.approved,source};
  });
  return {...model,members:model.members.map(member=>{
   if(member?.candidate!==true)return {...member};
   const a=approvals[String(member.id)];
   return {...member,candidateApproved:a.approved,candidateApprovalSource:a.source};
  })};
 }
 return {SCHEMA,createTemplate,attach};
});
