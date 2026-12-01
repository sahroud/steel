const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const context={window:{}};
vm.runInNewContext(fs.readFileSync(__dirname+"/foundation-one-way-shear.js","utf8"),context);
const engine=context.window.SahroudSteelFoundationOneWayShear;
const base={VuX:140,VuZ:175,d:650,fc:25,AsX:1440,AsZ:1440,B:2.2,L:2.2,fyt:400};
test("ABA one-way shear: ordinary isolated footing sections pass",()=>{
 const r=engine.design(base);
 assert.equal(r.status,"one_way_shear_pass");
 assert.ok(r.X.phiVc>r.X.Vu);
 assert.ok(r.Z.phiVc>r.Z.Vu);
 assert.ok(r.lambdaS<1);
});
test("ABA one-way shear: insufficient concrete capacity is detected with required Av/s",()=>{
 const r=engine.design({...base,VuX:900,VuZ:175});
 assert.equal(r.X.status,"one_way_shear_fail");
 assert.ok(r.X.VsReq>0);
 assert.ok(r.X.AvOverSReq>0);
 assert.equal(r.Z.status,"one_way_shear_pass");
});
test("minimum shear reinforcement screening threshold is exposed",()=>{
 const r=engine.design({...base,VuX:600,VuZ:175,AsX:20000});
 assert.equal(r.X.minShearTrigger,true);
 assert.equal(r.Z.minShearTrigger,false);
 assert.equal(r.X.status,"one_way_shear_minimum_reinforcement_review");
 assert.equal(r.status,"one_way_shear_minimum_reinforcement_review");
 assert.equal(r.X.VsReq,0);
 assert.equal(r.X.AvOverSReq,0);
});
test("a real concrete-capacity failure takes precedence over minimum-reinforcement review",()=>{
 const r=engine.design({...base,VuX:900,VuZ:175});
 assert.equal(r.X.status,"one_way_shear_fail");
 assert.equal(r.status,"one_way_shear_fail");
});
test("invalid reinforcement, effective depth, and steel grade are rejected",()=>{
 assert.throws(()=>engine.design({...base,AsX:0}),/خارج از محدوده/);
 assert.throws(()=>engine.design({...base,d:0}),/خارج از محدوده/);
 assert.throws(()=>engine.design({...base,fyt:500}),/خارج از محدوده/);
});
