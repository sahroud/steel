(function(root){
 "use strict";
 const finite=(v,label)=>{if(v===null||v===undefined||typeof v==="boolean"||(typeof v==="string"&&!v.trim()))throw new Error(label+" نباید خالی باشد.");const n=Number(v);if(!Number.isFinite(n))throw new Error(label+" نامعتبر است.");return n;};
 function toSlsBatch(result,sourceReference){
  if(!result||typeof result!=="object")throw new Error("ابتدا تحلیل سه‌بعدی را اجرا کنید.");
  if(result.success!==true)throw new Error("حل‌گر موفقیت تحلیل را تأیید نکرده است.");
  if(result.equilibrium?.ok!==true)throw new Error("تعادل حل‌گر تأیید نشده است.");
  if(result.supportReactionLedgerAudit?.complete!==true)throw new Error("دفتر واکنش پایه‌ها کامل و معتبر نیست.");
  if(result.combinationClassification!=="SLS"||result.combinationStatus!=="verified")
   throw new Error("این خروجی با برچسب SLS تأییدشده ثبت نشده است؛ برای جلوگیری از برچسب‌گذاری نادرست به بسته SLS منتقل نشد.");
  if(typeof sourceReference!=="string"||!sourceReference.trim())
   throw new Error("مرجع مستند ترکیب SLS را وارد کنید.");
  const ledger=result.supportReactionLedger;
  if(!Array.isArray(ledger)||!ledger.length)throw new Error("دفتر واکنش خالی است.");
  const supports=ledger.map(row=>{
   if(row.units?.force!=="N"||row.units?.moment!=="N.m"||row.units?.coordinates!=="m")
    throw new Error("واحد دفتر واکنش با قرارداد مورد انتظار سازگار نیست.");
   const c=row.coordinatesM||{},f=row.reactionN||{},m=row.reactionNm||{};
   return {nodeId:String(row.nodeId),coordinatesM:{x:finite(c.x,"X"),y:finite(c.y,"Y"),z:finite(c.z,"Z")},
    fixedDofs:Array.isArray(row.fixedDofs)?row.fixedDofs.slice():[],
    FxkN:finite(f.Fx,"Fx")/1000,FykN:finite(f.Fy,"Fy")/1000,FzkN:finite(f.Fz,"Fz")/1000,
    MxkNm:finite(m.Mx,"Mx")/1000,MykNm:finite(m.My,"My")/1000,MzkNm:finite(m.Mz,"Mz")/1000};
  });
  return {cases:[{loadCase:String(result.loadCase||"SLS-live"),loadCaseLabel:String(result.loadCaseLabel||"تحلیل زنده"),
   classification:"SLS",solverEquilibriumOK:true,sourceReference:sourceReference.trim(),supports}]};
 }
 function render(){
  if(!root.document)return;
  const panel=root.document.getElementById("foundationSoilPanel");
  if(!panel||panel.dataset.liveReactionAdapter==="true")return;
  const anchor=root.document.getElementById("foundationSlsBatchInput");
  if(!anchor)return;
  panel.dataset.liveReactionAdapter="true";
  const wrap=root.document.createElement("div");
  wrap.className="notice";
  wrap.innerHTML='<strong>انتقال مستقیم دفتر واکنش حل‌گر</strong><p>فقط خروجی‌ای پذیرفته می‌شود که خود حل‌گر آن را SLS تأییدشده و دارای تعادل و دفتر واکنش کامل ثبت کرده باشد.</p><label for="foundationLiveSlsSource">مرجع مستند ترکیب SLS</label><input id="foundationLiveSlsSource" type="text" placeholder="نام/نسخه آیین‌نامه، شماره ترکیب و مرجع محاسبات"><button id="btnImportLiveFoundationSls" type="button" class="btn secondary">دریافت واکنش از آخرین تحلیل سه‌بعدی</button><pre id="foundationLiveSlsStatus" aria-live="polite"></pre>';
  anchor.parentNode.insertBefore(wrap,anchor);
  root.document.getElementById("btnImportLiveFoundationSls").addEventListener("click",()=>{
   const out=root.document.getElementById("foundationLiveSlsStatus");
   try{
    const result=root.SteelStructuralModel?.last3DResult;
    const batch=toSlsBatch(result,root.document.getElementById("foundationLiveSlsSource").value);
    anchor.value=JSON.stringify(batch,null,2);
    out.textContent="دفتر واکنش منتقل شد؛ اکنون بسته را اعتبارسنجی کنید. این انتقال، صحت مهندسی مرجع ترکیب واردشده را مستقلاً تأیید نمی‌کند.";
    out.style.color="#15803d";
   }catch(e){out.textContent=e.message;out.style.color="#b45309";}
  });
 }
 const api=Object.freeze({toSlsBatch,render});
 root.SahroudFoundationLiveReactionAdapter=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root.document){if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",render);else render();}
})(typeof window!=="undefined"?window:globalThis);
