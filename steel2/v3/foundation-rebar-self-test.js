/* Deterministic geometry tests for SAHROUD footing reinforcement helper. */
(function(root){
 "use strict";
 function assert(ok,msg){if(!ok)throw new Error(msg);}
 function close(a,b,tol){return Math.abs(a-b)<=tol;}
 function throws(fn,part){let e=null;try{fn();}catch(x){e=x;}assert(e&&String(e.message).includes(part),"Expected validation error: "+part);}
 function validInput(){return {B:1.8,L:1.8,cover:75,axes:[
  {name:"X",req:1000,dia:16,spacing:150,barLengthAxis:"B"},
  {name:"Z",req:1000,dia:16,spacing:150,barLengthAxis:"L"}
 ]};}
 function run(){
  const r=root.SahroudSteelFoundationRebar.calculate(validInput());
  const a=r.axes[0],area=Math.PI*16*16/4,span=1800-2*(75+8),count=Math.ceil(span/150)+1,actual=span/(count-1),cut=1800-2*83,total=count*cut/1000,weight=total*256/162;
  assert(a.count===count,"bar count reference mismatch");
  assert(close(a.actualSpacing,actual,1e-10),"real spacing reference mismatch");
  assert(close(a.clearSpacing,actual-16,1e-10),"clear spacing reference mismatch");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),axes:validInput().axes.map(x=>({...x,spacing:15}))}),"تداخل دارند");
  assert(close(a.provided,area*1000/actual,1e-8),"As provided reference mismatch");
  assert(close(a.cutLength,cut,1e-10),"cut length reference mismatch");
  assert(close(a.totalM,total,1e-10),"total length reference mismatch");
  assert(close(a.weight,weight,1e-10),"weight reference mismatch");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),cover:900}),"سازگار نیست");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),B:0}),"ابعاد معتبر");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),L:Infinity}),"ابعاد معتبر");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),axes:validInput().axes.map(x=>({...x,spacing:0.01}))}),"تعداد میلگرد");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),axes:validInput().axes.map(x=>({...x,req:NaN}))}),"As موردنیاز");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),axes:validInput().axes.map(x=>({...x,dia:Infinity}))}),"قطر میلگرد");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),axes:validInput().axes.map(x=>({...x,spacing:Infinity}))}),"فاصله میلگرد");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),axes:validInput().axes.map((x,i)=>i===0?({...x,barLengthAxis:"Q"}):x)}),"جهت طول میلگرد");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),axes:[null,validInput().axes[1]]}),"تعریف راستای آرماتور");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),axes:validInput().axes.map(x=>({...x,req:Infinity}))}),"As موردنیاز");
  const rect=root.SahroudSteelFoundationRebar.calculate({...validInput(),B:1.8,L:3.6}).shortDirectionDistribution;
  assert(close(rect.beta,2,1e-12),"rectangular beta mismatch");
  assert(close(rect.gamma,2/3,1e-12),"rectangular central steel share mismatch");
  assert(close(rect.centralAsPerM,4/3*1000,1e-9),"central band As intensity mismatch");
  assert(close(rect.outsideAsPerM,2/3*1000,1e-9),"outer band As intensity mismatch");
  const layout=root.SahroudSteelFoundationRebar.calculate({...validInput(),B:1.8,L:3.6}).shortDirectionLayout;
  assert(layout&&layout.regions.length===3,"three-band layout missing");
  assert(layout.regions[0].count===6&&layout.regions[1].count===12&&layout.regions[2].count===6,"three-band bar counts mismatch");
  assert(layout.totalBars===24,"three-band total bar count mismatch");
  assert(layout.regions.every(r=>r.actualSpacing<=150+1e-10),"band spacing exceeds user maximum");
  assert(layout.regions.every(r=>close(r.clearSpacing,r.actualSpacing-16,1e-10)),"regional clear spacing must subtract bar diameter");
  assert(layout.regions[0].positions.every(x=>x>=-1800+83&&x<=-900),"left band violates edge cover or band limit");
  assert(layout.regions[1].positions.every(x=>x>=-900&&x<=900),"central band positions outside band");
  assert(layout.regions[2].positions.every(x=>x>=900&&x<=1800-83),"right band violates edge cover or band limit");
  assert(close(layout.regions[0].positions[0]-(-1800),83+layout.regions[0].actualSpacing/2,1e-9),"left outer edge offset mismatch");
  assert(close(1800-layout.regions[2].positions[layout.regions[2].positions.length-1],83+layout.regions[2].actualSpacing/2,1e-9),"right outer edge offset mismatch");
  assert(close(layout.totalM,layout.totalBars*(1800-2*83)/1000,1e-10),"three-band total length mismatch");
  assert(close(layout.weight,layout.totalM*256/162,1e-10),"three-band weight mismatch");
  assert(close(rect.centralSteelShare*rect.centralBandWidth+rect.outsideSteelShare*rect.outsideTotalWidth,1.8,1e-12),"steel share width equilibrium mismatch");
  const sortedPositions=layout.regions.flatMap(x=>x.positions).sort((x,y)=>x-y);
  assert(sortedPositions.every((x,i)=>i===0||x>sortedPositions[i-1]),"band layout contains duplicate or unordered bar positions");
  assert(layout.regions.every(x=>x.provided+1e-8>=x.required),"a band provides less steel than its allocated requirement");
  assert(close(layout.requiredSteelTotal,1000*3.6,1e-8),"integrated required steel does not equal As_req times footing length");
  assert(layout.providedSteelTotal+1e-8>=layout.requiredSteelTotal,"integrated provided steel is below total required steel");
  assert(close(layout.providedSteelTotal,layout.totalBars*area,1e-8),"provided total steel must count actual bars exactly once");
  assert(layout.steelSupplyRatio>=1-1e-10,"total steel supply ratio is below unity");
  [1.1,1.5,2,3].forEach(beta=>{
   const B=1.8,L=B*beta;
   const q=root.SahroudSteelFoundationRebar.calculate({...validInput(),B,L});
   const d=q.shortDirectionDistribution, z=q.shortDirectionLayout;
   assert(close(d.centralSteelShare+d.outsideSteelShare,1,1e-12),"steel shares do not sum to unity at beta="+beta);
   assert(close(d.centralAsPerM*B,d.gamma*1000*L,1e-8),"central-band integrated steel share mismatch at beta="+beta);
   assert(close(d.outsideAsPerM*(L-B),(1-d.gamma)*1000*L,1e-8),"outer-band integrated steel share mismatch at beta="+beta);
   assert(close(z.requiredSteelTotal,1000*L,1e-7),"regional required steel total mismatch at beta="+beta);
   assert(z.providedSteelTotal+1e-8>=z.requiredSteelTotal,"regional provided steel insufficient at beta="+beta);
   assert(z.regions.every(x=>x.provided+1e-8>=x.required),"regional As provision below requirement at beta="+beta);
  });
  const square=root.SahroudSteelFoundationRebar.calculate({...validInput(),B:1.8,L:1.8}).shortDirectionDistribution;
  assert(square===null,"square footing must not create rectangular band distribution");
  const verticalInput={...validInput(),verticalLayers:{bottomAxis:"X",topClearGapMm:25,topCoverMm:50,thicknessMm:300}};
  const vertical=root.SahroudSteelFoundationRebar.calculate(verticalInput).verticalLayerCheck;
  assert(vertical.status==="geometric_fit","valid vertical layer stack should fit");
  assert(close(vertical.centerToCenterMm,41,1e-10),"vertical center-to-center distance mismatch");
  assert(close(vertical.topSurfaceCoverMm,168,1e-10),"top cover geometry mismatch");
  const faceCover=root.SahroudSteelFoundationRebar.calculate({...validInput(),cover:75,coverB:60,coverL:90});
  assert(close(faceCover.axes[0].distributionOffset,98,1e-10),"X distribution must use L-side cover");
  assert(close(faceCover.axes[0].lengthOffset,68,1e-10),"X bar length must use B-side cover");
  assert(close(faceCover.axes[1].distributionOffset,68,1e-10),"Z distribution must use B-side cover");
  assert(close(faceCover.axes[1].lengthOffset,98,1e-10),"Z bar length must use L-side cover");
  const faceRect=root.SahroudSteelFoundationRebar.calculate({...validInput(),B:1.8,L:3.6,cover:75,coverB:60,coverL:90}).shortDirectionLayout;
  assert(close(faceRect.barLength,1800-2*(60+8),1e-10),"rectangular short-axis cut length must use B-side cover");
  assert(close(faceRect.regions[0].edgeOffset,98,1e-10),"outer band edge offset must use L-side cover");
  const noVertical=root.SahroudSteelFoundationRebar.calculate(validInput()).verticalLayerCheck;
  assert(noVertical.status==="not_checked","missing vertical inputs must remain unchecked");
  const partialVertical=root.SahroudSteelFoundationRebar.calculate({...validInput(),verticalLayers:{bottomAxis:"X",topClearGapMm:25}}).verticalLayerCheck;
  assert(partialVertical.status==="incomplete","partially supplied vertical inputs must be marked incomplete");
  assert(partialVertical.missing.includes("پوشش خالص رویی")&&partialVertical.missing.includes("ضخامت پی"),"incomplete vertical inputs must identify missing fields");
  assert(partialVertical.message.includes("ورودی کنترل قائم ناقص است"),"incomplete vertical inputs must explain the issue");
  const tooThin=root.SahroudSteelFoundationRebar.calculate({...verticalInput,verticalLayers:{...verticalInput.verticalLayers,thicknessMm:180}}).verticalLayerCheck;
  assert(tooThin.status==="does_not_fit","insufficient footing thickness must be rejected geometrically");
  const reverse=root.SahroudSteelFoundationRebar.calculate({...verticalInput,verticalLayers:{...verticalInput.verticalLayers,bottomAxis:"Z"}}).verticalLayerCheck;
  assert(reverse.bottomAxis==="Z"&&reverse.topAxis==="X","layer order selection mismatch");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...verticalInput,verticalLayers:{...verticalInput.verticalLayers,bottomAxis:"Y"}}),"راستای لایه زیرین");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...verticalInput,verticalLayers:{...verticalInput.verticalLayers,topClearGapMm:-1}}),"فاصله آزاد قائم");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...verticalInput,verticalLayers:{...verticalInput.verticalLayers,topCoverMm:-1}}),"پوشش رویی");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...verticalInput,verticalLayers:{...verticalInput.verticalLayers,thicknessMm:0}}),"ضخامت پی");
  const noObstacleCheck=root.SahroudSteelFoundationRebar.calculate(validInput()).planObstacleCheck;
  assert(noObstacleCheck.status==="not_checked","plan obstacle check must remain unchecked when no obstacles are supplied");
  const obstacleInput={...validInput(),planObstacles:[{name:"گروه میلگرد انتظار ستون",type:"starter_bars",xMin:-10,xMax:10,zMin:-820,zMax:-815}]};
  const obstacleCheck=root.SahroudSteelFoundationRebar.calculate(obstacleInput).planObstacleCheck;
  assert(obstacleCheck.status==="conflict"&&obstacleCheck.conflicts.some(x=>x.axis==="X"),"plan obstacle should intersect the first X bar");
  const clearObstacle=root.SahroudSteelFoundationRebar.calculate({...validInput(),planObstacles:[{name:"داخل پی و بدون برخورد",xMin:100,xMax:110,zMin:100,zMax:110}]}).planObstacleCheck;
  assert(clearObstacle.status==="clear","valid nonintersecting in-footing obstacle should be clear");
  const obstacle3D={name:"انکربولت در تراز شبکه پایین",type:"anchor_bolt",xMin:-10,xMax:10,zMin:-820,zMax:-815,yMin:70,yMax:90};
  const threeD=root.SahroudSteelFoundationRebar.calculate({...verticalInput,planObstacles:[obstacle3D]}).planObstacleCheck;
  assert(threeD.status==="conflict"&&threeD.conflicts.some(x=>x.dimension==="3D"),"3D obstacle overlapping bottom reinforcement elevation should conflict");
  assert(threeD.conflicts.some(x=>x.dimension==="3D"&&Math.abs(x.barElevationMm-83)<1e-9),"3D conflict must report the bottom bar center elevation in mm");
  const aboveLayer=root.SahroudSteelFoundationRebar.calculate({...verticalInput,planObstacles:[{...obstacle3D,yMin:250,yMax:280}]}).planObstacleCheck;
  assert(aboveLayer.status==="clear","obstacle outside both reinforcement layer elevations should not conflict in 3D");
  const topLayer=root.SahroudSteelFoundationRebar.calculate({...verticalInput,planObstacles:[{...obstacle3D,yMin:115,yMax:135}]}).planObstacleCheck;
  assert(topLayer.status==="conflict"&&topLayer.conflicts.some(x=>x.dimension==="3D"&&Math.abs(x.barElevationMm-124)<1e-9),"3D obstacle must be checked against the top reinforcement layer elevation");
  const cylindricalBolt={name:"بولت استوانه‌ای",type:"anchor_bolt",shape:"cylinder",centerX:0,centerZ:-817,radiusMm:5,yMin:70,yMax:90};
  const cylinderHit=root.SahroudSteelFoundationRebar.calculate({...verticalInput,planObstacles:[cylindricalBolt]}).planObstacleCheck;
  assert(cylinderHit.status==="conflict"&&cylinderHit.conflicts.some(x=>x.shape==="cylinder"),"cylindrical bolt must conflict with a crossing reinforcement bar");
  const cylinderMiss=root.SahroudSteelFoundationRebar.calculate({...verticalInput,planObstacles:[{...cylindricalBolt,centerZ:-790}]}).planObstacleCheck;
  assert(cylinderMiss.status==="clear","cylinder must use radial distance, not its enclosing rectangle");
  const cylinderWrongElevation=root.SahroudSteelFoundationRebar.calculate({...verticalInput,planObstacles:[{...cylindricalBolt,yMin:250,yMax:280}]}).planObstacleCheck;
  assert(cylinderWrongElevation.status==="clear","cylinder outside reinforcement elevation must not report a 3D conflict");
  const pathMetrics=root.SahroudSteelFoundationRebar.calculate({...verticalInput,planObstacles:[bentStarter]}).planObstacleCheck.geometrySummaries[0];
  assert(close(pathMetrics.pathLengthMm,150,1e-9)&&close(pathMetrics.straightDistanceMm,Math.hypot(100,50),1e-9),"polyline path length and end-to-end chord must be reported independently");
  assert(pathMetrics.segmentLengthsMm.length===2&&close(pathMetrics.polylineExcessMm,150-Math.hypot(100,50),1e-9),"polyline segment lengths and excess length mismatch");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...verticalInput,planObstacles:[{...bentStarter,points:[bentStarter.points[0],bentStarter.points[0]]}]}),"نباید یکسان باشند");
  const bentStarter={name:"انتظار خم‌دار",type:"starter_bar",shape:"polyline",radiusMm:8,clearanceMm:5,points:[{x:0,y:0,z:-817},{x:0,y:100,z:-817},{x:50,y:100,z:-817}]};
  const bentStarterHit=root.SahroudSteelFoundationRebar.calculate({...verticalInput,planObstacles:[bentStarter]}).planObstacleCheck;
  assert(bentStarterHit.status==="conflict"&&bentStarterHit.conflicts.some(x=>x.obstacleType==="starter_bar"&&x.shape==="polyline"),"bent starter bar vertical leg must collide with the lower reinforcement layer");
  const hookAtLayer={...bentStarter,points:[{x:-50,y:83,z:-817},{x:0,y:83,z:-817},{x:50,y:83,z:-817}]};
  const hookHit=root.SahroudSteelFoundationRebar.calculate({...verticalInput,planObstacles:[hookAtLayer]}).planObstacleCheck;
  assert(hookHit.status==="conflict","horizontal hook segment must be checked in full 3D against reinforcement");
  const starterBar={name:"میلگرد انتظار ستون",type:"starter_bar",shape:"cylinder",centerX:0,centerZ:-817,radiusMm:8,yMin:0,yMax:300,clearanceMm:5};
  const starterHit=root.SahroudSteelFoundationRebar.calculate({...verticalInput,planObstacles:[starterBar]}).planObstacleCheck;
  assert(starterHit.status==="conflict"&&starterHit.conflicts.some(x=>x.obstacleType==="starter_bar"&&x.dimension==="3D"),"vertical column starter bar must be checked as an individual 3D cylinder");
  const embeddedPlate={name:"صفحه مدفون",type:"embedded_plate",shape:"rectangle",xMin:-20,xMax:20,zMin:-20,zMax:20,yMin:115,yMax:135,clearanceMm:2};
  const plateHit=root.SahroudSteelFoundationRebar.calculate({...verticalInput,planObstacles:[embeddedPlate]}).planObstacleCheck;
  assert(plateHit.status==="conflict"&&plateHit.conflicts.some(x=>x.obstacleType==="embedded_plate"&&x.dimension==="3D"),"embedded plate must be checked as a 3D rectangular obstacle");
  const missingVertical=root.SahroudSteelFoundationRebar.calculate({...validInput(),planObstacles:[obstacle3D]}).planObstacleCheck;
  assert(missingVertical.status==="incomplete_3d","3D obstacle without vertical layer elevations must be marked incomplete");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),planObstacles:[{name:"تراز ناقص",xMin:-10,xMax:10,zMin:-820,zMax:-815,yMin:0}]}),"هر دو تراز yMin و yMax");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),planObstacles:[{xMin:850,xMax:950,zMin:0,zMax:10}]}),"از محدوده پلان پی خارج است");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),planObstacles:Array.from({length:101},(_,n)=>({xMin:0,xMax:1,zMin:0,zMax:1}))}),"نباید از 100 مورد بیشتر باشد");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),planObstacles:[{xMin:0,xMax:0,zMin:0,zMax:10}]}),"مختصات مانع");
  throws(()=>root.SahroudSteelFoundationRebar.calculate({...validInput(),planObstacles:[{xMin:0,xMax:10,zMin:0,zMax:10,clearanceMm:-1}]}),"فاصله آزاد مانع");
  return {passed:true,checks:100,reference:{count:a.count,actualSpacingMm:a.actualSpacing,AsProvided:a.provided,cutLengthMm:a.cutLength,totalLengthM:a.totalM,weightKg:a.weight},scope:"فقط هندسه و برآورد فولاد؛ نه طراحی آیین‌نامه‌ای"};
 }
 root.SahroudSteelFoundationRebarTests={run};
 try{root.SahroudSteelFoundationRebarTestResult=run();}
 catch(e){root.SahroudSteelFoundationRebarTestResult={passed:false,error:e.message};}
})(window);
