const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const context={window:{}};
vm.runInNewContext(fs.readFileSync(__dirname+"/foundation-punching.js","utf8"),context);
const engine=context.window.SahroudSteelFoundationPunching;
test("ABA punching numeric screening is explicitly NOT_ASSESSABLE for isolated footing scope",()=>{
 const r=engine.design({Pu:500,q:500/4.84,B:2.2,L:2.2,cx:.4,cz:.4,d:650,fc:25,fy:400});
 assert.equal(r.status,"not_assessable_scope_unverified");
 assert.equal(r.screeningComparison,true);
 assert.equal(r.screeningStatus,"screening_inequality_below_limit");
 assert.ok(r.screeningRatio>=0);
 assert.equal(r.b0,4200);
 assert.ok(r.phiVc>=r.vu);
 assert.ok(r.lambdaS<1);
 assert.equal(r.relation3_10Applies,false);
});
test("ABA relation 3-10 threshold activates minimum flexural steel",()=>{
 const r=engine.design({Pu:2000,q:2000/4.84,B:2.2,L:2.2,cx:.4,cz:.4,d:650,fc:25,fy:400});
 assert.equal(r.relation3_10Applies,true);
 assert.ok(r.AsMinRelation3_10>0);
 assert.ok(r.minSteelThreshold<=r.vuv);
});
test("screening inequality above the limit remains NOT_ASSESSABLE, not a design failure status",()=>{
 const r=engine.design({Pu:4000,q:4000/4.84,B:2.2,L:2.2,cx:.4,cz:.4,d:650,fc:25,fy:400});
 assert.equal(r.status,"not_assessable_scope_unverified");
 assert.equal(r.screeningComparison,false);
 assert.equal(r.screeningStatus,"screening_inequality_above_limit");
});
test("edge/corner or truncated critical perimeter is rejected",()=>{
 assert.throws(()=>engine.design({Pu:500,q:500/4.84,B:1.0,L:1.0,cx:.4,cz:.4,d:650,fc:25,fy:400}),/محیط بحرانی/);
});
test("invalid concrete and geometry are rejected",()=>{
 assert.throws(()=>engine.design({Pu:500,q:100,B:2,L:2,cx:.4,cz:.4,d:650,fc:10,fy:400}),/خارج از محدوده/);
});

test("ABA moment transfer increases maximum punching stress and splits moment 60/40",()=>{
 const base={Pu:1200,q:1200/4.84,B:2.2,L:2.2,cx:.4,cz:.4,d:650,fc:25,fy:400};
 const centered=engine.design(base);
 const eccentric=engine.design({...base,Mux:120,gz:12*120/(2.2*Math.pow(2.2,3))});
 assert.ok(Math.abs(eccentric.gammaF-0.6)<1e-12);
 assert.ok(Math.abs(eccentric.gammaV-0.4)<1e-12);
 assert.ok(eccentric.shearFromMx>0);
 assert.ok(Math.abs(eccentric.flexuralTransferX-0.6*eccentric.MscX)<1e-10);
 assert.ok(eccentric.vu>centered.vu);
 assert.ok(eccentric.Jc>0);
});
test("biaxial square-column moment transfer is conservatively combined at the corner",()=>{
 const r=engine.design({Pu:1200,q:1200/4.84,B:2.2,L:2.2,cx:.4,cz:.4,d:650,fc:25,fy:400,
  Mux:80,Muz:60,gx:12*60/(2.2*Math.pow(2.2,3)),gz:12*80/(2.2*Math.pow(2.2,3))});
 assert.ok(r.shearFromMx>0&&r.shearFromMz>0);
 assert.ok(Math.abs(r.vu-r.vuv-r.shearFromMx-r.shearFromMz)<1e-10);
});
test("moment transfer refuses a rectangular column rather than guessing gamma factors",()=>{
 assert.throws(()=>engine.design({Pu:500,q:100,B:2.2,L:2.2,cx:.4,cz:.5,d:650,fc:25,fy:400}),/فقط برای ستون مربعی/);
});

test("footing moment-transfer output explicitly limits slab-column ABA analogy",()=>{
 const r=engine.design({Pu:1200,q:1200/4.84,B:2.2,L:2.2,cx:.4,cz:.4,d:650,fc:25,fy:400,Mux:80});
 assert.match(r.scope,/تعمیم مستقیم آن به پی منفرد/);
 assert.match(r.scope,/ظرفیت خمشی آرماتورهای پی/);
 assert.ok(r.flexuralTransferX>0);
});
