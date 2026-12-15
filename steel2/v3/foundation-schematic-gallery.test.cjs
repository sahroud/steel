"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "schematic-gallery.js"), "utf8");

function boot(values = {}, { nameOnly = false } = {}) {
  const makeSvg = () => ({
    children: [],
    replaceChildren() { this.children = []; },
    appendChild(child) { this.children.push(child); }
  });
  const planSvg = makeSvg();
  const sectionSvg = makeSvg();
  const gradeSvg = makeSvg();
  const statusPlan = { textContent: "" };
  const statusSection = { textContent: "" };
  const slides = Array.from({ length: 4 }, () => ({
    classList: { toggle() {} },
    setAttribute() {}
  }));
  const viewport = {
    querySelectorAll() { return slides; },
    addEventListener() {}
  };
  const listeners = {};
  const fields = {};
  const field = name => {
    if (!Object.prototype.hasOwnProperty.call(values, name)) return null;
    if (!fields[name]) {
      fields[name] = {
        get value() { return String(values[name]); },
        set value(next) { values[name] = next; },
        addEventListener(event, callback) { listeners[name + ":" + event] = callback; }
      };
    }
    return fields[name];
  };
  const projectForm = { elements: { namedItem: field } };
  const elements = {
    schematicViewport: viewport,
    galleryFootingPlanPreview: planSvg,
    galleryFootingSectionPreview: sectionSvg,
    galleryGradeBeamPreview: gradeSvg,
    galleryFootingStatus: statusPlan,
    galleryFootingSectionStatus: statusSection,
    projectForm
  };
  const document = {
    getElementById(id) {
      if (Object.prototype.hasOwnProperty.call(elements, id)) return elements[id];
      if (!nameOnly) return field(id);
      return null;
    },
    querySelectorAll() { return []; },
    createElementNS(_ns, tag) {
      return {
        tagName: tag,
        attributes: {},
        textContent: "",
        setAttribute(name, value) { this.attributes[name] = String(value); }
      };
    }
  };
  vm.runInNewContext(source, { document });
  return { planSvg, sectionSvg, gradeSvg, statusPlan, statusSection, listeners };
}

test("shows clearly labeled educational footing schematics when project inputs are incomplete", () => {
  const result = boot();
  assert.ok(result.planSvg.children.length > 0, "footing plan placeholder should not be blank");
  assert.ok(result.sectionSvg.children.length > 0, "footing section placeholder should not be blank");
  assert.ok(result.gradeSvg.children.length > 0, "grade-beam section placeholder should not be blank");
  assert.match(result.statusPlan.textContent, /فقط برای آشنایی/);
  assert.match(result.statusSection.textContent, /مبنای اجرا نیست/);
  assert.ok(result.planSvg.children.some(node => node.textContent.includes("غیر اجرایی")));
  assert.ok(result.sectionSvg.children.some(node => node.textContent.includes("غیر اجرایی")));
  assert.ok(result.gradeSvg.children.some(node => node.textContent.includes("غیر اجرایی")));
});

test("renders a non-empty grade-beam section from valid project inputs", () => {
  const result = boot({
    gradeBeamWidth: 0.5,
    gradeBeamHeight: 0.6,
    gradeBeamCover: 40,
    gradeBeamStirrupDia: 10,
    gradeBeamTopBars: 3,
    gradeBeamTopBarDia: 14,
    gradeBeamBottomBars: 3,
    gradeBeamBottomBarDia: 14,
    gradeBeamClearSpacing: 25
  });
  assert.ok(result.gradeSvg.children.length > 10, "valid grade-beam inputs should render section geometry");
  assert.ok(result.gradeSvg.children.some(node => node.tagName === "path"), "continuous stirrup path should be drawn");
  assert.ok(result.gradeSvg.children.some(node => node.tagName === "circle"), "longitudinal reinforcement bars should be drawn");
  const barCircles = result.gradeSvg.children.filter(node => node.tagName === "circle" && ["#c34b3f", "#236eaa"].includes(node.attributes.fill));
  assert.equal(barCircles.length, 6, "all top and bottom bars should be drawn");
  assert.ok(Math.abs(barCircles.reduce((sum,node)=>sum+Number(node.attributes.cx),0)/barCircles.length - 295) < 1e-9, "reinforcement rows must be centered on the concrete section, not a hard-coded canvas coordinate");
  assert.ok(result.gradeSvg.children.some(node => node.textContent.includes("مقطع شماتیک شناژ")), "section title should be visible");
  assert.ok(!result.gradeSvg.children.some(node => node.textContent.includes("غیر اجرایی")), "valid inputs should not fall back to the educational placeholder");
});

test("uses project dimensions and reinforcement inputs when they are valid", () => {
  const result = boot({
    footingWidth: 1.5,
    footingLength: 1.5,
    footingSideCoverB: 75,
    footingSideCoverL: 75,
    footingBarDiaX: 16,
    footingBarSpacingX: 150,
    footingBarDiaZ: 16,
    footingBarSpacingZ: 150,
    footingThickness: 0.8,
    footingRebarCover: 75,
    footingLayerClearGap: 50,
    footingTopCover: 50,
    footingBottomLayerAxis: "X"
  });
  assert.ok(result.planSvg.children.length > 10);
  assert.ok(result.sectionSvg.children.length > 10);
  assert.match(result.statusPlan.textContent, /نمای صرفاً شماتیک بر اساس ورودی‌ها/);
  assert.match(result.statusSection.textContent, /فاصله آزاد واردشده/);
  assert.ok(!result.planSvg.children.some(node => node.textContent.includes("غیر اجرایی")));
  assert.ok(!result.sectionSvg.children.some(node => node.textContent.includes("غیر اجرایی")));
});

test("rejects grade-beam reinforcement that cannot fit within the section", () => {
  const result = boot({
    gradeBeamWidth: 0.5,
    gradeBeamHeight: 0.6,
    gradeBeamCover: 40,
    gradeBeamStirrupDia: 10,
    gradeBeamTopBars: 9,
    gradeBeamTopBarDia: 25,
    gradeBeamBottomBars: 3,
    gradeBeamBottomBarDia: 14,
    gradeBeamClearSpacing: 25
  });
  assert.ok(result.gradeSvg.children.some(node => node.textContent.includes("غیر اجرایی")), "overcrowded bars must not be presented as a valid section");
  assert.ok(result.gradeSvg.children.some(node => node.textContent.includes("جا نمی‌گیرد")), "placeholder must explain the geometric fit failure");
});

test("rejects missing clear-spacing input rather than silently drawing reinforcement", () => {
  const result = boot({
    gradeBeamWidth: 0.5,
    gradeBeamHeight: 0.6,
    gradeBeamCover: 40,
    gradeBeamStirrupDia: 10,
    gradeBeamTopBars: 3,
    gradeBeamTopBarDia: 14,
    gradeBeamBottomBars: 3,
    gradeBeamBottomBarDia: 14
  });
  assert.ok(result.gradeSvg.children.some(node => node.textContent.includes("غیر اجرایی")));
  assert.ok(result.gradeSvg.children.some(node => node.textContent.includes("فاصله آزاد")));
});

test("rejects insufficient vertical clear spacing between top and bottom bar layers", () => {
  const result = boot({
    gradeBeamWidth: 0.5,
    gradeBeamHeight: 0.15,
    gradeBeamCover: 40,
    gradeBeamStirrupDia: 10,
    gradeBeamTopBars: 3,
    gradeBeamTopBarDia: 25,
    gradeBeamBottomBars: 3,
    gradeBeamBottomBarDia: 25,
    gradeBeamClearSpacing: 25
  });
  assert.ok(result.gradeSvg.children.some(node => node.textContent.includes("جا نمی‌گیرد")), "insufficient vertical clearance must be rejected");
});


test("renders footing views when project inputs are available by form name only", () => {
  const result = boot({
    footingWidth: 1.5, footingLength: 1.5,
    footingSideCoverB: 75, footingSideCoverL: 75,
    footingBarDiaX: 16, footingBarSpacingX: 150,
    footingBarDiaZ: 16, footingBarSpacingZ: 150,
    footingThickness: 0.8, footingRebarCover: 75,
    footingLayerClearGap: 50, footingTopCover: 50,
    footingBottomLayerAxis: "X", columnWidthX: 0.4, columnWidthZ: 0.4
  }, { nameOnly: true });
  assert.ok(result.planSvg.children.length > 10, "name-only footing dimensions must render the plan");
  assert.ok(result.sectionSvg.children.length > 10, "name-only footing thickness must render the section");
  assert.match(result.statusPlan.textContent, /نمای صرفاً شماتیک بر اساس ورودی‌ها/);
  assert.match(result.statusSection.textContent, /فاصله آزاد واردشده/);
});


test("redraws grade-beam section when target clear spacing changes", () => {
  const values = {
    gradeBeamWidth: 0.5,
    gradeBeamHeight: 0.6,
    gradeBeamCover: 40,
    gradeBeamStirrupDia: 10,
    gradeBeamTopBars: 3,
    gradeBeamTopBarDia: 14,
    gradeBeamBottomBars: 3,
    gradeBeamBottomBarDia: 14,
    gradeBeamClearSpacing: 25
  };
  const result = boot(values);
  assert.ok(result.gradeSvg.children.some(node => node.tagName === "path"), "initial valid input should render the section");
  assert.equal(typeof result.listeners["gradeBeamClearSpacing:input"], "function", "clear spacing input must trigger a redraw");
  values.gradeBeamClearSpacing = 200;
  result.listeners["gradeBeamClearSpacing:input"]();
  assert.ok(result.gradeSvg.children.some(node => node.textContent.includes("جا نمی‌گیرد")), "newly overcrowded spacing must immediately replace the drawing with a warning");
});
