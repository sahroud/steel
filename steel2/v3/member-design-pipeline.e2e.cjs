"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { spawn } = require("node:child_process");
const { chromium } = require("playwright");

test("browser pipeline: real geometry -> analyzed combination -> six-action demand -> fail-closed readiness report", async () => {
  const server = spawn("python3", ["-m", "http.server", "8766", "--bind", "127.0.0.1"], {
    cwd: process.cwd(), stdio: "ignore"
  });
  let browser;
  try {
    let ready = false;
    for (let i = 0; i < 40; i++) {
      try { const response = await fetch("http://127.0.0.1:8766/steel2/v3/index.html"); if (response.ok) { ready = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    assert.equal(ready, true, "static test server did not start");
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.goto("http://127.0.0.1:8766/steel2/v3/index.html", { waitUntil: "load" });
    // The analysis controls live on the final results step; navigate as a user would.
    await page.locator('[data-step="results"]').click();

    const setup = await page.evaluate(() => {
      if (!window.SahroudSteelSections || !window.SahroudSteelCombinations ||
          !window.SahroudMemberDemand3D || !window.SahroudMemberDesignReadiness ||
          !window.SahroudMemberStabilityInput || !window.SahroudCandidateBracingApproval)
        throw new Error("pipeline module missing");
      // Explicit synthetic inputs copied from the load-generator self-test.
      // These are software fixtures only, never project or engineering design values.
      const loadFixture = {
        deadLoad: 0.35, liveLoad: 0.6, snowLoad: 1.2, snowRegion: 6,
        snowImportance: 1, snowExposure: 0.9, snowThermal: 1,
        roofSurface: "nonSlippery", roofSlope: 20,
        windwardWallNet: 0.8, leewardWallNet: 0.35,
        windwardRoofNet: -0.9, leewardRoofNet: -0.55,
        windwardEndWallNet: 0.75, leewardEndWallNet: -0.25
      };
      for (const [name, value] of Object.entries(loadFixture)) {
        const input = document.querySelector('[name="' + name + '"]');
        if (!input) throw new Error("pipeline fixture input missing: " + name);
        input.value = String(value);
      }
      // The isolated pipeline model excludes longitudinal purlin cantilevers;
      // their restraint/detailing is outside this synthetic downstream-plumbing test.
      const endOverhang = document.querySelector('[name="endOverhang"]');
      if (!endOverhang) throw new Error("pipeline fixture geometry input missing: endOverhang");
      endOverhang.value = "0";
      const catalog = window.SahroudSteelSections.template();
      // Synthetic, explicitly non-IPE fixture: exercise the analysis/data path
      // without bypassing the production gate for unverified IPE catalogue rows.
      // Values below are software test data only, not a real section or design input.
      Object.keys(catalog.groups).forEach(group => Object.assign(catalog.groups[group], {
        profile: "SYNTHETIC-TEST-SECTION",
        A_cm2: 60, Iy_cm4: 12000, Iz_cm4: 1800, J_cm4: 35,
        Wel_y_cm3: 400, Wel_z_cm3: 120, Wpl_y_cm3: 450, Wpl_z_cm3: 140,
        mass_kg_m: 47.1, Iw_mm6_x1e6: 150000,
        geometryType: "synthetic-rolled-I",
        geometryDimensionsMm: { h: 600, b: 220, tw: 12, tf: 20 },
        sectionRollDeg: 0, orientationVerified: true,
        orientationSource: "synthetic-browser-test-fixture-only",
        source: "synthetic-test-data", sourceRevision: "fixture-1",
        sourceUrl: "https://example.invalid/synthetic-test-section"
      }));
      document.querySelector("#sectionCatalogInput").value = JSON.stringify(catalog);
      const combos = {
        combinations: [{
          id: "PIPELINE-TEST-UNVERIFIED",
          label: "ترکیب آزمایشی صرفاً برای آزمون اتصال نرم‌افزار",
          classification: "SLS",
          factors: { DEAD_ROOF: 1 },
          reference: {},
          review: { status: "pending", reviewer: "", reviewedAt: "" }
        }]
      };
      document.querySelector("#loadCombinationsInput").value = JSON.stringify(combos);
      return { groups: Object.keys(catalog.groups), profile: catalog.groups[Object.keys(catalog.groups)[0]]?.profile };
    });
    assert.ok(setup.groups.length > 0, "section catalog fixture has no groups");
    assert.equal(setup.profile, "SYNTHETIC-TEST-SECTION");

    // The application attaches the approval payload inside buildProjectGeometry().
    // Populate that exact UI field for this synthetic fixture; do not wrap the
    // lower-level geometry builder, otherwise the application would attach a
    // second (blank) payload and correctly reset every candidate to unapproved.
    // This source is test-only and never represents engineering approval.
    await page.evaluate(() => {
      const project = window.SahroudSteelV3Model || (() => {
        const inputs = {};
        document.querySelectorAll("form [name]").forEach(el => { inputs[el.name] = el.value; });
        return { inputs };
      })();
      const generated = window.SahroudSteelGeometry.build(project);
      const approval = window.SahroudCandidateBracingApproval.createTemplate(generated.model);
      Object.keys(approval.members).forEach(id => {
        approval.members[id] = {
          approved: true,
          source: "synthetic-browser-test-fixture-only; not an engineering approval"
        };
      });
      const field = document.querySelector('[name="candidateBracingApprovalInput"]');
      if (!field) throw new Error("candidate bracing approval fixture input missing");
      field.value = JSON.stringify(approval);
    });

    await page.locator("#loadCombinationAnalyzeBtn").click();
    await page.waitForFunction(() => !!document.querySelector("#loadCombinationAnalysisResult")?.textContent?.trim());
    const combinationMessage = await page.locator("#loadCombinationAnalysisResult").textContent();
    await page.waitForFunction(() => Array.isArray(window.SahroudSteelV3CombinationResults) || window.SahroudSteelV3CombinationResults === null);
    const combinationState = await page.evaluate(() => ({
      resultsExist: Array.isArray(window.SahroudSteelV3CombinationResults),
      count: window.SahroudSteelV3CombinationResults?.length || 0,
      success: window.SahroudSteelV3CombinationResults?.every(x => x.success === true) || false,
      status: window.SahroudSteelV3CombinationResults?.[0]?.combinationStatus,
      modelMembers: window.SahroudSteelV3CombinationResults?.[0]?.combinationModel?.members?.length || 0,
      equilibrium: window.SahroudSteelV3CombinationResults?.[0]?.equilibrium?.ok === true
    }));
    assert.ok(combinationState.resultsExist, `combination analysis did not produce results: ${combinationMessage}`);
    assert.equal(combinationState.count, 1, "one actual analyzed combination result expected");
    assert.equal(combinationState.success, true, "combination solver did not succeed");
    assert.equal(combinationState.status, "UNVERIFIED", "test combination must remain explicitly unverified");
    assert.ok(combinationState.modelMembers > 0, "analyzed combination model has no members");
    assert.equal(combinationState.equilibrium, true, "solver equilibrium check failed");

    await page.locator("#memberStabilityTemplateBtn").click();
    await page.waitForFunction(() => {
      try { return JSON.parse(document.querySelector("#memberStabilityInput").value).schema === "SAHROUD-V3-MEMBER-STABILITY-1.1"; }
      catch { return false; }
    });
    await page.locator("#memberDemandRecoverBtn").click();
    await page.waitForFunction(() => !!window.SahroudSteelV3MemberReadiness);
    const report = await page.evaluate(() => {
      const demand = window.SahroudSteelV3MemberDemand;
      const readiness = window.SahroudSteelV3MemberReadiness;
      const sample = demand?.members?.[0];
      return {
        demandSuccess: demand?.success === true,
        demandCaseCount: demand?.caseCount,
        demandMemberCount: demand?.memberCount,
        demandComponents: sample ? Object.keys(sample.components || {}).sort() : [],
        candidateCount: sample?.candidates?.length || 0,
        readinessSuccess: readiness?.success === true,
        complete: readiness?.complete,
        designComplete: readiness?.designComplete,
        inputIncompleteCount: readiness?.inputIncompleteCount,
        designAssessableCount: readiness?.designAssessableCount,
        designNotAssessableCount: readiness?.designNotAssessableCount,
        rowCount: readiness?.rows?.length || 0,
        memberIds: readiness?.rows?.map(row => row.memberId) || [],
        allRowsBlocked: readiness?.rows?.every(row => row.inputStatus === "INCOMPLETE" && row.designStatus === "NOT_ASSESSABLE") || false,
        missingStabilityReported: readiness?.rows?.some(row => row.issues.some(issue => issue.includes("پایداری"))) || false,
        reportText: document.querySelector("#memberDemandResult")?.textContent || ""
      };
    });
    assert.equal(report.demandSuccess, true, "six-action demand package was not created");
    assert.equal(report.demandCaseCount, 1, "demand package lost combination identity");
    assert.ok(report.demandMemberCount > 0, "demand package contains no members");
    assert.deepEqual(report.demandComponents, ["My", "Mz", "N", "T", "Vy", "Vz"]);
    assert.ok(report.candidateCount > 0, "no simultaneous six-component demand vectors were recovered");
    assert.equal(report.readinessSuccess, true, "readiness audit did not return a report");
    assert.equal(report.complete, false, "incomplete fixture must not be reported input-complete");
    assert.equal(report.designComplete, false, "pipeline must never claim a completed code design");
    assert.equal(report.designAssessableCount, 0, "no code-capacity engine is connected");
    assert.equal(report.designNotAssessableCount, report.rowCount);
    assert.equal(report.inputIncompleteCount, report.rowCount);
    assert.equal(report.allRowsBlocked, true, "missing verified orientation/stability must block every fixture member");
    assert.equal(report.missingStabilityReported, true, "stability gaps were not propagated into the audit");
    assert.match(report.reportText, /طراحی ظرفیت مسدود/);
    const generatedReport = await page.evaluate(() => {
      if (!window.SahroudMemberReadinessReport?.buildReport)
        throw new Error("member readiness report module was not loaded");
      return window.SahroudMemberReadinessReport.buildReport(
        window.SahroudSteelV3MemberReadiness,
        { name: "Synthetic browser test project" }
      );
    });
    assert.match(generatedReport, /Synthetic browser test project/);
    assert.match(generatedReport, /NOT_ASSESSABLE/);
    assert.match(generatedReport, /هیچ مقاومت، نسبت بهره‌برداری یا کنترل ظرفیت آیین‌نامه‌ای محاسبه نشده است/);
    for (const memberId of report.memberIds) assert.ok(generatedReport.includes(memberId), `report omitted member ${memberId}`);
    const liveProjectName = await page.locator('[name="projectName"]').inputValue();
    const downloadPromise = page.waitForEvent("download");
    await page.locator("#memberReadinessReportDownload").click();
    const download = await downloadPromise;
    assert.equal(download.suggestedFilename(), "sahroud-member-readiness-report.html");
    // Exercise the actual print button and its document payload without opening
    // a native print dialog in headless CI. The stub records what the handler
    // writes to the print window and confirms print() is invoked.
    await page.evaluate(() => {
      window.__printCapture = { opened: false, html: "", printed: false, focused: false };
      window.open = () => {
        window.__printCapture.opened = true;
        return {
          document: {
            open() {},
            write(html) { window.__printCapture.html = String(html); },
            close() {}
          },
          focus() { window.__printCapture.focused = true; },
          print() { window.__printCapture.printed = true; }
        };
      };
    });
    await page.locator("#memberReadinessReportPrint").click();
    const printCapture = await page.evaluate(() => window.__printCapture);
    assert.equal(printCapture.opened, true, "print handler did not open a print document");
    assert.equal(printCapture.focused, true, "print document was not focused");
    assert.equal(printCapture.printed, true, "print() was not invoked");
    assert.ok(printCapture.html.includes(liveProjectName), "print report must use the current project name from the live form");
    assert.match(printCapture.html, /NOT_ASSESSABLE/);
    assert.match(printCapture.html, /هیچ مقاومت، نسبت بهره‌برداری یا کنترل ظرفیت آیین‌نامه‌ای محاسبه نشده است/);
    const auditDownloadPromise = page.waitForEvent("download");
    await page.locator("#projectAuditBtn").click();
    const auditDownload = await auditDownloadPromise;
    assert.equal(auditDownload.suggestedFilename(), "sahroud-steel-input-audit.txt");
    const auditDownloadPath = await auditDownload.path();
    assert.ok(auditDownloadPath, "audit report download did not produce a readable file");
    const auditFileContent = fs.readFileSync(auditDownloadPath, "utf8");
    assert.match(auditFileContent, /گزارش ممیزی ورودی و دامنه طراحی SAHROUD STEEL V3/);
    assert.match(auditFileContent, /این گزارش ممیزی ورودی و دامنه نرم‌افزار است؛ محاسبه، طراحی یا تأیید ایمنی سازه محسوب نمی‌شود/);
    assert.ok((await page.locator("#projectAuditResult").textContent()).includes("گزارش ممیزی ورودی"));
    assert.deepEqual(pageErrors, [], "browser runtime raised JavaScript errors");
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
});
