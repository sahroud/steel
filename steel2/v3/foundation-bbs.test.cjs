"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { calculate } = require("./foundation-bbs.js");

const straightBar = (overrides = {}) => ({
  mark: "F1-B1",
  diameterMm: 16,
  quantity: 4,
  points: [{ x: 0, y: 0, z: 0 }, { x: 1000, y: 0, z: 0 }],
  ...overrides
});

test("straight bar length, quantity and theoretical weight", () => {
  const result = calculate({ bars: [straightBar()] });
  assert.equal(result.status, "geometry_only");
  assert.equal(result.rows[0].cutLengthMm, 1000);
  assert.equal(result.rows[0].totalLengthM, 4);
  assert.equal(result.totalBars, 4);
  assert.ok(Math.abs(result.totalWeightKg - 4 * 16 * 16 / 162) < 1e-10);
});

test("polyline centreline length sums all straight segments", () => {
  const result = calculate({ bars: [straightBar({
    points: [{x:0,y:0,z:0},{x:300,y:400,z:0},{x:300,y:400,z:120}]
  })] });
  assert.equal(result.rows[0].centrelinePathMm, 620);
  assert.equal(result.rows[0].bendCount, 0);
});

test("approved hook and lap extensions are added once to cut length", () => {
  const result = calculate({ bars: [straightBar({ hookExtensionMm: 120, lapLengthMm: 600 })] });
  assert.equal(result.rows[0].cutLengthMm, 1720);
  assert.equal(result.rows[0].hookExtensionMm, 120);
  assert.equal(result.rows[0].lapLengthMm, 600);
  assert.equal(result.rows[0].totalLengthM, 6.88);
});

test("semicircular centreline bend uses declared radius", () => {
  const result = calculate({ bars: [{
    mark: "BEND-1", diameterMm: 16, quantity: 2,
    points: [{x:100,y:0,z:0},{x:0,y:100,z:0},{x:-100,y:0,z:0}],
    arcTriples: [{startIndex:0,bendRadiusMm:100}]
  }] });
  assert.ok(Math.abs(result.rows[0].cutLengthMm - Math.PI * 100) < 1e-6);
  assert.equal(result.rows[0].bendCount, 1);
  assert.equal(result.totalBars, 2);
});

test("multiple marks aggregate total bars and total weight", () => {
  const result = calculate({ bars: [
    straightBar({mark:"A",quantity:2,diameterMm:12}),
    straightBar({mark:"B",quantity:3,diameterMm:20,points:[{x:0,y:0,z:0},{x:500,y:0,z:0}]})
  ]});
  assert.equal(result.rows.length, 2);
  assert.equal(result.totalBars, 5);
  assert.ok(Math.abs(result.totalWeightKg - (2*12*12/162 + 3*0.5*20*20/162)) < 1e-10);
});

test("rejects missing or empty bar lists", () => {
  assert.throws(() => calculate({}), /فهرست میلگرد/);
  assert.throws(() => calculate({bars:[]}), /فهرست میلگرد/);
});

test("rejects more than 500 schedule rows", () => {
  assert.throws(() => calculate({bars:Array.from({length:501},(_,i)=>straightBar({mark:"M"+i}))}), /500/);
});

test("rejects invalid mark, quantity, diameter and point count", () => {
  assert.throws(() => calculate({bars:[straightBar({mark:" "})]}), /barMark/);
  assert.throws(() => calculate({bars:[straightBar({quantity:0})]}), /تعداد/);
  assert.throws(() => calculate({bars:[straightBar({quantity:1.5})]}), /تعداد/);
  assert.throws(() => calculate({bars:[straightBar({diameterMm:5})]}), /قطر/);
  assert.throws(() => calculate({bars:[straightBar({diameterMm:51})]}), /قطر/);
  assert.throws(() => calculate({bars:[straightBar({points:[{x:0,y:0,z:0}]})]}), /مسیر/);
});

test("rejects non-finite coordinates and repeated consecutive points", () => {
  assert.throws(() => calculate({bars:[straightBar({points:[{x:0,y:0,z:0},{x:Infinity,y:0,z:0}]})]}), /مختصات/);
  assert.throws(() => calculate({bars:[straightBar({points:[{x:0,y:0,z:0},{x:0,y:0,z:0}]})]}), /یکسان/);
});

test("rejects invalid hook and lap extensions", () => {
  assert.throws(() => calculate({bars:[straightBar({hookExtensionMm:-1})]}), /نامنفی/);
  assert.throws(() => calculate({bars:[straightBar({lapLengthMm:NaN})]}), /نامنفی/);
});

test("rejects collinear arc triples and mismatched bend radius", () => {
  assert.throws(() => calculate({bars:[straightBar({
    points:[{x:0,y:0,z:0},{x:50,y:0,z:0},{x:100,y:0,z:0}],
    arcTriples:[{startIndex:0,bendRadiusMm:50}]
  })]}), /هم‌خط/);
  assert.throws(() => calculate({bars:[straightBar({
    points:[{x:100,y:0,z:0},{x:0,y:100,z:0},{x:-100,y:0,z:0}],
    arcTriples:[{startIndex:0,bendRadiusMm:50}]
  })]}), /شعاع/);
});

test("rejects malformed arc indices and non-positive bend radius", () => {
  assert.throws(() => calculate({bars:[straightBar({
    points:[{x:0,y:0,z:0},{x:10,y:10,z:0},{x:20,y:0,z:0}],
    arcTriples:[{startIndex:1,bendRadiusMm:10}]
  })]}), /تعریف قوس/);
  assert.throws(() => calculate({bars:[straightBar({
    points:[{x:100,y:0,z:0},{x:0,y:100,z:0},{x:-100,y:0,z:0}],
    arcTriples:[{startIndex:0,bendRadiusMm:0}]
  })]}), /شعاع/);
});

test("returns explicit geometry-only warning", () => {
  const result = calculate({bars:[straightBar()]});
  assert.match(result.warning, /تأیید سازه‌ای/);
  assert.equal(result.units, "mm, m, kg");
});

console.log("foundation-bbs: 13 test groups passed");

test("checks measured arc sweep when expected angle metadata is supplied",()=>{
  const valid=calculate({bars:[straightBar({
    points:[{x:100,y:0,z:0},{x:0,y:100,z:0},{x:-100,y:0,z:0}],
    arcTriples:[{startIndex:0,bendRadiusMm:100,expectedSweepDeg:180}]
  })]});
  assert.ok(Math.abs(valid.rows[0].cutLengthMm-Math.PI*100)<1e-6);
  assert.throws(()=>calculate({bars:[straightBar({
    points:[{x:100,y:0,z:0},{x:0,y:100,z:0},{x:-100,y:0,z:0}],
    arcTriples:[{startIndex:0,bendRadiusMm:100,expectedSweepDeg:90}]
  })]}),/زاویه قوس اندازه‌گیری‌شده/);
});
