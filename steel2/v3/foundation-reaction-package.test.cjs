const test=require("node:test");
const assert=require("node:assert/strict");
const api=require("./foundation-reaction-package.js");
const valid=()=>({
 schema:api.SCHEMA,classification:"ULS",signConvention:api.SIGN_CONVENTION,projectSignature:"project:abc:v3",
 combinationId:"ULS-01",nodeId:"SUP-7",units:{force:"kN",moment:"kN.m"},
 reaction:{components:[...api.COMPONENTS],values:[120,0,15,0,24,0]},
 loadCases:[{caseId:"DEAD_ROOF",factor:1.2},{caseId:"WIND_FROM_LEFT",factor:1.0}],
 provenance:{analysisId:"analysis-2026-01",analysisVersion:"v3.2.0",combinationBasis:"approved project basis ref"},
 verification:{status:"VERIFIED",reviewer:"Engineer A",reviewReference:"review-record-01",independentReview:true},
 sourceReference:"project design-basis document §4",createdAt:"2026-12-05T00:00:00Z"
});
test("accepts only a complete independently reviewed package matching the requested context",()=>{
 const p=valid();
 assert.deepEqual(api.validate(p,{classification:"ULS",projectSignature:"project:abc:v3",nodeId:"SUP-7"}),{valid:true,transferable:true,issues:[]});
 assert.equal(api.assertTransferable(p,{classification:"ULS"}),p);
});
test("rejects unverified and non-independently-reviewed packages",()=>{
 for(const verification of [
  {status:"UNVERIFIED",reviewer:"A",reviewReference:"R",independentReview:true},
  {status:"VERIFIED",reviewer:"A",reviewReference:"R",independentReview:false},
  {status:"VERIFIED",reviewer:"",reviewReference:"R",independentReview:true}
 ]){
  const r=api.validate({...valid(),verification});
  assert.equal(r.transferable,false);
  assert.match(r.issues.join(" "),/independent VERIFIED review evidence/);
 }
});
test("rejects class, project, and support-node mismatches",()=>{
 const r=api.validate(valid(),{classification:"SLS",projectSignature:"other",nodeId:"SUP-8"});
 assert.equal(r.transferable,false);
 assert.match(r.issues.join(" "),/classification mismatch/);
 assert.match(r.issues.join(" "),/project signature mismatch/);
 assert.match(r.issues.join(" "),/support node mismatch/);
});
test("rejects incomplete or numeric-string reaction vectors",()=>{
 for(const values of [[1,2,3,4,5],["1",2,3,4,5,6],[1,2,3,4,NaN,6],[1,2,3,4,5,Infinity]]){
  assert.equal(api.validate({...valid(),reaction:{values}}).transferable,false);
 }
});
test("rejects wrong units and invalid component ordering",()=>{
 assert.equal(api.validate({...valid(),units:{force:"N",moment:"N.m"}}).transferable,false);
 assert.equal(api.validate({...valid(),reaction:{components:["Fx","Fy","Fz","My","Mx","Mz"],values:[1,2,3,4,5,6]}}).transferable,false);
});
test("requires explicit load-case factors and provenance",()=>{
 const p=valid();p.loadCases=[{caseId:"DEAD_ROOF",factor:"1.2"}];
 p.provenance={analysisId:"",analysisVersion:"v3",combinationBasis:"basis"};
 const r=api.validate(p);
 assert.equal(r.transferable,false);
 assert.match(r.issues.join(" "),/loadCases/);
 assert.match(r.issues.join(" "),/provenance/);
});
test("rejects unknown schema and malformed packages",()=>{
 assert.equal(api.validate(null).transferable,false);
 assert.equal(api.validate({...valid(),schema:"old"}).transferable,false);
 assert.throws(()=>api.assertTransferable({...valid(),classification:"SLS"},{classification:"ULS"}),/not transferable/);
});

test("maps verified ULS support reactions to footing demands with explicit axis signs",()=>{
 const pkg=valid();pkg.reaction.values[1]=120;pkg.reaction.values[3]=3;pkg.reaction.values[5]=4;
 const d=api.toFootingDemand(pkg,{nodeId:"SUP-7",projectSignature:"project:abc:v3"});
 assert.deepEqual(d,{Pu_kN:120,Mux_kNm:-3,Muz_kNm:-4,nodeId:"SUP-7",combinationId:"ULS-01",projectSignature:"project:abc:v3"});
});
test("rejects tension, non-ULS, or mismatched context for footing demand mapping",()=>{
 const p1=valid();p1.reaction.values[1]=-10;
 assert.throws(()=>api.toFootingDemand(p1),/positive compression/);
 assert.throws(()=>api.toFootingDemand({...valid(),classification:"SLS"}),/not transferable/);
 assert.throws(()=>api.toFootingDemand(valid(),{nodeId:"OTHER"}),/not transferable/);
});

test("builds an explicitly UNVERIFIED candidate from successful equilibrium-checked analysis cases",()=>{
 const results={};
 for(const [i,name] of ["DEAD_ROOF","LIVE_ROOF"].entries())results[name]={
  success:true,equilibrium:{ok:true},
  supportReactionsAll:[{nodeId:"SUP-7",values:[1000,2000,3000,4000,5000,6000].map(v=>v*(i+1))}]
 };
 const p=api.buildCandidate(results,{classification:"ULS",nodeId:"SUP-7",projectSignature:"project:abc:v3",
  combinationId:"ULS-CANDIDATE-01",loadCases:[{caseId:"DEAD_ROOF",factor:1.2},{caseId:"LIVE_ROOF",factor:1.6}]});
 assert.deepEqual(p.reaction.values,[4.4,8.8,13.2,17.6,22,26.4]);
 assert.equal(p.verification.status,"UNVERIFIED");
 assert.equal(api.validate(p).transferable,false);
 assert.throws(()=>api.toFootingDemand(p),/not transferable/);
});
test("candidate builder requires explicit ULS classification and unique load cases",()=>{
 const results={DEAD_ROOF:{success:true,equilibrium:{ok:true},supportReactionsAll:[{nodeId:"SUP-7",values:[1,2,3,4,5,6]}]}};
 const base={nodeId:"SUP-7",projectSignature:"P",combinationId:"C",loadCases:[{caseId:"DEAD_ROOF",factor:1}]};
 assert.throws(()=>api.buildCandidate(results,base),/classification must be explicitly ULS/);
 assert.throws(()=>api.buildCandidate(results,{...base,classification:"SLS"}),/classification must be explicitly ULS/);
 assert.throws(()=>api.buildCandidate(results,{...base,classification:"ULS",loadCases:[...base.loadCases,...base.loadCases]}),/IDs must be unique/);
});
test("candidate builder rejects non-finite reaction accumulation",()=>{
 const results={DEAD_ROOF:{success:true,equilibrium:{ok:true},supportReactionsAll:[{nodeId:"SUP-7",values:[1e308,2,3,4,5,6]}]}};
 assert.throws(()=>api.buildCandidate(results,{classification:"ULS",nodeId:"SUP-7",projectSignature:"P",combinationId:"C",loadCases:[{caseId:"DEAD_ROOF",factor:1e308}]}),/non-finite/);
});
test("candidate builder rejects failed, unbalanced, missing-node, and invalid analyses",()=>{
 const base={DEAD_ROOF:{success:true,equilibrium:{ok:true},supportReactionsAll:[{nodeId:"SUP-7",values:[1,2,3,4,5,6]}]}};
 assert.throws(()=>api.buildCandidate({...base,LIVE_ROOF:{success:false,equilibrium:{ok:true}}},{classification:"ULS",nodeId:"SUP-7",projectSignature:"P",combinationId:"C",loadCases:[{caseId:"DEAD_ROOF",factor:1},{caseId:"LIVE_ROOF",factor:1}]}),/not successful/);
 assert.throws(()=>api.buildCandidate({DEAD_ROOF:{...base.DEAD_ROOF,equilibrium:{ok:false}}},{classification:"ULS",nodeId:"SUP-7",projectSignature:"P",combinationId:"C",loadCases:[{caseId:"DEAD_ROOF",factor:1}]}),/not successful/);
 assert.throws(()=>api.buildCandidate({DEAD_ROOF:{success:true,equilibrium:{ok:true},supportReactionsAll:[]}},{classification:"ULS",nodeId:"SUP-7",projectSignature:"P",combinationId:"C",loadCases:[{caseId:"DEAD_ROOF",factor:1}]}),/missing or invalid/);
});

test("candidate JSON round-trip preserves UNVERIFIED status and never becomes transferable",()=>{
 const results={DEAD_ROOF:{success:true,equilibrium:{ok:true},supportReactionsAll:[{nodeId:"SUP-7",values:[1000,2000,3000,4000,5000,6000]}]}};
 const candidate=api.buildCandidate(results,{classification:"ULS",nodeId:"SUP-7",projectSignature:"project:abc:v3",
  combinationId:"ULS-CANDIDATE-JSON",loadCases:[{caseId:"DEAD_ROOF",factor:1.2}]});
 const json=api.serializeCandidate(candidate);
 const restored=api.parseCandidate(json);
 assert.deepEqual(restored,candidate);
 assert.equal(restored.verification.status,"UNVERIFIED");
 assert.equal(api.validate(restored).transferable,false);
 assert.throws(()=>api.toFootingDemand(restored),/not transferable/);
});
test("candidate JSON importer rejects verified, malformed, and non-ULS packages",()=>{
 const candidate=api.buildCandidate({DEAD_ROOF:{success:true,equilibrium:{ok:true},supportReactionsAll:[{nodeId:"SUP-7",values:[1,2,3,4,5,6]}]}},
  {classification:"ULS",nodeId:"SUP-7",projectSignature:"P",combinationId:"C",loadCases:[{caseId:"DEAD_ROOF",factor:1}]});
 assert.throws(()=>api.parseCandidate("{"),/JSON is invalid/);
 assert.throws(()=>api.serializeCandidate({...candidate,verification:{status:"VERIFIED",reviewer:"X",reviewReference:"Y",independentReview:true}}),/only explicitly UNVERIFIED/);
 assert.throws(()=>api.parseCandidate(JSON.stringify({...candidate,classification:"SLS"})),/only a V3 ULS candidate/);
 assert.throws(()=>api.parseCandidate(JSON.stringify({...candidate,signConvention:"UNREVIEWED"})),/sign convention/);
 assert.throws(()=>api.parseCandidate(JSON.stringify({...candidate,loadCases:[...candidate.loadCases,...candidate.loadCases]})),/IDs must be unique/);
 assert.throws(()=>api.parseCandidate(JSON.stringify({...candidate,reaction:{components:[...api.COMPONENTS],values:[1,2]}})),/six finite values/);
});

test("maps only independently verified SLS reactions to service footing inputs",()=>{
 const pkg={...valid(),classification:"SLS",reaction:{components:[...api.COMPONENTS],values:[10,120,15,3,24,4]}};
 const d=api.toFootingServiceDemand(pkg,{nodeId:"SUP-7",projectSignature:"project:abc:v3"});
 assert.deepEqual(d,{N_kN:120,Mx_kNm:-3,Mz_kNm:-4,Hx_kN:-10,My_kNm:-24,Hz_kN:-15,nodeId:"SUP-7",combinationId:"ULS-01",projectSignature:"project:abc:v3"});
 assert.throws(()=>api.toFootingServiceDemand({...pkg,verification:{status:"UNVERIFIED",reviewer:"",reviewReference:"",independentReview:false}}),/not transferable/);
 assert.throws(()=>api.toFootingServiceDemand({...pkg,classification:"ULS"}),/not transferable/);
 assert.throws(()=>api.toFootingServiceDemand({...pkg,reaction:{...pkg.reaction,values:[0,-1,0,0,0,0]}}),/positive compression/);
});
