/* طريقنا — محتوى الألماني: مستوى A2 (أساسي) */
(function () {
  var G = (window.GERMAN_DATA = window.GERMAN_DATA || { units: [] });
  function U(level, id, em, de, ar, tip, words, dlg) {
    G.units.push({ level: level, id: id, em: em, de: de, ar: ar, tip: tip,
      words: words.trim().split('\n').map(function (l) { var p = l.split('|'); return [p[0].trim(), p[1].trim()]; }),
      dlg: dlg.trim().split('\n').map(function (l) { var p = l.split('|'); return [p[0].trim(), p[1].trim(), p[2].trim()]; }) });
  }

  U('A2', 'a2-1', '💊', 'Beim Arzt und in der Apotheke', 'عند الدكتور وفي الصيدلية',
    '"seit" + الوقت = من مدة (لسه مستمر): "seit gestern" = من إمبارح. و"Ich habe Kopfschmerzen" = عندي صداع. وكلمة Schmerzen دايماً جمع.',
    `
der Arzt|الدكتور
die Ärztin|الدكتورة
der Termin|الميعاد
die Schmerzen|الألم / الأوجاع
der Kopf|الراس
der Bauch|البطن
das Fieber|الحمى / السخونية
die Erkältung|نزلة البرد
der Husten|الكحة
das Medikament|الدوا
die Tablette|القرص / الحباية
das Rezept|الروشتة
krank|عيّان
gesund|سليم / صحي
Gute Besserung!|ألف سلامة!
empfehlen|ينصح / يوصي
`,
    `
Apotheker|Guten Tag. Wie kann ich Ihnen helfen?|نهارك سعيد. أقدر أساعدك إزاي؟
Kunde|Ich habe seit gestern Kopfschmerzen und Fieber.|عندي صداع وسخونية من إمبارح.
Apotheker|Haben Sie ein Rezept?|معاك روشتة؟
Kunde|Nein, leider nicht.|لأ، للأسف.
Apotheker|Dann empfehle ich diese Tabletten. Nehmen Sie zweimal täglich eine Tablette nach dem Essen.|يبقى أنصحك بالأقراص دي. خد قرص مرتين في اليوم بعد الأكل.
Kunde|Vielen Dank.|متشكر جداً.
Apotheker|Gute Besserung!|ألف سلامة!
`);

  U('A2', 'a2-2', '⏪', 'Das Perfekt', 'الماضي (Perfekt)',
    'الماضي في الكلام اليومي = haben/sein + اسم المفعول (Partizip II) في آخر الجملة. مع أغلب الأفعال بنستخدم haben. أما أفعال الحركة والتغيير (gehen, fahren, kommen) فبنستخدم sein.',
    `
gestern|إمبارح
letzte Woche|الأسبوع اللي فات
schon|خلاص / بالفعل
noch nicht|لسه ما...
essen → hat gegessen|أكل
machen → hat gemacht|عمل
sehen → hat gesehen|شاف
kaufen → hat gekauft|اشترى
lernen → hat gelernt|اتعلم
schlafen → hat geschlafen|نام
treffen → hat getroffen|قابل
gehen → ist gegangen|راح / مشي
fahren → ist gefahren|سافر / سواق
kommen → ist gekommen|جه
`,
    `
Menna|Was hast du am Wochenende gemacht?|عملت إيه في نهاية الأسبوع؟
Moamen|Ich bin mit Freunden ins Kino gegangen. Wir haben einen Film gesehen.|رحت السينما مع أصحابي. شفنا فيلم.
Menna|Wie war der Film?|الفيلم كان عامل إزاي؟
Moamen|Super! Danach haben wir Pizza gegessen.|رائع! وبعدها أكلنا بيتزا.
Menna|Und am Sonntag?|ويوم الحد؟
Moamen|Ich habe lange geschlafen und Deutsch gelernt.|نمت كتير وذاكرت ألماني.
`);

  U('A2', 'a2-3', '✈️', 'Reisen und Hotel', 'السفر والفندق',
    '"Ich habe ein Zimmer reserviert" (حجزت أوضة). و"von ... bis ..." = من ... لحد ... : von sieben bis zehn Uhr. وكلمة "inklusive" = شاملة.',
    `
das Hotel|الفندق
die Reservierung|الحجز
reservieren|يحجز
das Doppelzimmer|أوضة مزدوجة
das Einzelzimmer|أوضة فردية
die Nacht|الليلة
der Flughafen|المطار
der Flug|الرحلة الجوية
der Koffer|الشنطة (الكبيرة)
der Pass|جواز السفر
die Abfahrt|المغادرة
die Ankunft|الوصول
der Urlaub|الإجازة
das WLAN|الواي فاي
inklusive|شامل
`,
    `
Hassan|Guten Abend. Ich habe ein Zimmer reserviert. Mein Name ist Hassan.|مساء الخير. أنا حاجز أوضة. اسمي حسن.
Rezeption|Einen Moment, bitte. Ja, ein Doppelzimmer für drei Nächte.|لحظة من فضلك. أيوه، أوضة مزدوجة لتلات ليالي.
Hassan|Ist das Frühstück inklusive?|الفطار شامل؟
Rezeption|Ja, von sieben bis zehn Uhr.|أيوه، من السبعة للعشرة.
Hassan|Haben Sie WLAN?|عندكم واي فاي؟
Rezeption|Ja, das Passwort steht auf der Karte.|أيوه، الباسوورد مكتوب على الكارت.
`);

  U('A2', 'a2-4', '💼', 'Arbeit und Beruf', 'الشغل والوظيفة',
    'الأفعال المساعدة (Modalverben) زي können, möchten, müssen بتيجي مكان الفعل الأساسي، والفعل الأساسي بيروح آخر الجملة بصيغة المصدر: "Ich möchte in Deutschland arbeiten."',
    `
der Beruf|الوظيفة / المهنة
der Apotheker|الصيدلي
die Apothekerin|الصيدلانية
der Lehrer|المدرس
die Firma|الشركة
der Kollege|زميل الشغل
der Chef|المدير
das Büro|المكتب
die Arbeitszeit|مواعيد الشغل
das Gehalt|المرتب
die Bewerbung|التقديم على وظيفة
der Lebenslauf|السي في
das Vorstellungsgespräch|مقابلة التوظيف
die Erfahrung|الخبرة
anfangen|يبدأ
`,
    `
Chefin|Was sind Sie von Beruf?|إيه مهنتك؟
Hassan|Ich bin Apotheker. Ich arbeite seit drei Jahren in einem Krankenhaus.|أنا صيدلي. بشتغل من تلات سنين في مستشفى.
Chefin|Haben Sie schon Erfahrung im Ausland?|عندك خبرة في الخارج؟
Hassan|Nein, aber ich lerne Deutsch und möchte in Deutschland arbeiten.|لأ، بس بتعلم ألماني وعايز أشتغل في ألمانيا.
Chefin|Wann können Sie anfangen?|تقدر تبدأ امتى؟
Hassan|Ab dem ersten Januar.|من أول يناير.
`);

  U('A2', 'a2-5', '🎬', 'Freizeit und Verabredungen', 'وقت الفراغ والمواعيد',
    'انتبه: "halb acht" في الألماني = 7:30 (نص ساعة قبل التمانية) مش 8:30! و"Hast du Lust, ... zu ...?" = تحب/ما رأيك نعمل كذا؟ والفعل بيبقى بعد zu في آخر الجملة.',
    `
das Hobby|الهواية
lesen|يقرأ
schwimmen|يعوم
Musik hören|يسمع موسيقى
Fußball spielen|يلعب كورة
reisen|يسافر
tanzen|يرقص
das Kino|السينما
das Konzert|الحفلة
die Einladung|الدعوة
einladen|يعزم
sich treffen|يتقابلوا
Hast du Lust?|تحب؟ / عندك رغبة؟
vorschlagen|يقترح
halb acht|سبعة ونص
`,
    `
Moamen|Hast du Lust, am Freitag ins Kino zu gehen?|تحبي نروح السينما يوم الجمعة؟
Menna|Gern! Wann fängt der Film an?|بكل سرور! الفيلم بيبدأ امتى؟
Moamen|Um zwanzig Uhr. Wir können uns um halb acht vor dem Kino treffen.|الساعة 8 بالليل. نتقابل سبعة ونص قدام السينما.
Menna|Perfekt. Ich bringe Popcorn mit.|تمام. هجيب فشار معايا.
Moamen|Super, bis Freitag!|حلو، لحد الجمعة!
`);

  U('A2', 'a2-6', '👗', 'Kleidung kaufen', 'شراء الهدوم',
    '"Sie passt gut" = مقاسها مظبوط عليّا. ولما الأسماء تكون مفعول (Akkusativ): der → den / ein → einen. بس die و das مبيتغيروش: "Ich suche eine Jacke / einen Mantel."',
    `
das Hemd|القميص
die Hose|البنطلون
das Kleid|الفستان
der Mantel|المعطف / البالطو
die Jacke|الجاكيت
die Schuhe|الجزمة
die Größe|المقاس
passen|يناسب / مظبوط
anprobieren|يجرّب (يقيس)
die Farbe|اللون
rot|أحمر
blau|أزرق
schwarz|أسود
weiß|أبيض
grün|أخضر
zu klein|صغير أوي
zu groß|كبير أوي
`,
    `
Verkäuferin|Kann ich Ihnen helfen?|أقدر أساعدك؟
Moamen|Ja, ich suche eine Jacke in Größe M.|أيوه، بدوّر على جاكيت مقاس M.
Verkäuferin|Welche Farbe möchten Sie?|أي لون تحب؟
Moamen|Schwarz oder blau.|أسود أو أزرق.
Verkäuferin|Hier, Sie können sie anprobieren.|اتفضل، تقدر تجرّبها.
Moamen|Sie passt gut! Was kostet sie?|مظبوطة عليا! بكام؟
Verkäuferin|Neunundvierzig Euro.|تسعة وأربعين يورو.
Moamen|Ich nehme sie.|هاخدها.
`);
})();
