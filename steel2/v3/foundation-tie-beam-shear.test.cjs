const test=require("node:test");
const assert=require("node:assert/strict");
const shear=require("./foundation-tie-beam-shear.js");
const base={Vu:120,bw:500,h:600,d:520,fc:25,fyt:400,AsTension:462,stirrupDia:10,legs:2,spacing:150};
test("ABA grade-beam shear: minimum stirrup threshold and Av/s are calculated",()=>{
 const r=shear.design(base);
 assert.equal(r.minTrigger,true);
 assert.ok(r.avMinPerS>0);
 assert.ok(r.requiredSpacingMm>0);
 assert.ok(r.AvOverSProvided>=r.avMinPerS);
 assert.equal(r.providedPass,true);
});
test("ABA grade-beam shear: below minimum threshold uses size-effect concrete model",()=>{
 const r=shear.design({...base,Vu:80});
 assert.equal(r.minTrigger,false);
 assert.equal(r.Vc,r.vcWithoutMin);
 assert.equal(r.AvOverSReq,r.AvOverSStrength);
});
test("selected stirrup spacing is checked against shear strength",()=>{
 const r=shear.design({...base,spacing:500});
 assert.equal(r.providedPass,false);
 assert.equal(r.status,"provided_stirrups_insufficient");
});
test("section shear ceiling is reported as failure",()=>{
 const r=shear.design({...base,Vu:1000});
 assert.equal(r.maxShearPass,false);
 assert.equal(r.status,"section_capacity_fail");
});
test("invalid dimensions and reinforcement are rejected",()=>{
 assert.throws(()=>shear.design({...base,d:600}),/خارج از محدوده/);
 assert.throws(()=>shear.design({...base,legs:1}),/خارج از محدوده/);
 assert.throws(()=>shear.design({...base,fyt:500}),/خارج از محدوده/);
});

test("required stirrup spacing is consistent with Av divided by Av/s",()=>{
 const r=shear.design(base);
 if(r.AvOverSReq>0)assert.ok(Math.abs(r.requiredSpacingMm-r.Av/r.AvOverSReq)<1e-9);
});

test("ABA 11-5-6-3 spacing limits are checked in both directions for the lower Vs branch",()=>{
 const r=shear.design({...base,cover:40});
 assert.equal(r.highVsSpacingBranch,false);
 assert.equal(r.maxLongitudinalSpacing,260);
 assert.equal(r.maxTransverseLegSpacing,520);
 assert.equal(r.transverseLegSpacing,410);
 assert.equal(r.spacingLimitPass,true);
 assert.equal(r.providedPass,true);
});
test("ABA 11-5-6-3 tighter spacing branch is selected when Vs exceeds 0.33 sqrt(fc) bw d",()=>{
 const r=shear.design({...base,Vu:600,spacing:50,cover:40});
 assert.equal(r.highVsSpacingBranch,true);
 assert.equal(r.maxLongitudinalSpacing,130);
 assert.equal(r.maxTransverseLegSpacing,260);
 assert.equal(r.longitudinalSpacingPass,true);
 assert.equal(r.transverseSpacingPass,false);
 assert.equal(r.providedStrengthPass,true);
 assert.equal(r.providedPass,false);
});
test("three or more evenly distributed effective legs can satisfy the high-shear transverse spacing limit",()=>{
 const r=shear.design({...base,Vu:600,spacing:50,cover:40,legs:6});
 assert.equal(r.highVsSpacingBranch,true);
 assert.equal(r.transverseLegSpacing,82);
 assert.equal(r.spacingLimitPass,true);
});
test("invalid stirrup cover or impossible core width is rejected",()=>{
 assert.throws(()=>shear.design({...base,cover:300}),/خارج از محدوده/);
 assert.throws(()=>shear.design({...base,cover:-1}),/خارج از محدوده/);
});

test("nonzero axial force is rejected instead of being silently ignored",()=>{
 assert.throws(()=>shear.design({...base,Nu:25}),/نیروی محوری غیرصفر/);
 assert.throws(()=>shear.design({...base,Nu:NaN}),/نیروی محوری غیرصفر/);
});
test("grade-beam shear result remains explicitly unverified and not releasable",()=>{
 const r=shear.design(base);
 assert.equal(r.verificationStatus,"UNVERIFIED");
 assert.equal(r.designReleaseEligible,false);
 assert.equal(r.axialForceAssumedZero,true);
});
