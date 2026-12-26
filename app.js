// Google eBooks — منطق برنامه (نسخه‌ی ۲).
// جستجوی داخلی سریع اول می‌آید؛ منابع خارجی زیر آن با همان جستجو و بدون دکمه‌ی جداگانه اضافه می‌شوند.
(function () {
  const $ = (id) => document.getElementById(id);
  const tg = window.Telegram && Telegram.WebApp;
  const view = $("view");
  const THEMES = ["book", "mono", "night", "ocean", "graphite"];
  const SLOW_MS = 1200;
  const LOCALE = { en: "en-US", fa: "fa-IR", prs: "fa-AF", ps: "ps-AF", ur: "ur-PK", hi: "hi-IN", bn: "bn-BD",
    zh: "zh-CN", ar: "ar", ru: "ru-RU", es: "es-ES", pt: "pt-BR", fr: "fr-FR", de: "de-DE", ja: "ja-JP",
    ml: "ml-IN", he: "he-IL" };

  const emptyLib = () => ({ items: [], next: null, total: 0, capped: false, state: "idle" });
  const emptyExt = (mode) => ({ items: [], total: 0, state: "idle", mode });

  const S = {
    lang: localStorage.getItem("lang") || APP_CONFIG.defaultLang || "en",
    theme: localStorage.getItem("theme") || "book",
    view: "home",          // home | results | detail
    q: "",
    run: 0,                // شناسه‌ی جستجوی فعلی؛ پاسخ‌های قدیمی نادیده گرفته می‌شوند
    extRun: 0,             // شناسه‌ی درخواست منابع خارجی (عادی یا عمیق)
    lib: emptyLib(),
    ext: emptyExt("external"),
    total: null,
    paying: false,
    slow: false,
    slowTimer: null,
    debounce: null,
    detail: null,          // آخرین صفحه‌ی جزئیات (برای بازسازی هنگام تغییر زبان)
    savedScroll: 0,
  };
  const coverCache = new Map();   // شناسه‌ی کتاب → آدرس کاور | null
  const coverAsked = new Set();

  const t = (k, v) => {
    let s = (I18N[S.lang] || I18N.en)[k] || I18N.en[k] || k;
    if (v) for (const [a, b] of Object.entries(v)) s = s.replace("{" + a + "}", b);
    return s;
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => {
    try { return new Intl.NumberFormat(LOCALE[S.lang] || "en-US").format(Number(n || 0)); }
    catch (_) { return String(n || 0); }
  };
  const hue = (s) => { let h = 0; for (const ch of String(s || "")) h = (h * 31 + ch.codePointAt(0)) % 360; return h; };
  const langName = (code) => {
    const c = String(code || "").toLowerCase();
    const hit = LANGS.find((l) => l.code === c);
    return hit ? hit.name : (code || "");
  };

  function openLink(url, closeAfter) {
    if (!url) return;
    if (tg && tg.openTelegramLink && url.startsWith("https://t.me/")) tg.openTelegramLink(url);
    else window.open(url, "_blank");
    if (closeAfter && tg && tg.close) setTimeout(() => tg.close(), 250);
  }
  function requestSubscribe() {
    try { if (tg && tg.sendData) { tg.sendData("subscribe"); return; } } catch (_) {}
    openLink(APP_CONFIG.subscribeLink);
  }

  // ----- نمایش عمومی -----
  function applyAll() {
    document.documentElement.lang = S.lang;
    document.documentElement.dir = (window.RTL_LANGS || []).includes(S.lang) ? "rtl" : "ltr";
    document.body.dataset.theme = S.theme;
    $("q").placeholder = t("search_placeholder");
    $("go").setAttribute("aria-label", t("search_placeholder"));
    $("donate-top-t").textContent = t("donate_btn");
    $("btn-deep-t").textContent = t("deep");
    $("deep-badge").textContent = S.paying ? "" : "🔒";
    ["home", "search", "support", "donate"].forEach((k) => { $("nav-t-" + k).textContent = t("nav_" + k); });
    renderTotal();
  }
  function renderTotal() {
    $("total-pill").innerHTML = S.total == null ? "…" : t("total_books", { n: `<b>${esc(num(S.total))}</b>` });
  }
  function setActions(show) { $("actions").hidden = !show; }

  // ----- کاور و کارت‌ها -----
  function coverBox(b) {
    const cached = b.id ? coverCache.get(b.id) : undefined;
    const url = b.cover_url || (cached || null);
    if (url) return `<img loading="lazy" decoding="async" src="${esc(url)}" alt="">`;
    const attr = b.id && cached === undefined ? ` data-cover-id="${esc(b.id)}"` : "";
    return `<div class="ph"${attr} style="--h:${hue(b.title)}"><span class="ph-title">${esc(b.title || "")}</span>` +
      (b.author ? `<span class="ph-author">${esc(b.author)}</span>` : "") + `</div>`;
  }
  const libRow = (b) =>
    `<article class="row" data-kind="lib" data-id="${esc(b.id)}"><div class="cover">${coverBox(b)}</div>` +
    `<div class="rm"><h3 class="rt">${esc(b.title || "—")}</h3><div class="ra">${esc(b.author || "")}</div></div></article>`;
  const extRow = (b, i) =>
    `<article class="row" data-kind="ext" data-idx="${i}"><div class="cover">${coverBox(b)}</div>` +
    `<div class="rm"><h3 class="rt">${esc(b.title || "—")}</h3><div class="ra">${esc(b.author || "")}</div></div></article>`;

  async function hydrateCovers(root) {
    const ids = [...new Set([...root.querySelectorAll("[data-cover-id]")].map((e) => e.dataset.coverId))]
      .filter((id) => !coverAsked.has(id)).slice(0, 40);
    if (!ids.length) return;
    ids.forEach((id) => coverAsked.add(id));
    let covers = {};
    try { ({ covers } = await api.covers(ids)); } catch (_) { return; }
    ids.forEach((id) => coverCache.set(id, covers[id] || null));
    for (const el of root.querySelectorAll("[data-cover-id]")) {
      const url = covers[el.dataset.coverId];
      if (!url) continue;
      const img = new Image();
      img.decoding = "async"; img.alt = "";
      img.onload = () => { if (el.isConnected) el.replaceWith(img); };
      img.src = url;
    }
  }

  function errorBox(retry) {
    view.innerHTML = `<button class="back" data-back type="button">‹ ${esc(t("back"))}</button>` +
      `<div class="empty"><p>${esc(t("error"))}</p><button class="primary-btn" id="retry" type="button">${esc(t("retry"))}</button></div>`;
    $("retry").onclick = retry;
  }

  // ----- صفحه‌ی اصلی: کتاب‌های پیشنهادی -----
  function showHome() {
    S.view = "home";
    S.run++; S.extRun++;
    clearTimeout(S.slowTimer); S.slow = false;
    view.innerHTML = `<div class="skel-wrap"><div class="skel"></div><div class="skel"></div></div>`;
    api.topics().then((d) => {
      if (S.view !== "home") return;
      const books = d.books || [];
      view.innerHTML = books.length
        ? `<div class="sec-head">${esc(t("lib_heading"))}</div><section class="list">${books.map(libRow).join("")}</section>`
        : `<div class="empty"><div class="big-ico">📚</div><p>${esc(t("topics_empty"))}</p></div>`;
      hydrateCovers(view);
    }).catch(() => { if (S.view === "home") errorBox(showHome); });
  }

  // ----- جستجو -----
  function startSearch() {
    const q = S.q;
    if ([...q].length < 2) return;
    const id = ++S.run;
    S.view = "results";
    S.lib = { ...emptyLib(), state: "loading" };
    S.ext = { ...emptyExt("external"), state: "loading" };
    S.slow = false;
    clearTimeout(S.slowTimer);
    S.slowTimer = setTimeout(() => { if (id === S.run) { S.slow = true; paintResults(); } }, SLOW_MS);
    setActions(true);
    paintResults();
    fetchLib(id, 0);
    fetchExt(id, "external");
  }

  async function fetchLib(id, offset) {
    if (offset) { S.lib.state = "loading"; paintResults(); }
    try {
      const d = await api.search(S.q, S.lang, offset);
      if (id !== S.run) return;
      S.lib = {
        items: offset ? S.lib.items.concat(d.items || []) : (d.items || []),
        next: d.next_offset ?? null, total: d.total || 0, capped: !!d.capped, state: "done",
      };
    } catch (_) {
      if (id !== S.run) return;
      S.lib.state = "error";
    }
    paintResults();
  }

  async function fetchExt(id, mode) {
    const rid = ++S.extRun;
    S.ext = { items: [], total: 0, state: "loading", mode };
    paintResults();
    try {
      const d = await api.external(S.q, S.lang, mode);
      if (id !== S.run || rid !== S.extRun) return;
      S.ext = { items: d.items || [], total: d.total || 0, state: "done", mode };
    } catch (e) {
      if (id !== S.run || rid !== S.extRun) return;
      S.ext = { items: [], total: 0, state: e && e.status === 403 ? "locked" : "error", mode };
    }
    paintResults();
  }

  function runDeep() {
    if ([...S.q].length < 2) return;
    if (S.view !== "results") startSearch();
    if (!S.paying) {
      S.extRun++;
      S.ext = { items: [], total: 0, state: "locked", mode: "deep" };
      paintResults();
      return;
    }
    fetchExt(S.run, "deep");
  }

  function paintResults() {
    if (S.view !== "results") return;
    const { lib, ext } = S;
    const pendingLib = lib.state === "loading";
    const pendingExt = ext.state === "loading";
    const pending = pendingLib || pendingExt;
    const hasAny = lib.items.length > 0 || ext.items.length > 0;
    const parts = [];

    // شمارش یکپارچه‌ی نتایج به‌صورت متن، نه شماره‌ی صفحه
    const total = (lib.total || 0) + (ext.items.length ? (ext.total || 0) : 0);
    if (hasAny) {
      parts.push(`<div class="summary">${esc(t(lib.capped ? "results_more" : "results_count", { n: num(total) }))}</div>`);
    }

    if (lib.items.length) {
      parts.push(`<div class="sec-head">${esc(t("lib_heading"))}</div>`);
      parts.push(`<section class="list">${lib.items.map(libRow).join("")}</section>`);
    }
    if (pendingLib && !lib.items.length) parts.push(`<div class="loader"><span></span><span></span><span></span></div>`);
    if (lib.state === "error") {
      parts.push(`<div class="ext-status">${esc(t("error"))} <button class="mini-btn" data-retry="lib" type="button">${esc(t("retry"))}</button></div>`);
    }
    if (pendingLib && lib.items.length) parts.push(`<div class="more"><span class="spin"></span></div>`);

    const extHead = ext.mode === "deep" ? t("deep") : t("ext_heading");
    if (ext.state === "loading") {
      parts.push(`<div class="sec-head">${esc(extHead)}</div>`);
      parts.push(`<div class="ext-status"><span class="spin"></span>${esc(t("ext_loading"))}</div>`);
    } else if (ext.state === "error") {
      parts.push(`<div class="sec-head">${esc(extHead)}</div>`);
      parts.push(`<div class="ext-status">${esc(t("ext_failed"))}<button class="mini-btn" data-retry="ext" type="button">${esc(t("ext_retry"))}</button></div>`);
    } else if (ext.state === "locked") {
      parts.push(`<div class="sec-head">${esc(extHead)}</div>`);
      parts.push(`<div class="locked"><p>${esc(t("deep_only"))}</p><button class="primary-btn" data-sub type="button">${esc(t("subscribe"))}</button></div>`);
    } else if (ext.items.length) {
      parts.push(`<div class="sec-head">${esc(extHead)}</div>`);
      parts.push(`<section class="list">${ext.items.map(extRow).join("")}</section>`);
    }

    if (pending && S.slow) parts.push(`<div class="slow">${esc(t("slow_search"))}</div>`);

    const libDone = lib.state === "done" || lib.state === "error";
    const extDone = ext.state === "done" || ext.state === "error" || ext.state === "locked";
    if (!hasAny && !pending && libDone && extDone) {
      parts.push(`<div class="empty"><div class="big-ico">🔎</div><p>${esc(t("no_results"))}</p></div>`);
    }

    view.innerHTML = parts.join("");
    hydrateCovers(view);
  }

  // ----- جزئیات و دانلود -----
  const fact = (label, value) =>
    `<div class="fact"><span>${esc(label)}</span><b>${esc(value || "—")}</b></div>`;

  function renderDetail(detail) {
    S.view = "detail";
    S.detail = detail;
    const b = detail.data;
    const ext = detail.kind === "ext";
    const canDownload = ext ? !!b.bot_link : !!b.download_url;
    view.innerHTML =
      `<button class="back" data-back type="button">‹ ${esc(t("back"))}</button>` +
      `<div class="detail">` +
        `<div class="hero"><div class="cover big">${coverBox(b)}</div></div>` +
        `<h1 class="dtitle">${esc(b.title || "—")}</h1>` +
        `<div class="dby">${esc(b.author || "")}</div>` +
        `<div class="facts">` +
          fact(t("size_label"), b.size) +
          fact(t("type_label"), (b.format || "").toUpperCase()) +
          fact(t("lang_label"), langName(b.language)) +
        `</div>` +
        `<button class="dl-btn" id="dl" type="button" ${canDownload ? "" : "disabled"}>${esc(t("download_book"))}</button>` +
      `</div>`;
    $("dl").onclick = () => (ext ? openLink(b.bot_link, true) : openLink(b.download_url));
    hydrateCovers(view);
  }

  async function openBook(id) {
    if (S.view === "results" || S.view === "home") S.savedScroll = window.scrollY;
    S.view = "detail";
    view.innerHTML = `<div class="skel-wrap"><div class="skel detail-skel"></div></div>`;
    try {
      const b = await api.book(id);
      if (S.view !== "detail") return;
      renderDetail({ kind: "lib", data: { ...b, id } });
    } catch (_) {
      errorBox(() => openBook(id));
    }
  }

  function openExt(i) {
    const item = S.ext.items[i];
    if (!item) return;
    if (S.view === "results" || S.view === "home") S.savedScroll = window.scrollY;
    renderDetail({ kind: "ext", data: item });
  }

  function goBack() {
    if (S.q && [...S.q].length >= 2 && S.lib.state !== "idle") {
      S.view = "results";
      paintResults();
      window.scrollTo(0, S.savedScroll || 0);
    } else {
      showHome();
    }
  }

  // ----- رویدادها -----
  function onQueryInput() {
    S.q = $("q").value.trim();
    $("clear").hidden = !S.q;
    clearTimeout(S.debounce);
    if (!S.q) { setActions(false); showHome(); return; }
    setActions([...S.q].length >= 2);
    if ([...S.q].length < (APP_CONFIG.minQueryChars || 3)) return;
    S.debounce = setTimeout(startSearch, APP_CONFIG.debounceMs || 250);
  }

  function bindEvents() {
    $("q").addEventListener("input", onQueryInput);
    $("q").addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); clearTimeout(S.debounce); startSearch(); }
    });
    $("go").onclick = () => { clearTimeout(S.debounce); startSearch(); $("q").blur(); };
    $("clear").onclick = () => { $("q").value = ""; onQueryInput(); $("q").focus(); };
    $("btn-deep").onclick = runDeep;
    $("donate-top").onclick = () => openLink(APP_CONFIG.donateLink);

    view.addEventListener("click", (e) => {
      const el = e.target.closest("[data-kind],[data-back],[data-retry],[data-sub]");
      if (!el) return;
      if (el.hasAttribute("data-back")) return goBack();
      if (el.hasAttribute("data-sub")) return requestSubscribe();
      if (el.hasAttribute("data-retry")) {
        if (el.dataset.retry === "lib") return fetchLib(S.run, S.lib.items.length ? S.lib.next : 0);
        return fetchExt(S.run, S.ext.mode);
      }
      if (el.dataset.kind === "lib") return openBook(el.dataset.id);
      if (el.dataset.kind === "ext") return openExt(Number(el.dataset.idx));
    });

    // صفحه‌بندی نتایج داخلی هنگام رسیدن به انتهای صفحه
    window.addEventListener("scroll", () => {
      if (S.view !== "results" || !S.lib.next || S.lib.state === "loading") return;
      if (innerHeight + scrollY > document.body.offsetHeight - 700) fetchLib(S.run, S.lib.next);
    }, { passive: true });

    $("nav-home").onclick = () => {
      $("q").value = ""; S.q = ""; $("clear").hidden = true; setActions(false);
      showHome(); window.scrollTo({ top: 0, behavior: "smooth" });
    };
    $("nav-search").onclick = () => { window.scrollTo({ top: 0, behavior: "smooth" }); $("q").focus(); };
    $("nav-support").onclick = () => openLink(APP_CONFIG.supportLink);
    $("nav-donate").onclick = () => openLink(APP_CONFIG.donateLink);

    $("lang").addEventListener("change", (e) => {
      S.lang = e.target.value; localStorage.setItem("lang", S.lang); applyAll();
      if (S.view === "home") showHome();
      else if (S.view === "results") paintResults();
      else if (S.view === "detail" && S.detail) renderDetail(S.detail);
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
      S.total = d.total ?? null;
      applyAll();
    }).catch(() => { S.total = null; renderTotal(); });
  }

  if (tg) { tg.ready(); tg.expand(); }
  fillSelects();
  applyAll();
  bindEvents();
  loadCounts();
  showHome();
  try { if (window.ads && ads.mountBanner) ads.mountBanner($("float-ad"), "small"); } catch (_) {}
})();
