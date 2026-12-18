"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const { spawn } = require("node:child_process");
const { chromium } = require("playwright");

test("member stability editor writes, autosaves, reloads and restores project JSON", async () => {
  const server = spawn("python3", ["-m", "http.server", "8765", "--bind", "127.0.0.1"], {
    cwd: process.cwd(), stdio: "ignore"
  });
  let browser;
  try {
    let ready = false;
    for (let i = 0; i < 40; i++) {
      try { const r = await fetch("http://127.0.0.1:8765/steel2/v3/index.html"); if (r.ok) { ready = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    assert.equal(ready, true, "static test server did not start");
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ acceptDownloads: true });
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.goto("http://127.0.0.1:8765/steel2/v3/index.html", { waitUntil: "load" });

    const boot = await page.evaluate(() => {
      const area = document.querySelector("#memberStabilityInput");
      const section = area?.closest(".page");
      document.querySelectorAll(".page").forEach(el => el.classList.toggle("active", el === section));
      window.SahroudMemberStabilityUI?.render();
      return { ui: typeof window.SahroudMemberStabilityUI, page: section?.dataset.page };
    });
    assert.equal(boot.ui, "object", "graphical editor script did not initialize");
    assert.equal(boot.page, "results", "stability input is not inside the results page");
    await page.locator("#memberStabilityTemplateBtn").evaluate(el => el.click());
    await page.waitForFunction(() => {
      const raw = document.querySelector("#memberStabilityInput")?.value || "{}";
      try { const p = JSON.parse(raw); return p.schema === "SAHROUD-V3-MEMBER-STABILITY-1.1" && Object.keys(p.members || {}).length > 0; }
      catch { return false; }
    });
    await page.evaluate(() => window.SahroudMemberStabilityUI?.render());
    const editorState = await page.evaluate(() => {
      const host = document.querySelector("#memberStabilityGraphicalEditor");
      const page = host?.closest(".page");
      return { exists: !!host, page: page?.dataset.page, pageActive: page?.classList.contains("active"), display: host ? getComputedStyle(host).display : null, visibility: host ? getComputedStyle(host).visibility : null, rectCount: host?.getClientRects().length ?? 0, text: host?.innerText?.slice(0,160) ?? null, parentTag: host?.parentElement?.tagName, parentClass: host?.parentElement?.className };
    });
    console.log("STABILITY_EDITOR_STATE " + JSON.stringify(editorState));
    assert.equal(editorState.exists, true, "graphical editor container was not created");
    assert.equal(editorState.page, "results", "graphical editor was attached outside results page");
    assert.equal(editorState.pageActive, true, "results page is not active");
    assert.notEqual(editorState.display, "none", "graphical editor is display:none");
    assert.ok(editorState.rectCount > 0, "graphical editor has no rendered layout box");

    const firstMember = await page.locator("#memberStabilityGraphicalEditor .stability-editor-toolbar select").first().inputValue();
    assert.ok(firstMember, "no model member was selected");
    const applicability = page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "آیا این کنترل قابل اعمال است؟" }).locator("select");
    await applicability.selectOption("true");
    const applicabilityFocusRetained = await page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "آیا این کنترل قابل اعمال است؟" }).locator("select").evaluate(el => el === document.activeElement);
    assert.equal(applicabilityFocusRetained, true, "changing applicability must reveal its fields without losing keyboard focus");
    const effectiveLength = page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "طول مؤثر محور Y (m)" }).locator("input");
    await effectiveLength.fill("6.4");
    await effectiveLength.dispatchEvent("change");
    const kFactor = page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "ضریب طول مؤثر K محور Y" }).locator("input");
    await kFactor.fill("1.0");
    await kFactor.dispatchEvent("change");
    const focusRetained = await kFactor.evaluate(el => document.activeElement === el);
    assert.equal(focusRetained, true, "editing a stability field must not rebuild the editor and steal focus");
    const modeSelectForRoundTrip = page.locator("#memberStabilityGraphicalEditor .stability-editor-toolbar select").nth(1);
    await modeSelectForRoundTrip.selectOption("lateralTorsional");
    await modeSelectForRoundTrip.selectOption("compression");
    const switchedBackValue = await page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "طول مؤثر محور Y (m)" }).locator("input").inputValue();
    assert.equal(switchedBackValue, "6.4", "switching editor modes must show the latest persisted field value");
    const startY = page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "شرط ابتدا محور Y" }).locator("select");
    await startY.selectOption("partially-restrained");
    const semiRigidStiffness = page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "سختی دورانی/انتقالی شرط نیمه‌گیردار" }).locator("input");
    assert.equal(await semiRigidStiffness.count(), 1, "semi-rigid end selection must expose stiffness input");
    await semiRigidStiffness.fill("1250");
    await semiRigidStiffness.dispatchEvent("change");
    await page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "واحد سختی" }).locator("input").first().fill("kN.m/rad");
    await page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "جزئیات اتصال نیمه‌گیردار" }).locator("textarea").fill("Approved semi-rigid end-plate detail D-05");
    await page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "مرجع شرط ابتدا محور Y" }).locator("textarea").fill("Approved calculation and connection drawing D-05");

    const modeSelect = page.locator("#memberStabilityGraphicalEditor .stability-editor-toolbar select").nth(1);
    await modeSelect.selectOption("lateralTorsional");
    const ltbApplicability = page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "آیا این کنترل قابل اعمال است؟" }).locator("select");
    await ltbApplicability.selectOption("true");
    const modeState = await page.evaluate(() => ({ mode: document.querySelectorAll("#memberStabilityGraphicalEditor .stability-editor-toolbar select")[1]?.value, buttons: [...document.querySelectorAll("#memberStabilityGraphicalEditor button")].map(b => b.textContent.trim()), body: document.querySelector("#memberStabilityEditorFields")?.innerText?.slice(0,400) }));
    console.log("STABILITY_MODE_STATE " + JSON.stringify(modeState));
    assert.equal(modeState.mode, "lateralTorsional", "mode selector did not retain lateral-torsional selection");
    assert.ok(modeState.buttons.includes("افزودن نقطه مهار"), "restraint point add control was not rendered");
    await page.locator("#memberStabilityGraphicalEditor button").filter({ hasText: "افزودن نقطه مهار" }).evaluate(el => el.click());
    const direction = page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "راستا" }).locator("select");
    const directionLabels = await direction.locator("option").allTextContents();
    assert.ok(directionLabels.includes("جانبی") && directionLabels.includes("پیچشی"), "restraint direction options must have readable Persian labels");
    await direction.selectOption("lateral");
    const restraintType = page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "نوع مهار" }).locator("select");
    const restraintLabels = await restraintType.locator("option").allTextContents();
    assert.ok(restraintLabels.includes("پیوسته") && restraintLabels.includes("گسسته"), "restraint type options must have readable Persian labels");
    await page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "ایستگاه (m)" }).locator("input").fill("3");
    await page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "ایستگاه (m)" }).locator("input").dispatchEvent("change");
    await page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "سختی" }).locator('input[type="number"]').fill("1500");
    await page.locator("#memberStabilityGraphicalEditor label").filter({ hasText: "سختی" }).locator('input[type="number"]').dispatchEvent("change");
    await page.waitForTimeout(700);
    const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem("sahroudSteel.v3.project") || "{}"));
    assert.ok(persisted.inputs?.memberStabilityInput, "autosave did not include stability JSON");
    const savedPayload = JSON.parse(persisted.inputs.memberStabilityInput);
    assert.equal(savedPayload.members[firstMember].compression.applicable, true);
    assert.equal(savedPayload.members[firstMember].compression.effectiveLengthY_m, 6.4);
    assert.equal(savedPayload.members[firstMember].compression.effectiveLengthFactorY, 1);
    assert.equal(savedPayload.members[firstMember].compression.endConditions.y.start.restraintType, "partially-restrained");
    assert.equal(savedPayload.members[firstMember].compression.endConditions.y.start.stiffnessValue, 1250);
    assert.equal(savedPayload.members[firstMember].compression.endConditions.y.start.stiffnessUnit, "kN.m/rad");
    assert.equal(savedPayload.members[firstMember].lateralTorsional.applicable, true);
    assert.equal(savedPayload.members[firstMember].lateralTorsional.restraintPoints[0].direction, "lateral");
    assert.equal(savedPayload.members[firstMember].lateralTorsional.restraintPoints[0].station_m, 3);
    assert.equal(savedPayload.members[firstMember].lateralTorsional.restraintPoints[0].stiffnessValue, 1500);

    await page.reload({ waitUntil: "load" });
    const afterReload = JSON.parse(await page.locator("#memberStabilityInput").inputValue());
    assert.equal(afterReload.members[firstMember].compression.effectiveLengthY_m, 6.4);
    assert.equal(afterReload.members[firstMember].compression.applicable, true);

    const downloadPromise = page.waitForEvent("download");
    await page.locator("#saveBtn").click();
    const download = await downloadPromise;
    const downloadPath = await download.path();
    assert.ok(downloadPath, "project JSON download was not created");
    const backup = JSON.parse(await fs.readFile(downloadPath, "utf8"));
    assert.equal(JSON.parse(backup.inputs.memberStabilityInput).members[firstMember].compression.effectiveLengthFactorY, 1);

    await page.evaluate(() => localStorage.removeItem("sahroudSteel.v3.project"));
    await page.reload({ waitUntil: "load" });
    await page.locator("#fileInput").setInputFiles(downloadPath);
    await page.waitForFunction(() => {
      try { return JSON.parse(document.querySelector("#memberStabilityInput").value).schema === "SAHROUD-V3-MEMBER-STABILITY-1.1"; }
      catch { return false; }
    });
    const restored = JSON.parse(await page.locator("#memberStabilityInput").inputValue());
    assert.equal(restored.members[firstMember].compression.effectiveLengthY_m, 6.4);
    assert.deepEqual(pageErrors, [], "browser runtime raised JavaScript errors");
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
});
