(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.SahroudMemberStabilityInput=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const SCHEMA="SAHROUD-V3-MEMBER-STABILITY-1.1";
 const LEGACY_SCHEMAS=["SAHROUD-V3-MEMBER-STABILITY-1.0"];
 const blankEnd=()=>({restraintType:null,stiffnessValue:"",stiffnessUnit:"",connectionDetail:"",source:""});
 const blankPoint=()=>({station_m:"",direction:null,restraintType:null,stiffnessValue:"",stiffnessUnit:"",connectionDetail:"",verified:false,source:""});
 const blank=()=>({
  schemaVersion:SCHEMA,
  compression:{
   applicable:null,effectiveLengthY_m:"",effectiveLengthZ_m:"",
   effectiveLengthMethod:"",effectiveLengthMethodSource:"",
   effectiveLengthFactorY:"",effectiveLengthFactorZ:"",
   endConditions:{y:{start:blankEnd(),end:blankEnd()},z:{start:blankEnd(),end:blankEnd()}},
   restraintVerified:false,endConditionSource:"",restraintSource:"",
   applicabilityRationale:"",applicabilitySource:""
  },
  lateralTorsional:{
   applicable:null,unbracedLength_m:"",segments:[],restraintPoints:[],
   loadApplication:{position:null,eccentricityFromShearCenter_m:"",source:""},
   restraintVerified:false,restraintSource:"",
   applicabilityRationale:"",applicabilitySource:""
  },
  torsional:{
   applicable:null,unbracedLength_m:"",segments:[],restraintPoints:[],
   requiresWarpingConstant:null,restraintVerified:false,restraintSource:"",
   applicabilityRationale:"",applicabilitySource:""
  }
 });
 const finitePositive=v=>((typeof v==="number"&&Number.isFinite(v))||(typeof v==="string"&&v.trim()!==""&&Number.isFinite(Number(v))))&&Number(v)>0;
 const finiteNonnegative=v=>((typeof v==="number"&&Number.isFinite(v))||(typeof v==="string"&&v.trim()!==""&&Number.isFinite(Number(v))))&&Number(v)>=0;
 function idsOf(model){
  if(!model||!Array.isArray(model.members)||!model.members.length)throw new Error("مدل دارای اعضای معتبر برای ساخت قالب پایداری نیست.");
  const ids=model.members.map(m=>String(m&&m.id!==undefined?m.id:"").trim());
  if(ids.some(id=>!id)||new Set(ids).size!==ids.length)throw new Error("شناسه اعضا برای ساخت قالب پایداری خالی یا تکراری است.");
  return ids;
 }
 function createTemplate(model){
  idsOf(model);
  const members={},memberLengths={};
  model.members.forEach(member=>{const id=String(member.id);members[id]=blank();memberLengths[id]=Number(member.length);});
  return {schema:SCHEMA,members,memberLengths};
 }
 function attach(model,payload){
  const ids=idsOf(model);
  if(!payload||![SCHEMA,...LEGACY_SCHEMAS].includes(payload.schema)||!payload.members||typeof payload.members!=="object"||Array.isArray(payload.members))
   throw new Error("قالب ورودی پایداری نامعتبر یا فاقد نسخه schema پشتیبانی‌شده است.");
  const expected=new Set(ids),unknown=Object.keys(payload.members).filter(id=>!expected.has(id));
  if(unknown.length)throw new Error("شناسه عضو خارج از مدل فعلی: "+unknown.join("، "));
  return {...model,members:model.members.map(member=>({...member,stability:Object.prototype.hasOwnProperty.call(payload.members,String(member.id))?payload.members[String(member.id)]:undefined}))};
 }
 function detailedIssues(member,mode){
  const issues=[],s=member?.stability?.[mode],length=Number(member?.length);
  if(!s||member?.stability?.schemaVersion!==SCHEMA)return issues;
  if(mode==="compression"){
   if(s.applicable===true){
    if(!String(s.effectiveLengthMethod||"").trim()||!String(s.effectiveLengthMethodSource||"").trim())issues.push("روش تعیین طول مؤثر و مرجع آن ثبت نشده است.");
    for(const axis of ["y","z"]){
     if(!finitePositive(s["effectiveLengthFactor"+axis.toUpperCase()]))issues.push("ضریب طول مؤثر محور "+axis.toUpperCase()+" معتبر نیست.");
     const ends=s.endConditions?.[axis];
     for(const end of ["start","end"]){
      const condition=ends?.[end];
      if(!condition||!["free","pinned","fixed","partially-restrained"].includes(condition.restraintType)||!String(condition.source||"").trim()){
       issues.push("شرط انتهایی "+end+" محور "+axis.toUpperCase()+" نامشخص/نامعتبر است یا مرجع ندارد.");
      }else if(condition.restraintType==="partially-restrained"&&
       (!finitePositive(condition.stiffnessValue)||!String(condition.stiffnessUnit||"").trim()||!String(condition.connectionDetail||"").trim())){
       issues.push("سختی، واحد و جزئیات اتصال برای شرط نیمه‌گیردار "+end+" محور "+axis.toUpperCase()+" کامل نیست.");
      }
     }
    }
   }
   return issues;
  }
  if(s.applicable===true){
   if(!Array.isArray(s.segments)||!s.segments.length)issues.push("بازه‌بندی طول مهارنشده برای "+mode+" ثبت نشده است.");
   else{
    const segments=s.segments.slice().sort((a,b)=>Number(a?.startStation_m)-Number(b?.startStation_m));
    let cursor=0;
    for(const [i,seg] of segments.entries()){
     const a=Number(seg?.startStation_m),b=Number(seg?.endStation_m);
     if(!finiteNonnegative(seg?.startStation_m)||!finitePositive(seg?.endStation_m)||!(b>a)||b>length+1e-8||Math.abs(a-cursor)>1e-8)
      issues.push("بازه "+(i+1)+" مهارنشده نامعتبر، هم‌پوشان، دارای فاصله یا خارج از طول عضو است.");
     if(!String(seg?.source||"").trim())issues.push("مرجع بازه "+(i+1)+" مهارنشده ثبت نشده است.");
     cursor=b;
    }
    if(Math.abs(cursor-length)>1e-8)issues.push("بازه‌بندی مهارنشده تمام طول فیزیکی عضو را پوشش نمی‌دهد.");
   }
   if(!Array.isArray(s.restraintPoints)||!s.restraintPoints.length)issues.push("نقاط مهار "+mode+" ثبت نشده‌اند.");
   else s.restraintPoints.forEach((p,i)=>{
    if(!finiteNonnegative(p?.station_m)||Number(p.station_m)>length+1e-8)issues.push("ایستگاه نقطه مهار "+(i+1)+" خارج از عضو یا نامعتبر است.");
    if(!["lateral","torsional","warping"].includes(p?.direction))issues.push("راستای نقطه مهار "+(i+1)+" مشخص نیست.");
    if(!["continuous","discrete","other"].includes(p?.restraintType)||
       p?.verified!==true||!String(p?.source||"").trim()||!String(p?.connectionDetail||"").trim()||
       !finitePositive(p?.stiffnessValue)||!String(p?.stiffnessUnit||"").trim())
     issues.push("نوع مهار، جزئیات اتصال، سختی و تأیید واقعی نقطه مهار "+(i+1)+" کامل نیست.");
   });
  }
  if(mode==="lateralTorsional"&&s.applicable===true){
   const load=s.loadApplication;
   if(!load||!["top-flange","bottom-flange","shear-center","other"].includes(load.position)||
      !finiteNonnegative(load.eccentricityFromShearCenter_m)||!String(load.source||"").trim())
    issues.push("محل اعمال بار نسبت به مرکز برش و مرجع آن ثبت نشده است.");
  }
  if(mode==="torsional"&&s.applicable===true&&typeof s.requiresWarpingConstant!=="boolean")
   issues.push("نیاز یا عدم نیاز به ثابت تابیدگی Iw صریحاً تعیین نشده است.");
  return issues;
 }
 return {SCHEMA,LEGACY_SCHEMAS,createTemplate,attach,detailedIssues};
});
