const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const context={globalThis:null};context.globalThis=context;vm.runInNewContext(fs.readFileSync(__dirname+"/foundation-tie-beam-section.js","utf8"),context);
const calc=context.SahroudSteelGradeBeamSection.calculate;
const base={widthMm:500,heightMm:600,coverMm:40,stirrupDiaMm:10,clearSpacingMm:25,topCount:3,topDiaMm:14,bottomCount:3,bottomDiaMm:14};
test("centres symmetric and respect clear cover and project minima",()=>{
 const r=calc(base);assert.equal(r.geometryPass,true);assert.equal(r.projectMinimumsPass,true);
 assert.deepEqual(Array.from(r.rows.top.positions,p=>Math.round(p.x)),[-193,0,193]);
 assert.equal(r.rows.top.positions[0].y,543);
 assert.equal(r.rows.bottom.positions[0].y,57);
 assert.equal(r.verticalClearSpacingMm,472);
});
test("rejects insufficient horizontal clear spacing",()=>{
 assert.equal(calc({...base,topCount:18}).rows.top.clearSpacingPass,false);
});
test("rejects insufficient vertical clear spacing",()=>{
 assert.equal(calc({...base,heightMm:150}).geometryPass,false);
});
test("rejects invalid counts and impossible inside width",()=>{
 assert.throws(()=>calc({...base,topCount:0}),/تعداد میلگرد/);
 assert.throws(()=>calc({...base,widthMm:90}),/ابعاد داخلی خاموت/);
});

test("corner bend radius shifts bars inward without violating requested clear spacing",()=>{
 const r=calc({...base,cornerBendRadiusMm:25});
 assert.equal(r.geometryPass,true);
 assert.ok(r.rows.top.positions[0].x>-193);
 assert.ok(r.rows.top.clearSpacingMm>=25);
 assert.ok(r.rows.bottom.clearSpacingMm>=25);
});
