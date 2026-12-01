"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("SAHROUD STEEL V3 foundation reinforcement geometry self-tests", () => {
  const root = path.resolve(__dirname);
  const sandbox = {};
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const file of ["foundation-rebar.js", "foundation-rebar-self-test.js"]) {
    const source = fs.readFileSync(path.join(root, file), "utf8");
    new vm.Script(source, { filename: file });
    vm.runInContext(source, sandbox, { filename: file, timeout: 5000 });
  }
  assert.equal(sandbox.SahroudSteelFoundationRebarTestResult?.passed, true,
    JSON.stringify({
      selfTest: sandbox.SahroudSteelFoundationRebarTestResult,
      shortDirectionLayout: sandbox.SahroudSteelFoundationRebar.calculate({
        B: 1.8, L: 3.6, cover: 75,
        axes: [
          { name: "X", req: 1000, dia: 16, spacing: 150, barLengthAxis: "B" },
          { name: "Z", req: 1000, dia: 16, spacing: 150, barLengthAxis: "L" }
        ]
      }).shortDirectionLayout
    }));
  assert.equal(sandbox.SahroudSteelFoundationRebarTestResult.checks, 118);
});

test("SAHROUD STEEL V3 foundation support coordinates come from exact frame bases", () => {
  const root = path.resolve(__dirname);
  const sandbox = {};
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const file of ["engine-geometry.js", "geometry-self-test.js"]) {
    const source = fs.readFileSync(path.join(root, file), "utf8");
    new vm.Script(source, { filename: file });
    vm.runInContext(source, sandbox, { filename: file, timeout: 5000 });
  }
  const result = sandbox.SahroudSteelGeometryTests?.run();
  assert.equal(result?.passed, true, JSON.stringify(result));
  for (const item of result.tests) assert.equal(item.supports, 14);
});
