/* SAHROUD STEEL V3 - grade beam section layout display. */
(function(){
 "use strict";
 const form=document.getElementById("projectForm");
 const out=document.getElementById("gradeBeamSectionLayoutResult");
 if(!form||!out||!window.SahroudSteelGradeBeamSection)return;
 const svgNS="http://www.w3.org/2000/svg";
 let drawing=document.getElementById("gradeBeamSectionDrawing");
 if(!drawing){drawing=document.createElementNS(svgNS,"svg");drawing.id="gradeBeamSectionDrawing";drawing.setAttribute("role","img");drawing.setAttribute("aria-label","نمای مقطع شناژ و جانمایی میلگردهای طولی");drawing.setAttribute("viewBox","0 0 640 430");drawing.setAttribute("width","100%");drawing.style.maxWidth="640px";drawing.style.display="block";drawing.style.margin="12px auto";drawing.style.background="#fff";drawing.style.border="1px solid #d5dde3";drawing.style.borderRadius="10px";out.insertAdjacentElement("afterend",drawing);}
 const ids={widthMm:"gradeBeamWidth",heightMm:"gradeBeamHeight",coverMm:"gradeBeamCover",stirrupDiaMm:"gradeBeamStirrupDia",clearSpacingMm:"gradeBeamClearSpacing",topCount:"gradeBeamTopBars",topDiaMm:"gradeBeamTopBarDia",bottomCount:"gradeBeamBottomBars",bottomDiaMm:"gradeBeamBottomBarDia"};
 const fmt=n=>Number(n).toLocaleString("fa-IR",{maximumFractionDigits:2});
 function update(){
  try{
   const input={};
   for(const [key,id] of Object.entries(ids)){
    const el=form.elements.namedItem(id),raw=String(el?.value??"").trim();
    if(raw==="")throw new Error("ورودی "+id+" خالی است.");
    input[key]=Number(raw)*(key==="widthMm"||key==="heightMm"?1000:1);
   }
   const r=window.SahroudSteelGradeBeamSection.calculate(input);
   const lines=[
    "جانمایی هندسی مقطع شناژ — واحد مختصات: mm",
    "مبدأ x وسط مقطع و مبدأ y کف بتن است.",
    "عرض و ارتفاع داخلی خاموت: "+fmt(r.section.insideStirrupWidthMm)+" × "+fmt(r.section.insideStirrupHeightMm),
    "ابعاد محور خاموت: "+fmt(r.stirrup.centrelineWidthMm)+" × "+fmt(r.stirrup.centrelineHeightMm),
    "ردیف بالا: "+r.rows.top.count+" شاخه Ø"+fmt(r.rows.top.diameterMm)+" | y="+fmt(r.rows.top.positions[0].y)+" | فاصله آزاد واقعی="+(r.rows.top.clearSpacingMm===null?"تک‌میلگرد":fmt(r.rows.top.clearSpacingMm))+" | "+(r.rows.top.clearSpacingPass?"قابل قبول نسبت به فاصله هدف":"کمتر از فاصله هدف"),
    "مختصات x ردیف بالا: "+r.rows.top.positions.map(p=>fmt(p.x)).join(" ، "),
    "ردیف پایین: "+r.rows.bottom.count+" شاخه Ø"+fmt(r.rows.bottom.diameterMm)+" | y="+fmt(r.rows.bottom.positions[0].y)+" | فاصله آزاد واقعی="+(r.rows.bottom.clearSpacingMm===null?"تک‌میلگرد":fmt(r.rows.bottom.clearSpacingMm))+" | "+(r.rows.bottom.clearSpacingPass?"قابل قبول نسبت به فاصله هدف":"کمتر از فاصله هدف"),
    "مختصات x ردیف پایین: "+r.rows.bottom.positions.map(p=>fmt(p.x)).join(" ، "),
    "فاصله آزاد قائم بین دو ردیف: "+fmt(r.verticalClearSpacingMm)+" mm | "+(r.verticalClearSpacingPass?"مناسب نسبت به فاصله هدف":"کمتر از فاصله هدف"),
    "نتیجه هندسی: "+(r.geometryPass?"جانمایی از نظر فاصله‌های ورودی قابل چیدمان است":"جانمایی نیازمند اصلاح است"),
    "حداقل‌های پروژه: "+(r.projectMinimumsPass?"رعایت شده":"برخی رعایت نشده"),
    r.warning
   ];
   out.textContent=lines.join("\n");
   out.dataset.status=r.geometryPass&&r.projectMinimumsPass?"pass":"review";
  }catch(e){out.textContent="جانمایی مقطع محاسبه نشد: "+e.message;out.dataset.status="incomplete";}
 }
 Object.values(ids).forEach(id=>form.elements.namedItem(id)?.addEventListener("input",update));
 Object.values(ids).forEach(id=>form.elements.namedItem(id)?.addEventListener("change",update));
 update();
})();
