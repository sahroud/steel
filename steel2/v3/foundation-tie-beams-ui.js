/* SAHROUD STEEL V3 - explicit grade beam route UI. */
(function(){
 "use strict";
 const form=document.getElementById("projectForm");
 const input=document.getElementById("gradeBeamPathsInput");
 const run=document.getElementById("gradeBeamPathsCheck");
 const out=document.getElementById("gradeBeamPathsResult");
 const supportsOut=document.getElementById("gradeBeamSupportsResult");
 if(!form||!input||!run||!out||!window.SahroudSteelTieBeams)return;
 const fmt=n=>Number(n).toLocaleString("fa-IR",{maximumFractionDigits:3});
 function model(){
  if(!window.SahroudSteelV3Model)throw new Error("ابتدا در بخش مدل هندسی، دکمه «تولید مدل هندسی پروژه» را بزنید.");
  return window.SahroudSteelV3Model;
 }
 const showSupports=document.getElementById("gradeBeamShowSupports");
 if(showSupports)showSupports.addEventListener("click",()=>{
  try{
   const list=model().foundation.supports;
   supportsOut.textContent="گره‌های مجاز اتصال شناژ (مختصات متر):\n"+list.map(s=>s.nodeId+" | قاب "+s.frameIndex+" | "+s.side+" | X="+s.x+" , Y="+s.y+" , Z="+s.z).join("\n");
  }catch(e){supportsOut.textContent=e.message;}
 });
 run.addEventListener("click",()=>{
  try{
   const r=window.SahroudSteelTieBeams.calculate(model(),JSON.parse(input.value));
   out.textContent="مسیرها از نظر هندسی معتبرند: "+fmt(r.pathCount)+" مسیر | طول محور مجموع: "+fmt(r.totalCentrelineLengthM)+" متر\n"+
    r.paths.map(p=>p.id+" | "+p.supportNodeIds.join(" ← ")+" | "+fmt(p.lengthM)+" متر").join("\n")+"\n"+r.warning;
  }catch(e){out.textContent="کنترل مسیر متوقف شد: "+(e?.message||String(e));}
 });
 input.addEventListener("input",()=>{out.textContent="ورودی مسیر تغییر کرده؛ نتیجه قبلی دیگر معتبر نیست."});
})();
