(function () {
  const $ = (s) => document.querySelector(s);
  const tg = window.Telegram && Telegram.WebApp;
  if (tg) { tg.ready(); tg.expand(); }

  const THEMES = ["book", "mono", "night", "ocean", "graphite"];
  const PH = ["📘", "📗", "📙", "📕", "📖"];
  const COUNT_POLL_MS = 60000;

  const LS = {
    get(k, d) { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };

  const S = {
    lang: LS.get("lang", APP_CONFIG.defaultLang),
    theme: LS.get("theme", "book"),
    q: "", mode: "home",
    offset: 0, done: false, shown: 0, busy: false, run: 0,
    topics: null, snap: null, retry: null, paying: false, extDenied: false,
  };
  const view = $("#view"), input = $("#q"), clearBtn = $("#clear"), actions = $("#actions"), hint = $("#hint");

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
  function limitCard() {
    stopObserver(); actions.hidden = true;
    view.innerHTML = `<div class="empty"><div class="big">⏳</div><p>${t("limit_text")}</p>
      <button class="big-btn" data-sub type="button">${t("subscribe")}</button></div>`;
  }
  function showError(retry) {
    S.retry = retry; stopObserver(); actions.hidden = true;
    view.innerHTML = `<div class="empty"><div class="big">📡</div><p>${t("error")}</p>
      <button class="big-btn" data-retry type="button">${t("retry")}</button></div>`;
  }

  /* ---------- ad slots: mounted when they scroll into view ---------- */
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

  /* ---------- counters: same source as the bot (books_stats, cached) ---------- */
  function applyLocks() {
    MODE.deep.closest(".mode").classList.toggle("locked", !S.paying);
    MODE.external.closest(".mode").classList.toggle("locked", S.extDenied);
  }
  function loadCounts() {
    api.counts().then((d) => {
      if (d.internal != null) $("#count-internal").textContent = num(d.internal);
      if (d.external) $("#count-external").textContent = d.external;
      S.paying = !!d.paying; applyLocks();
    }).catch(() => {});
  }

  /* ---------- home: topics ---------- */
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
      if (!q) { hint.hidden = true; S.q = ""; return showHome(); }
      if ([...q].length < APP_CONFIG.minQueryChars) { hint.textContent = t("search_hint"); hint.hidden = false; return; }
      hint.hidden = true;
      if (q === S.q) return;
      runSearch(q);
    }, APP_CONFIG.debounceMs);
  }

  function runSearch(q) {
    S.q = q; S.mode = "search"; S.run++;
    S.offset = 0; S.done = false; S.shown = 0;
    actions.hidden = true; $("#float-ad").hidden = true;
    view.innerHTML = `<div class="rhead" id="rhead"></div><div id="rlist"></div><div id="end"></div><div id="sentinel" style="height:1px"></div>`;
    observeSentinel();
    loadMore(S.run);
  }

  async function loadMore(run) {
    if (S.busy || S.done) return;
    S.busy = true;
    try {
      const d = await api.search(S.q, S.lang, S.offset, APP_CONFIG.pageSize);
      if (run !== S.run) return;
      const items = d.items || [];
      S.done = d.next_offset == null;
      S.offset = d.next_offset ?? S.offset;
      appendRows(items);
      updateHead();
      if (S.done) renderEnd();
    } catch (e) {
      if (run !== S.run) return;
      if (e.status === 429 || e.body?.error === "daily_limit") return limitCard();
      showError(() => { S.done = false; loadMore(run); });
    } finally { S.busy = false; }
  }

  function appendRows(items) {
    const list = $("#rlist"); if (!list) return;
    const frag = document.createDocumentFragment();
    items.forEach((b) => {
      if (S.shown > 0 && S.shown % 5 === 0) frag.appendChild(adSlot("auto"));
      const row = document.createElement("button");
      row.className = "row"; row.type = "button"; row.dataset.id = b.id || "";
      if (!b.id && b.download_url) row.dataset.ext = b.download_url;
      row.innerHTML = `<div class="rc">${cover(b)}</div><div class="rm">
        <div class="rt">${esc(b.title)}</div><div class="ra">${esc(b.author || "")}</div>
        <div class="chips">${chipsOf(b)}</div></div>`;
      frag.appendChild(row); S.shown++;
    });
    list.appendChild(frag);
    mountSlots(list);
  }

  function updateHead() {
    const h = $("#rhead"); if (!h) return;
    h.textContent = S.done ? t("results_count", { n: num(S.shown) }) : t("results_more", { n: num(S.shown) });
  }

  function renderEnd() {
    const end = $("#end"); if (!end) return;
    stopObserver();
    if (S.shown === 0) return renderNotFound();
    actions.hidden = false;
    if (S.shown > 13) end.innerHTML = `<div class="ad-slot" data-kind="native"></div>`;
    else if (S.shown >= 10) end.innerHTML = `<div class="ad-slot" data-kind="square"></div>`;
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
    S.mode = "external"; S.run++; stopObserver(); S.shown = 0; S.done = true;
    view.innerHTML = `<div class="skel-wrap">${'<div class="skel"></div>'.repeat(3)}</div>`;
    try {
      const d = await api.external(S.q, S.lang, mode);
      const items = d.items || [];
      view.innerHTML = `<div class="rhead" id="rhead"></div><div id="rlist"></div><div id="end"></div>`;
      appendRows(items); updateHead(); renderEnd();
      if (!items.length) renderNotFound();
    } catch (e) {
      if (e.status === 429 || e.body?.error === "daily_limit") return limitCard();
      if (e.status === 403) return limitCard();
      if (e.status === 429 || e.body?.error === "daily_limit") { S.extDenied = true; applyLocks(); }
      if (e.status === 404) { toast(t("unavailable")); return renderNotFound(); }
      showError(() => runExternal(mode));
    }
  }

  /* ---------- details ---------- */
  function clampWords(text, n) {
    const w = String(text).trim().split(/\s+/);
    return w.length > n ? w.slice(0, n).join(" ") + "…" : w.join(" ");
  }
  function detailHtml(b, card) {
    const meta = { ...card, ...b };
    const facts = [["author", meta.author], ["format", meta.format], ["genre", meta.genre], ["language", meta.language]]
      .filter(([, v]) => v).map(([k, v]) => `<dt>${t(k)}</dt><dd>${esc(v)}</dd>`).join("");
    const hl = Array.isArray(b.highlights) && b.highlights.length
      ? `<ul class="highlights">${b.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : "";
    return `<article class="detail">
      <button class="back" data-back type="button">‹ ${t("back")}</button>
      <div class="hero">${cover(meta)}</div>
      <button class="primary-btn" data-link="${esc(b.download_url || "")}" type="button">${t("download")}</button>
      <h1>${esc(meta.title)}</h1>
      <div class="by">${esc(meta.author || "")}</div>
      <div class="chips">${chipsOf(meta)}</div>
      <section class="summary"><h3>${t("summary")}</h3><p>${esc(clampWords(b.summary || "", APP_CONFIG.summaryMaxWords))}</p>${hl}</section>
      <dl class="facts">${facts}</dl></article>`;
  }
  async function showDetail(id, card) {
    S.snap = { html: view.innerHTML, mode: S.mode, shown: S.shown, done: S.done, offset: S.offset };
    stopObserver(); actions.hidden = true; window.scrollTo({ top: 0 });
    view.innerHTML = `<div class="skel detail-skel"></div>`;
    mountFloat();
    try { view.innerHTML = detailHtml(await api.details(id, S.lang), card || {}); }
    catch (e) {
      if (e.status === 429 || e.body?.error === "daily_limit") return limitCard();
      showError(() => showDetail(id, card));
    }
  }
  function restore() {
    if (!S.snap) return showHome();
    const s = S.snap; S.snap = null;
    view.innerHTML = s.html; S.mode = s.mode; S.shown = s.shown; S.done = s.done; S.offset = s.offset;
    view.querySelectorAll(".ad-slot").forEach((el) => { delete el.dataset.mounted; el.innerHTML = ""; });
    $("#float-ad").hidden = true;
    actions.hidden = S.mode === "home" || (S.mode === "search" && S.shown === 0);
    if (S.mode === "search" && !S.done) observeSentinel();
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

  async function openBook(id) {
    toast(t("sending_book"));
    try { openLink((await api.book(id)).download_url); }
    catch (e) {
      if (e.status === 429 || e.body?.error === "daily_limit") return showLimit();
      toast(t("error"));
    }
  }

  /* ---------- search modes: one active bar hides the others; empty bar brings them back ---------- */
  const MODE = { internal: $("#q"), external: $("#q-ext"), deep: $("#q-deep") };
  function focusMode(name) {
    document.querySelectorAll(".mode").forEach((el) => el.classList.toggle("off", el.dataset.mode !== name));
  }
  function resetModes() { document.querySelectorAll(".mode").forEach((el) => el.classList.remove("off")); }
  function bindMode(name) {
    const el = MODE[name], box = el.closest(".mode");
    el.addEventListener("focus", () => focusMode(name));
    el.addEventListener("input", () => { if (!el.value.trim()) resetModes(); });
    if (name !== "internal") {
      el.addEventListener("keydown", (e) => { if (e.key === "Enter") runOuter(name); });
      box.querySelector(".go").addEventListener("click", () => runOuter(name));
    }
  }
  function runOuter(name) {
    if (MODE[name].closest(".mode").classList.contains("locked")) return requestSubscribe();
    const q = MODE[name].value.trim();
    if ([...q].length < APP_CONFIG.minQueryChars) return toast(t("search_hint"));
    S.q = q; hint.hidden = true;
    runExternal(name);
  }

  /* ---------- subscribe: same as the bot's subscribe button ---------- */
  function requestSubscribe() {
    try { if (tg && tg.initData && tg.sendData) { tg.sendData("subscribe"); return; } } catch (e) {}
    openLink(APP_CONFIG.subscribeLink);
  }

  /* ---------- events ---------- */
  view.addEventListener("click", (e) => {
    const book = e.target.closest(".book");
    if (book) return showDetail(book.dataset.id, null);
    const row = e.target.closest(".row");
    if (row) return row.dataset.ext ? openLink(row.dataset.ext) : openBook(row.dataset.id);
    const dl = e.target.closest("[data-link]");
    if (dl) { toast(t("sending_book")); return openLink(dl.dataset.link); }
    const ext = e.target.closest("[data-ext]");
    if (ext) return runExternal(ext.dataset.ext);
    if (e.target.closest("[data-back]")) return restore();
    if (e.target.closest("[data-sub]")) return requestSubscribe();
    if (e.target.closest("[data-retry]") && S.retry) return S.retry();
  });

  input.addEventListener("input", onInput);
  bindMode("internal"); bindMode("external"); bindMode("deep");
  $("#nav-home").addEventListener("click", () => { input.value = ""; S.q = ""; hint.hidden = true; clearBtn.hidden = true; resetModes(); showHome(); });
  $("#nav-search").addEventListener("click", () => { resetModes(); window.scrollTo({ top: 0, behavior: "smooth" }); input.focus(); });
  $("#nav-support").addEventListener("click", () => openLink(APP_CONFIG.supportLink));
  $("#nav-donate").addEventListener("click", () => openLink(APP_CONFIG.donateLink));
  clearBtn.addEventListener("click", () => { input.value = ""; input.focus(); onInput(); });
  $("#btn-external").addEventListener("click", () => runExternal("external"));
  $("#btn-deep").addEventListener("click", () => runExternal("deep"));
  $("#m-sub").addEventListener("click", requestSubscribe);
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
    $("#q-ext").placeholder = t("ph_external"); $("#q-deep").placeholder = t("ph_deep");
    $("#tag-internal").textContent = t("mode_internal"); $("#tag-external").textContent = t("mode_external"); $("#tag-deep").textContent = t("mode_deep");
    ["home", "search", "support", "donate"].forEach((k) => ($("#nav-t-" + k).textContent = t("nav_" + k)));
    $("#lbl-internal").textContent = t("stat_internal");
    $("#lbl-external").textContent = t("stat_external");
    $("#lbl-lang").textContent = t("label_language");
    $("#lbl-theme").textContent = t("label_theme");
    $("#btn-external").textContent = t("external");
    $("#btn-deep").textContent = t("deep");
    fillSelects();
  }
  $("#lang").addEventListener("change", (e) => {
    S.lang = e.target.value; LS.set("lang", S.lang); S.topics = null; applyAll(); loadCounts();
    if (S.mode === "home") showHome();
    else if (S.mode === "search" && S.q) runSearch(S.q);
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
  setInterval(loadCounts, COUNT_POLL_MS);
  showHome();
})();
