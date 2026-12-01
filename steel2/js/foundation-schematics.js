/* SAHROUD STEEL — Foundation schematic carousel
 * Display-only geometry based on the project's stated minimum dimensions.
 * This module does not perform structural design or issue construction details.
 */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const KEY = "sahroud.foundation.schematic.inputs.v1";
  const defaults = { footingB: 1.5, footingL: 1.5, footingH: 0.8, beamB: 0.5, beamH: 0.6 };
  let values = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && typeof saved === "object") {
      Object.keys(defaults).forEach(k => {
        const n = Number(saved[k]);
        if (Number.isFinite(n) && n > 0) values[k] = n;
      });
    }
  } catch (_) {}

  const $ = id => document.getElementById(id);
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
    if (parent) parent.appendChild(n);
    return n;
  };
  function text(svg, x, y, value, size = 12, color = "#243746", anchor = "middle") {
    const t = el("text", { x, y, fill: color, "font-size": size, "font-family": "Tahoma,Arial,sans-serif", "text-anchor": anchor, direction: "rtl" }, svg);
    t.textContent = value;
    return t;
  }
  function line(svg, x1, y1, x2, y2, color = "#64748b", width = 1.5, dash) {
    const a = { x1, y1, x2, y2, stroke: color, "stroke-width": width, "stroke-linecap": "round" };
    if (dash) a["stroke-dasharray"] = dash;
    el("line", a, svg);
  }
  function rect(svg, x, y, width, height, fill, stroke = "#334155", sw = 1.5) {
    el("rect", { x, y, width, height, fill, stroke, "stroke-width": sw }, svg);
  }
  function baseSvg(title) {
    const svg = el("svg", { viewBox: "0 0 720 390", role: "img", "aria-label": title });
    svg.style.cssText = "display:block;width:100%;height:auto;max-height:390px;background:#fbfdff;border:1px solid #d9e3e9;border-radius:10px";
    rect(svg, 0, 0, 720, 390, "#fbfdff", "none", 0);
    text(svg, 360, 28, title, 17, "#123b52");
    return svg;
  }
  function drawPlan() {
    const svg = baseSvg("پلان شماتیک پی منفرد و شبکه آرماتور");
    const x = 170, y = 75, w = 380, h = 245;
    rect(svg, x, y, w, h, "#e8d8b7", "#8b6b3f", 2);
    for (let i = 1; i <= 8; i++) {
      const xx = x + w * i / 9;
      line(svg, xx, y + 10, xx, y + h - 10, "#147a55", 1.6);
    }
    for (let i = 1; i <= 5; i++) {
      const yy = y + h * i / 6;
      line(svg, x + 10, yy, x + w - 10, yy, "#147a55", 1.6);
    }
    rect(svg, 325, 160, 70, 75, "#aab7c2", "#475569", 2);
    text(svg, 360, 203, "پدستال / ستون", 11);
    line(svg, x, y - 15, x + w, y - 15, "#334155");
    text(svg, 360, y - 22, "L = " + values.footingL.toFixed(2) + " m", 12);
    line(svg, x - 18, y, x - 18, y + h, "#334155");
    text(svg, x - 28, y + h / 2, "B = " + values.footingB.toFixed(2) + " m", 12);
    text(svg, 360, 355, "شبکه دوطرفه؛ قطر و فاصله نهایی تابع محاسبات و جزئیات مصوب است", 11, "#8a4b08");
    return svg;
  }
  function drawFootingSection() {
    const svg = baseSvg("مقطع شماتیک پی، پدستال و ستون");
    const ground = 265, fx = 190, fw = 340, fh = 105;
    line(svg, 65, ground, 655, ground, "#7b674d", 2);
    rect(svg, fx, ground - fh, fw, fh, "#d7dce0", "#64748b", 2);
    rect(svg, 305, 95, 110, ground - fh - 95, "#c7d2da", "#475569", 2);
    rect(svg, 335, 65, 50, 30, "#64748b", "#334155", 2);
    for (let i = 0; i < 7; i++) {
      const xx = fx + 25 + i * (fw - 50) / 6;
      el("circle", { cx: xx, cy: ground - 17, r: 4, fill: "#147a55", stroke: "#075c3d", "stroke-width": 1 }, svg);
    }
    line(svg, fx, ground + 24, fx + fw, ground + 24, "#334155");
    text(svg, 360, ground + 43, "عرض/طول پی مطابق ورودی پلان", 11);
    line(svg, 560, ground - fh, 560, ground, "#334155");
    text(svg, 575, ground - fh / 2, "h = " + values.footingH.toFixed(2) + " m", 12, "#243746", "start");
    text(svg, 360, 52, "ستون و پدستال — ابعاد و انکرها باید از طراحی مستقل تعیین شوند", 11, "#8a4b08");
    text(svg, 360, 335, "حداقل ارتفاع ثبت‌شده پی: ۰٫۸ متر؛ این شکل صرفاً شماتیک است", 11);
    return svg;
  }
  function drawBeamSection() {
    const svg = baseSvg("مقطع شماتیک شناژ و آرایش میلگردهای طولی");
    const x = 220, y = 90, w = 280, h = 205;
    rect(svg, x, y, w, h, "#d7dce0", "#64748b", 2);
    rect(svg, x + 22, y + 22, w - 44, h - 44, "none", "#64748b", 3);
    [0, 1, 2].forEach(i => {
      const xx = x + 55 + i * 85;
      el("circle", { cx: xx, cy: y + 35, r: 8, fill: "#147a55", stroke: "#075c3d", "stroke-width": 1.5 }, svg);
      el("circle", { cx: xx, cy: y + h - 35, r: 8, fill: "#147a55", stroke: "#075c3d", "stroke-width": 1.5 }, svg);
    });
    text(svg, 360, 325, "بالا: ۳Φ۱۴   |   پایین: ۳Φ۱۴", 14, "#123b52");
    text(svg, 360, 350, "عرض = " + values.beamB.toFixed(2) + " m   |   ارتفاع = " + values.beamH.toFixed(2) + " m", 12);
    text(svg, 360, 65, "خاموت و پوشش بتن در این نمایش شماتیک‌اند؛ کنترل اجرایی جداگانه لازم است", 10, "#8a4b08");
    return svg;
  }
  function drawStirrupDetail() {
    const svg = baseSvg("نمای شماتیک مسیر خاموت و قلاب‌ها");
    const path = "M 245 115 L 475 115 L 475 285 L 245 285 L 245 115 M 245 115 L 275 145 M 475 115 L 445 145";
    el("path", { d: path, fill: "none", stroke: "#147a55", "stroke-width": 7, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg);
    line(svg, 245, 115, 275, 145, "#d97706", 3);
    line(svg, 475, 115, 445, 145, "#d97706", 3);
    text(svg, 360, 70, "سه گوشه قائم و دو انتهای قلاب نزدیک به هم", 13, "#123b52");
    text(svg, 360, 325, "زاویه قلاب، قطر خم و طول دنباله باید با ضابطه و قطر خاموت کنترل شوند", 11, "#8a4b08");
    text(svg, 360, 350, "این ترسیم برای نمایش مفهوم است و الگوی برش اجرایی نیست", 11);
    return svg;
  }
  const slides = [
    { title: "پلان پی", draw: drawPlan },
    { title: "مقطع پی", draw: drawFootingSection },
    { title: "مقطع شناژ", draw: drawBeamSection },
    { title: "جزئیات مفهومی خاموت", draw: drawStirrupDetail }
  ];
  let active = 0, svgHost, counter, titleHost;
  function render() {
    if (!svgHost) return;
    svgHost.replaceChildren(slides[active].draw());
    titleHost.textContent = slides[active].title;
    counter.textContent = (active + 1).toLocaleString("fa-IR") + " از " + slides.length.toLocaleString("fa-IR");
    $("foundationSchematicPrev").disabled = active === 0;
    $("foundationSchematicNext").disabled = active === slides.length - 1;
  }
  function addPanel() {
    if ($("foundationSchematicPanel")) return;
    const panel = document.createElement("section");
    panel.id = "foundationSchematicPanel";
    panel.className = "panel";
    panel.style.cssText = "margin:14px 0;padding:14px;border:2px solid #16845b;border-radius:14px;background:#fff";
    const heading = document.createElement("div");
    heading.className = "panel-title";
    const h = document.createElement("h3");
    h.textContent = "نماهای شماتیک فونداسیون و شناژ";
    heading.appendChild(h);
    const status = document.createElement("span");
    status.className = "status";
    status.textContent = "نمایش مفهومی";
    heading.appendChild(status);
    panel.appendChild(heading);
    const note = document.createElement("p");
    note.className = "notice";
    note.textContent = "با دکمه‌ها یا کشیدن انگشت روی شکل، نماها را جابه‌جا کنید. ابعاد اولیه از حداقل‌های اعلام‌شده پروژه گرفته شده‌اند؛ ترسیم‌ها نقشه اجرایی یا تأیید محاسبات نیستند.";
    panel.appendChild(note);
    const controls = document.createElement("div");
    controls.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:10px 0";
    const prev = document.createElement("button");
    prev.id = "foundationSchematicPrev"; prev.type = "button"; prev.textContent = "نمای قبلی"; prev.className = "btn secondary";
    const next = document.createElement("button");
    next.id = "foundationSchematicNext"; next.type = "button"; next.textContent = "نمای بعدی"; next.className = "btn primary";
    counter = document.createElement("span"); counter.className = "status";
    controls.append(prev, counter, next); panel.appendChild(controls);
    titleHost = document.createElement("h4"); titleHost.style.cssText = "text-align:center;color:#123b52";
    panel.appendChild(titleHost);
    svgHost = document.createElement("div"); svgHost.id = "foundationSchematicCanvas"; panel.appendChild(svgHost);
    const inputs = document.createElement("div");
    inputs.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-top:12px";
    const fields = [
      ["footingB","عرض پی (m)"],["footingL","طول پی (m)"],["footingH","ارتفاع پی (m)"],["beamB","عرض شناژ (m)"],["beamH","ارتفاع شناژ (m)"]
    ];
    fields.forEach(([key,label]) => {
      const wrap = document.createElement("label"); wrap.style.cssText = "font-size:12px;color:#526875";
      wrap.textContent = label;
      const input = document.createElement("input"); input.type = "number"; input.min = "0.1"; input.step = "0.05"; input.value = values[key]; input.dataset.key = key;
      input.style.cssText = "display:block;width:100%;padding:8px;border:1px solid #cbd8e0;border-radius:8px;margin-top:4px";
      input.addEventListener("change", () => {
        const n = Number(input.value);
        if (!Number.isFinite(n) || n <= 0) { input.value = values[key]; return; }
        values[key] = n;
        try { localStorage.setItem(KEY, JSON.stringify(values)); } catch (_) {}
        render();
      });
      wrap.appendChild(input); inputs.appendChild(wrap);
    });
    panel.appendChild(inputs);
    const footer = document.createElement("p");
    footer.className = "notice";
    footer.textContent = "آرماتورهای نشان‌داده‌شده صرفاً مقادیر مبنای اولیه‌اند. تعداد، قطر، فاصله، مهاری، وصله، پوشش، پانچ، برش یک‌طرفه و خمش باید از تحلیل واقعی و ضوابط پروژه تعیین شوند.";
    panel.appendChild(footer);
    prev.addEventListener("click", () => { if (active > 0) { active--; render(); } });
    next.addEventListener("click", () => { if (active < slides.length - 1) { active++; render(); } });
    let startX = null;
    svgHost.addEventListener("touchstart", e => { startX = e.changedTouches[0].clientX; }, { passive: true });
    svgHost.addEventListener("touchend", e => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX; startX = null;
      if (Math.abs(dx) < 45) return;
      if (dx < 0 && active < slides.length - 1) active++;
      else if (dx > 0 && active > 0) active--;
      render();
    }, { passive: true });
    const main = document.querySelector("main");
    const views = $("buildingViewsPanel");
    if (views && views.parentNode) views.parentNode.insertBefore(panel, views.nextSibling);
    else if (main) main.appendChild(panel);
    render();
  }
  function init() {
    addPanel();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();