/* SAHROUD STEEL V3 — code equation provenance registry.
 * Metadata gate only. It contains no structural resistance equations.
 */
(function(root){
 "use strict";
 const STATUSES=["UNVERIFIED","REVIEWED","TESTED","APPROVED_FOR_IMPLEMENTATION"];
 const REQUIRED=["codeId","codeEdition","publicationYear","sourceDocumentId","clauseId","equationId","page","verificationStatus"];
 function clean(value){return typeof value==="string"&&value.trim().length>0;}
 function validateRecord(record){
  const issues=[];
  if(!record||typeof record!=="object"||Array.isArray(record))return {valid:false,issues:["رکورد رابطه آیین‌نامه‌ای باید شیء معتبر باشد."]};
  REQUIRED.forEach(key=>{if(record[key]===undefined||record[key]===null||record[key]==="")issues.push("فیلد اجباری "+key+" ثبت نشده است.");});
  if(!STATUSES.includes(record.verificationStatus))issues.push("وضعیت بررسی رابطه آیین‌نامه‌ای معتبر نیست.");
  if(record.publicationYear!==undefined&&(!Number.isInteger(Number(record.publicationYear))||Number(record.publicationYear)<1200))issues.push("سال انتشار منبع معتبر نیست.");
  if(record.page!==undefined&&(!Number.isInteger(Number(record.page))||Number(record.page)<1))issues.push("شماره صفحه منبع باید عدد صحیح مثبت باشد.");
  if(record.verificationStatus==="APPROVED_FOR_IMPLEMENTATION"){
   ["primarySourceVerified","independentReview","implementationId","reviewer","reviewDate"].forEach(key=>{
    if(record[key]!==true&&!clean(record[key]))issues.push("مدرک تأیید نهایی "+key+" ثبت نشده است.");
   });
  }
  return {valid:issues.length===0,issues};
 }
 function isExecutable(record){
  const v=validateRecord(record);
  return v.valid&&record.verificationStatus==="APPROVED_FOR_IMPLEMENTATION"&&
   record.primarySourceVerified===true&&record.independentReview===true&&
   clean(record.implementationId)&&clean(record.reviewer)&&clean(record.reviewDate);
 }
 function assertExecutable(record){
  if(!isExecutable(record))throw new Error("اجرای کنترل ظرفیت مسدود است: منبع اولیه، بازبینی مستقل و مجوز پیاده‌سازی رابطه آیین‌نامه‌ای کامل/تأیید نشده است.");
  return true;
 }
 function createRegistry(records){
  const list=Array.isArray(records)?records.slice():[];
  const ids=new Set();
  list.forEach(record=>{
   const key=[record?.codeId,record?.codeEdition,record?.clauseId,record?.equationId].join("|");
   if(ids.has(key))throw new Error("شناسه رابطه آیین‌نامه‌ای تکراری است: "+key);
   ids.add(key);
  });
  return {records:list.map(record=>({...record})),
   find(codeId,clauseId,equationId){return list.find(r=>r.codeId===codeId&&r.clauseId===clauseId&&r.equationId===equationId)||null;},
   audit(){return list.map(record=>({codeId:record.codeId||null,clauseId:record.clauseId||null,equationId:record.equationId||null,...validateRecord(record),executable:isExecutable(record)}));}
  };
 }
 root.SahroudCodeEquationRegistry={STATUSES,validateRecord,isExecutable,assertExecutable,createRegistry};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.SahroudCodeEquationRegistry;
})(typeof globalThis!=="undefined"?globalThis:this);
