// منطق خالص جستجو (بدون DOM): کنترل نسخه‌ی درخواست‌ها، debounce و طبقه‌بندی خطا.
// این فایل عمداً بدون وابستگی به صفحه است تا با Node هم تست شود (UMD).
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.SearchState = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  // کدهای خطای عمومی سرور (هیچ جزئیات فنی ندارند)
  const SERVER_CODES = {
    overloaded: "overloaded",             // صف پر یا سرور مشغول؛ کمی بعد دوباره
    search_timeout: "timeout",            // جستجو در مهلت تمام نشد
    database_unavailable: "unavailable",  // دیتابیس در دسترس نیست
    search_failed: "failed",              // همه‌ی شکل‌های جستجو شکست خوردند
    stats_unavailable: "unavailable",
    upstream_timeout: "timeout",          // Worker: مبدا در مهلت جواب نداد
    upstream_unreachable: "unavailable",
    origin_misconfigured: "unavailable",
    origin_insecure_config: "unavailable",
    internal_error: "failed",             // خطای برنامه: سرور آن را برای مالک گزارش کرده است
  };

  // دسته‌ی یک خطا برای نمایش: aborted | vpn | timeout | overloaded | unavailable | network | failed
  function classifyError(err) {
    if (!err) return "failed";
    if (err.name === "AbortError") return "aborted";
    if (err.vpn) return "vpn";
    if (err.name === "TimeoutError" || err.code === "client_timeout") return "timeout";
    if (err.code && SERVER_CODES[err.code]) return SERVER_CODES[err.code];
    if (err.status === 503) return "overloaded";
    if (err.status === 504) return "timeout";
    if (err.kind === "NETWORK_OR_CORS") return "network";
    return "failed";
  }

  // نسخه‌ی درخواست: هر جستجوی جدید شناسه‌ی تازه می‌گیرد؛ پاسخ‌های با شناسه‌ی قدیمی نادیده گرفته می‌شوند.
  function createRequestGate() {
    let run = 0;
    return {
      next() { run += 1; return run; },
      current() { return run; },
      isCurrent(id) { return id === run; },
    };
  }

  // debounce با امکان لغو و اجرای فوری (برای Enter).
  function createDebouncer(ms, fn) {
    let timer = null;
    return {
      schedule(...args) {
        clearTimeout(timer);
        timer = setTimeout(() => { timer = null; fn(...args); }, ms);
      },
      cancel() { clearTimeout(timer); timer = null; },
      pending() { return timer !== null; },
    };
  }

  return { classifyError, createRequestGate, createDebouncer, SERVER_CODES };
});
