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
