const test=require("node:test");
const assert=require("node:assert/strict");
const {toSlsBatch}=require("../js/foundation-live-reaction-adapter.js");
function sample(overrides={}){return {
 success:true,equilibrium:{ok:true},supportReactionLedgerAudit:{complete:true},
 combinationClassification:"SLS",combinationStatus:"verified",loadCase:"SLS-1",loadCaseLabel:"SLS test",
 supportReactionLedger:[{nodeId:"B1",coordinatesM:{x:1,y:2,z:3},fixedDofs:[0,1,2],
 reactionN:{Fx:1000,Fy:2000,Fz:-3000},reactionNm:{Mx:4000,My:5000,Mz:-6000},
 units:{force:"N",moment:"N.m",coordinates:"m"}}],...overrides
};}
test("converts only verified, balanced solver ledger and preserves signed values in kN",()=>{
 const out=toSlsBatch(sample(),"code clause 1");
 const row=out.cases[0].supports[0];
 assert.equal(row.FxkN,1);assert.equal(row.FykN,2);assert.equal(row.FzkN,-3);
 assert.equal(row.MzkNm,-6);assert.equal(out.cases[0].sourceReference,"code clause 1");
});
test("rejects single load cases or unverified combinations",()=>{
 assert.throws(()=>toSlsBatch(sample({combinationClassification:"single-load-case"}),"ref"),/SLS/);
 assert.throws(()=>toSlsBatch(sample({combinationStatus:"unverified"}),"ref"),/SLS/);
});
test("rejects incomplete or unbalanced solver output",()=>{
 assert.throws(()=>toSlsBatch(sample({equilibrium:{ok:false}}),"ref"),/تعادل/);
 assert.throws(()=>toSlsBatch(sample({supportReactionLedgerAudit:{complete:false}}),"ref"),/دفتر واکنش/);
});
test("requires explicit documentary reference and expected units",()=>{
 assert.throws(()=>toSlsBatch(sample()," "),/مرجع/);
 const bad=sample();bad.supportReactionLedger[0].units.force="kN";
 assert.throws(()=>toSlsBatch(bad,"ref"),/واحد/);
});


test("rejects blank and null solver components instead of silently converting them to zero",()=>{
 const blank=sample();blank.supportReactionLedger[0].reactionN.Fx="";
 assert.throws(()=>toSlsBatch(blank,"ref"),/نباید خالی باشد/);
 const missing=sample();missing.supportReactionLedger[0].reactionNm.Mz=null;
 assert.throws(()=>toSlsBatch(missing,"ref"),/نباید خالی باشد/);
 const coordinate=sample();coordinate.supportReactionLedger[0].coordinatesM.x="";
 assert.throws(()=>toSlsBatch(coordinate,"ref"),/نباید خالی باشد/);
});
