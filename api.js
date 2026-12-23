// لایه‌ی ارتباط با سرور (miniapp_api.py). هر درخواست initData تلگرام را می‌فرستد.
window.api = (function () {
  async function call(path, params) {
    const url = new URL(APP_CONFIG.apiBase + "/api" + path);
    Object.entries(params || {}).forEach(([k, v]) => v !== undefined && v !== null && url.searchParams.set(k, v));
    const initData = window.Telegram && Telegram.WebApp ? Telegram.WebApp.initData : "";
    const res = await fetch(url, { headers: { "x-telegram-init-data": initData } });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(body.error || "request_failed"), { status: res.status, body });
    return body;
  }
  return {
    counts: () => call("/counts"),
    topics: () => call("/topics"),
    search: (q, lang, offset, limit) => call("/search", { q, lang, offset, limit }),
    book: (id) => call("/book", { id }),
    details: (id, lang) => call("/details", { id, lang }),
    external: (q, lang, mode) => call("/external-search", { q, lang, mode }),
  };
})();
