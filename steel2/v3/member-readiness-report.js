/* SAHROUD STEEL — auditable member stability/readiness report.
 * This module formats existing readiness evidence only. It never calculates resistance
 * and never emits PASS/approved design states.
 */
(function(root){
 "use strict";
 const esc=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
 function buildReport(readiness,project){
  if(!readiness||!Array.isArray(readiness.rows)||!readiness.rows.length)
   throw new Error("گزارش ممیزی اعضا موجود نیست؛ ابتدا بازیابی تقاضا و ممیزی آمادگی را اجرا کنید.");
  const rows=readiness.rows.map((row,index)=>{
   const issues=Array.isArray(row.issues)?row.issues:[];
   const status=row.inputStatus==="INPUTS_PRESENT"?"ورودی‌ها موجود؛ ظرفیت ارزیابی‌نشده":"ناقص / نیازمند تکمیل";
   return '<tr><td>'+ (index+1) +'</td><td>'+esc(row.memberId)+'</td><td>'+esc(row.sectionKey||"—")+'</td><td>'+esc(row.sectionProfile||"—")+'</td><td>'+esc(row.lengthM??"—")+'</td><td>'+esc(status)+'</td><td>'+(issues.length?'<ul>'+issues.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>':'<span>نقص ورودی در این ممیزی ثبت نشده؛ کنترل ظرفیت همچنان انجام نشده است.</span>')+'</td><td>NOT_ASSESSABLE</td></tr>';
  }).join("");
  const errors=Array.isArray(readiness.errors)?readiness.errors:[];
  const generatedAt=new Date().toISOString();
  const projectName=project?.name||"SAHROUD STEEL";
  const projectValue=(key)=>{const value=String(project?.[key]??"").trim();return value?esc(value):"ثبت نشده";};
  const projectMeta='<h2>مشخصات پروژه</h2><table><tbody><tr><th>نام پروژه</th><td>'+esc(projectName)+'</td><th>شهر</th><td>'+projectValue("city")+'</td></tr><tr><th>دهانه (m)</th><td>'+projectValue("span")+'</td><th>طول (m)</th><td>'+projectValue("length")+'</td></tr><tr><th>ارتفاع ستون (m)</th><td>'+projectValue("columnHeight")+'</td><th>زمان گزارش</th><td>'+esc(generatedAt)+'</td></tr></tbody></table>';
  const summary='<p>تعداد اعضا: <b>'+esc(readiness.memberCount??readiness.rows.length)+'</b> | ورودی کامل: <b>'+esc(readiness.inputReadyCount??0)+'</b> | ورودی ناقص: <b>'+esc(readiness.inputIncompleteCount??readiness.rows.length)+'</b> | اعضای قابل ارزیابی ظرفیت: <b>0</b></p>';
  return '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>گزارش ممیزی پایداری اعضا</title><style>body{font-family:Tahoma,Arial,sans-serif;color:#17251f;line-height:1.8;margin:24px}h1,h2{color:#155b43} .warning{border:2px solid #a45b16;background:#fff8ed;padding:12px;border-radius:8px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #aab9b1;padding:7px;vertical-align:top}th{background:#e8f2ed}ul{margin:0;padding-right:18px} .meta{color:#52645b;font-size:12px}@media print{body{margin:10mm;font-size:10pt}tr{break-inside:avoid}h1,h2{break-after:avoid}table{font-size:8pt}thead{display:table-header-group}}</style></head><body><h1>گزارش ممیزی ورودی پایداری و آمادگی طراحی اعضا</h1><p>'+esc(projectName)+'</p><p class="meta">نسخه گزارش: 1.1</p>'+projectMeta+summary+'<div class="warning"><b>محدودیت اساسی:</b> این سند فقط ممیزی پوشش اعضا، تقاضا و کفایت داده‌های ورودی است. هیچ مقاومت، نسبت بهره‌برداری یا کنترل ظرفیت آیین‌نامه‌ای محاسبه نشده است. وضعیت همه اعضا عمداً NOT_ASSESSABLE است؛ این گزارش تأیید طراحی یا مجوز اجرا نیست.</div><h2>نتایج به تفکیک عضو</h2><table><thead><tr><th>ردیف</th><th>شناسه عضو</th><th>گروه</th><th>مقطع</th><th>طول (m)</th><th>وضعیت ورودی</th><th>موارد و شواهد</th><th>وضعیت طراحی</th></tr></thead><tbody>'+rows+'</tbody></table>'+(errors.length?'<h2>خطاهای کلی ممیزی</h2><ul>'+errors.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>':'')+'<h2>دامنه کنترل‌های ظرفیتِ انجام‌نشده</h2><p>کمانش محوری، خمش حول دو محور، برش، پیچش، اندرکنش نیروها، کمانش موضعی، کمانش پیچشی‌ـ‌جانبی، پایداری عضو و بهره‌برداری/تغییرمکان.</p><p class="meta">این گزارش از داده‌های ممیزی موجود تولید شده و جایگزین محاسبات و بازبینی مهندس محاسب مسئول نیست.</p></body></html>';
 }
 function init(){
  const download=document.getElementById("memberReadinessReportDownload");
  const print=document.getElementById("memberReadinessReportPrint");
  const status=document.getElementById("memberReadinessReportStatus");
  const getHtml=()=>{
   const form=document.getElementById("projectForm");
   const value=name=>String(form?.elements?.namedItem(name)?.value??"").trim();
   const project={...(root.SahroudSteelV3ProjectMeta||{}),name:value("projectName")||root.SahroudSteelV3ProjectMeta?.name||"SAHROUD STEEL",city:value("city"),span:value("span"),length:value("length"),columnHeight:value("columnHeight")};
   return buildReport(root.SahroudSteelV3MemberReadiness,project);
  };
  if(download)download.addEventListener("click",()=>{
   try{const blob=new Blob([getHtml()],{type:"text/html;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="sahroud-member-readiness-report.html";a.hidden=true;document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1500);if(status)status.textContent="گزارش HTML ذخیره شد؛ برای PDF آن را باز و چاپ کنید.";}
   catch(error){if(status)status.textContent="تولید گزارش ناموفق: "+error.message;}
  });
  if(print)print.addEventListener("click",()=>{
   try{const w=window.open("","_blank");if(!w)throw new Error("پنجره چاپ مسدود شد؛ اجازه بازشدن پنجره را بدهید.");w.document.open();w.document.write(getHtml());w.document.close();w.focus();w.print();if(status)status.textContent="پنجره چاپ باز شد؛ مقصد Save as PDF را انتخاب کنید.";}
   catch(error){if(status)status.textContent="چاپ گزارش ناموفق: "+error.message;}
  });
 }
 const api={buildReport};
 root.SahroudMemberReadinessReport=api;
 if(typeof document!=="undefined"){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();}
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof globalThis!=="undefined"?globalThis:this);
