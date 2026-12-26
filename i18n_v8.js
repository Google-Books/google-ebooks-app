// متن «پیدا نشد» به زبان کاربر.
(function () {
  const M = {
    "en": { nothing_found: "Not found in our library." },
    "fa": { nothing_found: "در کتابخانه ما پیدا نشد." },
    "prs": { nothing_found: "در کتابخانه ما پیدا نشد." },
    "ps": { nothing_found: "زموږ په کتابتون کې ونه موندل شو." },
    "ur": { nothing_found: "ہماری لائبریری میں نہیں ملا۔" },
    "hi": { nothing_found: "हमारी लाइब्रेरी में नहीं मिला।" },
    "bn": { nothing_found: "আমাদের লাইব্রেরিতে পাওয়া যায়নি।" },
    "zh": { nothing_found: "在我们的图书馆中未找到。" },
    "ar": { nothing_found: "لم يُعثر عليه في مكتبتنا." },
    "ru": { nothing_found: "Не найдено в нашей библиотеке." },
    "es": { nothing_found: "No se encontró en nuestra biblioteca." },
    "pt": { nothing_found: "Não encontrado em nossa biblioteca." },
    "fr": { nothing_found: "Introuvable dans notre bibliothèque." },
    "de": { nothing_found: "In unserer Bibliothek nicht gefunden." },
    "ja": { nothing_found: "ライブラリに見つかりませんでした。" },
    "ml": { nothing_found: "ഞങ്ങളുടെ ലൈബ്രറിയിൽ കണ്ടെത്തിയില്ല." },
    "he": { nothing_found: "לא נמצא בספרייה שלנו." },
  };
  M.prs = Object.assign({}, M.fa);
  for (const code of Object.keys(M)) {
    window.I18N[code] = Object.assign(window.I18N[code] || {}, M[code]);
  }
})();
