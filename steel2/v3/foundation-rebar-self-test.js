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
  assert(layout.regions[0].positions.every(x=>x>=-1800&&x<=-900),"left band positions outside band");
  assert(layout.regions[1].positions.every(x=>x>=-900&&x<=900),"central band positions outside band");
  assert(layout.regions[2].positions.every(x=>x>=900&&x<=1800),"right band positions outside band");
  assert(close(layout.totalM,layout.totalBars*(1800-2*83)/1000,1e-10),"three-band total length mismatch");
  assert(close(layout.weight,layout.totalM*256/162,1e-10),"three-band weight mismatch");
  assert(close(rect.centralSteelShare*rect.centralBandWidth+rect.outsideSteelShare*rect.outsideTotalWidth,1.8,1e-12),"steel share width equilibrium mismatch");
  const square=root.SahroudSteelFoundationRebar.calculate({...validInput(),B:1.8,L:1.8}).shortDirectionDistribution;
  assert(square===null,"square footing must not create rectangular band distribution");
  return {passed:true,checks:30,reference:{count:a.count,actualSpacingMm:a.actualSpacing,AsProvided:a.provided,cutLengthMm:a.cutLength,totalLengthM:a.totalM,weightKg:a.weight},scope:"فقط هندسه و برآورد فولاد؛ نه طراحی آیین‌نامه‌ای"};
 }
 root.SahroudSteelFoundationRebarTests={run};
 try{root.SahroudSteelFoundationRebarTestResult=run();}
 catch(e){root.SahroudSteelFoundationRebarTestResult={passed:false,error:e.message};}
})(window);
