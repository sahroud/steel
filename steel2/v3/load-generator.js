/* SAHROUD STEEL V3 - preliminary roof gravity load case generator
 * Applies area loads to longitudinal roof purlins using geometric tributary widths.
 * Coordinates: global Y is vertical. Loads are separate cases, not combinations.
 */
(function(root){
 "use strict";
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 function generate(model,inputs,engine){
  if(!model||!Array.isArray(model.nodes)||!Array.isArray(model.members))throw Error("مدل هندسی معتبر نیست.");
  if(!engine||typeof engine.makeTransform!=="function")throw Error("تبدیل محورهای محلی موتور تحلیل در دسترس نیست.");
  const dead=Number(inputs?.deadLoad),live=Number(inputs?.liveLoad);
  const snowGround=Number(inputs?.snowLoad),snowImportance=Number(inputs?.snowImportance),snowExposure=Number(inputs?.snowExposure),snowThermal=Number(inputs?.snowThermal);
  const windwardWall=Number(inputs?.windwardWallNet),leewardWall=Number(inputs?.leewardWallNet);
  const windwardRoof=Number(inputs?.windwardRoofNet),leewardRoof=Number(inputs?.leewardRoofNet);
  const windwardEndWall=Number(inputs?.windwardEndWallNet),leewardEndWall=Number(inputs?.leewardEndWallNet);
  for(const [key,label] of [["windwardWallNet","فشار خالص دیوار بادگیر"],["leewardWallNet","فشار خالص دیوار پشت به باد"],["windwardRoofNet","فشار خالص شیب بادگیر سقف"],["leewardRoofNet","فشار خالص شیب پشت به باد سقف"],["windwardEndWallNet","فشار خالص دیوار انتهایی بادگیر"],["leewardEndWallNet","فشار خالص دیوار انتهایی پشت‌به‌باد"]]){
   if(inputs?.[key]===undefined||String(inputs[key]).trim()==="")throw Error(label+" باید از محاسبات مبحث ششم وارد شود؛ مقدار خالی پذیرفته نیست.");
   if(!Number.isFinite(Number(inputs[key])))throw Error(label+" عدد معتبر نیست.");
  }
  const snowRegion=Number(inputs?.snowRegion),roofSlopePercent=Number(inputs?.roofSlope);
  const roofSurface=String(inputs?.roofSurface||"");
  if(!Number.isFinite(snowGround)||snowGround<0)throw Error("بار برف مبنای زمین باید عددی و نامنفی باشد.");
  if(!Number.isFinite(snowImportance)||snowImportance<=0)throw Error("ضریب اهمیت برف باید از جدول مربوط به گروه خطرپذیری وارد شود.");
  if(!Number.isFinite(snowExposure)||snowExposure<=0)throw Error("ضریب برف‌گیری Ce باید عددی مثبت و بر اساس شرایط واقعی سایت و ضابطه رسمی وارد شود.");
  if(!Number.isFinite(snowThermal)||snowThermal<1||snowThermal>1.3)throw Error("ضریب شرایط دمایی برف باید بین 1 تا 1.3 باشد.");
  if(!Number.isInteger(snowRegion)||snowRegion<1||snowRegion>6)throw Error("منطقه بار برف باید عدد صحیح بین ۱ تا ۶ باشد.");
  if(!Number.isFinite(roofSlopePercent)||roofSlopePercent<0)throw Error("شیب سقف برای محاسبه برف معتبر نیست.");
  if(!["slippery","nonSlippery"].includes(roofSurface))throw Error("نوع سطح پوشش سقف را برای محاسبه ضریب شیب برف انتخاب کنید.");
  // For all six regions, the user supplies the site-specific ground snow load and Ce from the governing official source; no regional value is inferred here.
  const alpha=Math.atan(roofSlopePercent/100)*180/Math.PI;
  const alpha0=roofSurface==="slippery"?(snowThermal===1?5:(snowThermal<=1.1?10:15)):(snowThermal===1?30:45);
  const snowSlope=alpha<=alpha0?1:(alpha>=70?0:1-(alpha-alpha0)/(70-alpha0));
  const snowRoof=snowGround*snowImportance*snowExposure*snowThermal*snowSlope;
  const leftFactorRaw=inputs?.snowUnbalancedLeftFactor;
  const rightFactorRaw=inputs?.snowUnbalancedRightFactor;
  const snowUnbalancedReference=String(inputs?.snowUnbalancedReference||"").trim();
  const snowUnbalancedEdition=String(inputs?.snowUnbalancedEdition||"").trim();
  const hasUnbalanced=[leftFactorRaw,rightFactorRaw].some(v=>v!==undefined&&String(v).trim()!=="");
  let unbalancedFactors=null;
  if(hasUnbalanced){
   if(model.geometry?.roofType==="mono")throw Error("الگوی نامتوازن دوشیب برای سقف تک‌شیب فعال نیست.");
   if([leftFactorRaw,rightFactorRaw].some(v=>v===undefined||String(v).trim()===""))throw Error("ضرایب هر دو شیب چپ و راست باید هم‌زمان وارد شوند.");
   const left=Number(leftFactorRaw),right=Number(rightFactorRaw);
   if(!Number.isFinite(left)||left<0||!Number.isFinite(right)||right<0||left+right<=0)throw Error("ضرایب برف نامتوازن باید نامنفی و دست‌کم یکی مثبت باشند.");
   if(!snowUnbalancedReference||!snowUnbalancedEdition)throw Error("مرجع و ویرایش مبنای ضرایب برف نامتوازن الزامی است.");
   unbalancedFactors={left,right,reference:snowUnbalancedReference,edition:snowUnbalancedEdition};
  }
  if(!Number.isFinite(dead)||dead<0)throw Error("بار مرده سقف باید عددی و نامنفی باشد.");
  if(!Number.isFinite(live)||live<0)throw Error("بار زنده سقف باید عددی و نامنفی باشد.");
  const nodes=new Map(model.nodes.map(n=>[n.id,n]));
  const purlins=model.members.filter(m=>m.sectionKey==="roofPurlin");
  if(!purlins.length)throw Error("در مدل هیچ پرلین طولی سقف وجود ندارد.");
  const rows=new Map();
  purlins.forEach(m=>{
   const n=nodes.get(m.start);if(!n)throw Error("گره عضو پرلین "+m.id+" یافت نشد.");
   const key=String(m.row??m.id);
   if(!rows.has(key))rows.set(key,{key,x:Number(n.x),y:Number(n.y)});
  });
  const ordered=[...rows.values()].sort((a,b)=>a.x-b.x);
  if(ordered.length<2)throw Error("برای تعیین عرض بارگیر، حداقل دو ردیف پرلین لازم است.");
  // Roof area loads in the loading code are defined per horizontal plan area.
  // Therefore tributary width is the horizontal projection, not the sloped roof distance.
  const s=[0];
  for(let i=1;i<ordered.length;i++)s[i]=s[i-1]+Math.abs(ordered[i].x-ordered[i-1].x);
  const tributary=new Map();
  ordered.forEach((r,i)=>{
   const left=i===0?0:(s[i]-s[i-1])/2;
   const right=i===ordered.length-1?0:(s[i+1]-s[i])/2;
   const width=left+right;
   if(!(width>0&&Number.isFinite(width)))throw Error("عرض بارگیر ردیف پرلین "+r.key+" معتبر نیست.");
   tributary.set(r.key,width);
  });
  const cases={};
  [["DEAD_ROOF",dead],["LIVE_ROOF",live],["BALANCED_SNOW_ROOF",snowRoof]].forEach(([name,pressure])=>{
   const members=model.members.map(m=>{
    if(m.sectionKey!=="roofPurlin")return {...m,analysisLoad:undefined};
    const width=tributary.get(String(m.row??m.id));
    if(!(width>0))throw Error("عرض بارگیر برای پرلین "+m.id+" تعیین نشد.");
    const qNpm=pressure*width*1000; // kN/m2 * m -> kN/m -> N/m
    const a=nodes.get(m.start),b=nodes.get(m.end);
    const tr=engine.makeTransform([a.x,a.y,a.z],[b.x,b.y,b.z],[0,0,1]);
    const global=[0,-qNpm,0];
    const local=tr.axes?["x","y","z"].map(k=>dot(tr.axes[k],global)):null;
    if(!local||local.some(v=>!Number.isFinite(v)))throw Error("تبدیل بار قائم به محور محلی عضو "+m.id+" ناموفق بود.");
    return {...m,analysisLoad:{uniformLocal:local}};
   });
   const totalN=members.reduce((sum,m)=>{
    if(m.sectionKey!=="roofPurlin"||!m.analysisLoad)return sum;
    const a=nodes.get(m.start),b=nodes.get(m.end),L=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
    const q=Math.hypot(...m.analysisLoad.uniformLocal);
    return sum+q*L;
   },0);
   cases[name]={model:{...model,members},pressure_kN_m2:pressure,totalVertical_kN:totalN/1000};
  });
  if(unbalancedFactors){
   const mid=Number(model.geometry?.span)/2;
   if(!(mid>0&&Number.isFinite(mid)))throw Error("دهانه هندسی برای توزیع برف نامتوازن معتبر نیست.");
   const bounds=ordered.map((r,i)=>({
    left:i===0?r.x:(ordered[i-1].x+r.x)/2,
    right:i===ordered.length-1?r.x:(r.x+ordered[i+1].x)/2
   }));
   function equivalentFactor(i,left,right){
    const b=bounds[i],width=b.right-b.left;
    if(!(width>0))throw Error("عرض بارگیر برف نامتوازن برای ردیف "+ordered[i].key+" معتبر نیست.");
    const leftWidth=Math.max(0,Math.min(b.right,mid)-b.left);
    const rightWidth=Math.max(0,b.right-Math.max(b.left,mid));
    return (leftWidth*left+rightWidth*right)/width;
   }
   [["SNOW_UNBALANCED_LEFT",unbalancedFactors.left,unbalancedFactors.right],
    ["SNOW_UNBALANCED_RIGHT",unbalancedFactors.right,unbalancedFactors.left]].forEach(([name,left,right])=>{
    const members=model.members.map(m=>{
     if(m.sectionKey!=="roofPurlin")return {...m,analysisLoad:undefined};
     const key=String(m.row??m.id),index=ordered.findIndex(r=>r.key===key);
     if(index<0)throw Error("ردیف پرلین "+key+" برای برف نامتوازن پیدا نشد.");
     const width=tributary.get(key),factor=equivalentFactor(index,left,right);
     const qNpm=snowRoof*factor*width*1000;
     const a=nodes.get(m.start),b=nodes.get(m.end);
     const tr=engine.makeTransform([a.x,a.y,a.z],[b.x,b.y,b.z],[0,0,1]);
     const global=[0,-qNpm,0];
     const local=tr.axes?["x","y","z"].map(k=>dot(tr.axes[k],global)):null;
     if(!local||local.some(v=>!Number.isFinite(v)))throw Error("تبدیل بار برف نامتوازن به محور محلی عضو "+m.id+" ناموفق بود.");
     return {...m,analysisLoad:{uniformLocal:local},snowUnbalancedFactor:factor};
    });
    const totalN=members.reduce((sum,m)=>{
     if(m.sectionKey!=="roofPurlin"||!m.analysisLoad)return sum;
     const a=nodes.get(m.start),b=nodes.get(m.end),L=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
     return sum+Math.hypot(...m.analysisLoad.uniformLocal)*L;
    },0);
    cases[name]={model:{...model,members},totalVertical_kN:totalN/1000,reference:unbalancedFactors.reference,edition:unbalancedFactors.edition,
     factors:{left,right},basis:"user-entered factors relative to balanced roof snow pressure; no code coefficient inferred"};
   });
  }
  const frameZ=(model.geometry?.frames||[]).map(Number);
  if(frameZ.length<2)throw Error("برای توزیع باد روی قاب‌ها، مختصات حداقل دو قاب لازم است.");
  const frameWidth=new Map();
  frameZ.forEach((z,i)=>{
   const left=i===0?0:(z-frameZ[i-1])/2;
   const right=i===frameZ.length-1?0:(frameZ[i+1]-z)/2;
   const w=left+right;
   if(!(w>0))throw Error("عرض بارگیر باد برای قاب "+(i+1)+" نامعتبر است.");
   frameWidth.set(i+1,w);
  });
  function endRoofY(x){
   const g=model.geometry||{},span=Number(g.span),height=Number(g.height),rise=Number(g.rise);
   return g.roofType==="mono"?height+rise*x/span:(x<=span/2?height+rise*x/(span/2):height+rise*(span-x)/(span/2));
  }
  const endGirtLevels=[...new Set(model.members.filter(m=>m.sectionKey==="endGirt").flatMap(m=>[nodes.get(m.start)?.y,nodes.get(m.end)?.y]).filter(v=>Number.isFinite(Number(v))).map(Number))].sort((a,b)=>a-b);
  function makeEndWallWindCase(name,fromFront){
   const members=model.members.map(m=>{
    const isGirt=m.sectionKey==="endGirt"&&(m.endFace==="front"||m.endFace==="rear");
    const isHead=m.sectionKey==="rafter"&&m.axis==="endwall"&&(m.endFace==="front"||m.endFace==="rear");
    if(!isGirt&&!isHead)return {...m,analysisLoad:undefined};
    const a=nodes.get(m.start),b=nodes.get(m.end);
    const face=m.endFace,front=face==="front";
    const pressure=fromFront?(front?windwardEndWall:leewardEndWall):(front?leewardEndWall:windwardEndWall);
    const inwardSign=front?1:-1;
    const midX=(Number(a.x)+Number(b.x))/2,roof=endRoofY(midX);
    const dx=Math.abs(Number(b.x)-Number(a.x)),L=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
    if(!(L>0&&dx>0))throw Error("هندسه عضو دیوار انتهایی "+m.id+" نامعتبر است.");
    let tributaryHeight;
    const localLevels=endGirtLevels.filter(level=>level<roof-1e-6);
    if(isGirt){
     const y=(Number(a.y)+Number(b.y))/2;
     const idx=localLevels.findIndex(v=>Math.abs(v-y)<1e-6);
     if(idx<0)throw Error("تراز قید دیوار انتهایی "+m.id+" تعیین نشد.");
     const lower=idx===0?0:(localLevels[idx-1]+y)/2;
     const upper=idx===localLevels.length-1?(y+roof)/2:(y+localLevels[idx+1])/2;
     tributaryHeight=Math.max(0,upper-lower);
    }else{
     const last=localLevels.length?localLevels[localLevels.length-1]:0;
     tributaryHeight=Math.max(0,(roof-last)/2);
    }
    const qNpm=pressure*tributaryHeight*(dx/L)*1000;
    const global=[0,0,inwardSign*qNpm];
    const tr=engine.makeTransform([a.x,a.y,a.z],[b.x,b.y,b.z],[0,0,1]);
    const local=tr.axes?["x","y","z"].map(k=>dot(tr.axes[k],global)):null;
    if(!local||local.some(v=>!Number.isFinite(v)))throw Error("تبدیل بار باد طولی عضو "+m.id+" ناموفق بود.");
    return {...m,analysisLoad:{uniformLocal:local}};
   });
   const totalN=members.reduce((sum,m)=>{
    if(!m.analysisLoad)return sum;
    const a=nodes.get(m.start),b=nodes.get(m.end),L=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
    return sum+Math.hypot(...m.analysisLoad.uniformLocal)*L;
   },0);
   cases[name]={model:{...model,members},resultant_kN:totalN/1000,direction:fromFront?"باد از پیشانی به انتها (+Z)":"باد از انتها به پیشانی (-Z)"};
  }
  function makeWindCase(name,fromLeft){
   const members=model.members.map(m=>{
    const isColumn=m.sectionKey==="column"&&m.axis==="transverse";
    const isRafter=m.sectionKey==="rafter"&&m.axis==="transverse";
    if(!isColumn&&!isRafter)return {...m,analysisLoad:undefined};
    const a=nodes.get(m.start),b=nodes.get(m.end);
    const frameNo=Number(m.frame),width=frameWidth.get(frameNo);
    if(!width)throw Error("عرض بارگیر باد برای عضو "+m.id+" تعیین نشد.");
    let global;
    if(isColumn){
     const left=Math.abs(Number(a.x))<1e-6;
     const p=fromLeft?(left?windwardWall:leewardWall):(left?leewardWall:windwardWall);
     global=[p*(left?1:-1)*width*1000,0,0];
    }else{
     const midX=(Number(a.x)+Number(b.x))/2;
     const leftSlope=midX<Number(model.geometry.span)/2;
     const windwardSlope=fromLeft?leftSlope:!leftSlope;
     const p=windwardSlope?windwardRoof:leewardRoof;
     const dx=Number(b.x)-Number(a.x),dy=Number(b.y)-Number(a.y);
     const L=Math.hypot(dx,dy,Number(b.z)-Number(a.z));
     if(!(L>0))throw Error("طول عضو سقف برای بار باد نامعتبر است.");
     const outward=[-dy/L,dx/L,0];
     global=outward.map(v=>-p*v*width*1000);
    }
    const tr=engine.makeTransform([a.x,a.y,a.z],[b.x,b.y,b.z],[0,0,1]);
    const local=tr.axes?["x","y","z"].map(k=>dot(tr.axes[k],global)):null;
    if(!local||local.some(v=>!Number.isFinite(v)))throw Error("تبدیل بار باد عضو "+m.id+" ناموفق بود.");
    return {...m,analysisLoad:{uniformLocal:local}};
   });
   const totalN=members.reduce((sum,m)=>{
    if(!m.analysisLoad)return sum;
    const a=nodes.get(m.start),b=nodes.get(m.end),L=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
    return sum+Math.hypot(...m.analysisLoad.uniformLocal)*L;
   },0);
   cases[name]={model:{...model,members},resultant_kN:totalN/1000,direction:fromLeft?"باد از چپ به راست (+X)":"باد از راست به چپ (-X)"};
  }
  makeWindCase("WIND_FROM_LEFT",true);
  makeWindCase("WIND_FROM_RIGHT",false);
  makeEndWallWindCase("WIND_FROM_FRONT",true);
  makeEndWallWindCase("WIND_FROM_REAR",false);
  return {cases,rows:ordered.map((r,i)=>({row:r.key,tributaryWidth_m:tributary.get(r.key)})),snow:{ground_kN_m2:snowGround,importanceFactor:snowImportance,exposureFactor:snowExposure,thermalFactor:snowThermal,slopeAngle_deg:alpha,slopeFactor:snowSlope,balancedRoof_kN_m2:snowRoof,region:snowRegion},scope:"بار مرده، زنده و برف متوازن روی پرلین‌ها؛ در صورت ورود ضرایب و مرجع صریح کاربر، دو الگوی برف نامتوازن قابل تولید است؛ ضرایب آن از آیین‌نامه استخراج یا تأیید خودکار نمی‌شوند. باد عرضی روی ستون‌ها و رفترهای قاب‌های اصلی و باد طولی روی قیدها و تیر لبه دیوارهای انتهایی با فشار خالص ورودی کاربر. فشارها باید قبلاً طبق مبحث ششم تعیین شوند. باد طولی سقف، اثرات دینامیکی، پیچش کلی، اجزای فرعی و ترکیبات بار هنوز پوشش داده نشده‌اند."};
 }
 root.SahroudSteelLoads={generate};
 if(typeof module!=="undefined"&&module.exports)module.exports={generate};
})(typeof window!=="undefined"?window:globalThis);
