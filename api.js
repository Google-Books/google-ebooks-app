// لایه‌ی ارتباط با سرور. هر خطا: ۱) روی صفحه‌ی برنامه با جزئیات نشان داده می‌شود،
// ۲) برای مالک در تلگرام گزارش می‌شود (مثل گزارش‌های ربات).
// نسخه‌ی اصلاح‌شده: هر درخواست می‌تواند با AbortSignal لغو شود و یک timeout سراسری دارد.
// لغو شدن درخواست با خطای AbortError (name) مشخص می‌شود و گزارش خطا نمی‌شود.
window.api = (function () {
  // آدرس بدون / آخر؛ وگرنه آدرس‌ها // می‌شوند و سرور 404 می‌دهد
  const base = () => String(APP_CONFIG.apiBase || "").replace(/\/+$/, "");
  const initData = () => (window.Telegram && Telegram.WebApp ? Telegram.WebApp.initData : "");
  const short = (v) => String(v ?? "-").slice(0, 160);
  const REQUEST_TIMEOUT_MS = 30000;

  function showDiag(info) {
    let box = document.getElementById("diag");
    if (!box) {
      box = document.createElement("pre");
      box.id = "diag";
      box.style.cssText = "position:fixed;left:6px;right:6px;bottom:6px;z-index:99;margin:0;padding:8px 10px;" +
        "max-height:40vh;overflow:auto;font:11px/1.5 monospace;background:#1b1f24;color:#f4f6f8;" +
        "border-radius:10px;direction:ltr;white-space:pre-wrap;word-break:break-all;opacity:.97";
      box.onclick = () => box.remove();
      document.body.appendChild(box);
    }
    box.textContent = "⚠ Error report\n" + Object.entries(info).map(([k, v]) => `${k}: ${v}`).join("\n") + "\n(tap to close)";
  }

  function report(info) {
    // گزارش با GET فرستاده می‌شود تا از Worker و CORS اضافی رد نشود
    const json = JSON.stringify(info);
    const b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const url = new URL(base() + "/api/clientlog");
    url.searchParams.set("d", b64);
    fetch(url, { headers: { "x-telegram-init-data": initData() } }).catch(() => {});
  }

  function fail(route, kind, status, detail) {
    if (status === 403 && String(detail).includes("vpn")) {
      // VPN/پروکسی فعال است: این خطا نیست؛ صفحه‌ی برنامه پیام خاموش کردن VPN را نشان می‌دهد
      window.dispatchEvent(new Event("vpn-block"));
      const gate = new Error("vpn");
      gate.status = 403; gate.vpn = true;
      throw gate;
    }
    const info = {
      route, kind, status: status ?? "-", detail: short(detail),
      server: short(base()), page: short(location.origin),
      telegram_data: initData() ? "yes" : "no", time: new Date().toISOString(),
    };
    report(info);
    const err = new Error(kind);
    err.status = status;
    throw err;
  }

  function abortError() {
    const e = new Error("aborted");
    e.name = "AbortError";
    return e;
  }

  // یک کنترلر برای هر درخواست: با لغو بیرونی یا با timeout متوقف می‌شود
  function linked(outer) {
    const ctrl = new AbortController();
    const onAbort = () => ctrl.abort();
    if (outer) {
      if (outer.aborted) ctrl.abort();
      else outer.addEventListener("abort", onAbort, { once: true });
    }
    const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
    return {
      signal: ctrl.signal,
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
        if (e && e.name === "AbortError") throw e;
        fail(path, "NETWORK_OR_CORS", null, e && e.message ? e.message : e);
      }
      const body = await res.json().catch(() => null);
      if (link.signal.aborted) throw abortError();
      if (!res.ok) fail(path, "HTTP_ERROR", res.status, body && body.error ? body.error : res.statusText);
      return body;
    } finally {
      link.done();
    }
  }

  return {
    search: (q, lang, offset, mode, signal) => call("/search", { q, lang, offset, mode, limit: APP_CONFIG.pageSize }, signal),
    counts: () => call("/counts"),
    external: (q, lang, mode, signal) => call("/external", { q, lang, mode }, signal),
    covers: (ids) => call("/covers", { ids: ids.join(",") }),
    topics: () => call("/topics"),
    details: (id, lang) => call("/details", { id, lang }),
    book: (id) => call("/book", { id }),
    suggest: (q, lang, signal) => call("/suggest", { q, lang }, signal),
  };
})();
