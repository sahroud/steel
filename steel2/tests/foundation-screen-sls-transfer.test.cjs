"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const api=require("../v3/foundation-reaction-package.js");

test("manual and unverified reactions cannot enter SLS bearing transfer; verified packages must match project",()=>{
  global.window={document:{getElementById:()=>null},SahroudFoundationReactionPackage:api,SahroudSteelVerifiedSLSProjectSignature:"project:abc:v3"};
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
  assert.throws(()=>guard({...pkg,verification:{status:"UNVERIFIED",reviewer:"",reviewReference:"",independentReview:false}}),/not transferable/);
  delete global.window;
  delete global.document;
});
