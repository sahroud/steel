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
 const api={SCHEMA,COMPONENTS,SIGN_CONVENTION,validate,assertTransferable,toFootingDemand};
 root.SahroudFoundationReactionPackage=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
