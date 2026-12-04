/* SAHROUD STEEL V3 - persistent, project-scoped reaction-combination store. */
(function(root){
 "use strict";
 const EXCLUDED=/^(?:reactionComboName|factor[A-Z0-9_]+)$/;
 function signature(elements){
  const values=Array.from(elements||[]).filter(el=>el&&el.name&&!EXCLUDED.test(el.name))
   .map(el=>[String(el.name),String(el.value??"")]).sort((a,b)=>a[0].localeCompare(b[0]));
  return JSON.stringify(values);
 }
 function valid(item){
  return !!item&&typeof item==="object"&&String(item.nodeId??"").length>0&&
   Array.isArray(item.total)&&item.total.length===6&&item.total.every(v=>Number.isFinite(Number(v)))&&
   item.factors&&typeof item.factors==="object"&&Object.values(item.factors).every(v=>Number.isFinite(Number(v)))&&
   typeof item.name==="string"&&typeof item.projectSignature==="string"&&Array.isArray(item.detail)&&item.detail.every(v=>typeof v==="string");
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
