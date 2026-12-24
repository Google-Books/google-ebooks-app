// برچسب‌های جدید: حالت‌های جستجو و نوار پایین. زبان‌های بدون ترجمه، انگلیسی نشان داده می‌شوند.
(function () {
  const EN = { mode_internal: "Library", mode_external: "External", mode_deep: "Deep",
    ph_external: "Search external sources…", ph_deep: "Deep search…",
    nav_home: "Home", nav_search: "Search", nav_support: "Support", nav_donate: "Donate" };
  const FA = { mode_internal: "داخلی", mode_external: "خارجی", mode_deep: "عمیق",
    ph_external: "جستجو در منابع خارجی…", ph_deep: "جستجوی عمیق…",
    nav_home: "خانه", nav_search: "جستجو", nav_support: "پشتیبانی", nav_donate: "حمایت" };
  for (const code of Object.keys(window.I18N)) {
    Object.assign(window.I18N[code], EN, code === "fa" || code === "prs" ? FA : {});
  }
})();
