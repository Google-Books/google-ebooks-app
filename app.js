(function () {
  const $ = (s) => document.querySelector(s);
  const view = $("#view");
  const state = { lang: localStorage.getItem("lang") || APP_CONFIG.defaultLang, theme: localStorage.getItem("theme") || "book",
                  q: "", offset: 0, total: 0, items: [], loading: false, end: false };
  const t = (k, vars) => {
    let s = (I18N[state.lang] || I18N.en)[k] || I18N.en[k] || k;
    if (vars) Object.entries(vars).forEach(([a, b]) => (s = s.replace("{" + a + "}", b)));
    return s;
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function applyLang() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = RTL_LANGS.includes(state.lang) ? "rtl" : "ltr";
    $("#q").placeholder = t("search_placeholder");
    $("#btn-external").textContent = t("external");
    $("#btn-deep").textContent = t("deep");
  }
  function applyTheme() { document.body.dataset.theme = state.theme; }

  function coverHtml(item) {
    return item.cover_url ? `<img loading="lazy" decoding="async" src="${esc(item.cover_url)}" alt="">`
                          : `<span aria-hidden="true">📘</span>`;
  }
  function bookCard(b) {
    const chips = [b.format, b.genre, b.language].filter(Boolean).map((x) => `<span class="chip">${esc(x)}</span>`).join("");
    return `<article class="book" data-id="${esc(b.id)}"><div class="cover">${coverHtml(b)}</div>
      <div class="meta"><div class="title">${esc(b.title)}</div><div class="author">${esc(b.author || "")}</div>
      <div class="chips">${chips}</div></div></article>`;
  }

  // صفحه‌ی خالی: موضوع‌ها با هفت کتاب امروز، هر کدام یک ردیف افقی
  async function renderTopics() {
    view.innerHTML = `<div class="loading">${t("loading")}</div>`;
    try {
      const data = await api.topics();
      view.innerHTML = (data.topics || []).map((g) => `
        <section class="genre"><h2 class="genre-title">${esc(g.genre)}</h2>
          <div class="shelf">${g.books.map((b) => `
            <article class="shelf-card" data-id="${esc(b.id)}">
              <div class="shelf-cover">${coverHtml(b)}</div>
              <div class="shelf-title">${esc(b.title)}</div>
              <div class="shelf-author">${esc(b.author)}</div></article>`).join("")}
          </div></section>`).join("") || `<div class="empty">${t("no_results")}</div>`;
    } catch (e) { view.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  }

  async function runSearch(reset) {
    if (state.loading || state.end) return;
    state.loading = true;
    if (reset) { state.offset = 0; state.items = []; state.end = false; view.innerHTML = `<div class="loading">${t("loading")}</div>`; }
    try {
      const data = await api.search(state.q, state.lang, state.offset);
      state.total = data.total ?? state.total;
      state.items = state.items.concat(data.items || []);
      state.offset += (data.items || []).length;
      if (!data.next_offset) state.end = true;
      renderResults();
    } catch (e) {
      view.innerHTML = e.status === 429
        ? `<div class="empty"><b>${t("limit_title")}</b><br>${t("limit_text")}<br><br><button class="btn-primary" id="sub">${t("activate")}</button></div>`
        : `<div class="empty">${esc(e.message)}</div>`;
    } finally { state.loading = false; }
  }

  function renderResults() {
    if (!state.items.length) { view.innerHTML = `<div class="empty">${t("no_results")}</div>`; return; }
    view.innerHTML = `<div class="summary">${t("results", { n: state.total || state.items.length })}</div>
      <section class="results">${state.items.map(bookCard).join("")}</section>`;
  }

  async function openBook(id) {
    view.innerHTML = `<div class="loading">${t("loading")}</div>`;
    try {
      const b = await api.details(id, state.lang);
      view.innerHTML = `<button class="back" id="back">‹</button>
        <div class="detail-cover">${coverHtml(b)}</div>
        <h1 class="detail-title">${esc(b.title)}</h1><div class="detail-author">${esc(b.author || "")}</div>
        <div class="summary-box"><b>${t("summary")}</b><br>${esc(b.summary || "")}</div>
        <button class="btn-primary" id="dl">${t("download")}</button>`;
      $("#back").onclick = () => (state.q ? renderResults() : renderTopics());
      $("#dl").onclick = () => window.open(b.download_url, "_blank");
    } catch (e) { view.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  }

  function bindEvents() {
    let timer;
    $("#q").addEventListener("input", (e) => {
      state.q = e.target.value.trim();
      $("#search-actions").hidden = state.q.length < 3;
      clearTimeout(timer);
      if (state.q.length < APP_CONFIG.minQueryChars) { renderTopics(); return; }
      timer = setTimeout(() => runSearch(true), APP_CONFIG.debounceMs);
    });
    view.addEventListener("click", (e) => {
      const card = e.target.closest(".book, .shelf-card");
      if (card) openBook(card.dataset.id);
    });
    window.addEventListener("scroll", () => {
      if (state.q && state.items.length && innerHeight + scrollY > document.body.offsetHeight - 400) runSearch(false);
    }, { passive: true });
    $("#lang").addEventListener("change", (e) => { state.lang = e.target.value; localStorage.setItem("lang", state.lang); applyLang(); });
    $("#theme").addEventListener("change", (e) => { state.theme = e.target.value; localStorage.setItem("theme", state.theme); applyTheme(); });
  }

  function fillSelects() {
    const langSel = $("#lang");
    Object.keys(I18N).forEach((code) => langSel.insertAdjacentHTML("beforeend", `<option value="${code}">${code}</option>`));
    langSel.value = state.lang;
    $("#theme").innerHTML = `<option value="book">Book</option><option value="mono">Mono</option>`;
    $("#theme").value = state.theme;
  }

  async function loadCounts() {
    try {
      const c = await api.counts();
      $("#count-internal").textContent = `${t("internal_books")}: ${Number(c.internal).toLocaleString()}`;
      $("#count-external").textContent = `${t("external_books")}: ${c.external}`;
    } catch (_) { /* شمارش خطا، برنامه را متوقف نمی‌کند */ }
  }

  if (window.Telegram && Telegram.WebApp) { Telegram.WebApp.ready(); Telegram.WebApp.expand(); }
  fillSelects(); applyLang(); applyTheme(); bindEvents(); loadCounts(); renderTopics();
})();
