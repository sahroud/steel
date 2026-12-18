"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "foundation-screen.js"), "utf8");

test("footing flexure button reports demand only and never emits ABA-derived As or capacity",()=>{
  assert.ok(source.includes("فقط تقاضای خمشی پی محاسبه شد"));
  assert.ok(source.includes("As موردنیاز را فقط پس از طراحی معتبر"));
  assert.ok(!source.includes("SahroudSteelFoundationFlexure.design({Mu:MuX,d,h,fc,fy})"));
  assert.ok(!source.includes("SahroudSteelFoundationFlexure.design({Mu:MuZ,d,h,fc,fy})"));
  assert.ok(!source.includes("fieldX.value=String(asX)"));
  assert.ok(source.includes("موتور مقاومت خمشی قدیمی مبتنی بر آبا غیرفعال است"));
});
test("one-way shear uses provided bar diameter and spacing, never required flexural As, for concrete shear strength", () => {
  assert.ok(source.includes("const providedAsX=Math.PI*diaX*diaX*250/spacingX"));
  assert.ok(source.includes("const providedAsZ=Math.PI*diaZ*diaZ*250/spacingZ"));
  assert.ok(source.includes("AsX:providedAsX,AsZ:providedAsZ,B,L"));
  assert.ok(!source.includes("AsX:value(\"footingAsReqX\"),AsZ:value(\"footingAsReqZ\")"));
});
