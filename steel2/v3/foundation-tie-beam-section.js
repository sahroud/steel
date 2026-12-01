/* SAHROUD STEEL V3 - grade beam single-layer longitudinal bar layout.
 * Coordinates: x across width (mm, origin at section centre), y from bottom face (mm).
 * This is a geometric arrangement check, not structural/code design.
 */
(function(root){
 "use strict";
 function finite(v){return Number.isFinite(v);}
 function calculate(input){
  const q=input||{};
  const fields=["widthMm","heightMm","coverMm","stirrupDiaMm","clearSpacingMm","topCount","topDiaMm","bottomCount","bottomDiaMm"];
  for(const k of fields)if(!finite(q[k]))throw new Error("ورودی "+k+" باید عددی و متناهی باشد.");
  const {widthMm:b,heightMm:h,coverMm:c,stirrupDiaMm:s,clearSpacingMm:clear}=q;
  if(b<=0||h<=0||c<0||s<=0||clear<0)throw new Error("ابعاد مقطع، پوشش، قطر خاموت یا فاصله آزاد نامعتبر است.");
  for(const k of ["topCount","bottomCount"])if(!Number.isInteger(q[k])||q[k]<1||q[k]>100)throw new Error("تعداد میلگرد هر ردیف باید عدد صحیح بین ۱ تا ۱۰۰ باشد.");
  for(const k of ["topDiaMm","bottomDiaMm"])if(q[k]<=0||q[k]>50)throw new Error("قطر میلگرد طولی باید بزرگ‌تر از صفر و حداکثر ۵۰ میلی‌متر باشد.");
  const insideWidth=b-2*(c+s);
  const insideHeight=h-2*(c+s);
  if(insideWidth<=0||insideHeight<=0)throw new Error("ابعاد داخلی خاموت با پوشش و قطر خاموت سازگار نیست.");
  function row(name,count,dia,y){
   const cornerRadius=finite(q.cornerBendRadiusMm)?q.cornerBendRadiusMm:0;
   if(cornerRadius<0)throw new Error("شعاع خم گوشه نمی‌تواند منفی باشد.");
   const requiredClearance=(s+dia)/2;
   const edgeInset=cornerRadius>0?cornerRadius+2*Math.sqrt(cornerRadius*requiredClearance):requiredClearance;
   const centreSpan=2*(b/2-c-s/2-edgeInset);
   if(centreSpan<0)throw new Error("با شعاع خم گوشه و قطر میلگرد، فضای کافی برای جانمایی ردیف "+name+" باقی نمی‌ماند.");
   const spacing=count>1?centreSpan/(count-1):null;
   if(spacing!==null&&spacing-dia+1e-9<clear)throw new Error("فاصله آزاد میلگردهای ردیف "+name+" با رعایت شعاع خم گوشه کمتر از مقدار ورودی می‌شود.");
   const clearActual=spacing===null?null:spacing-dia;
   const positions=Array.from({length:count},(_,i)=>({
    mark:name+"-"+(i+1),x:count===1?0:-centreSpan/2+i*spacing,y
   }));
   return {name,count,diameterMm:dia,spacingMm:spacing,clearSpacingMm:clearActual,
    clearSpacingPass:clearActual===null||clearActual+1e-9>=clear,
    positions};
  }
  const topY=h-c-s-q.topDiaMm/2;
  const bottomY=c+s+q.bottomDiaMm/2;
  const top=row("بالا",q.topCount,q.topDiaMm,topY);
  const bottom=row("پایین",q.bottomCount,q.bottomDiaMm,bottomY);
  const verticalClear=topY-q.topDiaMm/2-(bottomY+q.bottomDiaMm/2);
  const verticalPass=verticalClear+1e-9>=clear;
  const projectMinimums={width:b>=500,height:h>=600,topCount:q.topCount>=3,bottomCount:q.bottomCount>=3,topDia:q.topDiaMm>=14,bottomDia:q.bottomDiaMm>=14};
  const projectMinimumsPass=Object.values(projectMinimums).every(Boolean);
  const geometryPass=top.clearSpacingPass&&bottom.clearSpacingPass&&verticalPass;
  return {status:geometryPass?"geometric_layout_pass":"geometric_layout_fail",
   units:"mm",section:{widthMm:b,heightMm:h,coverMm:c,stirrupDiaMm:s,cornerBendRadiusMm:q.cornerBendRadiusMm||0,insideStirrupWidthMm:insideWidth,insideStirrupHeightMm:insideHeight},
   stirrup:{outerWidthMm:b-2*c,outerHeightMm:h-2*c,centrelineWidthMm:b-2*c-s,centrelineHeightMm:h-2*c-s},
   rows:{top,bottom},verticalClearSpacingMm:verticalClear,verticalClearSpacingPass:verticalPass,
   projectMinimums,projectMinimumsPass,geometryPass,
   warning:"این خروجی فقط جانمایی هندسی یک ردیف بالا و یک ردیف پایین را با پوشش تا سطح بیرونی خاموت و در صورت ورود شعاع، فاصله از قوس خم گوشه کنترل می‌کند. کنترل مقاومت، حداقل/حداکثر فولاد آیین‌نامه‌ای، فاصله ضابطه‌ای، خاموت برشی، مهاری، وصله، گوشه‌ها و تداخل با اتصالات انجام نشده است. حداقل‌های پروژه، الزام عمومی آیین‌نامه نیستند."};
 }
 root.SahroudSteelGradeBeamSection={calculate};
})(typeof window!=="undefined"?window:globalThis);
