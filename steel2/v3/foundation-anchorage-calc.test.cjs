"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const sandbox={};sandbox.window=sandbox;vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname,"foundation-anchorage-calc.js"),"utf8"),sandbox);
const calc=sandbox.SahroudFoundationAnchorageCalc.calculateStraightTensionDevelopment;
const base=()=>({forceType:"tension",barSurface:"deformed",barDiameterMm:16,fyMpa:420,fcMpa:30,clearCoverMm:50,clearSpacingMm:100,barGrade:"S420",coating:"uncoated",concreteType:"normal",barOrientation:"vertical",freshConcreteBelowMm:0});
test("ABA straight tension development uses equation factors and minimum 300 mm",()=>{
 const r=calc(base());assert.equal(r.status,"calculated-unverified");assert.equal(r.ready,false);
 assert.ok(Math.abs(r.requiredDevelopmentLengthMm-353.3467763)<1e-6);
 assert.equal(r.geometry.kTrMm,0);assert.equal(r.factors.psiS,0.8);
});
test("caps square-root concrete strength at 8.3 MPa",()=>{
 const x=base();x.fcMpa=100;const r=calc(x);assert.equal(r.geometry.sqrtFcUsed,8.3);
});
test("applies top-cast, epoxy and high-grade steel factors",()=>{
 const x=base();x.barOrientation="horizontal";x.freshConcreteBelowMm=300;x.coating="epoxy";x.clearCoverMm=20;x.barGrade="S500";x.fyMpa=500;
 const r=calc(x);assert.equal(r.factors.psiT,1.3);assert.equal(r.factors.psiE,1.5);assert.equal(r.factors.psiTeProduct,1.7);assert.equal(r.factors.psiG,1.15);
});
test("normal and lightweight concrete factors are distinguished",()=>{
 const a=calc(base()),x=base();x.concreteType="lightweight";const b=calc(x);
 assert.ok(b.requiredDevelopmentLengthMm>a.requiredDevelopmentLengthMm);
});
test("tension lap splice defaults to class B and uses 1.3 ld",()=>{
 const x=base();x.lapSplice={required:true,contactType:"contact",providedToRequiredSteelRatio:1.5,splicedFraction:0.75,providedLengthMm:600};
 const r=calc(x);assert.equal(r.lapSplice.class,"B");assert.ok(Math.abs(r.lapSplice.requiredLengthMm-1.3*r.requiredDevelopmentLengthMm)<1e-8);
});
test("tension lap splice class A requires both steel ratio and no more than half spliced",()=>{
 const x=base();x.lapSplice={required:true,contactType:"contact",providedToRequiredSteelRatio:2,splicedFraction:0.5,providedLengthMm:400};
 const a=calc(x);assert.equal(a.lapSplice.class,"A");assert.ok(Math.abs(a.lapSplice.requiredLengthMm-a.requiredDevelopmentLengthMm)<1e-8);
 x.lapSplice.splicedFraction=0.51;const b=calc(x);assert.equal(b.lapSplice.class,"B");
});
test("enforces 300 mm minimum development and splice lengths",()=>{
 const x=base();x.barDiameterMm=10;x.fyMpa=340;x.barGrade="S340";x.fcMpa=55;x.clearCoverMm=200;x.clearSpacingMm=200;
 const r=calc(x);assert.equal(r.requiredDevelopmentLengthMm,300);
 x.lapSplice={required:true,contactType:"contact",providedToRequiredSteelRatio:2,splicedFraction:0.5,providedLengthMm:300};
 assert.equal(calc(x).lapSplice.requiredLengthMm,300);
});
test("rejects compression, hooks and unsupported or missing inputs by design",()=>{
 assert.equal(calc(null).status,"not_assessable");
 const x=base();x.barGrade="ST37";assert.equal(calc(x).status,"not_assessable");
 const y=base();y.barOrientation="";assert.equal(calc(y).status,"not_assessable");
 const z=base();z.barSurface="plain";assert.equal(calc(z).status,"not_assessable");
 const mismatch=base();mismatch.fyMpa=500;assert.equal(calc(mismatch).status,"not_assessable");
});
test("checks noncontact flexural splice spacing against the lesser of one-fifth lap length and 150 mm",()=>{
 const x=base();x.lapSplice={required:true,contactType:"noncontact",memberType:"flexural",centerToCenterMm:90,providedToRequiredSteelRatio:1,splicedFraction:1,providedLengthMm:500};
 const ok=calc(x);assert.equal(ok.lapSplice.noncontactSpacing.maximumAllowedMm,ok.lapSplice.requiredLengthMm/5);assert.equal(ok.lapSplice.noncontactSpacing.pass,true);
 x.lapSplice.centerToCenterMm=92;const bad=calc(x);assert.equal(bad.lapSplice.noncontactSpacing.pass,false);assert.match(bad.reasons.join(" "),/فاصله مرکز تا مرکز/);
});
test("blocks missing contact type and non-flexural noncontact spacing without a separate code rule",()=>{
 const x=base();x.lapSplice={required:true,providedToRequiredSteelRatio:1,splicedFraction:1,providedLengthMm:500};
 assert.equal(calc(x).status,"not_assessable");
 x.lapSplice={required:true,contactType:"noncontact",memberType:"column",centerToCenterMm:50,providedToRequiredSteelRatio:1,splicedFraction:1,providedLengthMm:500};
 assert.equal(calc(x).status,"not_assessable");
});
test("checks provided development and lap lengths without turning the result into verified",()=>{
 const x=base();x.providedDevelopmentLengthMm=300;x.lapSplice={required:true,contactType:"contact",providedToRequiredSteelRatio:1,splicedFraction:1,providedLengthMm:300};
 const r=calc(x);assert.equal(r.developmentPass,false);assert.equal(r.lapSplice.pass,false);assert.equal(r.ready,false);
});
