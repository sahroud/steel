"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function loadDatabase() {
  const sandbox = {
    document: {
      readyState: "loading",
      getElementById: () => null,
      querySelector: () => null,
      addEventListener: () => {}
    },
    window: {
      SteelLoads: { getData: () => ({ climate: { city: "shahroud" } }) }
    },
    Date
  };
  vm.runInNewContext(fs.readFileSync(require.resolve("../js/climate-database.js"), "utf8"), sandbox);
  return sandbox.window.SteelClimateDB;
}

test("Shahroud is the seeded climate default with explicit preliminary source status", () => {
  const database = loadDatabase();
  const data = database.getData();
  const shahroud = data.records.shahroud;
  assert.equal(data.schema, "sahroud-steel-climate-db");
  assert.equal(shahroud.name, "شاهرود");
  assert.equal(shahroud.basicWind, 90);
  assert.equal(shahroud.basicWindPressure, 0.383);
  assert.equal(shahroud.groundSnow, 1.0);
  assert.equal(shahroud.snowRegion, 3);
  assert.match(shahroud.status, /نیازمند کنترل مستقل/);
  assert.ok(shahroud.source.includes("۱۳۹۸"));
});

test("cities without verified values remain explicitly unpopulated", () => {
  const database = loadDatabase();
  const data = database.getData();
  assert.equal(data.records.semnan.basicWind, null);
  assert.equal(data.records.semnan.groundSnow, null);
  assert.match(data.records.semnan.status, /نیازمند ورود/);
});

test("importing a climate database cannot overwrite the protected Shahroud reference record", () => {
  const database = loadDatabase();
  const data = database.getData();
  data.records.shahroud.basicWind = 12;
  data.records.shahroud.groundSnow = 99;
  database.setData(data);
  const restored = database.getData().records.shahroud;
  assert.equal(restored.basicWind, 90);
  assert.equal(restored.groundSnow, 1.0);
  assert.equal(restored.snowRegion, 3);
});
