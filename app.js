(function () {
  const $ = (id) => document.getElementById(id);
  const tg = window.Telegram && Telegram.WebApp;
  const view = $("view");
  const THEMES = ["book", "mono", "night", "ocean", "graphite"];
  const EXTRA = {
    en: { vip: "Subscribers only", deep_only: "Deep search is for subscribers. Activate your subscription to unlock it.", ext_later: "External search", size: "Size", summary_unavailable: "Summary is not available yet." },
    fa: { vip: "ویژه‌ی اشتراکی", deep_only: "جستجوی عمیق مخصوص کاربران اشتراکی است. برای دسترسی، اشتراک فعال کنید.", ext_later: "جستجوی خارجی", size: "حجم", summary_unavailable: "خلاصه هنوز آماده نیست." }
  };
  const S = {
    lang: localStorage.getItem("lang") || APP_CONFIG.defaultLang || "en",
    theme: localStorage.getItem("theme") || "book",
    q: "", items: [], next: null, mode: "shelf", busy: false, paying: false
  };

  const t = (k, v) => {
    let s = (I18N[S.lang] || I18N.en)[k] || (EXTRA[S.lang] || EXTRA.en)[k] || I18N.en[k] || (EXTRA.en)[k] || k;
    if (v) for (const [a, b] of Object.entries(v)) s = s.replace("{" + a + "}", b);
    return s;
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Number(n || 0).toLocaleString();

  function openLink(url) {
    if (!url) return;
    if (tg && tg.openTelegramLink && url.startsWith("https://t.me/")) tg.openTelegramLink(url);
    else window.open(url, "_blank");
  }
  function requestSubscribe() {
    try { if (tg && tg.initData && tg.sendData) { tg.sendData("subscribe"); return; } } catch (_) {}
    openLink(APP_CONFIG.subscribeLink);
  }

  function applyAll() {
    document.documentElement.lang = S.lang;
    document.documentElement.dir = RTL_LANGS.includes(S.lang) ? "rtl" : "ltr";
    document.body.dataset.theme = S.theme;
    $("q").placeholder = t("search_placeholder");
    $("lbl-internal").textContent = t("stat_internal");
    $("lbl-external").textContent = t("stat_external");
    $("btn-ext").textContent = t("external");
    $("btn-deep-t").textContent = t("deep");
    $("deep-badge").textContent = S.paying ? "" : t("vip");
    ["home", "search", "support", "donate"].forEach((k) => ($("nav-t-" + k).textContent = t("nav_" + k)));
  }

  function coverHtml(b) {
    if (b.cover_url) return `<img loading="lazy" decoding="async" src="${esc(b.cover_url)}" alt="">`;
    const attr = b.id ? ` data-cover-id="${esc(b.id)}"` : "";
    return `<div class="ph"${attr}><span class="ph-title">${esc(b.title || "")}</span><span class="ph-author">${esc(b.author || "")}</span></div>`;
  }
  async function hydrateCovers(root) {
    const els = [...root.querySelectorAll("[data-cover-id]")];
    if (!els.length || !api.covers) return;
    const ids = [...new Set(els.map((e) => e.dataset.coverId))].slice(0, 40);
    try {
      const { covers } = await api.covers(ids);
      els.forEach((el) => {
        const url = covers[el.dataset.coverId];
        if (!url) return;
        const img = new Image();
        img.decoding = "async"; img.alt = "";
        img.onload = () => el.replaceWith(img);
        img.src = url;
      });
    } catch (_) { /* کاور اختیاری است؛ پلیس‌هولدر می‌ماند */ }
  }

  function rowHtml(b) {
    const chips = [b.format, b.language].filter(Boolean).map((x) => `<span class="chip">${esc(x)}</span>`).join("");
    const data = b.id ? `data-id="${esc(b.id)}"` : `data-link="${esc(b.download_url || "")}"`;
    return `<article class="row" ${data}>
      <div class="cover">${coverHtml(b)}</div>
      <div class="rm">
        <h3 class="rt">${esc(b.title)}</h3>
        <div class="ra">${esc(b.author || "")}</div>
        <div class="chips">${chips}</div>
        <span class="act">${esc(t("download"))}</span>
      </div>
    </article>`;
  }

  function showShelf() {
    S.mode = "shelf";
    setNav("home");
    view.innerHTML = `<div class="skel-wrap"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>`;
    api.topics().then((d) => {
      const books = d.books || [];
      if (S.mode !== "shelf") return;
      view.innerHTML = books.length
        ? `<section class="list">${books.map(rowHtml).join("")}</section>`
        : `<div class="empty"><div class="big">📚</div><p>${esc(t("topics_empty"))}</p></div>`;
      hydrateCovers(view);
    }).catch((e) => handleErr(e, "shelf"));
  }

  function renderResults() {
    if (!S.items.length) {
      view.innerHTML = `<div class="empty"><div class="big">🔎</div><p>${esc(t("no_results"))}</p></div>`;
      return;
    }
    view.innerHTML = `<div class="summary">${esc(t("results_count", { n: num(S.items.length) }))}</div>
      <section class="list">${S.items.map(rowHtml).join("")}</section>`;
    hydrateCovers(view);
  }

  function showLimit() {
    view.innerHTML = `<div class="empty"><div class="big">⏳</div><h3>${esc(t("limit_title"))}</h3><p>${esc(t("limit_text"))}</p>
      <button class="primary-btn" id="sub" type="button">${esc(t("subscribe"))}</button></div>`;
    $("sub").onclick = requestSubscribe;
  }
  function showDeepLocked() {
    view.innerHTML = `<div class="empty"><div class="big">🔒</div><p>${esc(t("deep_only") || EXTRA[S.lang]?.deep_only || EXTRA.en.deep_only)}</p>
      <button class="primary-btn" id="sub" type="button">${esc(t("subscribe"))}</button></div>`;
    $("sub").onclick = requestSubscribe;
  }
  function handleErr(e, mode) {
    if (e && e.status === 429) return showLimit();
    if (e && e.status === 403) return showDeepLocked();
    view.innerHTML = `<div class="empty"><p>${esc(t("error"))}</p><button class="primary-btn" id="retry" type="button">${esc(t("retry"))}</button></div>`;
    $("retry").onclick = () => (mode === "internal" ? runInternal(true) : mode === "shelf" ? showShelf() : runOuter(mode));
  }

  async function runInternal(reset) {
    if (S.busy || !S.q) return;
    setNav("search");
    S.busy = true;
    if (reset) { S.items = []; S.next = 0; view.innerHTML = `<div class="loader" aria-label="loading"><span></span><span></span><span></span></div>`; }
    try {
      const d = await api.search(S.q, S.lang, S.next || 0);
      S.items = S.items.concat(d.items || []);
      S.next = d.next_offset;
      S.mode = "internal";
      renderResults();
    } catch (e) { handleErr(e, "internal"); }
    finally { S.busy = false; }
  }

  async function runOuter(mode) {
    if (!S.q) return;
    if (mode === "deep" && !S.paying) return showDeepLocked();
    view.innerHTML = `<div class="loader" aria-label="loading"><span></span><span></span><span></span></div>`;
    try {
      const d = await api.external(S.q, S.lang, mode);
      S.items = d.items || [];
      S.next = null;
      S.mode = mode;
      renderResults();
    } catch (e) { handleErr(e, mode); }
  }

  async function openBook(id) {
    view.innerHTML = `<div class="skel-wrap"><div class="skel detail-skel"></div></div>`;
    try {
      const b = await api.details(id, S.lang);
      const f = b.facts || {};
      const facts = [["language", f.language], ["format", f.format], ["size", f.size], ["author", f.author]]
        .filter((x) => x[1]).map(([k, v]) => `<div class="fact"><span>${esc(t(k))}</span><b>${esc(v)}</b></div>`).join("");
      const summary = b.summary ? `<p>${esc(b.summary)}</p>` : `<p class="muted">${esc(t("summary_unavailable"))}</p>`;
      const hl = (b.highlights || []).map((x) => `<li>${esc(x)}</li>`).join("");
      view.innerHTML = `<button class="back" data-back type="button">‹ ${esc(t("back"))}</button>
        <div class="detail">
          <div class="hero"><div class="cover big">${coverHtml(b)}</div></div>
          <h1 class="dtitle">${esc(b.title)}</h1>
          <div class="dby">${esc(b.author || "")}</div>
          <div class="facts">${facts}</div>
          <section class="card"><h3>${esc(t("summary"))}</h3>${summary}${hl ? `<ul class="hl">${hl}</ul>` : ""}</section>
          <button class="primary-btn" id="dl" type="button">${esc(t("download"))}</button>
        </div>`;
      view.querySelector("[data-back]").onclick = () => (S.q ? renderResults() : showShelf());
      $("dl").onclick = () => openLink(b.download_url);
      hydrateCovers(view);
    } catch (e) { handleErr(e, S.mode); }
  }

  function setNav(name) {
    ["home", "search", "support", "donate"].forEach((k) => $("nav-" + k).classList.toggle("active", k === name));
  }
  function setActions(show) { $("actions").hidden = !show; $("clear").hidden = !S.q; }

  function bindEvents() {
    let timer;
    $("q").addEventListener("input", (e) => {
      S.q = e.target.value.trim();
      $("clear").hidden = !S.q;
      clearTimeout(timer);
      if (!S.q) { setActions(false); showShelf(); return; }
      if ([...S.q].length < APP_CONFIG.minQueryChars) return;
      setActions(true);
      timer = setTimeout(() => runInternal(true), APP_CONFIG.debounceMs || 300);
    });
    $("q").enterKeyHint = "search";
    $("q").addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); if (S.q) { setActions(true); runInternal(true); } }
    });
    $("clear").onclick = () => { $("q").value = ""; S.q = ""; setActions(false); showShelf(); $("q").focus(); };
    $("btn-ext").onclick = () => runOuter("external");
    $("btn-deep").onclick = () => runOuter("deep");
    view.addEventListener("click", (e) => {
      const row = e.target.closest(".row");
      if (!row) return;
      if (row.dataset.id) return openBook(row.dataset.id);
      if (row.dataset.link) openLink(row.dataset.link);
    });
    window.addEventListener("scroll", () => {
      if (S.mode === "internal" && S.next != null && !S.busy &&
          innerHeight + scrollY > document.body.offsetHeight - 500) runInternal(false);
    }, { passive: true });

    $("nav-home").onclick = () => { $("q").value = ""; S.q = ""; setActions(false); showShelf(); window.scrollTo({ top: 0, behavior: "smooth" }); };
    $("nav-search").onclick = () => { window.scrollTo({ top: 0, behavior: "smooth" }); $("q").focus(); };
    $("nav-support").onclick = () => openLink(APP_CONFIG.supportLink);
    $("nav-donate").onclick = () => openLink(APP_CONFIG.donateLink);

    $("lang").addEventListener("change", (e) => {
      S.lang = e.target.value; localStorage.setItem("lang", S.lang); applyAll();
      if (S.mode === "shelf") showShelf(); else renderResults();
    });
    $("theme").addEventListener("change", (e) => {
      S.theme = e.target.value; localStorage.setItem("theme", S.theme); applyAll();
    });
  }

  function fillSelects() {
    $("lang").innerHTML = LANGS.map((l) => `<option value="${l.code}">${esc(l.name)}</option>`).join("");
    $("lang").value = S.lang;
    $("theme").innerHTML = THEMES.map((th) => `<option value="${th}">${th}</option>`).join("");
    $("theme").value = S.theme;
  }

  function loadCounts() {
    api.counts().then((d) => {
      S.paying = !!d.paying;
      if (d.internal != null) $("count-internal").textContent = num(d.internal);
      if (d.external) $("count-external").textContent = d.external;
      applyAll();
    }).catch(() => {});
  }

  if (tg) { tg.ready(); tg.expand(); }
  fillSelects();
  applyAll();
  bindEvents();
  loadCounts();
  showShelf();
  const fl = $("float-ad");
  try { if (window.ads && ads.mountBanner) ads.mountBanner(fl, "small"); } catch (_) {}
})();
