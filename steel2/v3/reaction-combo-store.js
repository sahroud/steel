/* SAHROUD STEEL V3 - persistent, project-scoped reaction-combination store. */
(function(root){
 "use strict";
 const EXCLUDED=/^(?:reactionComboName|factor[A-Z0-9_]+)$/;
 const REQUIRED_FACTORS=["DEAD_ROOF","LIVE_ROOF","BALANCED_SNOW_ROOF","WIND_FROM_LEFT","WIND_FROM_RIGHT","WIND_FROM_FRONT","WIND_FROM_REAR"];
 function signature(elements){
  const values=Array.from(elements||[]).filter(el=>el&&el.name&&!EXCLUDED.test(el.name))
   .map(el=>[String(el.name),String(el.value??"")]).sort((a,b)=>a[0].localeCompare(b[0]));
  return JSON.stringify(values);
 }
 function valid(item){
  const nonBlank=v=>typeof v==="string"&&v.trim().length>0;
  const finiteNumber=v=>typeof v==="number"&&Number.isFinite(v);
  return !!item&&typeof item==="object"&&nonBlank(item.nodeId)&&
   Array.isArray(item.total)&&item.total.length===6&&item.total.every(finiteNumber)&&
   item.factors&&typeof item.factors==="object"&&!Array.isArray(item.factors)&&
   Object.keys(item.factors).length===REQUIRED_FACTORS.length&&
   REQUIRED_FACTORS.every(key=>Object.prototype.hasOwnProperty.call(item.factors,key)&&finiteNumber(item.factors[key]))&&
   nonBlank(item.name)&&nonBlank(item.projectSignature)&&Array.isArray(item.detail)&&
   item.detail.length>0&&item.detail.every(nonBlank);
 }
 function load(storage,key,currentSignature){
  try{
   const raw=storage?.getItem(key);if(!raw)return [];
   const parsed=JSON.parse(raw);
   if(!parsed||parsed.version!==1||parsed.signature!==currentSignature||!Array.isArray(parsed.items))return [];
   return parsed.items.filter(valid);
  }catch(_){return [];}
 }
 function save(storage,key,currentSignature,items){
  try{
   if(!storage||!Array.isArray(items))return false;
   const safe=items.filter(item=>valid(item)&&item.projectSignature===currentSignature);
   storage.setItem(key,JSON.stringify({version:1,signature:currentSignature,items:safe}));
   return true;
  }catch(_){return false;}
 }
 const api={signature,load,save};
 root.SahroudSteelReactionComboStore=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
