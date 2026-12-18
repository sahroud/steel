/* SAHROUD STEEL — graphical editor for member stability schema 1.1.
 * This UI only records evidence supplied by the engineer; it does not infer restraints or design values.
 */
(function(root){
 "use strict";
 const MODES=[
  {key:"compression",label:"کمانش محوری"},
  {key:"lateralTorsional",label:"کمانش پیچشی-جانبی"},
  {key:"torsional",label:"کمانش پیچشی / خمشی-پیچشی"}
 ];
 let selectedMemberId="",selectedModeKey="compression",internalWrite=false;
 const $=id=>document.getElementById(id);
 const esc=s=>String(s??"");
 function parse(){try{return JSON.parse($("memberStabilityInput")?.value||"{}");}catch(e){return null;}}
 function write(data){
  const area=$("memberStabilityInput");if(!area)return;
  internalWrite=true;
  try{
   area.value=JSON.stringify(data,null,2);
   area.dispatchEvent(new Event("input",{bubbles:true}));
   area.dispatchEvent(new Event("change",{bubbles:true}));
  }finally{internalWrite=false;}
 }
 function pathSet(obj,path,value){
  const parts=path.split("."),last=parts.pop();let at=obj;
  for(const p of parts){if(!at[p]||typeof at[p]!=="object")at[p]={};at=at[p];}
  at[last]=value;
 }
 function node(tag,attrs={},text){
  const el=document.createElement(tag);
  Object.entries(attrs).forEach(([k,v])=>{if(k==="class")el.className=v;else if(k==="id")el.id=String(v);else if(k==="type"||k==="value"||k==="min"||k==="step"||k==="placeholder")el.setAttribute(k,String(v));else if(k.startsWith("aria-"))el.setAttribute(k,String(v));});
  if(text!==undefined)el.textContent=text;return el;
 }
 function field(host,title,path,value,opts={}){
  const wrap=node("label",{class:"stability-field"},title);
  let input;
  if(opts.select){
   input=node("select");
   const empty=node("option",{value:""},"— انتخاب کنید —");input.appendChild(empty);
   opts.select.forEach(([v,t])=>input.appendChild(node("option",{value:v},t)));
   input.value=value==null?"":String(value);
  }else if(opts.textarea){
   input=node("textarea",{rows:2,placeholder:opts.placeholder||""});input.value=value==null?"":String(value);
  }else{
   input=node("input",{type:opts.type||"text",value:value==null?"":String(value),placeholder:opts.placeholder||""});
   if(opts.type==="number"){input.step=opts.step||"any";if(opts.min!==undefined)input.min=String(opts.min);}
  }
  input.dataset.path=path;
  input.addEventListener("change",()=>{
   const current=parse();if(!current)return;
   const val=opts.type==="number"?(input.value.trim()===""?null:Number(input.value)):(["applicable","restraintVerified","verified","requiresWarpingConstant"].includes(path.split(".").pop())?(input.value===""?null:input.value==="true"):input.value);
   pathSet(current,path,val);write(current);
   if(path.split(".").pop()==="applicable"||path.split(".").pop()==="restraintType"){
    render();
    const replacement=Array.from(document.querySelectorAll("#memberStabilityGraphicalEditor [data-path]")).find(el=>el.dataset.path===path);
    replacement?.focus();
   }
  });
  wrap.appendChild(input);host.appendChild(wrap);
 }
 function section(host,title,description){
  const box=node("section",{class:"stability-editor-section"});
  box.appendChild(node("h4",{},title));
  if(description)box.appendChild(node("p",{class:"hint"},description));
  host.appendChild(box);return box;
 }
 function render(){
  const area=$("memberStabilityInput");if(!area)return;
  let host=$("memberStabilityGraphicalEditor");
  if(!host){host=node("div",{id:"memberStabilityGraphicalEditor",class:"callout"});area.parentElement.insertAdjacentElement("afterend",host);}
  const data=parse();
  host.innerHTML="";
  host.appendChild(node("h3",{},"فرم گرافیکی اطلاعات پایداری اعضا"));
  host.appendChild(node("p",{class:"hint"},"اطلاعات باید از نقشه، جزئیات اتصال و مستندات واقعی وارد شوند. فرم هیچ مهار، طول، ضریب یا سختی را حدس نمی‌زند."));
  if(!data||!data.members||typeof data.members!=="object"){
   host.appendChild(node("p",{class:"readiness"},"JSON معتبر نیست؛ ابتدا قالب پایداری اعضا را بسازید یا فایل معتبر را بازیابی کنید."));return;
  }
  const ids=Object.keys(data.members);
  if(!ids.length){host.appendChild(node("p",{},"هنوز عضوی در قالب ثبت نشده است."));return;}
  const top=node("div",{class:"stability-editor-toolbar"});
  const memberSelect=node("select",{"aria-label":"انتخاب عضو"});
  ids.forEach(id=>memberSelect.appendChild(node("option",{value:id},id+" | طول عضو: "+esc(data.memberLengths?.[id]??"نامشخص")+" m")));
  selectedMemberId=ids.includes(selectedMemberId)?selectedMemberId:ids[0];
  memberSelect.value=selectedMemberId;
  const modeSelect=node("select",{"aria-label":"نوع کنترل"});
  MODES.forEach(m=>modeSelect.appendChild(node("option",{value:m.key},m.label)));
  selectedModeKey=MODES.some(m=>m.key===selectedModeKey)?selectedModeKey:"compression";
  modeSelect.value=selectedModeKey;
  top.append(memberSelect,modeSelect);host.appendChild(top);
  const body=node("div",{id:"memberStabilityEditorFields"});host.appendChild(body);
  function paint(){
   body.innerHTML="";
   const current=parse();
   const memberId=memberSelect.value,mode=modeSelect.value,member=current?.members?.[memberId];
   if(!member)return;
   const s=member[mode]||(member[mode]={});
   const base="members."+memberId+"."+mode;
   const applicability=section(body,"وضعیت شمول کنترل","عضو واقعی مدل: "+memberId+" | طول هندسی: "+esc(current?.memberLengths?.[memberId]??"ثبت‌نشده")+" متر. اگر کنترل قابل اعمال نیست، دلیل و مرجع عدم شمول باید ثبت شود.");
   field(applicability,"آیا این کنترل قابل اعمال است؟",base+".applicable",s.applicable,{select:[["true","بله — قابل اعمال"],["false","خیر — عدم شمول مستند"]].map(([v,t])=>[v,t])});
   if(s.applicable===false){
    field(applicability,"دلیل عدم شمول",base+".applicabilityRationale",s.applicabilityRationale,{textarea:true});
    field(applicability,"مرجع عدم شمول",base+".applicabilitySource",s.applicabilitySource,{textarea:true});
    return;
   }
   if(s.applicable!==true){applicability.appendChild(node("p",{class:"hint"},"ابتدا شمول را صریحاً تعیین کنید؛ در وضعیت نامشخص، ممیزی متوقف می‌ماند."));return;}
   if(mode==="compression"){
    const c=section(body,"کمانش محوری","طول مؤثر می‌تواند از طول فیزیکی عضو بیشتر باشد؛ فقط مقدار مستند وارد شود.");
    ["Y","Z"].forEach(axis=>{
     field(c,"طول مؤثر محور "+axis+" (m)",base+".effectiveLength"+axis+"_m",s["effectiveLength"+axis+"_m"],{type:"number",min:0});
     field(c,"ضریب طول مؤثر K محور "+axis,base+".effectiveLengthFactor"+axis,s["effectiveLengthFactor"+axis],{type:"number",min:0});
     ["start","end"].forEach(end=>{
      const endAxis=axis.toLowerCase();
      const v=s.endConditions?.[endAxis]?.[end]||{};
      field(c,"شرط "+(end==="start"?"ابتدا":"انتها")+" محور "+axis,base+".endConditions."+endAxis+"."+end+".restraintType",v.restraintType,{select:[["free","آزاد"],["pinned","مفصلی"],["fixed","گیردار"],["partially-restrained","نیمه‌گیردار"]].map(x=>x)});
      if(v.restraintType==="partially-restrained"){
       field(c,"سختی دورانی/انتقالی شرط نیمه‌گیردار",base+".endConditions."+endAxis+"."+end+".stiffnessValue",v.stiffnessValue,{type:"number",min:0});
       field(c,"واحد سختی",base+".endConditions."+endAxis+"."+end+".stiffnessUnit",v.stiffnessUnit);
       field(c,"جزئیات اتصال نیمه‌گیردار",base+".endConditions."+endAxis+"."+end+".connectionDetail",v.connectionDetail,{textarea:true});
      }
      field(c,"مرجع شرط "+(end==="start"?"ابتدا":"انتها")+" محور "+axis,base+".endConditions."+endAxis+"."+end+".source",v.source,{textarea:true});
     });
    });
    field(c,"روش تعیین طول مؤثر",base+".effectiveLengthMethod",s.effectiveLengthMethod,{textarea:true});
    field(c,"مرجع روش طول مؤثر",base+".effectiveLengthMethodSource",s.effectiveLengthMethodSource,{textarea:true});
    field(c,"تأیید شرایط مهار واقعی",base+".restraintVerified",s.restraintVerified,{select:[["true","تأیید شده"],["false","تأیید نشده"]].map(([v,t])=>[v,t])});
    field(c,"مرجع شرایط انتهایی",base+".endConditionSource",s.endConditionSource,{textarea:true});
    field(c,"مرجع مهار",base+".restraintSource",s.restraintSource,{textarea:true});
   }else{
    const c=section(body,"بازه‌های طول مهارنشده","طول عضو: "+esc(data.memberLengths?.[memberId]??"ثبت‌نشده")+" متر. بازه‌ها باید از ایستگاه صفر تا طول کامل عضو، پیوسته و بدون هم‌پوشانی باشند.");
    field(c,"طول مهارنشده کلی (m)",base+".unbracedLength_m",s.unbracedLength_m,{type:"number",min:0});
    const segs=Array.isArray(s.segments)?s.segments:[];
    segs.forEach((seg,i)=>{
     const row=node("div",{class:"stability-array-row"});
     field(row,"شروع (m)",base+".segments."+i+".startStation_m",seg.startStation_m,{type:"number",min:0});
     field(row,"پایان (m)",base+".segments."+i+".endStation_m",seg.endStation_m,{type:"number",min:0});
     field(row,"منبع بازه",base+".segments."+i+".source",seg.source,{textarea:true});
     const del=node("button",{type:"button",class:"secondary"},"حذف بازه");
     del.addEventListener("click",()=>{const d=parse();d.members[memberId][mode].segments.splice(i,1);write(d);render();});
     row.appendChild(del);c.appendChild(row);
    });
    const addSeg=node("button",{type:"button",class:"secondary"},"افزودن بازه مهارنشده");
    addSeg.addEventListener("click",()=>{const d=parse();d.members[memberId][mode].segments??=[];d.members[memberId][mode].segments.push({startStation_m:null,endStation_m:null,source:""});write(d);render();});
    c.appendChild(addSeg);
    const points=section(body,"نقاط مهار و مشخصات اتصال","هر نقطه باید از نظر محل، راستا، سختی، جزئیات اتصال و تأیید اجرا مستند باشد.");
    const pts=Array.isArray(s.restraintPoints)?s.restraintPoints:[];
    pts.forEach((p,i)=>{
     const row=node("div",{class:"stability-array-row"});
     field(row,"ایستگاه (m)",base+".restraintPoints."+i+".station_m",p.station_m,{type:"number",min:0});
     field(row,"راستا",base+".restraintPoints."+i+".direction",p.direction,{select:[["lateral","جانبی"],["torsional","پیچشی"],["warping","تابیدگی"]].map(x=>x)});
     field(row,"نوع مهار",base+".restraintPoints."+i+".restraintType",p.restraintType,{select:[["continuous","پیوسته"],["discrete","گسسته"],["other","سایر"]].map(x=>x)});
     field(row,"سختی",base+".restraintPoints."+i+".stiffnessValue",p.stiffnessValue,{type:"number",min:0});
     field(row,"واحد سختی",base+".restraintPoints."+i+".stiffnessUnit",p.stiffnessUnit);
     field(row,"جزئیات اتصال",base+".restraintPoints."+i+".connectionDetail",p.connectionDetail,{textarea:true});
     field(row,"منبع",base+".restraintPoints."+i+".source",p.source,{textarea:true});
     field(row,"تأیید واقعی",base+".restraintPoints."+i+".verified",p.verified,{select:[["true","تأیید شده"],["false","تأیید نشده"]].map(([v,t])=>[v,t])});
     const del=node("button",{type:"button",class:"secondary"},"حذف نقطه");
     del.addEventListener("click",()=>{const d=parse();d.members[memberId][mode].restraintPoints.splice(i,1);write(d);render();});
     row.appendChild(del);points.appendChild(row);
    });
    const addPoint=node("button",{type:"button",class:"secondary"},"افزودن نقطه مهار");
    addPoint.addEventListener("click",()=>{const d=parse();d.members[memberId][mode].restraintPoints??=[];d.members[memberId][mode].restraintPoints.push({station_m:null,direction:"",restraintType:"",stiffnessValue:null,stiffnessUnit:"",connectionDetail:"",source:"",verified:false});write(d);render();});
    points.appendChild(addPoint);
    if(mode==="lateralTorsional"){
     const load=section(body,"محل اعمال بار نسبت به مرکز برش","برای روش انتخابی، محل اعمال بار و خروج از مرکزیت مستند شود.");
     field(load,"محل اعمال بار",base+".loadApplication.position",s.loadApplication?.position,{select:[["top-flange","بال فوقانی"],["bottom-flange","بال تحتانی"],["shear-center","مرکز برش"],["other","سایر"]].map(x=>x)});
     field(load,"خروج از مرکزیت از مرکز برش (m)",base+".loadApplication.eccentricityFromShearCenter_m",s.loadApplication?.eccentricityFromShearCenter_m,{type:"number"});
     field(load,"مرجع محل بار",base+".loadApplication.source",s.loadApplication?.source,{textarea:true});
    }else{
     const w=section(body,"ثابت تابیدگی","تعیین نیاز به Iw باید بر مبنای روش طراحی انتخابی باشد.");
     field(w,"آیا روش انتخابی به Iw نیاز دارد؟",base+".requiresWarpingConstant",s.requiresWarpingConstant,{select:[["true","بله"],["false","خیر"]].map(([v,t])=>[v,t])});
    }
    const evidence=section(body,"تأیید و منابع کلی");
    field(evidence,"تأیید مهار",base+".restraintVerified",s.restraintVerified,{select:[["true","تأیید شده"],["false","تأیید نشده"]].map(([v,t])=>[v,t])});
    field(evidence,"مرجع مهار",base+".restraintSource",s.restraintSource,{textarea:true});
   }
   const note=node("p",{class:"hint"},"تغییرات این فرم بلافاصله در JSON پروژه ثبت و در ذخیره خودکار/فایل پشتیبان حفظ می‌شود. تکمیل فرم به معنی محاسبه ظرفیت یا PASS نیست.");
   body.appendChild(note);
  }
  memberSelect.addEventListener("change",()=>{selectedMemberId=memberSelect.value;paint();});
  modeSelect.addEventListener("change",()=>{selectedModeKey=modeSelect.value;paint();});
  paint();
 }
 $("memberStabilityTemplateBtn")?.addEventListener("click",()=>setTimeout(render,0));
 $("memberStabilityInput")?.addEventListener("change",()=>{if(!internalWrite)render();});
 $("memberStabilityInput")?.addEventListener("blur",render);
 render();
 root.SahroudMemberStabilityUI={render};
})(typeof globalThis!=="undefined"?globalThis:this);
