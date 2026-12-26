// پیام یکسان برای هر خطا: کاربر فقط می‌بیند که سرور مشغول است؛ جزئیات فنی فقط برای مالک گزارش می‌شود.
(function () {
  const M = {
  "en": {
    "error": "The server is busy. Please try again later.",
    "ext_failed": "The server is busy. Please try again later."
  },
  "fa": {
    "error": "سرور مشغول است، بعداً امتحان کنید.",
    "ext_failed": "سرور مشغول است، بعداً امتحان کنید."
  },
  "prs": {
    "error": "سرور مشغول است، بعداً امتحان کنید.",
    "ext_failed": "سرور مشغول است، بعداً امتحان کنید."
  },
  "ps": {
    "error": "سرور بوخت دی، وروسته بیا هڅه وکړئ.",
    "ext_failed": "سرور بوخت دی، وروسته بیا هڅه وکړئ."
  },
  "ur": {
    "error": "سرور مصروف ہے، بعد میں دوبارہ کوشش کریں۔",
    "ext_failed": "سرور مصروف ہے، بعد میں دوبارہ کوشش کریں۔"
  },
  "hi": {
    "error": "सर्वर व्यस्त है, बाद में पुनः प्रयास करें।",
    "ext_failed": "सर्वर व्यस्त है, बाद में पुनः प्रयास करें।"
  },
  "bn": {
    "error": "সার্ভার ব্যস্ত, পরে আবার চেষ্টা করুন।",
    "ext_failed": "সার্ভার ব্যস্ত, পরে আবার চেষ্টা করুন।"
  },
  "zh": {
    "error": "服务器繁忙，请稍后再试。",
    "ext_failed": "服务器繁忙，请稍后再试。"
  },
  "ar": {
    "error": "الخادم مشغول، يرجى المحاولة لاحقاً.",
    "ext_failed": "الخادم مشغول، يرجى المحاولة لاحقاً."
  },
  "ru": {
    "error": "Сервер занят. Попробуйте позже.",
    "ext_failed": "Сервер занят. Попробуйте позже."
  },
  "es": {
    "error": "El servidor está ocupado. Inténtalo más tarde.",
    "ext_failed": "El servidor está ocupado. Inténtalo más tarde."
  },
  "pt": {
    "error": "O servidor está ocupado. Tente novamente mais tarde.",
    "ext_failed": "O servidor está ocupado. Tente novamente mais tarde."
  },
  "fr": {
    "error": "Le serveur est occupé. Réessayez plus tard.",
    "ext_failed": "Le serveur est occupé. Réessayez plus tard."
  },
  "de": {
    "error": "Der Server ist gerade ausgelastet. Bitte später erneut versuchen.",
    "ext_failed": "Der Server ist gerade ausgelastet. Bitte später erneut versuchen."
  },
  "ja": {
    "error": "サーバーが混雑しています。後でもう一度お試しください。",
    "ext_failed": "サーバーが混雑しています。後でもう一度お試しください。"
  },
  "ml": {
    "error": "സെർവർ തിരക്കിലാണ്. പിന്നീട് വീണ്ടും ശ്രമിക്കുക.",
    "ext_failed": "സെർവർ തിരക്കിലാണ്. പിന്നീട് വീണ്ടും ശ്രമിക്കുക."
  },
  "he": {
    "error": "השרת עמוס. נסו שוב מאוחר יותר.",
    "ext_failed": "השרת עמוס. נסו שוב מאוחר יותר."
  }
};
  M.prs = Object.assign({}, M.fa);
  for (const code of Object.keys(M)) {
    window.I18N[code] = Object.assign(window.I18N[code] || {}, M[code]);
  }
})();
