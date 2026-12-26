// ترجمه‌های نسخه‌ی ۴: دکمه‌ی منابع خارجی و بازگشت به نتایج داخلی. روی i18n_v3.js ادغام می‌شود.
(function () {
  const M = {
    en: { ext_found: "{n} books found in external sources", ext_back: "Back to library results" },
    fa: { ext_found: "{n} کتاب در منابع خارجی یافت شد", ext_back: "بازگشت به نتایج داخلی" },
    ps: { ext_found: "په بهرنیو سرچینو کې {n} کتابونه وموندل شول", ext_back: "بیرته داخلي پایلو ته" },
    ur: { ext_found: "بیرونی ذرائع میں {n} کتابیں ملیں", ext_back: "اندرونی نتائج پر واپس" },
    hi: { ext_found: "बाहरी स्रोतों में {n} पुस्तकें मिलीं", ext_back: "आंतरिक परिणामों पर वापस" },
    bn: { ext_found: "বাইরের উৎসে {n}টি বই পাওয়া গেছে", ext_back: "লাইব্রেরির ফলাফলে ফিরুন" },
    zh: { ext_found: "在外部来源中找到 {n} 本图书", ext_back: "返回馆藏结果" },
    ar: { ext_found: "تم العثور على {n} كتاب في المصادر الخارجية", ext_back: "العودة إلى نتائج المكتبة" },
    ru: { ext_found: "Найдено книг во внешних источниках: {n}", ext_back: "Назад к результатам библиотеки" },
    es: { ext_found: "{n} libros encontrados en fuentes externas", ext_back: "Volver a los resultados de la biblioteca" },
    pt: { ext_found: "{n} livros encontrados em fontes externas", ext_back: "Voltar aos resultados da biblioteca" },
    fr: { ext_found: "{n} livres trouvés dans les sources externes", ext_back: "Retour aux résultats de la bibliothèque" },
    de: { ext_found: "{n} Bücher in externen Quellen gefunden", ext_back: "Zurück zu den Bibliotheksergebnissen" },
    ja: { ext_found: "外部ソースで {n} 冊見つかりました", ext_back: "ライブラリの結果に戻る" },
    ml: { ext_found: "ബാഹ്യ ഉറവിടങ്ങളിൽ {n} പുസ്തകങ്ങൾ കണ്ടെത്തി", ext_back: "ലൈബ്രറി ഫലങ്ങളിലേക്ക് മടങ്ങുക" },
    he: { ext_found: "נמצאו {n} ספרים במקורות חיצוניים", ext_back: "חזרה לתוצאות הספרייה" },
  };
  M.prs = Object.assign({}, M.fa);
  for (const code of Object.keys(M)) {
    window.I18N[code] = Object.assign(window.I18N[code] || {}, M[code]);
  }
})();
