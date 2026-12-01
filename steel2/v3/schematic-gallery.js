/* SAHROUD STEEL V3 - home schematic gallery with buttons and touch swipe. */
(function(){
 "use strict";
 const viewport=document.getElementById("schematicViewport");
 if(!viewport)return;
 const slides=[...viewport.querySelectorAll("[data-gallery-slide]")];
 const dots=[...document.querySelectorAll("[data-gallery-go]")];
 const caption=document.getElementById("schematicCaption");
 const counter=document.getElementById("schematicCounter");
 const titles=["نمای قاب سوله","مقطع شناژ و آرماتورهای طولی"];
 let index=0,startX=null;
 function show(next){
  index=(next+slides.length)%slides.length;
  slides.forEach((s,i)=>s.classList.toggle("active",i===index));
  dots.forEach((d,i)=>{d.classList.toggle("active",i===index);d.setAttribute("aria-pressed",i===index?"true":"false");});
  if(caption)caption.textContent=titles[index]||"نمای شماتیک";
  if(counter)counter.textContent=(index+1).toLocaleString("fa-IR")+" از "+slides.length.toLocaleString("fa-IR");
 }
 document.getElementById("schematicPrev")?.addEventListener("click",()=>show(index-1));
 document.getElementById("schematicNext")?.addEventListener("click",()=>show(index+1));
 dots.forEach(d=>d.addEventListener("click",()=>show(Number(d.dataset.galleryGo))));
 viewport.addEventListener("touchstart",e=>{startX=e.changedTouches?.[0]?.clientX??null;},{passive:true});
 viewport.addEventListener("touchend",e=>{if(startX===null)return;const dx=(e.changedTouches?.[0]?.clientX??startX)-startX;if(Math.abs(dx)>45)show(index+(dx<0?1:-1));startX=null;},{passive:true});
 viewport.addEventListener("keydown",e=>{if(e.key==="ArrowLeft")show(index+1);if(e.key==="ArrowRight")show(index-1);});
 show(0);
})();
