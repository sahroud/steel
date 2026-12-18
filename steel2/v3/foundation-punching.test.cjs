"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const context={window:{}};
vm.runInNewContext(fs.readFileSync(__dirname+"/foundation-punching.js","utf8"),context);
const engine=context.window.SahroudSteelFoundationPunching;
test("legacy ABA punching calculations are unavailable through the public M9 API",()=>{
 assert.ok(engine);assert.equal(typeof engine.design,"function");
 assert.throws(()=>engine.design({Pu:500,q:500/4.84,B:2.2,L:2.2,cx:.4,cz:.4,d:650,fc:25,fy:400}),/موتور پانچ قدیمی مبتنی بر آبا غیرفعال است/);
});
