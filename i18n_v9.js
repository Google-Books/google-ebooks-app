// متن‌های نسخه‌ی ۹: لینک اسمارت و وضعیت دانلود، به زبان کاربر.
(function () {
  const M = {
    en: { smart_label: "Special offer", dl_going: "Taking you to the book page…", dl_sending: "Sending the book to your chat…" },
    fa: { smart_label: "پیشنهاد ویژه", dl_going: "در حال رفتن به صفحه‌ی کتاب…", dl_sending: "در حال فرستادن کتاب به چت شما…" },
    ps: { smart_label: "ځانګړی وړاندیز", dl_going: "کتاب ته پاڼې ته ځو…", dl_sending: "کتاب ستاسو خبرو ته لیږل کیږي…" },
    ur: { smart_label: "خصوصی پیشکش", dl_going: "کتاب کے صفحے پر لے جایا جا رہا ہے…", dl_sending: "کتاب آپ کی چیٹ میں بھیجی جا رہی ہے…" },
    hi: { smart_label: "विशेष प्रस्ताव", dl_going: "पुस्तक के पेज पर ले जा रहे हैं…", dl_sending: "पुस्तक आपकी चैट में भेजी जा रही है…" },
    bn: { smart_label: "বিশেষ অফার", dl_going: "বইয়ের পাতায় নিয়ে যাওয়া হচ্ছে…", dl_sending: "বইটি আপনার চ্যাটে পাঠানো হচ্ছে…" },
    zh: { smart_label: "特别优惠", dl_going: "正在前往图书页面…", dl_sending: "正在将图书发送到您的聊天…" },
    ar: { smart_label: "عرض خاص", dl_going: "جارٍ الانتقال إلى صفحة الكتاب…", dl_sending: "جارٍ إرسال الكتاب إلى محادثتك…" },
    ru: { smart_label: "Специальное предложение", dl_going: "Переходим на страницу книги…", dl_sending: "Отправляем книгу в ваш чат…" },
    es: { smart_label: "Oferta especial", dl_going: "Yendo a la página del libro…", dl_sending: "Enviando el libro a tu chat…" },
    pt: { smart_label: "Oferta especial", dl_going: "Indo para a página do livro…", dl_sending: "Enviando o livro para o seu chat…" },
    fr: { smart_label: "Offre spéciale", dl_going: "Ouverture de la page du livre…", dl_sending: "Envoi du livre dans votre discussion…" },
    de: { smart_label: "Sonderangebot", dl_going: "Die Buchseite wird geöffnet…", dl_sending: "Das Buch wird in deinen Chat gesendet…" },
    ja: { smart_label: "特別オファー", dl_going: "書籍ページへ移動中…", dl_sending: "書籍をチャットに送信中…" },
    ml: { smart_label: "പ്രത്യേക ഓഫർ", dl_going: "പുസ്തക പേജിലേക്ക് പോകുന്നു…", dl_sending: "പുസ്തകം നിങ്ങളുടെ ചാറ്റിലേക്ക് അയക്കുന്നു…" },
    he: { smart_label: "הצעה מיוחדת", dl_going: "מעבירים לדף הספר…", dl_sending: "שולחים את הספר לצ'אט שלכם…" },
  };
  M.prs = Object.assign({}, M.fa);
  for (const code of Object.keys(M)) {
    window.I18N[code] = Object.assign(window.I18N[code] || {}, M[code]);
  }
})();
