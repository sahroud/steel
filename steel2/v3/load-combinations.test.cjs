"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
require("./engine-core.js");
const engine=globalThis.SahroudSteel3D;
const {combine,analyzeBatch}=require("./load-combinations.js");
const E=200e9,G=77e9,A=0.01,I=8.333333333333333e-6,J=1.6e-5,L=2;
function model(){return {nodes:[{id:"A",x:0,y:0,z:0,kind:"support"},{id:"B",x:L,y:0,z:0,kind:"tip"}],
 members:[{id:"AB",start:"A",end:"B",type:"test-beam",sectionKey:"test"}]};}
function cases(){const m=model();return {
 DEAD_ROOF:{model:m,nodalLoads:[{nodeId:"B",values:[0,-1000,0,0,0,0]}]},
 LIVE_ROOF:{model:m,nodalLoads:[{nodeId:"B",values:[0,-500,0,0,0,0]}]},
 WIND_FROM_LEFT:{model:m,nodalLoads:[{nodeId:"B",values:[200,0,0,0,0,0]}]}
};}
function combo(overrides={}){return {id:"ULS-01",label:"ترکیب آزمون",classification:"ULS",
 factors:{DEAD_ROOF:1.2,LIVE_ROOF:1.6,WIND_FROM_LEFT:0.5},
 reference:{code:"مبحث ششم",edition:"۱۳۹۸",clause:"بند آزمون",page:"۱۲",sourceUrl:"https://inbr.ir/"},
 review:{status:"verified",reviewer:"بازبین آزمون",reviewedAt:"2026-12-04T00:00:00Z"},...overrides};}
const options={sectionResolver:()=>({E,G,A,Iy:I,Iz:I,J}),supports:[{nodeId:"A",fixedDofs:[0,1,2,3,4,5]}]};
test("combines independent load cases by signed linear superposition without changing geometry",()=>{
 const source=cases(),out=combine({cases:source,combination:combo()});
 assert.equal(out.model.nodes.length,2);
 assert.deepEqual(out.model.members[0].analysisLoad,undefined);
 assert.equal(out.nodalLoads.length,1);
 assert.deepEqual(out.nodalLoads[0].values,[100, -2000,0,0,0,0]);
 assert.equal(out.combination.combinationStatus,"USER_ATTESTED");
 assert.equal(out.combination.verificationBasis,"USER_ATTESTED_DOCUMENTARY_REVIEW");
});
test("rejects unknown load cases, empty combinations and invalid factors",()=>{
 assert.throws(()=>combine({cases:cases(),combination:combo({factors:{UNKNOWN:1}})}),/وجود ندارد/);
 assert.throws(()=>combine({cases:cases(),combination:combo({factors:{DEAD_ROOF:0}})}),/غیرصفر/);
 assert.throws(()=>combine({cases:cases(),combination:combo({factors:{DEAD_ROOF:""}})}),/نباید خالی باشد/);
});
test("rejects combinations built from different geometries",()=>{
 const source=cases();source.LIVE_ROOF={...source.LIVE_ROOF,model:model()};
 source.LIVE_ROOF.model.nodes[1].x=2.1;
 assert.throws(()=>combine({cases:source,combination:combo()}),/هندسه/);
});
test("rejects section orientation or end-release differences between load cases",()=>{
 const source=cases();
 source.LIVE_ROOF={...source.LIVE_ROOF,model:JSON.parse(JSON.stringify(source.LIVE_ROOF.model))};
 source.LIVE_ROOF.model.members[0].sectionRollDeg=90;
 assert.throws(()=>combine({cases:source,combination:combo()}),/هندسه/);
 const source2=cases();
 source2.WIND_FROM_LEFT={...source2.WIND_FROM_LEFT,model:JSON.parse(JSON.stringify(source2.WIND_FROM_LEFT.model))};
 source2.WIND_FROM_LEFT.model.members[0].endReleases={i:{ry:true}};
 assert.throws(()=>combine({cases:source2,combination:combo()}),/هندسه/);
});
test("rejects differences in model-level geometry and support metadata",()=>{
 const source=cases();
 source.LIVE_ROOF={...source.LIVE_ROOF,model:JSON.parse(JSON.stringify(source.LIVE_ROOF.model))};
 source.LIVE_ROOF.model.geometry={roofType:"mono",span:12};
 assert.throws(()=>combine({cases:source,combination:combo()}),/هندسه/);
 const source2=cases();
 source2.WIND_FROM_LEFT={...source2.WIND_FROM_LEFT,model:JSON.parse(JSON.stringify(source2.WIND_FROM_LEFT.model))};
 source2.WIND_FROM_LEFT.model.nodes[0].kind="joint";
 assert.throws(()=>combine({cases:source2,combination:combo()}),/هندسه/);
 const source3=cases();
 source3.WIND_FROM_LEFT={...source3.WIND_FROM_LEFT,model:JSON.parse(JSON.stringify(source3.WIND_FROM_LEFT.model))};
 source3.WIND_FROM_LEFT.model.supports=[{nodeId:"A",fixedDofs:[0,1,2]}];
 assert.throws(()=>combine({cases:source3,combination:combo()}),/هندسه/);
});
test("ignores load-case-specific member load vectors when comparing structural identity",()=>{
 const source=cases();
 source.DEAD_ROOF={...source.DEAD_ROOF,model:JSON.parse(JSON.stringify(source.DEAD_ROOF.model))};
 source.LIVE_ROOF={...source.LIVE_ROOF,model:JSON.parse(JSON.stringify(source.LIVE_ROOF.model))};
 source.DEAD_ROOF.model.members[0].analysisLoad={uniformLocal:[0,-100,0]};
 source.LIVE_ROOF.model.members[0].analysisLoad={uniformLocal:[0,-200,0]};
 const out=combine({cases:source,combination:combo()});
 assert.deepEqual(out.model.members[0].analysisLoad,{uniformLocal:[0,-440,0]});
});
test("keeps the result unverified unless documentary reference and reviewer attestation are complete",()=>{
 const pending=combo({review:{status:"pending"}});
 const out=combine({cases:cases(),combination:pending});
 assert.equal(out.combination.combinationStatus,"UNVERIFIED");
 assert.ok(out.combination.sourceReference.includes("مبحث ششم"));
});
test("analyzes a documented combination and creates a complete support reaction ledger",()=>{
 const out=analyzeBatch({cases:cases(),combinations:[combo()],engine,solverOptions:options});
 assert.equal(out.success,true);
 const r=out.results[0];
 assert.equal(r.combinationClassification,"ULS");
 assert.equal(r.combinationStatus,"USER_ATTESTED");
 assert.equal(r.supportReactionLedgerAudit.complete,true);
 assert.equal(r.supportReactionLedger.length,1);
 assert.equal(r.supportReactionLedger[0].nodeId,"A");
 assert.equal(r.supportReactionLedger[0].units.force,"N");
 assert.equal(r.equilibrium.ok,true);
});
test("real solver response obeys linear superposition for a cantilever reference case",()=>{
 const source=cases(),singleDead=engine.analyze(source.DEAD_ROOF.model,{...options,nodalLoads:source.DEAD_ROOF.nodalLoads});
 const singleLive=engine.analyze(source.LIVE_ROOF.model,{...options,nodalLoads:source.LIVE_ROOF.nodalLoads});
 const singleWind=engine.analyze(source.WIND_FROM_LEFT.model,{...options,nodalLoads:source.WIND_FROM_LEFT.nodalLoads});
 const combined=analyzeBatch({cases:source,combinations:[combo()],engine,solverOptions:options}).results[0].displacements;
 const atB=combined.find(x=>x.nodeId==="B").values;
 const d=singleDead.displacements.find(x=>x.nodeId==="B").values;
 const l=singleLive.displacements.find(x=>x.nodeId==="B").values;
 const w=singleWind.displacements.find(x=>x.nodeId==="B").values;
 for(let i=0;i<6;i++)assert.ok(Math.abs(atB[i]-(1.2*d[i]+1.6*l[i]+0.5*w[i]))<1e-9,"DOF "+i+" failed linear superposition");
});

function ledgerEngine(rows){
 return {analyze(){return {success:true,equilibrium:{ok:true},supportReactionsAll:rows};}};
}
const supportRow=(nodeId="A",fixedDofs=[0,1,2,3,4,5])=>({
 nodeId,values:[0,0,1000,0,0,0],fixedDofs
});
test("reaction ledger rejects duplicate support rows instead of silently accepting the first",()=>{
 const out=analyzeBatch({cases:cases(),combinations:[combo()],engine:ledgerEngine([supportRow(),supportRow()]),solverOptions:{supports:options.supports}});
 assert.equal(out.results[0].supportReactionLedgerAudit.complete,false);
 assert.ok(out.results[0].supportReactionLedgerAudit.issues.some(x=>x.includes("تکراری")));
});
test("reaction ledger rejects unknown or unexpected support nodes",()=>{
 const out=analyzeBatch({cases:cases(),combinations:[combo()],engine:ledgerEngine([supportRow(),supportRow("NOT_A_SUPPORT")]),solverOptions:{supports:options.supports}});
 assert.equal(out.results[0].supportReactionLedgerAudit.complete,false);
 assert.ok(out.results[0].supportReactionLedgerAudit.issues.some(x=>x.includes("ناشناخته")||x.includes("مورد انتظار")));
});
test("reaction ledger requires the solver fixed DOFs to match the declared support",()=>{
 const out=analyzeBatch({cases:cases(),combinations:[combo()],engine:ledgerEngine([supportRow("A",[0,1,2])]),solverOptions:{supports:options.supports}});
 assert.equal(out.results[0].supportReactionLedgerAudit.complete,false);
 assert.ok(out.results[0].supportReactionLedgerAudit.issues.some(x=>x.includes("درجات آزادی مقید")));
});
test("reaction ledger reports missing support records",()=>{
 const out=analyzeBatch({cases:cases(),combinations:[combo()],engine:ledgerEngine([]),solverOptions:{supports:options.supports}});
 assert.equal(out.results[0].supportReactionLedgerAudit.complete,false);
 assert.ok(out.results[0].supportReactionLedgerAudit.issues.some(x=>x.includes("موجود نیست")));
});
