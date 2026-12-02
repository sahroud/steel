/* SAHROUD STEEL V3 — review of geotechnical settlement values supplied by the designer.
 * This module does NOT predict settlement. It only compares externally calculated/report values
 * against project limits explicitly supplied from an approved geotechnical/design basis.
 */
(function(root){
 "use strict";
 function review(input){
  const required=["totalSettlementMm","totalLimitMm","differentialSettlementMm","differentialLimitMm","sourceReference"];
  for(const key of required)if(input[key]===undefined||input[key]===null||String(input[key]).trim()==="")throw new Error("همه مقادیر نشست، حدود مجاز و مرجع گزارش باید تکمیل شوند.");
  const total=Number(input.totalSettlementMm),totalLimit=Number(input.totalLimitMm);
  const differential=Number(input.differentialSettlementMm),differentialLimit=Number(input.differentialLimitMm);
  if(![total,totalLimit,differential,differentialLimit].every(Number.isFinite)||![total,totalLimit,differential,differentialLimit].every(x=>x>=0))throw new Error("مقادیر نشست و حدود مجاز باید عددی، متناهی و نامنفی باشند.");
  if(!String(input.sourceReference).trim())throw new Error("مرجع گزارش ژئوتکنیک و شماره صفحه الزامی است.");
  const totalPass=total<=totalLimit,differentialPass=differential<=differentialLimit;
  return {status:totalPass&&differentialPass?"within_user_supplied_limits":"exceeds_user_supplied_limits",totalSettlementMm:total,totalLimitMm:totalLimit,differentialSettlementMm:differential,differentialLimitMm:differentialLimit,totalPass,differentialPass,sourceReference:String(input.sourceReference).trim(),scope:"این ابزار نشست را محاسبه نمی‌کند؛ فقط مقادیر محاسبه‌شده در گزارش ژئوتکنیک/تحلیل معتبر را با حدود واردشده مقایسه می‌کند. کنترل صحت مدل خاک، نشست تحکیمی/ثانویه، اثر گروه پی و معیارهای پروژه مستقل است."};
 }
 function attach(doc){
  const form=doc.getElementById("projectForm"),button=doc.getElementById("foundationSettlementReviewBtn"),out=doc.getElementById("foundationSettlementReviewResult");
  if(!form||!button||!out)return;
  const read=name=>form.elements.namedItem(name)?.value??"";
  button.addEventListener("click",()=>{
   try{
    const r=review({totalSettlementMm:read("settlementTotalReported"),totalLimitMm:read("settlementTotalLimit"),differentialSettlementMm:read("settlementDifferentialReported"),differentialLimitMm:read("settlementDifferentialLimit"),sourceReference:read("settlementSource")});
    out.textContent=["نتیجه تطبیق نشستِ گزارش‌شده: "+(r.status==="within_user_supplied_limits"?"هر دو مقدار از حدود واردشده تجاوز نمی‌کنند":"حداقل یکی از مقادیر از حد مجاز واردشده بیشتر است"),"نشست کل: "+r.totalSettlementMm+" / حد مجاز: "+r.totalLimitMm+" mm — "+(r.totalPass?"مجاز":"بیش از حد"),"نشست نسبی/تفاضلی: "+r.differentialSettlementMm+" / حد مجاز: "+r.differentialLimitMm+" mm — "+(r.differentialPass?"مجاز":"بیش از حد"),"مرجع: "+r.sourceReference,r.scope,"این نتیجه صرفاً تطبیق داده‌های ورودی است و تأیید طراحی یا محاسبه مستقل نشست نیست."].join("\\n");
    out.dataset.status=r.status;
   }catch(e){out.textContent="تطبیق انجام نشد: "+e.message;out.dataset.status="incomplete";}
  });
 }
 root.SahroudFoundationSettlementReview={review,attach};
 if(typeof document!=="undefined")attach(document);
})(typeof window!=="undefined"?window:globalThis);
