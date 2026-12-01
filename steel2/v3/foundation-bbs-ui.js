/* SAHROUD STEEL V3 - foundation BBS user interface.
 * Input paths must be approved bar-centreline geometry in mm.
 * This UI does not infer code anchorage, lap, hook, or bend rules.
 */
(function () {
  "use strict";
  const form = document.getElementById("projectForm");
  const input = document.getElementById("foundationBbsInput");
  const run = document.getElementById("foundationBbsRun");
  const print = document.getElementById("foundationBbsPrint");
  const result = document.getElementById("foundationBbsResult");
  const drawing = document.getElementById("foundationBbsPrintArea");
  if (!form || !input || !run || !result || !drawing || !window.SahroudSteelFoundationBBS) return;

  const fmt = (n, digits = 2) => Number(n).toLocaleString("fa-IR", { maximumFractionDigits: digits });
  function cell(row, value, header) {
    const el = document.createElement(header ? "th" : "td");
    el.textContent = value;
    row.appendChild(el);
  }
  function render(data) {
    drawing.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = "SAHROUD STEEL — جدول خم و برش میلگرد فونداسیون (BBS)";
    drawing.appendChild(heading);
    const note = document.createElement("p");
    note.textContent = "واحد طول: میلی‌متر و متر؛ وزن نظری با رابطه قطر²/۱۶۲. طول مهاری، وصله و قلاب فقط در صورت ورود مقدار تأییدشده لحاظ شده است.";
    drawing.appendChild(note);
    const table = document.createElement("table");
    table.style.width = "100%";
    table.style.borderCollapse = "collapse";
    const head = document.createElement("tr");
    ["شناسه", "شرح", "قطر (mm)", "تعداد", "تعداد خم", "طول محور (mm)", "قلاب (mm)", "وصله (mm)", "طول برش هر عدد (mm)", "وزن کل (kg)"].forEach(v => cell(head, v, true));
    table.appendChild(head);
    data.rows.forEach(item => {
      const tr = document.createElement("tr");
      [item.barMark, item.description, fmt(item.diameterMm), fmt(item.quantity, 0), fmt(item.bendCount, 0), fmt(item.centrelinePathMm), fmt(item.hookExtensionMm), fmt(item.lapLengthMm), fmt(item.cutLengthMm), fmt(item.totalWeightKg)].forEach(v => cell(tr, v, false));
      table.appendChild(tr);
    });
    drawing.appendChild(table);
    const total = document.createElement("p");
    total.style.fontWeight = "bold";
    total.textContent = "جمع تعداد: " + fmt(data.totalBars, 0) + " عدد | وزن نظری کل: " + fmt(data.totalWeightKg) + " کیلوگرم";
    drawing.appendChild(total);
    const warning = document.createElement("p");
    warning.textContent = data.warning;
    drawing.appendChild(warning);
    drawing.dataset.ready = "true";
    if (print) print.disabled = false;
  }
  run.addEventListener("click", function () {
    try {
      const payload = JSON.parse(input.value);
      const data = window.SahroudSteelFoundationBBS.calculate(payload);
      render(data);
      result.textContent = "محاسبه هندسی انجام شد؛ " + fmt(data.rows.length, 0) + " ردیف، " + fmt(data.totalBars, 0) + " عدد میلگرد، وزن نظری " + fmt(data.totalWeightKg) + " kg. این خروجی تأیید طراحی یا مجوز اجرا نیست.";
    } catch (error) {
      drawing.replaceChildren();
      drawing.dataset.ready = "false";
      if (print) print.disabled = true;
      result.textContent = "محاسبه انجام نشد: " + (error && error.message ? error.message : String(error));
    }
  });
  if (print) print.addEventListener("click", function () {
    if (drawing.dataset.ready === "true") window.print();
  });
  input.addEventListener("input", function () {
    drawing.dataset.ready = "false";
    if (print) print.disabled = true;
    result.textContent = "ورودی تغییر کرده است؛ جدول قبلی معتبر نیست. محاسبه را دوباره اجرا کنید.";
  });
})();
