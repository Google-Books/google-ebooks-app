// متن‌های خطای جستجو برای همه‌ی ۱۷ زبان رابط. کلیدها: err_overloaded، err_timeout، err_unavailable، err_failed، err_network.
// روی I18N ادغام می‌شود و کلیدهای قبلی را تغییر نمی‌دهد.
// ترجمه‌های ps، ur، hi، bn، ml، prs نیاز به بازبینی توسط گویشور دارند.
(function () {
  const M = {
    en: {
      err_overloaded: "The server is busy right now. Please try again in a few seconds.",
      err_timeout: "The search took too long. Please try again.",
      err_unavailable: "The book database is temporarily unavailable. Please try again shortly.",
      err_failed: "The search could not be completed. Please try again.",
      err_network: "Could not reach the server. Check your internet connection and try again.",
    },
    fa: {
      err_overloaded: "سرور در این لحظه مشغول است. چند ثانیه دیگر دوباره تلاش کنید.",
      err_timeout: "جستجو بیش از حد طول کشید. دوباره تلاش کنید.",
      err_unavailable: "پایگاه داده‌ی کتاب‌ها موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.",
      err_failed: "جستجو انجام نشد. دوباره تلاش کنید.",
      err_network: "اتصال به سرور برقرار نشد. اینترنت را بررسی کنید و دوباره تلاش کنید.",
    },
    ps: {
      err_overloaded: "سرور اوس مصروف دی. څو ثانیې وروسته بیا هڅه وکړئ.",
      err_timeout: "لټون ډیر وخت ونیو. بیا هڅه وکړئ.",
      err_unavailable: "د کتابونو ډیټابیس لنډ وخت شتون نلري. لږ وروسته بیا هڅه وکړئ.",
      err_failed: "لټون ترسره نشو. بیا هڅه وکړئ.",
      err_network: "له سرور سره اړیکه ونشوه. انټرنیټ وګورئ او بیا هڅه وکړئ.",
    },
    ur: {
      err_overloaded: "سرور اس وقت مصروف ہے۔ چند سیکنڈ بعد دوبارہ کوشش کریں۔",
      err_timeout: "تلاش میں بہت وقت لگ گیا۔ دوبارہ کوشش کریں۔",
      err_unavailable: "کتابوں کا ڈیٹابیس عارضی طور پر دستیاب نہیں۔ کچھ دیر بعد دوبارہ کوشش کریں۔",
      err_failed: "تلاش مکمل نہیں ہو سکی۔ دوبارہ کوشش کریں۔",
      err_network: "سرور سے رابطہ نہیں ہو سکا۔ انٹرنیٹ چیک کریں اور دوبارہ کوشش کریں۔",
    },
    hi: {
      err_overloaded: "सर्वर अभी व्यस्त है। कुछ सेकंड बाद फिर से कोशिश करें।",
      err_timeout: "खोज में बहुत समय लग गया। फिर से कोशिश करें।",
      err_unavailable: "किताबों का डेटाबेस अभी उपलब्ध नहीं है। थोड़ी देर बाद फिर से कोशिश करें।",
      err_failed: "खोज पूरी नहीं हो सकी। फिर से कोशिश करें।",
      err_network: "सर्वर से कनेक्ट नहीं हो सका। इंटरनेट जांचें और फिर से कोशिश करें।",
    },
    bn: {
      err_overloaded: "সার্ভার এখন ব্যস্ত। কয়েক সেকেন্ড পরে আবার চেষ্টা করুন।",
      err_timeout: "অনুসন্ধানে অনেক সময় লেগেছে। আবার চেষ্টা করুন।",
      err_unavailable: "বইয়ের ডেটাবেস সাময়িকভাবে পাওয়া যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।",
      err_failed: "অনুসন্ধান সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।",
      err_network: "সার্ভারের সাথে সংযোগ করা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।",
    },
    zh: {
      err_overloaded: "服务器当前繁忙，请几秒钟后再试。",
      err_timeout: "搜索耗时过长，请重试。",
      err_unavailable: "图书数据库暂时无法使用，请稍后重试。",
      err_failed: "搜索未能完成，请重试。",
      err_network: "无法连接服务器，请检查网络后重试。",
    },
    ar: {
      err_overloaded: "الخادم مشغول حالياً. أعد المحاولة بعد بضع ثوانٍ.",
      err_timeout: "استغرق البحث وقتاً طويلاً. أعد المحاولة.",
      err_unavailable: "قاعدة بيانات الكتب غير متاحة مؤقتاً. أعد المحاولة بعد قليل.",
      err_failed: "تعذّر إكمال البحث. أعد المحاولة.",
      err_network: "تعذّر الاتصال بالخادم. تحقّق من الإنترنت وأعد المحاولة.",
    },
    ru: {
      err_overloaded: "Сервер сейчас перегружен. Повторите попытку через несколько секунд.",
      err_timeout: "Поиск занял слишком много времени. Попробуйте ещё раз.",
      err_unavailable: "База книг временно недоступна. Попробуйте чуть позже.",
      err_failed: "Не удалось выполнить поиск. Попробуйте ещё раз.",
      err_network: "Нет связи с сервером. Проверьте интернет и попробуйте снова.",
    },
    es: {
      err_overloaded: "El servidor está ocupado en este momento. Inténtalo de nuevo en unos segundos.",
      err_timeout: "La búsqueda tardó demasiado. Inténtalo de nuevo.",
      err_unavailable: "La base de datos de libros no está disponible por ahora. Inténtalo de nuevo en un momento.",
      err_failed: "No se pudo completar la búsqueda. Inténtalo de nuevo.",
      err_network: "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
    },
    pt: {
      err_overloaded: "O servidor está ocupado agora. Tente novamente em alguns segundos.",
      err_timeout: "A busca demorou demais. Tente novamente.",
      err_unavailable: "A base de livros está temporariamente indisponível. Tente novamente em instantes.",
      err_failed: "Não foi possível concluir a busca. Tente novamente.",
      err_network: "Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.",
    },
    fr: {
      err_overloaded: "Le serveur est occupé pour le moment. Réessayez dans quelques secondes.",
      err_timeout: "La recherche a pris trop de temps. Réessayez.",
      err_unavailable: "La base de livres est temporairement indisponible. Réessayez dans un instant.",
      err_failed: "La recherche n'a pas pu aboutir. Réessayez.",
      err_network: "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
    },
    de: {
      err_overloaded: "Der Server ist gerade ausgelastet. Bitte in ein paar Sekunden erneut versuchen.",
      err_timeout: "Die Suche hat zu lange gedauert. Bitte erneut versuchen.",
      err_unavailable: "Die Buchdatenbank ist vorübergehend nicht verfügbar. Bitte gleich noch einmal versuchen.",
      err_failed: "Die Suche konnte nicht abgeschlossen werden. Bitte erneut versuchen.",
      err_network: "Keine Verbindung zum Server. Prüfe deine Internetverbindung und versuche es erneut.",
    },
    ja: {
      err_overloaded: "サーバーが混み合っています。数秒後にもう一度お試しください。",
      err_timeout: "検索に時間がかかりすぎました。もう一度お試しください。",
      err_unavailable: "書籍データベースが一時的に利用できません。しばらくしてから再度お試しください。",
      err_failed: "検索を完了できませんでした。もう一度お試しください。",
      err_network: "サーバーに接続できません。通信環境を確認して再度お試しください。",
    },
    ml: {
      err_overloaded: "സെർവർ ഇപ്പോൾ തിരക്കിലാണ്. കുറച്ച് സെക്കൻഡുകൾക്ക് ശേഷം വീണ്ടും ശ്രമിക്കുക.",
      err_timeout: "തിരയലിന് വളരെ സമയമെടുത്തു. വീണ്ടും ശ്രമിക്കുക.",
      err_unavailable: "പുസ്തക ഡേറ്റാബേസ് താൽക്കാലികമായി ലഭ്യമല്ല. അൽപ്പസമയത്തിന് ശേഷം വീണ്ടും ശ്രമിക്കുക.",
      err_failed: "തിരയൽ പൂർത്തിയാക്കാനായില്ല. വീണ്ടും ശ്രമിക്കുക.",
      err_network: "സെർവറുമായി ബന്ധപ്പെടാനായില്ല. ഇന്റർനെറ്റ് പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.",
    },
    he: {
      err_overloaded: "השרת עמוס כרגע. נסו שוב בעוד כמה שניות.",
      err_timeout: "החיפוש ארך יותר מדי זמן. נסו שוב.",
      err_unavailable: "מאגר הספרים אינו זמין כרגע. נסו שוב בעוד רגע.",
      err_failed: "לא ניתן היה להשלים את החיפוש. נסו שוב.",
      err_network: "אין חיבור לשרת. בדקו את האינטרנט ונסו שוב.",
    },
  };
  M.prs = {
    err_overloaded: "سرور در این لحظه مصروف است. چند ثانیه دیگر دوباره تلاش کنید.",
    err_timeout: "جستجو بیشتر از حد معمول طول کشید. دوباره تلاش کنید.",
    err_unavailable: "پایگاه داده‌ی کتاب‌ها موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.",
    err_failed: "جستجو انجام نشد. دوباره تلاش کنید.",
    err_network: "اتصال به سرور برقرار نشد. اینترنت را بررسی کنید و دوباره تلاش کنید.",
  };
  for (const code of Object.keys(M)) {
    window.I18N[code] = Object.assign(window.I18N[code] || {}, M[code]);
  }
  // کلید دکمه‌ی «نمایش نتایج بیشتر» (ps، ur، hi، bn، ml و prs نیاز به بازبینی متخصص بومی دارند)
  const LOAD_MORE = {
    "en": "Show more results",
    "fa": "نمایش نتایج بیشتر",
    "prs": "نمایش نتایج بیشتر",
    "ps": "نور پایلې وګورئ",
    "ur": "مزید نتائج دکھائیں",
    "hi": "और परिणाम दिखाएँ",
    "bn": "আরও ফলাফল দেখুন",
    "zh": "显示更多结果",
    "ar": "عرض المزيد من النتائج",
    "ru": "Показать ещё результаты",
    "es": "Ver más resultados",
    "pt": "Ver mais resultados",
    "fr": "Afficher plus de résultats",
    "de": "Weitere Ergebnisse anzeigen",
    "ja": "さらに結果を表示",
    "ml": "കൂടുതൽ ഫലങ്ങൾ കാണിക്കുക",
    "he": "הצג עוד תוצאות"
  };
  for (const code of Object.keys(LOAD_MORE)) {
    window.I18N[code] = Object.assign(window.I18N[code] || {}, { load_more: LOAD_MORE[code] });
  }
})();
