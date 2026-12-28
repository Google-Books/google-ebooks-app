// تنظیمات برنامه. apiBase را به آدرس HTTPS سرور خودتان تغییر دهید.
window.APP_CONFIG = {
  apiBase: "https://odd-wind-190d.hkymy9323.workers.dev/",
  botUsername: "@Google_ebooksbot",
  subscribeLink: "https://t.me/google_ebooksbot?start=subscribe",
  supportLink: "https://t.me/Yearr2040",
  donateLink: "https://t.me/google_ebooksbot?start=donate",
  defaultLang: "en",
  pageSize: 20,
  minQueryChars: 3,
  socialBarUrl: "https://bauval.org/14/684090b51c059c621dc96fe4253ab775",
  debounceMs: 450,        // مکث بعد از آخرین کلیدزدن پیش از جستجوی خودکار؛ Enter و دکمه‌ی جستجو فوری‌اند
  topicBooks: 7,
  dailyInternalSearchLimit: 5,
  dailyExternalSearchLimit: 1,
  summaryMaxWords: 200,
  bannerKeys: {
    small: "e5c950c426a816f1e98db129cbe89048",  // 320x50
    medium: "0cdee48861ebf77b196539c326e19c60", // 468x60
    large: "975dc6229b1f3a0d9230a48d53928928",  // 728x90
    square: "0327fb577626842b640c032cf6681577"  // 300x250
  },
  nativeKey: "f1bb727e94a578aa9ecbbe7cdbd9d85a",
  nativeSrc: "https://bauval.org/21/461c235190b149488edef0b12e295cc4",            // آدرس کامل اسکریپت بنر native از داشبورد تبلیغ (خالی = نمایش داده نمی‌شود)
  nativeContainerId: "container-461c235190b149488edef0b12e295cc4",
  smartLinkUrl: "https://araplhn.org/4/390e2a053e0fa9983858f28724d5bea0"     // شناسه‌ی div که اسکریپت native در آن می‌نویسد
};
