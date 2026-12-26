// دکمه‌ها و پیام گیت VPN به زبان کاربر.
(function () {
  const M = {
    "en": { vpn_retry: "Try again", vpn_reload: "Reload", vpn_still: "VPN or proxy still seems to be on. Turn it off, then try again." },
    "fa": { vpn_retry: "تلاش دوباره", vpn_reload: "بارگذاری دوباره", vpn_still: "هنوز VPN یا پروکسی روشن است. آن را خاموش کنید و دوباره تلاش کنید." },
    "prs": { vpn_retry: "تلاش دوباره", vpn_reload: "بارگذاری دوباره", vpn_still: "هنوز VPN یا پروکسی روشن است. آن را خاموش کنید و دوباره تلاش کنید." },
    "ps": { vpn_retry: "بیا هڅه وکړئ", vpn_reload: "بیا پورته کول", vpn_still: "لاهم VPN یا پروکسي روښانه ده. بند یې کړئ او بیا هڅه وکړئ." },
    "ur": { vpn_retry: "دوبارہ کوشش کریں", vpn_reload: "دوبارہ لوڈ کریں", vpn_still: "ابھی بھی وی پی این یا پراکسی آن ہے۔ اسے بند کر کے دوبارہ کوشش کریں۔" },
    "hi": { vpn_retry: "फिर से कोशिश करें", vpn_reload: "पेज फिर से लोड करें", vpn_still: "VPN या प्रॉक्सी अभी भी चालू है। इसे बंद करके फिर से कोशिश करें।" },
    "bn": { vpn_retry: "আবার চেষ্টা করুন", vpn_reload: "আবার লোড করুন", vpn_still: "VPN বা প্রক্সি এখনও চালু আছে। বন্ধ করে আবার চেষ্টা করুন।" },
    "zh": { vpn_retry: "重试", vpn_reload: "重新加载", vpn_still: "VPN 或代理仍处于开启状态。请关闭后重试。" },
    "ar": { vpn_retry: "إعادة المحاولة", vpn_reload: "إعادة التحميل", vpn_still: "ما زال VPN أو الوكيل مفعّلاً. أوقفه ثم أعد المحاولة." },
    "ru": { vpn_retry: "Повторить", vpn_reload: "Обновить", vpn_still: "VPN или прокси всё ещё включён. Выключите его и попробуйте снова." },
    "es": { vpn_retry: "Reintentar", vpn_reload: "Recargar", vpn_still: "El VPN o proxy sigue activado. Apágalo y vuelve a intentarlo." },
    "pt": { vpn_retry: "Tentar novamente", vpn_reload: "Recarregar", vpn_still: "O VPN ou proxy ainda está ativo. Desative-o e tente novamente." },
    "fr": { vpn_retry: "Réessayer", vpn_reload: "Recharger", vpn_still: "Le VPN ou proxy est toujours actif. Désactivez-le et réessayez." },
    "de": { vpn_retry: "Erneut versuchen", vpn_reload: "Neu laden", vpn_still: "VPN oder Proxy ist noch aktiv. Schalte es aus und versuche es erneut." },
    "ja": { vpn_retry: "再試行", vpn_reload: "再読み込み", vpn_still: "VPN またはプロキシがまだオンです。オフにしてから再試行してください。" },
    "ml": { vpn_retry: "വീണ്ടും ശ്രമിക്കുക", vpn_reload: "വീണ്ടും ലോഡ് ചെയ്യുക", vpn_still: "VPN അല്ലെങ്കിൽ പ്രോക്സി ഇപ്പോഴും ഓണാണ്. ഓഫാക്കി വീണ്ടും ശ്രമിക്കുക." },
    "he": { vpn_retry: "נסו שוב", vpn_reload: "טעינה מחדש", vpn_still: "VPN או פרוקסי עדיין פעיל. כבו אותו ונסו שוב." },
  };
  M.prs = Object.assign({}, M.fa);
  for (const code of Object.keys(M)) {
    window.I18N[code] = Object.assign(window.I18N[code] || {}, M[code]);
  }
})();
