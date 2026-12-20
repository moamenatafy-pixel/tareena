/* طريقنا — قسم الألماني: شاشات التعلّم (كلمات، محادثات، تمارين، صندوق كلمات مشترك) */
(function () {
  'use strict';
  var DATA = window.GERMAN_DATA;
  if (!DATA || !DATA.units || !DATA.units.length) return;

  var X = null; // أدوات التطبيق الرئيسي (بتتحط وقت فتح القسم)
  var h = null;
  var PASS = 70; // نسبة النجاح في تمرين الوحدة
  var LEVELS = [
    { id: 'A1', ar: 'مبتدئ', em: '🌱', note: 'تحيات وأرقام وعيلة وأكل وحياة يومية' },
    { id: 'A2', ar: 'أساسي', em: '🌿', note: 'صحة وسفر وشغل وماضي وتسوق' },
    { id: 'B1', ar: 'متوسط', em: '🌳', note: 'آراء وشغل وأوراق رسمية وتكنولوجيا' },
    { id: 'B2', ar: 'فوق المتوسط', em: '🏔️', note: 'مجتمع وبيئة ودراسة ولغة مهنية' }
  ];
  var units = DATA.units;

  function unitsOf(l) { return units.filter(function (u) { return u.level === l; }); }
  function levelPool(l) { var p = []; unitsOf(l).forEach(function (u) { p = p.concat(u.words); }); return p; }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function allWords() { var p = []; units.forEach(function (u) { p = p.concat(u.words); }); return p; }

  // ---------------------------------------------------------------
  // النطق (نطق الجهاز نفسه، بيشتغل من غير نت لو الصوت الألماني منزّل)
  // ---------------------------------------------------------------
  var speakToken = 0;
  function canSpeak() { return 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined'; }
  function speakable(t) { return String(t).replace(/→/g, ', ').replace(/\([^)]*\)/g, '').replace(/\//g, ' ').replace(/\s+/g, ' ').trim(); }
  function pickVoice() {
    var vs = [];
    try { vs = window.speechSynthesis.getVoices() || []; } catch (e) { vs = []; }
    var best = null;
    vs.forEach(function (v) {
      var l = String(v.lang || '').replace('_', '-').toLowerCase();
      if (l === 'de-de') { if (!best || best.lang.toLowerCase().indexOf('de') !== 0) best = v; else if (!best.localService && v.localService) best = v; }
      else if (!best && l.indexOf('de') === 0) best = v;
    });
    return best;
  }
  function stopSpeak() { speakToken++; try { if (canSpeak()) window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
  function speak(text, done) {
    if (!canSpeak()) { X.toast('جهازك مش بيدعم النطق الصوتي', true); if (done) done(); return; }
    var my = ++speakToken;
    try {
      window.speechSynthesis.cancel();
      var u = new window.SpeechSynthesisUtterance(speakable(text));
      u.lang = 'de-DE';
      var v = pickVoice(); if (v) u.voice = v;
      u.rate = 0.85;
      var fin = function () { if (done && my === speakToken) done(); };
      u.onend = fin; u.onerror = fin;
      window.speechSynthesis.speak(u);
    } catch (e) { if (done) done(); }
  }
  // تشغيل قايمة نصوص ورا بعض. onStep(i) بيتنادى قبل كل واحد، done() في الآخر
  function speakList(texts, onStep, done) {
    var my = ++speakToken, i = 0;
    function next() {
      if (my !== speakToken) return;
      if (i >= texts.length) { if (done) done(); return; }
      var idx = i++;
      if (onStep) onStep(idx);
      try {
        var u = new window.SpeechSynthesisUtterance(speakable(texts[idx]));
        u.lang = 'de-DE';
        var v = pickVoice(); if (v) u.voice = v;
        u.rate = 0.85;
        u.onend = function () { setTimeout(next, 350); };
        u.onerror = function () { setTimeout(next, 350); };
        window.speechSynthesis.speak(u);
      } catch (e) { next(); }
    }
    if (!canSpeak()) { X.toast('جهازك مش بيدعم النطق الصوتي', true); if (done) done(); return; }
    try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    next();
  }

  // ---------------------------------------------------------------
  // التقدّم (محفوظ على الموبايل + مزامنة مع الداتابيز لو متاحة)
  // ---------------------------------------------------------------
  var P = { mine: {}, partner: {}, db: false };
  function localProg() { try { return JSON.parse(X.safeStorage('get', 'tareena_de_prog') || '{}') || {}; } catch (e) { return {}; } }
  function saveLocal(id, pct) {
    var p = localProg();
    if (!(p[id] >= pct)) p[id] = pct;
    X.safeStorage('set', 'tareena_de_prog', JSON.stringify(p));
    P.mine[id] = Math.max(P.mine[id] || 0, pct);
  }
  function loadProgress() {
    P.mine = localProg(); P.partner = {};
    return Promise.resolve(X.rpc('german_progress_list')).then(function (res) {
      if (res.error) throw res.error;
      (res.data || []).forEach(function (r) {
        if (r.mine) P.mine[r.unit_id] = Math.max(P.mine[r.unit_id] || 0, r.best_pct);
        else P.partner[r.unit_id] = Math.max(P.partner[r.unit_id] || 0, r.best_pct);
      });
      P.db = true;
    }).catch(function () { P.db = false; });
  }
  function doneCount(map, list) { return list.filter(function (u) { return (map[u.id] || 0) >= PASS; }).length; }

  // ---------------------------------------------------------------
  // صندوق الكلمات المشترك
  // ---------------------------------------------------------------
  var BOX = { items: null, keys: {} };
  var BOX_ERR = {
    bad_de: 'اكتب الكلمة بالألماني (حتى 120 حرف)', bad_ar: 'اكتب معناها بالعربي (حتى 200 حرف)',
    too_many: 'الصندوق وصل للحد الأقصى', no_couple: 'لازم تكونوا متربطين في مساحة شغالة', not_found: 'الكلمة مش موجودة', bad_status: 'حالة غير صحيحة'
  };
  function fail(code) { var e = new Error(BOX_ERR[code] || 'حصلت مشكلة، جرّب تاني'); e.arMsg = BOX_ERR[code] || 'حصلت مشكلة، جرّب تاني'; return e; }
  function errText(e) { return (e && e.arMsg) ? e.arMsg : X.arErr(e); }
  function loadBox() {
    return Promise.resolve(X.rpc('german_box_list')).then(function (res) {
      if (res.error) throw res.error;
      BOX.items = res.data || []; BOX.keys = {};
      BOX.items.forEach(function (i) { BOX.keys[String(i.de).toLowerCase()] = 1; });
      return BOX.items;
    });
  }
  function addToBox(de, ar) {
    return Promise.resolve(X.rpc('german_box_add', { p_de: de, p_ar: ar })).then(function (res) {
      if (res.error) throw res.error;
      var r = res.data || {};
      if (!r.ok) throw fail(r.error);
      BOX.keys[String(de).toLowerCase()] = 1;
      return r;
    });
  }
  function setBoxStatus(id, status) {
    return Promise.resolve(X.rpc('german_box_set', { p_id: id, p_status: status })).then(function (res) {
      if (res.error) throw res.error;
      if (!(res.data || {}).ok) throw fail((res.data || {}).error);
    });
  }

  // ---------------------------------------------------------------
  // أدوات واجهة
  // ---------------------------------------------------------------
  function show(node) { stopSpeak(); X.mount(node); }
  function topbar(title, onBack) {
    return h('div', { class: 'topbar' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'رجوع', onclick: onBack }, X.icon('back')),
      h('div', { class: 'title' }, title));
  }
  function deText(t, cls) { return h('span', { class: 'de-de ' + (cls || ''), dir: 'ltr', lang: 'de' }, t); }
  function sayBtn(text) {
    return h('button', { class: 'de-say', type: 'button', 'aria-label': 'اسمع النطق', onclick: function (e) { e.stopPropagation(); speak(text); } }, '🔊');
  }
  function starBtn(w) {
    var b = h('button', { class: 'de-star', type: 'button', 'data-k': w[0].toLowerCase(), 'aria-label': 'ضيف لصندوق الكلمات' }, BOX.keys[w[0].toLowerCase()] ? '★' : '☆');
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (b.disabled) return;
      b.disabled = true;
      addToBox(w[0], w[1]).then(function (r) {
        b.textContent = '★';
        X.toast(r.existed ? 'الكلمة موجودة في الصندوق بالفعل' : 'اتضافت لصندوقنا ⭐');
      }).catch(function (err) { X.toast(errText(err), true); }).then(function () { b.disabled = false; });
    });
    return b;
  }
  function paintStars(root) {
    var list = root.querySelectorAll ? root.querySelectorAll('.de-star') : [];
    for (var i = 0; i < list.length; i++) list[i].textContent = BOX.keys[list[i].getAttribute('data-k')] ? '★' : '☆';
  }
  function pctChip(pct, who) {
    var done = (pct || 0) >= PASS;
    return h('span', { class: 'chip ' + (done ? 'ok' : 'wait') }, who + ' ' + (pct == null ? '—' : (done ? '✓ ' : '') + X.arNum(pct) + '٪'));
  }

  // ---------------------------------------------------------------
  // الشاشة الرئيسية للألماني
  // ---------------------------------------------------------------
  function wordOfDay() {
    var d = new Date(), all = allWords();
    var n = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();
    return all[n % all.length];
  }

  function homeScreen(skipLoad) {
    var pn = X.partnerName();
    var wod = wordOfDay();
    var total = units.length;
    var prog = h('div', { class: 'card' },
      h('h3', {}, 'تقدّمكم'),
      h('div', { class: 'chips' },
        pctChipText('إنت', doneCount(P.mine, units), total),
        P.db ? pctChipText(pn, doneCount(P.partner, units), total) : null),
      h('p', { class: 'muted small', style: 'margin-top:8px' }, 'الوحدة بتتحسب مكتملة لما تجيب ' + X.arNum(PASS) + '٪ أو أكتر في تمرينها.'));

    var levelCards = LEVELS.map(function (L) {
      var us = unitsOf(L.id);
      return h('button', { class: 'card de-level', type: 'button', onclick: function () { levelScreen(L.id); } },
        h('div', { class: 'de-lv-badge' }, L.id),
        h('div', { class: 'de-lv-body' },
          h('div', { class: 'de-lv-title' }, L.em + ' ' + L.ar),
          h('div', { class: 'muted small' }, L.note),
          h('div', { class: 'chips', style: 'margin-top:6px' },
            h('span', { class: 'chip wait' }, X.arNum(us.length) + ' وحدات'),
            h('span', { class: 'chip ' + (doneCount(P.mine, us) === us.length ? 'ok' : 'wait') }, 'إنت: ' + X.arNum(doneCount(P.mine, us)) + '/' + X.arNum(us.length)),
            P.db ? h('span', { class: 'chip wait' }, pn + ': ' + X.arNum(doneCount(P.partner, us)) + '/' + X.arNum(us.length)) : null)));
    });

    var wodCard = h('div', { class: 'card rose' },
      h('div', { class: 'muted small' }, 'كلمة النهارده'),
      h('div', { class: 'de-wod' }, deText(wod[0]), sayBtn(wod[0]), starBtn(wod)),
      h('div', { class: 'de-ar' }, wod[1]));

    var boxCard = h('div', { class: 'card' },
      h('h3', {}, 'صندوق كلماتنا ⭐'),
      h('p', { class: 'muted' }, 'الكلمات اللي بتضيفوها أنتم الاتنين في مكان واحد، تراجعوها سوا.'),
      h('button', { class: 'btn ghost', type: 'button', onclick: boxScreen }, 'افتح الصندوق'));

    var roomCard = h('div', { class: 'card rose' },
      h('h3', {}, 'غرفة محادثتنا بالألماني 💬'),
      h('p', { class: 'muted' }, 'اتكلموا مع بعض بالألماني بس: جمل جاهزة تساعدكم، ونطق، وتحفظوا أي جملة في الصندوق.'),
      h('button', { class: 'btn primary', type: 'button', onclick: chatRoomScreen }, 'ادخل الغرفة'));

    var root = h('div', { class: 'screen' },
      topbar('الألماني 🇩🇪', X.home),
      wodCard, roomCard, prog, levelCards, boxCard,
      canSpeak() ? null : h('p', { class: 'muted small', style: 'text-align:center' }, 'ملحوظة: جهازك مش بيدعم النطق الصوتي، فهتشوف الكلمات من غير صوت.'));
    show(root);

    if (!skipLoad) {
      Promise.all([loadProgress(), loadBox().catch(function () {})]).then(function () {
        if (root.isConnected) homeScreen(true);
      });
    }
  }
  function pctChipText(who, done, total) {
    return h('span', { class: 'chip ' + (done === total ? 'ok' : 'wait') }, who + ': ' + X.arNum(done) + ' من ' + X.arNum(total) + ' وحدة');
  }

  // ---------------------------------------------------------------
  // وحدات المستوى
  // ---------------------------------------------------------------
  function levelScreen(levelId) {
    var L = LEVELS.filter(function (x) { return x.id === levelId; })[0];
    var pn = X.partnerName();
    var list = unitsOf(levelId).map(function (u, i) {
      return h('button', { class: 'card de-unit', type: 'button', onclick: function () { unitScreen(u.id, 'words'); } },
        h('div', { class: 'de-un-em', 'aria-hidden': 'true' }, u.em),
        h('div', { class: 'de-un-body' },
          h('div', { class: 'de-un-ar' }, X.arNum(i + 1) + '. ' + u.ar),
          h('div', { class: 'de-un-de', dir: 'ltr', lang: 'de' }, u.de),
          h('div', { class: 'chips', style: 'margin-top:6px' },
            pctChip(P.mine[u.id] == null ? null : P.mine[u.id], 'إنت'),
            P.db ? pctChip(P.partner[u.id] == null ? null : P.partner[u.id], pn) : null)));
    });
    show(h('div', { class: 'screen' },
      topbar(L.id + ' — ' + L.ar, function () { homeScreen(true); }),
      list));
  }

  // ---------------------------------------------------------------
  // شاشة الوحدة: كلمات / محادثة / تمرين
  // ---------------------------------------------------------------
  function unitScreen(unitId, tab) {
    var u = units.filter(function (x) { return x.id === unitId; })[0];
    if (!u) return homeScreen(true);
    tab = tab || 'words';
    var body = h('div', {});
    var tabs = h('div', { class: 'tabs-auth', role: 'tablist' });
    [['words', 'كلمات'], ['dialog', 'محادثة'], ['quiz', 'تمرين']].forEach(function (t) {
      tabs.appendChild(h('button', { type: 'button', role: 'tab', class: t[0] === tab ? 'active' : '',
        onclick: function () { unitScreen(unitId, t[0]); } }, t[1]));
    });
    show(h('div', { class: 'screen' },
      topbar(u.em + ' ' + u.ar, function () { levelScreen(u.level); }),
      h('div', { class: 'de-un-de big', dir: 'ltr', lang: 'de' }, u.de),
      tabs, body));
    if (tab === 'words') wordsTab(u, body);
    else if (tab === 'dialog') dialogTab(u, body);
    else quizTab(u, body);
  }

  function wordsTab(u, body) {
    body.appendChild(h('div', { class: 'card rose' }, h('h3', {}, '💡 نصيحة الوحدة'), h('p', {}, u.tip)));
    var playBtn = h('button', { class: 'btn gold', type: 'button', style: 'margin-bottom:12px' }, '🔊 اسمع كل الكلمات');
    var playing = false;
    playBtn.addEventListener('click', function () {
      if (playing) { stopSpeak(); playing = false; playBtn.textContent = '🔊 اسمع كل الكلمات'; clearHi(); return; }
      playing = true; playBtn.textContent = '⏹ وقف';
      speakList(u.words.map(function (w) { return w[0]; }), function (i) { hi(i); }, function () { playing = false; playBtn.textContent = '🔊 اسمع كل الكلمات'; clearHi(); });
    });
    body.appendChild(playBtn);
    var rows = [];
    var card = h('div', { class: 'card' });
    u.words.forEach(function (w) {
      var row = h('div', { class: 'de-word' }, sayBtn(w[0]),
        h('div', { class: 'de-wtxt' }, deText(w[0]), h('div', { class: 'de-ar' }, w[1])), starBtn(w));
      rows.push(row);
      card.appendChild(row);
    });
    function clearHi() { rows.forEach(function (r) { r.classList.remove('hi'); }); }
    function hi(i) { clearHi(); if (rows[i]) { rows[i].classList.add('hi'); try { rows[i].scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* ignore */ } } }
    body.appendChild(card);
    body.appendChild(h('p', { class: 'muted small', style: 'text-align:center' }, 'اضغط ☆ علشان تضيف الكلمة لصندوقكم المشترك.'));
    body.appendChild(h('button', { class: 'btn primary', type: 'button', onclick: function () { unitScreen(u.id, 'dialog'); } }, 'كمّل: المحادثة'));
    loadBox().then(function () { if (body.isConnected) paintStars(body); }).catch(function () {});
  }

  function dialogTab(u, body) {
    var speakers = [];
    u.dlg.forEach(function (l) { if (speakers.indexOf(l[0]) === -1) speakers.push(l[0]); });
    var showAr = true, role = null, revealed = {}, playing = false;
    var box = h('div', { class: 'de-dlg' });
    var ctrl = h('div', { class: 'card' });
    var lineEls = [];

    function paintCtrl() {
      while (ctrl.firstChild) ctrl.removeChild(ctrl.firstChild);
      ctrl.appendChild(h('div', { class: 'chips' },
        h('button', { type: 'button', class: 'chip chip-btn ' + (showAr ? 'ok' : 'wait'), onclick: function () { showAr = !showAr; paint(); paintCtrl(); } }, showAr ? 'الترجمة: ظاهرة' : 'الترجمة: مخفية')));
      ctrl.appendChild(h('p', { class: 'muted small', style: 'margin:10px 0 6px' }, 'تمثيل الأدوار: اختار دورك وكمّل الجمل بنفسك:'));
      var chips = h('div', { class: 'chips' });
      chips.appendChild(h('button', { type: 'button', class: 'chip chip-btn ' + (role === null ? 'ok' : 'wait'), onclick: function () { role = null; revealed = {}; paint(); paintCtrl(); } }, 'بدون تمثيل'));
      speakers.forEach(function (s) {
        chips.appendChild(h('button', { type: 'button', class: 'chip chip-btn ' + (role === s ? 'ok' : 'wait'), onclick: function () { role = s; revealed = {}; paint(); paintCtrl(); } }, 'أنا ' + s));
      });
      ctrl.appendChild(chips);
      var pb = h('button', { class: 'btn gold', type: 'button', style: 'margin-top:12px' }, playing ? '⏹ وقف' : '▶ شغّل المحادثة بالصوت');
      pb.addEventListener('click', function () {
        if (playing) { stopSpeak(); playing = false; clearHi(); paintCtrl(); return; }
        playing = true; paintCtrl();
        speakList(u.dlg.map(function (l) { return l[1]; }), function (i) { hi(i); }, function () { playing = false; clearHi(); paintCtrl(); });
      });
      ctrl.appendChild(pb);
    }
    function clearHi() { lineEls.forEach(function (e) { e.classList.remove('hi'); }); }
    function hi(i) { clearHi(); if (lineEls[i]) { lineEls[i].classList.add('hi'); try { lineEls[i].scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* ignore */ } } }

    function paint() {
      while (box.firstChild) box.removeChild(box.firstChild);
      lineEls = [];
      u.dlg.forEach(function (l, i) {
        var side = speakers.indexOf(l[0]) === 0 ? 'a' : 'b';
        var hidden = role !== null && l[0] === role && !revealed[i];
        var el = h('div', { class: 'de-bubble ' + side + (hidden ? ' hidden-line' : '') },
          h('div', { class: 'de-who' }, l[0]),
          hidden
            ? h('div', { class: 'de-hid' }, 'دورك — قول الجملة بالألماني، وبعدين اضغط للتأكد')
            : h('div', { class: 'de-line' }, deText(l[1]), sayBtn(l[1])),
          (showAr || hidden) ? h('div', { class: 'de-ar' }, l[2]) : null);
        el.addEventListener('click', function () {
          if (hidden) { revealed[i] = true; paint(); speak(l[1]); }
          else speak(l[1]);
        });
        lineEls.push(el);
        box.appendChild(el);
      });
    }
    body.appendChild(ctrl);
    body.appendChild(box);
    paintCtrl(); paint();
    body.appendChild(h('button', { class: 'btn primary', type: 'button', style: 'margin-top:14px', onclick: function () { unitScreen(u.id, 'quiz'); } }, 'كمّل: التمرين'));
  }

  // ---------------------------------------------------------------
  // التمرين
  // ---------------------------------------------------------------
  function buildQuiz(u) {
    var pool = levelPool(u.level).filter(function (w) { return u.words.indexOf(w) === -1; });
    var chosen = shuffle(u.words).slice(0, 8);
    return chosen.map(function (w, i) {
      var type = (i % 3 === 2 && canSpeak()) ? 'listen' : (i % 2 === 0 ? 'de2ar' : 'ar2de');
      var field = type === 'de2ar' ? 1 : 0;
      var correct = w[field];
      var seen = {}; seen[correct] = 1;
      var opts = [correct];
      shuffle(u.words.filter(function (x) { return x !== w; })).concat(shuffle(pool)).forEach(function (x) {
        if (opts.length < 4 && !seen[x[field]]) { seen[x[field]] = 1; opts.push(x[field]); }
      });
      return { w: w, type: type, correct: correct, opts: shuffle(opts) };
    });
  }

  function quizTab(u, body) {
    var qs, idx, score, wrong;
    function start() { qs = buildQuiz(u); idx = 0; score = 0; wrong = []; step(); }

    function step() {
      while (body.firstChild) body.removeChild(body.firstChild);
      if (idx >= qs.length) return finish();
      var q = qs[idx], locked = false;
      var prompt;
      if (q.type === 'de2ar') prompt = h('div', { class: 'de-q' }, h('div', { class: 'muted small' }, 'إيه معنى الكلمة دي؟'), h('div', { class: 'de-q-word' }, deText(q.w[0]), sayBtn(q.w[0])));
      else if (q.type === 'ar2de') prompt = h('div', { class: 'de-q' }, h('div', { class: 'muted small' }, 'إزاي تقول ده بالألماني؟'), h('div', { class: 'de-q-word' }, h('span', { class: 'de-ar-big' }, q.w[1])));
      else prompt = h('div', { class: 'de-q' }, h('div', { class: 'muted small' }, 'اسمع واختار الكلمة الصح'), h('div', { class: 'de-q-word' }, h('button', { class: 'btn gold', type: 'button', style: 'width:auto;padding:0 22px', onclick: function () { speak(q.w[0]); } }, '🔊 اسمع تاني')));
      var next = h('button', { class: 'btn primary', type: 'button', hidden: true, style: 'margin-top:12px', onclick: function () { idx++; step(); } }, idx === qs.length - 1 ? 'شوف النتيجة' : 'السؤال اللي بعده');
      var optBox = h('div', { class: 'de-opts' });
      q.opts.forEach(function (o) {
        var isDe = q.type !== 'de2ar';
        var b = h('button', { type: 'button', class: 'de-opt' + (isDe ? ' ltr' : ''), dir: isDe ? 'ltr' : 'rtl' }, o);
        b.addEventListener('click', function () {
          if (locked) return;
          locked = true;
          var kids = optBox.children;
          for (var i = 0; i < kids.length; i++) { if (kids[i].textContent === q.correct) kids[i].classList.add('right'); }
          if (o === q.correct) { score++; } else { b.classList.add('bad'); wrong.push(q.w); }
          next.hidden = false;
          if (canSpeak() && q.type === 'ar2de') speak(q.w[0]);
        });
        optBox.appendChild(b);
      });
      body.appendChild(h('div', { class: 'muted small', style: 'text-align:center;margin-bottom:8px' }, 'سؤال ' + X.arNum(idx + 1) + ' من ' + X.arNum(qs.length)));
      body.appendChild(h('div', { class: 'card' }, prompt, optBox));
      body.appendChild(next);
      if (q.type === 'listen') speak(q.w[0]);
    }

    function finish() {
      var pct = Math.round(score / qs.length * 100);
      saveLocal(u.id, pct);
      Promise.resolve(X.rpc('german_progress_save', { p_unit: u.id, p_pct: pct })).then(function () {}, function () {});
      var passed = pct >= PASS;
      var card = h('div', { class: 'card hero' },
        h('div', { style: 'font-size:46px', 'aria-hidden': 'true' }, pct === 100 ? '🏆' : (passed ? '🎉' : '💪')),
        h('h2', {}, X.arNum(score) + ' من ' + X.arNum(qs.length) + ' (' + X.arNum(pct) + '٪)'),
        h('p', { class: 'muted' }, passed ? 'ما شاء الله! الوحدة دي اتحسبت مكتملة ✓' : 'قريب! محتاج ' + X.arNum(PASS) + '٪ علشان الوحدة تتحسب. جرّب تاني بعد ما تراجع الكلمات.'));
      body.appendChild(card);
      if (wrong.length) {
        var wl = h('div', { class: 'card' }, h('h3', {}, 'كلمات تراجعها'));
        wrong.forEach(function (w) { wl.appendChild(h('div', { class: 'de-word' }, sayBtn(w[0]), h('div', { class: 'de-wtxt' }, deText(w[0]), h('div', { class: 'de-ar' }, w[1])))); });
        var addAll = h('button', { class: 'btn ghost', type: 'button', style: 'margin-top:10px' }, 'ضيف الغلطات لصندوقنا ⭐');
        addAll.addEventListener('click', function () {
          addAll.disabled = true;
          wrong.reduce(function (p, w) { return p.then(function () { return addToBox(w[0], w[1]); }); }, Promise.resolve())
            .then(function () { X.toast('اتضافت للصندوق ✓'); addAll.textContent = 'اتضافت ✓'; })
            .catch(function (e) { addAll.disabled = false; X.toast(errText(e), true); });
        });
        wl.appendChild(addAll);
        body.appendChild(wl);
      }
      body.appendChild(h('button', { class: 'btn primary', type: 'button', onclick: start }, 'جرّب تمرين جديد'));
      var idxU = unitsOf(u.level).indexOf(u), nextU = unitsOf(u.level)[idxU + 1];
      if (nextU) body.appendChild(h('button', { class: 'btn ghost', type: 'button', onclick: function () { unitScreen(nextU.id, 'words'); } }, 'الوحدة اللي بعدها: ' + nextU.ar));
      body.appendChild(h('button', { class: 'btn text', type: 'button', style: 'display:block;margin:6px auto 0', onclick: function () { levelScreen(u.level); } }, 'رجوع لوحدات ' + u.level));
    }

    if (u.words.length < 4) { body.appendChild(h('p', { class: 'muted' }, 'مفيش كلمات كفاية للتمرين.')); return; }
    start();
  }


  // ---------------------------------------------------------------
  // غرفة المحادثة المشتركة بالألماني
  // ---------------------------------------------------------------
  var STARTERS = [
    ['A1', 'Wie geht es dir heute?', 'عامل إيه النهارده؟'],
    ['A1', 'Was hast du heute gegessen?', 'أكلت إيه النهارده؟'],
    ['A1', 'Was machst du heute Abend?', 'هتعمل إيه الليلة؟'],
    ['A1', 'Wie ist das Wetter bei dir?', 'الجو عندك عامل إزاي؟'],
    ['A2', 'Was hast du gestern gemacht?', 'عملت إيه امبارح؟'],
    ['A2', 'Wohin möchtest du im Urlaub fahren?', 'عايز تسافر فين في الإجازة؟'],
    ['A2', 'Was ist dein Lieblingsessen und warum?', 'إيه أكلتك المفضلة وليه؟'],
    ['A2', 'Was machen wir am Wochenende?', 'هنعمل إيه في نهاية الأسبوع؟'],
    ['B1', 'Wie stellst du dir unsere Zukunft vor?', 'متخيل مستقبلنا إزاي؟'],
    ['B1', 'Was war der schönste Moment diese Woche?', 'إيه أحلى لحظة الأسبوع ده؟'],
    ['B1', 'Welche Stadt in Deutschland würdest du gern besuchen?', 'أنهي مدينة في ألمانيا نفسك تزورها؟'],
    ['B2', 'Was bedeutet für dich eine gute Beziehung?', 'إيه معنى العلاقة الحلوة بالنسبة لك؟'],
    ['B2', 'Wenn du dein Leben ändern könntest, was würdest du tun?', 'لو تقدر تغيّر حياتك، هتعمل إيه؟']
  ];
  var CH = { level: 'A1' };

  function chatErr(code) {
    var m = { bad_text: 'اكتب رسالة (حتى 600 حرف)', no_couple: 'لازم تكونوا متربطين في مساحة شغالة' }[code];
    var e = new Error(m || 'حصلت مشكلة، جرّب تاني'); e.arMsg = e.message; return e;
  }

  function chatRoomScreen() {
    var pn = X.partnerName();
    var msgs = [], lastId = 0, timer = null, panel = null, firstLoad = true;
    var list = h('div', { class: 'chat-list' }, X.loadingNode());
    var input = h('textarea', { class: 'chat-input ltr', rows: '1', maxlength: '600', dir: 'ltr', lang: 'de', autocomplete: 'off', autocapitalize: 'sentences', spellcheck: 'false', placeholder: 'Schreib etwas auf Deutsch...', 'aria-label': 'رسالتك بالألماني' });
    function grow() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 120) + 'px'; }
    input.addEventListener('input', grow);
    var sendBtn = h('button', { class: 'send-btn', type: 'submit' }, 'إرسال');
    var phraseBtn = h('button', { class: 'icon-btn plus', type: 'button', 'aria-label': 'جمل جاهزة', onclick: function () { togglePanel(); } }, '💡');
    var panelBox = h('div', {});
    var starterBox = h('div', {});

    function nearBottom() { return (window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight - 160; }
    function toBottom() { window.scrollTo(0, document.documentElement.scrollHeight); }
    function dayLabel(d) { try { return d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return ''; } }
    function timeLabel(d) { try { return d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } }

    function saveWordModal(text) {
      var ov = h('div', { class: 'overlay', role: 'dialog', 'aria-modal': 'true' });
      function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
      var de = h('input', { type: 'text', class: 'ltr', maxlength: '120', dir: 'ltr', value: String(text).slice(0, 120), 'aria-label': 'بالألماني' });
      var ar = h('input', { type: 'text', maxlength: '200', placeholder: 'معناها بالعربي', 'aria-label': 'المعنى' });
      var err = h('div', {});
      var ok = h('button', { class: 'btn primary', type: 'button' }, 'ضيف للصندوق ⭐');
      ok.addEventListener('click', function () {
        while (err.firstChild) err.removeChild(err.firstChild);
        var d = de.value.trim(), a = ar.value.trim();
        if (!d || !a) { err.appendChild(X.msgBox('err', 'اكتب الجملة ومعناها')); return; }
        X.busy(ok, 'ثواني...', function () { return addToBox(d, a); }).then(function (r) {
          X.toast(r.existed ? 'موجودة بالفعل في الصندوق' : 'اتضافت للصندوق ✓'); close();
        }).catch(function (e) { err.appendChild(X.msgBox('err', errText(e))); });
      });
      ov.appendChild(h('div', { class: 'modal' }, h('h3', {}, 'احفظ في صندوق الكلمات'),
        h('div', { class: 'field' }, h('label', {}, 'ألماني'), de), h('div', { class: 'field' }, h('label', {}, 'عربي'), ar), err,
        h('div', { class: 'row', style: 'margin-top:12px' }, ok, h('button', { class: 'btn ghost', type: 'button', onclick: close }, 'إلغاء'))));
      ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
      document.body.appendChild(ov);
      setTimeout(function () { ar.focus(); }, 50);
    }

    function buildMsg(m) {
      var d = new Date(m.created_at);
      var bubble = h('div', { class: 'bubble' },
        h('div', { class: 'bt', dir: 'ltr', lang: 'de', style: 'text-align:left' }, m.body),
        h('div', { class: 'meta' },
          h('button', { class: 'msg-more', type: 'button', 'aria-label': 'اسمع', onclick: function () { speak(m.body); } }, '🔊'),
          h('button', { class: 'msg-more', type: 'button', 'aria-label': 'احفظ في الصندوق', onclick: function () { saveWordModal(m.body); } }, '⭐'),
          h('span', {}, timeLabel(d))));
      return h('div', { class: 'msg-row ' + (m.mine ? 'me' : 'them') }, h('div', { class: 'bwrap' }, bubble));
    }

    function render(forceBottom) {
      if (!list.isConnected) return;
      var stick = nearBottom();
      while (list.firstChild) list.removeChild(list.firstChild);
      if (!msgs.length) {
        list.appendChild(h('div', { class: 'muted', style: 'text-align:center;margin:40px 0' }, 'ابدأوا الكلام بالألماني مع ' + pn + ' 💬 (جرّب زرار 💡 للجمل الجاهزة)'));
      }
      var lastDay = '';
      msgs.forEach(function (m) {
        var day = dayLabel(new Date(m.created_at));
        if (day !== lastDay) { list.appendChild(h('div', { class: 'day-sep' }, day)); lastDay = day; }
        list.appendChild(buildMsg(m));
      });
      if (forceBottom || stick) toBottom();
    }

    function load() {
      return Promise.resolve(X.rpc('german_chat_list', { p_limit: 80, p_after: firstLoad ? 0 : lastId })).then(function (res) {
        if (res.error) throw res.error;
        var rows = res.data || [];
        if (firstLoad) { msgs = rows; }
        else if (rows.length) { msgs = msgs.concat(rows); }
        else return;
        if (msgs.length) lastId = msgs[msgs.length - 1].id;
        var was = firstLoad; firstLoad = false;
        render(was);
      });
    }

    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function startPoll() {
      stop();
      timer = setInterval(function () {
        if (!list.isConnected) { stop(); return; }
        if (document.hidden) return;
        load().catch(function () {});
      }, 4000);
    }

    // ---------- جمل جاهزة ----------
    function allPhrases(level) {
      var out = [], seen = {};
      unitsOf(level).forEach(function (u) {
        u.dlg.forEach(function (l) {
          var k = l[1].toLowerCase();
          if (!seen[k] && l[1].length <= 90) { seen[k] = 1; out.push([l[1], l[2]]); }
        });
      });
      return out;
    }
    function paintPanel() {
      while (panelBox.firstChild) panelBox.removeChild(panelBox.firstChild);
      if (!panel) return;
      var lv = h('div', { class: 'tabs-auth' });
      LEVELS.forEach(function (L) {
        lv.appendChild(h('button', { type: 'button', class: L.id === CH.level ? 'active' : '', onclick: function () { CH.level = L.id; paintPanel(); } }, L.id));
      });
      var items = h('div', { style: 'max-height:38vh;overflow:auto;display:flex;flex-direction:column;gap:6px;margin-top:8px' });
      allPhrases(CH.level).forEach(function (p) {
        items.appendChild(h('button', { type: 'button', class: 'card', style: 'text-align:start;padding:8px 12px;margin:0;cursor:pointer', onclick: function () {
          input.value = p[0]; grow(); input.focus(); panel = null; paintPanel();
        } }, h('div', { class: 'de-de', style: 'font-size:15px', dir: 'ltr', lang: 'de' }, p[0]), h('div', { class: 'de-ar', style: 'font-size:13px' }, p[1])));
      });
      panelBox.appendChild(h('div', { class: 'card', style: 'margin:0 0 8px' },
        h('div', { class: 'muted small' }, 'دوس على جملة تتكتب في الرسالة، وعدّل عليها براحتك'), lv, items));
    }
    function togglePanel() { panel = panel ? null : true; paintPanel(); if (panel) toBottom(); }

    // ---------- موضوع للكلام ----------
    function paintStarter() {
      while (starterBox.firstChild) starterBox.removeChild(starterBox.firstChild);
      var pool = STARTERS.filter(function (x) { return x[0] === CH.level; });
      var pick = pool[Math.floor(Math.random() * pool.length)];
      if (!pick) return;
      starterBox.appendChild(h('div', { class: 'card rose', style: 'margin:0 0 8px' },
        h('div', { class: 'muted small' }, 'سؤال تبدأوا بيه (' + CH.level + ')'),
        h('div', { class: 'de-wod' }, deText(pick[1]), sayBtn(pick[1])),
        h('div', { class: 'de-ar' }, pick[2]),
        h('div', { class: 'row', style: 'margin-top:8px' },
          h('button', { class: 'btn ghost', type: 'button', onclick: function () { input.value = pick[1]; grow(); input.focus(); } }, 'ابعته'),
          h('button', { class: 'btn text', type: 'button', onclick: function () { paintStarter(); } }, 'سؤال تاني'))));
    }

    var form = h('form', { class: 'composer', novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text) return;
      X.busy(sendBtn, '...', function () {
        return Promise.resolve(X.rpc('german_chat_send', { p_text: text })).then(function (res) {
          if (res.error) throw res.error;
          if (!res.data || !res.data.ok) throw chatErr(res.data && res.data.error);
          input.value = ''; grow();
          return load().then(function () { toBottom(); });
        });
      }).catch(function (err) { X.toast(errText(err), true); });
    } }, phraseBtn, input, sendBtn);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
        e.preventDefault(); if (form.requestSubmit) form.requestSubmit(); else sendBtn.click();
      }
    });

    paintStarter();
    var root = h('div', { class: 'screen chat' },
      topbar('محادثة ألماني مع ' + pn + ' 💬', function () { stop(); homeScreen(true); }),
      starterBox, list, panelBox, form);
    show(root);
    load().then(function () { startPoll(); }).catch(function (e) {
      while (list.firstChild) list.removeChild(list.firstChild);
      list.appendChild(X.msgBox('err', 'الغرفة مش شغالة لسه. شغّل ملف german_chat.sql في Supabase الأول. (' + errText(e) + ')'));
    });
  }

  // ---------------------------------------------------------------
  // صندوق الكلمات
  // ---------------------------------------------------------------
  function boxScreen() {
    var pn = X.partnerName();
    var filter = 'learning';
    var listBox = h('div', {}, X.loadingNode());
    var formErr = h('div', {});
    var inDe = h('input', { id: 'gde', type: 'text', class: 'ltr', maxlength: '120', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', placeholder: 'الكلمة بالألماني (مثلاً: der Hund)' });
    var inAr = h('input', { id: 'gar', type: 'text', maxlength: '200', autocomplete: 'off', placeholder: 'معناها بالعربي' });
    var tabs = h('div', { class: 'tabs-auth' });
    var reviewBtn = h('button', { class: 'btn gold', type: 'button', style: 'margin-bottom:12px', hidden: true }, '🃏 راجعوا الكلمات (بطاقات)');

    var form = h('form', { novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      while (formErr.firstChild) formErr.removeChild(formErr.firstChild);
      var de = inDe.value.trim(), ar = inAr.value.trim();
      if (!de || !ar) { formErr.appendChild(X.msgBox('err', 'اكتب الكلمة ومعناها')); return; }
      X.busy(addBtn, 'ثواني...', function () { return addToBox(de, ar); }).then(function (r) {
        inDe.value = ''; inAr.value = '';
        X.toast(r.existed ? 'الكلمة موجودة بالفعل' : 'اتضافت ✓');
        return refresh();
      }).catch(function (err) { formErr.appendChild(X.msgBox('err', errText(err))); });
    } });
    var addBtn = h('button', { class: 'btn primary', type: 'submit' }, 'ضيف للصندوق');
    form.appendChild(h('div', { class: 'field' }, h('label', { for: 'gde' }, 'ألماني'), inDe));
    form.appendChild(h('div', { class: 'field' }, h('label', { for: 'gar' }, 'عربي'), inAr));
    form.appendChild(formErr);
    form.appendChild(addBtn);

    function paintTabs() {
      while (tabs.firstChild) tabs.removeChild(tabs.firstChild);
      [['learning', 'بنتعلّمها'], ['known', 'حفظناها ✓']].forEach(function (t) {
        tabs.appendChild(h('button', { type: 'button', class: t[0] === filter ? 'active' : '', onclick: function () { filter = t[0]; paintTabs(); render(); } }, t[1]));
      });
    }
    function render() {
      while (listBox.firstChild) listBox.removeChild(listBox.firstChild);
      var items = (BOX.items || []).filter(function (i) { return i.status === filter; });
      reviewBtn.hidden = !((BOX.items || []).some(function (i) { return i.status === 'learning'; }));
      if (!items.length) {
        listBox.appendChild(h('div', { class: 'card', style: 'text-align:center' }, h('p', { class: 'muted' }, filter === 'learning' ? 'مفيش كلمات لسه. ضيف كلمة من فوق، أو من ☆ جوه الوحدات.' : 'لسه مفيش كلمات محفوظة. أول ما تحفظوا كلمة، علّموها هنا.')));
        return;
      }
      var card = h('div', { class: 'card' });
      items.forEach(function (it) {
        var toggle = h('button', { class: 'chip chip-btn wait', type: 'button' }, filter === 'learning' ? 'حفظتها ✓' : 'رجّعها للتعلّم');
        toggle.addEventListener('click', function () {
          toggle.disabled = true;
          setBoxStatus(it.id, filter === 'learning' ? 'known' : 'learning').then(refresh).catch(function (e) { toggle.disabled = false; X.toast(errText(e), true); });
        });
        var hide = h('button', { class: 'chip chip-btn wait', type: 'button', 'aria-label': 'إخفاء الكلمة' }, 'إخفاء');
        hide.addEventListener('click', function () {
          X.confirmModal({ title: 'تخفي الكلمة؟', text: 'هتختفي من القايمة عندكم الاتنين. (بتفضل محفوظة، ولو أضفتوها تاني هترجع.)', ok: 'إخفاء', cancel: 'إلغاء' }).then(function (yes) {
            if (!yes) return;
            return setBoxStatus(it.id, 'archived').then(refresh);
          }).catch(function (e) { X.toast(errText(e), true); });
        });
        card.appendChild(h('div', { class: 'de-word col' },
          h('div', { class: 'de-wrow' }, sayBtn(it.de), h('div', { class: 'de-wtxt' }, deText(it.de), h('div', { class: 'de-ar' }, it.ar))),
          h('div', { class: 'chips' }, h('span', { class: 'chip wait' }, it.mine ? 'ضفتها إنت' : 'ضافها ' + pn), toggle, hide)));
      });
      listBox.appendChild(card);
    }
    function refresh() {
      return loadBox().then(function () { if (listBox.isConnected) render(); }).catch(function (e) {
        if (listBox.isConnected) X.loadError(listBox, e, function () { while (listBox.firstChild) listBox.removeChild(listBox.firstChild); listBox.appendChild(X.loadingNode()); refresh(); });
      });
    }
    reviewBtn.addEventListener('click', function () {
      var learn = shuffle((BOX.items || []).filter(function (i) { return i.status === 'learning'; }));
      if (learn.length) reviewScreen(learn);
    });

    show(h('div', { class: 'screen' },
      topbar('صندوق كلماتنا ⭐', function () { homeScreen(true); }),
      h('div', { class: 'card' }, h('h3', {}, 'ضيف كلمة'), form),
      reviewBtn, tabs, listBox));
    paintTabs();
    refresh();
  }

  function reviewScreen(items) {
    var i = 0, known = 0, flipped = false;
    var body = h('div', {});
    function step() {
      while (body.firstChild) body.removeChild(body.firstChild);
      if (i >= items.length) {
        body.appendChild(h('div', { class: 'card hero' },
          h('div', { style: 'font-size:46px', 'aria-hidden': 'true' }, '🎉'),
          h('h2', {}, 'خلصتوا المراجعة'),
          h('p', { class: 'muted' }, 'عرفت ' + X.arNum(known) + ' من ' + X.arNum(items.length) + ' كلمة.')));
        body.appendChild(h('button', { class: 'btn primary', type: 'button', onclick: boxScreen }, 'رجوع للصندوق'));
        return;
      }
      var it = items[i]; flipped = false;
      var card = h('button', { class: 'card de-flash', type: 'button' });
      var yes = h('button', { class: 'btn primary', type: 'button', hidden: true }, 'عرفتها ✓');
      var no = h('button', { class: 'btn ghost', type: 'button', hidden: true }, 'لسه محتاجة مراجعة');
      function paint() {
        while (card.firstChild) card.removeChild(card.firstChild);
        card.appendChild(deText(it.de, 'big'));
        if (flipped) card.appendChild(h('div', { class: 'de-ar-big', style: 'margin-top:12px' }, it.ar));
        else card.appendChild(h('div', { class: 'muted small', style: 'margin-top:12px' }, 'اضغط تشوف المعنى'));
        yes.hidden = !flipped; no.hidden = !flipped;
      }
      card.addEventListener('click', function () { flipped = true; paint(); speak(it.de); });
      yes.addEventListener('click', function () {
        yes.disabled = true; no.disabled = true;
        setBoxStatus(it.id, 'known').then(function () { known++; i++; step(); }).catch(function (e) { yes.disabled = false; no.disabled = false; X.toast(errText(e), true); });
      });
      no.addEventListener('click', function () { i++; step(); });
      body.appendChild(h('div', { class: 'muted small', style: 'text-align:center;margin-bottom:8px' }, X.arNum(i + 1) + ' من ' + X.arNum(items.length)));
      body.appendChild(card); body.appendChild(yes); body.appendChild(no);
      paint();
      speak(it.de);
    }
    show(h('div', { class: 'screen' }, topbar('مراجعة الكلمات', boxScreen), body));
    step();
  }

  // ---------------------------------------------------------------
  window.TareenaGerman = {
    open: function (ctx) {
      X = ctx; h = ctx.h;
      try { if (canSpeak()) window.speechSynthesis.getVoices(); } catch (e) { /* تحميل الأصوات */ }
      P.mine = localProg();
      homeScreen(false);
    }
  };
})();
