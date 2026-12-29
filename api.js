// لایه‌ی ارتباط با سرور.
// - هر خطای HTTP با کد خطای سرور (err.code) و وضعیت (err.status) برگردانده می‌شود تا صفحه پیام درست نشان دهد.
// - لغو عمدی (کاربر کوئری را عوض کرد) با AbortError مشخص می‌شود و گزارش نمی‌شود.
// - timeout سمت کلاینت با TimeoutError (code=client_timeout) مشخص می‌شود؛ با لغو کاربر یکی نیست.
// - خطاهای «مورد انتظار» سرور (شلوغی، مهلت جستجو) به مالک گزارش نمی‌شوند؛ سرور خودش گزارش محدود می‌فرستد.
window.api = (function () {
  // آدرس بدون / آخر؛ وگرنه آدرس‌ها // می‌شوند و سرور 404 می‌دهد
  const base = () => String(APP_CONFIG.apiBase || "").replace(/\/+$/, "");
  const initData = () => (window.Telegram && Telegram.WebApp ? Telegram.WebApp.initData : "");
  const short = (v) => String(v ?? "-").slice(0, 160);
  const REQUEST_TIMEOUT_MS = 30000;
  // خطاهایی که سرور خودش (با محدودیت نرخ) به مالک گزارش می‌کند؛ کلاینت دوباره گزارش نمی‌کند
  const SERVER_REPORTED = new Set([
    "overloaded", "search_timeout", "database_unavailable", "search_failed", "stats_unavailable", "internal_error",
  ]);

  function report(info) {
    // گزارش با GET فرستاده می‌شود تا از Worker و CORS اضافی رد نشود
    const json = JSON.stringify(info);
    const b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const url = new URL(base() + "/api/clientlog");
    url.searchParams.set("d", b64);
    fetch(url, { headers: { "x-telegram-init-data": initData() } }).catch(() => {});
  }

  function fail(route, kind, status, detail, code) {
    if (status === 403 && String(detail).includes("vpn")) {
      // VPN/پروکسی فعال است: این خطا نیست؛ صفحه‌ی برنامه پیام خاموش کردن VPN را نشان می‌دهد
      window.dispatchEvent(new Event("vpn-block"));
      const gate = new Error("vpn");
      gate.status = 403; gate.vpn = true;
      throw gate;
    }
    if (!(code && SERVER_REPORTED.has(code))) {
      report({
        route, kind, status: status ?? "-", detail: short(detail),
        server: short(base()), page: short(location.origin),
        telegram_data: initData() ? "yes" : "no", time: new Date().toISOString(),
      });
    }
    const err = new Error(kind);
    err.status = status;
    err.kind = kind;
    err.code = code || "";
    throw err;
  }

  function abortError() {
    const e = new Error("aborted");
    e.name = "AbortError";
    return e;
  }

  function timeoutError() {
    const e = new Error("client timeout");
    e.name = "TimeoutError";
    e.code = "client_timeout";
    return e;
  }

  // یک کنترلر برای هر درخواست: با لغو بیرونی یا با timeout متوقف می‌شود
  function linked(outer) {
    const ctrl = new AbortController();
    let timedOut = false;
    const onAbort = () => ctrl.abort();
    if (outer) {
      if (outer.aborted) ctrl.abort();
      else outer.addEventListener("abort", onAbort, { once: true });
    }
    const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, REQUEST_TIMEOUT_MS);
    return {
      signal: ctrl.signal,
      timedOut: () => timedOut,
      done() {
        clearTimeout(timer);
        if (outer) outer.removeEventListener("abort", onAbort);
      },
    };
  }

  async function call(path, params, outerSignal) {
    const url = new URL(base() + "/api" + path);
    Object.entries(params || {}).forEach(([k, v]) => v !== undefined && v !== null && url.searchParams.set(k, v));
    const link = linked(outerSignal);
    try {
      let res;
      try {
        res = await fetch(url, { headers: { "x-telegram-init-data": initData() }, signal: link.signal });
      } catch (e) {
        if (e && e.name === "AbortError") throw link.timedOut() ? timeoutError() : e;
        fail(path, "NETWORK_OR_CORS", null, e && e.message ? e.message : e, "");
      }
      const body = await res.json().catch(() => null);
      if (link.signal.aborted) throw link.timedOut() ? timeoutError() : abortError();
      if (!res.ok) {
        const code = body && typeof body.error === "string" ? body.error : "";
        fail(path, "HTTP_ERROR", res.status, code || res.statusText, code);
      }
      return body;
    } finally {
      link.done();
    }
  }

  return {
    search: (q, lang, offset, mode, signal, limit, quick) => call("/search", { q, lang, offset, mode, limit: limit || APP_CONFIG.pageSize, quick: quick ? 1 : undefined }, signal),
    counts: () => call("/counts"),
    external: (q, lang, mode, signal) => call("/external", { q, lang, mode }, signal),
    covers: (ids) => call("/covers", { ids: ids.join(",") }),
    topics: () => call("/topics"),
    details: (id, lang) => call("/details", { id, lang }),
    book: (id) => call("/book", { id }),
    suggest: (q, lang, signal) => call("/suggest", { q, lang }, signal),
  };
})();
