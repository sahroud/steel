"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const sandbox={};sandbox.window=sandbox;vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname,"foundation-anchorage-calc.js"),"utf8"),sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname,"foundation-anchorage-review.js"),"utf8"),sandbox);
const review=sandbox.SahroudFoundationAnchorageReview.review;
const pkg={classification:"ULS",status:"verified",sourceReference:"Approved ULS package / calc ref"};
const bar=()=>({type:"starter_bar",barMark:"S1",anchorageReview:{sourceReference:"Approved detail A-01",codeEdition:"Project-approved edition",developmentRequired:true,developmentLengthMm:600,requiredDevelopmentLengthMm:550,lapSpliceRequired:true,lapSpliceLengthMm:800,requiredLapSpliceLengthMm:750,bendRequired:true,providedBendMandrelDiameterMm:80,requiredBendMandrelDiameterMm:75,hookRequired:true,providedHookAngleDeg:135,requiredHookAngleDeg:135}});
test("compares complete engineer-entered anchorage and detail values without calculating them",()=>{const r=review([bar()],pkg);assert.equal(r.status,"input-comparison-pass");assert.equal(r.ready,false);});
test("blocks absent ULS package even when detail fields are populated",()=>{const r=review([bar()],null);assert.equal(r.status,"incomplete-or-unverified");assert.match(r.reasons.join(" "),/ULS/);});
test("blocks missing source and code edition",()=>{const b=bar();b.anchorageReview.sourceReference="";b.anchorageReview.codeEdition="";const r=review([b],pkg);assert.match(r.reasons.join(" "),/مرجع محاسبه/);assert.match(r.reasons.join(" "),/ویرایش آیین‌نامه/);});
test("detects insufficient development, lap, bend mandrel and hook angle",()=>{const b=bar();Object.assign(b.anchorageReview,{developmentLengthMm:500,lapSpliceLengthMm:700,providedBendMandrelDiameterMm:60,providedHookAngleDeg:90});const r=review([b],pkg);assert.equal(r.status,"incomplete-or-unverified");assert.match(r.reasons.join(" "),/طول مهاری/);assert.match(r.reasons.join(" "),/طول وصله/);assert.match(r.reasons.join(" "),/ماندرل خم/);assert.match(r.reasons.join(" "),/زاویه قلاب/);});
test("requires explicit values and flags duplicate bar marks",()=>{const b=bar();b.anchorageReview.developmentLengthMm=null;const r=review([b,b],pkg);assert.match(r.reasons.join(" "),/طول مهاری/);assert.match(r.reasons.join(" "),/شناسه تکراری/);});
test("allows explicitly inapplicable lap, bend and hook checks",()=>{const b=bar();Object.assign(b.anchorageReview,{lapSpliceRequired:false,bendRequired:false,hookRequired:false});delete b.anchorageReview.lapSpliceLengthMm;delete b.anchorageReview.requiredLapSpliceLengthMm;delete b.anchorageReview.providedBendMandrelDiameterMm;delete b.anchorageReview.requiredBendMandrelDiameterMm;delete b.anchorageReview.providedHookAngleDeg;delete b.anchorageReview.requiredHookAngleDeg;const r=review([b],pkg);assert.equal(r.status,"input-comparison-pass");});
test("does not silently assume missing applicability flags are false",()=>{const b=bar();delete b.anchorageReview.hookRequired;const r=review([b],pkg);assert.match(r.reasons.join(" "),/وجود یا نبود قلاب/);});
test("rejects malformed entries instead of silently ignoring them",()=>{
 const r=review([{type:"anchor_bolt",barMark:"B1"},{type:"starter_bar",barMark:"S1",anchorageReview:bar().anchorageReview}],pkg);
 assert.equal(r.ready,false);
 assert.match(r.reasons.join(" "),/نوع ردیف معتبر نیست/);
 assert.equal(r.rows.length,2);
});
test("does not claim a pass when no starter bars are listed",()=>{const r=review([],pkg);assert.equal(r.ready,false);assert.match(r.reasons.join(" "),/هیچ میلگرد/);});

test("integrates scoped ABA straight tension calculation but never marks it verified",()=>{
 const a={sourceReference:"ABA 1-120-1400",codeEdition:"1400",bendRequired:false,hookRequired:false,
  calculationInputs:{forceType:"tension",barSurface:"deformed",barDiameterMm:16,fyMpa:420,fcMpa:30,clearCoverMm:50,clearSpacingMm:100,barGrade:"S420",coating:"uncoated",concreteType:"normal",barOrientation:"vertical",freshConcreteBelowMm:0,providedDevelopmentLengthMm:400,
   lapSplice:{required:true,contactType:"contact",providedToRequiredSteelRatio:2,splicedFraction:0.5,providedLengthMm:400}}};
 const r=review([{type:"starter_bar",barMark:"S2",anchorageReview:a}],null);
 assert.equal(r.status,"calculated-unverified");assert.equal(r.ready,false);
 assert.equal(r.rows[0].calculation.status,"calculated-unverified");
 assert.ok(Math.abs(r.rows[0].calculation.requiredDevelopmentLengthMm-353.3467763)<1e-6);
 assert.equal(r.rows[0].calculation.lapSplice.class,"A");
 assert.match(r.reasons.join(" "),/ULS/);
});
test("blocks unsupported compression or hook development instead of extrapolating tension formula",()=>{
 const a={sourceReference:"ABA 1-120-1400",codeEdition:"1400",bendRequired:false,hookRequired:false,
  calculationInputs:{forceType:"compression",barSurface:"deformed",barDiameterMm:16,fyMpa:420,fcMpa:30,clearCoverMm:50,clearSpacingMm:100,barGrade:"S420",coating:"uncoated",concreteType:"normal",barOrientation:"vertical",freshConcreteBelowMm:0,providedDevelopmentLengthMm:500}};
 const r=review([{type:"starter_bar",barMark:"S3",anchorageReview:a}],null);
 assert.equal(r.status,"incomplete-or-unverified");assert.equal(r.ready,false);
 assert.match(r.reasons.join(" "),/محاسبه/);
});
