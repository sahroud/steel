(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.SahroudMemberStabilityInput=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const SCHEMA="SAHROUD-V3-MEMBER-STABILITY-1.0";
 const blank=()=>({
  compression:{applicable:null,effectiveLengthY_m:"",effectiveLengthZ_m:"",restraintVerified:false,endConditionSource:"",restraintSource:"",applicabilityRationale:"",applicabilitySource:""},
  lateralTorsional:{applicable:null,unbracedLength_m:"",restraintVerified:false,restraintSource:"",applicabilityRationale:"",applicabilitySource:""},
  torsional:{applicable:null,unbracedLength_m:"",restraintVerified:false,restraintSource:"",applicabilityRationale:"",applicabilitySource:""}
 });
 function idsOf(model){
  if(!model||!Array.isArray(model.members)||!model.members.length)throw new Error("مدل دارای اعضای معتبر برای ساخت قالب پایداری نیست.");
  const ids=model.members.map(m=>String(m&&m.id!==undefined?m.id:"").trim());
  if(ids.some(id=>!id)||new Set(ids).size!==ids.length)throw new Error("شناسه اعضا برای ساخت قالب پایداری خالی یا تکراری است.");
  return ids;
 }
 function createTemplate(model){
  const members={};idsOf(model).forEach(id=>{members[id]=blank();});
  return {schema:SCHEMA,members};
 }
 function attach(model,payload){
  const ids=idsOf(model);
  if(!payload||payload.schema!==SCHEMA||!payload.members||typeof payload.members!=="object"||Array.isArray(payload.members))
   throw new Error("قالب ورودی پایداری نامعتبر یا فاقد نسخه schema است.");
  const expected=new Set(ids),unknown=Object.keys(payload.members).filter(id=>!expected.has(id));
  if(unknown.length)throw new Error("شناسه عضو خارج از مدل فعلی: "+unknown.join("، "));
  return {...model,members:model.members.map(member=>({...member,stability:Object.prototype.hasOwnProperty.call(payload.members,String(member.id))?payload.members[String(member.id)]:undefined}))};
 }
 return {SCHEMA,createTemplate,attach};
});
