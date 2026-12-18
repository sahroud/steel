"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const api=require("../v3/foundation-reaction-package.js");

test("manual and unverified reactions cannot enter SLS bearing transfer; verified packages must match project",()=>{
  global.window={document:{getElementById:()=>null},SahroudFoundationReactionPackage:api,SahroudSteelVerifiedSLSProjectSignature:"project:abc:v3",SahroudSteelVerifiedSLSNodeId:"SUP-7"};
  global.document=global.window.document;
  delete require.cache[require.resolve("../v3/foundation-screen.js")];
  require("../v3/foundation-screen.js");
  const guard=global.window.SahroudFoundationScreenGuards.assertVerifiedSlsTransfer;
  assert.throws(()=>guard(null),/بسته واکنش SLS مستقل و تأییدشده/);
  assert.throws(()=>guard({classification:"user-defined-unverified",status:"not-verified"}),/not transferable/);
  assert.throws(()=>guard({classification:"ULS",verification:{status:"VERIFIED"}}),/not transferable/);
  const pkg={
    schema:api.SCHEMA,classification:"SLS",signConvention:api.SIGN_CONVENTION,projectSignature:"project:abc:v3",
    combinationId:"SLS-01",nodeId:"SUP-7",units:{force:"kN",moment:"kN.m"},
    reaction:{components:[...api.COMPONENTS],values:[10,120,15,3,24,4]},
    loadCases:[{caseId:"DEAD_ROOF",factor:1},{caseId:"LIVE_ROOF",factor:.3}],
    provenance:{analysisId:"analysis-01",analysisVersion:"v3",combinationBasis:"approved service combination basis"},
    verification:{status:"VERIFIED",reviewer:"Independent reviewer",reviewReference:"review-001",independentReview:true},
    sourceReference:"Official project design basis, section 4",createdAt:"2026-12-15T00:00:00Z"
  };
  assert.deepEqual(guard(pkg),{
    N_kN:120,Mx_kNm:-3,Mz_kNm:-4,Hx_kN:-10,My_kNm:-24,Hz_kN:-15,
    nodeId:"SUP-7",combinationId:"SLS-01",projectSignature:"project:abc:v3"
  });
  assert.throws(()=>guard({...pkg,projectSignature:"other"}),/not transferable/);
  const importContext=global.window.SahroudFoundationScreenGuards.assertSlsImportContext;
  assert.throws(()=>importContext(pkg,"","SUP-7"),/project signature is required/);
  assert.throws(()=>importContext(pkg,"project:abc:v3",""),/selected support node is required/);
  assert.throws(()=>importContext(pkg,"project:abc:v3","SUP-8"),/does not match/);
  assert.deepEqual(importContext(pkg,"project:abc:v3","SUP-7"),guard(pkg));
  assert.throws(()=>importContext({...pkg,nodeId:"SUP-8"},"project:abc:v3","SUP-7"),/does not match/);
  assert.throws(()=>guard({...pkg,verification:{status:"UNVERIFIED",reviewer:"",reviewReference:"",independentReview:false}}),/not transferable/);
  delete global.window;
  delete global.document;
});


test("SLS review candidates can be built and serialized but remain unverified and non-transferable",()=>{
  const results={
    DEAD_ROOF:{success:true,equilibrium:{ok:true},supportReactionsAll:[{nodeId:"SUP-7",values:[1000,120000,1500,3000,24000,4000]}]},
    LIVE_ROOF:{success:true,equilibrium:{ok:true},supportReactionsAll:[{nodeId:"SUP-7",values:[500,30000,0,500,0,1000]}]}
  };
  const candidate=api.buildServiceCandidate(results,{
    classification:"SLS",nodeId:"SUP-7",projectSignature:"project:sls:v3",
    combinationId:"SLS-SERVICE-01",
    loadCases:[{caseId:"DEAD_ROOF",factor:1},{caseId:"LIVE_ROOF",factor:0.3}],
    analysisId:"analysis-sls-01",analysisVersion:"v3-linear",createdAt:"2026-12-15T00:00:00Z"
  });
  assert.equal(candidate.classification,"SLS");
  assert.equal(candidate.verification.status,"UNVERIFIED");
  assert.equal(candidate.verification.independentReview,false);
  assert.deepEqual(candidate.reaction.values,[1.15,129,1.5,3.15,24,4.3]);
  const restored=api.parseServiceCandidate(api.serializeServiceCandidate(candidate));
  assert.equal(restored.classification,"SLS");
  assert.equal(restored.verification.status,"UNVERIFIED");
  assert.throws(()=>api.toFootingServiceDemand(restored),/not transferable/);
  assert.throws(()=>api.assertTransferable(restored,{classification:"SLS"}),/not transferable/);
});

test("reaction candidate builder rejects unsupported class and incomplete analysis cases",()=>{
  const results={DEAD_ROOF:{success:true,equilibrium:{ok:true},supportReactionsAll:[{nodeId:"SUP-7",values:[0,1,0,0,0,0]}]}};
  const base={nodeId:"SUP-7",projectSignature:"p",combinationId:"c",loadCases:[{caseId:"DEAD_ROOF",factor:1}]};
  assert.throws(()=>api.buildServiceCandidate(results,{...base,classification:"SERVICE"}),/classification must be explicitly SLS/);
  assert.throws(()=>api.buildServiceCandidate(results,{...base,classification:"SLS",loadCases:[{caseId:"MISSING",factor:1}]}),/not successful/);
});


test("active candidate selection validates packages and follows latest SLS/ULS build or import",()=>{
  api.clearActiveCandidate();
  const results={CASE:{success:true,equilibrium:{ok:true},supportReactionsAll:[{nodeId:"SUP-7",values:[1000,120000,1500,3000,24000,4000]}]}};
  const build=(classification,id)=> {
    const config={classification,nodeId:"SUP-7",projectSignature:"project:active:v3",combinationId:id,
      loadCases:[{caseId:"CASE",factor:1}],analysisId:"analysis-active",analysisVersion:"v3",createdAt:"2026-12-15T00:00:00Z"};
    return classification==="SLS"?api.buildServiceCandidate(results,config):api.buildCandidate(results,config);
  };
  const sls=build("SLS","SLS-1"),uls=build("ULS","ULS-1");
  assert.equal(api.getActiveCandidate(),null);
  api.setActiveCandidate(sls);
  assert.equal(api.getActiveCandidate(),sls);
  api.setActiveCandidate(uls);
  assert.equal(api.getActiveCandidate(),uls);
  api.setActiveCandidate(sls);
  assert.equal(api.getActiveCandidate(),sls);
  // Import path uses the same validated setter and replaces the active package.
  api.setActiveCandidate(uls);
  assert.equal(api.getActiveCandidate(),uls);
  api.clearActiveCandidate();
  assert.equal(api.getActiveCandidate(),null);
  assert.throws(()=>api.setActiveCandidate({classification:"OTHER"}),/SLS or ULS/);
  assert.throws(()=>api.setActiveCandidate({...sls,verification:{status:"VERIFIED",independentReview:true}}),/UNVERIFIED/);
  assert.equal(sls.verification.status,"UNVERIFIED");
  assert.equal(uls.verification.status,"UNVERIFIED");
});


test("foundation screen activates the latest built or imported candidate and clears stale selection on failure",async()=>{
  const listeners=new Map();
  const make=(id,value="")=>({
    id,value,textContent:"",dataset:{},files:[],disabled:false,
    addEventListener(type,fn){listeners.set(id+":"+type,fn);}
  });
  const formElements=[];
  formElements.namedItem=()=>null;
  const form=make("projectForm");
  form.elements=formElements;
  const button=make("foundationScreenBtn");
  const output=make("foundationScreenResult");
  const ids={
    projectForm:form,foundationScreenBtn:button,foundationScreenResult:output,
    foundationReactionNode:make("foundationReactionNode","SUP-7"),
    reactionComboResult:make("reactionComboResult"),
    reactionComboName:make("reactionComboName","TEST-COMBO"),
    reactionComboBuildCandidate:make("reactionComboBuildCandidate"),
    reactionComboBuildSlsCandidate:make("reactionComboBuildSlsCandidate"),
    reactionCandidateImportFile:make("reactionCandidateImportFile")
  };
  const cases=["DEAD_ROOF","LIVE_ROOF","BALANCED_SNOW_ROOF","WIND_FROM_LEFT","WIND_FROM_RIGHT","WIND_FROM_FRONT","WIND_FROM_REAR"];
  for(const name of cases){
    ids["factor"+name]=make("factor"+name,"1");
  }
  const results={};
  for(const name of cases){
    results[name]={success:true,equilibrium:{ok:true},supportReactionsAll:[{
      nodeId:"SUP-7",values:[1000,120000,1500,3000,24000,4000]
    }]};
  }
  const document={getElementById:id=>ids[id]||null};
  global.document=document;
  global.window={
    document,
    SahroudFoundationReactionPackage:api,
    SahroudSteelV3AnalysisResults:results,
    SahroudSteelReactionComboStore:{signature:()=>"project:ui:v3",load:()=>[],save:()=>true},
    localStorage:{}
  };
  delete require.cache[require.resolve("../v3/foundation-screen.js")];
  require("../v3/foundation-screen.js");

  listeners.get("reactionComboBuildCandidate:click")();
  assert.equal(api.getActiveCandidate().classification,"ULS");
  assert.equal(api.getActiveCandidate().verification.status,"UNVERIFIED");

  listeners.get("reactionComboBuildSlsCandidate:click")();
  assert.equal(api.getActiveCandidate().classification,"SLS");
  assert.equal(api.getActiveCandidate().verification.status,"UNVERIFIED");

  const imported=api.buildCandidate(results,{
    classification:"ULS",nodeId:"SUP-7",projectSignature:"project:ui:v3",
    combinationId:"IMPORTED-ULS",loadCases:cases.map(caseId=>({caseId,factor:1})),
    analysisId:"test-import",analysisVersion:"v3",createdAt:"2026-12-15T00:00:00Z"
  });
  ids.reactionCandidateImportFile.files=[{size:100,text:async()=>JSON.stringify(imported)}];
  await listeners.get("reactionCandidateImportFile:change")();
  assert.equal(api.getActiveCandidate().combinationId,"IMPORTED-ULS");
  assert.equal(api.getActiveCandidate().verification.status,"UNVERIFIED");

  const importedSls=api.buildServiceCandidate(results,{
    classification:"SLS",nodeId:"SUP-7",projectSignature:"project:ui:v3",
    combinationId:"IMPORTED-SLS",loadCases:cases.map(caseId=>({caseId,factor:1})),
    analysisId:"test-import-sls",analysisVersion:"v3",createdAt:"2026-12-15T00:00:00Z"
  });
  ids.reactionCandidateImportFile.files=[{size:100,text:async()=>JSON.stringify(importedSls)}];
  await listeners.get("reactionCandidateImportFile:change")();
  assert.equal(api.getActiveCandidate().classification,"SLS");
  assert.equal(api.getActiveCandidate().combinationId,"IMPORTED-SLS");
  assert.equal(api.getActiveCandidate().verification.status,"UNVERIFIED");

  ids.foundationReactionNode.value="";
  listeners.get("reactionComboBuildCandidate:click")();
  assert.equal(api.getActiveCandidate(),null);
  assert.match(ids["reactionComboResult"].textContent,/ساخت بسته نامزد ناموفق/);

  ids.reactionCandidateImportFile.files=[{size:100,text:async()=>"{invalid"}];
  await listeners.get("reactionCandidateImportFile:change")();
  assert.equal(api.getActiveCandidate(),null);
  assert.match(ids["reactionComboResult"].textContent,/بارگذاری بسته نامزد رد شد/);

  api.clearActiveCandidate();
  delete global.window;
  delete global.document;
});
