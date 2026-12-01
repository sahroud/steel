/* SAHROUD STEEL V3 - home schematic gallery with buttons and touch swipe. */
(function(){
 "use strict";
 const viewport=document.getElementById("schematicViewport");
 if(!viewport)return;
 const slides=[...viewport.querySelectorAll("[data-gallery-slide]")];
 const dots=[...document.querySelectorAll("[data-gallery-go]")];
 const caption=document.getElementById("schematicCaption");
 const counter=document.getElementById("schematicCounter");
 const titles=["نمای قاب سوله","مقطع شناژ و آرماتورهای طولی","پلان پی و شبکه آرماتور"];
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
 function drawFootingPlan(){
  const svg=document.getElementById("galleryFootingPlanPreview"),status=document.getElementById("galleryFootingStatus");
  if(!svg)return;
  const get=id=>{const e=document.getElementById(id);return e?String(e.value).trim():"";};
  const n={B:Number(get("footingWidth"))*1000,L:Number(get("footingLength"))*1000,cB:Number(get("footingSideCoverB")),cL:Number(get("footingSideCoverL")),dx:Number(get("footingBarDiaX")),sx:Number(get("footingBarSpacingX")),dz:Number(get("footingBarDiaZ")),sz:Number(get("footingBarSpacingZ"))};
  if(!Object.values(n).every(Number.isFinite)||n.B<=0||n.L<=0||n.cB<0||n.cL<0||n.dx<=0||n.dz<=0||n.sx<=0||n.sz<=0||2*n.cB>=n.B||2*n.cL>=n.L){svg.replaceChildren();if(status)status.textContent="پلان پی آماده نیست؛ ابعاد پی، قطر و فاصله دو راستا و پوشش جانبی B و L را کامل و معتبر وارد کنید.";return;}
  const W=440,H=300,scale=Math.min(W/(n.B+100),H/(n.L+100)),bw=n.B*scale,lh=n.L*scale,x0=(640-bw)/2,y0=(350-lh)/2+22;
  const ns="http://www.w3.org/2000/svg";svg.replaceChildren();
  const el=(tag,attrs)=>{const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));svg.appendChild(e);return e;};
  el("rect",{x:x0,y:y0,width:bw,height:lh,rx:2,fill:"#e8edf0",stroke:"#405d6c","stroke-width":3});
  const spanX=n.L-2*(n.cL+n.dx/2),spanZ=n.B-2*(n.cB+n.dz/2);
  if(spanX<=0||spanZ<=0){svg.replaceChildren();if(status)status.textContent="پوشش جانبی و قطر میلگرد با ابعاد پی سازگار نیست؛ جانمایی ترسیم نشد.";return;}
  const countX=Math.ceil(spanX/n.sx)+1,countZ=Math.ceil(spanZ/n.sz)+1;
  if(countX>250||countZ>250){svg.replaceChildren();if(status)status.textContent="تعداد میلگردها برای نمایش بیش از حد است؛ فاصله ورودی را بازبینی کنید.";return;}
  const xStart=x0+(n.cB+n.dz/2)*scale,xEnd=x0+bw-(n.cB+n.dz/2)*scale,zStart=y0+(n.cL+n.dx/2)*scale,zEnd=y0+lh-(n.cL+n.dx/2)*scale;
  for(let i=0;i<countX;i++){const y=zStart+(zEnd-zStart)*i/(countX-1);el("line",{x1:x0+(n.cB+n.dz/2)*scale,y1:y,x2:x0+bw-(n.cB+n.dz/2)*scale,y2:y,stroke:"#c34b3f","stroke-width":2.2});}
  for(let i=0;i<countZ;i++){const x=xStart+(xEnd-xStart)*i/(countZ-1);el("line",{x1:x,y1:y0+(n.cL+n.dx/2)*scale,x2:x,y2:y0+lh-(n.cL+n.dx/2)*scale,stroke:"#236eaa","stroke-width":2.2});}
  const cx=Number(get("columnWidthX"))*1000,cz=Number(get("columnWidthZ"))*1000;if(Number.isFinite(cx)&&cx>0&&Number.isFinite(cz)&&cz>0)el("rect",{x:320-cx*scale/2,y:200-cz*scale/2,width:cx*scale,height:cz*scale,fill:"#f4c66a",stroke:"#81551b","stroke-width":2});
  const title=el("text",{x:320,y:25,"text-anchor":"middle",fill:"#294b5c","font-size":18,"font-weight":"bold"});title.textContent="پلان شماتیک پی منفرد";
  const label=el("text",{x:320,y:395,"text-anchor":"middle",fill:"#526b77","font-size":14});label.textContent="X: Ø"+n.dx+" @ "+n.sx+" mm  |  Z: Ø"+n.dz+" @ "+n.sz+" mm";
  const bx=el("text",{x:320,y:60,"text-anchor":"middle",fill:"#526b77","font-size":13});bx.textContent="B = "+(n.B/1000).toFixed(2)+" m";
  const ly=y0+lh/2,lz=el("text",{x:x0+bw+18,y:ly,"text-anchor":"middle",fill:"#526b77","font-size":13,transform:"rotate(90 "+(x0+bw+18)+" "+ly+")"});lz.textContent="L = "+(n.L/1000).toFixed(2)+" m";
  if(status)status.textContent="نمای صرفاً شماتیک بر اساس ورودی‌ها: "+countX+" خط X و "+countZ+" خط Z. فاصله واقعی خطوط از تقسیم مساوی محدوده مفید محاسبه شده و ممکن است از فاصله هدف کمتر باشد؛ کنترل As، لایه‌ها، مهاری، پانچ و ضوابط اجرا از این تصویر نتیجه نمی‌شود.";
 }
 ["footingWidth","footingLength","footingSideCoverB","footingSideCoverL","footingBarDiaX","footingBarSpacingX","footingBarDiaZ","footingBarSpacingZ","columnWidthX","columnWidthZ"].forEach(id=>document.getElementById(id)?.addEventListener("input",drawFootingPlan));
 document.getElementById("schematicNext")?.addEventListener("click",drawFootingPlan);document.getElementById("schematicPrev")?.addEventListener("click",drawFootingPlan);dots.forEach(d=>d.addEventListener("click",drawFootingPlan));drawFootingPlan();
 show(0);
})();
