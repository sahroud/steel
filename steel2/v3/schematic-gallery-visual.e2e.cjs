"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { chromium } = require("playwright");

test("schematic gallery renders visible, unclipped drawings on desktop and mobile", async () => {
  const server = spawn("python3", ["-m", "http.server", "8767", "--bind", "127.0.0.1"], {
    cwd: process.cwd(), stdio: "ignore"
  });
  let browser;
  try {
    let ready = false;
    for (let i = 0; i < 40; i++) {
      try {
        const response = await fetch("http://127.0.0.1:8767/steel2/v3/index.html");
        if (response.ok) { ready = true; break; }
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    assert.equal(ready, true, "static test server did not start");
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.goto("http://127.0.0.1:8767/steel2/v3/index.html", { waitUntil: "load" });
    await page.evaluate(() => {
      const fixture = {
        gradeBeamWidth: 0.5, gradeBeamHeight: 0.6, gradeBeamCover: 40,
        gradeBeamStirrupDia: 10, gradeBeamTopBars: 3, gradeBeamTopBarDia: 14,
        gradeBeamBottomBars: 3, gradeBeamBottomBarDia: 14,
        footingWidth: 1.5, footingLength: 1.8,
        footingSideCoverB: 75, footingSideCoverL: 75,
        footingBarDiaX: 16, footingBarSpacingX: 150,
        footingBarDiaZ: 16, footingBarSpacingZ: 150,
        footingThickness: 0.8, footingRebarCover: 75,
        footingLayerClearGap: 50, footingTopCover: 50,
        footingBottomLayerAxis: "X", columnWidthX: 0.3, columnWidthZ: 0.3
      };
      for (const [name, value] of Object.entries(fixture)) {
        const field = document.querySelector('[name="' + name + '"], #' + name);
        if (!field) throw new Error("visual fixture input missing: " + name);
        field.value = String(value);
        field.dispatchEvent(new Event("input", { bubbles: true }));
        field.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
    for (const viewport of [{ width: 1365, height: 900 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport);
      for (let slide = 0; slide < 4; slide++) {
        if (slide > 0) await page.locator("#schematicNext").click();
        await page.waitForTimeout(80);
        const result = await page.evaluate(() => {
          const active = document.querySelector("[data-gallery-slide].active");
          const svg = active?.querySelector("svg");
          if (!svg) return { error: "active slide has no SVG" };
          const vb = svg.viewBox.baseVal;
          const rootBox = svg.getBBox();
          const texts = [...svg.querySelectorAll("text")].map(node => {
            const b = node.getBBox();
            return { text: node.textContent, x: b.x, y: b.y, right: b.x+b.width, bottom: b.y+b.height, width: b.width, height: b.height };
          });
          const rect = svg.getBoundingClientRect();
          return {
            slide: active.dataset.gallerySlide, svgWidth: rect.width, svgHeight: rect.height,
            viewBox: { width: vb.width, height: vb.height },
            rootBox: { x: rootBox.x, y: rootBox.y, width: rootBox.width, height: rootBox.height },
            childCount: svg.childElementCount, texts,
            documentWidth: document.documentElement.scrollWidth,
            viewportWidth: document.documentElement.clientWidth
          };
        });
        assert.equal(result.error, undefined, result.error);
        assert.equal(result.slide, String(slide), "gallery navigation selected the wrong slide");
        assert.ok(result.svgWidth > 100 && result.svgHeight > 80, `slide ${slide} SVG is not visibly sized at ${viewport.width}px`);
        assert.ok(result.childCount >= 3, `slide ${slide} contains too little drawing content`);
        assert.ok(result.rootBox.width > 0 && result.rootBox.height > 0, `slide ${slide} has an empty SVG drawing`);
        assert.ok(result.documentWidth <= result.viewportWidth + 1, `horizontal page overflow at ${viewport.width}px: ${result.documentWidth}px`);
        for (const item of result.texts) {
          assert.ok(item.width > 0 && item.height > 0, `text has no rendered bounds: ${item.text}`);
          assert.ok(item.x >= -1 && item.y >= -1, `text starts outside SVG: ${item.text}`);
          assert.ok(item.right <= result.viewBox.width + 2, `text is clipped on right: ${item.text} (right=${item.right})`);
          assert.ok(item.bottom <= result.viewBox.height + 2, `text is clipped at bottom: ${item.text} (bottom=${item.bottom})`);
        }
      }
      await page.locator("#schematicNext").click();
    }
    assert.deepEqual(pageErrors, [], "browser runtime raised JavaScript errors during visual checks");
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
});
