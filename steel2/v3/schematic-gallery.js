/* SAHROUD STEEL V3 - home schematic gallery with buttons and touch swipe. */
(function(){
 "use strict";
 const viewport=document.getElementById("schematicViewport");
 if(!viewport)return;
 const slides=[...viewport.querySelectorAll("[data-gallery-slide]")];
 const dots=[...document.querySelectorAll("[data-gallery-go]")];
 const caption=document.getElementById("schematicCaption");
 const counter=document.getElementById("schematicCounter");
 const titles=["نمای قاب سوله","مقطع شناژ و آرماتورهای طولی","پلان پی و شبکه آرماتور","مقطع پی و دو لایه آرماتور"];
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
 function drawPlanPlaceholder(svg,status,reason){
  svg.replaceChildren();
  const ns="http://www.w3.org/2000/svg";
  const el=(tag,attrs,label)=>{const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));if(label)e.textContent=label;svg.appendChild(e);return e;};
  el("rect",{x:175,y:72,width:290,height:270,rx:4,fill:"#eef2f4",stroke:"#405d6c","stroke-width":3});
  for(let i=1;i<=5;i++){
   const p=175+i*290/6;
   el("line",{x1:p,y1:84,x2:p,y2:330,stroke:"#236eaa","stroke-width":2});
   const q=72+i*270/6;
   el("line",{x1:187,y1:q,x2:453,y2:q,stroke:"#c34b3f","stroke-width":2});
  }
  el("rect",{x:275,y:160,width:90,height:90,fill:"#f4c66a",stroke:"#81551b","stroke-width":3});
  el("text",{x:320,y:35,"text-anchor":"middle",fill:"#294b5c","font-size":19,"font-weight":"bold"},"پلان شماتیک آموزشی پی");
  el("text",{x:320,y:375,"text-anchor":"middle",fill:"#b23b32","font-size":15,"font-weight":"bold"},"نمونه مفهومی — بدون مقیاس — غیر اجرایی");
  if(status)status.textContent=(reason||"اطلاعات ابعاد، پوشش و آرماتور هنوز کامل نیست.")+"؛ این شکل فقط برای آشنایی با اجزای پلان است و هیچ قطر، فاصله یا تعداد میلگردی را تعیین نمی‌کند.";
 }
 function drawSectionPlaceholder(svg,status,reason){
  svg.replaceChildren();
  const ns="http://www.w3.org/2000/svg";
  const el=(tag,attrs,label)=>{const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));if(label)e.textContent=label;svg.appendChild(e);return e;};
  el("rect",{x:155,y:82,width:330,height:220,fill:"#eef2f4",stroke:"#405d6c","stroke-width":3});
  el("line",{x1:175,y1:255,x2:465,y2:255,stroke:"#236eaa","stroke-width":5});
  el("line",{x1:175,y1:128,x2:465,y2:128,stroke:"#c34b3f","stroke-width":5});
  for(let i=0;i<6;i++){
   const x=190+i*52;
   el("circle",{cx:x,cy:255,r:6,fill:"#236eaa",stroke:"#174d79","stroke-width":1});
   el("circle",{cx:x,cy:128,r:6,fill:"#c34b3f",stroke:"#8d3029","stroke-width":1});
  }
  el("text",{x:320,y:42,"text-anchor":"middle",fill:"#294b5c","font-size":19,"font-weight":"bold"},"مقطع شماتیک آموزشی پی");
  el("text",{x:320,y:335,"text-anchor":"middle",fill:"#236eaa","font-size":15},"نمای مفهومی دو شبکه آرماتور");
  el("text",{x:320,y:375,"text-anchor":"middle",fill:"#b23b32","font-size":15,"font-weight":"bold"},"بدون مقیاس — غیر اجرایی");
  if(status)status.textContent=(reason||"ضخامت، پوشش‌ها و آرایش دو لایه هنوز کامل نشده است.")+"؛ جایگاه واقعی میلگردها فقط پس از ورود داده‌های پروژه ترسیم می‌شود و این شکل مبنای اجرا نیست.";
 }
 function drawFootingPlan(){
  const svg=document.getElementById("galleryFootingPlanPreview"),status=document.getElementById("galleryFootingStatus");
  if(!svg)return;
  const form=document.getElementById("projectForm");
  const get=id=>{const e=document.getElementById(id)||form?.elements.namedItem(id);return e?String(e.value).trim():"";};
  const n={B:Number(get("footingWidth"))*1000,L:Number(get("footingLength"))*1000,cB:Number(get("footingSideCoverB")),cL:Number(get("footingSideCoverL")),dx:Number(get("footingBarDiaX")),sx:Number(get("footingBarSpacingX")),dz:Number(get("footingBarDiaZ")),sz:Number(get("footingBarSpacingZ"))};
  if(!Object.values(n).every(Number.isFinite)||n.B<=0||n.L<=0||n.cB<0||n.cL<0||n.dx<=0||n.dz<=0||n.sx<=0||n.sz<=0||2*n.cB>=n.B||2*n.cL>=n.L){drawPlanPlaceholder(svg,status);return;}
  const W=440,H=300,scale=Math.min(W/(n.B+100),H/(n.L+100)),bw=n.B*scale,lh=n.L*scale,x0=(640-bw)/2,y0=(350-lh)/2+22;
  const ns="http://www.w3.org/2000/svg";svg.replaceChildren();
  const el=(tag,attrs)=>{const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));svg.appendChild(e);return e;};
  el("rect",{x:x0,y:y0,width:bw,height:lh,rx:2,fill:"#e8edf0",stroke:"#405d6c","stroke-width":3});
  const spanX=n.L-2*(n.cL+n.dx/2),spanZ=n.B-2*(n.cB+n.dz/2);
  if(spanX<=0||spanZ<=0){drawPlanPlaceholder(svg,status,"پوشش جانبی و قطر میلگرد با ابعاد پی سازگار نیستند");return;}
  const countX=Math.ceil(spanX/n.sx)+1,countZ=Math.ceil(spanZ/n.sz)+1;
  if(countX>250||countZ>250){drawPlanPlaceholder(svg,status,"تعداد میلگردها برای نمایش بیش از حد است؛ فاصله ورودی را بازبینی کنید");return;}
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
 ["footingWidth","footingLength","footingSideCoverB","footingSideCoverL","footingBarDiaX","footingBarSpacingX","footingBarDiaZ","footingBarSpacingZ","columnWidthX","columnWidthZ"].forEach(id=>(document.getElementById(id)||document.getElementById("projectForm")?.elements.namedItem(id))?.addEventListener("input",drawFootingPlan));
 document.getElementById("schematicNext")?.addEventListener("click",drawFootingPlan);document.getElementById("schematicPrev")?.addEventListener("click",drawFootingPlan);dots.forEach(d=>d.addEventListener("click",drawFootingPlan));drawFootingPlan();
 function drawFootingSection(){
  const svg=document.getElementById("galleryFootingSectionPreview"),status=document.getElementById("galleryFootingSectionStatus");if(!svg)return;
  const form=document.getElementById("projectForm");
  const get=id=>{const e=document.getElementById(id)||form?.elements.namedItem(id);return e?String(e.value).trim():"";};
  const n={h:Number(get("footingThickness"))*1000,cover:Number(get("footingRebarCover")),gap:Number(get("footingLayerClearGap")),topCover:Number(get("footingTopCover")),dx:Number(get("footingBarDiaX")),dz:Number(get("footingBarDiaZ")),axis:get("footingBottomLayerAxis")};
  if(![n.h,n.cover,n.gap,n.topCover,n.dx,n.dz].every(Number.isFinite)||n.h<=0||n.cover<0||n.gap<0||n.topCover<0||n.dx<=0||n.dz<=0||!["X","Z"].includes(n.axis)){drawSectionPlaceholder(svg,status);return;}
  const bottomDia=n.axis==="X"?n.dx:n.dz,topDia=n.axis==="X"?n.dz:n.dx;
  const bottomCenter=n.cover+bottomDia/2,topCenter=bottomCenter+bottomDia/2+n.gap+topDia/2,actualTopCover=n.h-(topCenter+topDia/2),fits=actualTopCover+1e-9>=n.topCover;
  svg.replaceChildren();const ns="http://www.w3.org/2000/svg";
  const el=(tag,attrs)=>{const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));svg.appendChild(e);return e;};
  const scale=Math.min(300/n.h,1.1),x=155,w=330,y=75,h=n.h*scale;
  el("rect",{x,y,width:w,height:h,fill:"#e8edf0",stroke:"#405d6c","stroke-width":3});
  const bottomY=y+h-bottomCenter*scale,topY=y+h-topCenter*scale;
  const rB=Math.max(4,bottomDia*scale/2),rT=Math.max(4,topDia*scale/2);
  el("line",{x1:x+18,y1:bottomY,x2:x+w-18,y2:bottomY,stroke:"#236eaa","stroke-width":3});
  el("line",{x1:x+18,y1:topY,x2:x+w-18,y2:topY,stroke:"#c34b3f","stroke-width":3});
  for(let k=0;k<5;k++){const bx=x+38+k*(w-76)/4;el("circle",{cx:bx,cy:bottomY,r:rB,fill:"#236eaa",stroke:"#174d79","stroke-width":1});el("circle",{cx:bx,cy:topY,r:rT,fill:"#c34b3f",stroke:"#8d3029","stroke-width":1});}
  const txt=(xx,yy,str,anchor="start",color="#405d6c")=>{const t=el("text",{x:xx,y:yy,"text-anchor":anchor,fill:color,"font-size":15});t.textContent=str;};
  txt(320,42,"مقطع شماتیک پی منفرد","middle","#294b5c");txt(320, y+h+40,"h = "+(n.h/1000).toFixed(2)+" m","middle");
  txt(x+w+20,bottomY+5,"زیرین "+n.axis+"  Ø"+bottomDia,"start","#236eaa");txt(x+w+20,topY+5,"بالایی "+(n.axis==="X"?"Z":"X")+"  Ø"+topDia,"start","#c34b3f");
  txt(x-12,bottomY-(rB+9),"پوشش زیرین "+n.cover+" mm","end");txt(x-12,topY-(rT+10),"فاصله آزاد "+n.gap+" mm","end");txt(x-12,y+18,"پوشش رویی "+n.topCover+" mm","end");
  const statusText="فاصله آزاد واردشده: "+n.gap+" mm؛ پوشش رویی محاسبه‌شده از این آرایش: "+actualTopCover.toFixed(1)+" mm؛ "+(fits?"از نظر هندسی در ضخامت پی جا می‌گیرد.":"با پوشش رویی خواسته‌شده در ضخامت پی جا نمی‌گیرد.")+" این نمایش، کنترل حداقل فاصله آیین‌نامه‌ای، مقاومت، پانچ یا جزئیات مهاری نیست.";
  if(status)status.textContent=statusText;
  if(!fits){el("rect",{x:x-5,y:y-5,width:w+10,height:h+10,fill:"none",stroke:"#c0392b","stroke-width":3,"stroke-dasharray":"7 5"});}
 }
 ["footingThickness","footingRebarCover","footingLayerClearGap","footingTopCover","footingBarDiaX","footingBarDiaZ","footingBottomLayerAxis"].forEach(id=>(document.getElementById(id)||document.getElementById("projectForm")?.elements.namedItem(id))?.addEventListener("input",drawFootingSection));
 ["footingBottomLayerAxis"].forEach(id=>document.getElementById(id)?.addEventListener("change",drawFootingSection));
 document.getElementById("schematicNext")?.addEventListener("click",drawFootingSection);document.getElementById("schematicPrev")?.addEventListener("click",drawFootingSection);dots.forEach(d=>d.addEventListener("click",drawFootingSection));drawFootingSection();

 function drawGradeBeamPlaceholder(svg,reason){
  svg.replaceChildren();
  const ns="http://www.w3.org/2000/svg";
  const el=(tag,attrs,label)=>{const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));if(label)e.textContent=label;svg.appendChild(e);return e;};
  el("rect",{x:170,y:70,width:300,height:270,rx:3,fill:"#eef2f4",stroke:"#405d6c","stroke-width":3});
  el("rect",{x:205,y:105,width:230,height:200,fill:"none",stroke:"#147a55","stroke-width":4});
  for(let i=0;i<4;i++){
   const x=225+i*65;
   el("circle",{cx:x,cy:125,r:7,fill:"#c34b3f",stroke:"#8d3029","stroke-width":1});
   el("circle",{cx:x,cy:285,r:7,fill:"#236eaa",stroke:"#174d79","stroke-width":1});
  }
  el("text",{x:320,y:35,"text-anchor":"middle",fill:"#294b5c","font-size":19,"font-weight":"bold"},"مقطع شماتیک آموزشی شناژ");
  el("text",{x:320,y:375,"text-anchor":"middle",fill:"#b23b32","font-size":15,"font-weight":"bold"},"بدون مقیاس — غیر اجرایی");
  el("text",{x:320,y:405,"text-anchor":"middle",fill:"#526b77","font-size":13},reason||"ابعاد و آرایش میلگردها هنوز کامل نشده است");
 }
 function drawGradeBeamSection(){
  const svg=document.getElementById("galleryGradeBeamPreview");
  if(!svg)return;
  const form=document.getElementById("projectForm");
  const read=name=>{const el=form?.elements.namedItem(name);return el&&String(el.value).trim()!==""?Number(el.value):NaN;};
  const n={b:read("gradeBeamWidth")*1000,h:read("gradeBeamHeight")*1000,c:read("gradeBeamCover"),ds:read("gradeBeamStirrupDia"),nt:read("gradeBeamTopBars"),dt:read("gradeBeamTopBarDia"),nb:read("gradeBeamBottomBars"),db:read("gradeBeamBottomBarDia"),clear:read("gradeBeamClearSpacing")};
  if(![n.b,n.h,n.c,n.ds,n.nt,n.dt,n.nb,n.db].every(Number.isFinite)||n.b<=0||n.h<=0||n.c<0||n.ds<=0||!Number.isInteger(n.nt)||!Number.isInteger(n.nb)||n.nt<1||n.nb<1||n.dt<=0||n.db<=0){
   drawGradeBeamPlaceholder(svg,"ورودی‌های ابعاد، پوشش و آرماتور شناژ را کامل کنید");
   return;
  }
  if(!Number.isFinite(n.clear)||n.clear<0){
   drawGradeBeamPlaceholder(svg,"فاصله آزاد هدف بین میلگردها را به‌صورت عددی و نامنفی وارد کنید");
   return;
  }
  const topWidthRequired=n.nt*n.dt+(n.nt-1)*n.clear;
  const bottomWidthRequired=n.nb*n.db+(n.nb-1)*n.clear;
  const topWidthAvailable=n.b-2*(n.c+n.ds);
  const bottomWidthAvailable=n.b-2*(n.c+n.ds);
  const verticalClearAvailable=n.h-2*(n.c+n.ds)-n.dt-n.db;
  if(topWidthAvailable<=0||bottomWidthAvailable<=0||topWidthRequired>topWidthAvailable+1e-9||bottomWidthRequired>bottomWidthAvailable+1e-9||verticalClearAvailable<n.clear-1e-9){
   drawGradeBeamPlaceholder(svg,"آرایش میلگردها در مقطع جا نمی‌گیرد: تعداد، قطر، پوشش، خاموت یا فاصله آزاد را بازبینی کنید");
   return;
  }
  const ns="http://www.w3.org/2000/svg";svg.replaceChildren();
  const el=(tag,attrs,parent=svg)=>{const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));parent.appendChild(e);return e;};
  const text=(x,y,value,anchor="start",fill="#405d6c",size=15)=>{const t=el("text",{x,y,"text-anchor":anchor,fill,"font-size":size});t.textContent=value;return t;};
  const scale=Math.min(300/n.b,300/n.h),w=n.b*scale,h=n.h*scale,x=170,y=55;
  el("rect",{x,y,width:w,height:h,rx:2,fill:"#e8edf0",stroke:"#405d6c","stroke-width":3});
  const inset=n.c+n.ds/2,ix=x+inset*scale,iy=y+inset*scale,iw=w-2*inset*scale,ih=h-2*inset*scale;
  if(iw<=0||ih<=0){drawGradeBeamPlaceholder(svg,"ابعاد داخلی خاموت برای ترسیم معتبر نیست");return;}
  const readOptional=(id,fallback)=>{const v=read(id);return Number.isFinite(v)&&v>0?v:fallback;};
  const bendRadiusMm=readOptional("gradeBeamStirrupBendRadius",25);
  const hookAngleDeg=readOptional("gradeBeamStirrupHookAngle",135);
  const hookExtensionMm=readOptional("gradeBeamStirrupHookExtension",120);
  const radius=bendRadiusMm*scale;
  // Keep the stirrup centreline geometry in millimetres; only map to SVG pixels at the final step.
  const innerWidthMm=n.b-2*n.c-n.ds;
  const hx=innerWidthMm/2,yb=n.c+n.ds/2,yt=n.h-yb;
  if(!(hookAngleDeg>90&&hookAngleDeg<180&&hookExtensionMm>0&&bendRadiusMm>0&&bendRadiusMm<Math.min((n.b-2*n.c-n.ds)/2,(yt-yb)/2))){
   drawGradeBeamPlaceholder(svg,"شعاع خم، زاویه قلاب یا طول دنباله معتبر نیست");
   return;
  }
  const rad=Math.PI/180,polar=(cx,cy,a)=>[cx+bendRadiusMm*Math.cos(a*rad),cy+bendRadiusMm*Math.sin(a*rad)];
  const h1c=[-hx+6*bendRadiusMm,yb+bendRadiusMm];
  const h1s=polar(h1c[0],h1c[1],270-hookAngleDeg);
  const h1e=polar(h1c[0],h1c[1],270);
  const h1t=[h1s[0]-Math.cos((360-hookAngleDeg)*rad)*hookExtensionMm,h1s[1]-Math.sin((360-hookAngleDeg)*rad)*hookExtensionMm];
  const h2c=[-hx+bendRadiusMm,yb+6*bendRadiusMm];
  const h2s=[-hx,yb+6*bendRadiusMm];
  const h2e=polar(h2c[0],h2c[1],180+hookAngleDeg);
  const h2t=[h2e[0]+Math.cos((270+hookAngleDeg)*rad)*hookExtensionMm,h2e[1]+Math.sin((270+hookAngleDeg)*rad)*hookExtensionMm];
  const pts=[
   h1t,h1s,polar(h1c[0],h1c[1],270-hookAngleDeg/2),h1e,
   [hx-bendRadiusMm,yb],[hx-bendRadiusMm+bendRadiusMm/Math.SQRT2,yb+bendRadiusMm-bendRadiusMm/Math.SQRT2],[hx,yb+bendRadiusMm],
   [hx,yt-bendRadiusMm],[hx-bendRadiusMm+bendRadiusMm/Math.SQRT2,yt-bendRadiusMm+bendRadiusMm/Math.SQRT2],[hx-bendRadiusMm,yt],
   [-hx+bendRadiusMm,yt],[-hx+bendRadiusMm-bendRadiusMm/Math.SQRT2,yt-bendRadiusMm+bendRadiusMm/Math.SQRT2],[-hx,yt-bendRadiusMm],
   h2s,polar(h2c[0],h2c[1],180+hookAngleDeg/2),h2e,h2t
  ];
  const mapPoint=p=>[ix+(p[0]+hx)*scale,iy+ih-(p[1]-yb)*scale];
  const P=pts.map(mapPoint);
  const arc=(end)=>" A "+radius+" "+radius+" 0 0 1 "+end[0]+" "+end[1];
  const d="M "+P[0].join(" ")+" L "+P[1].join(" ")+arc(P[3])+
   " L "+P[4].join(" ")+arc(P[6])+" L "+P[7].join(" ")+arc(P[9])+
   " L "+P[10].join(" ")+arc(P[12])+" L "+P[13].join(" ")+arc(P[15])+" L "+P[16].join(" ");
  el("path",{d,fill:"none",stroke:"#147a55","stroke-width":Math.max(3,n.ds*scale),"stroke-linecap":"round","stroke-linejoin":"round"});
  el("circle",{cx:P[0][0],cy:P[0][1],r:3.5,fill:"#d18b25"});
  el("circle",{cx:P[16][0],cy:P[16][1],r:3.5,fill:"#d18b25"});
  const topY=y+(n.c+n.ds+n.dt/2)*scale,bottomY=y+h-(n.c+n.ds+n.db/2)*scale;
  const drawBars=(count,yy,diam,color)=>{
   const r=Math.max(3,diam*scale/2),span=(n.b-2*(n.c+n.ds+diam/2))*scale;
   const centerX=x+w/2,start=centerX-span/2;
   for(let i=0;i<count;i++){const xx=count===1?centerX:start+span*i/(count-1);el("circle",{cx:xx,cy:yy,r,fill:color,stroke:color==="#c34b3f"?"#8d3029":"#174d79","stroke-width":1});}
  };
  drawBars(n.nt,topY,n.dt,"#c34b3f");drawBars(n.nb,bottomY,n.db,"#236eaa");
  text(320,25,"مقطع شماتیک شناژ و آرایش میلگردها","middle","#294b5c",17);
  text(x+w+22,topY+5,"بالا: "+n.nt+"Ø"+n.dt,"start","#c34b3f",14);
  text(x+w+22,bottomY+5,"پایین: "+n.nb+"Ø"+n.db,"start","#236eaa",14);
  text(320,y+h+35,"عرض "+(n.b/1000).toFixed(2)+" m  ×  ارتفاع "+(n.h/1000).toFixed(2)+" m","middle","#526b77",14);
  text(320,415,"خاموت پیوسته: ۳ خم گوشه ۹۰° + ۲ قلاب داخلی "+hookAngleDeg+"° | شعاع محور "+bendRadiusMm+" mm | دنباله "+hookExtensionMm+" mm","middle","#718590",11);
 }
 ["gradeBeamWidth","gradeBeamHeight","gradeBeamCover","gradeBeamStirrupDia","gradeBeamTopBars","gradeBeamTopBarDia","gradeBeamBottomBars","gradeBeamBottomBarDia","gradeBeamClearSpacing"].forEach(id=>(document.getElementById(id)||document.getElementById("projectForm")?.elements.namedItem(id))?.addEventListener("input",drawGradeBeamSection));
 drawGradeBeamSection();
 show(0);
})();
