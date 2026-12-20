/* طريقنا — محتوى الألماني: مستوى A1 (مبتدئ) */
(function () {
  var G = (window.GERMAN_DATA = window.GERMAN_DATA || { units: [] });
  function U(level, id, em, de, ar, tip, words, dlg) {
    G.units.push({ level: level, id: id, em: em, de: de, ar: ar, tip: tip,
      words: words.trim().split('\n').map(function (l) { var p = l.split('|'); return [p[0].trim(), p[1].trim()]; }),
      dlg: dlg.trim().split('\n').map(function (l) { var p = l.split('|'); return [p[0].trim(), p[1].trim(), p[2].trim()]; }) });
  }

  U('A1', 'a1-1', '👋', 'Begrüßung und Vorstellung', 'التحية والتعارف',
    'الجملة الخبرية في الألماني: الفعل دايماً في المركز التاني. "Ich heiße Moamen" = اسمي مؤمن. و"du" للصاحب أو حد في سنك، و"Sie" للرسمي (مع الغريب أو المدير).',
    `
Hallo|مرحبا
Guten Morgen|صباح الخير
Guten Tag|نهارك سعيد (بعد الصبح)
Guten Abend|مساء الخير
Gute Nacht|تصبح على خير
Tschüss|سلام / مع السلامة
Auf Wiedersehen|إلى اللقاء (رسمي)
Bitte|من فضلك / العفو
Danke|شكراً
Entschuldigung|لو سمحت / آسف
Ja|أيوه
Nein|لأ
Wie geht's?|عامل إيه؟
Gut, danke|كويس، شكراً
Freut mich|تشرفت
der Name|الاسم
`,
    `
Moamen|Hallo! Ich bin Moamen. Wie heißt du?|مرحبا! أنا مؤمن. اسمك إيه؟
Menna|Hallo Moamen! Ich heiße Menna.|مرحبا يا مؤمن! اسمي منة.
Moamen|Freut mich, Menna. Woher kommst du?|تشرفت يا منة. إنتي منين؟
Menna|Ich komme aus Deutschland. Und du?|أنا من ألمانيا. وإنت؟
Moamen|Ich komme aus Ägypten. Ich wohne in Kairo.|أنا من مصر. وساكن في القاهرة.
Menna|Wie geht's dir?|عامل إيه؟
Moamen|Gut, danke! Und dir?|كويس، شكراً! وإنتي؟
Menna|Auch gut, danke. Tschüss!|أنا كمان كويسة، شكراً. سلام!
`);

  U('A1', 'a1-2', '🔢', 'Zahlen', 'الأرقام',
    'الأرقام المركبة بتتقري بالعكس: 25 = fünfundzwanzig (خمسة وعشرين). الأحاد الأول وبعدين "und" وبعدين العشرات. وكلها ككلمة واحدة.',
    `
null|صفر
eins|واحد
zwei|اتنين
drei|تلاتة
vier|أربعة
fünf|خمسة
sechs|ستة
sieben|سبعة
acht|تمانية
neun|تسعة
zehn|عشرة
elf|حداشر
zwölf|اتناشر
zwanzig|عشرين
dreißig|تلاتين
hundert|مية
`,
    `
Moamen|Wie alt bist du?|عندك كام سنة؟
Menna|Ich bin fünfundzwanzig Jahre alt. Und du?|عندي خمسة وعشرين سنة. وإنت؟
Moamen|Ich bin dreißig.|أنا عندي تلاتين.
Menna|Wie ist deine Telefonnummer?|رقم تليفونك كام؟
Moamen|Null eins null, zwei drei vier, fünf sechs sieben.|صفر واحد صفر، اتنين تلاتة أربعة، خمسة ستة سبعة.
Menna|Danke! Ich rufe dich morgen an.|شكراً! هكلمك بكرة.
`);

  U('A1', 'a1-3', '👨‍👩‍👧', 'Die Familie', 'العيلة',
    'لكل اسم في الألماني جنس: der (مذكر) / die (مؤنث) / das (محايد). احفظ الكلمة دايماً مع أداتها: der Vater مش بس Vater. وفي "Ich habe einen Bruder": der بتبقى "einen" بعد haben.',
    `
die Familie|العيلة
der Vater|الأب
die Mutter|الأم
die Eltern|الأبوين
der Bruder|الأخ
die Schwester|الأخت
der Sohn|الابن
die Tochter|البنت
der Opa|الجد
die Oma|الجدة
der Onkel|العم / الخال
die Tante|العمة / الخالة
das Kind|الطفل
verheiratet|متجوز / متجوزة
die Geschwister|الإخوات (أخوات وإخوة)
`,
    `
Menna|Hast du Geschwister?|عندك إخوات؟
Moamen|Ja, ich habe einen Bruder und eine Schwester.|أيوه، عندي أخ وأخت.
Menna|Wie heißt dein Bruder?|اسم أخوك إيه؟
Moamen|Er heißt Karim. Er ist zwanzig Jahre alt.|اسمه كريم. عنده عشرين سنة.
Menna|Und deine Eltern? Wo wohnen sie?|وأهلك؟ ساكنين فين؟
Moamen|Meine Eltern wohnen in Kairo. Mein Vater ist Lehrer und meine Mutter ist Ärztin.|أهلي ساكنين في القاهرة. أبويا مدرس وأمي دكتورة.
`);

  U('A1', 'a1-4', '🍞', 'Essen und Trinken', 'الأكل والشرب',
    '"Ich möchte" = أنا عايز/أريد (بشكل مؤدب). والنفي مع الأسماء بـ kein / keine: "Ich esse kein Fleisch". أما "nicht" فللأفعال والصفات: "Ich esse nicht."',
    `
das Brot|العيش
das Wasser|المية
der Kaffee|القهوة
der Tee|الشاي
die Milch|اللبن
der Saft|العصير
der Apfel|التفاحة
das Ei|البيضة
der Käse|الجبنة
das Fleisch|اللحمة
das Hähnchen|الفراخ
der Reis|الرز
das Frühstück|الفطار
das Mittagessen|الغدا
das Abendessen|العشا
essen|ياكل
trinken|يشرب
`,
    `
Menna|Was möchtest du zum Frühstück?|عايز إيه على الفطار؟
Moamen|Ich möchte Brot mit Käse und einen Tee.|عايز عيش بجبنة وشاي.
Menna|Möchtest du auch ein Ei?|عايز بيضة كمان؟
Moamen|Nein, danke. Ich esse kein Ei.|لأ، شكراً. أنا مباكلش بيض.
Menna|Trinkst du Kaffee?|بتشرب قهوة؟
Moamen|Nein, ich trinke lieber Tee.|لأ، أنا أفضّل الشاي.
`);

  U('A1', 'a1-5', '🛒', 'Einkaufen', 'التسوق',
    '"Ich hätte gern..." طريقة شيك تطلب بيها حاجة في المحل. و"Das macht..." = المجموع. و"Was kostet das?" أو "Wie viel kostet das?" لسؤال السعر.',
    `
der Supermarkt|السوبرماركت
der Preis|السعر
der Euro|اليورو
kosten|يكلّف / سعره
billig|رخيص
teuer|غالي
die Flasche|الازازة
das Kilo|الكيلو
die Tüte|الكيس
die Kasse|الكاشير
bezahlen|يدفع
bar|كاش
die Karte|الكارت
offen|مفتوح
geschlossen|مقفول
ein bisschen|شوية
`,
    `
Verkäufer|Guten Tag! Was darf es sein?|نهارك سعيد! تؤمر بإيه؟
Moamen|Ich hätte gern ein Kilo Äpfel, bitte.|أريد كيلو تفاح من فضلك.
Verkäufer|Sonst noch etwas?|حاجة تانية؟
Moamen|Ja, eine Flasche Wasser. Wie viel kostet das?|أيوه، ازازة مية. بكام ده؟
Verkäufer|Das macht vier Euro fünfzig.|المجموع أربعة يورو ونص.
Moamen|Kann ich mit Karte bezahlen?|أقدر أدفع بالكارت؟
Verkäufer|Ja, natürlich.|أيوه طبعاً.
`);

  U('A1', 'a1-6', '🏠', 'Die Wohnung', 'البيت',
    '"es gibt" = في / موجود. و"haben" بيتصرف: ich habe، du hast، er/sie hat، wir haben، ihr habt، sie haben. و"sein": ich bin، du bist، er ist، wir sind.',
    `
das Haus|البيت
die Wohnung|الشقة
das Zimmer|الأوضة
die Küche|المطبخ
das Bad|الحمام
das Schlafzimmer|أوضة النوم
das Wohnzimmer|أوضة المعيشة
der Tisch|الترابيزة
der Stuhl|الكرسي
das Bett|السرير
das Fenster|الشباك
die Tür|الباب
der Balkon|البلكونة
die Miete|الإيجار
die U-Bahn|المترو
groß|كبير
klein|صغير
`,
    `
Moamen|Wie ist deine Wohnung?|شقتك عاملة إزاي؟
Menna|Sie ist nicht groß, aber schön. Sie hat drei Zimmer, eine Küche und ein Bad.|مش كبيرة بس حلوة. فيها تلات أوض ومطبخ وحمام.
Moamen|Hast du einen Balkon?|عندك بلكونة؟
Menna|Ja, und die Miete ist nicht teuer.|أيوه، والإيجار مش غالي.
Moamen|Wo ist die Wohnung?|الشقة فين؟
Menna|Im Zentrum, nah an der U-Bahn.|في وسط البلد، قريبة من المترو.
`);

  U('A1', 'a1-7', '⏰', 'Der Tagesablauf', 'روتين اليوم',
    'أفعال بتتفصل (trennbare Verben): aufstehen = يصحى. بنقول: "Ich stehe um 6 Uhr auf." الجزء "auf" بيروح آخر الجملة. وللساعة: "Um acht Uhr" = الساعة تمانية.',
    `
aufstehen|يصحى
frühstücken|يفطر
arbeiten|يشتغل
lernen|يذاكر / يتعلم
kochen|يطبخ
duschen|ياخد دش
schlafen|ينام
gehen|يمشي / يروح
fahren|يسوق / يركب
die Arbeit|الشغل
der Abend|المسا
heute|النهارده
morgen|بكرة
jeden Tag|كل يوم
immer|دايماً
oft|كتير
nie|أبداً
`,
    `
Menna|Wann stehst du auf?|بتصحى امتى؟
Moamen|Ich stehe um sechs Uhr auf. Dann frühstücke ich und fahre zur Arbeit.|بصحى الساعة ستة. بعدين بفطر وأروح الشغل.
Menna|Wann beginnt deine Arbeit?|شغلك بيبدأ امتى؟
Moamen|Um acht Uhr. Ich arbeite bis siebzehn Uhr.|الساعة تمانية. وبشتغل لحد الساعة خمسة (17).
Menna|Und am Abend?|وبالليل؟
Moamen|Ich koche, lerne Deutsch und gehe um zehn Uhr schlafen.|بطبخ وبذاكر ألماني وبنام الساعة عشرة.
`);

  U('A1', 'a1-8', '🧭', 'Orientierung und Verkehr', 'الاتجاهات والمواصلات',
    'للأوامر الرسمية بنقلب الفعل والضمير: "Gehen Sie geradeaus!" = امشي دوغري. وكلمة "zu Fuß" = ماشي على رجليك. و"neben" = جنب.',
    `
links|شمال
rechts|يمين
geradeaus|دوغري
der Bahnhof|محطة القطر
die Haltestelle|موقف المواصلات
der Bus|الأتوبيس
der Zug|القطر
das Taxi|التاكسي
die Straße|الشارع
die Apotheke|الصيدلية
das Krankenhaus|المستشفى
die Bank|البنك
die Fahrkarte|تذكرة المواصلات
wo|فين
hier|هنا
dort|هناك
weit|بعيد
nah|قريب
`,
    `
Moamen|Entschuldigung, wo ist der Bahnhof?|لو سمحت، محطة القطر فين؟
Passant|Gehen Sie geradeaus und dann links.|امشي دوغري وبعدين شمال.
Moamen|Ist es weit?|بعيدة؟
Passant|Nein, nur zehn Minuten zu Fuß.|لأ، عشر دقايق مشي بس.
Moamen|Danke! Und wo ist die Apotheke?|شكراً! والصيدلية فين؟
Passant|Die Apotheke ist neben der Bank, rechts.|الصيدلية جنب البنك، على اليمين.
Moamen|Vielen Dank!|متشكر جداً!
Passant|Gern geschehen.|العفو.
`);

  U('A1', 'a1-9', '☀️', 'Tage, Monate und Wetter', 'الأيام والشهور والطقس',
    'في الألماني "am" مع الأيام: am Montag = يوم الاتنين. و"im" مع الشهور: im Januar = في يناير. وأيام الأسبوع كلها مذكر (der Montag).',
    `
der Montag|الاتنين
der Dienstag|التلات
der Mittwoch|الأربع
der Donnerstag|الخميس
der Freitag|الجمعة
der Samstag|السبت
der Sonntag|الحد
das Wochenende|نهاية الأسبوع
der Monat|الشهر
das Jahr|السنة
gestern|إمبارح
das Wetter|الطقس
sonnig|مشمس
regnerisch|ممطر
kalt|بارد
warm|دافي
heiß|حار
`,
    `
Moamen|Welcher Tag ist heute?|النهارده يوم إيه؟
Menna|Heute ist Mittwoch. Morgen ist Donnerstag.|النهارده الأربع. وبكرة الخميس.
Moamen|Hast du am Wochenende Zeit?|فاضية في نهاية الأسبوع؟
Menna|Ja, am Samstag habe ich frei.|أيوه، يوم السبت أنا إجازة.
Moamen|Wie ist das Wetter am Samstag?|الطقس عامل إزاي يوم السبت؟
Menna|Es ist sonnig und warm.|مشمس ودافي.
`);
})();
