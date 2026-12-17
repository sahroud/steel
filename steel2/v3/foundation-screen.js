/* SAHROUD STEEL V3 - preliminary isolated-footing screening.
 * Includes a linear elastic biaxial service-bearing-pressure screen and
 * limited preliminary demand / reinforcement summaries in separate panels.
 * It is NOT a complete footing design or code-compliance verification:
 * settlement, full punching/one-way shear and flexural capacities,
 * reinforcement design/detailing, reliable sliding/overturning resistance,
 * groundwater and seismic effects remain incomplete.
 */
(function () {
 "use strict";
 function assertVerifiedSlsTransfer(pkg){
  const api=window.SahroudFoundationReactionPackage;
  if(!api||typeof api.toFootingServiceDemand!=="function")throw new Error("قرارداد اعتبارسنجی بسته واکنش SLS بارگذاری نشده است.");
  if(!pkg)throw new Error("بسته واکنش SLS مستقل و تأییدشده وارد نشده است؛ ورود دستی یا ترکیب نامزد برای فشار خاک مجاز نیست.");
  const expected={classification:"SLS"};
  if(window.SahroudSteelVerifiedSLSProjectSignature)expected.projectSignature=window.SahroudSteelVerifiedSLSProjectSignature;
  if(window.SahroudSteelVerifiedSLSNodeId)expected.nodeId=window.SahroudSteelVerifiedSLSNodeId;
  return api.toFootingServiceDemand(pkg,expected);
 }
 function assertSlsImportContext(pkg,projectSignature,nodeId){
  if(!projectSignature)throw Error("project signature is required for SLS import");
  if(!nodeId)throw Error("selected support node is required for SLS import");
  if(String(pkg?.nodeId||"")!==String(nodeId))throw Error("SLS package support node does not match the selected project node");
  window.SahroudSteelVerifiedSLSProjectSignature=projectSignature;
  window.SahroudSteelVerifiedSLSNodeId=nodeId;
  return assertVerifiedSlsTransfer(pkg);
 }
 window.SahroudFoundationScreenGuards={assertVerifiedSlsTransfer,assertSlsImportContext};
 const form=document.getElementById("projectForm");
 const button=document.getElementById("foundationScreenBtn");
 const output=document.getElementById("foundationScreenResult");
 if(!form||!button||!output)return;
 const value=n=>{const e=form.elements.namedItem(n);if(!e||String(e.value).trim()==="")return NaN;return Number(e.value);};
 const verifiedUlsDemand=()=>{
  const api=window.SahroudFoundationReactionPackage;
  const pkg=window.SahroudSteelVerifiedULSReactionPackage;
  if(!api||!pkg)throw Error("بسته واکنش ULS تأییدشده و مستقل به نرم‌افزار متصل نیست؛ ورود دستی Pu/Mux/Muz برای کنترل مقاومت مجاز نیست.");
  const expected={classification:"ULS"};
  if(nodeSelect?.value)expected.nodeId=nodeSelect.value;
  if(window.SahroudSteelV3ProjectSignature)expected.projectSignature=window.SahroudSteelV3ProjectSignature;
  const d=api.toFootingDemand(pkg,expected);
  const close=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(b));
  if(!close(value("footingPu"),d.Pu_kN)||!close(value("footingMux"),d.Mux_kNm)||!close(value("footingMuz"),d.Muz_kNm))
   throw Error("Pu/Mux/Muz با بسته ULS تأییدشده، گره و ترکیب "+d.combinationId+" تطابق ندارد؛ مقادیر را از همان بسته وارد کنید.");
  return d;
 };
 const fmt=n=>Number(n).toFixed(2);
 const caseSelect=document.getElementById("foundationReactionCase");
 const nodeSelect=document.getElementById("foundationReactionNode");
 const reactionOutput=document.getElementById("foundationReactionResult");
 const readReactions=()=>{
  if(!caseSelect||!nodeSelect||!reactionOutput)return;
  const previousNode=nodeSelect.value;
  const all=window.SahroudSteelV3AnalysisResults;
  const result=all&&all[caseSelect.value];
  nodeSelect.innerHTML="";
  if(!result||!Array.isArray(result.supportReactionsAll)||!result.supportReactionsAll.length){
   nodeSelect.add(new Option("تحلیلی برای این حالت موجود نیست",""));
   reactionOutput.textContent="ابتدا تحلیل بار سقف را اجرا کنید. فقط واکنش‌های تکیه‌گاهی واقعیِ ذخیره‌شده در همین نشست قابل خواندن‌اند.";
   return;
  }
  result.supportReactionsAll.forEach(r=>nodeSelect.add(new Option("گره "+r.nodeId,""+r.nodeId)));
  if([...nodeSelect.options].some(o=>o.value===previousNode))nodeSelect.value=previousNode;
  reactionOutput.textContent="واکنش‌های حالت انتخاب‌شده آماده‌اند. گره موردنظر را انتخاب کنید.";
 };
 document.getElementById("foundationReactionRefresh")?.addEventListener("click",readReactions);
 caseSelect?.addEventListener("change",readReactions);
 nodeSelect?.addEventListener("change",()=>{
  const r=window.SahroudSteelV3AnalysisResults?.[caseSelect.value]?.supportReactionsAll?.find(x=>String(x.nodeId)===nodeSelect.value);
  if(!r){reactionOutput.textContent="واکنش گره انتخاب‌شده پیدا نشد.";return;}
  const v=r.values;
  reactionOutput.textContent="گره "+r.nodeId+" | نیروها (kN): Fx="+fmt(v[0]/1000)+" ، Fy="+fmt(v[1]/1000)+" ، Fz="+fmt(v[2]/1000)+
   "\nلنگرها (kN.m): Mx="+fmt(v[3]/1000)+" ، My="+fmt(v[4]/1000)+" ، Mz="+fmt(v[5]/1000)+
   "\nمحور قائم مدل Y است. اینها واکنش یک حالت بار منفردند، نه ترکیب بار خدمت.";
 });
 document.getElementById("foundationReactionImport")?.addEventListener("click",()=>{
  const r=window.SahroudSteelV3AnalysisResults?.[caseSelect?.value]?.supportReactionsAll?.find(x=>String(x.nodeId)===nodeSelect?.value);
  if(!r){reactionOutput.textContent="ابتدا تحلیل بار را اجرا و گره تکیه‌گاهی را انتخاب کنید.";return;}
  /* A single load case is not a verified SLS combination; show it, but never transfer it into service-bearing inputs. */
  try{assertVerifiedSlsTransfer({classification:"single-load-case",status:"unverified"});}
  catch(guardError){reactionOutput.textContent="واکنش گره انتخابی قابل مشاهده است، اما انتقال آن به کنترل فشار خاک خدمت مجاز نیست: "+guardError.message;return;}
  const vertical=Number(r.values[1])/1000;
  if(!Number.isFinite(vertical)||vertical<=1e-9){
   reactionOutput.textContent="واکنش قائم این گره فشاریِ مثبت نیست (احتمال کشش/بلندشدگی یا مقدار صفر). برای جلوگیری از تبدیل بلندشدگی به فشار، انتقال انجام نشد.";
   return;
  }
  const fixed=r.fixedDofs||[];
  const hasMx=fixed.includes(3),hasMy=fixed.includes(4),hasMz=fixed.includes(5);
  const foundationMx=hasMx?-Number(r.values[3])/1000:0;
  const foundationMy=hasMy?-Number(r.values[4])/1000:0;
  const foundationMz=hasMz?-Number(r.values[5])/1000:0;
  if(!Number.isFinite(foundationMx)||!Number.isFinite(foundationMz)){reactionOutput.textContent="مؤلفه لنگر نامعتبر است؛ انتقال انجام نشد.";return;}
  const foundationHx=-Number(r.values[0])/1000,foundationHz=-Number(r.values[2])/1000;
  if(!Number.isFinite(foundationHx)||!Number.isFinite(foundationHz)||!Number.isFinite(foundationMy)){reactionOutput.textContent="مؤلفه نیروی افقی یا لنگر پیچشی نامعتبر است؛ انتقال انجام نشد.";return;}
  form.elements.namedItem("footingN").value=String(vertical);
  form.elements.namedItem("footingMx").value=String(foundationMx);
  form.elements.namedItem("footingMz").value=String(foundationMz);
  form.elements.namedItem("footingMy").value=String(foundationMy);
  form.elements.namedItem("footingHx").value=String(foundationHx);
  form.elements.namedItem("footingHz").value=String(foundationHz);
  reactionOutput.textContent="N="+fmt(vertical)+" kN؛ Hx="+fmt(foundationHx)+" kN؛ Hz="+fmt(foundationHz)+" kN؛ Mx="+fmt(foundationMx)+"؛ My پیچشی="+fmt(foundationMy)+"؛ Mz="+fmt(foundationMz)+" kN.m منتقل شد. My حول قائم است و در کنترل فشار زیر پی منظور نمی‌شود؛ کنترل پیچش جداگانه لازم است. این یک حالت بار منفرد است.";
 });

 /* User-entered factors only; this module does not prescribe code combinations. */
 const comboButton=document.getElementById("reactionComboCalculate");
 const comboOut=document.getElementById("reactionComboResult");
 const comboCases=["DEAD_ROOF","LIVE_ROOF","BALANCED_SNOW_ROOF","WIND_FROM_LEFT","WIND_FROM_RIGHT","WIND_FROM_FRONT","WIND_FROM_REAR"];
 const comboLabels={DEAD_ROOF:"G",LIVE_ROOF:"Q",BALANCED_SNOW_ROOF:"S",WIND_FROM_LEFT:"W+X",WIND_FROM_RIGHT:"W−X",WIND_FROM_FRONT:"W+Z",WIND_FROM_REAR:"W−Z"};
 const getCombo=()=>{
  const selectedNode=nodeSelect?.value;
  if(!selectedNode)throw Error("ابتدا تحلیل بار را اجرا و گره تکیه‌گاهی را انتخاب کنید.");
  const factors={};
  for(const name of comboCases){
   const el=document.getElementById("factor"+name);
   if(!el||String(el.value).trim()===""||!Number.isFinite(Number(el.value)))throw Error("ضریب "+comboLabels[name]+" را صریحاً وارد کنید؛ برای ضریب صفر عدد 0 بنویسید.");
   factors[name]=Number(el.value);
  }
  const all=window.SahroudSteelV3AnalysisResults;
  const total=[0,0,0,0,0,0];
  const detail=[];
  for(const name of comboCases){
   const result=all?.[name];
   const reaction=result?.supportReactionsAll?.find(x=>String(x.nodeId)===selectedNode);
   if(!reaction)throw Error("واکنش حالت "+comboLabels[name]+" برای این گره موجود نیست؛ هر هفت حالت بار باید تحلیل شده باشند.");
   if(!Array.isArray(reaction.values)||reaction.values.length!==6||!reaction.values.every(Number.isFinite))throw Error("بردار واکنش حالت "+comboLabels[name]+" ناقص یا نامعتبر است؛ ترکیب متوقف شد تا مؤلفه نامعلوم به‌اشتباه صفر فرض نشود.");
   for(let i=0;i<6;i++)total[i]+=factors[name]*reaction.values[i];
   detail.push(comboLabels[name]+"="+factors[name]);
  }
  return {nodeId:selectedNode,factors,total,name:document.getElementById("reactionComboName")?.value||"ترکیب کاربر",detail};
 };

 const comboStore=document.getElementById("reactionComboStore");
 const comboEnvelope=document.getElementById("reactionComboEnvelope");
 const comboList=document.getElementById("reactionComboList");
 const envelopeOut=document.getElementById("reactionComboEnvelopeResult");
 const comboStorageKey="sahroudSteel.v3.reactionCombos";
 const comboStoreApi=window.SahroudSteelReactionComboStore;
 const reactionTransferFields=new Set(["footingN","footingMx","footingMz","footingMy","footingHx","footingHz"]);
 const projectSignatureElements=Array.from(form.elements).filter(el=>!reactionTransferFields.has(String(el.name||"")));
 const currentProjectSignature=()=>comboStoreApi?comboStoreApi.signature(projectSignatureElements):"";
 document.getElementById("foundationSlsPackageImportFile")?.addEventListener("change",async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{
   if(file.size>2*1024*1024)throw Error("حجم فایل از 2 مگابایت بیشتر است.");
   const projectSignature=currentProjectSignature();
   const selectedNode=String(nodeSelect?.value||"").trim();
   if(!projectSignature)throw Error("امضای ورودی‌های پروژه قابل محاسبه نیست؛ بارگذاری بسته متوقف شد.");
   if(!selectedNode)throw Error("ابتدا تحلیل را اجرا و گره تکیه‌گاهی مقصد را انتخاب کنید.");
   const pkg=JSON.parse(await file.text());
   if(String(pkg.nodeId||"")!==selectedNode)throw Error("گره بسته SLS با گره انتخاب‌شده در پروژه یکسان نیست.");
   const demand=assertSlsImportContext(pkg,projectSignature,selectedNode);
   window.SahroudSteelVerifiedSLSReactionPackage=pkg;
   for(const [name,val] of [["footingN",demand.N_kN],["footingMx",demand.Mx_kNm],["footingMz",demand.Mz_kNm],["footingHx",demand.Hx_kN],["footingMy",demand.My_kNm],["footingHz",demand.Hz_kN]])form.elements.namedItem(name).value=String(val);
   if(reactionOutput)reactionOutput.textContent="بسته SLS مستقل اعتبارسنجی شد؛ گره "+demand.nodeId+" | ترکیب "+demand.combinationId+" | مرجع "+pkg.sourceReference+". مقادیر خدمت از بسته وارد شدند. اعتبار واقعی بازبینی باید خارج از نرم‌افزار احراز شود.";
   if(output)output.textContent="بسته SLS تأییدشده بارگذاری شد؛ برای غربال مقدماتی فشار زیر پی، کنترل را اجرا کنید.";
  }catch(err){window.SahroudSteelVerifiedSLSReactionPackage=null;window.SahroudSteelVerifiedSLSProjectSignature=null;window.SahroudSteelVerifiedSLSNodeId=null;if(reactionOutput)reactionOutput.textContent="بسته SLS رد شد: "+err.message;}
  finally{e.target.value="";}
 });
 const storedCombos=comboStoreApi?comboStoreApi.load(window.localStorage,comboStorageKey,currentProjectSignature()):[];
 const persistStoredCombos=()=>comboStoreApi?comboStoreApi.save(window.localStorage,comboStorageKey,currentProjectSignature(),storedCombos):false;
 if(storedCombos.length&&comboList){
  comboList.textContent=storedCombos.map((x,i)=>(i+1)+") "+x.name+" | گره "+x.nodeId+" | "+x.detail.join("، ")+" | بازیابی‌شده از ذخیره محلی").join("\n");
  if(envelopeOut)envelopeOut.textContent="ترکیبات قبلی همین پروژه بازیابی شدند؛ برای پوش، حداقل دو ترکیب هم‌گره لازم است.";
 }
 comboStore?.addEventListener("click",()=>{
  try{
   const r=getCombo();
   const signature=currentProjectSignature();
   if(storedCombos.length&&storedCombos.some(x=>x.projectSignature!==signature))storedCombos.length=0;
   if(storedCombos.some(x=>x.nodeId===r.nodeId&&x.name===r.name))throw Error("ترکیبی با همین نام برای این گره قبلاً ثبت شده است.");
   storedCombos.push({...r,total:[...r.total],projectSignature:signature,createdAt:new Date().toISOString()});
   window.SahroudSteelV3ReactionCombos=storedCombos;
   const persisted=persistStoredCombos();
   comboList.textContent=storedCombos.map((x,i)=>(i+1)+") "+x.name+" | گره "+x.nodeId+" | "+x.detail.join("، ")).join("\n");
   envelopeOut.textContent="ترکیب ثبت شد"+(persisted?" و در حافظه محلی همین پروژه ذخیره شد.":"؛ ذخیره پایدار مرورگر در دسترس نبود.")+" برای پوش، حداقل دو ترکیب برای یک گره ثبت کنید.";
  }catch(e){envelopeOut.textContent="ثبت ترکیب ناموفق: "+e.message;}
 });
 comboEnvelope?.addEventListener("click",()=>{
  try{
   const node=nodeSelect?.value;
   const signature=currentProjectSignature();
   const items=storedCombos.filter(x=>x.nodeId===node&&x.projectSignature===signature);
   if(items.length<2)throw Error("برای محاسبه پوش، حداقل دو ترکیب ثبت‌شده برای گره انتخاب‌شده لازم است.");
   const labels=["Fx (kN)","Fy (kN)","Fz (kN)","Mx (kN.m)","My (kN.m)","Mz (kN.m)"];
   const lines=["پوش جبری ترکیبات ثبت‌شده — گره "+node];
   for(let j=0;j<6;j++){
    const vals=items.map(x=>({name:x.name,v:x.total[j]/1000}));
    const min=vals.reduce((a,b)=>b.v<a.v?b:a),max=vals.reduce((a,b)=>b.v>a.v?b:a);
    lines.push(labels[j]+": حداقل "+fmt(min.v)+" ("+min.name+") | حداکثر "+fmt(max.v)+" ("+max.name+")");
   }
   lines.push("تعداد ترکیبات: "+items.length);
   lines.push("این پوش فقط بین ترکیبات دستیِ ثبت‌شده محاسبه شده و پوش آیین‌نامه‌ای کامل نیست. ترکیبات باید از نظر مبنا، ضرایب، جهت باد، نوع خدمت/مقاومت و همزمانی توسط مهندس کنترل شوند.");
   envelopeOut.textContent=lines.join("\n");
  }catch(e){envelopeOut.textContent="پوش محاسبه نشد: "+e.message;}
 });

 document.getElementById("reactionComboBuildCandidate")?.addEventListener("click",()=>{
  const api=window.SahroudFoundationReactionPackage;
  api?.clearActiveCandidate?.();
  try{
   const r=getCombo();
   if(!api)throw Error("ماژول قرارداد بسته واکنش بارگذاری نشده است.");
   const loadCases=comboCases.map(caseId=>({caseId,factor:r.factors[caseId]}));
   const pkg=api.buildCandidate(window.SahroudSteelV3AnalysisResults,{
    classification:"ULS",nodeId:r.nodeId,projectSignature:currentProjectSignature(),
    combinationId:r.name,loadCases,analysisId:"V3-current-session",analysisVersion:"V3 linear first-order",
    createdAt:new Date().toISOString()
   });
   api.setActiveCandidate(pkg);
   window.SahroudSteelCandidateULSReactionPackage=pkg;
   window.SahroudSteelCandidateReactionPackage=pkg;
   comboOut.textContent="بسته نامزد ULS ساخته شد؛ وضعیت آن UNVERIFIED است و برای کنترل مقاومت قابل انتقال نیست.\n"+
    "گره: "+pkg.nodeId+" | ترکیب: "+pkg.combinationId+"\n"+
    "واکنش‌ها (kN و kN.m): "+pkg.reaction.values.map((v,i)=>api.COMPONENTS[i]+"="+fmt(v)).join(" | ")+"\n"+
    "ضرایب دستی‌اند و مبنای آیین‌نامه‌ای تأیید نشده است. بسته فقط برای بازبینی و ثبت مرجع استفاده شود.\n"+
    JSON.stringify(pkg,null,2);
  }catch(e){comboOut.textContent="ساخت بسته نامزد ناموفق: "+e.message;}
 });
 document.getElementById("reactionComboBuildSlsCandidate")?.addEventListener("click",()=>{
  const api=window.SahroudFoundationReactionPackage;
  api?.clearActiveCandidate?.();
  try{
   const r=getCombo();
   if(!api)throw Error("ماژول قرارداد بسته واکنش بارگذاری نشده است.");
   const loadCases=comboCases.map(caseId=>({caseId,factor:r.factors[caseId]}));
   const pkg=api.buildServiceCandidate(window.SahroudSteelV3AnalysisResults,{
    classification:"SLS",nodeId:r.nodeId,projectSignature:currentProjectSignature(),
    combinationId:r.name,loadCases,analysisId:"V3-current-session",analysisVersion:"V3 linear first-order",
    createdAt:new Date().toISOString()
   });
   api.setActiveCandidate(pkg);
   window.SahroudSteelCandidateReactionPackage=pkg;
   window.SahroudSteelCandidateSLSReactionPackage=pkg;
   comboOut.textContent="بسته نامزد SLS ساخته شد؛ وضعیت UNVERIFIED است و برای کنترل فشار خاک خدمت قابل انتقال نیست.\n"+
    "گره: "+pkg.nodeId+" | ترکیب: "+pkg.combinationId+"\n"+
    "واکنش‌ها (kN و kN.m): "+pkg.reaction.values.map((v,i)=>api.COMPONENTS[i]+"="+fmt(v)).join(" | ")+"\n"+
    "ضرایب دستی‌اند؛ مبنای آیین‌نامه‌ای و خدمت‌پذیری باید مستقل بررسی شوند.\n"+
    JSON.stringify(pkg,null,2);
  }catch(e){comboOut.textContent="ساخت بسته نامزد SLS ناموفق: "+e.message;}
 });
 document.getElementById("reactionCandidateExport")?.addEventListener("click",()=>{
  try{
   const api=window.SahroudFoundationReactionPackage;
   const pkg=api?.getActiveCandidate?.();
   if(!api||!pkg)throw Error("ابتدا بسته نامزد SLS یا ULS را بسازید یا از فایل بارگذاری کنید.");
   const json=pkg.classification==="SLS"?api.serializeServiceCandidate(pkg):api.serializeCandidate(pkg);
   const blob=new Blob([json],{type:"application/json;charset=utf-8"});
   const url=URL.createObjectURL(blob);
   const a=document.createElement("a");
   a.href=url;
   a.download="SAHROUD-"+pkg.classification+"-CANDIDATE-"+String(pkg.combinationId).replace(/[^a-zA-Z0-9_-]/g,"_")+".json";
   document.body.appendChild(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
   comboOut.textContent="فایل JSON بسته نامزد "+pkg.classification+" ذخیره شد. وضعیت همچنان UNVERIFIED است و به کنترل طراحی منتقل نمی‌شود.\n"+json;
  }catch(e){comboOut.textContent="خروجی JSON ناموفق: "+e.message;}
 });
 const candidateImport=document.getElementById("reactionCandidateImportFile");
 candidateImport?.addEventListener("change",async()=>{
  const file=candidateImport.files?.[0];
  if(!file)return;
  const activeApi=window.SahroudFoundationReactionPackage;
  activeApi?.clearActiveCandidate?.();
  try{
   if(file.size>2*1024*1024)throw Error("حجم فایل از 2 مگابایت بیشتر است.");
   const api=window.SahroudFoundationReactionPackage;
   if(!api)throw Error("ماژول قرارداد بسته واکنش بارگذاری نشده است.");
   const rawText=await file.text();
   const rawPackage=JSON.parse(rawText);
   const pkg=rawPackage.classification==="SLS"?api.parseServiceCandidate(rawText):api.parseCandidate(rawText);
   api.setActiveCandidate(pkg);
   window.SahroudSteelCandidateReactionPackage=pkg;
   if(pkg.classification==="ULS")window.SahroudSteelCandidateULSReactionPackage=pkg;
   if(pkg.classification==="SLS")window.SahroudSteelCandidateSLSReactionPackage=pkg;
   const sameProject=pkg.projectSignature===currentProjectSignature();
   comboOut.textContent="بسته نامزد از فایل بازیابی شد؛ وضعیت UNVERIFIED باقی ماند.\n"+
    "تطبیق امضای پروژه جاری: "+(sameProject?"مطابق":"نامطابق/قابل احراز نیست")+"\n"+
    "گره: "+pkg.nodeId+" | ترکیب: "+pkg.combinationId+"\n"+
    "واکنش‌ها (kN و kN.m): "+pkg.reaction.values.map((v,i)=>api.COMPONENTS[i]+"="+fmt(v)).join(" | ")+"\n"+
    "این بازیابی صرفاً برای مشاهده و بازبینی است؛ بسته وارد متغیر تأییدشده نشده و قابل انتقال به کنترل مقاومت نیست.";
  }catch(e){comboOut.textContent="بارگذاری بسته نامزد رد شد: "+e.message;}
  finally{candidateImport.value="";}
 });

 comboButton?.addEventListener("click",()=>{
  try{
   const r=getCombo();
   window.SahroudSteelV3CombinedReaction=r;
   comboOut.textContent="ترکیب خطی واکنش‌ها برای گره "+r.nodeId+" ("+r.name+")\n"+
    r.detail.join(" ، ")+"\n"+
    "Fx="+fmt(r.total[0]/1000)+" kN | Fy="+fmt(r.total[1]/1000)+" kN | Fz="+fmt(r.total[2]/1000)+" kN\n"+
    "Mx="+fmt(r.total[3]/1000)+" kN.m | My="+fmt(r.total[4]/1000)+" kN.m | Mz="+fmt(r.total[5]/1000)+" kN.m\n"+
    "این فقط جمع جبری حالت‌های خطی با ضرایب دستی است؛ اعتبار آیین‌نامه‌ای، همزمانی حالت‌ها، علامت‌گذاری و ترکیب بار خدمت/مقاومت را کاربر باید از مرجع رسمی کنترل کند.";
  }catch(e){comboOut.textContent="ترکیب محاسبه نشد: "+e.message;}
 });
 document.getElementById("reactionComboTransferN")?.addEventListener("click",()=>{
  try{
   const r=getCombo();
   /* The manual seven-case calculator is deliberately unverified; never route it into SLS bearing inputs. */
   assertVerifiedSlsTransfer({classification:"user-defined-unverified",status:"not-verified"});
   window.SahroudSteelV3CombinedReaction=r;
   const n=r.total[1]/1000;
   if(!(n>1e-9))throw Error("Fy ترکیبی فشاریِ مثبت نیست؛ انتقال برای جلوگیری از تبدیل کشش/بلندشدگی به فشار متوقف شد.");
   const hasMx=r.total.length===6&&r.factors&&comboCases.every(name=>window.SahroudSteelV3AnalysisResults?.[name]?.supportReactionsAll?.find(x=>String(x.nodeId)===r.nodeId)?.fixedDofs?.includes(3));
   const hasMy=r.total.length===6&&r.factors&&comboCases.every(name=>window.SahroudSteelV3AnalysisResults?.[name]?.supportReactionsAll?.find(x=>String(x.nodeId)===r.nodeId)?.fixedDofs?.includes(4));
   const hasMz=r.total.length===6&&r.factors&&comboCases.every(name=>window.SahroudSteelV3AnalysisResults?.[name]?.supportReactionsAll?.find(x=>String(x.nodeId)===r.nodeId)?.fixedDofs?.includes(5));
   const mx=hasMx?-r.total[3]/1000:0,my=hasMy?-r.total[4]/1000:0,mz=hasMz?-r.total[5]/1000:0;
   if(!Number.isFinite(mx)||!Number.isFinite(mz))throw Error("لنگر ترکیبی نامعتبر است.");
   const hx=-r.total[0]/1000,hz=-r.total[2]/1000;
   if(!Number.isFinite(hx)||!Number.isFinite(hz)||!Number.isFinite(my))throw Error("نیروی افقی یا لنگر پیچشی ترکیبی نامعتبر است.");
   form.elements.namedItem("footingN").value=String(n);
   form.elements.namedItem("footingMx").value=String(mx);
   form.elements.namedItem("footingMz").value=String(mz);
   form.elements.namedItem("footingMy").value=String(my);
   form.elements.namedItem("footingHx").value=String(hx);
   form.elements.namedItem("footingHz").value=String(hz);
   comboOut.textContent="N="+fmt(n)+" kN؛ Hx="+fmt(hx)+" kN؛ Hz="+fmt(hz)+" kN؛ Mx="+fmt(mx)+"؛ My پیچشی="+fmt(my)+"؛ Mz="+fmt(mz)+" kN.m منتقل شد. My حول قائم است و کنترل پیچش جداگانه می‌خواهد؛ اعتبار آیین‌نامه‌ای ترکیب تضمین نشده است.";
  }catch(e){comboOut.textContent="انتقال انجام نشد: "+e.message;}
 });


 const shearBtn=document.getElementById("foundationShearDemandBtn");
 const shearOut=document.getElementById("foundationShearDemandResult");
 shearBtn?.addEventListener("click",()=>{
  try{
   const B=value("footingWidth"),L=value("footingLength"),h=value("footingThickness"),d=value("footingEffectiveDepth");
   const cx=value("columnWidthX"),cz=value("columnWidthZ"),Pu=value("footingPu");
   /* These are factored moments from the SAME ultimate combination as Pu.
      Do not reuse service-level reaction moments from the bearing screen. */
   const Mux=value("footingMux"),Muz=value("footingMuz");
   const verifiedDemand=verifiedUlsDemand();
   const missing=[];
   if(!(B>0))missing.push("عرض پی B");
   if(!(L>0))missing.push("طول پی L");
   if(!(h>0))missing.push("ضخامت کل پی h");
   if(!(d>0))missing.push("عمق مؤثر d");
   if(!(cx>0))missing.push("عرض ستون در X");
   if(!(cz>0))missing.push("بعد ستون در Z");
   if(!(Pu>0))missing.push("نیروی محوری ضریب‌دار Pu");
   if(!Number.isFinite(Mux))missing.push("لنگر ضریب‌دار Mux");
   if(!Number.isFinite(Muz))missing.push("لنگر ضریب‌دار Muz");
   if(missing.length)throw Error("ورودی‌های لازم کامل نیست: "+missing.join("، "));
   if(d>=h)throw Error("عمق مؤثر d باید از ضخامت کل پی h کمتر باشد.");
   if(cx>=B||cz>=L)throw Error("ابعاد ستون/پدستال باید از ابعاد پی کوچک‌تر باشد.");
   const edgeX=(B-cx)/2,edgeZ=(L-cz)/2;
   if(edgeX<=0||edgeZ<=0)throw Error("ستون/پدستال باید کاملاً داخل محدوده پی باشد.");
   if(edgeX<d/2||edgeZ<d/2)throw Error("ستون به لبه پی نزدیک است؛ محیط بحرانی پانچ ناقص می‌شود. برای پانچ لبه‌ای/گوشه‌ای باید محیط بریده‌شده محاسبه شود.");
   const A=B*L,q0=Pu/A;
   /* Linear elastic full-contact pressure plane. x is across B, z along L. */
   const gx=12*Muz/(L*B*B*B),gz=12*Mux/(B*L*L*L);
   const qmax=q0+Math.abs(gx)*B/2+Math.abs(gz)*L/2;
   const qmin=q0-Math.abs(gx)*B/2-Math.abs(gz)*L/2;
   if(!(qmin>=-1e-9))throw Error("با این Pu و Mux/Muz فشار گوشه‌ای منفی می‌شود (احتمال بلندشدگی). تحلیل تماس جزئی خاک در این نسخه پشتیبانی نمی‌شود؛ تقاضای برش/پانچ متوقف شد.");
   const pressureAt=(x,z)=>q0+gx*x+gz*z;
   const stripForce=(x1,x2,z1,z2)=>{
    const area=(x2-x1)*(z2-z1);
    return area*pressureAt((x1+x2)/2,(z1+z2)/2);
   };
   const aX=edgeX-d,aZ=edgeZ-d;
   const vx=aX>0?Math.max(
    Math.abs(stripForce(cx/2+d,B/2,-L/2,L/2)),
    Math.abs(stripForce(-B/2,-cx/2-d,-L/2,L/2))
   ):null;
   const vz=aZ>0?Math.max(
    Math.abs(stripForce(-B/2,B/2,cz/2+d,L/2)),
    Math.abs(stripForce(-B/2,B/2,-L/2,-cz/2-d))
   ):null;
   const inside=(cx+d)*(cz+d);
   const b0=2*(cx+cz+2*d);
   const soilInside=stripForce(-(cx+d)/2,(cx+d)/2,-(cz+d)/2,(cz+d)/2);
   const VuPunch=Pu-soilInside;
   if(!(VuPunch>=-1e-8))throw Error("تقاضای پانچ نامعتبر به دست آمد؛ ورودی‌ها و علامت لنگرها را بررسی کنید.");
   let punchingReport="پانچ: کنترل ظرفیت در این مرحله انجام نشد.";
   const punchingEngine=window.SahroudSteelFoundationPunching;
   if(form.elements.namedItem("footingBehavior")?.value!=="two-way"){
    punchingReport="پانچ: نوع عملکرد یک‌طرفه انتخاب شده است؛ این موتور محدود فقط برای پی منفرد دوطرفه تعریف شده و کنترل ظرفیت انجام نشد.";
   }else if(!punchingEngine){
    punchingReport="پانچ: موتور کنترل ظرفیت بارگذاری نشده است.";
   }else{
    try{
     const punch=punchingEngine.design({Pu,q:q0,B,L,cx,cz,d:d*1000,fc:value("footingFc"),fy:value("footingFy"),Mux,Muz,gx,gz});
     punchingReport=[
      "وضعیت پانچ: NOT_ASSESSABLE — تعمیم روش انتقال لنگر به پی منفرد هنوز تأیید نشده است.",
      "مقایسه عددی غربال (نه قبولی/رد طراحی): "+(punch.screeningComparison?"تقاضای محاسباتی از حد غربال بیشتر نیست":"تقاضای محاسباتی از حد غربال بیشتر است")+" | نسبت Vu/φVc="+fmt(punch.screeningRatio),
      "مقطع بحرانی در فاصله d/2 از وجه ستون: b0="+fmt(punch.b0)+" mm | A داخل="+fmt(punch.area)+" m² | Vu="+fmt(punch.Vu)+" kN | vu="+fmt(punch.vu)+" MPa",
      "vuv مستقیم="+fmt(punch.vuv)+" MPa | سهم برش لنگر X="+fmt(punch.shearFromMx)+" MPa | سهم برش لنگر Z="+fmt(punch.shearFromMz)+" MPa | vu,max="+fmt(punch.vu)+" MPa",
      "γf="+fmt(punch.gammaF)+" | γv="+fmt(punch.gammaV)+" | MscX="+fmt(punch.MscX)+" kN.m | MscZ="+fmt(punch.MscZ)+" kN.m | γfMscX="+fmt(punch.flexuralTransferX)+" kN.m | γfMscZ="+fmt(punch.flexuralTransferZ)+" kN.m | Jc="+fmt(punch.Jc)+" mm⁴",
      "λs="+fmt(punch.lambdaS)+" | β="+fmt(punch.beta)+" | αs="+fmt(punch.alphaS)+" | vc حاکم="+fmt(punch.vc)+" MPa | φ="+fmt(punch.phi)+" | φvc="+fmt(punch.phiVc)+" MPa",
      "آستانه بند 10-7-2 با vuv مستقیم: "+fmt(punch.minSteelThreshold)+" MPa؛ "+(punch.relation3_10Applies?"رابطه 3-10 فعال است؛ As,min برای نوار یک‌متری="+fmt(punch.AsMinRelation3_10)+" mm²/m":"رابطه 3-10 فعال نیست؛ حداقل پایه 0.0018Ag ملاک اولیه می‌ماند."),
      punch.scope
     ].join("\n");
    }catch(punchError){punchingReport="کنترل ظرفیت پانچ انجام نشد: "+punchError.message;}
   }
   let oneWayReport="ظرفیت برش یک‌طرفه محاسبه نشد؛ ابتدا تقاضای خمش و آرایش واقعی میلگردهای دو راستا را ثبت کنید.";
   if(vx!==null&&vz!==null&&window.SahroudSteelFoundationOneWayShear){
    try{
     const diaX=value("footingBarDiaX"),spacingX=value("footingBarSpacingX");
     const diaZ=value("footingBarDiaZ"),spacingZ=value("footingBarSpacingZ");
     if(!(diaX>0&&spacingX>0&&diaZ>0&&spacingZ>0))throw Error("برای برش، قطر و فاصله واقعی میلگردهای هر دو راستا باید مثبت باشند.");
     // Shear concrete contribution uses longitudinal steel actually laid out, not required As.
     const providedAsX=Math.PI*diaX*diaX*250/spacingX;
     const providedAsZ=Math.PI*diaZ*diaZ*250/spacingZ;
     const oneWay=window.SahroudSteelFoundationOneWayShear.design({
      VuX:vx,VuZ:vz,d:d*1000,fc:value("footingFc"),
      AsX:providedAsX,AsZ:providedAsZ,B,L,
      fyt:value("footingShearFy")
     });
     const line=(r)=>{const state=r.status==="one_way_shear_fail"?"مقاومت بتن کافی نیست؛ Av/s مقاومتی="+fmt(r.AvOverSStrength)+" و حداقل="+fmt(r.AvOverSMin)+"؛ مقدار لازم="+fmt(r.AvOverSReq)+" mm²/mm":"مقاومت بتن در این غربال کافی است و حداقل آرماتور برشی طبق آستانه بند ۹-۶-۲ فعال نشده است";return r.axis+": Vu="+fmt(r.Vu)+" kN | Vc="+fmt(r.Vc)+" kN | φVc="+fmt(r.phiVc)+" kN | ρ="+r.rho.toExponential(3)+" | λs="+fmt(r.lambdaS)+" | "+state+" | آستانه بند ۹-۶-۲ (Vu>φVc)="+fmt(r.shearMinThreshold)+" kN"+(r.minShearTrigger?" (فعال)":" (غیرفعال)")+". "+r.note;};
     oneWayReport=["کنترل برش یک‌طرفه غیرفعال است؛ موتور قدیمی آبا تا تطبیق با مبحث نهم قابل استفاده نیست؛ As طولی از قطر/فاصله واقعی ثبت‌شده استخراج شده است؛ ضریب φ="+fmt(oneWay.phi),line(oneWay.X),line(oneWay.Z),oneWay.scope].join("\n");
    }catch(oneWayError){oneWayReport="کنترل ظرفیت برش یک‌طرفه انجام نشد: "+oneWayError.message+"؛ عمق مؤثر واردشده باید کمترین عمق مؤثر دو راستا باشد.";}
   }
   shearOut.textContent=[
    "غربال تقاضای برش یک‌طرفه و پانچ",
    punchingReport,
    oneWayReport,
    "فرض: توزیع خطی فشار زیر پی با تماس کامل؛ Pu و Mux/Muz باید از یک ترکیب بار ضریب‌دار واحد باشند.",
    "بسته ULS تأییدشده: "+verifiedDemand.combinationId+" | گره: "+verifiedDemand.nodeId+" | مرجع پروژه: "+verifiedDemand.projectSignature,
     "Pu="+fmt(Pu)+" kN | Mux="+fmt(Mux)+" kN.m | Muz="+fmt(Muz)+" kN.m",
    "فشار گوشه‌ای خطی: qmin="+fmt(qmin)+" و qmax="+fmt(qmax)+" kPa؛ فشار منفی/بلندشدگی مجاز نیست.",
    "برش یک‌طرفه X در فاصله d از وجه ستون: "+(vx!==null?"بیشینه دو سمت = "+fmt(vx)+" kN":"مقطع بحرانی در بیرون محدوده پی است؛ رابطه طره‌ای قابل اعمال نیست."),
    "برش یک‌طرفه Z در فاصله d از وجه ستون: "+(vz!==null?"بیشینه دو سمت = "+fmt(vz)+" kN":"مقطع بحرانی در بیرون محدوده پی است؛ رابطه طره‌ای قابل اعمال نیست."),
    "پانچ با محیط کامل در فاصله d/2 از وجه ستون: b0="+fmt(b0)+" m | سطح داخل محیط="+fmt(inside)+" m² | واکنش خاک داخل محیط="+fmt(soilInside)+" kN | Vu,punch="+fmt(Math.max(0,VuPunch))+" kN",
    "عمق مؤثر d="+fmt(d)+" m | ضخامت کل h="+fmt(h)+" m",
    "این خروجی شامل کنترل محدود مقاومت بتن در برش یک‌طرفه و مؤلفه برشی پانچ در دامنه اعلام‌شده است؛ اما حداقل و جزئیات آرماتور برشی، مقاومت خمشی لازم برای سهم انتقال γfMsc، اثر وزن پی/خاک، مهاری آرماتورها و سایر کنترل‌های نهایی هنوز کامل نیستند.",
    "برای پانچ ستون‌های لبه‌ای/گوشه‌ای، تماس جزئی، پی‌های نامنظم و بارگذاری خارج از مرکز پیچیده‌تر، محاسبه تخصصی جداگانه لازم است."
   ].join("\n");
  }catch(e){if(shearOut)shearOut.textContent="محاسبه انجام نشد: "+e.message;}
 });
 const flexBtn=document.getElementById("foundationFlexureDemandBtn");
 const flexOut=document.getElementById("foundationFlexureDemandResult");
 flexBtn?.addEventListener("click",()=>{
  try{
   const B=value("footingWidth"),L=value("footingLength"),cx=value("columnWidthX"),cz=value("columnWidthZ"),Pu=value("footingPu");
   const Mux=value("footingMux"),Muz=value("footingMuz"),d=value("footingEffectiveDepth")*1000,h=value("footingThickness")*1000;
   verifiedUlsDemand();
   const fc=value("footingFc"),fy=value("footingFy");
   const missing=[];
   if(!(B>0))missing.push("عرض پی B");
   if(!(L>0))missing.push("طول پی L");
   if(!(cx>0))missing.push("عرض ستون در X");
   if(!(cz>0))missing.push("بعد ستون در Z");
   if(!(Pu>0))missing.push("نیروی محوری ضریب‌دار Pu");
   if(!Number.isFinite(Mux))missing.push("لنگر ضریب‌دار Mux");
   if(!Number.isFinite(Muz))missing.push("لنگر ضریب‌دار Muz");
   if(!(d>0))missing.push("عمق مؤثر d");
   if(!(h>0))missing.push("ضخامت کل پی h");
   if(!(fc>0))missing.push("مقاومت فشاری بتن fc'");
   if(!(fy>0))missing.push("مقاومت تسلیم میلگرد fy");
   if(missing.length)throw Error("ورودی‌های لازم کامل نیست: "+missing.join("، "));
   if(cx>=B||cz>=L)throw Error("ابعاد ستون/پدستال باید از ابعاد پی کوچک‌تر باشد.");
   const edgeX=(B-cx)/2,edgeZ=(L-cz)/2;
   if(edgeX<=0||edgeZ<=0)throw Error("ستون باید کاملاً داخل پی باشد.");
   const q0=Pu/(B*L),gx=12*Muz/(L*B*B*B),gz=12*Mux/(B*L*L*L);
   const qmin=q0-Math.abs(gx)*B/2-Math.abs(gz)*L/2;
   const qmax=q0+Math.abs(gx)*B/2+Math.abs(gz)*L/2;
   if(qmin<-1e-9)throw Error("فشار گوشه‌ای منفی است؛ تماس جزئی/بلندشدگی در این محاسبه پشتیبانی نمی‌شود.");
   const q=(x,z)=>q0+gx*x+gz*z;
   const integrate=(a,b,fn)=>{const m=(a+b)/2;return (b-a)*(fn(a)+4*fn(m)+fn(b))/6;};
   const mxPerM=z=>({pos:integrate(cx/2,B/2,x=>q(x,z)*(x-cx/2)),neg:integrate(-B/2,-cx/2,x=>q(x,z)*(-cx/2-x))});
   const mzPerM=x=>({pos:integrate(cz/2,L/2,z=>q(x,z)*(z-cz/2)),neg:integrate(-L/2,-cz/2,z=>q(x,z)*(-cz/2-z))});
   const maxAbs=arr=>Math.max(...arr.flatMap(v=>[Math.abs(v.pos),Math.abs(v.neg)]));
   const MuX=maxAbs([mxPerM(-L/2),mxPerM(L/2)]);
   const MuZ=maxAbs([mzPerM(-B/2),mzPerM(B/2)]);
   if(!window.SahroudSteelFoundationFlexure)throw Error("موتور مقاومت خمشی قدیمی بارگذاری نشده است؛ تطبیق با مبحث نهم لازم است.");
   // Do not feed the unvalidated punching analogy relation 3-10 into
   // the flexural minimum-steel design. Keep the footing-specific baseline only.
   const designX=window.SahroudSteelFoundationFlexure.design({Mu:MuX,d,h,fc,fy});
   const designZ=window.SahroudSteelFoundationFlexure.design({Mu:MuZ,d,h,fc,fy});
   const asX=Math.ceil(designX.As),asZ=Math.ceil(designZ.As);
   const fieldX=document.getElementById("footingAsReqX"),fieldZ=document.getElementById("footingAsReqZ");
   if(!fieldX||!fieldZ)throw Error("فیلدهای سطح فولاد دو راستا در فرم پیدا نشدند.");
   fieldX.value=String(asX);fieldZ.value=String(asZ);
   flexOut.textContent=[
    "تقاضای خمشی و فولاد لازم از مقاومت مقطع نواری — محاسبه خمش غیرفعال است؛ موتور قدیمی تا بازنویسی بر مبنای مبحث نهم قابل استفاده نیست",
    "فرض: فشار خطی زیر پی و تماس کامل؛ Pu و Mux/Muz باید از یک ترکیب بار ضریب‌دار واحد باشند.",
    "Pu="+fmt(Pu)+" kN | Mux="+fmt(Mux)+" kN.m | Muz="+fmt(Muz)+" kN.m | qmin="+fmt(qmin)+" تا qmax="+fmt(qmax)+" kPa.",
    "تقاضای خمشی X: MuX="+fmt(MuX)+" kN.m/m | As مقاومت="+fmt(designX.AsStrength)+" mm²/m | As حداقل="+fmt(designX.AsMin)+" mm²/m | As حاکم="+fmt(designX.As)+" mm²/m | φMn با فولاد حاکم="+fmt(designX.governingPhiMn)+" kN.m/m | εt="+designX.governingEpsT.toExponential(3)+".",
    "تقاضای خمشی Z: MuZ="+fmt(MuZ)+" kN.m/m | As مقاومت="+fmt(designZ.AsStrength)+" mm²/m | As حداقل="+fmt(designZ.AsMin)+" mm²/m | As حاکم="+fmt(designZ.As)+" mm²/m | φMn با فولاد حاکم="+fmt(designZ.governingPhiMn)+" kN.m/m | εt="+designZ.governingEpsT.toExponential(3)+".",
    "As حاکم به‌صورت خودکار در فیلدهای As موردنیاز X و Z قرار گرفت تا آرایش هندسی و BBS با این مقدار مقایسه شود.",
    "رابطه ۳-۱۰ ویژه پانچ به دلیل تأیید نشدن تعمیم روش پانچ به پی منفرد، در حداقل فولاد به‌صورت خودکار اعمال نشده است؛ موتور خمش فقط حداقل پایه 0.0018Ag را منظور می‌کند و کفایت حداقل آرماتور باید با ضوابط فصل شالوده‌ها بازبینی شود.",
    "مبنای مقطع: نوار یک‌متری، بلوک فشاری و ضرایب موتور فعلی هنوز با مبحث نهم ویرایش ۱۳۹۹ تطبیق نهایی نشده‌اند؛ بتن معمولی 17 تا 55 MPa.",
    "توجه: سهم γvMsc فقط در تنش برشی محیط پانچ لحاظ شده است؛ کنترل مقاومت خمشی لازم برای سهم γfMsc در عرض مؤثر b_slab هنوز انجام نشده و نتیجه، تأیید کامل اتصال ستون به پی نیست.",
    "طبق بند ۱۵-۳-۱-۷، حداقل فولاد بر اساس رفتار یک‌طرفه یا دوطرفه انتخاب می‌شود. در حالت دوطرفه، کنترل پانچ و انتقال لنگر فقط برای ستون مربعی داخلی با محیط بسته و تماس کامل خطی انجام شده است؛ برای ستون مستطیلی، لبه‌ای/گوشه‌ای، تماس جزئی و سایر حالت‌ها حداقل آیین‌نامه‌ای نهایی تعیین نشده است. کنترل مقاومت خمشی با آرماتور نهایی، ظرفیت سهم γfMsc در عرض مؤثر، فاصله، ترک‌خوردگی، مهاری/وصله، وزن پی و خاک و برش یک‌طرفه کامل نیست؛ خروجی مجاز اجرا نیست."
   ].join("\n");
  }catch(e){if(flexOut)flexOut.textContent="محاسبه انجام نشد: "+e.message;}
 });
 const anchorageInput=document.getElementById("foundationAnchorageInput");
 const anchorageList=document.getElementById("anchorageEditorList");
 const anchorageRead=id=>{const el=document.getElementById(id);return el?el.value.trim():"";};
 const anchorageNum=id=>{const raw=anchorageRead(id);return raw===""?null:Number(raw);};
 const anchorageItems=()=>{if(!anchorageInput||!anchorageInput.value.trim())return [];const v=JSON.parse(anchorageInput.value);if(!Array.isArray(v))throw Error("پرونده مهاری باید آرایه JSON باشد.");return v;};
 const anchorageRender=()=>{try{const items=anchorageItems();if(anchorageList)anchorageList.textContent=items.length?items.map((x,i)=>(i+1)+". "+(x.barMark||"بدون شناسه")+" | "+(x.type==="starter_bar"?"میلگرد انتظار":"میلگرد/آرماتور")).join("\\n"):"هنوز میلگردی به پرونده افزوده نشده است.";}catch(e){if(anchorageList)anchorageList.textContent="JSON نامعتبر: "+e.message;}};
 document.getElementById("anchorageAddBar")?.addEventListener("click",()=>{
  try{
   const mark=anchorageRead("anchorageBarMark"),source=anchorageRead("anchorageSourceReference"),edition=anchorageRead("anchorageCodeEdition");
   if(!mark||!source||!edition)throw Error("شناسه میلگرد، مرجع واقعی و ویرایش آیین‌نامه الزامی است.");
   const flags={developmentRequired:"anchorageDevelopmentRequired",lapSpliceRequired:"anchorageLapRequired",bendRequired:"anchorageBendRequired",hookRequired:"anchorageHookRequired"};
   const a={sourceReference:source,codeEdition:edition};for(const [key,id] of Object.entries(flags))a[key]=!!document.getElementById(id)?.checked;
   const pairs=[["developmentLengthMm","requiredDevelopmentLengthMm","anchorageProvidedDevelopment","anchorageRequiredDevelopment","developmentRequired"],["lapSpliceLengthMm","requiredLapSpliceLengthMm","anchorageProvidedLap","anchorageRequiredLap","lapSpliceRequired"],["providedBendMandrelDiameterMm","requiredBendMandrelDiameterMm","anchorageProvidedMandrel","anchorageRequiredMandrel","bendRequired"],["providedHookAngleDeg","requiredHookAngleDeg","anchorageProvidedHook","anchorageRequiredHook","hookRequired"]];
   for(const [provided,required,pid,rid,flag] of pairs){if(a[flag]){a[provided]=anchorageNum(pid);a[required]=anchorageNum(rid);if(a[provided]===null||a[required]===null||!Number.isFinite(a[provided])||!Number.isFinite(a[required])||a[provided]<=0||a[required]<=0)throw Error("برای کنترل‌های فعال، مقدار موردنیاز و تأمین‌شده باید هر دو مثبت و معتبر باشند.");}}
   const items=anchorageItems();if(items.some(x=>String(x.barMark||x.name||"")===mark))throw Error("این شناسه قبلاً ثبت شده است.");
   items.push({type:document.getElementById("anchorageBarType")?.value||"starter_bar",barMark:mark,anchorageReview:a});anchorageInput.value=JSON.stringify(items,null,2);anchorageRender();
   if(anchorageList)anchorageList.textContent+="\\nمیلگرد افزوده شد؛ برای بررسی، دکمه اجرای ممیزی را بزنید.";
  }catch(e){if(anchorageList)anchorageList.textContent="افزودن انجام نشد: "+e.message;}
 });
 document.getElementById("anchorageReviewNow")?.addEventListener("click",()=>{
  try{const items=anchorageItems();if(!window.SahroudFoundationAnchorageReview)throw Error("ماژول ممیزی مهاری بارگذاری نشده است.");const r=window.SahroudFoundationAnchorageReview.review(items,null);if(anchorageList)anchorageList.textContent=[r.status,...r.reasons,...r.rows.map(x=>{const c=x.calculation;const detail=c&&c.status==="calculated-unverified"?" | ld="+Number(c.requiredDevelopmentLengthMm).toFixed(1)+" mm"+(c.lapSplice?.requiredLengthMm?" | lst="+Number(c.lapSplice.requiredLengthMm).toFixed(1)+" mm":"")+(c.lapSplice?.noncontactSpacing?" | فاصله غیرتماسی="+Number(c.lapSplice.noncontactSpacing.centerToCenterMm).toFixed(1)+"/"+Number(c.lapSplice.noncontactSpacing.maximumAllowedMm).toFixed(1)+" mm":"")+" | cb/db="+Number(c.geometry?.cbOverDb).toFixed(2)+" | ψtψe="+Number(c.factors?.psiTeProduct).toFixed(2):"";return x.mark+": "+x.status+" — "+x.checks.join(" ")+detail;}),"محاسبه/مقایسه ورودی فقط غربال مقدماتی است؛ بسته ULS تأییدشده و بازبینی مستقل موجود نیست و ready=false باقی می‌ماند."].join("\\n");}
  catch(e){if(anchorageList)anchorageList.textContent="ممیزی انجام نشد: "+e.message;}
 });
 anchorageInput?.addEventListener("input",anchorageRender);anchorageRender();
 const rebarBtn=document.getElementById("foundationRebarCheckBtn");
 const rebarOut=document.getElementById("foundationRebarCheckResult");
 const printRebarBtn=document.getElementById("printFoundationRebarDrawing");
 printRebarBtn?.addEventListener("click",()=>{const drawing=document.getElementById("foundationRebarDrawing");if(drawing?.dataset.ready==="true"&&drawing?.dataset.printReady==="true")window.print();else if(rebarOut)rebarOut.textContent+="\\nچاپ نقشه متوقف شد: ابتدا همه موارد بازدارنده چاپ را برطرف و کنترل آرماتور را دوباره اجرا کنید.";});
 rebarBtn?.addEventListener("click",()=>{
  try{
   const read=id=>{const e=document.getElementById(id);return e&&String(e.value).trim()!==""?Number(e.value):NaN;};
   const obstacleText=(document.getElementById("footingPlanObstacles")||{}).value||"";
   let planObstacles=[];
   if(obstacleText.trim()){
    try{planObstacles=JSON.parse(obstacleText);}catch(e){throw new Error("JSON موانع صفحه‌ای معتبر نیست: "+e.message);}
    if(!Array.isArray(planObstacles))throw new Error("موانع صفحه‌ای باید به‌صورت آرایه JSON وارد شوند.");
   }
   const anchorageText=(document.getElementById("foundationAnchorageInput")||{}).value||"";
   let anchorageItems=[];
   if(anchorageText.trim()){
    try{anchorageItems=JSON.parse(anchorageText);}catch(e){throw new Error("JSON اطلاعات مهاری معتبر نیست: "+e.message);}
    if(!Array.isArray(anchorageItems))throw new Error("اطلاعات مهاری باید به‌صورت آرایه JSON مستقل وارد شوند.");
   }
   const result=window.SahroudSteelFoundationRebar.calculate({
    B:value("footingWidth"),L:value("footingLength"),cover:read("footingRebarCover"),coverB:read("footingSideCoverB"),coverL:read("footingSideCoverL"),
    verticalLayers:{bottomAxis:(document.getElementById("footingBottomLayerAxis")||{}).value||"",topClearGapMm:read("footingLayerClearGap"),topCoverMm:read("footingTopCover"),thicknessMm:value("footingThickness")*1000},
    planObstacles,
    axes:[
     {name:"X",req:read("footingAsReqX"),dia:read("footingBarDiaX"),spacing:read("footingBarSpacingX"),barLengthAxis:"B"},
     {name:"Z",req:read("footingAsReqZ"),dia:read("footingBarDiaZ"),spacing:read("footingBarSpacingZ"),barLengthAxis:"L"}
    ]
   });
   const lines=["کنترل سطح مقطع فولاد و برآورد هندسی جدول میلگرد — نه طراحی آیین‌نامه‌ای"];
   let totalWeight=0,totalLength=0;
   const materialRows=[];
   result.axes.forEach(a=>{
    const isShortRectAxis=!!result.shortDirectionLayout&&a.name===result.shortDirectionLayout.axis;
    const layout=isShortRectAxis?result.shortDirectionLayout:null;
    const length=isShortRectAxis?layout.totalM:a.totalM;
    const weight=isShortRectAxis?layout.weight:a.weight;
    totalLength+=length;totalWeight+=weight;
    if(isShortRectAxis){
     lines.push("راستای کوتاه "+a.name+": As ورودی="+fmt(a.req)+" mm²/m | ϕ"+fmt(a.dia)+" | آرایش سه‌نوار؛ از جدول یکنواخت این راستا استفاده نشده است.");
     layout.regions.forEach(r=>lines.push(r.name+": "+r.count+" شاخه | بازه مختصات عرضی "+fmt(r.from)+" تا "+fmt(r.to)+" mm | فاصله محور="+(Number.isFinite(r.actualSpacing)?fmt(r.actualSpacing)+" mm":"برای یک میلگرد تعریف ندارد")+" | فاصله آزاد="+(Number.isFinite(r.clearSpacing)?fmt(r.clearSpacing)+" mm":"برای یک میلگرد موضوعیت ندارد")+" | As تأمین‌شده="+fmt(r.provided)+" mm²/m | طول برش="+fmt(r.cutLength/1000)+" m"));
     lines.push("جمع راستای کوتاه "+a.name+": "+layout.totalBars+" شاخه | طول کل="+fmt(layout.totalM)+" m | وزن="+fmt(layout.weight)+" kg.");
     materialRows.push({role:"شبکه اصلی "+a.name+" (سه‌نوار)",dia:a.dia,count:layout.totalBars,geometryLength:layout.totalM,cutLength:null,length:layout.totalM,weight:layout.weight});
     lines.push("موازنه فولاد سه ناحیه: As کل موردنیاز="+fmt(layout.requiredSteelTotal)+" mm² در هر متر طول پی | As کل تأمین‌شده="+fmt(layout.providedSteelTotal)+" mm² | نسبت تأمین="+fmt(layout.steelSupplyRatio*100)+"%.");
    }else{
     lines.push("راستای "+a.name+": As,req="+fmt(a.req)+" mm²/m | ϕ"+fmt(a.dia)+" | فاصله حداکثر درخواستی="+fmt(a.spacing)+" mm | فاصله محور واقعی="+fmt(a.actualSpacing)+" mm | فاصله آزاد هندسی="+fmt(a.clearSpacing)+" mm | As,prov="+fmt(a.provided)+" mm²/m | نسبت تأمین="+fmt(a.ratio*100)+"%");
     lines.push(a.provided+1e-8>=a.req?"مقایسه سطح فولاد: مقدار تأمین‌شده از As ورودی کمتر نیست.":"مقایسه سطح فولاد: مقدار تأمین‌شده از As ورودی کمتر است؛ آرایش باید بازنگری شود.");
     lines.push("جدول مقدماتی راستای "+a.name+": تعداد "+a.count+" شاخه | محور اولین/آخرین میلگرد در فاصله "+fmt(a.centerlineOffset)+" mm از لبه | طول برش هر شاخه "+fmt(a.cutLength/1000)+" m | فاصله واقعی "+fmt(a.actualSpacing)+" mm | طول کل "+fmt(a.totalM)+" m | وزن تقریبی "+fmt(a.weight)+" kg");
     materialRows.push({role:"شبکه اصلی "+a.name,dia:a.dia,count:a.count,geometryLength:a.totalM,cutLength:null,length:a.totalM,weight:a.weight});
    }
   });

   const xAxis=result.axes.find(a=>a.name==="X"),zAxis=result.axes.find(a=>a.name==="Z");
   const minClearFor=(axisName,a)=>{
    if(result.shortDirectionLayout&&result.shortDirectionLayout.axis===axisName){
     const regions=result.shortDirectionLayout.regions.filter(r=>r.count>1);
     return regions.length?Math.min(...regions.map(r=>r.actualSpacing-a.dia)):null;
    }
    return a.actualSpacing-a.dia;
   };
   const minClearX=minClearFor("X",xAxis),minClearZ=minClearFor("Z",zAxis);
   lines.push("فاصله آزاد محاسباتی بین میلگردهای موازی: راستای X "+(minClearX===null?"در نوارهای تک‌میلگرد فاصله بین میلگردها تعریف ندارد": "حداقل "+fmt(minClearX)+" mm")+"؛ راستای Z "+fmt(minClearZ)+" mm. مقدار هندسی از فاصله محورهای واقعی منهای قطر میلگرد محاسبه شده؛ کنترل حداقل مجاز آیین‌نامه‌ای هنوز انجام نشده است.");
   if((minClearX!==null&&minClearX<=0)||minClearZ<=0)lines.push("هشدار هندسی: در یکی از راستاها فاصله آزاد صفر یا منفی است؛ آرایش با قطر/فاصله انتخابی قابل قبول هندسی نیست.");
   const vl=result.verticalLayerCheck;
   if(vl.status==="not_checked")lines.push("کنترل فاصله قائم دو شبکه متعامد: انجام نشده؛ ترتیب لایه‌ها، فاصله آزاد قائم و پوشش رویی را وارد کنید.");
   else if(vl.status==="incomplete")lines.push("کنترل فاصله قائم دو شبکه متعامد: ناقص؛ "+vl.message);
   else lines.push("کنترل هندسی قائم شبکه‌ها: "+vl.message+" | لایه زیرین "+vl.bottomAxis+" و لایه بالایی "+vl.topAxis+" | فاصله آزاد واردشده "+fmt(vl.clearGapMm)+" mm | فاصله محور تا محور "+fmt(vl.centerToCenterMm)+" mm | پوشش رویی محاسباتی "+fmt(vl.topSurfaceCoverMm)+" mm (مقدار درخواستی "+fmt(vl.requiredTopCoverMm)+" mm).");
   lines.push("این کنترل فقط جاگیری هندسی در ضخامت پی را بررسی می‌کند؛ حداقل فاصله آیین‌نامه‌ای، لقمه‌گذاری، تلرانس اجرا و برخوردهای خارج از پلان هنوز کنترل نشده‌اند.");
   const pc=result.planObstacleCheck;
   let starterBarCount=0,starterBarLengthM=0,starterBarShopCutLengthM=0,starterBarWeightKg=0,starterBarIncomplete=0;
   if(pc.status==="not_checked")lines.push("کنترل برخورد صفحه‌ای با میلگرد انتظار/انکربولت/موانع: انجام نشده؛ برای بررسی، مستطیل موانع را در ورودی JSON ثبت کنید.");
   else{
    lines.push("کنترل برخورد با موانع: "+pc.message+" | آزمون‌های دوبعدی: "+pc.checked2D+" | آزمون‌های سه‌بعدی: "+pc.checked3D+" | موانع سه‌بعدیِ فاقد تراز شبکه: "+pc.planOnly+" | برخورد: "+pc.conflicts.length+".");
    pc.conflicts.forEach(x=>lines.push("تداخل: میلگرد راستای "+x.axis+" شماره "+x.barIndex+" با "+x.obstacle+" ("+x.obstacleType+") | مدل "+x.dimension+" | مختصات ثابت "+fmt(x.barCoordinateMm)+" mm"+(Number.isFinite(x.barElevationMm)?" | تراز محور میلگرد "+fmt(x.barElevationMm)+" mm":"")+"؛ فاصله آزاد درخواستی "+fmt(x.clearanceMm)+" mm."));
    (pc.geometrySummaries||[]).forEach(g=>{lines.push("جدول هندسی مسیر "+g.name+": طول کل محور "+fmt(g.pathLengthMm)+" mm | وتر ابتدا تا انتها "+fmt(g.straightDistanceMm)+" mm | تعداد اجزا "+g.segmentLengthsMm.length+".");if(g.type==="starter_bar"||g.type==="rebar"){const qty=g.quantity,diam=g.diameterMm,cut=g.shopCutLengthMm,validQty=Number.isInteger(qty)&&qty>0,validDia=Number.isFinite(diam)&&diam>0,validCut=Number.isFinite(cut)&&cut>0; if(validQty&&validDia){const unitKgM=diam*diam/162,geometryLengthM=g.pathLengthMm/1000,cutLengthM=validCut?cut/1000:null,totalCutLengthM=validCut?cutLengthM*qty:null,barWeightKg=validCut?totalCutLengthM*unitKgM:null;starterBarCount+=qty;starterBarLengthM+=geometryLengthM*qty;if(validCut){starterBarShopCutLengthM+=totalCutLengthM;starterBarWeightKg+=barWeightKg;totalWeight+=barWeightKg;}totalLength+=geometryLengthM*qty;materialRows.push({role:"انتظار خم‌دار",mark:g.barMark||g.name,dia,count:qty,geometryLength:geometryLengthM,cutLength:totalCutLengthM,length:totalCutLengthM,weight:barWeightKg});lines.push("متره میلگرد "+(g.barMark?g.barMark+" / ":"")+g.name+": تعداد="+qty+" شاخه | قطر="+fmt(diam)+" mm | طول محور هندسی هر شاخه="+fmt(geometryLengthM)+" m | "+(validCut?"طول برش ورودی کاربر="+fmt(cutLengthM)+" m":"طول برش کارگاهی: ثبت نشده؛ وزن این ردیف محاسبه نشده")+(validCut?" | طول برش کل="+fmt(totalCutLengthM)+" m | وزن نظری="+fmt(barWeightKg)+" kg":" | وزن نظری: نیازمند طول برش معتبر")+" (وزن واحد "+fmt(unitKgM)+" kg/m)."+(g.steelGrade?" گرید: "+g.steelGrade:""));}else{starterBarIncomplete++;lines.push("متره "+g.name+" ناقص است؛ برای برآورد وزن، quantity به‌صورت عدد صحیح مثبت و diameterMm بر حسب میلی‌متر را در JSON مانع وارد کنید. شعاع هندسی obstacle به‌تنهایی الزاماً قطر اسمی میلگرد نیست.");}}let pi=0,si=0;while(pi<g.points.length-1){const arc=(g.arcSummaries||[]).find(a=>a.startIndex===pi);if(arc){const A=g.points[pi],M=g.points[pi+1],C=g.points[pi+2];lines.push("ردیف "+(++si)+" | قوس سه‌نقطه‌ای | شروع ("+fmt(A.x)+","+fmt(A.y)+","+fmt(A.z)+") | میانی ("+fmt(M.x)+","+fmt(M.y)+","+fmt(M.z)+") | پایان ("+fmt(C.x)+","+fmt(C.y)+","+fmt(C.z)+") | R="+fmt(arc.radiusMm)+" mm | زاویه="+fmt(arc.sweepDeg)+"° | طول محور="+fmt(arc.lengthMm)+" mm");pi+=2;}else{const A=g.points[pi],B=g.points[pi+1];lines.push("ردیف "+(++si)+" | خط مستقیم | شروع ("+fmt(A.x)+","+fmt(A.y)+","+fmt(A.z)+") | پایان ("+fmt(B.x)+","+fmt(B.y)+","+fmt(B.z)+") | طول="+fmt(g.segmentLengthsMm[si-1])+" mm");pi++;}}(g.arcSummaries||[]).forEach(a=>lines.push("قوس در نقطه "+(a.startIndex+1)+": شعاع "+fmt(a.radiusMm)+" mm | زاویه "+fmt(a.sweepDeg)+" درجه | طول هندسی دقیق "+fmt(a.lengthMm)+" mm | تقسیم‌بندی برخورد "+a.collisionDivisions+" قطعه با خطای وتر-قوس حداکثر "+fmt(a.sagittaMm)+" mm."));(g.arcSummaries||[]).forEach(a=>lines.push("پیوستگی مماسی قوس: ابتدا "+(a.startTangentAngleDeg===null?"بدون قطعه مجاور":fmt(a.startTangentAngleDeg)+" درجه")+" | انتها "+(a.endTangentAngleDeg===null?"بدون قطعه مجاور":fmt(a.endTangentAngleDeg)+" درجه")+" | تلرانس "+fmt(a.tangentToleranceDeg)+" درجه | "+(a.tangentContinuous?"در محدوده تلرانس":"خارج از تلرانس/نیازمند بازبینی")+"."));});
   }
   lines.push("جمع میلگردهای انتظار خم‌دارِ دارای مشخصات: "+starterBarCount+" شاخه | طول هندسی کل="+fmt(starterBarLengthM)+" m | "+(starterBarShopCutLengthM?"جمع طول برش ثبت‌شده="+fmt(starterBarShopCutLengthM)+" m | ":"")+"وزن اقلام دارای طول برش معتبر="+fmt(starterBarWeightKg)+" kg"+(starterBarIncomplete?" | موارد ناقص="+starterBarIncomplete:"")+". این مقادیر به جمع شبکه اصلی پی افزوده شده‌اند.");
    const byDiameter=new Map();materialRows.forEach(r=>{const key=String(r.dia)+"|"+r.role+"|"+(r.mark||"");const v=byDiameter.get(key)||{role:r.role,mark:r.mark||"",dia:r.dia,count:0,geometryLength:0,cutLength:0,hasCutLength:true,weight:0,hasWeight:true};v.count+=r.count;v.geometryLength+=r.geometryLength??r.length; if(Number.isFinite(r.cutLength))v.cutLength+=r.cutLength;else v.hasCutLength=false;if(Number.isFinite(r.weight))v.weight+=r.weight;else v.hasWeight=false;byDiameter.set(key,v);});
    lines.push("لیستوفر مقدماتی مصالح آرماتور پی (تفکیک نقش، قطر و شناسه):");
    byDiameter.forEach(r=>lines.push((r.mark?r.mark+" | ":"")+r.role+" | قطر "+fmt(r.dia)+" mm | تعداد "+r.count+" شاخه | طول هندسی کل "+fmt(r.geometryLength)+" m | "+(r.hasCutLength?"طول برش ثبت‌شده "+fmt(r.cutLength)+" m":"طول برش کارگاهی: ثبت نشده")+" | وزن نظری "+(r.hasWeight?fmt(r.weight)+" kg":"نیازمند تکمیل طول برش")));
    const barSchedule=[];
    const vertical=vl.status==="geometric_fit"||vl.status==="does_not_fit";
    const barY=(axisName,dia)=>vertical?(vl.bottomAxis===axisName?vl.bottomCenterFromBottomMm:vl.topCenterFromBottomMm):null;
    const pushStraight=(axisName,barIndex,fixed,from,to,dia,barLength)=>{
     const mark="F"+axisName+"-"+String(barIndex).padStart(3,"0");
     barSchedule.push({mark,role:"شبکه اصلی",axis:axisName,fixed,from,to,y:barY(axisName,dia),dia,geometryLengthMm:barLength,shopCutLengthMm:null});
    };
    result.axes.forEach(a=>{
     if(result.shortDirectionLayout&&a.name===result.shortDirectionLayout.axis){
      let n=0;
      result.shortDirectionLayout.regions.forEach(region=>region.positions.forEach(fixed=>{
       n++;
       if(a.name==="X")pushStraight("X",n,fixed,-value("footingWidth")*500+read("footingSideCoverB")+a.dia/2,value("footingWidth")*500-read("footingSideCoverB")-a.dia/2,a.dia,region.cutLength);
       else pushStraight("Z",n,fixed,-value("footingLength")*500+read("footingSideCoverL")+a.dia/2,value("footingLength")*500-read("footingSideCoverL")-a.dia/2,a.dia,region.cutLength);
      }));
     }else{
      const isB=a.barLengthAxis==="B",distributionLength=(isB?value("footingLength"):value("footingWidth"))*1000;
      const distributionCover=isB?read("footingSideCoverL"):read("footingSideCoverB");
      const lengthCover=isB?read("footingSideCoverB"):read("footingSideCoverL");
      for(let i=0;i<a.count;i++){
       const fixed=-distributionLength/2+distributionCover+a.dia/2+i*a.actualSpacing;
       if(isB)pushStraight(a.name,i+1,fixed,-value("footingWidth")*500+lengthCover+a.dia/2,value("footingWidth")*500-lengthCover-a.dia/2,a.dia,a.cutLength);
       else pushStraight(a.name,i+1,fixed,-value("footingLength")*500+lengthCover+a.dia/2,value("footingLength")*500-lengthCover-a.dia/2,a.dia,a.cutLength);
      }
     }
    });
    if(result.shortDirectionLayout){
     const layout=result.shortDirectionLayout,shortBars=barSchedule.filter(b=>b.axis===layout.axis);
     const expectedPositions=layout.regions.flatMap(r=>r.positions).sort((a,b)=>a-b),drawnPositions=shortBars.map(b=>b.fixed).sort((a,b)=>a-b);
     const countMatches=shortBars.length===layout.totalBars&&expectedPositions.length===layout.totalBars;
     const coordinateMatches=countMatches&&drawnPositions.length===expectedPositions.length&&drawnPositions.every((p,i)=>Number.isFinite(p)&&Math.abs(p-expectedPositions[i])<=1e-7);
     lines.push("ممیزی تطابق آرایش سه‌نوار با نقشه: تعداد محاسباتی "+layout.totalBars+" شاخه | تعداد ترسیم‌شده در راستای "+layout.axis+" "+shortBars.length+" شاخه | مختصات "+(coordinateMatches?"کاملاً منطبق است.":"هشدار: تعداد یا مختصات محاسبات و نقشه منطبق نیست."));
     layout.regions.forEach(region=>{
      const positions=region.positions,sorted=positions.every((p,i)=>Number.isFinite(p)&&(i===0||p>positions[i-1]));
      const within=positions.every(p=>p>=region.from-1e-7&&p<=region.to+1e-7);
      const spacingOk=positions.every((p,i)=>i===0||Math.abs((p-positions[i-1])-region.cellWidth)<=1e-6);
      const edgeOk=region.name==="نوار مرکزی"||(region.name==="نوار کناری چپ"?positions.every(p=>p-region.from>=region.edgeOffset-1e-7):positions.every(p=>region.to-p>=region.edgeOffset-1e-7));
      const ok=positions.length===region.count&&sorted&&within&&spacingOk&&edgeOk;
      lines.push("ممیزی "+region.name+": "+positions.length+" از "+region.count+" شاخه | مختصات "+(positions.length?fmt(positions[0])+" تا "+fmt(positions[positions.length-1])+" mm":"ندارد")+" | "+(ok?"محدوده، ترتیب، فاصله سلولی و پوشش لبه منطبق است.":"هشدار: مختصات یا تعداد نیازمند بازبینی است."));
     });
    }
    {
     const zAxis=result.axes.find(a=>a.name==="Z"),zBars=barSchedule.filter(b=>b.axis==="Z");
     const B=value("footingWidth")*1000,L=value("footingLength")*1000,coverB=read("footingSideCoverB"),coverL=read("footingSideCoverL");
     const validInputs=[B,L,coverB,coverL,zAxis?.dia,zAxis?.count,zAxis?.actualSpacing].every(Number.isFinite)&&B>0&&L>0&&coverB>=0&&coverL>=0&&zAxis.dia>0&&Number.isInteger(zAxis.count)&&zAxis.count>0&&zAxis.actualSpacing>=0;
     if(result.shortDirectionLayout&&result.shortDirectionLayout.axis==="Z"){
      lines.push("ممیزی مستقل شبکه Z: آرایش سه‌نوار راستای کوتاه است؛ تطابق تعداد و مختصات در ممیزی سه‌نوار بالا بررسی شده است.");
     }else if(!validInputs){
      lines.push("ممیزی مستقل شبکه Z: ناقص؛ ابعاد، پوشش جانبی یا مشخصات آرایش Z معتبر نیست.");
     }else{
      const expected=Array.from({length:zAxis.count},(_,i)=>-B/2+coverB+zAxis.dia/2+i*zAxis.actualSpacing);
      const drawn=zBars.map(b=>b.fixed).sort((a,b)=>a-b);
      const countOk=zBars.length===zAxis.count;
      const coordsOk=countOk&&drawn.length===expected.length&&drawn.every((p,i)=>Number.isFinite(p)&&Math.abs(p-expected[i])<=1e-7);
      const endOk=zBars.every(b=>Number.isFinite(b.from)&&Number.isFinite(b.to)&&Math.abs(b.from-(-L/2+coverL+b.dia/2))<=1e-7&&Math.abs(b.to-(L/2-coverL-b.dia/2))<=1e-7);
      const boundsOk=drawn.every(p=>p>=-B/2+coverB-1e-7&&p<=B/2-coverB+1e-7);
      const spacingOk=drawn.every((p,i)=>i===0||Math.abs((p-drawn[i-1])-zAxis.actualSpacing)<=1e-6);
      const leftEdgeOk=drawn.length>0&&Math.abs((drawn[0]-(-B/2))-coverB-zAxis.dia/2)<=1e-6;
      const rightEdgeDistance=B/2-drawn[drawn.length-1];
      const rightEdgeOk=drawn.length===1?rightEdgeDistance>=coverB+zAxis.dia/2-1e-6:Math.abs(rightEdgeDistance-coverB-zAxis.dia/2)<=1e-6;
      const edgeClearOk=leftEdgeOk&&rightEdgeOk;
      const passed=countOk&&coordsOk&&endOk&&boundsOk&&spacingOk&&edgeClearOk;
      lines.push("ممیزی مستقل شبکه Z: "+(passed?"منطبق":"هشدار/نیازمند بازبینی")+" | تعداد محاسباتی "+zAxis.count+"، ترسیمی "+zBars.length+" | مختصات محور "+(coordsOk?"منطبق":"نامنطبق")+" | طول و پوشش دو سر "+(endOk?"منطبق":"نامنطبق")+" | محدوده و فاصله‌گذاری "+(boundsOk&&spacingOk?"منطبق":"نامنطبق")+" | پوشش محور تا کناره‌ها "+(edgeClearOk?"منطبق":"نامنطبق")+".");
     }
    }
    lines.push("نقشه مختصات و شماره‌گذاری میلگردهای مستقیم (مبدأ مختصات مرکز پی، واحد mm؛ X موازی B و Z موازی L):");
    barSchedule.forEach(b=>lines.push(b.mark+" | "+b.role+" | محور "+b.axis+" | مختصات ثابت "+fmt(b.fixed)+" | ابتدا/انتها "+fmt(b.from)+" تا "+fmt(b.to)+" | تراز محور از کف "+(b.y===null?"نامشخص؛ کنترل لایه قائم تکمیل نشده":fmt(b.y))+" | قطر "+fmt(b.dia)+" | طول هندسی محور "+fmt(b.geometryLengthMm)+" mm | طول برش کارگاهی: ثبت نشده"));
    let bentMarkIndex=0;
    (pc.geometrySummaries||[]).filter(g=>g.type==="starter_bar"||g.type==="rebar").forEach(g=>{
     bentMarkIndex++;
     const mark=g.barMark||("FW-"+String(bentMarkIndex).padStart(3,"0"));
     lines.push(mark+" | میلگرد انتظار/خم‌دار | تعداد "+(g.quantity??"نامشخص")+" | قطر "+(g.diameterMm??"نامشخص")+" mm | طول محور "+fmt(g.pathLengthMm)+" mm | نقاط مسیر "+g.points.map(p=>"("+fmt(p.x)+","+fmt(p.y)+","+fmt(p.z)+")").join(" ← ")+" | طول برش "+(Number.isFinite(g.shopCutLengthMm)?fmt(g.shopCutLengthMm)+" mm":"ثبت نشده؛ نیازمند جزئیات اجرایی"));
    });
    lines.push("یادداشت لیستوفر: شناسه‌های F* یکتا در محدوده همین پی تولید می‌شوند. مختصات و طول‌های بالا هندسی‌اند؛ طول برش کارگاهی، خم استاندارد، قلاب، مهاری و وصله فقط با جزئیات مصوب قابل تعیین است.");
    lines.push("جمع طول هندسی اقلام دارای مشخصات: "+fmt(totalLength)+" m | جمع طول برش‌های صریحاً ثبت‌شده: "+fmt(starterBarShopCutLengthM)+" m | جمع وزن اقلام دارای طول برش معتبر: "+fmt(totalWeight)+" kg. مسیرهای فاقد طول برش از محاسبه وزن حذف شده‌اند.");
    if(starterBarIncomplete)lines.push("هشدار متره: "+starterBarIncomplete+" مسیر انتظار خم‌دار مشخصات کافی برای درج در جمع مصالح ندارد؛ پس از تکمیل قطر اسمی و تعداد، جمع به‌روزرسانی می‌شود.");

   lines.push("برای مسیرهای خم‌دار، طول محور از هندسه مسیر محاسبه می‌شود؛ وزن نظری فقط وقتی قطر اسمی و تعداد ثبت شده باشد محاسبه و به جمع فولاد افزوده می‌شود. طول برش کارگاهی همچنان نیازمند جزئیات خم، قلاب، مهاری و وصله است.");
   lines.push("محدودیت: برای موانع سه‌بعدی، مستطیل x/z و بازه y نسبت به کف پی (همگی mm) به‌همراه تراز محور شبکه‌ها بررسی می‌شود. این مدل، حجم مستطیلی ساده‌شده است و هندسه واقعی خم، رزوه، مهره، صفحه‌ستون، طول مهاری، خاموت، لقمه و تلرانس نصب را جایگزین نمی‌کند.");
   if(result.shortDirectionDistribution){
    const d=result.shortDirectionDistribution;
    lines.push("توزیع ضابطه‌ای میلگرد راستای کوتاه در پی مستطیلی؛ محور شبکه "+result.shortDirectionLayout.axis+" (محاسبه سهم فولاد): β="+fmt(d.beta)+" | γs="+fmt(d.gamma)+" | سهم نوار مرکزی با عرض "+fmt(d.centralBandWidth)+" m: "+fmt(d.centralSteelShare*100)+"% فولاد کل | سهم دو نوار کناری: "+fmt(d.outsideSteelShare*100)+"% فولاد کل.");
    lines.push("شدت فولاد متناظر: نوار مرکزی As="+fmt(d.centralAsPerM)+" mm²/m؛ نوارهای کناری As="+fmt(d.outsideAsPerM)+" mm²/m. آرایش هندسی سه‌نوار در جدول بالا اعمال شده است؛ این موضوع به‌تنهایی تأیید طراحی آیین‌نامه‌ای نیست.");
   }
   lines.push("پوشش‌های هندسی ورودی: زیر پی "+fmt(read("footingRebarCover"))+" mm | وجوه عمود بر B "+fmt(read("footingSideCoverB"))+" mm | وجوه عمود بر L "+fmt(read("footingSideCoverL"))+" mm | روی پی "+fmt(read("footingTopCover"))+" mm.");
   lines.push("فرض هندسی: پوشش ورودی، پوشش خالص تا سطح بیرونی میلگرد است؛ محل محور میلگرد با پوشش + نصف قطر تعیین شده. X موازی عرض B و در طول L توزیع شده؛ Z موازی طول L و در عرض B توزیع شده. در پی مستطیلی، آرایش سه‌نوار به راستای میلگردهای کوتاه‌تر منتقل می‌شود. وزن واحد نظری از ϕ²/162 kg/m برآورد شده.");
   lines.push("این کنترل، حداقل آرماتور، حداکثر فاصله مجاز آیین‌نامه‌ای، پوشش لازم محیطی، خوردگی، مهاری، وصله، خم، قطع میلگرد، لنگر دومحوره، ظرفیت خمشی یا ضوابط مبحث نهم را بررسی نمی‌کند. نتیجه جایگزین طراحی و نقشه اجرایی نیست.");
   const anchorageAudit=window.SahroudFoundationAnchorageReview.review(anchorageItems,null);
   lines.push("ممیزی مهاری/وصله میلگرد انتظار: "+anchorageAudit.status+"؛ موتور محاسبه قدیمی مهاری مبتنی بر آبا غیرفعال است؛ تا بازنویسی و آزمون بر مبنای مبحث نهم، محاسبه مهاری/وصله انجام نمی‌شود.");
   anchorageAudit.reasons.forEach(reason=>lines.push("هشدار مهاری: "+reason));
   anchorageAudit.rows.forEach(row=>{const c=row.calculation;const detail=c&&c.status==="calculated-unverified"?" | ld محاسبه‌شده="+fmt(c.requiredDevelopmentLengthMm)+" mm"+(c.lapSplice?.requiredLengthMm?" | lst محاسبه‌شده="+fmt(c.lapSplice.requiredLengthMm)+" mm":"")+(c.lapSplice?.noncontactSpacing?" | فاصله غیرتماسی="+fmt(c.lapSplice.noncontactSpacing.centerToCenterMm)+"/"+fmt(c.lapSplice.noncontactSpacing.maximumAllowedMm)+" mm":"")+" | cb/db="+fmt(c.geometry?.cbOverDb)+" | ψtψe="+fmt(c.factors?.psiTeProduct)+" | Ktr=0 (محافظه‌کارانه)":"";lines.push("میلگرد "+row.mark+" | وضعیت "+row.status+" | "+row.checks.join(" ؛ ")+detail);});
   const anchorageStatus=document.getElementById("foundationAnchorageStatus");
   if(anchorageStatus)anchorageStatus.textContent=anchorageAudit.status+" — "+(anchorageAudit.reasons.length?anchorageAudit.reasons.join(" | "):anchorageAudit.note);
   lines.push(anchorageAudit.note);
   const printReadiness=window.SahroudSteelFoundationRebar.assessPrintReadiness(result,anchorageAudit);
   lines.push(printReadiness.ready?"وضعیت چاپ: کنترل‌های هندسی، موانع و ممیزی مهاری تأییدشده‌اند؛ این وضعیت به‌تنهایی جایگزین کنترل کامل طراحی و تأیید مهندس مسئول نیست.":"چاپ نقشه متوقف است؛ موارد زیر باید تکمیل/اصلاح شوند: "+printReadiness.reasons.join(" | "));
   if(pc.status==="not_checked")lines.push("هشدار چاپ: موانع صفحه‌ای/انکربولت‌ها ثبت نشده‌اند؛ نبود تداخل تأیید نشده است.");
   rebarOut.textContent=lines.join("\\n");
   const drawing=document.getElementById("foundationRebarDrawing");
   if(drawing){
    const Bmm=value("footingWidth")*1000,Lmm=value("footingLength")*1000;
    const scale=Math.min(650/Bmm,520/Lmm),plotW=Bmm*scale,plotH=Lmm*scale;
    const left=120+(650-plotW)/2,top=72+(520-plotH)/2;
    const sx=x=>left+(x+Bmm/2)*scale,sz=z=>top+(Lmm/2-z)*scale;
    const esc=s=>String(s).replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
    const shapes=[];
    shapes.push('<rect x="'+left+'" y="'+top+'" width="'+plotW+'" height="'+plotH+'" fill="#fff" stroke="#172b3a" stroke-width="3"/>');
    barSchedule.forEach(b=>{
     const x1=b.axis==="X"?sx(b.from):sx(b.fixed),y1=b.axis==="X"?sz(b.fixed):sz(b.from);
     const x2=b.axis==="X"?sx(b.to):sx(b.fixed),y2=b.axis==="X"?sz(b.fixed):sz(b.to);
     shapes.push('<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#176b87" stroke-width="2.1"/>');
     const tx=b.axis==="X"?x1+4:x1+5,ty=b.axis==="X"?y1-4:y1+12;
     shapes.push('<text x="'+tx+'" y="'+ty+'" font-size="10" fill="#123b52" direction="ltr">'+esc(b.mark)+'</text>');
    });
    let bentIndex=0;
    (pc.geometrySummaries||[]).filter(g=>g.type==="starter_bar"||g.type==="rebar").forEach(g=>{
     bentIndex++;
     const pts=g.points.map(p=>sx(p.x)+","+sz(p.z)).join(" ");
     const mark=g.barMark||("FW-"+String(bentIndex).padStart(3,"0"));
     shapes.push('<polyline points="'+pts+'" fill="none" stroke="#b56a20" stroke-width="3" stroke-dasharray="8 5"/>');
     const first=g.points[0];shapes.push('<text x="'+(sx(first.x)+5)+'" y="'+(sz(first.z)-7)+'" font-size="11" fill="#8a4c12" direction="ltr">'+esc(mark)+'</text>');
    });
    shapes.push('<text x="445" y="28" text-anchor="middle" font-size="18" font-weight="bold" fill="#172b3a">نقشه جانمایی شبکه آرماتور پی</text>');
    shapes.push('<text x="445" y="52" text-anchor="middle" font-size="12" fill="#334">B='+esc(fmt(Bmm))+' mm | L='+esc(fmt(Lmm))+' mm | مبدأ: مرکز پی</text>');
    shapes.push('<text x="'+(left+plotW/2)+'" y="'+(top+plotH+28)+'" text-anchor="middle" font-size="13" fill="#172b3a">X موازی عرض B</text>');
    shapes.push('<text x="'+(left-28)+'" y="'+(top+plotH/2)+'" text-anchor="middle" font-size="13" fill="#172b3a" transform="rotate(-90 '+(left-28)+' '+(top+plotH/2)+')">Z موازی طول L</text>');
    shapes.push('<text x="120" y="650" font-size="11" fill="#555">خطوط آبی: شبکه مستقیم | خط‌چین نارنجی: تصویر افقی میلگرد انتظار/خم‌دار</text>');
    shapes.push('<text x="120" y="672" font-size="10" fill="#777">نمای پلان؛ تراز قائم، خم اجرایی، طول برش، مهاری و وصله در این تصویر نمایش داده نمی‌شوند.</text>');
    const planSvg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 700" role="img" aria-label="نقشه پلان جانمایی میلگردهای فونداسیون" style="width:100%;height:auto;max-width:900px">'+shapes.join("")+'</svg>';
    let sectionSvg="";
    const sectionReady=vl.status==="geometric_fit"||vl.status==="does_not_fit";
    if(sectionReady){
     const sectionShapes=[];
     const secLeft=150,secTop=42,secWidth=600,secHeight=180;
     const thicknessMm=vl.thicknessMm;
     const secScale=secHeight/thicknessMm;
     const yFromBottom=y=>secTop+secHeight-y*secScale;
     const bottomY=yFromBottom(vl.bottomCenterFromBottomMm);
     const topY=yFromBottom(vl.topCenterFromBottomMm);
     sectionShapes.push('<rect x="'+secLeft+'" y="'+secTop+'" width="'+secWidth+'" height="'+secHeight+'" fill="#f7f9fa" stroke="#172b3a" stroke-width="2"/>');
     sectionShapes.push('<line x1="'+(secLeft+24)+'" y1="'+bottomY+'" x2="'+(secLeft+secWidth-24)+'" y2="'+bottomY+'" stroke="#176b87" stroke-width="5"/>');
     sectionShapes.push('<line x1="'+(secLeft+24)+'" y1="'+topY+'" x2="'+(secLeft+secWidth-24)+'" y2="'+topY+'" stroke="#b56a20" stroke-width="5"/>');
     sectionShapes.push('<text x="450" y="24" text-anchor="middle" font-size="17" font-weight="bold" fill="#172b3a">نمای شماتیک مقطع قائم شبکه‌ها</text>');
     sectionShapes.push('<text x="450" y="246" text-anchor="middle" font-size="12" fill="#334">ضخامت '+esc(fmt(thicknessMm))+' mm | زیرین: '+esc(vl.bottomAxis)+' | بالایی: '+esc(vl.topAxis)+'</text>');
     sectionShapes.push('<text x="165" y="'+(bottomY-9)+'" font-size="12" fill="#176b87">محور '+esc(vl.bottomAxis)+' : '+esc(fmt(vl.bottomCenterFromBottomMm))+' mm از کف</text>');
     sectionShapes.push('<text x="165" y="'+(topY-9)+'" font-size="12" fill="#8a4c12">محور '+esc(vl.topAxis)+' : '+esc(fmt(vl.topCenterFromBottomMm))+' mm از کف</text>');
     sectionShapes.push('<text x="450" y="270" text-anchor="middle" font-size="11" fill="'+(vl.status==="geometric_fit"?"#276749":"#a33")+'">'+esc(vl.message)+'</text>');
     sectionSvg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 290" role="img" aria-label="نمای شماتیک مقطع قائم شبکه‌های آرماتور" style="width:100%;height:auto;max-width:900px">'+sectionShapes.join("")+'</svg>';
    }else{
     sectionSvg='<p class="hint">نمای مقطع قائم تولید نشد؛ برای تعیین تراز واقعی، راستای لایه زیرین، فاصله آزاد قائم و پوشش رویی باید کامل و معتبر باشند.</p>';
    }
    const scheduleRows=[];
    barSchedule.forEach(b=>scheduleRows.push({mark:b.mark,role:b.role+" "+b.axis,dia:b.dia,quantity:1,geometry:Number.isFinite(b.geometryLengthMm)?b.geometryLengthMm:null,cut:null,weight:null}));
    const bentItems=(pc.geometrySummaries||[]).filter(g=>g.type==="starter_bar"||g.type==="rebar");
    const reservedMarks=new Set(barSchedule.map(b=>String(b.mark)));
    bentItems.forEach(g=>{if(typeof g.barMark==="string"&&g.barMark.trim())reservedMarks.add(g.barMark);});
    const seenMarks=new Set();
    scheduleRows.forEach(r=>{seenMarks.add(String(r.mark));});
    let scheduleBentIndex=0;
    bentItems.forEach(g=>{
     const qty=g.quantity,dia=g.diameterMm,cut=Number.isFinite(g.shopCutLengthMm)&&g.shopCutLengthMm>0?g.shopCutLengthMm:null;
     let mark;
     if(typeof g.barMark==="string"&&g.barMark.trim())mark=g.barMark;
     else{
      do{scheduleBentIndex++;mark="FW-"+String(scheduleBentIndex).padStart(3,"0");}while(reservedMarks.has(mark)||seenMarks.has(mark));
      reservedMarks.add(mark);
     }
     const duplicate=seenMarks.has(mark);
     seenMarks.add(mark);
     const weight=Number.isInteger(qty)&&qty>0&&Number.isFinite(dia)&&dia>0&&cut!==null?qty*(cut/1000)*(dia*dia/162):null;
     scheduleRows.push({mark,markStatus:duplicate?"شناسه تکراری؛ اصلاح لازم است":"",role:"انتظار/خم‌دار",dia:Number.isFinite(dia)?dia:null,quantity:Number.isInteger(qty)&&qty>0?qty:null,geometry:Number.isFinite(g.pathLengthMm)?g.pathLengthMm:null,cut,weight});
    });
    const tableRows=scheduleRows.map(r=>'<tr'+(r.markStatus?' class="schedule-mark-warning"':'')+'><td>'+esc(r.mark)+'</td><td>'+esc(r.role)+'</td><td>'+(Number.isFinite(r.dia)?esc(fmt(r.dia)):"نامشخص")+'</td><td>'+(Number.isInteger(r.quantity)?esc(r.quantity):"نامشخص")+'</td><td>'+(Number.isFinite(r.geometry)?esc(fmt(r.geometry)):"نامشخص")+'</td><td>'+(Number.isFinite(r.cut)?esc(fmt(r.cut)):"ثبت نشده")+'</td><td>'+(Number.isFinite(r.weight)?esc(fmt(r.weight)):"محاسبه نشده")+'</td><td>'+(r.markStatus||"—")+'</td></tr>').join("");
    const scheduleHtml='<section class="foundation-bar-schedule"><h3>لیستوفر مقدماتی میلگردها</h3><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th>شناسه</th><th>نقش / راستا</th><th>قطر (mm)</th><th>تعداد</th><th>طول هندسی هر شاخه (mm)</th><th>طول برش ثبت‌شده (mm)</th><th>وزن نظری کل (kg)</th><th>کنترل شناسه</th></tr></thead><tbody>'+tableRows+'</tbody></table></div><p>طول هندسی مسیر، طول برش کارگاهی نیست. برای شبکه مستقیم و مسیر خم‌دار فاقد طول برش صریح، وزن لیستوفر محاسبه نشده است. وزن فقط با تعداد، قطر اسمی و طول برش معتبر ثبت‌شده محاسبه می‌شود. شناسه‌های تکراری دستی علامت‌گذاری می‌شوند و پیش از تهیه نقشه اجرایی باید اصلاح شوند.</p></section>';
    drawing.innerHTML=planSvg+'<h3>مقطع قائم و وضعیت تراز شبکه‌ها</h3>'+sectionSvg+scheduleHtml;
    drawing.dataset.ready="true";
    drawing.dataset.printReady=printReadiness.ready?"true":"false";
    if(!printReadiness.ready){
     const warning=document.createElement("p");
     warning.className="hint";
     warning.textContent="چاپ مسدود است: "+printReadiness.reasons.join(" | ");
     drawing.prepend(warning);
    }else if(pc.status==="not_checked"){
     const warning=document.createElement("p");
     warning.className="hint";
     warning.textContent="هشدار: موانع/انکربولت‌ها کنترل نشده‌اند؛ این نقشه صرفاً جانمایی مقدماتی است.";
     drawing.prepend(warning);
    }
    if(printRebarBtn)printRebarBtn.disabled=!printReadiness.ready;
   }
  }catch(e){if(rebarOut)rebarOut.textContent="کنترل انجام نشد: "+e.message;}
 });
 /* Prevent stale footing results from remaining visible after footing inputs change. */
 const footingResultIds=["foundationScreenResult","foundationShearDemandResult","foundationFlexureDemandResult","foundationRebarCheckResult"];
 const footingDependencyIds=new Set(["columnWidthX","columnWidthZ","soilQa","soilQaBasis"]);
 const isFootingInput=t=>!!t&&(
  String(t.name||"").startsWith("footing")||
  String(t.id||"").startsWith("footing")||
  String(t.id||"")==="foundationAnchorageInput"||
  footingDependencyIds.has(String(t.name||""))||
  footingDependencyIds.has(String(t.id||""))
 );
 const clearFootingResults=()=>{
  footingResultIds.forEach(id=>{const el=document.getElementById(id);if(el)el.textContent="ورودی‌های پی تغییر کرده‌اند؛ برای به‌روزرسانی، محاسبه را دوباره اجرا کنید.";});
  const drawing=document.getElementById("foundationRebarDrawing");
  if(drawing){drawing.dataset.ready="false";drawing.dataset.printReady="false";drawing.textContent="ورودی‌های پی تغییر کرده‌اند؛ نقشه قبلی منقضی است. کنترل آرماتور را دوباره اجرا کنید.";}
  if(printRebarBtn)printRebarBtn.disabled=true;
  const anchorageStatus=document.getElementById("foundationAnchorageStatus");
  if(anchorageStatus)anchorageStatus.textContent="ورودی مهاری تغییر کرده است؛ ممیزی را دوباره اجرا کنید.";
 };
 const invalidateSlsPackageIfProjectChanged=target=>{
  const name=String(target?.name||"");
  if(!projectSignatureElements.includes(target))return;
  if(!reactionTransferFields.has(name)&&window.SahroudSteelVerifiedSLSReactionPackage){
   window.SahroudSteelVerifiedSLSReactionPackage=null;window.SahroudSteelVerifiedSLSProjectSignature=null;window.SahroudSteelVerifiedSLSNodeId=null;
   if(reactionOutput)reactionOutput.textContent="ورودی‌های پروژه تغییر کرده‌اند؛ بسته SLS قبلی منقضی شد و باید دوباره بارگذاری شود.";
  }
 };
 form.addEventListener("input",e=>{if(isFootingInput(e.target))clearFootingResults();invalidateSlsPackageIfProjectChanged(e.target);});
 form.addEventListener("change",e=>{if(isFootingInput(e.target))clearFootingResults();invalidateSlsPackageIfProjectChanged(e.target);});
 button.addEventListener("click",()=>{
  try{
   const slsDemand=assertVerifiedSlsTransfer(window.SahroudSteelVerifiedSLSReactionPackage);
   const close=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(b));
   const transferred=[["footingN",slsDemand.N_kN],["footingMx",slsDemand.Mx_kNm],["footingMz",slsDemand.Mz_kNm],["footingHx",slsDemand.Hx_kN],["footingMy",slsDemand.My_kNm],["footingHz",slsDemand.Hz_kN]];
   for(const [name,expected] of transferred)if(!close(value(name),expected))throw Error("ورودی "+name+" پس از انتقال با بسته SLS تأییدشده و ترکیب "+slsDemand.combinationId+" تطابق ندارد؛ بسته را دوباره بارگذاری کنید.");
   const B=value("footingWidth"),L=value("footingLength"),qa=value("soilQa");
   const N=value("footingN"),Mx=value("footingMx"),Mz=value("footingMz");
   const HxRaw=value("footingHx"),HzRaw=value("footingHz"),MyRaw=value("footingMy");
   const Hx=Number.isFinite(HxRaw)?HxRaw:0,Hz=Number.isFinite(HzRaw)?HzRaw:0,My=Number.isFinite(MyRaw)?MyRaw:0;
   const Hresult=Math.hypot(Hx,Hz);
   const mu=value("footingFriction");
   const missing=[];
   if(!(B>0))missing.push("عرض پی");
   if(!(L>0))missing.push("طول پی");
   if(!(qa>0))missing.push("ظرفیت مجاز خاک");
   if(!(N>0))missing.push("نیروی محوری فشاری خدمت N");
   if(!Number.isFinite(Mx))missing.push("لنگر حول محور x");
   if(!Number.isFinite(Mz))missing.push("لنگر حول محور z");
   if(Hresult>1e-8&&!(Number.isFinite(mu)&&mu>=0&&mu<=2))missing.push("ضریب اصطکاک μ از گزارش ژئوتکنیک");
   if(missing.length)throw Error("ورودی‌های لازم کامل نیست: "+missing.join("، "));
   if(!form.elements.namedItem("soilQaBasis")?.value)throw Error("مبنای ظرفیت مجاز خاک (خالص/ناخالص) را انتخاب کنید.");
   const A=B*L;
   const q0=N/A;
   const dx=6*Math.abs(Mz)/(L*B*B);
   const dz=6*Math.abs(Mx)/(B*L*L);
   const qmax=q0+dx+dz,qmin=q0-dx-dz;
   const ex=Math.abs(Mz)/N,ez=Math.abs(Mx)/N;
   const kernX=B/6,kernZ=L/6;
   const fullContact=qmin>=0;
   /* The linear full-contact pressure envelope is not valid once qmin is tensile. */
   const bearing=fullContact&&qmax<=qa;
   const bearingStatus=!fullContact?"قابل تأیید نیست؛ qmin منفی است و تحلیل تماس جزئی لازم است":qmax<=qa?"قبول در این غربال":"رد؛ ابعاد/بار/ظرفیت خاک باید بازبینی شود";
   /* Rectangular kern under biaxial bending: 6|ex|/B + 6|ez|/L <= 1. */
   const kernRatio=6*ex/B+6*ez/L;
   const kern=kernRatio<=1+1e-10;
   const lines=[
    "غربال مقدماتی فشار زیر پی — نه طراحی فونداسیون",
    "ابعاد پی: "+fmt(B)+" × "+fmt(L)+" متر | مساحت: "+fmt(A)+" مترمربع",
    "محورها: X عرض پی B، Z طول پی L، Y قائم؛ Mz توزیع فشار در عرض و Mx در طول را ایجاد می‌کند.",
    "N خدمت: "+fmt(N)+" kN | Mx: "+fmt(Mx)+" kN.m | Mz: "+fmt(Mz)+" kN.m",
    "نیروهای افقی منتقل‌شده: Hx="+fmt(Hx)+" kN، Hz="+fmt(Hz)+" kN؛ برآیند افقی H="+fmt(Hresult)+" kN.",
    "لنگر پیچشی حول محور قائم My="+fmt(My)+" kN.m؛ در توزیع فشار خطی زیر پی لحاظ نشده و کنترل پیچش جداگانه لازم است.",
    Hresult>1e-8?"غربال اصطکاک پایه: μ="+fmt(mu)+"؛ مقاومت اصطکاکی مقدماتی μN="+fmt(mu*N)+" kN؛ نسبت مقاومت اصطکاکی به تقاضای افقی="+fmt((mu*N)/Hresult)+" (بدون معیار قبولی؛ وزن پی/خاک، آب، زلزله، اندرکنش و مقاومت غیراصطکاکی لحاظ نشده‌اند).":"تقاضای افقی ناچیز است؛ نسبت لغزش محاسبه نشد.",
    "q میانگین: "+fmt(q0)+" kPa | q حداقل تقریبی: "+fmt(qmin)+" kPa | q حداکثر تقریبی: "+fmt(qmax)+" kPa",
    "ظرفیت مجاز واردشده: "+fmt(qa)+" kPa ("+form.elements.namedItem("soilQaBasis").value+")",
    "خروج از مرکزیت: ex=|Mz|/N="+fmt(ex)+" m ، ez=|Mx|/N="+fmt(ez)+" m",
    "کنترل مقدماتی qmax ≤ qa: "+bearingStatus,
    "تماس فشاری کامل (qmin ≥ 0): "+(fullContact?"برقرار":"برقرار نیست؛ تحلیل تماس جزئی و طراحی ویژه لازم است"),
    "کنترل هسته مرکزی مستطیل با اثر همزمان دو خروج از مرکزیت: 6ex/B + 6ez/L = "+fmt(kernRatio)+" (حداکثر 1)؛ "+(kern?"برقرار":"برقرار نیست"),
    "حدود یک‌سوم ابعاد به‌تنهایی معیار کافی برای خمش دومحوره نیستند؛ معیار بالا باید همزمان در هر دو جهت برقرار باشد.",
    "",
    "محدودیت: این محاسبه با توزیع خطی فشار برای پی صلب و بدون وزن پی/خاک روی آن انجام شده است. خالص/ناخالص بودن qa باید با تعریف بارها سازگار شود.",
    "نشست، لغزش، واژگونی کلی، پانچ، برش یک‌طرفه، خمش، آرماتور، طول مهاری، برش پانچ ستون، اثر زلزله و اندرکنش گروه پی کنترل نشده‌اند. نتیجه مجوز اجرا یا تأیید پی نیست."
   ];
   output.textContent=lines.join("\n");
  }catch(e){output.textContent="کنترل انجام نشد: "+e.message;}
 });
})();