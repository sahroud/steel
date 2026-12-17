"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const context={window:{}};vm.runInNewContext(fs.readFileSync(__dirname+"/foundation-flexure.js","utf8"),context);
const engine=context.window.SahroudSteelFoundationFlexure;
test("legacy ABA-based SahroudSteelFoundationFlexure engine fails closed pending M9-1399 implementation",()=>{
 assert.ok(engine);assert.equal(typeof engine.design,"function");
 assert.throws(()=>engine.design({}),/موتور خمش قدیمی مبتنی بر آبا غیرفعال است/);
});
