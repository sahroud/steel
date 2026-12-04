/* SAHROUD STEEL — 3D member internal-force recovery
 * Recovers elastic section actions from solver end actions and uniform local loads.
 * Units: N, N.m, m. This is demand extraction, not a code-capacity check.
 */
(function(root){
  "use strict";
  const COMPONENTS=["N","Vy","Vz","T","My","Mz"];
  function isFiniteInput(value){
    return (typeof value==="number"&&Number.isFinite(value))||
      (typeof value==="string"&&value.trim()!==""&&Number.isFinite(Number(value)));
  }
  function finite(value,label){
    if(!isFiniteInput(value))throw new Error(label+" باید عدد متناهی و از نوع عدد یا رشته عددی باشد.");
    return Number(value);
  }
  function validateMember(member){
    if(!member||!isFiniteInput(member.length)||!(Number(member.length)>0))throw new Error("طول عضو برای بازیابی نیروهای داخلی معتبر نیست.");
    const f=member.localEndForces;
    if(!Array.isArray(f)||f.length!==12||f.some(v=>!isFiniteInput(v)))
      throw new Error("بردار ۱۲ مؤلفه‌ای نیروهای انتهایی عضو ناقص یا نامعتبر است.");
    const q=member.analysisLoad?.uniformLocal??[0,0,0];
    if(!Array.isArray(q)||q.length!==3||q.some(v=>!isFiniteInput(v)))
      throw new Error("بار گسترده یکنواخت محلی باید سه مؤلفه معتبر داشته باشد.");
    return {L:Number(member.length),f:f.map(Number),q:q.map(Number)};
  }
  function sectionForcesAt(member,x){
    const {L,f,q}=validateMember(member);
    const s=finite(x,"مختصات مقطع");
    if(s< -1e-9||s>L+1e-9)throw new Error("مختصات مقطع خارج از طول عضو است.");
    const a=Math.max(0,Math.min(L,s));
    const [qx,qy,qz]=q;
    // Sign convention is aligned with the 2D member-force recovery:
    // section actions are obtained from equilibrium of the left segment.
    return {
      x:a,
      N:-f[0]-qx*a,
      Vy:-f[1]-qy*a,
      Vz:-f[2]-qz*a,
      T:-f[3],
      My:-f[4]-f[2]*a-0.5*qz*a*a,
      Mz:-f[5]+f[1]*a+0.5*qy*a*a
    };
  }
  function stations(member,subdivisions=20){
    const {L,f,q}=validateMember(member);
    const count=Math.max(2,Math.min(200,Math.floor(Number(subdivisions)||20)));
    const xs=Array.from({length:count+1},(_,i)=>L*i/count);
    // Include the zero-shear station, where the corresponding bending moment is extremal.
    if(Math.abs(q[1])>1e-12){const x=-f[1]/q[1];if(x>0&&x<L)xs.push(x);}
    if(Math.abs(q[2])>1e-12){const x=-f[2]/q[2];if(x>0&&x<L)xs.push(x);}
    return [...new Set(xs.map(x=>Number(x.toFixed(12))))].sort((a,b)=>a-b);
  }
  function validateLocalAxes(axes){
    if(axes==null)return null;
    const names=["x","y","z"];
    const vectors=names.map(name=>{
      const value=axes[name];
      if(!Array.isArray(value)||value.length!==3||value.some(v=>!isFiniteInput(v)))
        throw new Error("دستگاه محورهای محلی عضو ناقص یا نامعتبر است: "+name);
      return value.map(Number);
    });
    const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const norm=v=>Math.hypot(...v);
    if(vectors.some(v=>Math.abs(norm(v)-1)>1e-6)||
       Math.abs(dot(vectors[0],vectors[1]))>1e-6||
       Math.abs(dot(vectors[0],vectors[2]))>1e-6||
       Math.abs(dot(vectors[1],vectors[2]))>1e-6||
       cross(vectors[0],vectors[1]).some((v,i)=>Math.abs(v-vectors[2][i])>1e-6))
      throw new Error("محورهای محلی عضو باید یکه، متعامد و راست‌گرد باشند.");
    return {x:vectors[0],y:vectors[1],z:vectors[2]};
  }
  function recoverMember(member,subdivisions){
    const xs=stations(member,subdivisions);
    const samples=xs.map(x=>sectionForcesAt(member,x));
    const extrema={};
    COMPONENTS.forEach(component=>{
      let maxAbs=-1,governing=null;
      samples.forEach(sample=>{
        const demand=Math.abs(sample[component]);
        if(demand>maxAbs){maxAbs=demand;governing=sample;}
      });
      extrema[component]={value:governing[component],absolute:maxAbs,x:governing.x};
    });
    const localAxes=validateLocalAxes(member.localAxes);
    return {id:member.id,sectionKey:member.sectionKey||"unassigned",length:Number(member.length),
      sampleCount:samples.length,samples,extrema,localAxes,
      localAxesVerified:!!localAxes,
      localAxesConvention:"unit global direction vectors for solver local x/y/z; local x follows member i-to-j",
      sectionOrientationVerified:member.sectionOrientationVerified===true,
      sectionPropertyFingerprint:member.sectionPropertyFingerprint||member.sectionProperties?.sectionPropertyFingerprint||null,
      sectionRollDeg:member.sectionRollDeg??member.sectionProperties?.sectionRollDeg??null,
      sectionOrientationSource:member.sectionOrientationSource||null,
      units:{force:"N",moment:"N.m",length:"m"}};
  }
  function extractCase(solverResult,sourceModel,options){
    if(!solverResult||solverResult.success!==true||!Array.isArray(solverResult.members))
      throw new Error("نتیجه موفق حل‌گر سه‌بعدی برای استخراج تقاضا لازم است.");
    if(!sourceModel||!Array.isArray(sourceModel.members))
      throw new Error("مدل مرجع اعضا برای اتصال بارهای گسترده در دسترس نیست.");
    const source=new Map(sourceModel.members.map(m=>[String(m.id),m]));
    const seen=new Set(),members=solverResult.members.map(result=>{
      const id=String(result.id);
      if(seen.has(id))throw new Error("شناسه عضو تکراری در نتیجه حل‌گر: "+id);
      seen.add(id);
      const original=source.get(id);
      if(!original)throw new Error("عضو حل‌گر در مدل مرجع یافت نشد: "+id);
      return recoverMember({...result,sectionKey:original.sectionKey,
        analysisLoad:original.analysisLoad,sectionProperties:original.sectionProperties,sectionPropertyFingerprint:original.sectionPropertyFingerprint??original.sectionProperties?.sectionPropertyFingerprint,sectionRollDeg:original.sectionRollDeg??original.sectionProperties?.sectionRollDeg,
        sectionOrientationVerified:original.sectionOrientationVerified===true,
        sectionOrientationSource:original.sectionOrientationSource??original.sectionProperties?.sectionOrientationSource},options?.subdivisions);
    });
    const missing=sourceModel.members.filter(m=>!seen.has(String(m.id))).map(m=>String(m.id));
    if(missing.length)throw new Error("نتیجه حل‌گر برای "+missing.length+" عضو مدل وجود ندارد: "+missing.slice(0,8).join("، "));
    return {success:true,caseId:String(solverResult.loadCase||"single-case"),
      caseLabel:String(solverResult.loadCaseLabel||solverResult.loadCase||"حالت بار"),
      memberCount:members.length,members,units:{force:"N",moment:"N.m",length:"m"},
      note:"نیروهای داخلی با تعادل قطعه چپ عضو و بار گسترده یکنواخت محلی بازیابی شده‌اند. نمونه‌برداری و نقاط صفر برش برای تقاضای خمشی درج شده‌اند؛ این خروجی به‌تنهایی ظرفیت یا قبولی آیین‌نامه‌ای نیست."};
  }
  function axesEqual(a,b,tolerance=1e-8){
    if(a===null||b===null)return a===b;
    return ["x","y","z"].every(axis=>a[axis].every((value,i)=>Math.abs(value-b[axis][i])<=tolerance));
  }
  function envelope(cases,model,options){
    if(!Array.isArray(cases)||!cases.length)throw new Error("حداقل یک نتیجه تحلیل ترکیبات بار لازم است.");
    const recovered=cases.map(item=>extractCase(item,item.combinationModel||model,options));
    const map=new Map();
    recovered.forEach(result=>result.members.forEach(member=>{
      let row=map.get(member.id);
      if(!row){
        row={id:member.id,sectionKey:member.sectionKey,components:{},
          localAxes:member.localAxes,localAxesVerified:member.localAxesVerified,
          localAxesConvention:member.localAxesConvention,
          sectionOrientationVerified:member.sectionOrientationVerified,
          sectionOrientationSource:member.sectionOrientationSource,
          sectionPropertyFingerprint:member.sectionPropertyFingerprint,
          sectionRollDeg:member.sectionRollDeg,units:member.units,candidates:[]};
        COMPONENTS.forEach(k=>row.components[k]=null);
        map.set(member.id,row);
      }else{
        const sameFingerprint=row.sectionPropertyFingerprint===member.sectionPropertyFingerprint;
        const sameRoll=row.sectionRollDeg===member.sectionRollDeg;
        const sameAxes=axesEqual(row.localAxes,member.localAxes);
        const sameOrientation=row.sectionOrientationVerified===member.sectionOrientationVerified;
        if(!sameFingerprint||!sameRoll||!sameAxes||!sameOrientation)
          throw new Error("پوش عضو "+member.id+" متوقف شد؛ مشخصات مقطع، چرخش یا محورهای محلی بین ترکیبات بار یکسان نیستند.");
      }
      COMPONENTS.forEach(k=>{
        const candidate=member.extrema[k],old=row.components[k];
        if(!old||candidate.absolute>old.absolute)row.components[k]={...candidate,combination:result.caseLabel,caseId:result.caseId};
      });
      member.samples.forEach(sample=>row.candidates.push({combinationId:result.caseId,combination:result.caseLabel,x:sample.x,values:Object.fromEntries(COMPONENTS.map(k=>[k,sample[k]]))}));
    }));
    const caseIds=recovered.map(result=>result.caseId);
    if(new Set(caseIds).size!==caseIds.length)throw new Error("شناسه ترکیب بار در پوش تقاضا تکراری است.");
    return {success:true,caseCount:recovered.length,caseIds,memberCount:map.size,members:[...map.values()],
      cases:recovered,units:{force:"N",moment:"N.m",length:"m"},
      note:"پوش تقاضا مؤلفه‌به‌مؤلفه و بین ترکیبات بار است؛ مشخصات محور و جهت نصب مقطع نیز از همه ترکیبات کنترل و در خلاصه عضو حفظ شده‌اند. مؤلفه‌های حاکم ممکن است از ترکیبات متفاوت باشند و نباید به‌عنوان یک حالت هم‌زمان ترکیب شوند."};
  }
  root.SahroudMemberDemand3D={components:COMPONENTS.slice(),sectionForcesAt,stations,recoverMember,extractCase,envelope};
  if(typeof module!=="undefined"&&module.exports)module.exports=root.SahroudMemberDemand3D;
})(typeof window!=="undefined"?window:globalThis);
