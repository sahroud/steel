"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const shear=require("./foundation-tie-beam-shear.js");
test("legacy ABA grade-beam shear design fails closed pending M9 implementation",()=>{
 assert.equal(typeof shear.design,"function");
 assert.throws(()=>shear.design({Vu:120,bw:500,h:600,d:520,fc:25,fyt:400,AsTension:462,stirrupDia:10,legs:2,spacing:150}),/موتور برش شناژ قدیمی مبتنی بر آبا غیرفعال است/);
});
