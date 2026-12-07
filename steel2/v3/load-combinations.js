/* SAHROUD STEEL V3 - traceable linear load-combination engine.
 * Combines already generated independent load cases; never invents code factors.
 * Solver remains first-order linear elastic. User-attested references are not
 * independently verified by this module.
 */
(function(root){
 "use strict";
 const finite=(v,label)=>{
  if(v===null||v===undefined||typeof v==="boolean"||(typeof v==="string"&&!v.trim()))throw new Error(label+" نباید خالی باشد.");
  const n=Number(v);if(!Number.isFinite(n))throw new Error(label+" باید عدد محدود باشد.");return n;
 };
 const text=(v,label)=>{const s=String(v==null?"":v).trim();if(!s)throw new Error(label+" الزامی است.");return s;};
 function canonical(value){
  if(Array.isArray(value))return value.map(canonical);
  if(value&&typeof value==="object"){
   const out={};
   Object.keys(value).sort().forEach(key=>{out[key]=canonical(value[key]);});
   return out;
  }
  return value;
 }
 function geometrySignature(model,label){
  if(!model||!Array.isArray(model.nodes)||!Array.isArray(model.members))throw new Error("مدل حالت بار "+label+" معتبر نیست.");
  const nodes=model.nodes.map(n=>{
   if(!n||n.id===undefined||n.id===null||String(n.id).trim()==="")throw new Error("شناسه گره در "+label+" ناقص است.");
   finite(n.x,"مختصات X "+n.id);finite(n.y,"مختصات Y "+n.id);finite(n.z,"مختصات Z "+n.id);
   return canonical(n);
  }).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
  const members=model.members.map(m=>{
   if(!m||m.id===undefined||m.id===null||String(m.id).trim()===""||m.start===undefined||m.end===undefined)
    throw new Error("شناسه یا اتصال عضو در "+label+" ناقص است.");
   const structural={...m};delete structural.analysisLoad;
   return canonical(structural);
  }).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
  if(new Set(nodes.map(x=>String(x.id))).size!==nodes.length)throw new Error("شناسه گره تکراری در "+label+" وجود دارد.");
  if(new Set(members.map(x=>String(x.id))).size!==members.length)throw new Error("شناسه عضو تکراری در "+label+" وجود دارد.");
  // Compare model-level geometry/support/foundation definitions too. Exclude
  // timestamps and descriptive scope text; loads are kept outside the model.
  const structuralModel=canonical({
   schema:model.schema??null,version:model.version??null,
   geometry:model.geometry??null,supportNodes:model.supportNodes??null,
   supports:model.supports??null,materials:model.materials??null,
   sections:model.sections??null,constraints:model.constraints??null,
   releases:model.releases??null,bracing:model.bracing??null,
   connections:model.connections??null,foundation:model.foundation??null
  });
  return JSON.stringify({structuralModel,nodes,members});
 }
 function normalizeCombination(combination,cases){
  if(!combination||typeof combination!=="object")throw new Error("تعریف ترکیب بار معتبر نیست.");
  const id=text(combination.id,"شناسه ترکیب بار");
  const label=text(combination.label||combination.id,"عنوان ترکیب بار");
  const classification=String(combination.classification||"").toUpperCase();
  if(classification!=="SLS"&&classification!=="ULS")throw new Error("نوع ترکیب باید صریحاً SLS یا ULS باشد.");
  const raw=combination.factors;
  if(!raw||typeof raw!=="object"||Array.isArray(raw))throw new Error("ضرایب ترکیب باید به‌صورت شیء با شناسه حالت بار وارد شوند.");
  const factors={};let nonzero=0;
  Object.keys(raw).sort().forEach(name=>{
   if(!Object.prototype.hasOwnProperty.call(cases,name))throw new Error("حالت بار "+name+" در مدل تولیدشده وجود ندارد.");
   const factor=finite(raw[name],"ضریب "+name);
   factors[name]=factor;if(Math.abs(factor)>1e-12)nonzero++;
  });
  if(!nonzero)throw new Error("حداقل یک ضریب غیرصفر برای ترکیب لازم است.");
  const reference=combination.reference||{};
  const referenceFields={
   code:String(reference.code||"").trim(),
   edition:String(reference.edition||"").trim(),
   clause:String(reference.clause||"").trim(),
   page:String(reference.page||"").trim(),
   sourceUrl:String(reference.sourceUrl||"").trim()
  };
  const review=combination.review||{};
  const reviewer=String(review.reviewer||"").trim();
  const reviewedAt=String(review.reviewedAt||"").trim();
  const dateOK=!!reviewedAt&&!Number.isNaN(Date.parse(reviewedAt));
  const referenceComplete=Object.values(referenceFields).every(Boolean);
  const reviewAttested=String(review.status||"").toLowerCase()==="verified"&&!!reviewer&&dateOK&&referenceComplete;
  const sourceReference=referenceComplete?
   referenceFields.code+"، ویرایش "+referenceFields.edition+"، بند "+referenceFields.clause+"، صفحه "+referenceFields.page+"، "+referenceFields.sourceUrl:"";
  return {id,label,classification,factors,reference:referenceFields,sourceReference,
   // A user's entered attestation is never an independent engineering approval.
   combinationStatus:reviewAttested?"USER_ATTESTED":"UNVERIFIED",
   verificationBasis:reviewAttested?"USER_ATTESTED_DOCUMENTARY_REVIEW":"NOT_INDEPENDENTLY_VERIFIED",
   reviewer:reviewAttested?reviewer:"",
   reviewedAt:reviewAttested?reviewedAt:""};
 }
 function combine(input){
  const cases=input&&input.cases,combination=input&&input.combination;
  if(!cases||typeof cases!=="object"||Array.isArray(cases))throw new Error("دفتر حالت‌های بار معتبر نیست.");
  const meta=normalizeCombination(combination,cases),names=Object.keys(meta.factors);
  const first=cases[names[0]],baseModel=first&&first.model;
  if(!baseModel)throw new Error("مدل پایه حالت بار "+names[0]+" موجود نیست.");
  const signature=geometrySignature(baseModel,names[0]);
  const maps={};
  names.forEach(name=>{
   const item=cases[name];
   if(!item||!item.model)throw new Error("مدل حالت بار "+name+" موجود نیست.");
   if(geometrySignature(item.model,name)!==signature)throw new Error("هندسه گره‌ها یا اعضا در حالت بار "+name+" با سایر حالت‌ها یکسان نیست.");
   maps[name]=new Map(item.model.members.map(m=>[String(m.id),m]));
  });
  const members=baseModel.members.map(base=>{
   const sum=[0,0,0];
   names.forEach(name=>{
    const member=maps[name].get(String(base.id));
    const q=member.analysisLoad&&member.analysisLoad.uniformLocal!==undefined?member.analysisLoad.uniformLocal:[0,0,0];
    if(!Array.isArray(q)||q.length!==3)throw new Error("بار گسترده عضو "+base.id+" در "+name+" باید سه مؤلفه محلی داشته باشد.");
    q.forEach((v,i)=>sum[i]+=finite(v,"بار محلی عضو "+base.id+" در "+name)*meta.factors[name]);
   });
   const copy={...base};delete copy.analysisLoad;
   if(sum.some(v=>Math.abs(v)>1e-12))copy.analysisLoad={uniformLocal:sum};
   return copy;
  });
  const nodalMap=new Map();
  names.forEach(name=>{
   const item=cases[name],loads=Array.isArray(item.nodalLoads)?item.nodalLoads:[];
   loads.forEach(load=>{
    const nodeId=text(load.nodeId,"شناسه گره بارگذاری");
    if(!Array.isArray(load.values)||load.values.length!==6)throw new Error("بار گره‌ای "+nodeId+" باید شش مؤلفه داشته باشد.");
    if(!nodalMap.has(nodeId))nodalMap.set(nodeId,[0,0,0,0,0,0]);
    const target=nodalMap.get(nodeId);
    load.values.forEach((v,i)=>target[i]+=finite(v,"مؤلفه بار گره‌ای "+nodeId)*meta.factors[name]);
   });
  });
  const nodalLoads=Array.from(nodalMap.entries()).map(([nodeId,values])=>({nodeId,values}));
  return {model:{...baseModel,members},nodalLoads,combination:meta};
 }
 function analyzeBatch(input){
  const engine=input&&input.engine,solverOptions=input&&input.solverOptions||{};
  if(!engine||typeof engine.analyze!=="function")throw new Error("موتور تحلیل سه‌بعدی در دسترس نیست.");
  const combinations=Array.isArray(input.combinations)?input.combinations:[];
  if(!combinations.length)throw new Error("حداقل یک ترکیب بار لازم است.");
  const ids=new Set(),results=[];
  combinations.forEach(combo=>{
   const built=combine({cases:input.cases,combination:combo}),meta=built.combination;
   if(ids.has(meta.id))throw new Error("شناسه ترکیب تکراری است: "+meta.id);ids.add(meta.id);
   const solverResult=engine.analyze(built.model,{...solverOptions,nodalLoads:built.nodalLoads});
   if(!solverResult||solverResult.success!==true)throw new Error("حل‌گر برای ترکیب "+meta.id+" موفق نشد.");
   const nodeMap=new Map(built.model.nodes.map(n=>[String(n.id),n]));
   const supports=Array.isArray(solverOptions.supports)?solverOptions.supports:[];
   const expected=supports.map(s=>String(s.nodeId));
   const expectedById=new Map(supports.map(s=>[String(s.nodeId),Array.isArray(s.fixedDofs)?s.fixedDofs.slice().sort((a,b)=>a-b):[]]));
   const rows=Array.isArray(solverResult.supportReactionsAll)?solverResult.supportReactionsAll:[];
   const seen=new Set(),ledger=[],auditIssues=[];
   if(!supports.length)auditIssues.push("فهرست تکیه‌گاه‌های مورد انتظار خالی است.");
   if(new Set(expected).size!==expected.length)auditIssues.push("شناسه تکیه‌گاه در ورودی تکراری است.");
   rows.forEach((row,index)=>{
    const nodeId=String(row?.nodeId??"");
    const node=nodeMap.get(nodeId),v=row?.values;
    if(!node){auditIssues.push("رکورد "+(index+1)+" به گره ناشناخته یا بدون شناسه اشاره می‌کند.");return;}
    if(!expectedById.has(nodeId)){auditIssues.push("واکنش گره "+nodeId+" در فهرست تکیه‌گاه‌های مورد انتظار نیست.");return;}
    if(seen.has(nodeId)){auditIssues.push("رکورد واکنش تکراری برای گره "+nodeId+" دریافت شد.");return;}
    if(!Array.isArray(v)||v.length!==6||v.some(x=>!Number.isFinite(Number(x)))){
     auditIssues.push("شش مؤلفه واکنش گره "+nodeId+" ناقص یا غیرمتناهی است.");return;
    }
    const fixedDofs=Array.isArray(row.fixedDofs)?row.fixedDofs.slice().sort((a,b)=>a-b):[];
    const expectedDofs=expectedById.get(nodeId);
    if(fixedDofs.some(d=>!Number.isInteger(d)||d<0||d>5)||JSON.stringify(fixedDofs)!==JSON.stringify(expectedDofs)){
     auditIssues.push("درجات آزادی مقید گره "+nodeId+" با تعریف تکیه‌گاه یکسان نیست.");return;
    }
    let coordinates,values;
    try{
     coordinates={x:finite(node.x,"X "+nodeId),y:finite(node.y,"Y "+nodeId),z:finite(node.z,"Z "+nodeId)};
     values=v.map((x,i)=>finite(x,"واکنش "+nodeId+" مؤلفه "+i));
    }catch(error){auditIssues.push(error.message);return;}
    seen.add(nodeId);
    ledger.push({nodeId,coordinatesM:coordinates,fixedDofs,
     reactionN:{Fx:values[0],Fy:values[1],Fz:values[2]},
     reactionNm:{Mx:values[3],My:values[4],Mz:values[5]},
     units:{force:"N",moment:"N.m",coordinates:"m"}});
   });
   expected.forEach(id=>{if(!seen.has(id))auditIssues.push("واکنش تکیه‌گاه "+id+" در دفتر موجود نیست.");});
   const allExpected=expected.length>0&&expected.every(id=>seen.has(id))&&expected.length===ledger.length&&auditIssues.length===0;
   const equilibriumOK=solverResult.equilibrium&&solverResult.equilibrium.ok===true;
   const audit={complete:allExpected&&equilibriumOK,expectedSupportCount:expected.length,ledgerCount:ledger.length,
    uniqueSupportCount:seen.size,equilibriumOK:!!equilibriumOK,issues:auditIssues,units:"N,N.m,m",
    note:allExpected&&equilibriumOK?"دفتر واکنش همه پایه‌های تعریف‌شده، درجات آزادی مقید و تعادل حل‌گر کامل است.":"دفتر واکنش، تطبیق تکیه‌گاه‌ها یا کنترل تعادل ناقص است."};
   results.push({...solverResult,loadCase:meta.id,loadCaseLabel:meta.label,
    combinationClassification:meta.classification,combinationStatus:meta.combinationStatus,
    verificationBasis:meta.verificationBasis,sourceReference:meta.sourceReference,
    combinationFactors:meta.factors,combinationReference:meta.reference,
    combinationReviewer:meta.reviewer,combinationReviewedAt:meta.reviewedAt,
    supportReactionLedger:ledger,supportReactionLedgerAudit:audit,
    combinationModel:built.model,nodalLoads:built.nodalLoads});
  });
  return {success:results.every(r=>r.success&&r.equilibrium?.ok===true),count:results.length,results,
   scope:"ترکیب خطی حالت‌های بار موجود با ضرایب صریح ورودی کاربر؛ هیچ ضریب آیین‌نامه‌ای تولید یا تأیید خودکار نمی‌شود. حل‌گر خطی مرتبه اول است."};
 }
 const api=Object.freeze({combine,analyzeBatch});
 root.SahroudSteelCombinations=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
