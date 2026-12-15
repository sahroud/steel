/* SAHROUD STEEL V3 - traceable foundation reaction package contract.
 * Validation only: this module does not create load combinations or verify code compliance.
 */
(function(root){
 "use strict";
 const SCHEMA="SAHROUD-V3-FOUNDATION-REACTION-1.0";
 const CLASSES=["SLS","ULS"];
 const UNITS={force:"kN",moment:"kN.m"};
 const COMPONENTS=["Fx","Fy","Fz","Mx","My","Mz"];
 const SIGN_CONVENTION="V3_SUPPORT_TO_FOOTING_POSITIVE_COMPRESSION_NEGATE_MOMENTS_V1";
 const nonBlank=v=>typeof v==="string"&&v.trim().length>0;
 const finite=v=>typeof v==="number"&&Number.isFinite(v);
 function validate(pkg,expected){
  const issues=[];
  if(!pkg||typeof pkg!=="object"||Array.isArray(pkg))return {valid:false,transferable:false,issues:["package must be an object"]};
  if(pkg.schema!==SCHEMA)issues.push("schema mismatch");
  if(!CLASSES.includes(pkg.classification))issues.push("classification must be SLS or ULS");
  for(const key of ["projectSignature","combinationId","nodeId","sourceReference","createdAt"])
   if(!nonBlank(pkg[key]))issues.push(key+" is required");
  if(!pkg.units||pkg.units.force!==UNITS.force||pkg.units.moment!==UNITS.moment)issues.push("units must be kN and kN.m");
  if(!pkg.reaction||typeof pkg.reaction!=="object"||Array.isArray(pkg.reaction))issues.push("reaction is required");
  else{
   if(!Array.isArray(pkg.reaction.values)||pkg.reaction.values.length!==6||!pkg.reaction.values.every(finite))
    issues.push("reaction.values must contain six finite numeric components");
   if(!Array.isArray(pkg.reaction.components)||pkg.reaction.components.length!==6||pkg.reaction.components.some((x,i)=>x!==COMPONENTS[i]))
    issues.push("reaction component order must be explicitly Fx,Fy,Fz,Mx,My,Mz");
  }
  if(pkg.signConvention!==SIGN_CONVENTION)issues.push("explicit reviewed support-to-footing sign convention is required");
  if(!Array.isArray(pkg.loadCases)||pkg.loadCases.length===0)issues.push("loadCases must be non-empty");
  else pkg.loadCases.forEach((item,i)=>{
   if(!item||!nonBlank(item.caseId)||!finite(item.factor))issues.push("loadCases["+i+"] requires caseId and numeric factor");
  });
  if(!pkg.provenance||typeof pkg.provenance!=="object"||
    !nonBlank(pkg.provenance.analysisId)||!nonBlank(pkg.provenance.analysisVersion)||
    !nonBlank(pkg.provenance.combinationBasis))issues.push("analysis and combination provenance are required");
  const verification=pkg.verification;
  if(!verification||verification.status!=="VERIFIED"||
    !nonBlank(verification.reviewer)||!nonBlank(verification.reviewReference)||
    verification.independentReview!==true)
    issues.push("independent VERIFIED review evidence is required");
  if(expected){
   if(expected.classification&&pkg.classification!==expected.classification)issues.push("classification mismatch");
   if(expected.projectSignature&&pkg.projectSignature!==expected.projectSignature)issues.push("project signature mismatch");
   if(expected.nodeId&&pkg.nodeId!==expected.nodeId)issues.push("support node mismatch");
  }
  return {valid:issues.length===0,transferable:issues.length===0,issues};
 }
 function buildReviewCandidate(results,config){
  const c=config||{};
  if(!results||typeof results!=="object"||!nonBlank(c.nodeId)||!nonBlank(c.projectSignature)||!nonBlank(c.combinationId))throw Error("candidate context is incomplete");
  const classification=c.classification;
  if(!CLASSES.includes(classification))throw Error("candidate classification must be explicitly SLS or ULS");
  if(!Array.isArray(c.loadCases)||!c.loadCases.length)throw Error("candidate load cases are required");
  const seenCases=new Set();
  const total=[0,0,0,0,0,0];
  for(const item of c.loadCases){
   if(!item||!nonBlank(item.caseId)||!finite(item.factor))throw Error("candidate load case factor is invalid");
   if(seenCases.has(item.caseId))throw Error("candidate load case IDs must be unique");
   seenCases.add(item.caseId);
   const result=results[item.caseId];
   if(!result||result.success!==true||result.equilibrium?.ok!==true)throw Error("analysis case "+item.caseId+" is not successful and equilibrium-verified");
   const reaction=result.supportReactionsAll?.find(x=>String(x.nodeId)===c.nodeId);
   if(!reaction||!Array.isArray(reaction.values)||reaction.values.length!==6||!reaction.values.every(finite))throw Error("support reaction missing or invalid for "+item.caseId);
   for(let i=0;i<6;i++){
    total[i]+=item.factor*reaction.values[i];
    if(!finite(total[i]))throw Error("candidate reaction accumulation is non-finite");
   }
  }
  return {schema:SCHEMA,classification,signConvention:SIGN_CONVENTION,
   projectSignature:c.projectSignature,combinationId:c.combinationId,nodeId:c.nodeId,
   units:{force:UNITS.force,moment:UNITS.moment},
   reaction:{components:[...COMPONENTS],values:total.map(v=>v/1000)},
   loadCases:c.loadCases.map(x=>({caseId:x.caseId,factor:x.factor})),
   provenance:{analysisId:nonBlank(c.analysisId)?c.analysisId:"V3-current-session",analysisVersion:nonBlank(c.analysisVersion)?c.analysisVersion:"V3 linear first-order",combinationBasis:"USER-ENTERED FACTORS; NOT CODE VERIFIED"},
   verification:{status:"UNVERIFIED",reviewer:"",reviewReference:"",independentReview:false},
   sourceReference:"Generated from current V3 analysis results and user-entered factors; code combination basis not verified",
   createdAt:nonBlank(c.createdAt)?c.createdAt:new Date().toISOString()};
 }
 function assertReviewCandidate(pkg,classification){
  if(!pkg||typeof pkg!=="object"||Array.isArray(pkg))throw Error("candidate package must be an object");
  if(pkg.schema!==SCHEMA||pkg.classification!==classification)throw Error("only a V3 "+classification+" candidate package can be archived");
  if(pkg.signConvention!==SIGN_CONVENTION)throw Error("candidate sign convention is missing or unsupported");
  if(!pkg.verification||pkg.verification.status!=="UNVERIFIED"||pkg.verification.independentReview!==false)
   throw Error("only explicitly UNVERIFIED candidates can be archived or imported");
  if(!nonBlank(pkg.projectSignature)||!nonBlank(pkg.combinationId)||!nonBlank(pkg.nodeId)||!nonBlank(pkg.sourceReference)||!nonBlank(pkg.createdAt))
   throw Error("candidate context and source reference are incomplete");
  if(!pkg.units||pkg.units.force!==UNITS.force||pkg.units.moment!==UNITS.moment)throw Error("candidate units must be kN and kN.m");
  if(!pkg.reaction||!Array.isArray(pkg.reaction.values)||pkg.reaction.values.length!==6||!pkg.reaction.values.every(finite)||
    !Array.isArray(pkg.reaction.components)||pkg.reaction.components.some((x,i)=>x!==COMPONENTS[i])||pkg.reaction.components.length!==6)
   throw Error("candidate reaction must contain six finite values in Fx,Fy,Fz,Mx,My,Mz order");
  if(!Array.isArray(pkg.loadCases)||!pkg.loadCases.length||pkg.loadCases.some(x=>!x||!nonBlank(x.caseId)||!finite(x.factor)))
   throw Error("candidate load cases are incomplete");
  if(new Set(pkg.loadCases.map(x=>x.caseId)).size!==pkg.loadCases.length)
   throw Error("candidate load case IDs must be unique");
  if(!pkg.provenance||!nonBlank(pkg.provenance.analysisId)||!nonBlank(pkg.provenance.analysisVersion)||!nonBlank(pkg.provenance.combinationBasis))
   throw Error("candidate provenance is incomplete");
  return pkg;
 }
 function assertCandidate(pkg){return assertReviewCandidate(pkg,"ULS");}
 function assertServiceCandidate(pkg){return assertReviewCandidate(pkg,"SLS");}
 function buildCandidate(results,config){
  if(!config||config.classification!=="ULS")throw Error("candidate classification must be explicitly ULS");
  return buildReviewCandidate(results,config);
 }
 function buildServiceCandidate(results,config){
  if(!config||config.classification!=="SLS")throw Error("candidate classification must be explicitly SLS");
  return buildReviewCandidate(results,config);
 }
 function serializeCandidate(pkg){
  return JSON.stringify(assertCandidate(pkg),null,2);
 }
 function serializeServiceCandidate(pkg){
  return JSON.stringify(assertServiceCandidate(pkg),null,2);
 }
 function parseCandidate(text){
  if(typeof text!=="string"||!text.trim())throw Error("candidate JSON text is empty");
  let pkg;
  try{pkg=JSON.parse(text);}catch(e){throw Error("candidate JSON is invalid: "+e.message);}
  return assertCandidate(pkg);
 }
 function parseServiceCandidate(text){
  if(typeof text!=="string"||!text.trim())throw Error("candidate JSON text is empty");
  let pkg;
  try{pkg=JSON.parse(text);}catch(e){throw Error("candidate JSON is invalid: "+e.message);}
  return assertServiceCandidate(pkg);
 }
 function assertTransferable(pkg,expected){
  const result=validate(pkg,expected);
  if(!result.transferable)throw new Error("foundation reaction package is not transferable: "+result.issues.join("; "));
  return pkg;
 }
 /* Explicit support-reaction to footing-demand sign convention:
  * +Fy is compressive support reaction; footing receives the opposite action,
  * while the existing V3 footing UI stores positive compression and reversed
  * support moments. The reviewer must verify this mapping for the project axes.
  */
 function toFootingDemand(pkg,expected){
  assertTransferable(pkg,{...(expected||{}),classification:"ULS"});
  const v=pkg.reaction.values;
  const demand={Pu_kN:v[1],Mux_kNm:-v[3],Muz_kNm:-v[5],nodeId:pkg.nodeId,combinationId:pkg.combinationId,projectSignature:pkg.projectSignature};
  if(!finite(demand.Pu_kN)||demand.Pu_kN<=0)throw new Error("ULS vertical support reaction must be positive compression");
  if(!finite(demand.Mux_kNm)||!finite(demand.Muz_kNm))throw new Error("ULS footing moments are invalid");
  return demand;
 }
 function toFootingServiceDemand(pkg,expected){
  assertTransferable(pkg,{...(expected||{}),classification:"SLS"});
  const v=pkg.reaction.values;
  const demand={N_kN:v[1],Mx_kNm:-v[3],Mz_kNm:-v[5],Hx_kN:-v[0],My_kNm:-v[4],Hz_kN:-v[2],nodeId:pkg.nodeId,combinationId:pkg.combinationId,projectSignature:pkg.projectSignature};
  if(!finite(demand.N_kN)||demand.N_kN<=0)throw new Error("SLS vertical support reaction must be positive compression");
  if(![demand.Mx_kNm,demand.Mz_kNm,demand.Hx_kN,demand.My_kNm,demand.Hz_kN].every(finite))throw new Error("SLS footing reaction components are invalid");
  return demand;
 }
 let activeCandidate=null;
 function setActiveCandidate(pkg){
  if(!pkg||!CLASSES.includes(pkg.classification))throw new Error("active candidate must be a validated SLS or ULS package");
  if(pkg.classification==="SLS")assertServiceCandidate(pkg);
  else assertCandidate(pkg);
  activeCandidate=pkg;
  return activeCandidate;
 }
 function getActiveCandidate(){return activeCandidate;}
 function clearActiveCandidate(){activeCandidate=null;}
 const api={SCHEMA,COMPONENTS,SIGN_CONVENTION,validate,buildCandidate,buildServiceCandidate,assertCandidate,assertServiceCandidate,serializeCandidate,serializeServiceCandidate,parseCandidate,parseServiceCandidate,assertTransferable,toFootingDemand,toFootingServiceDemand,setActiveCandidate,getActiveCandidate,clearActiveCandidate};
 root.SahroudFoundationReactionPackage=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
