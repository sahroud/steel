/* SAHROUD STEEL V3 - overhead crane input completeness review.
 * Captures manufacturer/project data only; does not derive wheel loads,
 * dynamic factors, braking forces, runway actions, frame reactions or design.
 */
(function(root){
 "use strict";
 const required=[
  ["craneRatedCapacity_t","ظرفیت نامی جرثقیل"],
  ["craneBridgeWeight_kN","وزن پل جرثقیل"],
  ["craneTrolleyWeight_kN","وزن ترولی و بالابر"],
  ["craneMaxWheelReaction_kN","حداکثر واکنش قائم چرخ"],
  ["craneMinWheelReaction_kN","حداقل واکنش قائم چرخ"],
  ["craneWheelsPerRail","تعداد چرخ روی هر ریل"],
  ["craneWheelSpacing_m","فاصله طولی چرخ‌ها"],
  ["craneRailGauge_m","فاصله محور دو ریل"],
  ["craneLongitudinalForce_kN","نیروی افقی طولی/ترمز"],
  ["craneTransverseForce_kN","نیروی افقی عرضی/ضربه جانبی"],
  ["craneDynamicIncluded","وضعیت شمول اثرات دینامیکی در واکنش اعلامی"],
  ["craneSource","منبع و صفحه داده سازنده"],
  ["craneEdition","مدل، سری و ویرایش کاتالوگ"]
 ];
 const numeric=["craneRatedCapacity_t","craneBridgeWeight_kN","craneTrolleyWeight_kN","craneMaxWheelReaction_kN","craneMinWheelReaction_kN","craneWheelsPerRail","craneWheelSpacing_m","craneRailGauge_m","craneLongitudinalForce_kN","craneTransverseForce_kN"];
 function review(input){
  input=input||{};
  if(String(input.crane||"none")==="none")return {status:"not_applicable",ready:true,blockers:[],warnings:[],values:null};
  const blockers=[],warnings=[];
  const values={};
  for(const [key,label] of required){
   const raw=input[key];
   if(raw===undefined||String(raw).trim()===""){blockers.push(label+" باید از مدارک سازنده/پروژه وارد شود.");continue;}
   if(numeric.includes(key)){
    const n=Number(raw);
    if(!Number.isFinite(n)||n<0||(key!=="craneLongitudinalForce_kN"&&key!=="craneTransverseForce_kN"&&n<=0)){
     blockers.push(label+" باید مقدار عددی معتبر و در دامنه مجاز داشته باشد.");continue;
    }
    values[key]=n;
   }else values[key]=String(raw).trim();
  }
  if(values.craneWheelsPerRail!==undefined&&!Number.isInteger(values.craneWheelsPerRail))blockers.push("تعداد چرخ روی هر ریل باید عدد صحیح باشد.");
  if(values.craneMinWheelReaction_kN!==undefined&&values.craneMaxWheelReaction_kN!==undefined&&values.craneMinWheelReaction_kN>values.craneMaxWheelReaction_kN)blockers.push("حداقل واکنش چرخ نمی‌تواند از حداکثر واکنش بیشتر باشد.");
  if(values.craneDynamicIncluded!==undefined&&!["yes","no"].includes(values.craneDynamicIncluded))blockers.push("مشخص کنید واکنش چرخ اعلامی اثرات دینامیکی را دربر می‌گیرد یا خیر.");
  warnings.push("این مرحله فقط کامل‌بودن داده‌های ورودی جرثقیل را ممیزی می‌کند؛ بارها هنوز به ریل، تیر حمال، ستون، قاب یا فونداسیون منتقل نشده‌اند.");
  warnings.push("هیچ واکنش چرخ، ضریب ضربه، نیروی ترمز یا نیروی جانبی از ظرفیت اسمی جرثقیل استنتاج نمی‌شود.");
  warnings.push("پیش از تحلیل باید آرایش واقعی چرخ‌ها، محل حرکت ترولی، وضعیت باربرداری، مسیر انتقال نیرو و ترکیبات بار با نقشه/مدارک سازنده و ضابطه حاکم کنترل شود.");
  return {status:blockers.length?"incomplete":"input_complete_unverified",ready:blockers.length===0,blockers,warnings,values};
 }
 root.SahroudCraneInputReview={review};
 if(typeof module!=="undefined"&&module.exports)module.exports={review};
})(typeof window!=="undefined"?window:globalThis);
