// ترجمه‌های نسخه‌ی ۳: شمارش کل کتاب‌ها، پیام حمایت و دکمه‌ی آن. روی i18n_v2.js ادغام می‌شود.
(function () {
  const M = {
    en: { total_books: "Number of books: {n}", support_msg: "This project is fully independent. Everything here is free and unlimited. If you'd like it to continue, you can support it.", support_btn: "Support the project" },
    fa: { total_books: "تعداد کتاب ها: {n}", support_msg: "این پروژه کاملاً مستقل است و همه‌چیز آن رایگان و نامحدود است. اگر دوست دارید ادامه پیدا کند، از آن حمایت کنید.", support_btn: "حمایت از پروژه" },
    ps: { total_books: "د کتابونو شمېر: {n}", support_msg: "دا پروژه بشپړ خپلواکه ده او ټول شیان یې وړیا او نامحدود دي. که غواړئ دوام ومومي، مرسته وکړئ.", support_btn: "د پروژې ملاتړ" },
    ur: { total_books: "کتابوں کی تعداد: {n}", support_msg: "یہ منصوبہ مکمل طور پر خودمختار ہے اور سب کچھ مفت اور لامحدود ہے۔ اگر آپ چاہتے ہیں کہ یہ جاری رہے تو اس کی حمایت کریں۔", support_btn: "منصوبے کی حمایت کریں" },
    hi: { total_books: "पुस्तकों की संख्या: {n}", support_msg: "यह परियोजना पूरी तरह स्वतंत्र है और सब कुछ निःशुल्क और असीमित है। यदि आप चाहते हैं कि यह जारी रहे, तो इसका समर्थन करें।", support_btn: "परियोजना का समर्थन करें" },
    bn: { total_books: "বইয়ের সংখ্যা: {n}", support_msg: "এই প্রকল্পটি সম্পূর্ণ স্বাধীন, এবং সবকিছু বিনামূল্যে ও সীমাহীন। এটি চালু রাখতে চাইলে সমর্থন করুন।", support_btn: "প্রকল্প সমর্থন করুন" },
    zh: { total_books: "图书数量：{n}", support_msg: "本项目完全独立，所有功能免费且不受限制。如果希望它持续下去，欢迎支持。", support_btn: "支持本项目" },
    ar: { total_books: "عدد الكتب: {n}", support_msg: "هذا المشروع مستقل تماماً، وكل شيء فيه مجاني وغير محدود. إن أردت استمراره فادعمه.", support_btn: "دعم المشروع" },
    ru: { total_books: "Количество книг: {n}", support_msg: "Проект полностью независим, всё в нём бесплатно и без ограничений. Если хотите, чтобы он продолжал развиваться, поддержите его.", support_btn: "Поддержать проект" },
    es: { total_books: "Número de libros: {n}", support_msg: "Este proyecto es totalmente independiente y todo es gratuito e ilimitado. Si quieres que siga, apóyalo.", support_btn: "Apoyar el proyecto" },
    pt: { total_books: "Número de livros: {n}", support_msg: "Este projeto é totalmente independente e tudo nele é gratuito e ilimitado. Se quiser que ele continue, apoie.", support_btn: "Apoiar o projeto" },
    fr: { total_books: "Nombre de livres : {n}", support_msg: "Ce projet est totalement indépendant, tout y est gratuit et illimité. Si vous souhaitez qu'il continue, soutenez-le.", support_btn: "Soutenir le projet" },
    de: { total_books: "Anzahl der Bücher: {n}", support_msg: "Dieses Projekt ist völlig unabhängig, alles ist kostenlos und unbegrenzt. Wenn es weitergehen soll, unterstütze es.", support_btn: "Projekt unterstützen" },
    ja: { total_books: "書籍数: {n}", support_msg: "このプロジェクトは完全に独立しており、すべて無料で無制限です。継続を望まれる場合は、ご支援ください。", support_btn: "プロジェクトを支援" },
    ml: { total_books: "പുസ്തകങ്ങളുടെ എണ്ണം: {n}", support_msg: "ഈ പദ്ധതി പൂർണ്ണമായും സ്വതന്ത്രമാണ്; എല്ലാം സൗജന്യവും പരിധിയില്ലാത്തതുമാണ്. ഇത് തുടരണമെന്നുണ്ടെങ്കിൽ പിന്തുണയ്ക്കുക.", support_btn: "പദ്ധതിയെ പിന്തുണയ്ക്കുക" },
    he: { total_books: "מספר הספרים: {n}", support_msg: "הפרויקט עצמאי לחלוטין, והכול בו חינמי וללא הגבלה. אם תרצו שימשיך, תמכו בו.", support_btn: "תמכו בפרויקט" },
  };
  M.prs = Object.assign({}, M.fa);
  for (const code of Object.keys(M)) {
    window.I18N[code] = Object.assign(window.I18N[code] || {}, M[code]);
  }
})();
