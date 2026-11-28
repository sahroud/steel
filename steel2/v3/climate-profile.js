/* SAHROUD STEEL V3 - project-wide climate profile binding
 * Shahroud is the initial reference profile. Other cities require user-entered,
 * sourced values; Shahroud data are never copied to another city.
 */
(function () {
  "use strict";
  const form = document.getElementById("projectForm");
  if (!form) return;
  const field = name => form.elements.namedItem(name);
  const shahroud = {
    snowLoad: "1.00",
    snowRegion: "3",
    windSpeed: "90",
    windPressure: "0.383",
    climateElevation: "1349",
    climateLatitude: "36.421",
    climateLongitude: "54.957",
    climateSource: "پروفایل اولیه شاهرود؛ سرعت باد ۹۰ km/h و فشار مبنا حدود ۰٫۳۸۳ kN/m² بر پایه رکورد مبحث ششم ۱۳۹۸؛ بار برف و ارتفاع/مختصات نیازمند تطبیق با مرجع رسمی و محل دقیق پروژه"
  };
  const cityNames = {
    shahroud: "شاهرود", semnan: "سمنان", tehran: "تهران",
    mashhad: "مشهد", custom: "شهر سفارشی"
  };
  const climateFields = [
    "snowLoad", "snowRegion", "windSpeed", "windPressure",
    "climateElevation", "climateLatitude", "climateLongitude"
  ];
  function set(name, value) {
    const el = field(name);
    if (el) el.value = value;
  }
  function updateNotice(message) {
    const el = document.getElementById("climateNotice");
    if (el) el.textContent = message;
  }
  function setEditability() {
    // City profiles are defaults only. Engineers must be able to override every
    // climate input for the exact site while retaining the selected city.
    climateFields.forEach(name => {
      const el = field(name);
      if (el) el.readOnly = false;
    });
  }
  function notifyAutosave() {
    [...climateFields, "climateSource"].forEach(name => {
      const el = field(name);
      if (el) el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  function applyCityProfile() {
    const city = field("city")?.value || "shahroud";
    const isShahroud = city === "shahroud";
    setEditability();
    if (isShahroud) {
      Object.entries(shahroud).forEach(([key, value]) => set(key, value));
      updateNotice(
        "پروفایل اولیه شاهرود بارگذاری شد: Ps زمین = 1.00 kN/m²، منطقه برف ۳، سرعت مبنای باد = ۹۰ km/h و q ≈ ۰٫۳۸۳ kN/m². این داده‌ها پیش‌فرض قابل ویرایش پروژه‌اند، نه تأیید نهایی طراحی؛ همه فیلدهای اقلیمی قابل اصلاح هستند. بار برف بام، ضرایب باد، توپوگرافی، ارتفاع و مختصات باید برای محل دقیق پروژه با مرجع رسمی کنترل شوند."
      );
    } else {
      climateFields.forEach(name => set(name, ""));
      set("climateSource", "");
      updateNotice(
        "برای " + (cityNames[city] || "شهر انتخابی") +
        " پروفایل اقلیمی تأییدشده در این نسخه موجود نیست. مقادیر شاهرود پاک شدند. فیلدهای اقلیمی اکنون برای ورود دستی باز هستند؛ منبع رسمی هر مقدار را ثبت کنید. تا تکمیل داده‌ها، محاسبه بارگذاری نهایی مجاز نیست."
      );
    }
    notifyAutosave();
  }
  field("city")?.addEventListener("change", applyCityProfile);
  window.SahroudV3ClimateProfiles = {
    getSelectedCity: () => field("city")?.value || "shahroud",
    getShahroudReference: () => ({ ...shahroud }),
    hasVerifiedProfile: () => false,
    applyCityProfile
  };
  // app.js restores a saved project before this file loads. Never overwrite
  // those saved climate inputs during startup; only set the correct editability
  // and notice. A fresh project receives the Shahroud defaults.
  let hasSavedProject = false;
  try { hasSavedProject = !!localStorage.getItem("sahroudSteel.v3.project"); } catch (_) {}
  if (hasSavedProject) {
    const city = field("city")?.value || "shahroud";
    const isShahroud = city === "shahroud";
    setEditability(isShahroud);
    if (isShahroud) {
      updateNotice("پروژه ذخیره‌شده شاهرود بازیابی شد. مقادیر اقلیمی ذخیره‌شده حفظ شدند؛ پیش از طراحی نهایی، منبع و تطبیق آن‌ها با مرجع رسمی و محل دقیق پروژه را کنترل کنید.");
    } else {
      updateNotice("پروژه ذخیره‌شده برای " + (cityNames[city] || "شهر انتخابی") + " بازیابی شد. مقادیر اقلیمی ذخیره‌شده حفظ شدند؛ فیلدها برای ویرایش و ثبت منبع باز هستند.");
    }
  } else {
    applyCityProfile();
  }
})();
