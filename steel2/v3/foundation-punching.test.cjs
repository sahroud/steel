const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const context={window:{}};
vm.runInNewContext(fs.readFileSync(__dirname+"/foundation-punching.js","utf8"),context);
const engine=context.window.SahroudSteelFoundationPunching;
test("ABA punching: enclosed concentric interior footing passes and reports section",()=>{
 const r=engine.design({Pu:500,q:500/4.84,B:2.2,L:2.2,cx:.4,cz:.4,d:650,fc:25,fy:400});
 assert.equal(r.status,"punching_pass");
 assert.equal(r.b0,4200);
 assert.ok(r.phiVc>=r.vu);
 assert.ok(r.lambdaS<1);
 assert.equal(r.relation3_10Applies,false);
});
test("ABA relation 3-10 threshold activates minimum flexural steel",()=>{
 const r=engine.design({Pu:2000,q:2000/4.84,B:2.2,L:2.2,cx:.4,cz:.4,d:650,fc:25,fy:400});
 assert.equal(r.relation3_10Applies,true);
 assert.ok(r.AsMinRelation3_10>0);
 assert.ok(r.minSteelThreshold<=r.vu);
});
test("punching failure is detected",()=>{
 const r=engine.design({Pu:4000,q:4000/4.84,B:2.2,L:2.2,cx:.4,cz:.4,d:650,fc:25,fy:400});
 assert.equal(r.status,"punching_fail");
});
test("edge/corner or truncated critical perimeter is rejected",()=>{
 assert.throws(()=>engine.design({Pu:500,q:500/4.84,B:1.2,L:1.2,cx:.4,cz:.4,d:650,fc:25,fy:400}),/محیط بحرانی/);
});
test("invalid concrete and geometry are rejected",()=>{
 assert.throws(()=>engine.design({Pu:500,q:100,B:2,L:2,cx:.4,cz:.4,d:650,fc:10,fy:400}),/خارج از محدوده/);
});
