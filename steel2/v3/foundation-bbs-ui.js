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

  // Build a draft BBS from the actual footing mesh inputs and the same
  // validated geometry engine used by the reinforcement screening panel.
  const panel = document.getElementById("foundationBbsPanel");
  if (panel && !document.getElementById("foundationBbsFromFooting")) {
    const draftButton = document.createElement("button");
    draftButton.type = "button";
    draftButton.id = "foundationBbsFromFooting";
    draftButton.className = "secondary";
    draftButton.textContent = "ساخت پیش‌نویس BBS از شبکه پی";
    const hint = document.createElement("p");
    hint.className = "hint";
    hint.textContent = "پیش‌نویس فقط شبکه دو‌جهته پی منفرد را از ورودی‌های کنترل‌شده می‌سازد؛ برای شناژ، طول و تعداد واقعی مسیرها باید جداگانه از نقشه/مدل تعیین شود.";
    const runButton = document.getElementById("foundationBbsRun");
    if (runButton) panel.insertBefore(draftButton, runButton);
    if (runButton) panel.insertBefore(hint, draftButton);
    draftButton.addEventListener("click", function () {
      try {
        const form = document.getElementById("projectForm");
        const read = id => {
          const el = document.getElementById(id) || form?.elements.namedItem(id);
          return el && String(el.value).trim() !== "" ? Number(el.value) : NaN;
        };
        if (!window.SahroudSteelFoundationRebar || !window.SahroudSteelFoundationBBS)
          throw new Error("موتور کنترل آرماتور یا BBS بارگذاری نشده است.");
        const obstaclesText = document.getElementById("footingPlanObstacles")?.value || "";
        let planObstacles = [];
        if (obstaclesText.trim()) {
          planObstacles = JSON.parse(obstaclesText);
          if (!Array.isArray(planObstacles)) throw new Error("فهرست موانع پی باید آرایه JSON باشد.");
        }
        const B = read("footingWidth"), L = read("footingLength");
        const thickness = read("footingThickness") * 1000;
        const cover = read("footingRebarCover");
        const coverB = read("footingSideCoverB"), coverL = read("footingSideCoverL");
        const bottomAxis = document.getElementById("footingBottomLayerAxis")?.value || "";
        const clearGap = read("footingLayerClearGap"), topCover = read("footingTopCover");
        const meshResult = window.SahroudSteelFoundationRebar.calculate({
          B, L, cover, coverB, coverL, planObstacles,
          verticalLayers: { bottomAxis, topClearGapMm: clearGap, topCoverMm: topCover, thicknessMm: thickness },
          axes: [
            { name: "X", req: read("footingAsReqX"), dia: read("footingBarDiaX"), spacing: read("footingBarSpacingX"), barLengthAxis: "B" },
            { name: "Z", req: read("footingAsReqZ"), dia: read("footingBarDiaZ"), spacing: read("footingBarSpacingZ"), barLengthAxis: "L" }
          ]
        });
        if (meshResult.verticalLayerCheck.status !== "geometric_fit")
          throw new Error("تراز دو شبکه هنوز با کنترل قائم تأیید هندسی نشده است؛ ابتدا راستای لایه زیرین، فاصله قائم، پوشش رویی و ضخامت پی را تکمیل و کنترل کنید.");
        if (meshResult.planObstacleCheck.status !== "clear")
          throw new Error("کنترل موانع پی وضعیت «" + meshResult.planObstacleCheck.status + "» دارد؛ ابتدا برخوردها یا کنترل سه‌بعدی ناقص را برطرف کنید.");
        const byName = Object.fromEntries(meshResult.axes.map(a => [a.name, a]));
        const yFor = name => meshResult.verticalLayerCheck.bottomAxis === name
          ? meshResult.verticalLayerCheck.bottomCenterFromBottomMm
          : meshResult.verticalLayerCheck.topCenterFromBottomMm;
        const bars = [];
        const addRow = (name, positions, axis) => {
          const a = byName[name];
          const halfB = B * 500, halfL = L * 500;
          const xRun = axis === "B";
          const start = xRun ? -halfB + a.lengthOffset : -halfL + a.lengthOffset;
          const end = xRun ? halfB - a.lengthOffset : halfL - a.lengthOffset;
          const y = yFor(name);
          positions.forEach((fixed, index) => {
            if (bars.length >= 500) throw new Error("تعداد شاخه‌های شبکه بیش از سقف ۵۰۰ ردیف BBS است؛ جدول باید در چند بخش تفکیک شود.");
            bars.push({
              mark: "F-" + name + "-" + String(index + 1).padStart(3, "0"),
              description: "یک شاخه شبکه " + name + " در مختصات " + (xRun ? "Z=" + fixed : "X=" + fixed) + " mm؛ پیش‌نویس از آرایش محاسبه‌شده پی",
              diameterMm: a.dia,
              quantity: 1,
              points: xRun
                ? [{ x: start, y, z: fixed }, { x: end, y, z: fixed }]
                : [{ x: fixed, y, z: start }, { x: fixed, y, z: end }]
            });
          });
        };
        const layout = meshResult.shortDirectionLayout;
        const x = byName.X, xSpan = L * 1000 - 2 * x.distributionOffset;
        const xPositions = layout?.axis === "X"
          ? layout.regions.flatMap(region => region.positions)
          : Array.from({ length: x.count }, (_, i) => -L * 500 + x.distributionOffset + xSpan * i / (x.count - 1));
        const z = byName.Z, zSpan = B * 1000 - 2 * z.distributionOffset;
        const zPositions = layout?.axis === "Z"
          ? layout.regions.flatMap(region => region.positions)
          : Array.from({ length: z.count }, (_, i) => -B * 500 + z.distributionOffset + zSpan * i / (z.count - 1));
        addRow("X", xPositions, "B");
        addRow("Z", zPositions, "L");

        // Include only starter/rebar paths that were explicitly supplied to
        // the obstacle geometry checker and returned as validated summaries.
        // Never synthesize starter-bar routes from footing dimensions.
        const validatedPaths = meshResult.planObstacleCheck.geometrySummaries || [];
        validatedPaths.filter(g => g.type === "starter_bar" || g.type === "rebar").forEach((g, index) => {
          if (!Array.isArray(g.points) || g.points.length < 2)
            throw new Error("مسیر میلگرد انتظار شماره " + (index + 1) + " ناقص است.");
          if (!Number.isInteger(g.quantity) || g.quantity < 1)
            throw new Error("تعداد میلگرد انتظار «" + (g.barMark || g.name || (index + 1)) + "» باید عدد صحیح مثبت باشد.");
          if (!Number.isFinite(g.diameterMm) || g.diameterMm < 6 || g.diameterMm > 50)
            throw new Error("قطر میلگرد انتظار «" + (g.barMark || g.name || (index + 1)) + "» معتبر نیست.");
          const mark = String(g.barMark || g.name || ("STARTER-" + (index + 1))).trim();
          if (!mark || bars.some(b => b.mark === mark))
            throw new Error("شناسه تکراری یا خالی برای میلگرد انتظار: " + mark);
          bars.push({
            mark,
            description: "میلگرد انتظار خم‌دار؛ مسیر از ورودی هندسی کنترل‌شده پی",
            diameterMm: g.diameterMm,
            quantity: g.quantity,
            points: g.points,
            arcTriples: (g.arcSummaries || []).map(a => ({ startIndex: a.startIndex, bendRadiusMm: a.radiusMm }))
          });
        });
        const payload = { bars };
        // Validate the generated draft before placing it in the editable input.
        window.SahroudSteelFoundationBBS.calculate(payload);
        input.value = JSON.stringify(payload, null, 2);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        const footingBars = bars.filter(b => b.mark.startsWith("F-")).reduce((n, b) => n + b.quantity, 0);
        const starterBars = bars.length - footingBars;
        result.textContent = "پیش‌نویس ساخته شد: " + footingBars + " شاخه شبکه پی و " + starterBars +
          " شاخه انتظار دارای مسیر هندسی کنترل‌شده؛ جمعاً " + bars.length + " ردیف BBS. طول و وزن پس از فشردن «محاسبه و ساخت جدول BBS» محاسبه می‌شوند. آرماتور شناژ، وصله و قلاب تأییدنشده در این پیش‌نویس نیستند.";
        input.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (error) {
        result.textContent = "ساخت پیش‌نویس انجام نشد: " + (error?.message || String(error));
      }
    });
  }

  // Add only explicitly routed, straight grade-beam longitudinal bars to BBS.
  const routePanel = document.getElementById("gradeBeamRoutePanel");
  if (routePanel && !document.getElementById("gradeBeamBarsToBbs")) {
    const elevationLabel = document.createElement("label");
    elevationLabel.className = "wide";
    elevationLabel.textContent = "تراز زیر شناژ در دستگاه مختصات مدل (m) — ورود صریح الزامی";
    const elevationInput = document.createElement("input");
    elevationInput.id = "gradeBeamBottomElevationM";
    elevationInput.type = "number";
    elevationInput.step = "0.001";
    elevationInput.placeholder = "تراز واقعی کف شناژ از نقشه/مدل";
    elevationLabel.appendChild(elevationInput);
    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.id = "gradeBeamBarsToBbs";
    addButton.className = "secondary";
    addButton.textContent = "افزودن میلگردهای طولی شناژ به پیش‌نویس BBS";
    const status = document.createElement("pre");
    status.id = "gradeBeamBarsToBbsResult";
    status.className = "readiness";
    status.style.whiteSpace = "pre-wrap";
    status.setAttribute("aria-live", "polite");
    routePanel.appendChild(elevationLabel);
    routePanel.appendChild(addButton);
    routePanel.appendChild(status);
    addButton.addEventListener("click", function () {
      try {
        const get = name => {
          const el = form.elements.namedItem(name);
          return el && String(el.value).trim() !== "" ? Number(el.value) : NaN;
        };
        if (!window.SahroudSteelTieBeams || !window.SahroudSteelGradeBeamSection ||
            !window.SahroudSteelGradeBeamBars || !window.SahroudSteelFoundationBBS)
          throw new Error("موتور مسیر، مقطع یا BBS بارگذاری نشده است.");
        const model = window.SahroudSteelV3Model;
        if (!model) throw new Error("ابتدا مدل هندسی پروژه را تولید کنید.");
        const routePayload = JSON.parse(document.getElementById("gradeBeamPathsInput").value);
        const checkedRoutes = window.SahroudSteelTieBeams.calculate(model, routePayload);
        const bottomElevationM = Number(elevationInput.value);
        if (!Number.isFinite(bottomElevationM))
          throw new Error("تراز زیر شناژ را بر اساس نقشه/مدل وارد کنید؛ مقدار حدسی پذیرفته نیست.");
        const widthMm = get("gradeBeamWidth") * 1000;
        const heightMm = get("gradeBeamHeight") * 1000;
        const sectionInput = {
          widthMm, heightMm,
          coverMm: get("gradeBeamCover"),
          stirrupDiaMm: get("gradeBeamStirrupDia"),
          clearSpacingMm: get("gradeBeamClearSpacing"),
          topCount: get("gradeBeamTopBars"),
          topDiaMm: get("gradeBeamTopBarDia"),
          bottomCount: get("gradeBeamBottomBars"),
          bottomDiaMm: get("gradeBeamBottomBarDia")
        };
        const built = window.SahroudSteelGradeBeamBars.calculate({
          paths: checkedRoutes.paths,
          section: {widthMm,heightMm},
          sectionInput,
          bottomElevationM
        });
        let existing = {bars:[]};
        if (input.value.trim()) existing = JSON.parse(input.value);
        if (!existing || !Array.isArray(existing.bars))
          throw new Error("پیش‌نویس فعلی BBS باید شامل آرایه bars باشد.");
        const existingMarks = new Set(existing.bars.map(x => String(x.mark || "")));
        for (const bar of built.bars) {
          if (existingMarks.has(bar.mark)) throw new Error("شناسه میلگرد تکراری در BBS: " + bar.mark);
          existingMarks.add(bar.mark);
        }
        const payload = {bars: existing.bars.concat(built.bars)};
        window.SahroudSteelFoundationBBS.calculate(payload);
        input.value = JSON.stringify(payload, null, 2);
        input.dispatchEvent(new Event("input", {bubbles:true}));
        status.textContent = "افزوده شد: " + built.totalBars + " میلگرد طولی در " +
          built.routes.length + " مسیر شناژ. مسیر گوشه‌دار یا شیب‌دار پذیرفته نمی‌شود. " + built.warning;
        result.textContent = "میلگردهای طولی شناژ به پیش‌نویس BBS افزوده شدند؛ برای محاسبه جدول، دکمه محاسبه BBS را بزنید.";
      } catch (error) {
        status.textContent = "افزودن به BBS انجام نشد: " + (error && error.message ? error.message : String(error));
      }
    });
  }


  // Generate open 3D grade-beam stirrups with three 90-degree corners and inward hooks.
  if (routePanel && !document.getElementById("gradeBeamStirrupsToBbs")) {
    const field = (id, labelText, placeholder) => {
      const label=document.createElement("label");
      label.textContent=labelText;
      const el=document.createElement("input");
      el.id=id;el.type="number";el.step="1";el.min="1";el.placeholder=placeholder;
      label.appendChild(el);routePanel.appendChild(label);return el;
    };
    const maxSpacing=field("gradeBeamStirrupMaxSpacing","حداکثر فاصله خاموت‌ها (mm) — ورودی صریح","مثلاً مطابق نقشه محاسباتی");
    const endOffset=field("gradeBeamStirrupEndOffset","فاصله محور اولین/آخرین خاموت از انتهای شناژ (mm)","مقدار واقعی از جزئیات");
    const bendRadius=field("gradeBeamStirrupBendRadius","شعاع محور خم گوشه و قلاب (mm) — از جزئیات مصوب","بدون مقدار پیش‌فرض؛ از نقشه وارد کنید");
    const hookAngle=field("gradeBeamStirrupHookAngle","زاویه چرخش هر قلاب (درجه) — طبق جزئیات مصوب","مثلاً ۱۳۵° فقط در صورت تأیید");
    const hookExtension=field("gradeBeamStirrupHookExtension","طول مستقیم هر قلاب (mm) — طبق جزئیات مصوب","بدون مقدار پیش‌فرض؛ از نقشه وارد کنید");
    const addStirrups=document.createElement("button");
    addStirrups.type="button";addStirrups.id="gradeBeamStirrupsToBbs";
    addStirrups.className="secondary";addStirrups.textContent="تولید خاموت سه‌بعدی قلاب‌دار و افزودن به BBS";
    const stirrupStatus=document.createElement("pre");
    stirrupStatus.id="gradeBeamStirrupsToBbsResult";stirrupStatus.className="readiness";
    stirrupStatus.style.whiteSpace="pre-wrap";stirrupStatus.setAttribute("aria-live","polite");
    routePanel.appendChild(addStirrups);routePanel.appendChild(stirrupStatus);
    addStirrups.addEventListener("click",function(){
      try{
        if(!window.SahroudSteelTieBeams||!window.SahroudSteelGradeBeamSection||
           !window.SahroudSteelGradeBeamStirrups||!window.SahroudSteelFoundationBBS)
          throw new Error("موتور مسیر، مقطع، خاموت یا BBS بارگذاری نشده است.");
        const model=window.SahroudSteelV3Model;
        if(!model)throw new Error("ابتدا مدل هندسی پروژه را تولید کنید.");
        const routePayload=JSON.parse(document.getElementById("gradeBeamPathsInput").value);
        const checkedRoutes=window.SahroudSteelTieBeams.calculate(model,routePayload);
        const read=name=>{
          const el=form.elements.namedItem(name);
          return el&&String(el.value).trim()!==""?Number(el.value):NaN;
        };
        const bottomElevationM=Number(document.getElementById("gradeBeamBottomElevationM").value);
        const widthMm=read("gradeBeamWidth")*1000,heightMm=read("gradeBeamHeight")*1000;
        const sectionInput={
          widthMm,heightMm,coverMm:read("gradeBeamCover"),
          stirrupDiaMm:read("gradeBeamStirrupDia"),
          cornerBendRadiusMm:Number(bendRadius.value),
          clearSpacingMm:read("gradeBeamClearSpacing"),
          topCount:read("gradeBeamTopBars"),topDiaMm:read("gradeBeamTopBarDia"),
          bottomCount:read("gradeBeamBottomBars"),bottomDiaMm:read("gradeBeamBottomBarDia")
        };
        if(!window.SahroudSteelGradeBeamShear)
          throw new Error("موتور کنترل برش شناژ بارگذاری نشده است؛ تولید خاموت بدون کنترل برش مجاز نیست.");
        if(read("gradeBeamStirrupLegs")!==2)
          throw new Error("این هندسه خاموت فقط دو ساق مؤثر دارد؛ برای خاموت چندساق باید هندسه و قلاب‌های کمکی جداگانه مدل شوند.");
        const shear=window.SahroudSteelGradeBeamShear.design({
          Vu:read("gradeBeamShearVu"),bw:widthMm,h:heightMm,
          d:read("gradeBeamEffectiveDepthMm"),fc:read("footingFc"),
          fyt:read("footingShearFy"),AsTension:read("gradeBeamShearAsTension"),
          stirrupDia:sectionInput.stirrupDiaMm,cover:sectionInput.coverMm,
          legs:2,spacing:Number(maxSpacing.value)
        });
        if(!shear.providedPass)
          throw new Error("فاصله انتخابی خاموت با کنترل مقاومت/فاصله آبا سازگار نیست. فاصله طولی مجاز حداکثر "+
            fmt(shear.maxLongitudinalSpacing)+" mm و فاصله تقریبی دو ساق در عرض "+
            fmt(shear.transverseLegSpacing)+" mm (حداکثر مجاز "+
            fmt(shear.maxTransverseLegSpacing)+" mm) است. ابتدا طراحی برش و جزئیات خاموت را اصلاح کنید.");
        const built=window.SahroudSteelGradeBeamStirrups.calculate({
          paths:checkedRoutes.paths,section:{widthMm,heightMm},sectionInput,bottomElevationM,
          maxSpacingMm:Number(maxSpacing.value),endOffsetMm:Number(endOffset.value),
          bendRadiusMm:Number(bendRadius.value),
          hookAngleDeg:Number(hookAngle.value),hookExtensionMm:Number(hookExtension.value)
        });
        let existing={bars:[]};
        if(input.value.trim())existing=JSON.parse(input.value);
        if(!existing||!Array.isArray(existing.bars))throw new Error("پیش‌نویس BBS فعلی معتبر نیست.");
        const marks=new Set(existing.bars.map(x=>String(x.mark||"")));
        for(const bar of built.bars){
          if(marks.has(bar.mark))throw new Error("شناسه تکراری خاموت در BBS: "+bar.mark);
          marks.add(bar.mark);
        }
        const payload={bars:existing.bars.concat(built.bars)};
        window.SahroudSteelFoundationBBS.calculate(payload);
        input.value=JSON.stringify(payload,null,2);
        input.dispatchEvent(new Event("input",{bubbles:true}));
        const detail=built.routes.map(x=>x.id+": "+x.stirrupCount+" عدد، فاصله واقعی "+fmt(x.actualSpacingMm)+" mm").join("؛ ")+"؛ حداقل فاصله محور دو قلاب: "+fmt(built.hookClearanceMm)+" mm";
        const closure=built.hookArrangement;
        const closureNote=closure&&closure.closureVerified===true
          ? "بسته‌شدن هندسی طبق آزمون مسیر تأیید شده است؛ این موضوع به‌تنهایی تأیید آیین‌نامه‌ای نیست."
          : "هشدار مهم: دو انتهای قلاب باز هستند؛ هم‌پوشانی و بسته‌شدن قاب خاموت تأیید نشده است. این خروجی نقشه اجرایی نیست.";
        stirrupStatus.textContent="خاموت‌های هندسی افزوده شدند: "+built.totalStirrups+" عدد. "+detail+". "+closureNote+" "+built.warning;
        result.textContent="خاموت‌های شناژ به پیش‌نویس BBS افزوده شدند؛ برای ساخت جدول نهایی محاسبه BBS را اجرا کنید.";
      }catch(error){
        stirrupStatus.textContent="تولید خاموت انجام نشد: "+(error&&error.message?error.message:String(error));
      }
    });
  }

})();