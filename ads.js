// تبلیغات بنری بر اساس عرض صفحه انتخاب می‌شوند.
window.ads = (function () {
  const SIZE = { small: [320, 50], medium: [468, 60], large: [728, 90], square: [300, 250] };

  function bySize() {
    const w = window.innerWidth;
    return w >= 728 ? "large" : w >= 468 ? "medium" : "small";
  }

  function mountBanner(el, kind) {
    if (kind === "square") { el.innerHTML = ""; return; } // تبلیغ مربعی حذف شد
    const key = APP_CONFIG.bannerKeys[kind];
    const [w, h] = SIZE[kind];
    el.innerHTML = "";
    const opt = document.createElement("script");
    opt.textContent = `atOptions = {'key':'${key}','format':'iframe','height':${h},'width':${w},'params':{}};`;
    const src = document.createElement("script");
    src.src = `https://bauval.org/22/${key}`;
    src.dataset.cfasync = "false";
    el.append(opt, src);
  }

  function mountNative(el) {
    const k = APP_CONFIG.nativeKey;
    el.innerHTML = "";
    const c = document.createElement("div");
    c.id = `container-${k}`;
    const s = document.createElement("script");
    s.async = true;
    s.fetchPriority = "high";
    s.dataset.cfasync = "false";
    s.src = `https://bauval.org/21/${k}`;
    el.append(s, c);
  }

  return { bySize, mountBanner, mountNative };
})();
