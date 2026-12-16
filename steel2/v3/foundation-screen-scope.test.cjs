"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "foundation-screen.js"), "utf8");

test("unvalidated punching relation 3-10 is not promoted into footing flexural minimum steel", () => {
  assert.ok(source.includes("Do not feed the unvalidated punching analogy relation 3-10"));
  assert.ok(source.includes("SahroudSteelFoundationFlexure.design({Mu:MuX,d,h,fc,fy})"));
  assert.ok(source.includes("SahroudSteelFoundationFlexure.design({Mu:MuZ,d,h,fc,fy})"));
  assert.ok(!source.includes("AsMinOverride=punchingForMinimum.AsMinRelation3_10"));
  assert.ok(source.includes("رابطه ۳-۱۰ ویژه پانچ به دلیل تأیید نشدن تعمیم روش پانچ"));
});

test("one-way shear uses provided bar diameter and spacing, never required flexural As, for concrete shear strength", () => {
  assert.ok(source.includes("const providedAsX=Math.PI*diaX*diaX*250/spacingX"));
  assert.ok(source.includes("const providedAsZ=Math.PI*diaZ*diaZ*250/spacingZ"));
  assert.ok(source.includes("AsX:providedAsX,AsZ:providedAsZ,B,L"));
  assert.ok(!source.includes("AsX:value(\"footingAsReqX\"),AsZ:value(\"footingAsReqZ\")"));
});
