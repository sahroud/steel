"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function loadLoads() {
  const sandbox = {
    document: { getElementById: () => null, addEventListener: () => {} },
    window: {}
  };
  vm.runInNewContext(fs.readFileSync(require.resolve("../js/loads.js"), "utf8"), sandbox);
  return sandbox.window.SteelLoads;
}

test("load combinations remain factor inputs rather than verified analysis cases", () => {
  const loads = loadLoads();
  const combos = loads.getData().combinations;
  assert.equal(combos.length, 3);
  for (const combo of combos) {
    assert.ok(Number.isFinite(combo.dead));
    assert.ok(Number.isFinite(combo.live));
    assert.ok(Number.isFinite(combo.snow));
    assert.deepEqual(Object.keys(combo).sort(), ["dead", "live", "name", "snow"]);
    assert.equal(Object.hasOwn(combo, "status"), false);
    assert.equal(Object.hasOwn(combo, "classification"), false);
    assert.equal(Object.hasOwn(combo, "includesWind"), false);
    assert.equal(Object.hasOwn(combo, "includesSeismic"), false);
  }
});

test("imported legacy factors do not gain an unverified code-status claim", () => {
  const loads = loadLoads();
  loads.setData({ combinations: [{ name: "legacy", dead: 1.4, live: 0, snow: 0 }] });
  const combo = loads.getData().combinations[0];
  assert.deepEqual(
    { dead: combo.dead, live: combo.live, snow: combo.snow },
    { dead: 1.4, live: 0, snow: 0 }
  );
  assert.equal(Object.hasOwn(combo, "status"), false);
  assert.equal(Object.hasOwn(combo, "classification"), false);
});
