"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const sandbox={};sandbox.window=sandbox;vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname,"foundation-rebar.js"),"utf8"),sandbox);
const gate=sandbox.SahroudSteelFoundationRebar.assessPrintReadiness;
const good=()=>({
 axes:[{name:"X",provided:1200,req:1000},{name:"Z",provided:1100,req:1000}],
 verticalLayerCheck:{status:"geometric_fit"},
 planObstacleCheck:{status:"clear"},
 anchorageAudit:{status:"verified",ready:true}
});
test("rebar drawing may print only with geometric checks and explicitly verified anchorage audit",()=>{
 const r=gate(good(),good().anchorageAudit);assert.equal(r.ready,true);assert.deepEqual(Array.from(r.reasons),[]);
});
test("printing is blocked when anchorage audit is missing, unverified, or only an input comparison",()=>{
 const missing=good();delete missing.anchorageAudit;
 assert.equal(gate(missing).ready,false);assert.match(gate(missing).reasons.join(" "),/مهاری/);
 const unverified=good();unverified.anchorageAudit={status:"incomplete-or-unverified",ready:false};
 assert.equal(gate(unverified,unverified.anchorageAudit).ready,false);
 const comparison=good();comparison.anchorageAudit={status:"input-comparison-pass",ready:false};
 assert.equal(gate(comparison,comparison.anchorageAudit).ready,false);
 const calculated=good();calculated.anchorageAudit={status:"calculated-unverified",ready:false};
 assert.equal(gate(calculated,calculated.anchorageAudit).ready,false);
});
test("printing is blocked when vertical layer fit is not verified",()=>{
 const x=good();x.verticalLayerCheck={status:"incomplete"};
 const r=gate(x,x.anchorageAudit);assert.equal(r.ready,false);assert.match(r.reasons.join(" "),/چیدمان قائم/);
});
test("printing is blocked when supplied steel is below entered demand",()=>{
 const x=good();x.axes[0].provided=999;
 const r=gate(x,x.anchorageAudit);assert.equal(r.ready,false);assert.match(r.reasons.join(" "),/راستای X/);
});
test("rectangular short-direction layout checks every distribution band",()=>{
 const x=good();x.shortDirectionLayout={axis:"Z",regions:[
  {provided:1200,required:1000},{provided:900,required:1000},{provided:1200,required:1000}
 ]};
 const r=gate(x,x.anchorageAudit);assert.equal(r.ready,false);assert.match(r.reasons.join(" "),/نوار راستای Z/);
});
test("printing is blocked for detected clashes and incomplete 3D obstacle checks",()=>{
 const a=good();a.planObstacleCheck={status:"conflict"};
 assert.equal(gate(a,a.anchorageAudit).ready,false);
 const b=good();b.planObstacleCheck={status:"incomplete_3d"};
 assert.equal(gate(b,b.anchorageAudit).ready,false);
});
test("unrecorded or missing obstacle checks block reinforcement drawing readiness",()=>{
 const x=good();x.planObstacleCheck={status:"not_checked"};
 const r=gate(x,x.anchorageAudit);assert.equal(r.ready,false);assert.match(r.reasons.join(" "),/کنترل تداخل میلگرد/);
 const absent=good();delete absent.planObstacleCheck;const missing=gate(absent,absent.anchorageAudit);assert.equal(missing.ready,false);assert.match(missing.reasons.join(" "),/کنترل تداخل میلگرد/);
});
test("reinforcement drawing readiness requires an explicit clear obstacle result",()=>{
 const x=good();x.planObstacleCheck={status:"clear"};
 assert.equal(gate(x,x.anchorageAudit).ready,true);
});
