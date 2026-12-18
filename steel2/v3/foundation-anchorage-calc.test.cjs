"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const sandbox={};sandbox.window=sandbox;vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname,"foundation-anchorage-calc.js"),"utf8"),sandbox);
const engine=sandbox.SahroudFoundationAnchorageCalc;
const calc=engine.calculateStraightTensionDevelopment;
test("legacy ABA-derived development and lap calculation is disabled until M9 reimplementation",()=>{
 const r=calc({forceType:"tension",barSurface:"deformed",barDiameterMm:16,fyMpa:420,fcMpa:30,clearCoverMm:50,clearSpacingMm:100,barGrade:"S420",coating:"uncoated",concreteType:"normal",barOrientation:"vertical",freshConcreteBelowMm:0});
 assert.equal(r.status,"not_assessable");assert.equal(r.ready,false);assert.match(r.reasons.join(" "),/آبا غیرفعال/);
});
test("M9 noncontact flexural splice spacing uses the lesser of one-fifth lap length and 150 mm",()=>{
 const base={memberType:"flexural",requiredLapLengthMm:300,centerToCenterMm:60};
 const ok=engine.checkNoncontactLapSpliceSpacing(base);assert.equal(ok.status,"screening-unverified");assert.equal(ok.maximumAllowedMm,60);assert.equal(ok.pass,true);assert.match(ok.code.clause,/نامزد؛ نیازمند تطبیق/);
 const bad=engine.checkNoncontactLapSpliceSpacing({...base,centerToCenterMm:60.1});assert.equal(bad.pass,false);
});
test("M9 noncontact splice spacing for other members is limited to five times smaller bar diameter",()=>{
 const ok=engine.checkNoncontactLapSpliceSpacing({memberType:"other",requiredLapLengthMm:400,centerToCenterMm:80,smallerBarDiameterMm:16,transverseConfinementPerpendicular:true});
 assert.equal(ok.maximumAllowedMm,80);assert.equal(ok.pass,true);
 const bad=engine.checkNoncontactLapSpliceSpacing({memberType:"other",requiredLapLengthMm:400,centerToCenterMm:80.1,smallerBarDiameterMm:16,transverseConfinementPerpendicular:true});
 assert.equal(bad.pass,false);
});
test("M9 noncontact splice spacing does not impose an unsupported transverse-confinement input",()=>{
 const flexural=engine.checkNoncontactLapSpliceSpacing({memberType:"flexural",requiredLapLengthMm:400,centerToCenterMm:50});
 assert.equal(flexural.pass,true);assert.equal(flexural.ready,false);
 const other=engine.checkNoncontactLapSpliceSpacing({memberType:"other",centerToCenterMm:50,smallerBarDiameterMm:12});
 assert.equal(other.pass,true);assert.equal(other.maximumAllowedMm,60);
 assert.equal(engine.checkNoncontactLapSpliceSpacing({memberType:"other",centerToCenterMm:50}).status,"not_assessable");
});
