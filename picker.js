// پنجره‌ی تنظیمات: انتخاب زبان و تم با کارت‌های بصری. منطق اصلی همان <select> های مخفی است.
(function () {
  const $ = (id) => document.getElementById(id);
  const THEMES = ["book", "mono", "night", "ocean", "graphite"];
  const tx = (k) => { const d = I18N[$("lang").value] || I18N.en; return d[k] || I18N.en[k] || ""; };

  function render() {
    const lang = $("lang").value, theme = $("theme").value;
    $("settings-title").textContent = tx("settings");
    $("lbl-lang").textContent = tx("label_language");
    $("lbl-theme").textContent = tx("label_theme");
    $("lang-grid").innerHTML = LANGS.map((l) =>
      `<button type="button" class="pick${l.code === lang ? " on" : ""}" data-lang="${l.code}" lang="${l.code}">${l.name}</button>`).join("");
    $("theme-grid").innerHTML = THEMES.map((th) =>
      `<button type="button" class="swatch sw-${th}${th === theme ? " on" : ""}" data-theme="${th}">
         <span class="dot" aria-hidden="true"></span><span class="sw-name">${tx("theme_" + th)}</span></button>`).join("");
  }
  function choose(selectId, value) {
    const s = $(selectId);
    s.value = value;
    s.dispatchEvent(new Event("change"));
    render();
  }

  $("gear").addEventListener("click", () => { render(); $("settings").hidden = false; });
  $("settings-close").addEventListener("click", () => ($("settings").hidden = true));
  $("settings").addEventListener("click", (e) => {
    if (e.target.id === "settings") { $("settings").hidden = true; return; }
    const l = e.target.closest("[data-lang]"), th = e.target.closest("[data-theme]");
    if (l) choose("lang", l.dataset.lang);
    if (th) choose("theme", th.dataset.theme);
  });
})();
