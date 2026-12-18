"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const context={window:{}};vm.runInNewContext(fs.readFileSync(__dirname+"/foundation-flexure.js","utf8"),context);
const engine=context.window.SahroudSteelFoundationFlexure;
test("footing design API remains fail-closed until chapter 9-15 minimum steel and footing rules are migrated",()=>{
 assert.ok(engine);assert.equal(typeof engine.design,"function");
 assert.throws(()=>engine.design({}),/موتور طراحی خمشی شالوده هنوز کامل نیست/);
});
test("M9-1399 rectangular strip section kernel matches an independent strain-compatibility benchmark",()=>{
 const r=engine.evaluateSectionCapacity({As:2000,b:1000,d:500,fc:30,fy:420,Mu:300});
 assert.equal(r.status,"section-strength-comparison-only");
 assert.equal(r.ready,false);
 assert.ok(Math.abs(r.beta1-0.8357142857142857)<1e-12);
 assert.ok(Math.abs(r.neutralAxisDepthMm-39.41679235796883)<1e-8);
 assert.ok(Math.abs(r.compressionBlockDepthMm-32.94117647058824)<1e-8);
 assert.ok(Math.abs(r.MnKnm-406.16470588235296)<1e-8);
 assert.ok(Math.abs(r.phiMnKnm-365.54823529411766)<1e-8);
 assert.equal(r.phi,0.9);
 assert.equal(r.sectionStrengthPass,true);
 assert.match(r.scope,/این نتیجه طراحی شالوده نیست/);
 assert.equal(Object.prototype.hasOwnProperty.call(r,"AsMin"),false);
});
test("M9-1399 transition phi uses explicit S420 strain threshold and linear interpolation",()=>{
 const ordinary=engine.evaluateSectionCapacity({As:12000,b:1000,d:500,fc:30,fy:420});
 const s420=engine.evaluateSectionCapacity({As:12000,b:1000,d:500,fc:30,fy:420,steelGrade:"S420"});
 assert.ok(Math.abs(ordinary.epsilonTy-0.0021)<1e-12);
 assert.equal(s420.epsilonTy,0.002);
 assert.ok(ordinary.phi>=0.65&&ordinary.phi<=0.9);
 assert.ok(s420.phi>=0.65&&s420.phi<=0.9);
 assert.notEqual(ordinary.phi,s420.phi);
});
test("M9 section kernel rejects unsupported concrete range and invalid geometry",()=>{
 assert.throws(()=>engine.evaluateSectionCapacity({As:1000,b:1000,d:500,fc:18,fy:420}),/۲۰ تا ۵۰/);
 assert.throws(()=>engine.evaluateSectionCapacity({As:1000,b:1000,d:0,fc:30,fy:420}),/عمق مؤثر/);
 assert.throws(()=>engine.evaluateSectionCapacity({As:1000,b:1000,d:500,fc:30,fy:600}),/حداکثر ۵۵۰/);
});
