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
    sandbox.SahroudSteelFoundationRebarTestResult?.error || "Self-test did not pass");
  assert.equal(sandbox.SahroudSteelFoundationRebarTestResult.checks, 100);
});
