"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");

const baseURL = process.env.SAHROUD_STEEL_BASE_URL || "http://127.0.0.1:4173";
let stage = "launch Chromium";
let requestedScripts = [];
let failedRequests = [];
let badResponses = [];
let consoleErrors = [];
let pageErrors = [];
const watchdog = setTimeout(() => {
  console.error("Browser round-trip exceeded 180 seconds at stage: " + stage);
  console.error("Scripts requested before stall: " + JSON.stringify(requestedScripts));
  console.error("Failed requests: " + JSON.stringify(failedRequests));
  console.error("Bad responses: " + JSON.stringify(badResponses));
  console.error("Console errors: " + JSON.stringify(consoleErrors));
  console.error("Page errors: " + JSON.stringify(pageErrors));
  process.exit(124);
}, 180000);

(async () => {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Debugger.enable");
  let debuggerPauseCaptured = false;
  cdp.on("Debugger.paused", event => {
    if (!debuggerPauseCaptured) {
      debuggerPauseCaptured = true;
      const frames = (event.callFrames || []).slice(0, 12).map(frame => ({
        functionName: frame.functionName,
        url: frame.url,
        lineNumber: frame.location?.lineNumber,
        columnNumber: frame.location?.columnNumber
      }));
      console.error("Chromium main-thread stack during document-load stall: " + JSON.stringify(frames));
    }
    cdp.send("Debugger.resume").catch(() => {});
  });
  page.setDefaultTimeout(15000);
  page.on("request", request => { if (/\.js(?:\?|$)/.test(request.url())) requestedScripts.push(request.url()); });
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => { if (message.type() === "error") consoleErrors.push(message.text()); });
  page.on("requestfailed", request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText || "unknown" }));
  page.on("response", response => { if (response.status() >= 400) badResponses.push({ url: response.url(), status: response.status() }); });

  try {
    stage = "load index.html";
    const response = await page.goto(baseURL, { waitUntil: "commit", timeout: 30000 });
    assert.ok(response && response.ok(), "index.html should load successfully");
    // Interrupt a potentially blocked parser/main thread and capture the executing script stack.
    setTimeout(() => cdp.send("Debugger.pause").catch(() => {}), 5000);
    // Wait on the document's observable readiness state rather than a load-event waiter.
    // If a blocking script prevents parsing from completing, capture the exact browser state.
    try {
      await page.waitForFunction(() => document.readyState !== "loading", null, { timeout: 30000 });
    } catch (error) {
      const diagnostics = await page.evaluate(() => ({
        readyState: document.readyState,
        title: document.title,
        bodyPresent: Boolean(document.body),
        scriptCount: document.scripts.length,
        scripts: [...document.scripts].map(s => ({ src: s.src || "[inline]", ready: s.readyState || null })),
        loadedResources: performance.getEntriesByType("resource").filter(r => /\.js(?:\?|$)/.test(r.name)).map(r => r.name).slice(-25)
      })).catch(e => ({ evaluateError: e.message }));
      throw new Error("HTML document did not finish parsing: " + JSON.stringify({ diagnostics, pageErrors, consoleErrors, failedRequests, badResponses, cause: error.message }));
    }
    try {
      await page.waitForFunction(() => Boolean(window.SteelProject && window.SahroudMemberEndConnectionUI), null, { timeout: 12000 });
    } catch (error) {
      const diagnostics = await page.evaluate(() => ({
        readyState: document.readyState,
        steelProject: typeof window.SteelProject,
        braceUI: typeof window.SahroudMemberEndConnectionUI,
        scripts: [...document.scripts].map(s => s.src).filter(Boolean),
        loaded: performance.getEntriesByType("resource").filter(r => /project.js|member-end-connection-ui.js/.test(r.name)).map(r => ({ name: r.name, duration: r.duration, transferSize: r.transferSize }))
      }));
      throw new Error("Application globals did not initialize: " + JSON.stringify({ diagnostics, pageErrors, consoleErrors, failedRequests, badResponses }));
    }

    stage = "build full shed model";
    // The stepwise workflow intentionally hides panels outside the active stage.
    // The full-model controls belong to the model/analysis stage (step 4).
    await page.evaluate(() => window.SahroudWorkflow?.goToStep(4));
    await page.locator("#shedLayoutPanel").waitFor({ state: "visible", timeout: 15000 });
    try {
      await page.locator("#btnBuildFullModel").waitFor({ state: "visible", timeout: 15000 });
    } catch (error) {
      const diagnostics = await page.evaluate(() => ({
        readyState: document.readyState,
        frameDrawing: Boolean(document.getElementById("frameDrawing")),
        drawingPanel: Boolean(document.getElementById("frameDrawing")?.closest(".panel")),
        shedLayoutPanel: Boolean(document.getElementById("shedLayoutPanel")),
        buildButton: Boolean(document.getElementById("btnBuildFullModel")),
        steelStructuralModel: typeof window.SteelStructuralModel,
        braceUI: typeof window.SahroudMemberEndConnectionUI
      }));
      throw new Error("Full-model UI did not initialize: " + JSON.stringify({ diagnostics, pageErrors, consoleErrors, failedRequests, badResponses, cause: error.message }));
    }
    await page.locator("#btnBuildFullModel").click();
    // Brace end-connection controls belong to the dedicated member/connections stage (step 5).
    // Building the model populates the selector; then navigate to its owning stage.
    await page.waitForFunction(() => {
      const select = document.getElementById("braceConnectionMember");
      return select && select.options.length > 1;
    }, null, { timeout: 30000 });
    await page.evaluate(() => window.SahroudWorkflow?.goToStep(5));
    // The smart panel organizer wraps this panel in <details>; its owning workflow
    // stage must expose the details before Playwright can interact with its controls.
    await page.waitForFunction(() => {
      const select = document.querySelector("#memberEndConnectionPanel #braceConnectionMember");
      return select && select.closest("details")?.open === true;
    }, null, { timeout: 10000 });
    try {
      await page.locator("#memberEndConnectionPanel #braceConnectionMember").waitFor({ state: "visible", timeout: 5000 });
    } catch (error) {
      const locatorCount = await page.locator("#braceConnectionMember").count();
      const diagnostics = await page.evaluate(() => {
        const select = document.getElementById("braceConnectionMember");
        const panel = select?.closest(".panel");
        const duplicateIdElements = Array.from(document.querySelectorAll('[id="braceConnectionMember"]')).map((node, index) => {
          const style = getComputedStyle(node);
          const rect = node.getBoundingClientRect();
          return {
            index, tag: node.tagName, parentPanelId: node.closest(".panel")?.id || null,
            hidden: node.hidden, disabled: node.disabled, display: style.display,
            visibility: style.visibility, width: rect.width, height: rect.height,
            connected: node.isConnected
          };
        });
        return {
          currentStep: window.SahroudWorkflow?.getCurrentStep(),
          duplicateIdCount: duplicateIdElements.length,
          duplicateIdElements,
          panelExists: Boolean(panel), panelId: panel?.id || null,
          panelTitle: panel?.querySelector(".panel-title h3")?.textContent || null,
          workflowStage: panel?.dataset.workflowStage || null,
          workflowManaged: panel?.classList.contains("workflow-managed") || false,
          panelHidden: panel?.hidden ?? null,
          containingDetailsOpen: select?.closest("details")?.open ?? null,
          parentTag: panel?.parentElement?.tagName || null,
          parentId: panel?.parentElement?.id || null,
          optionCount: select?.options.length || 0,
          selectHidden: select?.hidden ?? null,
          selectDisabled: select?.disabled ?? null,
          selectClass: select?.className || null,
          selectStyle: select ? {
            display: getComputedStyle(select).display,
            visibility: getComputedStyle(select).visibility,
            opacity: getComputedStyle(select).opacity,
            width: getComputedStyle(select).width,
            height: getComputedStyle(select).height,
            rect: (() => { const r = select.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; })()
          } : null,
          ancestorChain: select ? (() => {
            const chain=[]; let node=select;
            while(node && chain.length<8) {
              const style=getComputedStyle(node);
              const rect=node.getBoundingClientRect();
              chain.push({
                tag:node.tagName,id:node.id||null,className:typeof node.className==="string"?node.className:null,
                hidden:node.hidden,display:style.display,visibility:style.visibility,
                width:rect.width,height:rect.height
              });
              node=node.parentElement;
            }
            return chain;
          })() : []
        };
      });
      throw new Error("Brace connection panel remained hidden after stage navigation: " + JSON.stringify({ diagnostics, locatorCount, cause: error.message }));
    }

    stage = "select brace and edit I/J releases";
    const memberSelect = page.locator("#memberEndConnectionPanel #braceConnectionMember");
    assert.equal(await memberSelect.count(), 1, "the connection panel should contain exactly one brace selector");
    await page.waitForFunction(() => {
      const select = document.getElementById("braceConnectionMember");
      return select && select.options.length > 1;
    }, null, { timeout: 30000 });
    const braceId = await memberSelect.locator("option").nth(1).getAttribute("value");
    assert.ok(braceId, "a generated brace member should be selectable");
    await memberSelect.selectOption(braceId);

    await page.locator("#memberEndConnectionPanel #braceConnectionI").selectOption("pinned");
    await page.locator("#memberEndConnectionPanel #braceConnectionJ").selectOption("continuous");
    await page.waitForFunction(id => {
      const member = window.SteelStructuralModel?.model?.members?.find(item => String(item.id) === id);
      return member?.endReleases?.i?.join(",") === "rx,ry,rz";
    }, braceId, { timeout: 10000 });

    stage = "prepare a valid project for JSON export";
    const loadValidation = await page.evaluate(() => {
      const loads = window.SteelLoads.getData();
      loads.deadAreaBasis = "horizontal-projection";
      loads.liveAreaBasis = "horizontal-projection";
      loads.snowAreaBasis = "horizontal-projection";
      window.SteelLoads.setData(loads);
      return window.SteelLoads.validate();
    });
    assert.equal(loadValidation, "", "test project must provide explicit roof load-area bases before export");

    stage = "export project JSON";
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.locator("#btnSave").click()
    ]);
    const downloadPath = await download.path();
    assert.ok(downloadPath, "project JSON download should be created");
    const exported = JSON.parse(fs.readFileSync(downloadPath, "utf8"));
    assert.ok(exported.memberEndConnections.some(item =>
      item.memberId === braceId && item.i === "pinned" && item.j === "continuous"
    ), "exported JSON should preserve independent I/J selections");

    stage = "import JSON and verify autosave";
    const importPayload = Buffer.from(JSON.stringify({
      ...exported,
      projectName: "آزمون واقعی مرورگر",
      memberEndConnections: [{ memberId: braceId, i: "continuous", j: "pinned" }]
    }), "utf8");
    await page.locator("#projectFile").setInputFiles({
      name: "browser-round-trip.json",
      mimeType: "application/json",
      buffer: importPayload
    });
    // The project information panel may be collapsed while the workflow remains on step 5.
    // Import state must be verified independently of whether that input is currently visible.
    await page.locator("#projectName").waitFor({ state: "attached" });
    await page.waitForFunction(() => document.getElementById("projectName").value === "آزمون واقعی مرورگر");
    const restored = await page.evaluate(id => {
      const item = window.SahroudMemberEndConnectionUI.getData().find(x => x.memberId === id);
      const autosave = JSON.parse(localStorage.getItem("sahroudSteelProject.autosave.v3") || "null");
      return {
        item,
        autosaveItem: autosave?.memberEndConnections?.find(x => x.memberId === id)
      };
    }, braceId);
    assert.deepEqual(restored.item, { memberId: braceId, i: "continuous", j: "pinned" });
    assert.deepEqual(restored.autosaveItem, restored.item);

    stage = "reload and verify restored state";
    await page.reload({ waitUntil: "commit", timeout: 30000 });
    await page.waitForFunction(() => document.getElementById("projectName")?.value === "آزمون واقعی مرورگر");
    const afterReload = await page.evaluate(id =>
      window.SahroudMemberEndConnectionUI.getData().find(x => x.memberId === id) || null, braceId);
    assert.deepEqual(afterReload, { memberId: braceId, i: "continuous", j: "pinned" });
    assert.deepEqual(pageErrors, [], "browser should not emit uncaught page errors");
    stage = "completed";
    process.stdout.write("PASS: Chromium page load, shed build, brace I/J editing, JSON download/import, autosave and reload round-trip.\\n");
  } finally {
    clearTimeout(watchdog);
    await context.close();
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
