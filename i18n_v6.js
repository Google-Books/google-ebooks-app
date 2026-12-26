// پیام گیت VPN برای همه‌ی زبان‌ها.
(function () {
  const M = {
  "en": {
    "vpn_msg": "Please turn off your VPN or proxy. The app will continue automatically once it is off."
  },
  "fa": {
    "vpn_msg": "لطفاً وی‌پی‌ان یا پروکسی را خاموش کنید. بعد از خاموش شدن، برنامه خودکار ادامه می‌دهد."
  },
  "prs": {
    "vpn_msg": "لطفاً وی‌پی‌ان یا پروکسی را خاموش کنید. بعد از خاموش شدن، برنامه خودکار ادامه می‌دهد."
  },
  "ps": {
    "vpn_msg": "مهرباني وکړئ VPN یا پروکسي بند کړئ. بند شوی نو برنامه به خپله دوام ومومي."
  },
  "ur": {
    "vpn_msg": "براہ کرم وی پی این یا پراکسی بند کریں۔ بند ہونے کے بعد ایپ خودکار طور پر جاری رہے گی۔"
  },
  "hi": {
    "vpn_msg": "कृपया VPN या प्रॉक्सी बंद करें। बंद होते ही ऐप अपने आप चालू हो जाएगा।"
  },
  "bn": {
    "vpn_msg": "অনুগ্রহ করে VPN বা প্রক্সি বন্ধ করুন। বন্ধ হলে অ্যাপ নিজে থেকেই চলবে।"
  },
  "zh": {
    "vpn_msg": "请关闭 VPN 或代理。关闭后应用将自动继续。"
  },
  "ar": {
    "vpn_msg": "يرجى إيقاف تشغيل VPN أو الوكيل. سيستمر التطبيق تلقائياً بعد إيقافه."
  },
  "ru": {
    "vpn_msg": "Пожалуйста, выключите VPN или прокси. Приложение продолжит работу автоматически."
  },
  "es": {
    "vpn_msg": "Apaga tu VPN o proxy. La aplicación continuará automáticamente al apagarlo."
  },
  "pt": {
    "vpn_msg": "Desative sua VPN ou proxy. O aplicativo continuará automaticamente depois."
  },
  "fr": {
    "vpn_msg": "Veuillez désactiver votre VPN ou proxy. L'application reprendra automatiquement."
  },
  "de": {
    "vpn_msg": "Bitte schalte VPN oder Proxy aus. Die App wird danach automatisch fortgesetzt."
  },
  "ja": {
    "vpn_msg": "VPN またはプロキシをオフにしてください。オフにすると自動的に再開します。"
  },
  "ml": {
    "vpn_msg": "ദയവായി VPN അല്ലെങ്കിൽ പ്രോക്സി ഓഫാക്കുക. ഓഫാക്കിയാൽ ആപ്പ് സ്വയം തുടരും."
  },
  "he": {
    "vpn_msg": "נא לכבות VPN או פרוקסי. האפליקציה תמשיך אוטומטית לאחר הכיבוי."
  }
};
  M.prs = Object.assign({}, M.fa);
  for (const code of Object.keys(M)) {
    window.I18N[code] = Object.assign(window.I18N[code] || {}, M[code]);
  }
})();
