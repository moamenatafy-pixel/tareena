/* طريقنا — محتوى الألماني: مستويات B1 (متوسط) و B2 (فوق المتوسط) */
(function () {
  var G = (window.GERMAN_DATA = window.GERMAN_DATA || { units: [] });
  function U(level, id, em, de, ar, tip, words, dlg) {
    G.units.push({ level: level, id: id, em: em, de: de, ar: ar, tip: tip,
      words: words.trim().split('\n').map(function (l) { var p = l.split('|'); return [p[0].trim(), p[1].trim()]; }),
      dlg: dlg.trim().split('\n').map(function (l) { var p = l.split('|'); return [p[0].trim(), p[1].trim(), p[2].trim()]; }) });
  }

  // ======================= B1 =======================
  U('B1', 'b1-1', '💬', 'Meinung und Diskussion', 'الرأي والنقاش',
    'بعد weil / obwohl / dass الفعل بيروح آخر الجملة: "..., weil man keine Zeit verliert". أما بعد deshalb / trotzdem / außerdem فالفعل بييجي على طول بعدها: "Deshalb arbeite ich zu Hause."',
    `
meiner Meinung nach|في رأيي
ich finde, dass|أنا شايف إن
ich glaube|أعتقد
einverstanden|موافق
Da hast du recht|عندك حق
der Vorteil|الميزة
der Nachteil|العيب
der Grund|السبب
deshalb|علشان كده
trotzdem|برغم كده
außerdem|كمان / إضافة لكده
weil|لأن
obwohl|برغم إن
zustimmen|يوافق
widersprechen|يعارض
sich konzentrieren|يركّز
`,
    `
Menna|Was hältst du vom Homeoffice?|رأيك إيه في الشغل من البيت؟
Moamen|Meiner Meinung nach hat es viele Vorteile, weil man keine Zeit im Verkehr verliert.|في رأيي ليه مزايا كتير، لأن الواحد مبيضيّعش وقت في المواصلات.
Menna|Das stimmt, aber der Nachteil ist, dass man weniger Kontakt zu Kollegen hat.|ده صح، بس العيب إن الواحد بيبقى احتكاكه بالزمايل أقل.
Moamen|Da hast du recht. Trotzdem arbeite ich lieber zu Hause.|عندك حق. برغم كده أنا بفضّل أشتغل في البيت.
Menna|Ich bin nicht ganz einverstanden. Ich brauche das Büro, um mich zu konzentrieren.|أنا مش موافقة تماماً. أنا محتاجة المكتب علشان أركّز.
`);

  U('B1', 'b1-2', '🥗', 'Gesundheit und Lebensstil', 'الصحة وأسلوب الحياة',
    'الأفعال الانعكاسية (reflexiv) بتاخد ضمير زيادة: "Ich fühle mich müde" (بحس إني تعبان). و"empfehlen" بتيجي مع Dativ: "Ich empfehle Ihnen, früher zu schlafen."',
    `
sich fühlen|يحس (بنفسه)
der Stress|الضغط العصبي
der Schlaf|النوم
regelmäßig|بانتظام
Sport treiben|يمارس رياضة
die Ernährung|التغذية
gesund|صحي
ungesund|مش صحي
abnehmen|ينزّل وزنه
zunehmen|يزيد وزنه
der Rat|النصيحة
sich entspannen|يرتاح / يسترخي
die Gewohnheit|العادة
vermeiden|يتجنّب
der Zucker|السكر
müde|تعبان / نعسان
`,
    `
Patient|Ich fühle mich in letzter Zeit oft müde und gestresst.|بحس إني تعبان ومضغوط كتير الفترة الأخيرة.
Arzt|Schlafen Sie genug?|بتنام كفاية؟
Patient|Nein, ich gehe meistens erst nach Mitternacht ins Bett.|لأ، غالباً بنام بعد نص الليل.
Arzt|Ich empfehle Ihnen, früher schlafen zu gehen und regelmäßig Sport zu treiben.|أنصحك تنام بدري وتمارس رياضة بانتظام.
Patient|Soll ich auch meine Ernährung ändern?|أغيّر أكلي كمان؟
Arzt|Ja, essen Sie weniger Zucker und trinken Sie mehr Wasser.|أيوه، كُل سكر أقل واشرب مية أكتر.
`);

  U('B1', 'b1-3', '📄', 'Arbeitswelt und Bewerbung', 'سوق العمل والتقديم',
    '"Sind Sie bereit, ... zu arbeiten?" = هل إنت مستعد تشتغل...؟ وبعد "um ... zu" بنعبّر عن الهدف: "Ich lerne Deutsch, um in Deutschland zu arbeiten."',
    `
die Stelle|الوظيفة (الشاغرة)
sich bewerben|يقدّم على وظيفة
die Qualifikation|المؤهل
die Berufserfahrung|الخبرة العملية
der Abschluss|الشهادة / التخرج
das Zeugnis|الشهادة / الشهادات
die Weiterbildung|الدورة التدريبية
der Vertrag|العقد
befristet|محدد المدة
unbefristet|غير محدد المدة
die Probezeit|فترة التجربة
die Kündigung|الاستقالة / الإنهاء
die Schicht|الوردية
die Herausforderung|التحدي
das Team|الفريق
`,
    `
Personalerin|Warum möchten Sie bei uns arbeiten?|ليه عايز تشتغل عندنا؟
Bewerber|Ihre Firma ist bekannt für gute Teamarbeit, und ich suche eine neue Herausforderung.|شركتكم مشهورة بشغل الفريق، وأنا بدوّر على تحدي جديد.
Personalerin|Welche Qualifikationen haben Sie?|إيه مؤهلاتك؟
Bewerber|Ich habe einen Bachelorabschluss und drei Jahre Berufserfahrung.|عندي بكالوريوس وتلات سنين خبرة.
Personalerin|Sind Sie bereit, auch im Schichtdienst zu arbeiten?|مستعد تشتغل بنظام الورديات كمان؟
Bewerber|Ja, das ist kein Problem für mich.|أيوه، دي مش مشكلة بالنسبالي.
`);

  U('B1', 'b1-4', '🏛️', 'Behörden und Umzug', 'الجهات الرسمية والانتقال',
    'في ألمانيا الأوراق مهمة: "Anmeldung" يعني تسجّل عنوانك الجديد. وبنقول: "Bitte füllen Sie das Formular aus" (ملّي الاستمارة). و"mitbringen" فعل منفصل: Bringen Sie Ihren Pass mit.',
    `
die Behörde|الجهة الحكومية
das Formular|الاستمارة
ausfüllen|يملّي (استمارة)
der Antrag|الطلب
die Anmeldung|التسجيل (العنوان)
sich anmelden|يسجّل نفسه
die Unterlagen|الأوراق / المستندات
der Mietvertrag|عقد الإيجار
umziehen|ينتقل لبيت جديد
der Umzug|الانتقال / النقل
die Bestätigung|التأكيد / الإثبات
die Post|البوسطة / البريد
einen Termin vereinbaren|يحجز ميعاد
mitbringen|ياخد معاه / يجيب معاه
`,
    `
Moamen|Guten Morgen, ich möchte mich anmelden. Ich bin gerade umgezogen.|صباح الخير، عايز أسجّل عنواني. أنا لسه منتقل.
Beamtin|Haben Sie einen Termin?|عندك ميعاد؟
Moamen|Ja, um zehn Uhr. Hier ist meine Terminbestätigung.|أيوه، الساعة عشرة. دي تأكيد الميعاد.
Beamtin|Bitte füllen Sie dieses Formular aus und bringen Sie Ihren Pass und den Mietvertrag mit.|من فضلك ملّي الاستمارة دي وهات معاك جواز السفر وعقد الإيجار.
Moamen|Ich habe alles dabei.|أنا جايب كل حاجة معايا.
Beamtin|Gut. Sie bekommen die Bestätigung in einer Woche per Post.|تمام. هتوصلك الإفادة بعد أسبوع بالبريد.
`);

  U('B1', 'b1-5', '📱', 'Medien und Technik', 'الميديا والتكنولوجيا',
    '"Du solltest ..." = المفروض / يُستحسن إنك... (نصيحة لطيفة). و"nicht mehr" = مش ... تاني (بطّل): "Es funktioniert nicht mehr." أما "kein ... mehr" مع الأسماء.',
    `
das Handy|الموبايل
die App|التطبيق
das Internet|الإنترنت
herunterladen|ينزّل (تحميل)
die Nachricht|الرسالة / الخبر
die Zeitung|الجرنال
die Werbung|الإعلان
das Konto|الحساب
das Passwort|كلمة السر
der Bildschirm|الشاشة
kaputt|بايظ
reparieren|يصلّح
funktionieren|يشتغل (يؤدي)
speichern|يحفظ
die Sicherungskopie|نسخة احتياطية
`,
    `
Menna|Mein Handy funktioniert nicht mehr. Der Bildschirm ist kaputt.|موبايلي مبقاش شغال. الشاشة بايظة.
Moamen|Hast du schon versucht, es neu zu starten?|جرّبتي تعيدي تشغيله؟
Menna|Ja, aber es hilft nicht.|أيوه، بس مفيش فايدة.
Moamen|Dann bring es zur Reparatur. Das kostet nicht viel.|يبقى وديه للتصليح. مش هيكلّف كتير.
Menna|Ich hoffe, meine Fotos sind noch gespeichert.|أتمنى صوري تكون لسه محفوظة.
Moamen|Du solltest regelmäßig Sicherungskopien machen.|المفروض تعملي نسخ احتياطية بانتظام.
`);

  // ======================= B2 =======================
  U('B2', 'b2-1', '🏛️', 'Gesellschaft und Zusammenleben', 'المجتمع والعيش المشترك',
    'في B2 بنستخدم كلمات ربط أطول: "inwiefern" (إلى أي حد / بأي شكل)، "wobei" (مع إن)، "zumal" (خصوصاً إن). والجملة الاسمية كتير بتعوّض الجملة الفعلية: "die Verantwortung tragen" (يتحمل المسؤولية).',
    `
die Gesellschaft|المجتمع
die Regierung|الحكومة
die Wahl|الانتخابات / الاختيار
die Mehrheit|الأغلبية
die Verantwortung|المسؤولية
die Gleichberechtigung|المساواة في الحقوق
die Integration|الاندماج
die Chancengleichheit|تكافؤ الفرص
der Arbeitsmarkt|سوق العمل
fördern|يدعم / يشجّع
beeinflussen|يؤثّر في
die Entwicklung|التطور
die Eigeninitiative|المبادرة الذاتية
gehören zu|يرتبط بـ / ينتمي لـ
inwiefern|إلى أي حد / بأي شكل
`,
    `
Menna|Glaubst du, dass Integration nur die Aufgabe der Zugewanderten ist?|تفتكر إن الاندماج مسؤولية الوافدين بس؟
Moamen|Nein, ich denke, die Gesellschaft trägt ebenfalls Verantwortung.|لأ، أنا شايف إن المجتمع كمان بيتحمّل مسؤولية.
Menna|Inwiefern?|بأي شكل؟
Moamen|Zum Beispiel durch Sprachkurse und gleiche Chancen auf dem Arbeitsmarkt.|مثلاً من خلال كورسات اللغة وفرص متساوية في سوق العمل.
Menna|Das sehe ich ähnlich, wobei auch Eigeninitiative wichtig ist.|أنا شايفة كده برضه، مع إن المبادرة الشخصية مهمة كمان.
Moamen|Natürlich, beides gehört zusammen.|طبعاً، الاتنين مرتبطين ببعض.
`);

  U('B2', 'b2-2', '🌍', 'Umwelt und Klima', 'البيئة والمناخ',
    'Konjunktiv II للأمنيات والافتراضات: "Wenn jeder weniger Auto fahren würde, wäre die Luft besser." بنستخدم würde + مصدر، ومع sein/haben/modalverben بنستخدم الشكل الخاص: wäre, hätte, müsste, sollte, könnte.',
    `
der Klimawandel|التغيّر المناخي
die Erderwärmung|الاحتباس الحراري
erneuerbare Energien|الطاقات المتجددة
der Müll|الزبالة
recyceln|يعيد التدوير
der Verbrauch|الاستهلاك
die Ressourcen|الموارد
schonen|يحافظ على / يرشّد
die Abgase|العادم
der Ausstoß|الانبعاثات
das Umweltbewusstsein|الوعي البيئي
die Maßnahme|الإجراء / التدبير
der öffentliche Verkehr|المواصلات العامة
nachhaltig|مستدام
umsteigen|يغيّر (وسيلة)
`,
    `
Menna|Wenn jeder weniger Auto fahren würde, wäre die Luft besser.|لو كل واحد قلّل سواقة العربية، الهوا هيبقى أحسن.
Moamen|Das stimmt, aber der öffentliche Verkehr müsste dafür deutlich billiger sein.|صح، بس المواصلات العامة لازم تبقى أرخص بكتير علشان كده.
Menna|Außerdem sollte der Staat erneuerbare Energien stärker fördern.|وكمان المفروض الدولة تدعم الطاقة المتجددة أكتر.
Moamen|Ich würde sofort umsteigen, wenn es ein gutes Angebot gäbe.|أنا كنت هغيّر فوراً لو في عرض كويس.
Menna|Dann müssten wir auch weniger Müll produzieren und mehr recyceln.|يبقى لازم نقلّل الزبالة كمان ونعيد التدوير أكتر.
Moamen|Genau, jeder könnte im Alltag etwas dafür tun.|بالظبط، كل واحد ممكن يعمل حاجة في حياته اليومية.
`);

  U('B2', 'b2-3', '🎓', 'Studium und Forschung', 'الدراسة والبحث العلمي',
    '"sich entscheiden für" بتاخد Akkusativ: "Ich habe mich für den Master entschieden." وفي اللغة العلمية: "Die Studie belegt, dass ..." (الدراسة تثبت إن...). وبنقول "Ich drücke dir die Daumen" = بتمنالك التوفيق (بنضغط الإبهام).',
    `
das Studium|الدراسة الجامعية
die Universität|الجامعة
der Studiengang|التخصص / البرنامج
die Vorlesung|المحاضرة
das Seminar|السيمينار
die Prüfung|الامتحان
das Stipendium|المنحة
die Forschung|البحث العلمي
die Studie|الدراسة (البحثية)
das Ergebnis|النتيجة
belegen|يثبت / يدعم بالدليل
beantragen|يتقدم بطلب
sich entscheiden für|يقرر / يختار
die Entscheidung|القرار
Daumen drücken|يتمنى التوفيق
`,
    `
Menna|Wofür hast du dich entschieden: Master oder Berufseinstieg?|اتخذت قرار إيه: ماجستير ولا بداية الشغل؟
Moamen|Ich habe mich für den Master entschieden, weil mich die Forschung sehr interessiert.|اخترت الماجستير، لأن البحث العلمي بيهمني جداً.
Menna|Hast du ein Stipendium beantragt?|قدّمت على منحة؟
Moamen|Ja, die Entscheidung fällt nächsten Monat.|أيوه، القرار هيطلع الشهر الجاي.
Menna|Ich drücke dir die Daumen!|بتمنالك التوفيق!
`);

  U('B2', 'b2-4', '⚕️', 'Fachsprache: Apotheke und Gesundheitswesen', 'لغة المهنة: الصيدلية',
    'اللغة المهنية رسمية ودقيقة: بنستخدم Sie، وصيغ زي "Ich würde Ihnen empfehlen, ..." (أنصحك...). وفي الأدوية: "rezeptpflichtig" = بروشتة بس، "apothekenpflichtig" = من الصيدلية بس.',
    `
das Gesundheitswesen|القطاع الصحي
die Nebenwirkung|الأثر الجانبي
die Wechselwirkung|التداخل الدوائي
die Dosierung|الجرعة (وطريقتها)
der Wirkstoff|المادة الفعالة
die Packungsbeilage|النشرة الداخلية
rezeptpflichtig|بروشتة فقط
apothekenpflichtig|من الصيدلية فقط
verschreiben|يكتب (روشتة)
einnehmen|ياخد (دوا)
die Beratung|الاستشارة
die Verträglichkeit|مدى التحمّل
die Approbation|ترخيص مزاولة المهنة
die Anerkennung|الاعتراف بالشهادة
die Fachsprachprüfung|امتحان اللغة المهنية
benommen|دايخ / مش في وعيه
`,
    `
Kunde|Gibt es Nebenwirkungen bei diesem Medikament?|في أعراض جانبية للدوا ده؟
Apothekerin|Manche Patienten klagen über Müdigkeit. Deshalb sollten Sie nicht Auto fahren, wenn Sie sich benommen fühlen.|بعض المرضى بيشتكوا من تعب. علشان كده ما تسوقش لو حاسس بدوخة.
Kunde|Kann ich es zusammen mit meinen Blutdrucktabletten einnehmen?|أقدر آخده مع أقراص الضغط بتاعتي؟
Apothekerin|Es ist keine Wechselwirkung bekannt, aber ich würde Ihnen empfehlen, vorher mit Ihrem Arzt zu sprechen.|مفيش تداخل معروف، بس أنصحك تتكلم مع دكتورك الأول.
Kunde|Wie ist es zu dosieren?|الجرعة بتتاخد إزاي؟
Apothekerin|Einmal täglich eine Tablette, am besten morgens.|قرص مرة في اليوم، الأفضل الصبح.
`);

  U('B2', 'b2-5', '✉️', 'Beschwerde und formelle Kommunikation', 'الشكوى والمراسلات الرسمية',
    'في الإيميل الرسمي: "Sehr geehrte Damen und Herren," في البداية و"Mit freundlichen Grüßen" في الآخر. ومن الجُمل المفيدة: "Ich möchte mich über ... beschweren" (أريد أشتكي من...)، "Bezüglich Ihrer Lieferung..." (بخصوص شحنتكم).',
    `
die Beschwerde|الشكوى
sich beschweren|يشتكي
die Bestellung|الطلب (أوردر)
die Lieferung|التوصيل
die Verzögerung|التأخير
die Erstattung|رد المبلغ
umtauschen|يستبدل
die Garantie|الضمان
die Frist|المهلة
schriftlich|كتابياً
bezüglich|بخصوص
selbstverständlich|بالتأكيد / طبعاً
Sehr geehrte Damen und Herren|السادة المحترمين
Mit freundlichen Grüßen|مع خالص التحية
die Rückmeldung|الرد / الفيدباك
`,
    `
Kundin|Guten Tag, ich rufe wegen meiner Bestellung an. Sie ist immer noch nicht angekommen.|نهارك سعيد، بتصل بخصوص طلبي. لسه ما وصلش.
Mitarbeiter|Das tut mir leid. Könnten Sie mir bitte Ihre Bestellnummer nennen?|آسف لده. ممكن رقم الطلب من فضلك؟
Kundin|Natürlich. Sie lautet 48213. Ich habe sie vor drei Wochen bestellt.|طبعاً. هو 48213. أنا طلبته من تلات أسابيع.
Mitarbeiter|Ich sehe, es gab eine Verzögerung bei der Lieferung. Wir senden Ihnen den Artikel sofort erneut zu.|أشوف إن حصل تأخير في التوصيل. هنبعتلك المنتج تاني فوراً.
Kundin|Ich möchte außerdem eine Erstattung der Versandkosten.|وعايزة كمان استرداد مصاريف الشحن.
Mitarbeiter|Selbstverständlich, das lässt sich machen.|طبعاً، ده ممكن.
`);
})();
