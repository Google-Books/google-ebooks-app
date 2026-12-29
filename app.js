// Google eBooks — منطق برنامه (نسخه‌ی ۳).
// جستجوی داخلی سریع اول می‌آید و منابع خارجی زیر آن. جستجوی عمیق فقط برای مالک فعال است.
(function () {
  const $ = (id) => document.getElementById(id);
  const tg = window.Telegram && Telegram.WebApp;
  const view = $("view");
  const THEMES = ["book", "mono", "night", "ocean", "graphite"];
  const SLOW_MS = 4000;
  const LIB_BLOCK = 50;          // هر بلوک نتایج تا ۵۰ مورد؛ ادامه فقط با دکمه‌ی «نمایش نتایج بیشتر»          // بعد از این مدت، پیام «کمی طول کشید» نمایش داده می‌شود
  const COUNT_IDLE_MS = 1500;    // جستجوی تایپی وقتی شمرده می‌شود که کاربر این مدت مکث کرده باشد
  const SUPPORT_EVERY = 6;       // هر ششمین جستجوی جدید، پیام حمایت
  const LOCALE = { en: "en-US", fa: "fa-IR", prs: "fa-AF", ps: "ps-AF", ur: "ur-PK", hi: "hi-IN", bn: "bn-BD",
    zh: "zh-CN", ar: "ar", ru: "ru-RU", es: "es-ES", pt: "pt-BR", fr: "fr-FR", de: "de-DE", ja: "ja-JP",
    ml: "ml-IN", he: "he-IL" };

  const SS = window.SearchState;   // منطق خالص جستجو (search_state.js): طبقه‌بندی خطا
  // متن خطای نتایج داخلی بر اساس دسته‌ی خطا (کلیدها در i18n_search.js)
  const LIB_ERROR_KEY = { overloaded: "err_overloaded", timeout: "err_timeout", unavailable: "err_unavailable",
    failed: "err_failed", network: "err_network", vpn: "err_failed" };
  const emptyLib = () => ({ items: [], next: null, total: 0, capped: false, state: "idle", error: "" });
  const emptyExt = (mode) => ({ items: [], total: 0, state: "idle", mode });

  const S = {
    lang: localStorage.getItem("lang") || APP_CONFIG.defaultLang || "en",
    theme: localStorage.getItem("theme") || "book",
    view: "home",           // home | results | detail
    q: "",
    deep: false,            // جستجوی عمیق فعال است؟ (فقط مالک)
    showExt: false,         // آیا فهرست منابع خارجی به‌جای نتایج داخلی نشان داده شود؟
    run: 0,                 // شناسه‌ی جستجوی فعلی؛ پاسخ‌های قدیمی نادیده گرفته می‌شوند
    extRun: 0,
    lib: emptyLib(),
    ext: emptyExt("external"),
    total: null,
    deepAllowed: false,
    paying: false,
    slow: false,
    slowTimer: null,
    debounce: null,
    countTimer: null,
    lastCountedQ: "",
    searchCount: Number(localStorage.getItem("search_count") || 0),
    detail: null,           // آخرین صفحه‌ی جزئیات (برای بازسازی هنگام تغییر زبان)
    savedScroll: 0,
    homeAdShown: false,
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
  const clean = (s) => String(s ?? "").replace(/_+/g, " ").replace(/\s+/g, " ").trim();
  const hue = (s) => { let h = 0; for (const ch of String(s || "")) h = (h * 31 + ch.codePointAt(0)) % 360; return h; };
  const langName = (code) => {
    const c = String(code || "").toLowerCase();
    const hit = LANGS.find((l) => l.code === c);
    return hit ? hit.name : (code || "");
  };

  // ----- پیوندها: همه‌ی دکمه‌های حمایت به همان واکنش دکمه‌ی حمایت داخل ربات می‌روند -----
  // باز کردن لینک بدون بستن برنامه: برنامه پایین می‌رود و کاربر به لینک می‌رسد
  function openLink(url) {
    if (!url) return;
    if (tg && tg.openLink) tg.openLink(url);
    else window.open(url, "_blank");
  }
  function supportUrl() {
    const bot = String(APP_CONFIG.botUsername || "").replace(/^@/, "");
    return `https://t.me/${bot}?start=donate`;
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
    renderTotal();
  }
  function renderTotal() {
    $("total-pill").innerHTML = S.total == null ? "…" : t("total_books", { n: `<b>${esc(num(S.total))}</b>` });
  }
  function setActions(show) {
    $("actions").hidden = !(show && S.deepAllowed);
    $("btn-deep").classList.toggle("deep-on", S.deep);
  }
  function setMode(name) {
    S.view = name;
    document.body.classList.toggle("detail-mode", name === "detail");
    if (name === "detail") $("support-card").hidden = true;
    setFloat(name === "results");
  }

  // ----- کاور و کارت‌ها -----
  function coverBox(b) {
    const cached = b.id ? coverCache.get(b.id) : undefined;
    const url = b.cover_url || (cached || null);
    if (url) return `<img loading="lazy" decoding="async" src="${esc(url)}" alt="">`;
    const attr = b.id && cached === undefined ? ` data-cover-id="${esc(b.id)}"` : "";
    return `<div class="ph"${attr} style="--h:${hue(b.title)}"><span class="ph-title">${esc(clean(b.title))}</span>` +
      (b.author ? `<span class="ph-author">${esc(b.author)}</span>` : "") + `</div>`;
  }
  const libRow = (b) =>
    `<article class="row" data-kind="lib" data-id="${esc(b.id)}"><div class="cover">${coverBox(b)}</div>` +
    `<div class="rm"><h3 class="rt">${esc(clean(b.title) || "—")}</h3><div class="ra">${esc(b.author || "")}</div></div></article>`;
  const extRow = (b, i) =>
    `<article class="row" data-kind="ext" data-idx="${i}"><div class="cover">${coverBox(b)}</div>` +
    `<div class="rm"><h3 class="rt">${esc(clean(b.title) || "—")}</h3><div class="ra">${esc(b.author || "")}</div></div></article>`;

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
    setMode("results");
    view.innerHTML = `<div class="empty"><p>${esc(t("error"))}</p><button class="primary-btn" id="retry" type="button">${esc(t("retry"))}</button></div>`;
    $("retry").onclick = retry;
  }

  // ----- صفحه‌ی اصلی: خالی؛ هیچ کتابی زیر سرچ‌بار پیشنهاد نمی‌شود -----
  function showHome() {
    setMode("home");
    S.run++; S.extRun++; S.deep = false; S.showExt = false;
    clearTimeout(S.slowTimer); S.slow = false;
    const showAd = !S.homeAdShown;
    S.homeAdShown = true;
    view.innerHTML = showAd ? `<div class="home-ad">${squareHtml()}</div>` : "";
    setFloat(false);
    setActions(false);
  }

  // ----- تبلیغ‌ها: بنر بر اساس عرض صفحه، و مربعی؛ هر کدام در iframe جداگانه تا تنظیماتشان با هم تداخل نکند -----
  const AD_SIZES = { large: [728, 90], medium: [468, 60], small: [320, 50] };
  function adDoc(key, w, h) {
    return `<!doctype html><html><body style="margin:0;background:transparent;display:flex;justify-content:center">` +
      `<script>atOptions={'key':'${key}','format':'iframe','height':${h},'width':${w},'params':{}};</script>` +
      `<script src="https://bauval.org/22/${key}"></script></body></html>`;
  }
  function bannerKind() {
    const w = window.innerWidth;
    return w >= 728 ? "large" : w >= 468 ? "medium" : "small";
  }
  function bannerHtml() {
    const kind = bannerKind();
    const key = APP_CONFIG.bannerKeys && APP_CONFIG.bannerKeys[kind];
    if (!key) return "";
    const [bw, bh] = AD_SIZES[kind];
    return `<div class="ad-slot"><iframe class="ad-frame" width="${bw}" height="${bh}" scrolling="no" frameborder="0" srcdoc="${esc(adDoc(key, bw, bh))}"></iframe></div>`;
  }
  function squareHtml() {
    const key = APP_CONFIG.bannerKeys && APP_CONFIG.bannerKeys.square;
    if (!key) return "";
    return `<div class="ad-slot square"><iframe class="ad-frame" width="300" height="250" scrolling="no" frameborder="0" srcdoc="${esc(adDoc(key, 300, 250))}"></iframe></div>`;
  }
  // بنر اول بعد از نتیجه‌ی دوم، دوم بعد از هفتم، سوم بعد از دوازدهم، و بعد از آن هر پنج نتیجه
  function listWithAds(items, rowFn) {
    return `<section class="list">${items.map((b, i) => rowFn(b, i)).join("")}</section>`;
  }

  // بنر انتهای فهرست: بیش از ۲۰ نتیجه → native؛ ۱۰ تا ۲۰ → مربعی؛ کمتر از ۱۰ → هیچ
  function endAdHtml(count, complete) {
    if (!complete) return "";
    return count > 10 ? nativeHtml() : "";
  }
  function nativeHtml() {
    const src = APP_CONFIG.nativeSrc, id = APP_CONFIG.nativeContainerId;
    if (!src || !id) return "";
    const doc = `<!doctype html><html><body style="margin:0;background:transparent"><div id="${id}"></div>` +
      `<script async data-cfasync="false" src="${src}"></script></body></html>`;
    return `<div class="ad-slot native"><iframe class="ad-frame" width="100%" height="300" scrolling="no" frameborder="0" srcdoc="${esc(doc)}"></iframe></div>`;
  }

  // بنر شناور پایین صفحه: فقط خود بنر، بدون قالب و بدون پس‌زمینه، چسبیده به لبه‌ی پایین.
  // فضای پایین فهرست هم رزرو می‌شود تا آخرین نتیجه زیر بنر پنهان نماند.
  function setFloat(visible) {
    const box = $("float-ad");
    if (!box) return;
    if (visible && !box.dataset.ready) { box.innerHTML = bannerHtml(); box.dataset.ready = "1"; }
    box.hidden = !visible;
    document.body.classList.toggle("float-on", visible);
    document.body.style.setProperty("--float-h", `${AD_SIZES[bannerKind()][1] + 10}px`);
  }
  // قانون: از ۱۰ نتیجه به بالا، وقتی به آخرین نتیجه می‌رسیم بنر شناور حذف می‌شود، چون تبلیغ انتهای فهرست نشان داده می‌شود.
  // کمتر از ۱۰ نتیجه: بنر شناور حتی در آخرین نتیجه هم می‌ماند.
  const FLOAT_HIDE_FROM = 10;
  let endObserver = null;
  function watchListEnd(count) {
    if (endObserver) { endObserver.disconnect(); endObserver = null; }
    const end = $("list-end");
    if (count < FLOAT_HIDE_FROM || !end || !("IntersectionObserver" in window)) { setFloat(true); return; }
    endObserver = new IntersectionObserver((entries) => setFloat(!entries[0].isIntersecting));
    endObserver.observe(end);
  }

  // ----- پیام حمایت -----
  function showSupportCard() {
    $("support-msg").textContent = t("support_msg");
    $("support-go").textContent = t("support_btn");
    $("support-card").hidden = false;
  }

  // شمارش جستجوهای جدید: هر ششمین جستجو پیام حمایت می‌آورد
  function countIfNew() {
    if ([...S.q].length < 2 || S.q === S.lastCountedQ) return;
    S.lastCountedQ = S.q;
    S.searchCount += 1;
    localStorage.setItem("search_count", String(S.searchCount));
    if (S.searchCount % SUPPORT_EVERY === 0) showSupportCard();
  }

  // ----- جستجو -----
  // کنترلرهای درخواست‌های در حال اجرا؛ با جستجوی جدید لغو می‌شوند (پاسخ قدیمی نمایش داده نمی‌شود)
  let libAbort = null, extAbort = null, sugAbort = null, pollTimer = null;
  function abortSearchRequests() {
    clearTimeout(pollTimer);  // تایمر پولینگ زمان‌بندی‌شده‌ی جستجوی قبلی هم لغو شود
    pollTimer = null;
    if (libAbort) libAbort.abort();
    if (extAbort) extAbort.abort();
    // پیشنهاد در حال اجرا هم لازم نیست: جستجوی کامل در اولویت است و نباید با آن رقابت کند
    if (sugAbort) sugAbort.abort();
    libAbort = null;
    extAbort = null;
    sugAbort = null;
  }

  function startSearch(deep) {
    const q = S.q;
    if ([...q].length < 2) return;
    S.deep = !!deep;
    S.showExt = false;
    const id = ++S.run;
    abortSearchRequests();  // بعد از افزایش S.run: پاسخ‌های قدیمی دیگر «جاری» نیستند
    setMode("results");
    S.lib = { ...emptyLib(), state: "loading" };
    // جستجوی خارجی خودکار نیست: فقط با کلیک کاربر (دکمه‌ی آبی) شروع می‌شود. عمیق همچنان خودکار است.
    S.ext = { ...emptyExt(S.deep ? "deep" : "external"), state: "idle" };
    S.slow = false;
    clearTimeout(S.slowTimer);
    S.slowTimer = setTimeout(() => { if (id === S.run) { S.slow = true; paintResults(); } }, SLOW_MS);
    setActions(true);
    paintResults();
    fetchLib(id, 0);
  }

  // تعداد موردی که در درخواست بعدی گرفته می‌شود: تا رسیدن به بلوک ۵۰تایی با اندازه‌ی صفحه، بعد کل بلوک
  const nextLimit = (n) => (n >= LIB_BLOCK ? LIB_BLOCK : Math.min(APP_CONFIG.pageSize, LIB_BLOCK - n));

  async function fetchLib(id, offset, limit) {
    if (offset) { S.lib.state = "loading"; paintResults(); }
    // مرحله: exact = نتایج دقیق، similar = مشابه‌ها، all = مثل قبل (عمیق یا سرور قدیمی)
    let phase = offset ? (S.lib.phase || "all") : (S.deep ? "all" : "exact");
    try {
      const ctrl = new AbortController();
      libAbort = ctrl;
      const ask = (stage) => api.search(S.q, S.lang, offset, S.deep ? "deep" : "", ctrl.signal, limit, stage);
      let d = null;
      if (phase !== "all") {
        try { d = await ask(phase); } catch (e) { if (offset) throw e; }
        if (id !== S.run) return;
        if (offset) {
          if (d.stage !== phase) throw new Error("stage");
        } else if (d && !d.stage) {
          phase = "all";               // سرور قدیمی: پاسخ کامل است
        } else if (!d || d.stage !== "exact" || !(d.items || []).length) {
          d = null; phase = "all";     // نتیجه‌ی دقیق نبود: همان جستجوی کامل
        }
      }
      if (!d) d = await ask();
      if (id !== S.run) return;
      const items = offset ? S.lib.items.concat(d.items || []) : (d.items || []);
      const base = phase === "similar" ? S.lib.base : 0;
      S.lib = {
        items, next: d.next_offset ?? null, total: base + (d.total || 0), capped: !!d.capped,
        state: "done", error: "", phase, base, extra: null, more: "",
      };
    } catch (e) {
      if (id !== S.run) return;  // پاسخ یا خطای جستجوی قدیمی نادیده گرفته می‌شود
      S.lib.state = "error";
      S.lib.error = SS.classifyError(e);
    }
    paintResults();
    if (S.lib.state === "done" && S.lib.phase === "exact" && S.lib.next == null) loadSimilar(id);
  }

  // بعد از تمام شدن نتایج دقیق، مشابه‌ها در پس‌زمینه جستجو می‌شوند؛ اگر چیزی بود دکمه ظاهر می‌شود
  async function loadSimilar(id, showNow) {
    const lib = S.lib;
    lib.more = "pending";
    paintResults();
    try {
      const ctrl = new AbortController();
      libAbort = ctrl;
      const d = await api.search(S.q, S.lang, 0, "", ctrl.signal, LIB_BLOCK, "similar");
      if (id !== S.run) return;
      if (d.stage !== "similar") throw new Error("stage");
      lib.extra = d;
      lib.more = (d.items || []).length ? "ready" : "";
      if (!lib.more) lib.capped = false;
      if (showNow && lib.more) return addSimilar();
    } catch (_) {
      if (id !== S.run) return;
      lib.more = "failed";      // دکمه می‌ماند تا کاربر دوباره تلاش کند
    }
    paintResults();
  }

  // افزودن مشابه‌ها زیر همین فهرست، بدون بازسازی جستجو یا تازه شدن صفحه
  function addSimilar() {
    const lib = S.lib, d = lib.extra;
    const seen = new Set(lib.items.map((b) => b.id));
    lib.base = lib.items.length;
    lib.items = lib.items.concat(d.items.filter((b) => !seen.has(b.id)));
    lib.total = lib.base + (d.total || 0);
    lib.next = d.next_offset ?? null;
    lib.capped = lib.next != null;
    lib.phase = "similar";
    lib.extra = null;
    lib.more = "";
    paintResults();
  }

  // جستجوی خارجی: اگر سرور هنوز آماده نباشد (pending)، چند بار با فاصله‌ی کوتاه دوباره می‌پرسیم
  const EXT_POLLS = 8, EXT_POLL_MS = 2000;
  async function fetchExt(id, mode) {
    const rid = ++S.extRun;
    S.ext = { items: [], total: 0, state: "loading", mode };
    paintResults();
    await pollExt(id, mode, rid, 0);
  }
  async function pollExt(id, mode, rid, tries) {
    // اگر جستجو عوض شده، حتی اگر تایمر قدیمی اجرا شده باشد، درخواست جدیدی ارسال نمی‌شود
    if (id !== S.run || rid !== S.extRun) return;
    try {
      const ctrl = new AbortController();
      extAbort = ctrl;
      const d = await api.external(S.q, S.lang, mode, ctrl.signal);
      if (id !== S.run || rid !== S.extRun) return;
      if (d.pending) {
        if (tries < EXT_POLLS) {
          clearTimeout(pollTimer);
          pollTimer = setTimeout(() => { pollTimer = null; pollExt(id, mode, rid, tries + 1); }, EXT_POLL_MS);
          return;
        }
        S.ext = { items: [], total: 0, state: "error", mode };
      } else {
        S.ext = { items: d.items || [], total: d.total || 0, state: "done", mode };
      }
    } catch (e) {
      if (id !== S.run || rid !== S.extRun) return;
      S.ext = { items: [], total: 0, state: "error", mode };
    }
    paintResults();
  }

  function paintResults() {
    if (S.view !== "results") return;
    const { lib, ext } = S;
    const pendingLib = lib.state === "loading";
    const pending = pendingLib || ext.state === "loading";
    const busyLine = `<div class="ext-status">${esc(t(LIB_ERROR_KEY[lib.error] || "err_failed"))} <button class="mini-btn" data-retry="lib" type="button">${esc(t("retry"))}</button></div>`;
    const parts = [];

    if (!S.showExt) {
      if (lib.items.length) {
        parts.push(`<div class="summary">${esc(t(lib.capped ? "results_more" : "results_count", { n: num(lib.total) }))}</div>`);
      }
      // دکمه‌ی آبی منابع خارجی، بالای همه‌ی نتایج
      if (ext.state === "loading") {
        parts.push(`<button class="ext-btn" type="button" disabled><span class="spin"></span>${esc(t("ext_loading"))}</button>`);
      } else if (ext.state === "done" && ext.items.length) {
        parts.push(`<button class="ext-btn" data-ext-open type="button"><span>${esc(t("ext_found", { n: num(ext.total) }))}</span><span class="ext-arrow" aria-hidden="true">‹</span></button>`);
      } else if (ext.state === "idle") {
        parts.push(`<button class="ext-btn ext-cta" data-ext-run type="button"><span>${esc(t("ext_cta"))}</span><span class="ext-arrow" aria-hidden="true">‹</span></button>`);
      } else if (ext.state === "error") {
        parts.push(`<div class="ext-status">${esc(t("ext_failed"))} <button class="mini-btn" data-retry="ext" type="button">${esc(t("ext_retry"))}</button></div>`);
      }
      if (pendingLib && !lib.items.length) parts.push(`<div class="loader" role="status"><div class="ld-stage"><div class="ld-glow"></div><div class="ld-ring"></div><svg class="ld-book" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5C5.5 4 9 4 12 5.5 15 4 18.5 4 21 5.5V19c-2.5-1.5-6-1.5-9 0-3-1.5-6.5-1.5-9 0z"/><path d="M12 5.5V19"/></svg></div><div class="ld-dots"><i></i><i></i><i></i></div></div>`);
      if (lib.state === "error") parts.push(busyLine);
      if (lib.items.length) parts.push(listWithAds(lib.items, (b) => libRow(b)));
      if (pendingLib && lib.items.length) parts.push(`<div class="more"><span class="spin"></span></div>`);
      // پایان بلوک: دکمه‌ی ادامه، به‌جای اسکرول بی‌پایان
      if (!pendingLib && (lib.items.length >= LIB_BLOCK || lib.phase === "similar") && lib.next != null) {
        parts.push(`<div class="more-wrap"><button class="more-btn" data-more="lib" type="button">${esc(t("load_more"))}</button></div>`);
      }
      if (lib.more === "pending") parts.push(`<div class="more"><span class="spin"></span></div>`);
      if (lib.more === "ready" || lib.more === "failed") {
        parts.push(`<div class="more-wrap"><button class="more-btn" data-similar type="button">${esc(t("load_more"))}</button></div>`);
      }
      if (lib.items.length) parts.push(endAdHtml(lib.items.length, lib.next == null));
      // هیچ نتیجه‌ای نیست: متن «پیدا نشد» و زیرش تبلیغ مربعی، نه صفحه‌ی خالی
      if (lib.state === "done" && !lib.items.length) {
        if (ext.state !== "loading" && !ext.items.length) {
          parts.push(`<div class="nothing-found">${esc(t("nothing_found"))}</div>`);
        }
      }
    } else {
      parts.push(`<button class="ext-back" data-ext-back type="button">‹ ${esc(t("ext_back"))}</button>`);
      if (ext.items.length) {
        parts.push(`<div class="summary">${esc(t("ext_found", { n: num(ext.total) }))}</div>`);
        parts.push(listWithAds(ext.items, (b, i) => extRow(b, i)));
        parts.push(endAdHtml(ext.items.length, true));
      }
    }

    if (pending && S.slow) parts.push(`<div class="slow">${esc(t("slow_search"))}</div>`);
    parts.push(`<div id="list-end" class="list-end"></div>`);
    view.innerHTML = parts.join("");
    hydrateCovers(view);
  }

  // ----- جزئیات و دانلود -----
  const fact = (label, value) =>
    `<div class="fact"><span>${esc(label)}</span><b>${esc(value || "—")}</b></div>`;

  function renderDetail(detail) {
    setMode("detail");
    S.detail = detail;
    const b = detail.data;
    const ext = detail.kind === "ext";
    const canDownload = ext ? !!b.bot_link : !!b.download_url;
    view.innerHTML =
      `<button class="back" data-back type="button">‹ ${esc(t("back"))}</button>` +
      `<div class="detail">` +
        `<div class="hero"><div class="cover big">${coverBox(b)}</div></div>` +
        `<h1 class="dtitle">${esc(clean(b.title) || "—")}</h1>` +
        `<div class="dby">${esc(b.author || "")}</div>` +
        `<div class="facts">` +
          fact(t("size_label"), b.size) +
          fact(t("type_label"), (b.format || "").toUpperCase()) +
          fact(t("lang_label"), langName(b.language)) +
        `</div>` +
        `<button class="dl-btn" id="dl" type="button" ${canDownload ? "" : "disabled"}>${esc(t("download_book"))}</button>` +
        `<a id="smart-link" class="smart-link" href="#">${esc(t("smart_label"))}</a>` +
        `<div id="dl-status" class="dl-status" hidden><span class="dots"><i></i><i></i><i></i></span><span id="dl-text"></span></div>` +
      `</div>`;
    $("smart-link").onclick = (e) => { e.preventDefault(); openLink(APP_CONFIG.smartLinkUrl); };
    $("dl").onclick = () => startDownload(b, ext);
    mountSocialBar();
    hydrateCovers(view);
  }

  // تبلیغ اجتماعی: فقط در صفحه‌ی جزئیات، یک بار بارگذاری می‌شود
  function mountSocialBar() {
    const src = APP_CONFIG.socialBarUrl;
    if (!src || document.getElementById("social-bar")) return;
    const el = document.createElement("script");
    el.id = "social-bar";
    el.setAttribute("data-cfasync", "false");
    el.src = src;
    document.body.appendChild(el);
  }

  // دانلود: صفحه به سمت لینک اسمارت می‌رود، متن زیرش دیده می‌شود، چند ثانیه صبر، بعد کتاب یا لینک باز می‌شود
  let downloading = false;
  function startDownload(b, ext) {
    if (downloading) return;
    downloading = true;
    const btn = $("dl");
    btn.disabled = true;
    $("dl-text").textContent = t(ext ? "dl_sending" : "dl_going");
    $("dl-status").hidden = false;
    $("smart-link").scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => {
      openLink(ext ? b.bot_link : b.download_url);
      btn.disabled = false;
      $("dl-status").hidden = true;
      downloading = false;
    }, 2000);
  }

  async function openBook(id) {
    if (S.view === "results" || S.view === "home") S.savedScroll = window.scrollY;
    setMode("detail");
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
      setMode("results");
      paintResults();
      window.scrollTo(0, S.savedScroll || 0);
    } else {
      showHome();
    }
  }

  // ----- پیشنهاد قالب جستجو زیر نوار جستجو -----
  let suggestTimer = null, suggestSeq = 0;
  function renderSuggest(items) {
    const box = $("suggest");
    if (!items || !items.length) { box.hidden = true; box.innerHTML = ""; return; }
    box.innerHTML = items.map((x) => `<button class="sg-chip" type="button" data-sg="${esc(x)}">${esc(x)}</button>`).join("");
    box.hidden = false;
  }
  function requestSuggest() {
    clearTimeout(suggestTimer);
    const q = S.q;
    if ([...q].length < 2) { renderSuggest([]); return; }
    suggestTimer = setTimeout(async () => {  // تأخیر بیشتر: هر کلیدزدن درخواست نمی‌فرستد
      const seq = ++suggestSeq;
      if (sugAbort) sugAbort.abort();  // پیشنهاد قبلی دیگر لازم نیست
      const ctrl = new AbortController();
      sugAbort = ctrl;
      try {
        const d = await api.suggest(q, S.lang, ctrl.signal);
        if (seq === suggestSeq && q === S.q) renderSuggest(d.items || []);
      } catch (e) {
        if (e && e.name === "AbortError") return;  // لغو عمدی: رابط کاربری دست نمی‌خورد
        renderSuggest([]);
      }
    }, 600);
  }

  // ----- گیت VPN: تا وقتی VPN/پروکسی روشن است، هیچ نتیجه‌ای نشان داده نمی‌شود -----
  let vpnTimer = null;
  function hideVpnGate() {
    $("vpn-gate").hidden = true;
    $("vpn-note").hidden = true;
    if (vpnTimer) { clearInterval(vpnTimer); vpnTimer = null; }
  }
  function afterAccessOk() {
    hideVpnGate();
    loadCounts();
    if (S.view === "home") showHome();
  }
  function showVpnGate() {
    $("vpn-msg").textContent = t("vpn_msg");
    $("vpn-retry").textContent = t("vpn_retry");
    $("vpn-reload").textContent = t("vpn_reload");
    $("vpn-gate").hidden = false;
    if (vpnTimer) return;
    vpnTimer = setInterval(async () => {
      try { await api.counts(); afterAccessOk(); } catch (_) { /* هنوز VPN روشن است */ }
    }, 4000);
  }
  async function vpnRetry() {
    const btn = $("vpn-retry");
    btn.disabled = true;
    try {
      await api.counts();
      afterAccessOk();
    } catch (_) {
      $("vpn-note").textContent = t("vpn_still");
      $("vpn-note").hidden = false;
    } finally {
      btn.disabled = false;
    }
  }
  $("vpn-retry").onclick = vpnRetry;
  $("vpn-reload").onclick = () => location.reload();
  window.addEventListener("vpn-block", showVpnGate);

  // ----- رویدادها -----
  function onQueryInput() {
    S.q = $("q").value.trim();
    $("clear").hidden = !S.q;
    clearTimeout(S.debounce);
    clearTimeout(S.countTimer);
    if (!S.q) { S.run += 1; abortSearchRequests(); renderSuggest([]); showHome(); return; }
    requestSuggest();
    setActions([...S.q].length >= 2);
    if ([...S.q].length < (APP_CONFIG.minQueryChars || 3)) return;
    S.debounce = setTimeout(() => startSearch(false), APP_CONFIG.debounceMs || 450);
    S.countTimer = setTimeout(countIfNew, COUNT_IDLE_MS);
  }

  function submitSearch() {
    renderSuggest([]);
    clearTimeout(S.debounce);
    clearTimeout(S.countTimer);
    countIfNew();
    startSearch(false);
    $("q").blur();
  }

  function bindEvents() {
    $("q").addEventListener("input", onQueryInput);
    $("q").addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); if (S.q) submitSearch(); }
    });
    $("go").onclick = () => { if (S.q) submitSearch(); };
    $("clear").onclick = () => { $("q").value = ""; S.q = ""; onQueryInput(); $("q").focus(); };
    $("btn-deep").onclick = () => {
      if (!S.deepAllowed || [...S.q].length < 2) return;
      startSearch(true);
    };
    $("suggest").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-sg]");
      if (!chip) return;
      $("q").value = chip.dataset.sg;
      S.q = chip.dataset.sg;
      $("clear").hidden = false;
      renderSuggest([]);
      submitSearch();
    });
    $("donate-top").onclick = () => openLink(supportUrl());
    $("support-go").onclick = () => openLink(supportUrl());
    $("support-x").onclick = () => { $("support-card").hidden = true; };

    view.addEventListener("click", (e) => {
      const el = e.target.closest("[data-kind],[data-back],[data-retry],[data-more],[data-similar],[data-ext-open],[data-ext-back],[data-ext-run]");
      if (!el) return;
      if (el.hasAttribute("data-back")) return goBack();
      if (el.hasAttribute("data-ext-run")) { fetchExt(S.run, S.deep ? "deep" : "external"); return; }
      if (el.hasAttribute("data-ext-open")) { S.showExt = true; return paintResults(); }
      if (el.hasAttribute("data-ext-back")) { S.showExt = false; return paintResults(); }
      if (el.hasAttribute("data-more")) return fetchLib(S.run, S.lib.next, LIB_BLOCK);
      if (el.hasAttribute("data-similar")) return S.lib.more === "ready" ? addSimilar() : loadSimilar(S.run, true);
      if (el.hasAttribute("data-retry")) {
        if (el.dataset.retry === "lib") return fetchLib(S.run, S.lib.items.length ? S.lib.next : 0, nextLimit(S.lib.items.length));
        return fetchExt(S.run, S.ext.mode);
      }
      if (el.dataset.kind === "lib") return openBook(el.dataset.id);
      if (el.dataset.kind === "ext") return openExt(Number(el.dataset.idx));
    });

    // صفحه‌بندی نتایج داخلی هنگام رسیدن به انتهای صفحه
    window.addEventListener("scroll", () => {
      if (S.view !== "results" || !S.lib.next || S.lib.state === "loading") return;
      if (S.lib.items.length >= LIB_BLOCK || S.lib.phase === "similar") return;  // بلوک کامل شده: ادامه فقط با دکمه
      if (innerHeight + scrollY > document.body.offsetHeight - 700) fetchLib(S.run, S.lib.next, nextLimit(S.lib.items.length));
    }, { passive: true });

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
      S.deepAllowed = !!d.deep_allowed;
      S.total = d.total ?? null;
      applyAll();
      setActions([...S.q].length >= 2);
    }).catch(() => { S.total = null; renderTotal(); });
  }

  if (tg) { tg.ready(); tg.expand(); }
  fillSelects();
  applyAll();
  bindEvents();
  loadCounts();
  showHome();
})();
