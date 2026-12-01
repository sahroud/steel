(function(root){
 "use strict";
 function render(){
  if(!root.document)return;
  const panel=root.document.getElementById("foundationSoilPanel");
  if(!panel||panel.dataset.actionMappingUiInitialized==="true")return;
  panel.dataset.actionMappingUiInitialized="true";
  const $=id=>root.document.getElementById(id);
  const button=$("btnMapFoundationActions"),input=$("foundationLocalGeometryInput"),
   sense=$("foundationReactionSense"),selected=$("selectedFoundationNodeId"),
   batchInput=$("foundationSlsBatchInput"),out=$("foundationActionMappingResult"),
   soilCases=$("soilReactionCases");
  if(!button||!input||!sense||!selected||!batchInput||!out||!soilCases)return;
  button.addEventListener("click",()=>{
   try{
    if(!root.SahroudFoundationReactionBatch||!root.SahroudFoundationActionMapping)
     throw new Error("ماژول‌های اعتبارسنجی و تبدیل واکنش بارگذاری نشده‌اند.");
    const batchPayload=JSON.parse(batchInput.value||"{}");
    const batch=root.SahroudFoundationReactionBatch.collectSlsReactionCases(batchPayload);
    const geometryPayload=JSON.parse(input.value||"{}");
    // The existing soil-pressure solver uses global X/Z axes. Refuse rotated local
    // systems here rather than silently feeding local moments as global moments.
    const axisTolerance=1e-6;
    const canonical={x:{x:1,y:0,z:0},y:{x:0,y:1,z:0},z:{x:0,y:0,z:1}};
    (geometryPayload.foundations||[]).forEach(item=>{
     for(const axis of ["x","y","z"]){
      const actual=item&&item.localAxes&&item.localAxes[axis],expected=canonical[axis];
      if(!actual||["x","y","z"].some(k=>!Number.isFinite(Number(actual[k]))||Math.abs(Number(actual[k])-expected[k])>axisTolerance))
       throw new Error("کنترل فشار فعلی فقط محورهای جهانی هم‌راستا X/Y/Z را می‌پذیرد؛ پایه "+String(item&&item.nodeId||"؟")+" محور "+axis+" چرخیده است. برای جلوگیری از خطای تبدیل، این پایه به ورودی فشار خاک منتقل نشد.");
     }
    });
    const mapped=root.SahroudFoundationActionMapping.mapSlsReactionBatchToFootingActions({
     batch,reactionSense:sense.value,foundations:geometryPayload.foundations
    });
    const nodeId=String(selected.value||"").trim();
    if(!nodeId)throw new Error("شناسه پایه موردنظر برای کنترل فشار خاک را وارد کنید.");
    const footing=mapped.foundations.find(x=>x.nodeId===nodeId);
    if(!footing)throw new Error("شناسه پایه انتخاب‌شده در بسته واکنش وجود ندارد.");
    const cases=footing.cases.map(c=>({
     name:/^SLS(?:[-_ ]|$)/i.test(c.loadCase)?c.loadCase:"SLS-"+c.loadCase,
     nameLabel:c.loadCaseLabel,sourceReference:c.sourceReference,
     serviceabilityCheck:"foundation-bearing",combinationDefinition:c.loadCaseLabel,
     columnOffsetXM:0,columnOffsetZM:0,
     NkN:c.NkN,MxkNm:c.MxkNm,MzkNm:c.MzkNm,HxkN:c.FxLocalkN,HzkN:c.FzLocalkN
    }));
    soilCases.value=JSON.stringify(cases,null,2);
    out.textContent="تبدیل واکنش‌ها برای پایه "+nodeId+" انجام شد. "+cases.length+
     " ترکیب SLS به ورودی کنترل فشار خاک منتقل شد.\n"+
     "اکنون ابعاد پی، ظرفیت مجاز و مرجع ژئوتکنیک را بررسی و سپس دکمه کنترل فشار را اجرا کنید.\n"+
     "خروجی کامل تبدیل:\n"+JSON.stringify(mapped,null,2);
    out.style.color="#15803d";
   }catch(error){out.textContent="تبدیل واکنش‌ها انجام نشد: "+error.message;out.style.color="#b45309";}
  });
 }
 const api=Object.freeze({render});
 root.SahroudFoundationActionMappingUI=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root.document){if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",render);else render();}
})(typeof window!=="undefined"?window:globalThis);
