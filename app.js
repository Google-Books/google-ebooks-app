(function () {
  const $ = (s) => document.querySelector(s);
  const tg = window.Telegram && Telegram.WebApp;
  if (tg) { tg.ready(); tg.expand(); }

  const THEMES = ["book", "mono", "night", "ocean", "graphite"];
  const PH = ["📘", "📗", "📙", "📕", "📖"];

  const LS = {
    get(k, d) { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const today = () => new Date().toISOString().slice(0, 10);
  const used = (kind) => Number(LS.get(kind + ":" + today(), 0));
  const bump = (kind) => LS.set(kind + ":" + today(), used(kind) + 1);

  const S = {
    lang: LS.get("lang", APP_CONFIG.defaultLang),
    theme: LS.get("theme", "book"),
    q: "", session: false, mode: "home",
    offset: 0, total: 0, shown: 0, busy: false, end: false, run: 0,
    topics: null, snap: null, retry: null,
  };
  const view = $("#view"), input = $("#q"), clearBtn = $("#clear"), actions = $("#actions");

  const t = (k, v) => {
    let s = (I18N[S.lang] || I18N.en)[k] ?? I18N.en[k] ?? k;
    if (v) for (const [a, b] of Object.entries(v)) s = s.replace("{" + a + "}", b);
    return s;
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Number(n || 0).toLocaleString(S.lang === "en" ? "en-US" : S.lang);

  window.__phFallback = (img) => { img.outerHTML = '<span class="ph" aria-hidden="true">📖</span>'; };
  const placeholder = (b) => {
    let h = 0; for (const c of String(b.id || b.title || "")) h = (h + c.charCodeAt(0)) % 997;
    return `<span class="ph" aria-hidden="true">${PH[h % PH.length]}</span>`;
  };
  const cover = (b) => b.cover_url
    ? `<img loading="lazy" decoding="async" src="${esc(b.cover_url)}" alt="" onerror="__phFallback(this)">`
    : placeholder(b);
  const chipsOf = (b) => [b.format, b.genre, b.language].filter(Boolean)
    .map((x) => `<span class="chip">${esc(x)}</span>`).join("");
  const bookCard = (b) => `<button class="book" data-id="${esc(b.id)}" type="button">
      <div class="cover">${cover(b)}</div>
      <div class="bt">${esc(b.title)}</div>
      <div class="ba">${esc(b.author || "")}</div></button>`;

  function openLink(url) {
    if (!url) return;
    if (tg && url.startsWith("https://t.me/") && tg.openTelegramLink) tg.openTelegramLink(url);
    else if (tg && tg.openLink) tg.openLink(url);
    else window.open(url, "_blank", "noopener");
  }
  function toast(msg) {
    const el = $("#toast"); el.textContent = msg; el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 2200);
  }
  function showLimit() {
    $("#m-title").textContent = t("limit_title");
    $("#m-text").textContent = t("limit_text");
    $("#m-sub").textContent = t("subscribe");
    $("#m-close").textContent = t("close");
    $("#modal").hidden = false;
  }
  function showError(retry) {
    S.retry = retry;
    stopObserver();
    view.innerHTML = `<div class="empty"><div class="big">📡</div><p>${t("error")}</p>
      <button class="big-btn" data-retry type="button">${t("retry")}</button></div>`;
  }

  /* ---------- ad slots (lazy mounted when visible) ---------- */
  const slotIO = "IntersectionObserver" in window
    ? new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { slotIO.unobserve(e.target); mountSlot(e.target); }
      }), { rootMargin: "200px" })
    : null;
  function mountSlot(el) {
    if (el.dataset.mounted) return;
    el.dataset.mounted = "1";
    const kind = el.dataset.kind === "auto" ? ads.bySize() : el.dataset.kind;
    if (kind === "native") ads.mountNative(el); else ads.mountBanner(el, kind);
  }
  function mountSlots(root) {
    root.querySelectorAll(".ad-slot:not([data-mounted])").forEach((el) => (slotIO ? slotIO.observe(el) : mountSlot(el)));
  }
  const adSlot = (kind = "auto") => { const d = document.createElement("div"); d.className = "ad-slot"; d.dataset.kind = kind; return d; };

  function mountFloat() {
    const el = $("#float-ad"); el.hidden = false;
    if (!el.dataset.mounted) { el.dataset.mounted = "1"; ads.mountBanner(el, ads.bySize()); }
  }

  /* ---------- live counters ---------- */
  function loadCounts() {
    api.counts().then((d) => {
      if (d.internal != null) $("#count-internal").textContent = num(d.internal);
      if (d.external) $("#count-external").textContent = d.external;
    }).catch(() => {});
  }

  /* ---------- home (topics) ---------- */
  async function showHome() {
    stopObserver(); S.mode = "home"; actions.hidden = true; $("#float-ad").hidden = true;
    if (!S.topics) {
      view.innerHTML = `<div class="skel-wrap">${'<div class="skel"></div>'.repeat(3)}</div>`;
      try { S.topics = (await api.topics()).topics || []; }
      catch (e) { return showError(showHome); }
    }
    if (!S.topics.length) { view.innerHTML = `<div class="empty"><p>${t("topics_empty")}</p></div>`; return; }
    view.innerHTML = S.topics.map((g) => `
      <section class="genre"><h2>${esc(g.genre)}</h2>
        <div class="shelf">${g.books.slice(0, APP_CONFIG.topicBooks).map(bookCard).join("")}
          <div class="shelf-end ad-slot" data-kind="square"></div>
        </div></section>`).join("") + `<div class="ad-slot" data-kind="square"></div>`;
    mountSlots(view);
  }

  /* ---------- search ---------- */
  function onInput() {
    const raw = input.value, q = raw.trim();
    clearBtn.hidden = !raw;
    clearTimeout(onInput.t);
    onInput.t = setTimeout(() => {
      if (!q) { S.session = false; S.q = ""; return showHome(); }
      if ([...q].length < APP_CONFIG.minQueryChars || q === S.q) return;
      runSearch(q);
    }, APP_CONFIG.debounceMs);
  }

  async function runSearch(q) {
    if (!S.session) {
      if (used("internal") >= APP_CONFIG.dailyInternalSearchLimit) return showLimit();
      bump("internal"); S.session = true;
    }
    S.q = q; S.mode = "internal"; S.run++;
    startResults();
    await loadMore(S.run);
  }

  function startResults() {
    S.offset = 0; S.total = 0; S.shown = 0; S.end = false;
    actions.hidden = false; $("#float-ad").hidden = true;
    const note = used("internal") >= APP_CONFIG.dailyInternalSearchLimit ? `<div class="notice">${t("limit_used")}</div>` : "";
    view.innerHTML = `${note}<div class="rhead" id="rhead"></div><div id="rlist"></div><div id="end"></div><div id="sentinel" style="height:1px"></div>`;
    observeSentinel();
  }

  async function loadMore(run) {
    if (S.busy || S.end) return;
    S.busy = true;
    try {
      const d = await api.search(S.q, S.lang, S.offset, APP_CONFIG.pageSize);
      if (run !== S.run) return;
      const items = d.items || [];
      S.total = d.total ?? S.total;
      S.offset += items.length;
      S.end = items.length === 0 || S.offset >= S.total;
      appendRows(items);
      updateHead();
      if (S.end) renderEnd();
    } catch (e) {
      if (run === S.run) showError(() => { S.end = false; loadMore(run); });
    } finally { S.busy = false; }
  }

  function appendRows(items) {
    const list = $("#rlist"); if (!list) return;
    const frag = document.createDocumentFragment();
    items.forEach((b) => {
      if (S.shown > 0 && S.shown % 5 === 0) frag.appendChild(adSlot("auto"));
      const row = document.createElement("button");
      row.className = "row"; row.type = "button"; row.dataset.id = b.id;
      row.innerHTML = `<div class="rc">${cover(b)}</div><div class="rm">
        <div class="rt">${esc(b.title)}</div><div class="ra">${esc(b.author || "")}</div>
        <div class="chips">${chipsOf(b)}</div></div>`;
      frag.appendChild(row); S.shown++;
    });
    list.appendChild(frag);
    mountSlots(list);
  }

  function updateHead() { const h = $("#rhead"); if (h) h.textContent = t("results_count", { n: num(S.total) }); }

  function renderEnd() {
    const end = $("#end"); if (!end) return;
    if (S.total === 0) return renderNotFound();
    if (S.total > 13) end.innerHTML = `<div class="ad-slot" data-kind="native"></div>`;
    else if (S.total >= 10) end.innerHTML = `<div class="ad-slot" data-kind="square"></div>`;
    mountSlots(end);
  }

  function renderNotFound() {
    stopObserver(); actions.hidden = true;
    view.innerHTML = `<div class="empty"><div class="big">🔎</div><p>${t("no_results")}</p>
      <button class="big-btn" data-ext="external" type="button">${t("external")}</button>
      <button class="big-btn alt" data-ext="deep" type="button">${t("deep")}</button>
      <div class="ad-slot" data-kind="square"></div></div>`;
    mountSlots(view);
  }

  async function runExternal(mode) {
    if (used("external") >= APP_CONFIG.dailyExternalSearchLimit) return showLimit();
    bump("external");
    S.mode = "external"; S.run++; stopObserver(); S.shown = 0; S.total = 0;
    actions.hidden = false;
    view.innerHTML = `<div class="skel-wrap">${'<div class="skel"></div>'.repeat(3)}</div>`;
    try {
      const d = await api.external(S.q, S.lang, mode);
      const items = d.items || [];
      S.total = d.total ?? items.length; S.end = true;
      view.innerHTML = `<div class="rhead" id="rhead"></div><div id="rlist"></div><div id="end"></div>`;
      appendRows(items); updateHead(); renderEnd();
    } catch (e) { showError(() => runExternal(mode)); }
  }

  /* ---------- detail ---------- */
  function clampWords(text, n) {
    const w = String(text).trim().split(/\s+/);
    return w.length > n ? w.slice(0, n).join(" ") + "…" : w.join(" ");
  }
  function detailHtml(b) {
    const facts = [["author", b.author], ["format", b.format], ["genre", b.genre], ["language", b.language]]
      .filter(([, v]) => v).map(([k, v]) => `<dt>${t(k)}</dt><dd>${esc(v)}</dd>`).join("");
    return `<article class="detail">
      <button class="back" data-back type="button">‹ ${t("back")}</button>
      <div class="hero">${cover(b)}</div>
      <button class="primary-btn" data-link="${esc(b.telegram_link || "")}" type="button">${t("download")}</button>
      <h1>${esc(b.title)}</h1>
      <div class="by">${esc(b.author || "")}</div>
      <div class="chips">${chipsOf(b)}</div>
      <section class="summary"><h3>${t("summary")}</h3><p>${esc(clampWords(b.summary || "", APP_CONFIG.summaryMaxWords))}</p></section>
      <dl class="facts">${facts}</dl></article>`;
  }
  async function showDetail(id) {
    S.snap = { html: view.innerHTML, mode: S.mode, total: S.total };
    stopObserver(); actions.hidden = true; window.scrollTo({ top: 0 });
    view.innerHTML = `<div class="skel" style="flex:none;width:100%;max-width:420px;height:60vh;margin:6px auto;border-radius:22px"></div>`;
    mountFloat();
    try { view.innerHTML = detailHtml(await api.details(id, S.lang)); }
    catch (e) { showError(() => showDetail(id)); }
  }
  function restore() {
    if (!S.snap) return showHome();
    view.innerHTML = S.snap.html; S.mode = S.snap.mode; S.total = S.snap.total; S.snap = null;
    view.querySelectorAll(".ad-slot").forEach((el) => { delete el.dataset.mounted; el.innerHTML = ""; });
    $("#float-ad").hidden = true;
    actions.hidden = S.mode === "home";
    if (S.mode === "internal") observeSentinel();
    mountSlots(view);
    window.scrollTo({ top: 0 });
  }

  /* ---------- infinite scroll ---------- */
  let io = null;
  function stopObserver() { if (io) { io.disconnect(); io = null; } }
  function observeSentinel() {
    stopObserver();
    const s = $("#sentinel");
    if (!s || !("IntersectionObserver" in window)) return;
    io = new IntersectionObserver((es) => { if (es[0].isIntersecting) loadMore(S.run); }, { rootMargin: "400px" });
    io.observe(s);
  }

  async function openFromResult(id) {
    toast(t("sending_book"));
    try { openLink((await api.details(id, S.lang)).telegram_link); }
    catch (e) { toast(t("error")); }
  }

  /* ---------- events ---------- */
  view.addEventListener("click", (e) => {
    const book = e.target.closest(".book"); if (book) return showDetail(book.dataset.id);
    const row = e.target.closest(".row"); if (row) return openFromResult(row.dataset.id);
    const dl = e.target.closest("[data-link]"); if (dl) { toast(t("sending_book")); return openLink(dl.dataset.link); }
    const ext = e.target.closest("[data-ext]"); if (ext) return runExternal(ext.dataset.ext);
    if (e.target.closest("[data-back]")) return restore();
    if (e.target.closest("[data-retry]") && S.retry) return S.retry();
  });

  input.addEventListener("input", onInput);
  clearBtn.addEventListener("click", () => { input.value = ""; input.focus(); onInput(); });
  $("#btn-external").addEventListener("click", () => runExternal("external"));
  $("#btn-deep").addEventListener("click", () => runExternal("deep"));
  $("#m-sub").addEventListener("click", () => openLink(APP_CONFIG.subscribeLink));
  $("#m-close").addEventListener("click", () => ($("#modal").hidden = true));
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") $("#modal").hidden = true; });
  window.addEventListener("scroll", () => $(".topbar").classList.toggle("scrolled", scrollY > 4), { passive: true });

  function fillSelects() {
    $("#lang").innerHTML = LANGS.map((l) => `<option value="${l.code}"${l.code === S.lang ? " selected" : ""}>${l.name}</option>`).join("");
    $("#theme").innerHTML = THEMES.map((th) => `<option value="${th}"${th === S.theme ? " selected" : ""}>${t("theme_" + th)}</option>`).join("");
  }
  function applyAll() {
    document.documentElement.lang = S.lang;
    document.documentElement.dir = RTL_LANGS.includes(S.lang) ? "rtl" : "ltr";
    document.body.dataset.theme = S.theme;
    input.placeholder = t("search_placeholder");
    $("#btn-external").textContent = t("external");
    $("#btn-deep").textContent = t("deep");
    $("#lbl-internal").textContent = t("stat_internal");
    $("#lbl-external").textContent = t("stat_external");
    fillSelects();
  }
  $("#lang").addEventListener("change", (e) => {
    S.lang = e.target.value; LS.set("lang", S.lang); S.topics = null; applyAll(); loadCounts();
    if (S.mode === "home") showHome();
    else if (S.mode === "internal" && S.q) { S.run++; startResults(); loadMore(S.run); }
  });
  $("#theme").addEventListener("change", (e) => { S.theme = e.target.value; LS.set("theme", S.theme); applyAll(); });

  /* ---------- background: drifting golden motes ---------- */
  function startBg() {
    const c = $("#bg");
    if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = c.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2);
    let W, H, motes = [], raf = 0;
    const make = () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.6 + 0.8) * dpr,
      v: (Math.random() * 0.25 + 0.06) * dpr, p: Math.random() * 6.28 });
    function resize() {
      W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr;
      c.style.width = innerWidth + "px"; c.style.height = innerHeight + "px";
      motes = Array.from({ length: Math.min(40, Math.round(innerWidth / 12)) }, make);
    }
    function frame() {
      const col = getComputedStyle(document.body).getPropertyValue("--accent").trim() || "#888";
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = col; ctx.globalAlpha = 0.35;
      for (const m of motes) {
        m.p += 0.01; m.y -= m.v; m.x += Math.sin(m.p) * 0.4 * dpr;
        if (m.y < -4) Object.assign(m, make(), { y: H + 4 });
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.2832); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }
    resize(); addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => {
      cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(frame);
    });
    raf = requestAnimationFrame(frame);
  }

  applyAll();
  startBg();
  loadCounts();
  setInterval(loadCounts, 15000);
  showHome();
})();
