"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "../js/loads.js"), "utf8");

function loadApi() {
  const window = {};
  const document = { addEventListener() {}, getElementById() { return null; } };
  vm.runInNewContext(source, { window, document, console });
  return window.SteelLoads;
}

test("accepts only nonzero nonnegative preliminary gravity coefficient rows", () => {
  const api = loadApi();
  const valid = [
    { dead: 1.4, live: 0, snow: 0, classification: "preliminary-gravity-only", status: "not-code-verified", includesWind: false, includesSeismic: false, liveLoadKind: "Lr" },
    { dead: 1.2, live: 1.6, snow: 0.5, classification: "preliminary-gravity-only", status: "not-code-verified", includesWind: false, includesSeismic: false, liveLoadKind: "Lr" },
    { dead: 1.2, live: 0.5, snow: 1.6, classification: "preliminary-gravity-only", status: "not-code-verified", includesWind: false, includesSeismic: false, liveLoadKind: "Lr" }
  ];
  assert.equal(api.validateCombinationRows(valid), "");
});

test("rejects an all-zero combination", () => {
  const api = loadApi();
  const rows = [
    { dead: 0, live: 0, snow: 0, classification: "preliminary-gravity-only", status: "not-code-verified", includesWind: false, includesSeismic: false, liveLoadKind: "Lr" },
    { dead: 1.2, live: 1.6, snow: 0.5, classification: "preliminary-gravity-only", status: "not-code-verified", includesWind: false, includesSeismic: false, liveLoadKind: "Lr" },
    { dead: 1.2, live: 0.5, snow: 1.6, classification: "preliminary-gravity-only", status: "not-code-verified", includesWind: false, includesSeismic: false, liveLoadKind: "Lr" }
  ];
  assert.match(api.validateCombinationRows(rows), /همه ضرایب صفر/);
});

test("rejects attempts to promote an unverified draft or claim wind/seismic coverage", () => {
  const api = loadApi();
  const rows = [
    { dead: 1.4, live: 0, snow: 0, classification: "ULS", status: "verified", includesWind: true, includesSeismic: true, liveLoadKind: "Lr" },
    { dead: 1.2, live: 1.6, snow: 0.5, classification: "preliminary-gravity-only", status: "not-code-verified", includesWind: false, includesSeismic: false, liveLoadKind: "Lr" },
    { dead: 1.2, live: 0.5, snow: 1.6, classification: "preliminary-gravity-only", status: "not-code-verified", includesWind: false, includesSeismic: false, liveLoadKind: "Lr" }
  ];
  assert.match(api.validateCombinationRows(rows), /نباید بدون بازبینی مستند/);
});

test("rejects negative or non-finite coefficients and incomplete lists", () => {
  const api = loadApi();
  const base = [
    { dead: 1.4, live: 0, snow: 0, classification: "preliminary-gravity-only", status: "not-code-verified", includesWind: false, includesSeismic: false, liveLoadKind: "Lr" },
    { dead: 1.2, live: 1.6, snow: 0.5, classification: "preliminary-gravity-only", status: "not-code-verified", includesWind: false, includesSeismic: false, liveLoadKind: "Lr" },
    { dead: 1.2, live: 0.5, snow: 1.6, classification: "preliminary-gravity-only", status: "not-code-verified", includesWind: false, includesSeismic: false, liveLoadKind: "Lr" }
  ];
  assert.match(api.validateCombinationRows(base.slice(0, 2)), /ناقص یا نامعتبر/);
  const negative = base.map(row => ({ ...row }));
  negative[1].live = -0.1;
  assert.match(api.validateCombinationRows(negative), /غیرمنفی/);
  const nonFinite = base.map(row => ({ ...row }));
  nonFinite[1].snow = Number.NaN;
  assert.match(api.validateCombinationRows(nonFinite), /غیرمنفی/);
});
