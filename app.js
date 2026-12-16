/* طريقنا | Taree'na — المرحلة 1 (التسجيل وربط الزوجين) + المرحلة 2 (الأسئلة اليومية) + المرحلة 3 (النقاط والستريك واللوحة)
   ملاحظة أمان: أي نص جاي من المستخدم (زي الاسم) بيتحط بـ textContent بس، مفيش innerHTML على بيانات ديناميكية. */
(function () {
  'use strict';

  // ---------------------------------------------------------------
  // إعداد Supabase
  // ---------------------------------------------------------------
  var cfg = window.TAREENA_CONFIG || {};
  var configured = typeof cfg.SUPABASE_URL === 'string' && /^https:\/\/.+\.supabase\.co\/?$/.test(cfg.SUPABASE_URL) &&
    typeof cfg.SUPABASE_ANON_KEY === 'string' && cfg.SUPABASE_ANON_KEY.length > 20 && cfg.SUPABASE_ANON_KEY.indexOf('YOUR-') !== 0;

  var sb = null;
  function initClient() {
    if (!configured || !window.supabase) return false;
    sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    // بعد أي إجراء ناجح (رسالة، إجابة، ذكرى...) نبلّغ الشريك بإشعار
    var NOTIFY_MAP = { send_message: 'chat', submit_answer: 'answer', add_link: 'link', add_memory: 'memory', add_letter: 'letter',
      add_event: 'event', start_challenge: 'challenge_new', mark_challenge_done: 'challenge_done', start_game: 'chat' };
    var origRpc = sb.rpc.bind(sb);
    sb.rpc = function (name, args, opts) {
      var kind = NOTIFY_MAP[name];
      if (!kind) return origRpc(name, args, opts);
      return Promise.resolve(origRpc(name, args, opts)).then(function (res) {
        if (res && !res.error && !(res.data && res.data.ok === false)) {
          try { Promise.resolve(sb.functions.invoke('notify', { body: { type: kind } })).catch(function () {}); } catch (_) { /* الإشعار مش أساسي */ }
        }
        return res;
      });
    };
    window.sb = sb; // متاح في الكونسول لاختبارات العزل (مفيش خطر: نفس المفتاح العام اللي في الصفحة)
    return true;
  }

  // لو الـ CDN الأساسي اتحجب على الشبكة، بنجرب مصدر تاني قبل ما نستسلم
  function ensureLib() {
    if (window.supabase) return Promise.resolve(true);
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = 'https://unpkg.com/@supabase/supabase-js@2/dist/umd/supabase.js';
      s.onload = function () { resolve(!!window.supabase); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    });
  }

  // ---------------------------------------------------------------
  // الحالة
  // ---------------------------------------------------------------
  var S = {
    user: null,
    space: null,
    recovery: /type=recovery/.test(location.hash + location.search),
    tab: 'home',
    poll: null,
    installPrompt: null,
    today: null,
    dash: null,
    presTimer: null,
    presBound: false,
    presRefresh: null,
    chatRefresh: null,
    editing: false
  };
  var splashDone = new Promise(function (r) { setTimeout(r, 1100); });

  var $app = document.getElementById('app');
  var $toast = document.getElementById('toast');

  // ---------------------------------------------------------------
  // أدوات صغيرة
  // ---------------------------------------------------------------
  function h(tag, attrs) {
    var el = document.createElement(tag);
    var a = attrs || {};
    Object.keys(a).forEach(function (k) {
      var v = a[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    var kids = Array.prototype.slice.call(arguments, 2);
    (function add(list) {
      list.forEach(function (kid) {
        if (kid === null || kid === undefined || kid === false) return;
        if (Array.isArray(kid)) return add(kid);
        el.appendChild(kid.nodeType ? kid : document.createTextNode(String(kid)));
      });
    })(kids);
    return el;
  }

  // للنصوص الثابتة فقط (الشعار والأيقونات) — مش لبيانات المستخدم أبدًا
  function svg(markup) {
    var t = document.createElement('template');
    t.innerHTML = markup.trim();
    return t.content.firstChild;
  }

  var LOGO = '<svg class="logo" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<rect width="120" height="120" rx="28" fill="#6E1F2F"/>' +
    '<circle cx="60" cy="60" r="46" fill="none" stroke="#B8933F" stroke-width="1.5" opacity=".55"/>' +
    '<path d="M18 92 C30 88 42 80 54 72" fill="none" stroke="#FBF6EC" stroke-width="10" stroke-linecap="round"/>' +
    '<rect x="14" y="84" width="11" height="15" rx="3" transform="rotate(-20 19.5 91.5)" fill="#B8933F"/>' +
    '<path d="M102 92 C90 88 78 80 66 72" fill="none" stroke="#D9A5A0" stroke-width="10" stroke-linecap="round"/>' +
    '<circle cx="55" cy="70" r="9" fill="#FBF6EC"/><circle cx="65" cy="70" r="9" fill="#D9A5A0"/>' +
    '<path d="M60 62.3 A9 9 0 0 1 60 77.7 A9 9 0 0 1 60 62.3 Z" fill="#B8933F" opacity=".9"/>' +
    '<path d="M60 55 C60 55 46 46 46 36 C46 30.5 50.5 27 55.5 27 C58 27 60 28.8 60 31 C60 28.8 62 27 64.5 27 C69.5 27 74 30.5 74 36 C74 46 60 55 60 55 Z" fill="#B8933F"/></svg>';

  function logo(small) {
    var el = svg(LOGO);
    el.setAttribute('class', 'logo' + (small ? ' sm' : ''));
    return el;
  }

  function icon(name) {
    var paths = {
      home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
      journey: '<path d="M9 11l2.5 2.5L16 9"/><rect x="4" y="3.5" width="16" height="17" rx="3"/>',
      calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
      memories: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4.5 3.5"/>',
      trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5a2 2 0 0 0 0 4h3M16 6h3a2 2 0 0 1 0 4h-3M12 13v4M8.5 20h7"/>',
      gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>',
      back: '<path d="M9 5l7 7-7 7"/>'
    };
    return svg('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + '</svg>');
  }

  function toast(msg, isErr) {
    $toast.textContent = msg;
    $toast.className = 'toast show' + (isErr ? ' err' : '');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { $toast.className = 'toast'; }, 3200);
  }

  function stopPoll() { if (S.poll) { clearInterval(S.poll); S.poll = null; } }

  function mount(node) {
    stopPoll();
    while ($app.firstChild) $app.removeChild($app.firstChild);
    $app.appendChild(node);
    window.scrollTo(0, 0);
    syncNav(node);
  }

  // ---------------------------------------------------------------
  // زرار الرجوع في الموبايل: كل شاشة فرعية (شات، ورد، إعدادات...) ليها خطوة في
  // تاريخ المتصفح، فالرجوع بيفتح الشاشة اللي قبلها بدل ما يطلّعك من التطبيق.
  // ---------------------------------------------------------------
  var NAV = { back: null, popping: false };
  var BACK_SEL = '.topbar .icon-btn[aria-label="رجوع"]';
  function hasSubState() { return !!(history.state && history.state.tareenaSub); }
  function syncNav(node) {
    var btn = node && node.querySelector ? node.querySelector(BACK_SEL) : null;
    if (btn) {
      NAV.back = function () { NAV.popping = true; try { btn.click(); } finally { NAV.popping = false; } };
    } else if (node && node.querySelector && node.querySelector('.bottom-nav') && S.tab && S.tab !== 'home') {
      NAV.back = function () { S.tab = 'home'; S.editing = false; homeScreen(); };
    } else {
      NAV.back = null;
    }
    try { if (NAV.back && !hasSubState()) history.pushState({ tareenaSub: 1 }, ''); } catch (e) { /* مش مشكلة */ }
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest(BACK_SEL) : null;
    if (!t || NAV.popping || !hasSubState()) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    history.back();
  }, true);
  window.addEventListener('popstate', function () {
    var ov = document.querySelector('.overlay');
    if (ov) { // لو في نافذة مفتوحة، الرجوع بيقفلها بس
      if (ov.parentNode) ov.parentNode.removeChild(ov);
      try { history.pushState({ tareenaSub: 1 }, ''); } catch (e) { /* مش مشكلة */ }
      return;
    }
    if (NAV.back) NAV.back();
  });

  function busy(btn, label, fn) {
    var old = btn.textContent;
    btn.disabled = true;
    btn.textContent = label;
    return Promise.resolve().then(fn).then(function (r) { btn.disabled = false; btn.textContent = old; return r; },
      function (e) { btn.disabled = false; btn.textContent = old; throw e; });
  }

  function confirmModal(opts) {
    return new Promise(function (resolve) {
      var overlay = h('div', { class: 'overlay', role: 'dialog', 'aria-modal': 'true' });
      function close(v) { document.body.removeChild(overlay); resolve(v); }
      var no = h('button', { class: 'btn ghost', type: 'button', onclick: function () { close(false); } }, opts.cancel || 'إلغاء');
      var yes = h('button', { class: 'btn ' + (opts.danger ? 'danger' : 'primary'), type: 'button', onclick: function () { close(true); } }, opts.ok || 'تأكيد');
      overlay.appendChild(h('div', { class: 'modal' },
        h('h2', {}, opts.title),
        h('p', { class: 'muted' }, opts.text),
        h('div', { class: 'row' }, yes, no)));
      overlay.addEventListener('click', function (e) { if (e.target === overlay) close(false); });
      document.body.appendChild(overlay);
      no.focus();
    });
  }

  var ERR_MAP = [
    ['invalid login credentials', 'الإيميل أو الباسوورد غلط'],
    ['email not confirmed', 'لازم تأكد الإيميل الأول — شوف رسالة التأكيد في بريدك'],
    ['user already registered', 'الإيميل ده مسجل قبل كده، جرّب تسجل دخول'],
    ['password should be at least', 'الباسوورد قصير — لازم 8 حروف على الأقل'],
    ['same password', 'الباسوورد الجديد لازم يكون مختلف عن القديم'],
    ['rate limit', 'محاولات كتير، استنى شوية وجرّب تاني'],
    ['unable to validate email', 'الإيميل مش مكتوب صح'],
    ['failed to fetch', 'مفيش اتصال بالإنترنت'],
    ['networkerror', 'مفيش اتصال بالإنترنت'],
    ['already_in_couple', 'إنت مربوط بمساحة بالفعل'],
    ['not_authenticated', 'لازم تسجل دخول الأول'],
    ['couple_full', 'المساحة دي فيها شخصين بالفعل'],
    ['not_in_active_couple', 'لازم تكونوا متربطين في مساحة شغالة الأول'],
    ['no_questions', 'مفيش أسئلة متاحة دلوقتي'],
    ['could not find the function', 'التحديث الجديد لسه مش متفعّل في الداتابيز. شغّل آخر ملف SQL اتبعتلك في Supabase الأول.']
  ];
  function arErr(e) {
    var m = String((e && (e.message || e.error_description)) || e || '').toLowerCase();
    for (var i = 0; i < ERR_MAP.length; i++) if (m.indexOf(ERR_MAP[i][0]) !== -1) return ERR_MAP[i][1];
    return 'حصلت مشكلة غير متوقعة، جرّب تاني';
  }

  function safeStorage(op, k, v) {
    try { return op === 'get' ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (e) { return null; }
  }

  function firstChar(name) { var a = Array.from(String(name || '').trim()); return a.length ? a[0] : '؟'; }
  function fmtCode(c) { c = String(c || ''); return c.length === 10 ? c.slice(0, 5) + '-' + c.slice(5) : c; }
  function validEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s); }
  function appUrl() { return location.origin + location.pathname; }

  function msgBox(kind, text) { return h('div', { class: 'msg ' + kind, role: kind === 'err' ? 'alert' : 'status' }, text); }

  function passwordField(id, label, autocomplete) {
    var input = h('input', { id: id, type: 'password', class: 'has-eye ltr', autocomplete: autocomplete, required: true, minlength: '8' });
    var eye = h('button', { type: 'button', class: 'eye', 'aria-label': 'إظهار أو إخفاء الباسوورد', onclick: function () {
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      eye.textContent = show ? 'إخفاء' : 'إظهار';
    } }, 'إظهار');
    return { input: input, node: h('div', { class: 'field' }, h('label', { for: id }, label), h('div', { class: 'input-wrap' }, input, eye)) };
  }

  // ---------------------------------------------------------------
  // الشاشات
  // ---------------------------------------------------------------
  function setupMissingScreen(kind) {
    if (kind === 'lib') {
      mount(h('div', { class: 'screen center' }, logo(), h('h2', {}, 'مش قادرين نحمّل مكتبة الاتصال'),
        h('p', { class: 'muted' }, 'غالبًا الشبكة بتحجب مصدر التحميل. جرّب تبدّل بين الواي فاي وبيانات الموبايل، وبعدين دوس حاول تاني.'),
        h('button', { class: 'btn primary', type: 'button', onclick: function () { location.reload(); } }, 'حاول تاني')));
      return;
    }
    mount(h('div', { class: 'screen center' }, logo(), h('h2', {}, 'التطبيق لسه مش متوصل بالداتابيز'),
      h('p', { class: 'muted' }, 'افتح ملف config.js وحط فيه Project URL و anon key بتوع Supabase، وارفع الملفات تاني.')));
  }

  function splashScreen() {
    mount(h('div', { class: 'screen center' },
      h('div', { class: 'pulse' }, logo()),
      h('h1', {}, 'طريقنا'),
      h('div', { class: 'brand-en' }, "TAREE'NA"),
      h('p', { class: 'tagline' }, 'مش بنعد الأيام اللي عدت، إحنا بنبني طريقنا يوم ورا يوم.')));
  }

  function errorScreen(e) {
    mount(h('div', { class: 'screen center' }, logo(), h('h2', {}, 'مش قادرين نوصل للسيرفر'),
      h('p', { class: 'muted' }, arErr(e)),
      h('button', { class: 'btn primary', type: 'button', onclick: function () { route(); } }, 'حاول تاني')));
  }

  var ONB = [
    { em: '💞', t: 'مساحة ليكم انتم الاتنين بس', p: 'مفيش بروفايلات عامة ولا بوستات. بياناتكم محمية ومحدش يقدر يشوفها غيركم.' },
    { em: '🌿', t: 'يوم ورا يوم', p: 'سجلوا كلامكم، عبادتكم، مذاكرتكم وذكرياتكم، من غير ضغط ولا مقارنة.' },
    { em: '🔑', t: 'واحد يبدأ والتاني ينضم', p: 'حد فيكم بيعمل المساحة ويبعت كود الدعوة، والتاني بيدخله ويتربطوا.' }
  ];

  function onboardingScreen(i) {
    i = i || 0;
    var s = ONB[i];
    var last = i === ONB.length - 1;
    mount(h('div', { class: 'screen center' },
      h('div', { class: 'onb-art', 'aria-hidden': 'true' }, s.em),
      h('h1', {}, s.t),
      h('p', { class: 'muted', style: 'max-width:320px' }, s.p),
      h('div', { class: 'dots', 'aria-hidden': 'true' }, ONB.map(function (_, k) { return h('i', { class: k === i ? 'on' : '' }); })),
      h('button', { class: 'btn primary', type: 'button', onclick: function () {
        if (last) { safeStorage('set', 'tareena_onboarded', '1'); authScreen('signup'); } else onboardingScreen(i + 1);
      } }, last ? 'يلا نبدأ' : 'التالي'),
      last ? null : h('button', { class: 'btn text', type: 'button', onclick: function () { safeStorage('set', 'tareena_onboarded', '1'); authScreen('login'); } }, 'تخطي')));
  }

  function showAuthEntry() {
    if (safeStorage('get', 'tareena_onboarded')) authScreen('login'); else onboardingScreen(0);
  }

  function authScreen(mode, notice) {
    var isSignup = mode === 'signup';
    var box = h('div', {});
    if (notice) box.appendChild(msgBox(notice.kind, notice.text));

    function setErr(t) { var old = box.querySelector('.msg.err'); if (old) box.removeChild(old); if (t) box.appendChild(msgBox('err', t)); }

    var email = h('input', { id: 'email', type: 'email', class: 'ltr', autocomplete: 'email', required: true, inputmode: 'email', autocapitalize: 'none' });
    var pw = passwordField('password', 'الباسوورد', isSignup ? 'new-password' : 'current-password');
    var name = h('input', { id: 'name', type: 'text', autocomplete: 'given-name', required: true, maxlength: '40' });
    var pw2 = passwordField('password2', 'تأكيد الباسوورد', 'new-password');

    var submit = h('button', { class: 'btn primary', type: 'submit' }, isSignup ? 'إنشاء حساب' : 'تسجيل الدخول');

    var form = h('form', { novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      setErr('');
      var em = email.value.trim().toLowerCase();
      if (!validEmail(em)) return setErr('اكتب إيميل صحيح');
      if (pw.input.value.length < 8) return setErr('الباسوورد لازم يكون 8 حروف على الأقل');
      if (isSignup) {
        var nm = name.value.trim();
        if (!nm) return setErr('اكتب اسمك');
        if (pw.input.value !== pw2.input.value) return setErr('الباسوورد والتأكيد مش متطابقين');
        busy(submit, 'ثواني...', function () {
          return sb.auth.signUp({ email: em, password: pw.input.value, options: { data: { display_name: nm }, emailRedirectTo: appUrl() } });
        }).then(function (res) {
          if (res.error) return setErr(arErr(res.error));
          var u = res.data && res.data.user;
          if (u && u.identities && u.identities.length === 0) return setErr(arErr('user already registered'));
          if (!res.data.session) {
            authScreen('login', { kind: 'ok', text: 'اتبعتلك رسالة تأكيد على الإيميل. اضغط على اللينك اللي فيها وبعدين سجل دخول.' });
          }
        }).catch(function (err) { setErr(arErr(err)); });
      } else {
        busy(submit, 'ثواني...', function () {
          return sb.auth.signInWithPassword({ email: em, password: pw.input.value });
        }).then(function (res) { if (res.error) setErr(arErr(res.error)); })
          .catch(function (err) { setErr(arErr(err)); });
      }
    } },
      isSignup ? h('div', { class: 'field' }, h('label', { for: 'name' }, 'اسمك'), name) : null,
      h('div', { class: 'field' }, h('label', { for: 'email' }, 'الإيميل'), email),
      pw.node,
      isSignup ? pw2.node : null,
      submit,
      isSignup ? null : h('div', { style: 'text-align:center;margin-top:8px' },
        h('button', { class: 'btn text', type: 'button', onclick: forgotScreen }, 'نسيت الباسوورد؟')));

    box.appendChild(form);

    mount(h('div', { class: 'screen' },
      h('div', { style: 'text-align:center;margin:8px 0 18px' }, logo(), h('h1', {}, 'طريقنا'), h('p', { class: 'muted' }, isSignup ? 'اعمل حسابك وابدأ رحلتكم' : 'أهلًا بيك تاني ❤️')),
      h('div', { class: 'card' },
        h('div', { class: 'tabs-auth', role: 'tablist' },
          h('button', { type: 'button', role: 'tab', class: isSignup ? '' : 'active', onclick: function () { authScreen('login'); } }, 'دخول'),
          h('button', { type: 'button', role: 'tab', class: isSignup ? 'active' : '', onclick: function () { authScreen('signup'); } }, 'حساب جديد')),
        box)));
  }

  function forgotScreen() {
    var box = h('div', {});
    var email = h('input', { id: 'femail', type: 'email', class: 'ltr', autocomplete: 'email', required: true, autocapitalize: 'none' });
    var btn = h('button', { class: 'btn primary', type: 'submit' }, 'ابعتلي لينك الاستعادة');
    var form = h('form', { novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      box.innerHTML = '';
      var em = email.value.trim().toLowerCase();
      if (!validEmail(em)) { box.appendChild(msgBox('err', 'اكتب إيميل صحيح')); return; }
      busy(btn, 'ثواني...', function () { return sb.auth.resetPasswordForEmail(em, { redirectTo: appUrl() }); })
        .then(function (res) {
          if (res.error) box.appendChild(msgBox('err', arErr(res.error)));
          else box.appendChild(msgBox('ok', 'لو الإيميل ده مسجل عندنا، هيوصله لينك لتغيير الباسوورد.'));
        }).catch(function (err) { box.appendChild(msgBox('err', arErr(err))); });
    } }, h('div', { class: 'field' }, h('label', { for: 'femail' }, 'الإيميل'), email), btn);

    mount(h('div', { class: 'screen' },
      h('div', { style: 'text-align:center;margin:8px 0 18px' }, logo(), h('h2', {}, 'استعادة الباسوورد')),
      h('div', { class: 'card' }, box, form),
      h('button', { class: 'btn text', type: 'button', onclick: function () { authScreen('login'); } }, 'رجوع لتسجيل الدخول')));
  }

  function recoveryScreen() {
    var box = h('div', {});
    var pw = passwordField('np', 'الباسوورد الجديد', 'new-password');
    var pw2 = passwordField('np2', 'تأكيد الباسوورد الجديد', 'new-password');
    var btn = h('button', { class: 'btn primary', type: 'submit' }, 'حفظ الباسوورد الجديد');
    var form = h('form', { novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      box.innerHTML = '';
      if (pw.input.value.length < 8) { box.appendChild(msgBox('err', 'الباسوورد لازم يكون 8 حروف على الأقل')); return; }
      if (pw.input.value !== pw2.input.value) { box.appendChild(msgBox('err', 'الباسوورد والتأكيد مش متطابقين')); return; }
      busy(btn, 'ثواني...', function () { return sb.auth.updateUser({ password: pw.input.value }); })
        .then(function (res) {
          if (res.error) { box.appendChild(msgBox('err', arErr(res.error))); return; }
          S.recovery = false;
          try { history.replaceState(null, '', appUrl()); } catch (x) { /* مش مهم */ }
          toast('تم تغيير الباسوورد ✓');
          route();
        }).catch(function (err) { box.appendChild(msgBox('err', arErr(err))); });
    } }, pw.node, pw2.node, btn);

    mount(h('div', { class: 'screen' },
      h('div', { style: 'text-align:center;margin:8px 0 18px' }, logo(), h('h2', {}, 'باسوورد جديد')),
      h('div', { class: 'card' }, box, form)));
  }

  // ----- بعد تسجيل الدخول: إنشاء مساحة أو الانضمام بكود -----
  function setupScreen() {
    var lc = S.space && S.space.last_closed;
    var name = S.user && S.user.user_metadata && S.user.user_metadata.display_name;

    var spaceName = h('input', { id: 'sname', type: 'text', maxlength: '60', placeholder: 'طريقنا' });
    var createBtn = h('button', { class: 'btn primary', type: 'submit' }, 'ابدأ مساحتنا');
    var createBox = h('div', {});
    var createForm = h('form', { onsubmit: function (e) {
      e.preventDefault();
      createBox.innerHTML = '';
      busy(createBtn, 'ثواني...', function () { return sb.rpc('create_couple', { p_name: spaceName.value.trim() || 'طريقنا' }); })
        .then(function (res) {
          if (res.error) return createBox.appendChild(msgBox('err', arErr(res.error)));
          return refreshSpace().then(renderForSpace);
        }).catch(function (err) { createBox.appendChild(msgBox('err', arErr(err))); });
    } }, h('div', { class: 'field' }, h('label', { for: 'sname' }, 'اسم مساحتكم (اختياري)'), spaceName), createBtn);

    var code = h('input', { id: 'code', type: 'text', class: 'code-input', maxlength: '12', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'XXXXX-XXXXX' });
    var joinBtn = h('button', { class: 'btn gold', type: 'submit' }, 'انضم');
    var joinBox = h('div', {});
    var joinForm = h('form', { onsubmit: function (e) {
      e.preventDefault();
      joinBox.innerHTML = '';
      if (code.value.replace(/[^A-Za-z0-9]/g, '').length < 10) { joinBox.appendChild(msgBox('err', 'الكود 10 حروف وأرقام')); return; }
      busy(joinBtn, 'ثواني...', function () { return sb.rpc('join_couple', { p_code: code.value }); })
        .then(function (res) {
          if (res.error) return joinBox.appendChild(msgBox('err', arErr(res.error)));
          var r = res.data || {};
          if (!r.ok) {
            var t = { rate_limited: 'جرّبت كود غلط كتير. استنى 15 دقيقة وجرّب تاني.',
              invalid_code: 'الكود مش صحيح، أو المساحة دي مش بتستقبل أعضاء.',
              already_in_couple: 'إنت مربوط بمساحة بالفعل.' }[r.error] || 'مقدرناش نضمك للمساحة';
            return joinBox.appendChild(msgBox('err', t));
          }
          toast('اتربطتوا ببعض ❤️');
          return refreshSpace().then(renderForSpace);
        }).catch(function (err) { joinBox.appendChild(msgBox('err', arErr(err))); });
    } }, h('div', { class: 'field' }, h('label', { for: 'code' }, 'كود الدعوة'), code), joinBtn);

    mount(h('div', { class: 'screen' },
      h('div', { class: 'topbar' }, logo(true), h('div', { class: 'title' }, name ? 'أهلًا يا ' + name : 'أهلًا بيك'),
        h('button', { class: 'btn text', type: 'button', onclick: logout }, 'خروج')),
      lc ? msgBox('info', lc.closed_by_me ? 'إنت فصلت الحسابات. بياناتكم القديمة لسه محفوظة.' : 'شريكك فصل الحسابات. بياناتكم القديمة لسه محفوظة.') : null,
      h('div', { class: 'card' }, h('h2', {}, 'ابدأ مساحة جديدة'),
        h('p', { class: 'muted small' }, 'هتاخد كود تبعته لشريكك علشان ينضم.'), createBox, createForm),
      h('div', { class: 'card rose' }, h('h2', {}, 'عندي كود دعوة'),
        h('p', { class: 'muted small' }, 'لو شريكك عمل المساحة وبعتلك الكود.'), joinBox, joinForm)));
  }

  function waitingScreen() {
    var c = S.space.couple;
    var code = c.invite_code || '';

    var copyBtn = h('button', { class: 'btn primary', type: 'button', onclick: function () {
      copyText(code).then(function () { toast('اتنسخ الكود ✓'); }, function () { toast('انسخ الكود يدويًا', true); });
    } }, 'نسخ الكود');
    var shareBtn = h('button', { class: 'btn gold', type: 'button', onclick: function () {
      var text = 'انضم لمساحتنا على طريقنا ❤️\nكود الدعوة: ' + fmtCode(code) + '\n' + appUrl();
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else copyText(text).then(function () { toast('اتنسخت الدعوة ✓'); }, function () { toast('انسخ الكود يدويًا', true); });
    } }, 'مشاركة الدعوة');

    mount(h('div', { class: 'screen' },
      h('div', { class: 'topbar' }, logo(true), h('div', { class: 'title' }, c.name),
        h('button', { class: 'btn text', type: 'button', onclick: logout }, 'خروج')),
      h('div', { class: 'card hero' },
        h('h2', {}, 'مساحتكم جاهزة 🎉'),
        h('p', { class: 'muted' }, 'ابعت الكود ده لشريكك علشان يدخل بيه. المساحة بتقبل شخص واحد بس.'),
        h('div', { class: 'code-box', 'aria-label': 'كود الدعوة' }, fmtCode(code)),
        copyBtn, shareBtn),
      h('div', { class: 'card', style: 'text-align:center' },
        h('span', { class: 'spinner', 'aria-hidden': 'true' }), ' ',
        h('span', { class: 'muted' }, 'مستنيين شريكك ينضم... الشاشة هتتحدث لوحدها')),
      h('button', { class: 'btn text', type: 'button', onclick: askLeave }, 'إلغاء المساحة')));

    S.poll = setInterval(function () {
      refreshSpace().then(function () {
        if (S.space.state !== 'waiting') { toast('شريكك انضم ❤️'); renderForSpace(); }
      }).catch(function () { /* ممكن النت قطع، هنحاول تاني */ });
    }, 4000);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = h('textarea', { style: 'position:fixed;opacity:0' }); ta.value = text;
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta); ok ? resolve() : reject();
    });
  }

  // ----- الرئيسية + التابات -----
  var TABS = [
    { id: 'home', label: 'الرئيسية', icon: 'home' },
    { id: 'journey', label: 'رحلتنا', icon: 'journey' },
    { id: 'calendar', label: 'تقويمنا', icon: 'calendar', phase: 4, em: '📅', title: 'تقويمنا', text: 'تقويم الرحلة من أول يوم' },
    { id: 'memories', label: 'ذكرياتنا', icon: 'memories', phase: 4, em: '📷', title: 'ذكرياتنا', text: 'ألبوم الصور والذكريات' },
    { id: 'achievements', label: 'إنجازاتنا', icon: 'trophy', phase: 5, em: '🏆', title: 'إنجازاتنا', text: 'الشارات والتحديات' }
  ];

  function greeting() {
    var hr = new Date().getHours();
    return hr < 12 ? 'صباح الخير' : (hr < 18 ? 'نهارك سعيد' : 'مساء الخير');
  }

  function journeyDay(c) {
    var start = c.relationship_start_date ? new Date(c.relationship_start_date + 'T00:00:00') : new Date(c.created_at);
    var d = Math.floor((Date.now() - start.getTime()) / 86400000) + 1;
    return d < 1 ? 1 : d;
  }

  function homeScreen() {
    var sp = S.space, c = sp.couple, ms = sp.members;
    var tab = TABS.filter(function (t) { return t.id === S.tab; })[0] || TABS[0];
    var body;

    if (tab.id === 'home') {
      var a = ms[0] || { display_name: '' }, b = ms[1] || { display_name: '' };
      body = h('div', {},
        h('div', { class: 'card hero' },
          h('div', { class: 'muted' }, greeting()),
          h('div', { class: 'couple-row' },
            h('div', { class: 'avatar', 'aria-label': a.display_name }, firstChar(a.display_name)),
            h('div', { class: 'heart', 'aria-hidden': 'true' }, '♥'),
            h('div', { class: 'avatar b', 'aria-label': b.display_name }, firstChar(b.display_name))),
          h('h2', {}, a.display_name + ' و ' + b.display_name),
          presenceNode(),
          h('div', { class: 'big-num' }, String(journeyDay(c))),
          h('div', { class: 'muted' }, 'يوم من رحلتكم')),
        todayCard(),
        chatCard(),
        wirdCard(),
        prayerCard(),
        statsCard(),
        linksCard(),
        germanCard());
    } else if (tab.id === 'journey') {
      body = journeyBody();
    } else if (tab.id === 'calendar') {
      body = calendarBody();
    } else if (tab.id === 'memories') {
      body = memoriesBody();
    } else if (tab.id === 'achievements') {
      body = achievementsBody();
    } else {
      body = h('div', { class: 'card soon' },
        h('div', { class: 'em', 'aria-hidden': 'true' }, tab.em),
        h('h2', {}, tab.title),
        h('p', { class: 'muted' }, tab.text),
        h('p', { class: 'small', style: 'color:var(--gold);font-weight:700' }, 'قريبًا — المرحلة ' + tab.phase));
    }

    var nav = h('nav', { class: 'bottom-nav', 'aria-label': 'التنقل الرئيسي' }, TABS.map(function (t) {
      return h('button', { type: 'button', class: t.id === S.tab ? 'active' : '', 'aria-current': t.id === S.tab ? 'page' : null,
        onclick: function () { S.tab = t.id; S.editing = false; homeScreen(); } }, icon(t.icon), h('span', {}, t.label));
    }));

    var screen = h('div', { class: 'screen has-nav' },
      h('div', { class: 'topbar' }, logo(true), h('div', { class: 'title' }, c.name),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'الإعدادات', onclick: settingsScreen }, icon('gear'))),
      body);
    mount(h('div', {}, screen, nav));
    // في الرئيسية: نحدّث حالة "أونلاين / آخر ظهور" كل 30 ثانية
    if (tab.id === 'home') {
      S.poll = setInterval(function () {
        if (document.hidden) return;
        if (S.presRefresh) S.presRefresh();
        if (S.chatRefresh) S.chatRefresh();
      }, 30000);
    }
  }

  // ----- الأسئلة اليومية (المرحلة 2) -----
  function loadToday() {
    return sb.rpc('today_question').then(function (res) {
      if (res.error) throw res.error;
      S.today = res.data;
      return S.today;
    });
  }

  // تاريخ النهاردة بتوقيت القاهرة (YYYY-MM-DD)
  function cairoToday() {
    try { return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }); } catch (e) { return null; }
  }
  function todayFresh() {
    var c = cairoToday();
    return !!(S.today && (!c || S.today.date === c));
  }

  function isTyping() {
    var ta = document.querySelector('textarea');
    return !!(ta && ta.value.trim());
  }

  function partnerName() {
    var p = S.space && S.space.members.filter(function (m) { return !m.is_me; })[0];
    return (p && p.display_name) || 'شريكك';
  }

  function dateLabel(iso) {
    try {
      return new Date(iso + 'T12:00:00').toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
    } catch (e) { return iso; }
  }

  function statusChip(ok, text) {
    return h('span', { class: 'chip ' + (ok ? 'ok' : 'wait') }, (ok ? '✓ ' : '… ') + text);
  }

  function loadError(box, e, retry) {
    while (box.firstChild) box.removeChild(box.firstChild);
    box.appendChild(msgBox('err', arErr(e)));
    box.appendChild(h('button', { class: 'btn ghost', type: 'button', onclick: retry }, 'حاول تاني'));
  }

  function loadingNode() {
    return h('div', { class: 'muted', style: 'text-align:center;padding:10px' }, h('span', { class: 'spinner', 'aria-hidden': 'true' }), ' ثواني...');
  }

  // كارت سؤال النهاردة في الرئيسية
  function todayCard() {
    var box = h('div', {}, loadingNode());
    var card = h('div', { class: 'card' }, h('h3', {}, 'سؤال النهاردة'), box);

    function fill() {
      var t = S.today;
      while (box.firstChild) box.removeChild(box.firstChild);
      var mine = !!t.my_answer;
      box.appendChild(h('p', { class: 'q-mini' }, t.question.body));
      box.appendChild(h('div', { class: 'chips' },
        statusChip(mine, 'إجابتك'),
        statusChip(t.partner_answered, partnerName())));
      box.appendChild(h('button', { class: 'btn primary', type: 'button', style: 'margin-top:14px',
        onclick: function () { S.tab = 'journey'; S.editing = false; homeScreen(); } },
        mine ? (t.partner_answered ? 'شوف الإجابات' : 'افتح السؤال') : 'جاوب دلوقتي'));
    }

    function go() {
      (todayFresh() ? Promise.resolve(S.today) : loadToday()).then(function () { if (box.isConnected) fill(); },
        function (e) { if (box.isConnected) loadError(box, e, go); });
    }
    go();
    return card;
  }

  // تاب رحلتنا: السؤال + الإجابتين + الأيام اللي فاتت
  function journeyBody() {
    var box = h('div', {}, loadingNode());

    function render() {
      if (!box.isConnected) return;
      var t = S.today;
      var pn = partnerName();
      var mine = t.my_answer;
      while (box.firstChild) box.removeChild(box.firstChild);
      stopPoll();

      box.appendChild(h('div', { class: 'card hero q-card' },
        h('span', { class: 'chip cat' }, t.question.category),
        h('h2', { class: 'q-text' }, t.question.body),
        h('div', { class: 'muted small' }, dateLabel(t.date))));

      if (!mine && !S.editing && t.can_reroll) {
        box.appendChild(h('button', { class: 'btn text', type: 'button', style: 'display:block;margin:-6px auto 10px', onclick: function (ev) {
          var rb = ev.currentTarget;
          busy(rb, 'ثواني...', function () { return sb.rpc('reroll_question'); }).then(function (res) {
            if (res.error) throw res.error;
            var r = res.data || {};
            if (!r.ok) toast({ already_answered: 'حد فيكم جاوب بالفعل، مينفعش نغيّر السؤال', too_many: 'وصلت للحد اليومي لتغيير السؤال' }[r.error] || 'مقدرناش نغيّر السؤال', true);
            else toast('اتغيّر السؤال ✓');
            S.dash = null;
            return loadToday().then(render);
          }).catch(function (e2) { toast(arErr(e2), true); });
        } }, '🔄 سؤال تاني (' + arNum(t.rerolls_left) + ' متبقي)'));
      }

      if (!mine || S.editing) {
        var ta = h('textarea', { class: 'ta', rows: '5', maxlength: '1000', placeholder: 'اكتب إجابتك هنا...', 'aria-label': 'إجابتك' });
        if (mine) ta.value = mine.text;
        var counter = h('div', { class: 'counter muted small' }, (ta.value.length) + ' / 1000');
        ta.addEventListener('input', function () { counter.textContent = ta.value.length + ' / 1000'; });
        var err = h('div', {});
        var save = h('button', { class: 'btn primary', type: 'submit' }, mine ? 'حفظ التعديل' : 'احفظ إجابتي');
        var form = h('form', { novalidate: true, onsubmit: function (e) {
          e.preventDefault();
          err.innerHTML = '';
          if (!ta.value.trim()) { err.appendChild(msgBox('err', 'اكتب إجابتك الأول')); return; }
          busy(save, 'ثواني...', function () { return sb.rpc('submit_answer', { p_text: ta.value }); })
            .then(function (res) {
              if (res.error) throw res.error;
              if (!res.data || !res.data.ok) {
                err.appendChild(msgBox('err', res.data && res.data.error === 'too_long' ? 'الإجابة طويلة (الحد 1000 حرف)' : 'اكتب إجابتك الأول'));
                return;
              }
              S.editing = false;
              S.dash = null;
              toast(mine ? 'اتحفظت ✓' : 'اتحفظت ✓ +' + (t.partner_answered ? 15 : 10) + ' نقاط');
              return loadToday().then(render);
            }).catch(function (e2) { err.appendChild(msgBox('err', arErr(e2))); });
        } },
          ta, counter, err, save,
          mine ? h('button', { class: 'btn text', type: 'button', onclick: function () { S.editing = false; render(); } }, 'إلغاء التعديل') : null);
        box.appendChild(h('div', { class: 'card' }, h('h3', {}, 'إجابتك'), form,
          mine ? null : h('p', { class: 'muted small', style: 'margin:10px 0 0' }, 'إجابة ' + pn + ' هتظهرلك أول ما تجاوب إنت.')));
      } else {
        box.appendChild(h('div', { class: 'card' },
          h('h3', {}, 'إجابتك'),
          h('p', { class: 'answer' }, mine.text),
          h('button', { class: 'btn text', type: 'button', onclick: function () { S.editing = true; render(); } }, 'تعديل')));
      }

      if (mine && !S.editing) {
        if (t.partner_answer) {
          box.appendChild(h('div', { class: 'card rose' }, h('h3', {}, 'إجابة ' + pn), h('p', { class: 'answer' }, t.partner_answer.text)));
        } else {
          box.appendChild(h('div', { class: 'card', style: 'text-align:center' },
            h('span', { class: 'spinner', 'aria-hidden': 'true' }), ' ', h('span', { class: 'muted' }, 'مستنيين ' + pn + ' يجاوب...')));
        }
      } else if (!mine && t.partner_answered) {
        box.appendChild(h('div', { class: 'card rose', style: 'text-align:center' }, h('span', {}, pn + ' جاوب بالفعل 💌 جاوب إنت وهتشوف إجابته.')));
      }

      box.appendChild(historyBlock());

      // لو إجابتي اتحفظت وشريكي لسه، نسأل السيرفر كل 15 ثانية
      if (mine && !t.partner_answered && !S.editing) {
        S.poll = setInterval(function () {
          if (!box.isConnected || document.hidden) return;
          loadToday().then(function () { if (S.today.partner_answered) { S.dash = null; toast(pn + ' جاوب ❤️ (+5 نقاط ليكم)'); render(); } }).catch(function () {});
        }, 15000);
      }
    }

    function go() {
      loadToday().then(render, function (e) { loadError(box, e, go); });
    }
    // بنأجّل ثانية علشان الـ box يكون اتركّب في الصفحة قبل ما نرسم فيه
    Promise.resolve().then(function () {
      if (!todayFresh()) return go();
      render();
      // نحدّث من السيرفر كل ما نفتح التاب (علشان لو شريكي جاوب)، من غير ما نمسح كلام بيتكتب
      loadToday().then(function () { if (box.isConnected && !S.editing && !isTyping()) render(); }).catch(function () {});
    });
    return box;
  }

  function historyBlock() {
    var wrap = h('div', {});
    var btn = h('button', { class: 'btn ghost', type: 'button' }, 'الأيام اللي فاتت');
    btn.addEventListener('click', function () {
      busy(btn, 'ثواني...', function () { return sb.rpc('answer_history', { p_limit: 30 }); })
        .then(function (res) {
          if (res.error) throw res.error;
          var list = res.data || [];
          wrap.innerHTML = '';
          wrap.appendChild(h('h3', { style: 'margin:6px 0 10px' }, 'الأيام اللي فاتت'));
          if (!list.length) { wrap.appendChild(h('p', { class: 'muted' }, 'لسه مفيش أيام فاتت. أول ما تجاوبوا النهاردة هتلاقوها هنا بكرة.')); return; }
          var pn = partnerName();
          list.forEach(function (it) {
            wrap.appendChild(h('div', { class: 'card hist' },
              h('div', { class: 'muted small' }, dateLabel(it.date)),
              h('div', { class: 'q-hist' }, it.question),
              h('div', { class: 'who' }, 'إنت'), h('p', { class: 'answer' }, it.my_answer),
              h('div', { class: 'who' }, pn), h('p', { class: 'answer' }, it.partner_answer || 'مجاوبش اليوم ده')));
          });
        }).catch(function (e) { toast(arErr(e), true); });
    });
    wrap.appendChild(btn);
    return wrap;
  }

  // ----- النقاط والستريك واللوحة (المرحلة 3) -----
  var LEVELS = [
    { min: 0, name: 'أول الطريق' },
    { min: 100, name: 'خطوات ثابتة' },
    { min: 300, name: 'رفقة' },
    { min: 600, name: 'ألفة' },
    { min: 1000, name: 'سكن ومودة' },
    { min: 1600, name: 'رحمة' },
    { min: 2500, name: 'طريق طويل' }
  ];

  function levelInfo(total) {
    var idx = 0;
    for (var i = 0; i < LEVELS.length; i++) if (total >= LEVELS[i].min) idx = i;
    var cur = LEVELS[idx], next = LEVELS[idx + 1] || null;
    var pct = next ? Math.round(((total - cur.min) / (next.min - cur.min)) * 100) : 100;
    return { level: idx + 1, cur: cur, next: next, pct: pct };
  }

  function kindLabel(k) {
    if (k === 'answer') return 'جاوب على سؤال اليوم';
    if (k === 'both') return 'الاتنين جاوبتوا في نفس اليوم';
    var m = /^streak_(\d+)$/.exec(String(k));
    if (m) return 'مكافأة ستريك ' + m[1] + ' يوم';
    return 'نقاط';
  }

  function loadDash() {
    return sb.rpc('dashboard').then(function (res) {
      if (res.error) throw res.error;
      S.dash = res.data;
      return S.dash;
    });
  }

  function statTile(em, num, label) {
    return h('div', { class: 'stat' },
      h('div', { class: 'stat-num' }, h('span', { 'aria-hidden': 'true' }, em + ' '), String(num)),
      h('div', { class: 'muted small' }, label));
  }

  // كارت مختصر في الرئيسية
  function statsCard() {
    var box = h('div', {}, S.dash ? null : loadingNode());
    var card = h('div', { class: 'card' }, h('h3', {}, 'لوحتنا'), box);

    function fill() {
      var d = S.dash;
      while (box.firstChild) box.removeChild(box.firstChild);
      box.appendChild(h('div', { class: 'stat-row' },
        statTile('🔥', d.couple_streak, d.couple_streak === 1 ? 'يوم متتالي' : 'يوم متتالي سوا'),
        statTile('⭐', d.total_points, 'نقاطنا')));
      box.appendChild(h('button', { class: 'btn ghost', type: 'button', style: 'margin-top:14px', onclick: dashboardScreen }, 'افتح لوحتنا'));
    }

    function go() {
      loadDash().then(function () { if (box.isConnected) fill(); },
        function (e) { if (box.isConnected) loadError(box, e, go); });
    }
    if (S.dash) fill();
    Promise.resolve().then(go);
    return card;
  }

  function dashboardScreen() {
    var pn = partnerName();
    var box = h('div', {}, S.dash ? null : loadingNode());

    function render() {
      if (!box.isConnected) return;
      var d = S.dash;
      var lv = levelInfo(d.total_points);
      while (box.firstChild) box.removeChild(box.firstChild);

      // الستريك
      box.appendChild(h('div', { class: 'card hero' },
        h('div', { class: 'muted' }, 'ستريككم المشترك'),
        h('div', { class: 'big-num' }, h('span', { 'aria-hidden': 'true' }, '🔥 '), String(d.couple_streak)),
        h('div', { class: 'muted' }, d.couple_streak ? 'يوم متتالي جاوبتوا فيه الاتنين' : 'ابدأوا ستريك جديد: جاوبوا الاتنين النهاردة'),
        h('div', { class: 'chips', style: 'justify-content:center;margin-top:12px' },
          h('span', { class: 'chip' }, 'أطول ستريك ' + d.best_streak),
          h('span', { class: 'chip' }, 'ستريكك إنت ' + d.my_streak))));

      // آخر 7 أيام
      var grid = h('div', { class: 'week' });
      d.week.forEach(function (w) {
        var full = w.me && w.partner;
        var state = full ? 'full' : ((w.me || w.partner) ? 'half' : '');
        var dt = new Date(w.date + 'T12:00:00');
        var label = dt.toLocaleDateString('ar-EG', { weekday: 'long' });
        var desc = full ? 'إنتوا الاتنين جاوبتوا' : (w.me ? 'إنت بس جاوبت' : (w.partner ? pn + ' بس جاوب' : 'محدش جاوب'));
        grid.appendChild(h('div', { class: 'wd', 'aria-label': label + ': ' + desc },
          h('div', { class: 'wd-name', 'aria-hidden': 'true' }, dt.toLocaleDateString('ar-EG', { weekday: 'short' })),
          h('div', { class: 'wd-dot ' + state + (w.date === d.today ? ' today' : ''), 'aria-hidden': 'true' }, full ? '♥' : (state ? '•' : ''))));
      });
      box.appendChild(h('div', { class: 'card' }, h('h3', {}, 'آخر 7 أيام'), grid,
        h('p', { class: 'muted small', style: 'margin:12px 0 0' }, '♥ الاتنين جاوبتوا · • واحد بس جاوب. الستريك بيزيد لما الاتنين يجاوبوا في نفس اليوم.')));

      // النقاط والمستوى
      var mx = Math.max(d.my_points, d.partner_points, 1);
      function barRow(name, pts, cls) {
        var fillEl = h('div', { class: 'bar-fill ' + cls });
        fillEl.style.width = Math.round((pts / mx) * 100) + '%';
        return h('div', { class: 'bar-row' },
          h('div', { class: 'bar-top' }, h('span', {}, name), h('b', {}, String(pts))),
          h('div', { class: 'bar' }, fillEl));
      }
      var lvFill = h('div', { class: 'bar-fill gold' });
      lvFill.style.width = lv.pct + '%';
      box.appendChild(h('div', { class: 'card' },
        h('h3', {}, 'النقاط'),
        h('div', { class: 'lvl' },
          h('div', { class: 'lvl-name' }, 'المستوى ' + lv.level + ': ' + lv.cur.name),
          h('div', { class: 'bar' }, lvFill),
          h('div', { class: 'muted small' }, lv.next ? ('باقي ' + (lv.next.min - d.total_points) + ' نقطة على "' + lv.next.name + '"') : 'وصلتوا لأعلى مستوى 🎉')),
        barRow('إنت', d.my_points, 'rose'),
        barRow(pn, d.partner_points, 'burg'),
        h('div', { class: 'kv', style: 'margin-top:8px' }, h('span', {}, 'مجموع نقاطنا'), h('span', {}, String(d.total_points))),
        h('div', { class: 'kv' }, h('span', {}, 'أيام جاوبت فيها'), h('span', {}, String(d.days_answered_me))),
        h('div', { class: 'kv' }, h('span', {}, 'أيام جاوبتوا فيها سوا'), h('span', {}, String(d.days_both)))));

      // آخر النقاط
      var recent = h('div', { class: 'card' }, h('h3', {}, 'آخر النقاط'));
      if (!d.recent.length) recent.appendChild(h('p', { class: 'muted' }, 'لسه مفيش نقاط. جاوب على سؤال النهاردة وهتبدأ.'));
      d.recent.forEach(function (r) {
        recent.appendChild(h('div', { class: 'ev' },
          h('div', {}, h('div', { class: 'ev-t' }, kindLabel(r.kind)), h('div', { class: 'muted small' }, (r.mine ? 'إنت' : pn) + ' · ' + dateLabel(r.date))),
          h('div', { class: 'ev-p' }, '+' + r.points)));
      });
      box.appendChild(recent);

      box.appendChild(h('div', { class: 'card rose' }, h('h3', {}, 'إزاي بتتحسب النقاط؟'),
        h('ul', { class: 'rules' },
          h('li', {}, '10 نقاط لكل واحد لما يجاوب على سؤال اليوم'),
          h('li', {}, '5 نقاط إضافية للاتنين لما تجاوبوا في نفس اليوم'),
          h('li', {}, 'مكافأة لما الستريك يوصل 3 و7 و14 و30 و60 و100 يوم'),
          h('li', {}, 'تعديل الإجابة مش بيدّي نقاط تاني'))));
    }

    function go() {
      loadDash().then(render, function (e) { loadError(box, e, go); });
    }

    mount(h('div', { class: 'screen' },
      h('div', { class: 'topbar' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'رجوع', onclick: function () { S.tab = 'home'; homeScreen(); } }, icon('back')),
        h('div', { class: 'title' }, 'لوحتنا')),
      box));
    if (S.dash) render();
    go();
  }

  // ----- آخر ظهور (إضافات 1) -----
  function startPresence() {
    function touch() {
      if (!S.user || document.hidden) return;
      sb.rpc('touch_presence').then(function () {}, function () {});
    }
    if (!S.presBound) {
      S.presBound = true;
      document.addEventListener('visibilitychange', function () { if (!document.hidden && S.presTimer) touch(); });
    }
    if (S.presTimer) return;
    touch();
    S.presTimer = setInterval(touch, 45000);
  }

  function stopPresence() {
    if (S.presTimer) { clearInterval(S.presTimer); S.presTimer = null; }
  }

  function agoText(lastSeen, nowIso) {
    var sec = Math.max(0, Math.round((new Date(nowIso || Date.now()).getTime() - new Date(lastSeen).getTime()) / 1000));
    var m = Math.floor(sec / 60), hr = Math.floor(sec / 3600);
    if (m < 1) return 'من لحظات';
    if (m < 60) return m === 1 ? 'من دقيقة' : (m === 2 ? 'من دقيقتين' : (m <= 10 ? 'من ' + m + ' دقايق' : 'من ' + m + ' دقيقة'));
    if (hr < 24) return hr === 1 ? 'من ساعة' : (hr === 2 ? 'من ساعتين' : (hr <= 10 ? 'من ' + hr + ' ساعات' : 'من ' + hr + ' ساعة'));
    try {
      return new Date(lastSeen).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
    } catch (e) { return 'من فترة'; }
  }

  // سطر "أونلاين / آخر ظهور" تحت أسامي الزوجين. لو الميزة لسه مش متفعّلة في الداتابيز بيختفي من غير رسالة خطأ.
  function presenceNode() {
    var dot = h('span', { class: 'pdot', 'aria-hidden': 'true' });
    var txt = h('span', {});
    var box = h('div', { class: 'presence', role: 'status' }, dot, txt);
    box.hidden = true;

    function fill() {
      sb.rpc('partner_status').then(function (res) {
        if (!box.isConnected) return;
        if (res.error || !res.data || !res.data.has_partner) { box.hidden = true; return; }
        var d = res.data, pn = partnerName();
        box.hidden = false;
        dot.className = 'pdot' + (d.online ? ' on' : '');
        txt.textContent = d.online ? pn + ' أونلاين دلوقتي'
          : (d.last_seen ? 'آخر ظهور لـ ' + pn + ' ' + agoText(d.last_seen, d.now) : pn + ' لسه ما فتحش التطبيق');
      }, function () { box.hidden = true; });
    }
    S.presRefresh = fill;
    Promise.resolve().then(fill);
    return box;
  }

  // ----- روابطنا (إضافات 1) -----
  function linkKind(k) {
    if (k === 'song') return { em: '🎵', label: 'أغنية' };
    if (k === 'video') return { em: '🎬', label: 'فيديو' };
    return { em: '🔗', label: 'رابط' };
  }
  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function safeHref(u) { return /^https?:\/\/[^\s]+$/i.test(String(u)) ? String(u) : null; }
  function normalizeUrl(s) {
    s = String(s || '').trim();
    if (!s || /^https?:\/\//i.test(s)) return s;
    if (!/\s/.test(s) && /^[^\s\/:]+\.[^\s\/:]+/.test(s)) return 'https://' + s;
    return s;
  }

  function linksCard() {
    return h('div', { class: 'card' },
      h('h3', {}, 'روابطنا'),
      h('p', { class: 'muted' }, 'أغنية أو فيديو أو أي رابط تحب تشاركه مع ' + partnerName() + '.'),
      h('button', { class: 'btn ghost', type: 'button', onclick: linksScreen }, 'افتح روابطنا'));
  }

  // ----- قسم الألماني (A1 → B2) -----
  function germanCard() {
    return h('div', { class: 'card' },
      h('h3', {}, 'الألماني 🇩🇪'),
      h('p', { class: 'muted' }, 'من A1 لـ B2: كلمات ومحادثات وتمارين، وصندوق كلمات مشترك مع ' + partnerName() + '.'),
      h('button', { class: 'btn ghost', type: 'button', onclick: germanScreen }, 'افتح قسم الألماني'));
  }

  function germanScreen() {
    if (!window.TareenaGerman) { toast('قسم الألماني مش متحمّل، حدّث الصفحة وجرّب تاني', true); return; }
    window.TareenaGerman.open({
      h: h, mount: mount, icon: icon, toast: toast, busy: busy, arErr: arErr, loadError: loadError, loadingNode: loadingNode,
      msgBox: msgBox, confirmModal: confirmModal, partnerName: partnerName, arNum: arNum, safeStorage: safeStorage,
      rpc: function (name, args) { return sb.rpc(name, args); },
      home: function () { S.tab = 'home'; homeScreen(); }
    });
  }

  function linksScreen() {
    var pn = partnerName();
    var listBox = h('div', {}, loadingNode());
    var formErr = h('div', {});

    var url = h('input', { id: 'lurl', type: 'text', class: 'ltr', inputmode: 'url', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', placeholder: 'الصق الرابط هنا', maxlength: '500' });
    var note = h('input', { id: 'lnote', type: 'text', maxlength: '200', placeholder: 'كلمة معاه (اختياري)' });
    var send = h('button', { class: 'btn primary', type: 'submit' }, 'ابعت لـ ' + pn);
    var form = h('form', { novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      while (formErr.firstChild) formErr.removeChild(formErr.firstChild);
      var u = normalizeUrl(url.value);
      if (!u) { formErr.appendChild(msgBox('err', 'الصق الرابط الأول')); return; }
      busy(send, 'ثواني...', function () { return sb.rpc('add_link', { p_url: u, p_note: note.value }); })
        .then(function (res) {
          if (res.error) throw res.error;
          var r = res.data || {};
          if (!r.ok) {
            var t = { bad_url: 'الرابط مش صحيح. لازم يبدأ بـ https://', note_too_long: 'الكلمة طويلة (الحد 200 حرف)',
              too_many: 'وصلت للحد اليومي للروابط، جرّب بكرة.' }[r.error] || 'مقدرناش نبعت الرابط';
            formErr.appendChild(msgBox('err', t));
            return;
          }
          url.value = ''; note.value = '';
          toast('اتبعت ✓');
          return loadList();
        }).catch(function (err) { formErr.appendChild(msgBox('err', arErr(err))); });
    } },
      h('div', { class: 'field' }, h('label', { for: 'lurl' }, 'الرابط'), url),
      h('div', { class: 'field' }, h('label', { for: 'lnote' }, 'كلمة معاه'), note),
      formErr, send);

    function renderList(list) {
      if (!listBox.isConnected) return;
      while (listBox.firstChild) listBox.removeChild(listBox.firstChild);
      if (!list.length) { listBox.appendChild(h('p', { class: 'muted', style: 'text-align:center' }, 'لسه مفيش روابط. ابعت أول أغنية 🎵')); return; }
      list.forEach(function (it) {
        var k = linkKind(it.kind), href = safeHref(it.url);
        var when = '';
        try { when = new Date(it.created_at).toLocaleString('ar-EG', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }); } catch (e) { when = ''; }
        listBox.appendChild(h('div', { class: 'card link' + (it.mine ? '' : ' rose') },
          h('div', { class: 'link-head' },
            h('span', { class: 'link-em', 'aria-hidden': 'true' }, k.em),
            h('div', {}, h('div', { class: 'link-kind' }, k.label), h('div', { class: 'link-host' }, hostOf(it.url)))),
          it.note ? h('p', { class: 'answer' }, it.note) : null,
          h('div', { class: 'muted small' }, (it.mine ? 'إنت' : pn) + ' · ' + when),
          href ? h('a', { class: 'btn gold', href: href, target: '_blank', rel: 'noopener noreferrer', style: 'margin-top:10px' }, 'افتح') : null));
      });
    }

    function loadList() {
      return sb.rpc('list_links', { p_limit: 50 }).then(function (res) {
        if (res.error) throw res.error;
        renderList(res.data || []);
      }).catch(function (e) { if (listBox.isConnected) loadError(listBox, e, function () { loadList(); }); });
    }

    mount(h('div', { class: 'screen' },
      h('div', { class: 'topbar' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'رجوع', onclick: function () { S.tab = 'home'; homeScreen(); } }, icon('back')),
        h('div', { class: 'title' }, 'روابطنا')),
      h('div', { class: 'card' }, h('h3', {}, 'ابعت رابط جديد'), form),
      listBox));
    loadList();
    // نحدّث القايمة كل 20 ثانية علشان لو شريكك بعت حاجة جديدة
    S.poll = setInterval(function () { if (listBox.isConnected && !document.hidden) loadList(); }, 20000);
  }

  // ----- الشات (إضافات 2) -----
  function chatCard() {
    var badge = h('span', { class: 'badge', 'aria-label': 'رسايل جديدة' });
    badge.hidden = true;
    var btn = h('button', { class: 'btn primary', type: 'button', onclick: chatScreen }, 'افتح الشات', badge);
    var card = h('div', { class: 'card' },
      h('h3', {}, 'شاتنا'),
      h('p', { class: 'muted' }, 'كلام بينك وبين ' + partnerName() + ' بس، ومحدش غيركم يشوفه.'),
      btn);

    function fill() {
      sb.rpc('chat_unread').then(function (res) {
        if (!btn.isConnected || res.error) return;
        var n = Number(res.data) || 0;
        badge.hidden = n === 0;
        badge.textContent = n > 99 ? '99+' : String(n);
      }, function () {});
    }
    S.chatRefresh = fill;
    Promise.resolve().then(fill);
    return card;
  }

  // ----- الشات (إضافات 2 + 4: رد، ريأكشن، صور، تسجيلات، ألعاب) -----
  var REACTS = ['❤️', '😂', '😮', '😢', '🙏', '👍', '🔥', '😍'];
  var chatUrlCache = {}; // مسار الملف -> { url, exp } (الروابط الموقّعة بتنتهي بعد ساعة)

  function mediaUrls(paths) {
    var now = Date.now();
    var need = paths.filter(function (p, i) { var c = chatUrlCache[p]; return paths.indexOf(p) === i && (!c || c.exp < now); });
    if (!need.length) return Promise.resolve(false);
    return sb.storage.from('chat').createSignedUrls(need, 3600).then(function (s) {
      var changed = false;
      ((s && s.data) || []).forEach(function (r) {
        if (r && r.path && r.signedUrl) { chatUrlCache[r.path] = { url: r.signedUrl, exp: Date.now() + 50 * 60 * 1000 }; changed = true; }
      });
      return changed;
    }, function () { return false; });
  }
  function mediaUrl(p) { var c = chatUrlCache[p]; return c && /^https:\/\//.test(c.url) ? c.url : null; }

  function fmtDur(sec) {
    var s = Math.max(0, Math.round(Number(sec) || 0)), m = Math.floor(s / 60), r = s % 60;
    return arNum(m + ':' + (r < 10 ? '0' : '') + r);
  }

  function quoteText(r) {
    if (!r) return '';
    if (r.kind === 'image') return '📷 صورة';
    if (r.kind === 'audio') return '🎤 رسالة صوتية';
    if (r.kind === 'game') return '🎮 لعبة';
    return r.body || '';
  }

  var GAME_TITLES = { xo: 'X-O', rps: 'حجر ورقة مقص', wyr: 'تفضّل إيه؟' };
  var WYR_BANK = [
    ['بحر', 'جبل'], ['صيف', 'شتا'], ['قهوة', 'شاي'], ['سفر', 'قعدة في البيت'], ['فيلم', 'مسلسل'],
    ['أكل بيتي', 'أكل برّا'], ['صحيان بدري', 'سهر لحد الفجر'], ['حلو', 'حادق'], ['رحلة مفاجأة', 'رحلة متخطط لها'],
    ['هدية بسيطة من القلب', 'هدية غالية'], ['كلام كتير', 'صمت مريّح'], ['مكالمة فيديو', 'رسايل مكتوبة'],
    ['عشا على النيل', 'عشا في البيت'], ['كلب', 'قطة'], ['شقة في المدينة', 'بيت في الريف'],
    ['تعيش يوم في الماضي', 'تشوف المستقبل يوم'], ['تعرف أفكار شريكك', 'تطير'],
    ['تسافر كل شهر بميزانية صغيرة', 'سفرية واحدة فاخرة في السنة'], ['تتعلم عزف', 'تتعلم رسم'], ['مطر', 'شمس'],
    ['تتفاجئ', 'تفاجئ'], ['إجازة هادية', 'إجازة مغامرات'], ['تلعبوا لعبة', 'تتفرجوا على فيلم'],
    ['رومانسية هادية', 'مرح وضحك'], ['هدية في عيد ميلادك', 'هدية في يوم عادي'], ['رسالة حب مكتوبة', 'كلام حب بصوتك'],
    ['تتكلموا بالساعات', 'تقعدوا ساكتين مرتاحين'], ['كورنيش', 'حديقة'], ['تطبخوا سوا', 'تطلبوا أكل'], ['صور كتير', 'ذكريات في القلب']
  ];

  function gameStatusText(g, pn) {
    if (!g) return '';
    if (g.status === 'done') {
      return { win: 'كسبت 🎉', lose: 'خسرت المرة دي 😅', draw: 'تعادل 🤝', match: 'اتفقتوا 🎉', differ: 'اختلفتوا 😄' }[g.result] || 'خلصت';
    }
    if (g.my_turn) return g.kind === 'xo' ? 'دورك!' : 'اختار دلوقتي!';
    return 'مستنيين ' + pn;
  }

  function startGameFlow(kind) {
    var payload = null;
    if (kind === 'wyr') {
      var w = WYR_BANK[Math.floor(Math.random() * WYR_BANK.length)];
      payload = { q: 'تفضّل إيه؟', a: w[0], b: w[1] };
    }
    return sb.rpc('start_game', { p_kind: kind, p_payload: payload }).then(function (res) {
      if (res.error) throw res.error;
      var r = res.data || {};
      if (!r.ok) {
        toast({ no_partner: 'شريكك لسه ما انضمش للمساحة', too_many: 'وصلتوا للحد اليومي للألعاب، جرّبوا بكرة' }[r.error] || 'مقدرناش نبدأ اللعبة', true);
        return;
      }
      gameScreen(r.id, kind);
    }).catch(function (e) { toast(arErr(e), true); });
  }

  function gameScreen(gid, kind) {
    var pn = partnerName();
    var G = null;
    var body = h('div', {}, loadingNode());

    function paint() {
      if (!body.isConnected || !G) return;
      var v = G.view, s = G.summary, done = G.status === 'done';
      clearNode(body);
      var status = h('div', { class: 'game-status' + (done ? ' done' : (s.my_turn ? ' mine' : '')) }, gameStatusText(s, pn));

      if (kind === 'xo') {
        body.appendChild(h('div', { class: 'muted small', style: 'text-align:center;margin-bottom:6px' },
          'إنت: ' + v.my_mark + ' · ' + pn + ': ' + (v.my_mark === 'X' ? 'O' : 'X')));
        body.appendChild(status);
        body.appendChild(h('div', { class: 'xo-grid', dir: 'ltr' }, v.board.map(function (c, i) {
          var can = !done && s.my_turn && !c;
          return h('button', { type: 'button', class: 'xo-cell' + (c === 'X' ? ' x' : (c === 'O' ? ' o' : '')), disabled: !can,
            'aria-label': 'مربع ' + (i + 1) + (c ? ' ' + c : ''), onclick: function () { move({ cell: i }); } }, c);
        })));
      } else if (kind === 'rps') {
        var RPS = { r: ['✊', 'حجر'], p: ['✋', 'ورقة'], s: ['✌️', 'مقص'] };
        body.appendChild(status);
        if (!v.my_pick && !done) {
          body.appendChild(h('div', { class: 'rps-row' }, ['r', 'p', 's'].map(function (k) {
            return h('button', { type: 'button', class: 'rps-btn', onclick: function () { move({ pick: k }); } },
              h('span', { class: 'rps-em', 'aria-hidden': 'true' }, RPS[k][0]), h('span', {}, RPS[k][1]));
          })));
        } else {
          body.appendChild(h('div', { class: 'rps-row' },
            h('div', { class: 'rps-pick' }, h('span', { class: 'rps-em' }, v.my_pick ? RPS[v.my_pick][0] : ''), h('span', {}, 'إنت')),
            h('div', { class: 'rps-pick' }, h('span', { class: 'rps-em' }, done && v.their_pick ? RPS[v.their_pick][0] : (v.partner_picked ? '❔' : '…')), h('span', {}, pn))));
          if (!done) body.appendChild(h('p', { class: 'muted', style: 'text-align:center' }, 'اخترت، مستنيين ' + pn + '...'));
        }
      } else {
        body.appendChild(h('div', { class: 'card hero wyr-q' }, h('h2', {}, v.q || 'تفضّل إيه؟')));
        body.appendChild(status);
        var opts = [['a', v.a], ['b', v.b]];
        if (!v.my_pick && !done) {
          opts.forEach(function (o) {
            body.appendChild(h('button', { type: 'button', class: 'btn ghost wyr-opt', onclick: function () { move({ pick: o[0] }); } }, o[1]));
          });
        } else {
          opts.forEach(function (o) {
            var mineSel = v.my_pick === o[0], theirSel = done && v.their_pick === o[0];
            body.appendChild(h('div', { class: 'wyr-res' + (mineSel || theirSel ? ' sel' : '') },
              h('div', { class: 'wyr-txt' }, o[1]),
              h('div', { class: 'chips' }, mineSel ? h('span', { class: 'chip ok' }, 'إنت') : null, theirSel ? h('span', { class: 'chip cat' }, pn) : null)));
          });
          if (!done) body.appendChild(h('p', { class: 'muted', style: 'text-align:center' }, 'اخترت، مستنيين ' + pn + '...'));
        }
      }

      if (done) {
        body.appendChild(h('button', { class: 'btn primary', type: 'button', style: 'margin-top:16px', onclick: function () { startGameFlow(kind); } },
          kind === 'wyr' ? 'سؤال جديد' : 'لعبة جديدة'));
      }
    }

    function refresh() {
      return sb.rpc('game_state', { p_id: gid }).then(function (res) {
        if (res.error) throw res.error;
        if (!res.data || !res.data.ok) throw new Error('game_not_found');
        var changed = JSON.stringify(res.data) !== JSON.stringify(G);
        G = res.data;
        if (changed) paint();
      }).catch(function (e) {
        if (!body.isConnected) return;
        if (!G) loadError(body, e, function () { clearNode(body); body.appendChild(loadingNode()); refresh(); });
      });
    }

    function move(mv) {
      return sb.rpc('game_move', { p_id: gid, p_move: mv }).then(function (res) {
        if (res.error) throw res.error;
        var r = res.data || {};
        if (!r.ok) toast({ not_your_turn: 'مش دورك', taken: 'المربع ده متاخد', finished: 'اللعبة خلصت', already: 'اخترت قبل كده', no_partner: 'شريكك مش في المساحة' }[r.error] || 'الحركة ماتمتش', true);
        return refresh();
      }).catch(function (e) { toast(arErr(e), true); });
    }

    mount(h('div', { class: 'screen' },
      h('div', { class: 'topbar' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'رجوع', onclick: chatScreen }, icon('back')),
        h('div', { class: 'title' }, GAME_TITLES[kind] || 'لعبة')),
      body));
    refresh();
    S.poll = setInterval(function () { if (body.isConnected && !document.hidden) refresh(); }, 2500);
  }

  function openLightbox(url) {
    var ov = h('div', { class: 'overlay lightbox', role: 'dialog', 'aria-modal': 'true', onclick: function () { if (ov.parentNode) ov.parentNode.removeChild(ov); } },
      h('img', { src: url, alt: 'الصورة' }));
    document.body.appendChild(ov);
  }

  function copyText(t) {
    var done = function () { toast('اتنسخت ✓'); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(done, function () { toast('مقدرناش ننسخ', true); });
    } catch (e) { /* نكمل للبديل */ }
    var ta = h('textarea', { style: 'position:fixed;opacity:0' }); ta.value = t; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e2) { toast('مقدرناش ننسخ', true); }
    document.body.removeChild(ta);
  }

  function pickAudioMime() {
    var c = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
    for (var i = 0; i < c.length; i++) { if (MediaRecorder.isTypeSupported(c[i])) return c[i]; }
    return '';
  }

  function chatScreen() {
    var pn = partnerName();
    var latest = [], older = [], moreOlder = false, partnerRead = null, sig = '', lastMarked = 0, loaded = false;
    var replyTo = null, rec = null;
    var nodes = {};      // id -> { sig, el } — بنعيد استخدام الفقاعات علشان التسجيل اللي بيشتغل ميتقطعش
    var daySeps = {};
    var list = h('div', { class: 'chat-list' }, loadingNode());

    function dayLabel(d) {
      try { return d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return ''; }
    }
    function timeLabel(d) {
      try { return d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; }
    }
    function toBottom() { window.scrollTo(0, document.documentElement.scrollHeight); }
    function nearBottomNow(extra) { return (window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight - (extra || 140); }

    function allMsgs() {
      var ids = {};
      latest.forEach(function (m) { ids[m.id] = true; });
      return older.filter(function (m) { return !ids[m.id]; }).concat(latest);
    }

    function isSeen(m) { return !!(m.mine && partnerRead && new Date(partnerRead).getTime() >= new Date(m.created_at).getTime()); }

    function msgSig(m) {
      return [m.id, m.my_react || '', m.their_react || '', m.media ? (mediaUrl(m.media) || '-') : '',
        m.game ? [m.game.status, m.game.my_turn, m.game.result].join('/') : '', isSeen(m) ? 's' : 'n'].join('|');
    }

    function jumpTo(id) {
      var n = nodes[id];
      if (n && n.el.isConnected) {
        n.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        n.el.classList.add('flash');
        setTimeout(function () { n.el.classList.remove('flash'); }, 1500);
      } else toast('الرسالة الأصلية قديمة، حمّل رسايل أقدم', true);
    }

    function openSheet(m) {
      var overlay = h('div', { class: 'overlay sheet-ov', role: 'dialog', 'aria-modal': 'true' });
      function close() { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }
      var row = h('div', { class: 'react-row' }, REACTS.map(function (e) {
        return h('button', { type: 'button', class: 'react-btn' + (m.my_react === e ? ' on' : ''), 'aria-label': 'ريأكشن ' + e, onclick: function () {
          close();
          sb.rpc('react_message', { p_id: m.id, p_emoji: m.my_react === e ? null : e }).then(function (res) {
            if (res.error) throw res.error;
            return load(false);
          }).catch(function (er) { toast(arErr(er), true); });
        } }, e);
      }));
      var acts = h('div', { class: 'sheet-acts' },
        h('button', { class: 'btn ghost', type: 'button', onclick: function () { close(); startReply(m); } }, '↩︎ رد على الرسالة'),
        m.kind === 'text' ? h('button', { class: 'btn ghost', type: 'button', onclick: function () { close(); copyText(m.body); } }, 'نسخ النص') : null,
        h('button', { class: 'btn text', type: 'button', onclick: close }, 'إغلاق'));
      overlay.appendChild(h('div', { class: 'sheet' }, row, acts));
      overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
      document.body.appendChild(overlay);
    }

    function buildMsg(m) {
      var d = new Date(m.created_at);
      var bubble = h('div', { class: 'bubble kind-' + m.kind });

      if (m.reply) {
        bubble.appendChild(h('div', { class: 'reply-quote', role: 'button', tabindex: '0', onclick: function (e) { e.stopPropagation(); jumpTo(m.reply.id); } },
          h('div', { class: 'rq-who' }, m.reply.mine ? 'إنت' : pn),
          h('div', { class: 'rq-body' }, quoteText(m.reply))));
      }

      if (m.kind === 'image') {
        var iu = mediaUrl(m.media);
        bubble.appendChild(iu
          ? h('img', { class: 'chat-img', src: iu, alt: 'صورة', loading: 'lazy',
              onload: function () { if (nearBottomNow(500)) toBottom(); }, onclick: function () { openLightbox(iu); } })
          : h('div', { class: 'chat-img ph' }, 'الصورة مش متاحة دلوقتي'));
        if (m.body) bubble.appendChild(h('div', { class: 'bt', style: 'margin-top:6px' }, m.body));
      } else if (m.kind === 'audio') {
        var au = mediaUrl(m.media);
        bubble.appendChild(au ? h('audio', { class: 'chat-audio', controls: true, preload: 'none', src: au })
                              : h('div', { class: 'muted small' }, 'التسجيل مش متاح دلوقتي'));
        if (m.meta && m.meta.d) bubble.appendChild(h('div', { class: 'small', style: 'opacity:.75' }, '🎤 ' + fmtDur(m.meta.d)));
      } else if (m.kind === 'game') {
        var g = m.game, gk = (m.meta && m.meta.gk) || (g && g.kind);
        bubble.appendChild(h('div', { class: 'game-card' },
          h('div', { class: 'game-title' }, '🎮 ' + (GAME_TITLES[gk] || 'لعبة')),
          g ? h('div', { class: 'game-st' + (g.status === 'active' && g.my_turn ? ' mine' : '') }, gameStatusText(g, pn)) : null,
          g ? h('button', { class: 'btn gold game-open', type: 'button', onclick: function (e) { e.stopPropagation(); gameScreen(g.id, g.kind); } },
                g.status === 'done' ? 'شوف النتيجة' : (g.my_turn ? 'العب' : 'افتح')) : null));
      } else {
        bubble.appendChild(h('div', { class: 'bt' }, m.body));
      }

      var seen = isSeen(m);
      bubble.appendChild(h('div', { class: 'meta' },
        h('button', { class: 'msg-more', type: 'button', 'aria-label': 'خيارات الرسالة', onclick: function (e) { e.stopPropagation(); openSheet(m); } }, '⋮'),
        h('span', {}, timeLabel(d)),
        m.mine ? h('span', { class: 'tick' + (seen ? ' seen' : ''), 'aria-label': seen ? 'تمت القراءة' : 'اتبعتت' }, seen ? '✓✓' : '✓') : null));

      // ضغطة طويلة (موبايل) أو كليك يمين (كمبيوتر) = قايمة الرسالة
      var lp = null;
      function cancelLp() { if (lp) { clearTimeout(lp); lp = null; } }
      bubble.addEventListener('touchstart', function () { cancelLp(); lp = setTimeout(function () { lp = null; openSheet(m); }, 480); }, { passive: true });
      ['touchend', 'touchmove', 'touchcancel'].forEach(function (ev) { bubble.addEventListener(ev, cancelLp, { passive: true }); });
      bubble.addEventListener('contextmenu', function (e) { e.preventDefault(); openSheet(m); });

      var reacts = [m.my_react, m.their_react].filter(Boolean);
      var wrap = h('div', { class: 'bwrap' }, bubble,
        reacts.length ? h('button', { class: 'react-badge', type: 'button', 'aria-label': 'ريأكشن', onclick: function () { openSheet(m); } }, reacts.join(' ')) : null);
      return h('div', { class: 'msg-row ' + (m.mine ? 'me' : 'them') }, wrap);
    }

    var olderBtn = h('button', { class: 'btn text', type: 'button', style: 'align-self:center' }, 'تحميل رسايل أقدم');
    olderBtn.addEventListener('click', function () {
      var msgs = allMsgs();
      if (!msgs.length) return;
      busy(olderBtn, 'ثواني...', function () {
        return sb.rpc('list_messages', { p_limit: 60, p_before: msgs[0].created_at });
      }).then(function (res) {
        if (res.error) throw res.error;
        older = (res.data.messages || []).concat(older);
        moreOlder = !!res.data.has_more;
        render(false);
        return mediaUrls(older.filter(function (x) { return x.media; }).map(function (x) { return x.media; })).then(function (ch) { if (ch) render(false); });
      }).catch(function (e) { toast(arErr(e), true); });
    });
    var emptyNode = h('div', { class: 'muted', style: 'text-align:center;margin:40px 0' }, 'ابدأ الكلام مع ' + pn + ' 💬');

    // نرتّب عناصر القايمة من غير ما نشيل ونرجّع العناصر اللي ما اتغيرتش (علشان الصوت اللي بيشتغل ميقفش)
    function reconcile(parent, desired) {
      var cur = parent.firstChild;
      desired.forEach(function (el) {
        if (el === cur) { cur = cur.nextSibling; } else { parent.insertBefore(el, cur); }
      });
      while (cur) { var nx = cur.nextSibling; parent.removeChild(cur); cur = nx; }
    }

    function render(forceBottom) {
      if (!list.isConnected) return;
      var stick = nearBottomNow(140);
      var msgs = allMsgs();
      var desired = [];
      if (moreOlder) desired.push(olderBtn);
      if (!msgs.length) desired.push(emptyNode);
      var lastDay = '';
      msgs.forEach(function (m) {
        var day = dayLabel(new Date(m.created_at));
        if (day !== lastDay) {
          if (!daySeps[day]) daySeps[day] = h('div', { class: 'day-sep' }, day);
          desired.push(daySeps[day]);
          lastDay = day;
        }
        var s = msgSig(m), c = nodes[m.id];
        if (!c || c.sig !== s) { c = nodes[m.id] = { sig: s, el: buildMsg(m) }; }
        desired.push(c.el);
      });
      reconcile(list, desired);
      if (forceBottom || stick) toBottom();
    }

    function sigOf(msgs) { return msgs.map(msgSig).join('~') + '|' + (partnerRead || ''); }

    function markReadIfNeeded() {
      var newest = 0;
      latest.forEach(function (m) { if (!m.mine) newest = Math.max(newest, new Date(m.created_at).getTime()); });
      if (newest > lastMarked && !document.hidden) {
        lastMarked = newest;
        sb.rpc('mark_chat_read').then(function () {}, function () {});
      }
    }

    function load(forceBottom) {
      return sb.rpc('list_messages', { p_limit: 60 }).then(function (res) {
        if (res.error) throw res.error;
        var d = res.data || {};
        var msgs = d.messages || [];
        var first = !loaded;
        if (first) moreOlder = !!d.has_more;
        loaded = true;
        latest = msgs; partnerRead = d.partner_read_at || null;
        markReadIfNeeded();
        var s = sigOf(msgs);
        if (s !== sig || forceBottom) { sig = s; render(forceBottom || first); }
        // روابط الصور والتسجيلات بتتجاب بعد الرسم الأول، ولو وصلت بنرسم تاني
        return mediaUrls(msgs.filter(function (m) { return m.media; }).map(function (m) { return m.media; })).then(function (changed) {
          if (changed && list.isConnected) { sig = sigOf(msgs); render(false); }
        });
      }).catch(function (e) {
        if (!list.isConnected) return;
        if (!loaded) loadError(list, e, function () { load(true); });
      });
    }

    // ---------- الرد على رسالة ----------
    var replyBar = h('div', { class: 'reply-bar' });
    replyBar.hidden = true;
    function paintReply() {
      clearNode(replyBar);
      if (!replyTo) { replyBar.hidden = true; return; }
      replyBar.hidden = false;
      replyBar.appendChild(h('div', { class: 'rb-text' },
        h('div', { class: 'rq-who' }, 'رد على ' + (replyTo.mine ? 'نفسك' : pn)),
        h('div', { class: 'rq-body' }, quoteText(replyTo))));
      replyBar.appendChild(h('button', { class: 'icon-btn sm', type: 'button', 'aria-label': 'إلغاء الرد', onclick: function () { replyTo = null; paintReply(); } }, '✕'));
    }
    function startReply(m) { replyTo = m; paintReply(); input.focus(); }

    // ---------- الإرسال ----------
    var SEND_ERR = { too_fast: 'بتبعت بسرعة، استنى شوية', too_long: 'الرسالة طويلة (الحد 2000 حرف)', empty: 'اكتب رسالة الأول',
      bad_media: 'الملف مارفعش صح، جرّب تاني', media_missing: 'الملف مارفعش صح، جرّب تاني', bad_reply: 'الرسالة اللي بترد عليها مش موجودة', bad_kind: 'نوع الرسالة مش مدعوم' };

    function sendRpc(args) {
      return sb.rpc('send_message', args).then(function (res) {
        if (res.error) throw res.error;
        var r = res.data || {};
        if (!r.ok) { toast(SEND_ERR[r.error] || 'الرسالة ماتبعتتش', true); return false; }
        replyTo = null; paintReply();
        return load(true).then(function () { return true; });
      });
    }

    function sendMedia(kind, blob, ext, ctype, caption, dur) {
      return sb.rpc('chat_upload_path', { p_ext: ext }).then(function (res) {
        if (res.error) throw res.error;
        var path = res.data;
        return sb.storage.from('chat').upload(path, blob, { contentType: ctype, upsert: false }).then(function (up) {
          if (up.error) throw up.error;
          return sendRpc({ p_text: caption || '', p_reply_to: replyTo ? replyTo.id : null, p_kind: kind, p_media: path,
            p_meta: kind === 'audio' ? { d: dur } : null });
        });
      });
    }

    var input = h('textarea', { class: 'chat-input', rows: '1', maxlength: '2000', placeholder: 'اكتب رسالة...', 'aria-label': 'رسالتك' });
    function grow() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 120) + 'px'; }
    var sendBtn = h('button', { class: 'send-btn', type: 'submit' }, 'إرسال');
    var micBtn = h('button', { class: 'icon-btn mic', type: 'button', 'aria-label': 'تسجيل رسالة صوتية', onclick: function () { startRec(); } }, '🎤');
    var plusBtn = h('button', { class: 'icon-btn plus', type: 'button', 'aria-label': 'إضافة', onclick: openAttach }, '＋');
    function syncActionBtn() { var has = !!input.value.trim(); sendBtn.hidden = !has; micBtn.hidden = has; }
    input.addEventListener('input', function () { grow(); syncActionBtn(); });
    sendBtn.hidden = true;

    var form = h('form', { class: 'composer', novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var text = input.value;
      if (!text.trim()) return;
      busy(sendBtn, '...', function () { return sendRpc({ p_text: text, p_reply_to: replyTo ? replyTo.id : null }); })
        .then(function (ok) { if (ok) { input.value = ''; grow(); syncActionBtn(); } })
        .catch(function (err) { toast(arErr(err), true); });
    } }, plusBtn, input, micBtn, sendBtn);

    // على الكمبيوتر: Enter يبعت، Shift+Enter سطر جديد. على الموبايل Enter سطر جديد.
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
        e.preventDefault();
        if (form.requestSubmit) form.requestSubmit(); else sendBtn.click();
      }
    });

    // ---------- صور ----------
    var imgInput = h('input', { type: 'file', accept: 'image/*', hidden: true });
    imgInput.addEventListener('change', function () {
      var f = imgInput.files && imgInput.files[0];
      imgInput.value = '';
      if (f) previewImage(f);
    });

    function previewImage(file) {
      compressImage(file).then(function (blob) {
        var url = URL.createObjectURL(blob);
        var cap = h('input', { type: 'text', maxlength: '300', placeholder: 'تعليق (اختياري)', 'aria-label': 'تعليق' });
        var ov = h('div', { class: 'overlay', role: 'dialog', 'aria-modal': 'true' });
        function close() { URL.revokeObjectURL(url); if (ov.parentNode) ov.parentNode.removeChild(ov); }
        var send = h('button', { class: 'btn primary', type: 'button' }, 'إرسال');
        send.addEventListener('click', function () {
          busy(send, 'برفع الصورة...', function () { return sendMedia('image', blob, 'jpg', 'image/jpeg', cap.value, 0); })
            .then(function (ok) { if (ok) close(); })
            .catch(function (e) { toast(arErr(e), true); });
        });
        ov.appendChild(h('div', { class: 'modal' },
          h('img', { class: 'mem-preview', src: url, alt: 'معاينة الصورة', style: 'margin:0 0 12px' }),
          cap, h('div', { class: 'row', style: 'margin-top:12px' }, send, h('button', { class: 'btn ghost', type: 'button', onclick: close }, 'إلغاء'))));
        document.body.appendChild(ov);
      }).catch(function () { toast('الصورة دي مش مدعومة، جرّب صورة تانية.', true); });
    }

    // ---------- تسجيل صوتي ----------
    var recBar = h('div', { class: 'rec-bar' });
    recBar.hidden = true;
    function paintComposer() {
      form.hidden = !!rec;
      recBar.hidden = !rec;
      clearNode(recBar);
      if (!rec) return;
      var timeEl = h('span', { class: 'rec-time' }, fmtDur(0));
      rec.timeEl = timeEl;
      recBar.appendChild(h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'إلغاء التسجيل', onclick: function () { stopRec(false); } }, '🗑'));
      recBar.appendChild(h('span', { class: 'rec-dot', 'aria-hidden': 'true' }));
      recBar.appendChild(timeEl);
      recBar.appendChild(h('span', { class: 'muted small', style: 'flex:1' }, 'بسجّل...'));
      recBar.appendChild(h('button', { class: 'send-btn', type: 'button', onclick: function () { stopRec(true); } }, 'إرسال'));
    }
    function stopRec(send) {
      if (!rec) return;
      rec.send = send;
      try { rec.mr.stop(); } catch (e) { rec.stream.getTracks().forEach(function (t) { t.stop(); }); rec = null; paintComposer(); }
    }
    function startRec() {
      if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder)) {
        return toast('التسجيل الصوتي مش مدعوم على جهازك أو المتصفح ده', true);
      }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        var mime = pickAudioMime(), mr;
        try { mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); }
        catch (e) { stream.getTracks().forEach(function (t) { t.stop(); }); throw e; }
        var st = { mr: mr, stream: stream, chunks: [], t0: Date.now(), send: false, timer: null, timeEl: null };
        mr.ondataavailable = function (ev) { if (ev.data && ev.data.size) st.chunks.push(ev.data); };
        mr.onstop = function () {
          clearInterval(st.timer);
          stream.getTracks().forEach(function (t) { t.stop(); });
          var dur = Math.round((Date.now() - st.t0) / 100) / 10;
          rec = null; paintComposer();
          if (!st.send || !st.chunks.length) return;
          if (dur < 1) return toast('التسجيل قصير جدًا', true);
          var type = String(mr.mimeType || mime || 'audio/webm').split(';')[0];
          var ext = /mp4|aac|m4a/.test(type) ? 'm4a' : (/ogg/.test(type) ? 'ogg' : 'webm');
          toast('بيتبعت التسجيل...');
          sendMedia('audio', new Blob(st.chunks, { type: type }), ext, type === 'audio/x-m4a' ? 'audio/mp4' : type, '', dur)
            .catch(function (e) { toast(arErr(e), true); });
        };
        mr.start();
        rec = st;
        paintComposer();
        st.timer = setInterval(function () {
          var s = (Date.now() - st.t0) / 1000;
          if (st.timeEl) st.timeEl.textContent = fmtDur(s);
          if (s >= 180) stopRec(true);
        }, 250);
      }).catch(function (err) {
        toast(/NotAllowed|Permission|Security/i.test(String(err && err.name)) ? 'لازم تسمح للمايك من إعدادات المتصفح' : 'مقدرناش نفتح المايك', true);
      });
    }

    // ---------- قايمة الإضافات والألعاب ----------
    function openAttach() {
      var overlay = h('div', { class: 'overlay sheet-ov', role: 'dialog', 'aria-modal': 'true' });
      function close() { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }
      overlay.appendChild(h('div', { class: 'sheet' },
        h('div', { class: 'sheet-acts' },
          h('button', { class: 'btn ghost', type: 'button', onclick: function () { close(); imgInput.click(); } }, '📷 صورة'),
          h('div', { class: 'muted small', style: 'margin:6px 2px 0' }, 'ألعاب مع ' + pn),
          h('div', { class: 'row game-pick' }, ['xo', 'rps', 'wyr'].map(function (k) {
            return h('button', { class: 'btn ghost', type: 'button', onclick: function () { close(); startGameFlow(k); } }, GAME_TITLES[k]);
          })),
          h('button', { class: 'btn text', type: 'button', onclick: close }, 'إغلاق'))));
      overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
      document.body.appendChild(overlay);
    }

    mount(h('div', { class: 'screen chat' },
      h('div', { class: 'topbar', style: 'margin-bottom:6px' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'رجوع', onclick: function () { S.tab = 'home'; homeScreen(); } }, icon('back')),
        h('div', { class: 'title' }, 'شاتنا')),
      presenceNode(),
      list,
      h('div', { class: 'composer-wrap' }, replyBar, form, recBar, imgInput)));

    load(true);
    var tick = 0;
    S.poll = setInterval(function () {
      if (!list.isConnected || document.hidden) return;
      tick++;
      load(false);
      if (tick % 8 === 0 && S.presRefresh) S.presRefresh();
    }, 4000);
  }

  // ----- إضافات 3: مواقيت الصلاة + الأذكار + الورد المشترك -----
  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return AR_DIGITS[d]; }); }

  function tzNow(tz) {
    var f, o = {};
    try {
      f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
    } catch (e) {
      f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
    }
    f.formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
    return { date: o.day + '-' + o.month + '-' + o.year, iso: o.year + '-' + o.month + '-' + o.day, min: (Number(o.hour) % 24) * 60 + Number(o.minute) };
  }
  function toMin(s) { var m = /(\d{1,2}):(\d{2})/.exec(String(s || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; }
  function fmtClock(min) {
    var hh = Math.floor(min / 60) % 24, mm = min % 60;
    return arNum((hh % 12) || 12) + ':' + arNum((mm < 10 ? '0' : '') + mm) + ' ' + (hh >= 12 ? 'م' : 'ص');
  }
  function fmtRemain(diff) {
    var hh = Math.floor(diff / 60), mm = diff % 60;
    if (hh <= 0) return 'بعد ' + arNum(mm) + ' دقيقة';
    return 'بعد ' + arNum(hh) + ' ساعة' + (mm ? ' و' + arNum(mm) + ' دقيقة' : '');
  }

  // ---- مواقيت الصلاة (من aladhan.com، طريقة الهيئة المصرية العامة للمساحة) ----
  var CITIES = [
    ['Cairo', 'القاهرة'], ['Giza', 'الجيزة'], ['Alexandria', 'الإسكندرية'], ['Kafr El Sheikh', 'كفر الشيخ'],
    ['Tanta', 'طنطا'], ['Mansoura', 'المنصورة'], ['Zagazig', 'الزقازيق'], ['Damietta', 'دمياط'], ['Port Said', 'بورسعيد'],
    ['Ismailia', 'الإسماعيلية'], ['Suez', 'السويس'], ['Fayoum', 'الفيوم'], ['Beni Suef', 'بني سويف'], ['Minya', 'المنيا'],
    ['Asyut', 'أسيوط'], ['Sohag', 'سوهاج'], ['Qena', 'قنا'], ['Luxor', 'الأقصر'], ['Aswan', 'أسوان'], ['Hurghada', 'الغردقة']
  ];
  var PRAYER_KEYS = [['Fajr', 'الفجر'], ['Sunrise', 'الشروق'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']];
  function getCity() {
    var c = safeStorage('get', 'tareena_city');
    return CITIES.some(function (x) { return x[0] === c; }) ? c : 'Cairo';
  }
  function cityAr(c) { var r = CITIES.filter(function (x) { return x[0] === c; })[0]; return r ? r[1] : c; }

  function loadPrayer() {
    var city = getCity(), key = 'tareena_pt', cached = null;
    try { cached = JSON.parse(safeStorage('get', key) || 'null'); } catch (e) { cached = null; }
    var tz = (cached && cached.city === city && cached.tz) || 'Africa/Cairo';
    var today = tzNow(tz);
    if (cached && cached.city === city && cached.date === today.date && cached.t) return Promise.resolve(cached);
    var url = 'https://api.aladhan.com/v1/timingsByCity/' + today.date + '?city=' + encodeURIComponent(city) + '&country=Egypt&method=5';
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('prayer_http');
      return r.json();
    }).then(function (j) {
      var tm = j && j.data && j.data.timings;
      if (!tm) throw new Error('prayer_shape');
      var t = {}, ok = true;
      PRAYER_KEYS.forEach(function (p) { var v = toMin(tm[p[0]]); if (v === null) ok = false; t[p[0]] = v; });
      if (!ok) throw new Error('prayer_shape');
      var ntz = (j.data.meta && j.data.meta.timezone) || tz;
      var rec = { city: city, tz: ntz, date: tzNow(ntz).date, t: t };
      safeStorage('set', key, JSON.stringify(rec));
      return rec;
    });
  }

  // الصلاة الجاية (بتوقيت المدينة). لو العشاء عدّت: فجر بكرة (تقريبًا بنفس ميعاد النهاردة).
  function nextPrayer(rec) {
    var now = tzNow(rec.tz).min, list = PRAYER_KEYS.filter(function (p) { return p[0] !== 'Sunrise'; });
    for (var i = 0; i < list.length; i++) {
      var t = rec.t[list[i][0]];
      if (t > now) return { name: list[i][1], time: t, diff: t - now };
    }
    var f = rec.t.Fajr;
    return { name: list[0][1], time: f, diff: f + 1440 - now };
  }

  function prayerCard() {
    var line = h('div', { class: 'prayer-line' }, loadingNode());
    var card = h('div', { class: 'card' },
      h('h3', {}, 'مواقيت الصلاة'),
      line,
      h('button', { class: 'btn ghost', type: 'button', onclick: prayerScreen }, 'مواقيت النهاردة'));
    var rec = null;
    function paint() {
      if (!card.isConnected) { clearInterval(timer); return; }
      while (line.firstChild) line.removeChild(line.firstChild);
      if (!rec) return;
      var n = nextPrayer(rec);
      line.appendChild(h('div', { class: 'next-prayer' }, h('span', { class: 'np-name' }, n.name), h('span', { class: 'np-time' }, fmtClock(n.time % 1440))));
      line.appendChild(h('div', { class: 'muted small' }, fmtRemain(n.diff) + ' · ' + cityAr(rec.city)));
    }
    var timer = setInterval(paint, 30000);
    loadPrayer().then(function (r) { rec = r; paint(); }).catch(function () {
      while (line.firstChild) line.removeChild(line.firstChild);
      line.appendChild(h('div', { class: 'muted small' }, 'مش قادرين نجيب المواقيت دلوقتي (محتاجة نت).'));
    });
    return card;
  }

  function prayerScreen() {
    var box = h('div', {}, loadingNode());
    var sel = h('select', { class: 'city-select', 'aria-label': 'المدينة' }, CITIES.map(function (c) {
      return h('option', Object.assign({ value: c[0] }, c[0] === getCity() ? { selected: true } : {}), c[1]);
    }));
    sel.addEventListener('change', function () { safeStorage('set', 'tareena_city', sel.value); safeStorage('set', 'tareena_pt', ''); show(); });

    function show() {
      while (box.firstChild) box.removeChild(box.firstChild);
      box.appendChild(loadingNode());
      loadPrayer().then(function (rec) {
        if (!box.isConnected) return;
        while (box.firstChild) box.removeChild(box.firstChild);
        var n = nextPrayer(rec);
        box.appendChild(h('div', { class: 'card hero' },
          h('div', { class: 'muted' }, 'الصلاة الجاية'),
          h('div', { class: 'big-num', style: 'font-size:34px' }, n.name),
          h('div', { class: 'muted' }, fmtClock(n.time % 1440) + ' · ' + fmtRemain(n.diff))));
        var rows = PRAYER_KEYS.map(function (p) {
          var isNext = p[1] === n.name;
          return h('div', { class: 'prayer-row' + (isNext ? ' next' : '') + (p[0] === 'Sunrise' ? ' soft' : '') },
            h('span', {}, p[1]), h('span', { class: 'pr-time' }, fmtClock(rec.t[p[0]])));
        });
        box.appendChild(h('div', { class: 'card' }, rows));
        box.appendChild(h('p', { class: 'muted small', style: 'text-align:center' }, 'حسب الهيئة المصرية العامة للمساحة · ' + cityAr(rec.city)));
      }).catch(function (e) {
        if (!box.isConnected) return;
        while (box.firstChild) box.removeChild(box.firstChild);
        box.appendChild(msgBox('err', 'مش قادرين نجيب المواقيت دلوقتي. اتأكد من النت وجرّب تاني.'));
        box.appendChild(h('button', { class: 'btn ghost', type: 'button', onclick: show }, 'حاول تاني'));
      });
    }

    mount(h('div', { class: 'screen' },
      h('div', { class: 'topbar' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'رجوع', onclick: function () { S.tab = 'home'; homeScreen(); } }, icon('back')),
        h('div', { class: 'title' }, 'مواقيت الصلاة')),
      h('div', { class: 'card' }, h('div', { class: 'field', style: 'margin:0' }, h('label', {}, 'المدينة'), sel)),
      box));
    show();
  }

  // ---- الأذكار ----
  var ADHKAR_KURSI = 'ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ ۚ لَا تَأْخُذُهُۥ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُۥ مَا فِى ٱلسَّمَٰوَٰتِ وَمَا فِى ٱلْأَرْضِ ۗ مَن ذَا ٱلَّذِى يَشْفَعُ عِندَهُۥٓ إِلَّا بِإِذْنِهِۦ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَىْءٍ مِّنْ عِلْمِهِۦٓ إِلَّا بِمَا شَآءَ ۚ وَسِعَ كُرْسِيُّهُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضَ ۖ وَلَا يَـُٔودُهُۥ حِفْظُهُمَا ۚ وَهُوَ ٱلْعَلِىُّ ٱلْعَظِيمُ';
  var ADHKAR_IKHLAS = 'قُلْ هُوَ ٱللَّهُ أَحَدٌ ‏•‏ ٱللَّهُ ٱلصَّمَدُ ‏•‏ لَمْ يَلِدْ وَلَمْ يُولَدْ ‏•‏ وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ';
  var ADHKAR_FALAQ = 'قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ ‏•‏ مِن شَرِّ مَا خَلَقَ ‏•‏ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ‏•‏ وَمِن شَرِّ ٱلنَّفَّٰثَٰتِ فِى ٱلْعُقَدِ ‏•‏ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ';
  var ADHKAR_NAS = 'قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ ‏•‏ مَلِكِ ٱلنَّاسِ ‏•‏ إِلَٰهِ ٱلنَّاسِ ‏•‏ مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ ‏•‏ ٱلَّذِى يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ ‏•‏ مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ';
  var ADHKAR_BAQARA_END = 'آمَنَ ٱلرَّسُولُ بِمَآ أُنزِلَ إِلَيْهِ مِن رَّبِّهِۦ وَٱلْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِٱللَّهِ وَمَلَٰٓئِكَتِهِۦ وَكُتُبِهِۦ وَرُسُلِهِۦ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِّن رُّسُلِهِۦ ۚ وَقَالُوا۟ سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ ٱلْمَصِيرُ ‏•‏ لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا ٱكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَآ إِن نَّسِينَآ أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَآ إِصْرًا كَمَا حَمَلْتَهُۥ عَلَى ٱلَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِۦ ۖ وَٱعْفُ عَنَّا وَٱغْفِرْ لَنَا وَٱرْحَمْنَآ ۚ أَنتَ مَوْلَىٰنَا فَٱنصُرْنَا عَلَى ٱلْقَوْمِ ٱلْكَٰفِرِينَ';

  var ADHKAR = {
    morning: { label: 'الصباح', items: [
      { n: 1, t: ADHKAR_KURSI, h: 'آية الكرسي' },
      { n: 3, t: ADHKAR_IKHLAS, h: 'سورة الإخلاص' },
      { n: 3, t: ADHKAR_FALAQ, h: 'سورة الفلق' },
      { n: 3, t: ADHKAR_NAS, h: 'سورة الناس' },
      { n: 1, t: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ' },
      { n: 1, t: 'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ' },
      { n: 1, t: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ', h: 'سيد الاستغفار' },
      { n: 3, t: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ' },
      { n: 3, t: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ' },
      { n: 3, t: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا' },
      { n: 7, t: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ' },
      { n: 100, t: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ' },
      { n: 10, t: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ' },
      { n: 100, t: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ' },
      { n: 10, t: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ' }
    ] },
    evening: { label: 'المساء', items: [
      { n: 1, t: ADHKAR_KURSI, h: 'آية الكرسي' },
      { n: 3, t: ADHKAR_IKHLAS, h: 'سورة الإخلاص' },
      { n: 3, t: ADHKAR_FALAQ, h: 'سورة الفلق' },
      { n: 3, t: ADHKAR_NAS, h: 'سورة الناس' },
      { n: 1, t: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ' },
      { n: 1, t: 'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ' },
      { n: 1, t: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ', h: 'سيد الاستغفار' },
      { n: 3, t: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ' },
      { n: 3, t: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ' },
      { n: 3, t: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا' },
      { n: 7, t: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ' },
      { n: 100, t: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ' },
      { n: 10, t: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ' },
      { n: 100, t: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ' },
      { n: 10, t: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ' }
    ] },
    prayer: { label: 'بعد الصلاة', items: [
      { n: 3, t: 'أَسْتَغْفِرُ اللَّهَ' },
      { n: 1, t: 'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ' },
      { n: 1, t: ADHKAR_KURSI, h: 'آية الكرسي' },
      { n: 33, t: 'سُبْحَانَ اللَّهِ' },
      { n: 33, t: 'الْحَمْدُ لِلَّهِ' },
      { n: 33, t: 'اللَّهُ أَكْبَرُ' },
      { n: 1, t: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', h: 'تمام المائة' }
    ] },
    sleep: { label: 'النوم', items: [
      { n: 1, t: ADHKAR_KURSI, h: 'آية الكرسي' },
      { n: 1, t: ADHKAR_BAQARA_END, h: 'آخر آيتين من سورة البقرة' },
      { n: 3, t: ADHKAR_IKHLAS, h: 'سورة الإخلاص' },
      { n: 3, t: ADHKAR_FALAQ, h: 'سورة الفلق' },
      { n: 3, t: ADHKAR_NAS, h: 'سورة الناس' },
      { n: 1, t: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا' },
      { n: 3, t: 'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ' },
      { n: 33, t: 'سُبْحَانَ اللَّهِ' },
      { n: 33, t: 'الْحَمْدُ لِلَّهِ' },
      { n: 34, t: 'اللَّهُ أَكْبَرُ' }
    ] }
  };
  var ADHKAR_ORDER = ['morning', 'evening', 'prayer', 'sleep'];

  function defaultAdhkarCat() {
    var hr = Math.floor(tzNow(getCityTz()).min / 60);
    if (hr >= 3 && hr < 12) return 'morning';
    if (hr >= 21 || hr < 3) return 'sleep';
    return 'evening';
  }
  function getCityTz() {
    try { var c = JSON.parse(safeStorage('get', 'tareena_pt') || 'null'); if (c && c.tz) return c.tz; } catch (e) { /* ignore */ }
    return 'Africa/Cairo';
  }

  // العدّاد بيتحفظ على الموبايل بس (مش في الداتابيز) وبيتصفّر كل يوم
  function adhkarKey(cat) { return 'tareena_adhkar_' + cat + '_' + tzNow(getCityTz()).iso; }
  function loadCounts(cat) {
    var items = ADHKAR[cat].items, arr = null;
    try { arr = JSON.parse(safeStorage('get', adhkarKey(cat)) || 'null'); } catch (e) { arr = null; }
    if (!Array.isArray(arr) || arr.length !== items.length) arr = items.map(function (it) { return it.n; });
    return arr;
  }

  function adhkarScreen(startCat) {
    var cat = ADHKAR[startCat] ? startCat : defaultAdhkarCat();
    var body = h('div', {});
    var tabs = h('div', { class: 'tabs-auth' });

    function renderTabs() {
      while (tabs.firstChild) tabs.removeChild(tabs.firstChild);
      ADHKAR_ORDER.forEach(function (k) {
        tabs.appendChild(h('button', { type: 'button', class: k === cat ? 'active' : '', onclick: function () { cat = k; renderTabs(); renderBody(); } }, ADHKAR[k].label));
      });
    }

    function renderBody() {
      while (body.firstChild) body.removeChild(body.firstChild);
      var items = ADHKAR[cat].items, counts = loadCounts(cat);
      var prog = h('div', { class: 'adhkar-progress' });
      function paintProg() {
        var d = counts.filter(function (c) { return c === 0; }).length;
        prog.textContent = d === items.length ? 'ما شاء الله، خلّصت أذكار ' + ADHKAR[cat].label + ' ✓' : 'خلّصت ' + arNum(d) + ' من ' + arNum(items.length);
        prog.className = 'adhkar-progress' + (d === items.length ? ' done' : '');
      }
      body.appendChild(prog);
      items.forEach(function (it, i) {
        var counter = h('span', { class: 'dh-count' });
        var card = h('button', { type: 'button', class: 'card dhikr' });
        function paint() {
          var left = counts[i];
          counter.textContent = left === 0 ? '✓' : arNum(left);
          card.className = 'card dhikr' + (left === 0 ? ' finished' : '');
          card.setAttribute('aria-label', (it.h || 'ذكر') + '، المتبقي ' + left);
        }
        if (it.h) card.appendChild(h('div', { class: 'dh-head' }, it.h));
        card.appendChild(h('div', { class: 'dh-text' }, it.t));
        card.appendChild(h('div', { class: 'dh-foot' }, h('span', { class: 'muted small' }, it.n > 1 ? 'التكرار: ' + arNum(it.n) + ' مرة · اضغط للعدّ' : 'مرة واحدة · اضغط عند الانتهاء'), counter));
        card.addEventListener('click', function () {
          if (counts[i] > 0) {
            counts[i]--;
            safeStorage('set', adhkarKey(cat), JSON.stringify(counts));
            paint(); paintProg();
            if (navigator.vibrate) { try { navigator.vibrate(counts[i] === 0 ? 40 : 8); } catch (e) { /* ignore */ } }
          }
        });
        paint();
        body.appendChild(card);
      });
      paintProg();
      var reset = h('button', { class: 'btn text', type: 'button', style: 'align-self:center', onclick: function () {
        safeStorage('set', adhkarKey(cat), JSON.stringify(items.map(function (it) { return it.n; })));
        renderBody();
      } }, 'ابدأ من الأول');
      body.appendChild(reset);
      body.appendChild(h('p', { class: 'muted small', style: 'text-align:center' }, 'نصوص الأذكار من المتداول في حصن المسلم، والأفضل تراجعها مع مصدرك الموثوق. العدّاد بيتصفّر كل يوم.'));
    }

    mount(h('div', { class: 'screen' },
      h('div', { class: 'topbar' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'رجوع', onclick: function () { S.tab = 'home'; homeScreen(); } }, icon('back')),
        h('div', { class: 'title' }, 'الأذكار')),
      tabs, body));
    renderTabs();
    renderBody();
  }

  // ---- الورد المشترك: نفس الصفحة للاتنين كل يوم (من 604 صفحة) ----
  var BISMILLAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
  function normAr(s) { return String(s || '').replace(/[ً-ٰٟـۖ-ۭ]/g, '').replace(/ٱ/g, 'ا'); }

  function loadWird() {
    return sb.rpc('wird_today').then(function (res) {
      if (res.error) throw res.error;
      return res.data;
    });
  }

  var SURAH_NAMES = ['الفاتحة','البقرة','آل عمران','النساء','المائدة','الأنعام','الأعراف','الأنفال','التوبة','يونس','هود','يوسف','الرعد','إبراهيم','الحجر','النحل','الإسراء','الكهف','مريم','طه','الأنبياء','الحج','المؤمنون','النور','الفرقان','الشعراء','النمل','القصص','العنكبوت','الروم','لقمان','السجدة','الأحزاب','سبأ','فاطر','يس','الصافات','ص','الزمر','غافر','فصلت','الشورى','الزخرف','الدخان','الجاثية','الأحقاف','محمد','الفتح','الحجرات','ق','الذاريات','الطور','النجم','القمر','الرحمن','الواقعة','الحديد','المجادلة','الحشر','الممتحنة','الصف','الجمعة','المنافقون','التغابن','الطلاق','التحريم','الملك','القلم','الحاقة','المعارج','نوح','الجن','المزمل','المدثر','القيامة','الإنسان','المرسلات','النبأ','النازعات','عبس','التكوير','الانفطار','المطففين','الانشقاق','البروج','الطارق','الأعلى','الغاشية','الفجر','البلد','الشمس','الليل','الضحى','الشرح','التين','العلق','القدر','البينة','الزلزلة','العاديات','القارعة','التكاثر','العصر','الهمزة','الفيل','قريش','الماعون','الكوثر','الكافرون','النصر','المسد','الإخلاص','الفلق','الناس'];

  // طلب بمهلة: لو الموقع اتأخر أكتر من الوقت ده نعتبره فشل وننتقل للمصدر البديل
  function fetchJson(url, ms) {
    return new Promise(function (resolve, reject) {
      var done = false, ctl = window.AbortController ? new AbortController() : null;
      var t = setTimeout(function () { if (done) return; done = true; if (ctl) { try { ctl.abort(); } catch (e) { /* تمام */ } } reject(new Error('quran_timeout')); }, ms || 9000);
      fetch(url, ctl ? { signal: ctl.signal } : undefined).then(function (r) {
        if (!r.ok) throw new Error('quran_http_' + r.status);
        return r.json();
      }).then(function (j) { if (done) return; done = true; clearTimeout(t); resolve(j); },
        function (e) { if (done) return; done = true; clearTimeout(t); reject(e && /^quran_/.test(String(e.message)) ? e : new Error('quran_net')); });
    });
  }

  function parseAlquranCloud(j) {
    var d = j && j.data;
    if (!d || !Array.isArray(d.ayahs) || !d.ayahs.length) throw new Error('quran_shape');
    return { ayahs: d.ayahs.map(function (a) {
      return { n: a.numberInSurah, t: a.text, juz: a.juz, s: a.surah ? a.surah.number : null, sn: a.surah ? a.surah.name : '' };
    }) };
  }

  function parseQuranCom(j) {
    var vs = j && j.verses;
    if (!Array.isArray(vs) || !vs.length) throw new Error('quran_shape');
    return { ayahs: vs.map(function (v) {
      var k = String(v.verse_key || '').split(':');
      var sn = parseInt(k[0], 10), n = parseInt(k[1], 10) || v.verse_number;
      return { n: n, t: v.text_uthmani, juz: v.juz_number, s: sn, sn: SURAH_NAMES[sn - 1] ? 'سورة ' + SURAH_NAMES[sn - 1] : '' };
    }) };
  }

  // نص الصفحة بيتخزّن في الجهاز بعد أول مرة، ولو المصدر الأساسي وقع بنجرب مصدر تاني
  function loadQuranPage(n) {
    var key = 'tareena_q_' + n, cached = null;
    try { cached = JSON.parse(safeStorage('get', key) || 'null'); } catch (e) { cached = null; }
    if (cached && cached.ayahs && cached.ayahs.length) return Promise.resolve(cached);
    function keep(rec) { safeStorage('set', key, JSON.stringify(rec)); return rec; }
    return fetchJson('https://api.alquran.cloud/v1/page/' + n + '/quran-uthmani', 9000).then(parseAlquranCloud).then(keep).catch(function () {
      return fetchJson('https://api.quran.com/api/v4/verses/by_page/' + n + '?fields=text_uthmani&per_page=50', 9000).then(parseQuranCom).then(keep);
    });
  }

  function wirdCard() {
    var line = h('div', { class: 'muted' }, loadingNode());
    var card = h('div', { class: 'card' },
      h('h3', {}, 'وردنا النهاردة'),
      line,
      h('button', { class: 'btn primary', type: 'button', onclick: wirdScreen }, 'افتح الورد'),
      h('button', { class: 'btn ghost', type: 'button', onclick: function () { adhkarScreen(); } }, 'الأذكار'));
    loadWird().then(function (w) {
      if (!card.isConnected) return;
      while (line.firstChild) line.removeChild(line.firstChild);
      line.appendChild(h('div', { style: 'margin-bottom:8px' }, 'صفحة ' + arNum(w.page) + ' من ٦٠٤'));
      line.appendChild(h('div', { class: 'chips' }, statusChip(w.mine_done, 'إنت'), statusChip(w.partner_done, partnerName())));
    }).catch(function (e) {
      if (!card.isConnected) return;
      while (line.firstChild) line.removeChild(line.firstChild);
      line.appendChild(h('div', { class: 'small' }, arErr(e)));
    });
    return card;
  }

  function wirdScreen() {
    var pn = partnerName();
    var statusBox = h('div', { class: 'chips', style: 'margin-bottom:12px' });
    var textBox = h('div', {}, loadingNode());
    var doneBtn = h('button', { class: 'btn primary', type: 'button' }, 'خلّصت وردي النهاردة ✓');
    var info = h('div', { class: 'muted small', style: 'margin-bottom:10px' });
    var wird = null;

    function paintStatus() {
      while (statusBox.firstChild) statusBox.removeChild(statusBox.firstChild);
      if (!wird) return;
      statusBox.appendChild(statusChip(wird.mine_done, 'إنت'));
      statusBox.appendChild(statusChip(wird.partner_done, pn));
      doneBtn.hidden = !!wird.mine_done;
    }

    doneBtn.addEventListener('click', function () {
      busy(doneBtn, 'ثواني...', function () { return sb.rpc('mark_wird_done'); }).then(function (res) {
        if (res.error) throw res.error;
        toast('تقبّل الله ✓');
        return loadWird().then(function (w) { wird = w; paintStatus(); });
      }).catch(function (e) { toast(arErr(e), true); });
    });

    function renderPage(rec) {
      while (textBox.firstChild) textBox.removeChild(textBox.firstChild);
      var para = h('div', { class: 'quran-text', lang: 'ar', dir: 'rtl' });
      var surahs = [];
      rec.ayahs.forEach(function (a) {
        var txt = String(a.t || '');
        if (a.n === 1) {
          if (a.sn) { para.appendChild(h('div', { class: 'surah-head' }, a.sn)); surahs.push(a.sn.replace(/^سُورَةُ\s*/, '')); }
          if (a.s !== 1 && a.s !== 9) {
            para.appendChild(h('div', { class: 'bismillah' }, BISMILLAH));
            var w = txt.split(' ');
            if (w.length > 4 && normAr(w[0]) === 'بسم' && normAr(w[1]) === 'الله') txt = w.slice(4).join(' ');
          }
        }
        para.appendChild(document.createTextNode(txt + ' '));
        para.appendChild(h('span', { class: 'ayah-no' }, '﴿' + arNum(a.n) + '﴾'));
        para.appendChild(document.createTextNode(' '));
      });
      textBox.appendChild(h('div', { class: 'card quran' }, para));
    }

    function loadAll() {
      while (textBox.firstChild) textBox.removeChild(textBox.firstChild);
      textBox.appendChild(loadingNode());
      loadWird().then(function (w) {
        wird = w;
        info.textContent = 'صفحة ' + arNum(w.page) + ' من ٦٠٤ · ' + dateLabel(w.date);
        paintStatus();
        return loadQuranPage(w.page).then(function (rec) { if (textBox.isConnected) renderPage(rec); });
      }).catch(function (e) {
        if (!textBox.isConnected) return;
        var quran = /quran_/.test(String(e && e.message));
        while (textBox.firstChild) textBox.removeChild(textBox.firstChild);
        textBox.appendChild(msgBox('err', quran ? 'مش قادرين نحمّل نص الصفحة، اتأكد من النت وجرّب تاني.' : arErr(e)));
        if (quran) textBox.appendChild(h('div', { class: 'muted small', style: 'text-align:center;margin:6px 0' }, 'كود المشكلة: ' + String(e && e.message)));
        textBox.appendChild(h('button', { class: 'btn ghost', type: 'button', onclick: loadAll }, 'حاول تاني'));
        if (quran && wird && wird.page) {
          textBox.appendChild(h('a', { class: 'btn text', style: 'display:block;text-align:center', href: 'https://quran.com/page/' + wird.page,
            target: '_blank', rel: 'noopener noreferrer' }, 'افتح الصفحة في موقع تاني'));
        }
      });
    }

    mount(h('div', { class: 'screen' },
      h('div', { class: 'topbar' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'رجوع', onclick: function () { S.tab = 'home'; homeScreen(); } }, icon('back')),
        h('div', { class: 'title' }, 'وردنا')),
      info, statusBox, textBox,
      h('div', { style: 'margin-top:14px' }, doneBtn)));
    loadAll();
    // نحدّث حالة "خلّصت" كل 20 ثانية علشان تشوف لو شريكك خلّص
    S.poll = setInterval(function () {
      if (!statusBox.isConnected || document.hidden) return;
      loadWird().then(function (w) { wird = w; paintStatus(); }).catch(function () {});
    }, 20000);
  }

  // ----- المرحلة 4: التقويم والذكريات -----
  var EV_KINDS = {
    event: { em: '📌', label: 'موعد' }, anniversary: { em: '💍', label: 'ذكرى' }, birthday: { em: '🎂', label: 'عيد ميلاد' },
    date: { em: '🌹', label: 'خروجة' }, other: { em: '✨', label: 'حاجة تانية' }
  };
  var WEEK_SHORT = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج']; // الأسبوع بيبدأ السبت
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(y, m, d) { return y + '-' + pad2(m + 1) + '-' + pad2(d); }
  function todayIso() { var t = new Date(); return isoOf(t.getFullYear(), t.getMonth(), t.getDate()); }
  function occursOn(e, iso) {
    return e.event_date === iso || (e.yearly && e.event_date.slice(5) === iso.slice(5) && e.event_date <= iso);
  }
  function nextOccurrence(e, fromIso) {
    if (!e.yearly) return e.event_date >= fromIso ? e.event_date : null;
    var y = Number(fromIso.slice(0, 4)), md = e.event_date.slice(5);
    var cand = y + '-' + md;
    if (cand < fromIso) cand = (y + 1) + '-' + md;
    return cand >= e.event_date ? cand : e.event_date;
  }
  function daysBetween(aIso, bIso) {
    var a = new Date(aIso + 'T00:00:00'), b = new Date(bIso + 'T00:00:00');
    return Math.round((b - a) / 86400000);
  }

  function calendarBody() {
    var c = S.cal;
    if (!c) { var t = new Date(); c = S.cal = { y: t.getFullYear(), m: t.getMonth(), sel: todayIso(), events: [], loaded: false }; }
    var root = h('div', {});

    function allEvents() {
      var list = c.events.slice();
      var rsd = S.space && S.space.couple && S.space.couple.relationship_start_date;
      if (rsd) list.push({ id: 'virtual-start', title: 'بداية رحلتكم ♥', note: null, event_date: rsd, kind: 'anniversary', yearly: true, mine: false, virtual: true });
      return list;
    }

    function shiftMonth(d) {
      c.m += d;
      if (c.m < 0) { c.m = 11; c.y--; } else if (c.m > 11) { c.m = 0; c.y++; }
      render();
    }

    function eventRow(e) {
      var k = EV_KINDS[e.kind] || EV_KINDS.other;
      var row = h('div', { class: 'ev-row' },
        h('span', { class: 'ev-em', 'aria-hidden': 'true' }, k.em),
        h('div', { class: 'ev-main' },
          h('div', { class: 'ev-title' }, e.title),
          e.note ? h('div', { class: 'muted small' }, e.note) : null,
          h('div', { class: 'muted small' }, k.label + (e.yearly ? ' · كل سنة' : '') + (e.virtual ? '' : ' · ' + (e.mine ? 'إنت' : partnerName())))));
      if (e.mine && !e.virtual) {
        row.appendChild(h('button', { class: 'btn text', type: 'button', onclick: function () {
          confirmModal({ title: 'إخفاء الحدث؟', text: 'هيختفي من التقويم عندكم الاتنين. البيانات نفسها بتفضل محفوظة.', ok: 'إخفاء', danger: true }).then(function (yes) {
            if (!yes) return;
            sb.rpc('archive_event', { p_id: e.id }).then(function (res) {
              if (res.error) throw res.error;
              toast('اتخفى');
              return load();
            }).catch(function (err) { toast(arErr(err), true); });
          });
        } }, 'إخفاء'));
      }
      return row;
    }

    function addForm() {
      var title = h('input', { id: 'evt', type: 'text', maxlength: '100', placeholder: 'مثلًا: عيد جوازنا' });
      var note = h('input', { id: 'evn', type: 'text', maxlength: '300', placeholder: 'ملاحظة (اختياري)' });
      var kind = h('select', { id: 'evk', class: 'city-select' }, Object.keys(EV_KINDS).map(function (k) { return h('option', { value: k }, EV_KINDS[k].em + ' ' + EV_KINDS[k].label); }));
      var yearly = h('input', { id: 'evy', type: 'checkbox' });
      kind.addEventListener('change', function () { yearly.checked = kind.value === 'anniversary' || kind.value === 'birthday'; });
      var err = h('div', {});
      var btn = h('button', { class: 'btn primary', type: 'submit' }, 'ضيف');
      return h('form', { novalidate: true, onsubmit: function (e) {
        e.preventDefault();
        while (err.firstChild) err.removeChild(err.firstChild);
        if (!title.value.trim()) { err.appendChild(msgBox('err', 'اكتب اسم الحدث الأول')); return; }
        busy(btn, 'ثواني...', function () {
          return sb.rpc('add_event', { p_title: title.value, p_note: note.value, p_date: c.sel, p_kind: kind.value, p_yearly: yearly.checked });
        }).then(function (res) {
          if (res.error) throw res.error;
          var r = res.data || {};
          if (!r.ok) {
            err.appendChild(msgBox('err', { empty_title: 'اكتب اسم الحدث الأول', title_too_long: 'الاسم طويل (الحد 100 حرف)', note_too_long: 'الملاحظة طويلة (الحد 300 حرف)',
              too_many: 'وصلت للحد اليومي، جرّب بكرة.' }[r.error] || 'مقدرناش نضيف الحدث'));
            return;
          }
          toast('اتضاف ✓');
          return load();
        }).catch(function (er) { err.appendChild(msgBox('err', arErr(er))); });
      } },
        h('div', { class: 'field' }, h('label', { for: 'evt' }, 'اسم الحدث'), title),
        h('div', { class: 'field' }, h('label', { for: 'evn' }, 'ملاحظة'), note),
        h('div', { class: 'field' }, h('label', { for: 'evk' }, 'النوع'), kind),
        h('label', { class: 'check-row', for: 'evy' }, yearly, h('span', {}, 'بيتكرر كل سنة')),
        err, btn);
    }

    function render() {
      if (!root.isConnected) return;
      while (root.firstChild) root.removeChild(root.firstChild);
      var events = allEvents(), today = todayIso();

      var monthTitle = '';
      try { monthTitle = new Date(c.y, c.m, 1).toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }); } catch (e) { monthTitle = (c.m + 1) + '/' + c.y; }
      var grid = h('div', { class: 'cal-grid' });
      WEEK_SHORT.forEach(function (w) { grid.appendChild(h('div', { class: 'cal-wd' }, w)); });
      var offset = (new Date(c.y, c.m, 1).getDay() + 1) % 7;
      for (var i = 0; i < offset; i++) grid.appendChild(h('div', { class: 'cal-blank' }));
      var dim = new Date(c.y, c.m + 1, 0).getDate();
      for (var d = 1; d <= dim; d++) {
        (function (day) {
          var iso = isoOf(c.y, c.m, day);
          var has = events.some(function (e) { return occursOn(e, iso); });
          grid.appendChild(h('button', { type: 'button', class: 'cal-day' + (iso === today ? ' today' : '') + (iso === c.sel ? ' sel' : '') + (has ? ' has' : ''),
            'aria-label': dateLabel(iso) + (has ? '، فيه أحداث' : ''), onclick: function () { c.sel = iso; render(); } }, arNum(day)));
        })(d);
      }

      root.appendChild(h('div', { class: 'card' },
        h('div', { class: 'cal-head' },
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'الشهر اللي فات', onclick: function () { shiftMonth(-1); } }, '›'),
          h('h3', { style: 'margin:0' }, monthTitle),
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'الشهر الجاي', onclick: function () { shiftMonth(1); } }, '‹')),
        grid));

      var dayEvents = events.filter(function (e) { return occursOn(e, c.sel); });
      root.appendChild(h('div', { class: 'card' },
        h('h3', {}, dateLabel(c.sel)),
        dayEvents.length ? dayEvents.map(eventRow) : h('p', { class: 'muted small' }, 'مفيش أحداث في اليوم ده.')));

      root.appendChild(h('div', { class: 'card' }, h('h3', {}, 'ضيف حدث في ' + dateLabel(c.sel)), addForm()));

      var ups = [];
      events.forEach(function (e) {
        var n = nextOccurrence(e, today);
        if (n) ups.push({ e: e, d: n });
      });
      ups.sort(function (a, b) { return a.d < b.d ? -1 : (a.d > b.d ? 1 : 0); });
      ups = ups.slice(0, 5);
      if (ups.length) {
        root.appendChild(h('div', { class: 'card' }, h('h3', {}, 'الجاي'), ups.map(function (u) {
          var diff = daysBetween(today, u.d);
          var k = EV_KINDS[u.e.kind] || EV_KINDS.other;
          return h('div', { class: 'ev-row' }, h('span', { class: 'ev-em', 'aria-hidden': 'true' }, k.em),
            h('div', { class: 'ev-main' }, h('div', { class: 'ev-title' }, u.e.title), h('div', { class: 'muted small' }, dateLabel(u.d))),
            h('span', { class: 'chip' }, diff === 0 ? 'النهاردة' : (diff === 1 ? 'بكرة' : 'بعد ' + arNum(diff) + ' يوم')));
        })));
      }
    }

    function load() {
      return sb.rpc('list_events').then(function (res) {
        if (res.error) throw res.error;
        c.events = res.data || []; c.loaded = true;
        render();
      }).catch(function (e) {
        if (!root.isConnected) return;
        if (!c.loaded) loadError(root, e, function () { while (root.firstChild) root.removeChild(root.firstChild); root.appendChild(loadingNode()); load(); });
      });
    }

    root.appendChild(loadingNode());
    Promise.resolve().then(function () { if (c.loaded) render(); load(); });
    return root;
  }

  // ---- الذكريات (صور + كلام) ----
  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) return reject(new Error('not_image'));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var max = 1600, w = img.naturalWidth, hh = img.naturalHeight, sc = Math.min(1, max / Math.max(w, hh));
        var cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(w * sc)); cv.height = Math.max(1, Math.round(hh * sc));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        cv.toBlob(function (b) { if (b) resolve(b); else reject(new Error('compress_failed')); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('bad_image')); };
      img.src = url;
    });
  }

  // ---- تعليقات وريأكشن على الذكريات ----
  function memorySocial(m, soc, onChange) {
    var pn = partnerName();
    var wrap = h('div', { class: 'mem-social' });
    var panel = h('div', { class: 'mem-thread' });
    panel.hidden = true;
    var count = Number(soc.comments) || 0;
    var my = soc.my_react || null, their = soc.their_react || null;

    function react(type, id, current, emoji) {
      return sb.rpc('react_memory', { p_type: type, p_id: id, p_emoji: current === emoji ? null : emoji }).then(function (res) {
        if (res.error) throw res.error;
        if (!res.data || !res.data.ok) throw new Error('react_failed');
      });
    }

    var row = h('div', { class: 'mem-react-row' });
    function paintReacts() {
      clearNode(row);
      REACTS.forEach(function (e) {
        row.appendChild(h('button', { type: 'button', class: 'mem-react' + (my === e ? ' on' : ''), 'aria-label': 'ريأكشن ' + e, onclick: function () {
          react('memory', m.id, my, e).then(function () { my = my === e ? null : e; paintReacts(); }).catch(function (er) { toast(arErr(er), true); });
        } }, e));
      });
      if (their) row.appendChild(h('span', { class: 'chip cat', style: 'margin:0 6px' }, pn + ': ' + their));
    }
    paintReacts();

    var toggle = h('button', { class: 'btn text', type: 'button' }, '💬 تعليقات (' + arNum(count) + ')');
    function paintToggle() { toggle.textContent = (panel.hidden ? '💬 تعليقات (' : '🔽 تعليقات (') + arNum(count) + ')'; }

    var listEl = h('div', { class: 'mem-comments' });
    var input = h('textarea', { class: 'chat-input', rows: '1', maxlength: '1000', placeholder: 'اكتب تعليق...', 'aria-label': 'تعليقك' });
    var sendBtn = h('button', { class: 'send-btn', type: 'submit' }, 'إرسال');
    var form = h('form', { class: 'mem-comment-form', novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var text = input.value;
      if (!text.trim()) return;
      busy(sendBtn, '...', function () { return sb.rpc('add_memory_comment', { p_memory: m.id, p_text: text }); }).then(function (res) {
        if (res.error) throw res.error;
        var r = res.data || {};
        if (!r.ok) { toast({ too_fast: 'بتبعت بسرعة، استنى شوية', too_long: 'التعليق طويل (الحد 1000 حرف)', empty: 'اكتب تعليق الأول' }[r.error] || 'التعليق ماتبعتش', true); return; }
        input.value = ''; count++; paintToggle();
        return loadComments();
      }).catch(function (er) { toast(arErr(er), true); });
    } }, input, sendBtn);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
        e.preventDefault();
        if (form.requestSubmit) form.requestSubmit(); else sendBtn.click();
      }
    });

    function loadComments() {
      return sb.rpc('list_memory_comments', { p_memory: m.id }).then(function (res) {
        if (res.error) throw res.error;
        var items = res.data || [];
        count = items.length; paintToggle();
        clearNode(listEl);
        if (!items.length) listEl.appendChild(h('p', { class: 'muted small', style: 'text-align:center;margin:6px 0' }, 'لسه مفيش تعليقات. ابدأ إنت 💬'));
        items.forEach(function (c) {
          var heartOn = c.my_react === '❤️';
          var chips = [];
          if (c.my_react && c.my_react !== '❤️') chips.push(c.my_react);
          listEl.appendChild(h('div', { class: 'mem-comment' + (c.mine ? ' me' : '') },
            h('div', { class: 'mc-who' }, c.mine ? 'إنت' : pn),
            h('div', { class: 'mc-body' }, c.body),
            h('div', { class: 'mc-foot' },
              h('span', { class: 'muted small' }, dateLabel(String(c.created_at).slice(0, 10))),
              h('button', { type: 'button', class: 'mc-heart' + (heartOn ? ' on' : ''), 'aria-label': 'قلب', onclick: function () {
                react('comment', c.id, c.my_react, '❤️').then(loadComments).catch(function (er) { toast(arErr(er), true); });
              } }, (heartOn ? '❤️' : '🤍') + (c.their_react ? ' ' + c.their_react : '')))));
        });
      }).catch(function (e) { clearNode(listEl); listEl.appendChild(msgBox('err', arErr(e))); });
    }

    toggle.addEventListener('click', function () {
      panel.hidden = !panel.hidden;
      paintToggle();
      if (!panel.hidden) { clearNode(listEl); listEl.appendChild(loadingNode()); loadComments(); }
    });
    panel.appendChild(listEl);
    panel.appendChild(form);
    wrap.appendChild(row);
    wrap.appendChild(toggle);
    wrap.appendChild(panel);
    return wrap;
  }

  function memoriesBody() {
    var root = h('div', {});
    var listBox = h('div', {}, loadingNode());

    var title = h('input', { id: 'mt', type: 'text', maxlength: '100', placeholder: 'مثلًا: أول خروجة لينا' });
    var body = h('textarea', { id: 'mb', rows: '3', maxlength: '2000', placeholder: 'اكتب الذكرى (اختياري)', class: 'chat-input', style: 'width:100%;max-height:none' });
    var dateIn = h('input', { id: 'md', type: 'date', value: todayIso(), max: '2100-12-31', min: '1990-01-01' });
    var file = h('input', { id: 'mp', type: 'file', accept: 'image/*' });
    var preview = h('div', {});
    var err = h('div', {});
    var btn = h('button', { class: 'btn primary', type: 'submit' }, 'احفظ الذكرى');

    file.addEventListener('change', function () {
      while (preview.firstChild) preview.removeChild(preview.firstChild);
      var f = file.files && file.files[0];
      if (!f) return;
      var u = URL.createObjectURL(f);
      preview.appendChild(h('img', { class: 'mem-preview', src: u, alt: 'معاينة الصورة' }));
    });

    var form = h('form', { novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      while (err.firstChild) err.removeChild(err.firstChild);
      if (!title.value.trim()) { err.appendChild(msgBox('err', 'اكتب عنوان للذكرى الأول')); return; }
      if (!dateIn.value) { err.appendChild(msgBox('err', 'اختار تاريخ الذكرى')); return; }
      var f = file.files && file.files[0];
      busy(btn, f ? 'برفع الصورة...' : 'ثواني...', function () {
        if (!f) return Promise.resolve(null);
        var blob;
        return compressImage(f).then(function (b) {
          blob = b;
          return sb.rpc('memory_upload_path');
        }).then(function (res) {
          if (res.error) throw res.error;
          var path = res.data;
          return sb.storage.from('memories').upload(path, blob, { contentType: 'image/jpeg', upsert: false }).then(function (up) {
            if (up.error) throw up.error;
            return path;
          });
        });
      }).then(function (path) {
        return sb.rpc('add_memory', { p_title: title.value, p_body: body.value, p_date: dateIn.value, p_photo_path: path });
      }).then(function (res) {
        if (res.error) throw res.error;
        var r = res.data || {};
        if (!r.ok) {
          err.appendChild(msgBox('err', { empty_title: 'اكتب عنوان للذكرى الأول', title_too_long: 'العنوان طويل (الحد 100 حرف)', body_too_long: 'الكلام طويل (الحد 2000 حرف)',
            bad_date: 'التاريخ مش صحيح', too_many: 'وصلت للحد اليومي، جرّب بكرة.' }[r.error] || 'مقدرناش نحفظ الذكرى'));
          return;
        }
        title.value = ''; body.value = ''; file.value = ''; dateIn.value = todayIso();
        while (preview.firstChild) preview.removeChild(preview.firstChild);
        toast('اتحفظت ✓');
        return loadList();
      }).catch(function (er) {
        var m = String((er && er.message) || '');
        err.appendChild(msgBox('err', /not_image|bad_image|compress_failed/.test(m) ? 'الصورة دي مش مدعومة، جرّب صورة تانية.' : arErr(er)));
      });
    } },
      h('div', { class: 'field' }, h('label', { for: 'mt' }, 'العنوان'), title),
      h('div', { class: 'field' }, h('label', { for: 'mb' }, 'الذكرى'), body),
      h('div', { class: 'field' }, h('label', { for: 'md' }, 'التاريخ'), dateIn),
      h('div', { class: 'field' }, h('label', { for: 'mp' }, 'صورة (اختياري)'), file, preview),
      err, btn);

    function renderList(items, urls, social) {
      if (!listBox.isConnected) return;
      while (listBox.firstChild) listBox.removeChild(listBox.firstChild);
      if (!items.length) { listBox.appendChild(h('p', { class: 'muted', style: 'text-align:center' }, 'لسه مفيش ذكريات. ضيف أول ذكرى حلوة 📷')); return; }
      items.forEach(function (m) {
        var url = m.photo_path ? urls[m.photo_path] : null;
        var card = h('div', { class: 'card mem' + (m.mine ? '' : ' rose') },
          url && /^https:\/\//.test(url) ? h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, h('img', { class: 'mem-img', src: url, alt: m.title, loading: 'lazy' })) : null,
          m.photo_path && !url ? h('div', { class: 'muted small' }, 'الصورة مش متاحة دلوقتي') : null,
          h('h3', { style: 'margin-top:10px' }, m.title),
          m.body ? h('p', { class: 'answer' }, m.body) : null,
          h('div', { class: 'muted small' }, dateLabel(m.memory_date) + ' · ' + (m.mine ? 'إنت' : partnerName())));
        if (m.mine) {
          card.appendChild(h('button', { class: 'btn text', type: 'button', onclick: function () {
            confirmModal({ title: 'إخفاء الذكرى؟', text: 'هتختفي من الألبوم عندكم الاتنين. الذكرى والصورة نفسها بتفضل محفوظة.', ok: 'إخفاء', danger: true }).then(function (yes) {
              if (!yes) return;
              sb.rpc('archive_memory', { p_id: m.id }).then(function (res) {
                if (res.error) throw res.error;
                toast('اتخفت');
                return loadList();
              }).catch(function (er) { toast(arErr(er), true); });
            });
          } }, 'إخفاء'));
        }
        card.appendChild(memorySocial(m, (social || {})[m.id] || {}));
        listBox.appendChild(card);
      });
    }

    function loadList() {
      return sb.rpc('list_memories', { p_limit: 100 }).then(function (res) {
        if (res.error) throw res.error;
        var items = res.data || [];
        var paths = items.map(function (m) { return m.photo_path; }).filter(Boolean);
        var ids = items.map(function (m) { return m.id; });
        var urlsP = paths.length ? sb.storage.from('memories').createSignedUrls(paths, 3600).then(function (s) {
          var urls = {};
          ((s && s.data) || []).forEach(function (r) { if (r && r.path && r.signedUrl) urls[r.path] = r.signedUrl; });
          return urls;
        }, function () { return {}; }) : Promise.resolve({});
        // لو ملف الـSQL بتاع التعليقات لسه ما اتشغّلش، الذكريات بتظهر عادي من غير تعليقات
        var socP = ids.length ? sb.rpc('memory_social', { p_ids: ids }).then(function (r) { return r.error ? {} : (r.data || {}); }, function () { return {}; }) : Promise.resolve({});
        return Promise.all([urlsP, socP]).then(function (r) { renderList(items, r[0], r[1]); });
      }).catch(function (e) { if (listBox.isConnected) loadError(listBox, e, function () { loadList(); }); });
    }

    root.appendChild(h('div', { class: 'card' }, h('h3', {}, 'ذكرى جديدة'), form));
    root.appendChild(listBox);
    Promise.resolve().then(loadList);
    return root;
  }

  // ---- الإنجازات + التحديات + رسائل المستقبل (المرحلة 5) ----
  var CH_PRESETS = [
    { t: 'أسبوع من كلمة حلوة كل يوم', d: 'كل واحد يبعت للتاني كلمة حلوة كل يوم لمدة أسبوع.', days: 7 },
    { t: 'خروجة بدون موبايل', d: 'ساعة كاملة سوا من غير ما حد يمسك موبايله.', days: 7 },
    { t: 'اطبخوا أكلة سوا', d: 'اختاروا أكلة جديدة وجهزوها سوا.', days: 14 },
    { t: 'تمشية الأسبوع', d: 'مشوار مشي سوا ولو نص ساعة.', days: 7 },
    { t: 'اقرأوا ورد سوا', d: 'اقرأوا ورد القرآن سوا ولو صفحة واحدة.', days: 7 },
    { t: 'ثلاث حاجات بحبها فيك', d: 'كل واحد يكتب للتاني ٣ حاجات بيحبها فيه.', days: 3 },
    { t: 'فيلم أو مسلسل سوا', d: 'اختاروا حاجة تتفرجوا عليها سوا وناقشوها.', days: 14 },
    { t: 'أسبوع بدون شكوى', d: 'اتفقوا إن مفيش شكوى من أي حاجة لمدة أسبوع، وبدّلوها بكلمة حلوة.', days: 7 },
    { t: 'صباحية حلوة', d: 'كل واحد يبعت للتاني رسالة صباح الخير مميزة كل يوم.', days: 7 },
    { t: 'سؤال قبل النوم', d: 'كل ليلة اسألوا بعض سؤال واحد قبل النوم.', days: 7 },
    { t: 'صورة اليوم', d: 'كل واحد يبعت للتاني صورة من يومه كل يوم.', days: 7 },
    { t: 'اكتبوا أحلامكم', d: 'كل واحد يكتب ٥ أحلام عايز يحققها، وتتناقشوا فيها.', days: 3 },
    { t: 'هدية بسيطة', d: 'كل واحد يجهز هدية بسيطة للتاني من غير مناسبة.', days: 7 },
    { t: 'ورقة الشكر', d: 'كل واحد يكتب كل يوم ٣ حاجات بيشكر ربنا عليها بسبب التاني.', days: 7 },
    { t: 'ختمة سوا', d: 'اقسموا القرآن وكملوا جزء كل يوم سوا.', days: 30 },
    { t: 'صلاة في وقتها', d: 'كل واحد يفكّر التاني بالصلاة في وقتها لمدة أسبوع.', days: 7 },
    { t: 'صدقة سوا', d: 'اتصدقوا سوا بحاجة بسيطة وادعوا لبعض.', days: 7 },
    { t: 'أذكار الصباح والمساء', d: 'التزموا بأذكار الصباح والمساء كل يوم.', days: 14 },
    { t: 'قيام ليل', d: 'قوموا ركعتين قيام ليل ولو مرتين في الأسبوع.', days: 14 },
    { t: 'يوم بدون سوشيال ميديا', d: 'يوم كامل من غير سوشيال ميديا، وركّزوا في بعض.', days: 7 },
    { t: 'تحدي الخطوات', d: 'اتحدوا مين يمشي خطوات أكتر كل يوم.', days: 7 },
    { t: 'رياضة سوا', d: 'مارسوا رياضة سوا (ولو أونلاين) ٣ مرات في الأسبوع.', days: 14 },
    { t: 'اشربوا مية', d: 'ذكّروا بعض بشرب ٨ أكواب مية كل يوم.', days: 7 },
    { t: 'نوم بدري', d: 'النوم قبل الساعة ١٢ لمدة أسبوع وتصبحوا على بعض.', days: 7 },
    { t: 'اتعلموا حاجة جديدة', d: 'اتعلموا مهارة أو كلمة جديدة كل يوم وشاركوها.', days: 14 },
    { t: 'قراية كتاب', d: 'اختاروا كتاب وكل واحد يقرا منه كل يوم وتتناقشوا فيه.', days: 30 },
    { t: 'مفاجأة صغيرة', d: 'كل واحد يعمل مفاجأة صغيرة للتاني خلال الأسبوع.', days: 7 },
    { t: 'ألبوم الذكريات', d: 'ضيفوا ذكرى جديدة كل يوم في الألبوم.', days: 7 },
    { t: 'رسالة للمستقبل', d: 'اكتبوا رسالة في تاب رسائل المستقبل تتفتح بعد سنة.', days: 3 },
    { t: 'تحدي المطبخ', d: 'كل واحد يجهز أكلة للتاني والتاني يقيّمها.', days: 14 },
    { t: 'خروجة جديدة', d: 'اخرجوا مكان محدش فيكم راحه قبل كده.', days: 14 },
    { t: 'ليلة أفلام', d: 'ليلة أفلام سوا ولو أونلاين، كل واحد يختار فيلم.', days: 7 },
    { t: 'عشا بدون موبايل', d: 'عشا أو مكالمة من غير ما حد يبص في موبايله.', days: 7 },
    { t: 'كلمة تشجيع', d: 'قول للتاني كلمة تشجيع على حاجة بيعملها كل يوم.', days: 7 },
    { t: 'اعتذار حلو', d: 'لو حصل زعل، اعتذروا في نفس اليوم بكلمة حلوة.', days: 14 },
    { t: 'خطة الشهر', d: 'اقعدوا وحطوا ٣ أهداف مشتركة للشهر وتابعوها.', days: 30 },
    { t: 'صور قديمة', d: 'شوفوا صور قديمة سوا واحكوا قصتها.', days: 3 },
    { t: 'قصة من طفولتك', d: 'كل واحد يحكي للتاني قصة من طفولته كل يوم.', days: 7 },
    { t: 'أغنية اليوم', d: 'ابعتوا لبعض أغنية كل يوم تفكّركم ببعض.', days: 7 },
    { t: 'لعبة في الشات', d: 'العبوا لعبة من ألعاب الشات كل يوم.', days: 7 }
  ];

  var BADGES = [
    { id: 'm1', em: '📷', t: 'أول ذكرى', d: 'ضيفوا أول ذكرى', need: 1, v: function (x) { return x.c.memories; } },
    { id: 'm10', em: '🖼️', t: 'ألبوم عامر', d: '١٠ ذكريات', need: 10, v: function (x) { return x.c.memories; } },
    { id: 'p1', em: '🌄', t: 'أول صورة', d: 'ارفعوا أول صورة', need: 1, v: function (x) { return x.c.photos; } },
    { id: 'e3', em: '📅', t: 'منظمين', d: '٣ أحداث في التقويم', need: 3, v: function (x) { return x.c.events; } },
    { id: 'l1', em: '✉️', t: 'أول رسالة', d: 'اكتبوا رسالة لوقت لاحق', need: 1, v: function (x) { return x.c.letters_sent; } },
    { id: 'l2', em: '💌', t: 'رسالة اتفتحت', d: 'تتفتح رسالة جت في ميعادها', need: 1, v: function (x) { return x.c.letters_opened; } },
    { id: 'c1', em: '🎯', t: 'أول تحدي', d: 'كملوا تحدي الاتنين', need: 1, v: function (x) { return x.c.challenges_done; } },
    { id: 'c3', em: '🏅', t: 'فريق قوي', d: '٣ تحديات مكتملة', need: 3, v: function (x) { return x.c.challenges_done; } },
    { id: 's3', em: '🔥', t: 'ستريك ٣', d: '٣ أيام متتالية', need: 3, v: function (x) { return x.d.best_streak; } },
    { id: 's7', em: '🔥', t: 'ستريك أسبوع', d: '٧ أيام متتالية', need: 7, v: function (x) { return x.d.best_streak; } },
    { id: 's30', em: '🔥', t: 'ستريك شهر', d: '٣٠ يوم متتالي', need: 30, v: function (x) { return x.d.best_streak; } },
    { id: 'd100', em: '💯', t: '١٠٠ يوم', d: '١٠٠ يوم من الرحلة', need: 100, v: function (x) { return x.days; } },
    { id: 'd365', em: '🎉', t: 'سنة كاملة', d: '٣٦٥ يوم من الرحلة', need: 365, v: function (x) { return x.days; } },
    { id: 'pt500', em: '⭐', t: '٥٠٠ نقطة', d: 'اجمعوا ٥٠٠ نقطة', need: 500, v: function (x) { return x.d.total_points; } },
    { id: 'pt1000', em: '🌟', t: '١٠٠٠ نقطة', d: 'اجمعوا ١٠٠٠ نقطة', need: 1000, v: function (x) { return x.d.total_points; } }
  ];

  function clearNode(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function tomorrowIso() { var t = new Date(); t.setDate(t.getDate() + 1); return isoOf(t.getFullYear(), t.getMonth(), t.getDate()); }

  function achievementsBody() {
    var sub = S.achSub || 'badges';
    var root = h('div', {});
    var seg = h('div', { class: 'seg', role: 'tablist' }, [['badges', 'الشارات'], ['challenges', 'التحديات'], ['letters', 'رسائل المستقبل']].map(function (p) {
      return h('button', { type: 'button', role: 'tab', 'aria-selected': p[0] === sub ? 'true' : 'false', class: p[0] === sub ? 'active' : '',
        onclick: function () { S.achSub = p[0]; homeScreen(); } }, p[1]);
    }));
    root.appendChild(seg);
    root.appendChild(sub === 'challenges' ? challengesPane() : (sub === 'letters' ? lettersPane() : badgesPane()));
    return root;
  }

  function badgesPane() {
    var box = h('div', {}, loadingNode());
    function go() {
      Promise.all([loadDash(), sb.rpc('achievement_counts')]).then(function (r) {
        if (!box.isConnected) return;
        if (r[1].error) throw r[1].error;
        var x = { d: r[0], c: r[1].data || {}, days: journeyDay(S.space.couple) };
        var got = 0;
        var items = BADGES.map(function (b) {
          var val = Number(b.v(x)) || 0, ok = val >= b.need;
          if (ok) got++;
          return h('div', { class: 'badge' + (ok ? ' on' : '') },
            h('div', { class: 'badge-em', 'aria-hidden': 'true' }, ok ? b.em : '🔒'),
            h('div', { class: 'badge-t' }, b.t),
            h('div', { class: 'muted small' }, ok ? b.d : b.d + ' (' + arNum(Math.min(val, b.need)) + '/' + arNum(b.need) + ')'));
        });
        clearNode(box);
        box.appendChild(h('div', { class: 'card hero' }, h('div', { class: 'muted' }, 'شاراتكم'),
          h('div', { class: 'big-num' }, arNum(got) + '/' + arNum(BADGES.length))));
        box.appendChild(h('div', { class: 'badge-grid' }, items));
      }).catch(function (e) { if (box.isConnected) loadError(box, e, function () { clearNode(box); box.appendChild(loadingNode()); go(); }); });
    }
    Promise.resolve().then(go);
    return box;
  }

  function challengesPane() {
    var root = h('div', {});
    var listBox = h('div', {}, loadingNode());
    var pn = partnerName();

    function startChallenge(t, d, days, errBox) {
      return sb.rpc('start_challenge', { p_title: t, p_desc: d, p_days: days }).then(function (res) {
        if (res.error) throw res.error;
        var r = res.data || {};
        if (!r.ok) {
          errBox.appendChild(msgBox('err', { empty_title: 'اكتب اسم التحدي الأول', title_too_long: 'الاسم طويل (الحد 100 حرف)', desc_too_long: 'الوصف طويل',
            too_many: 'وصلت للحد اليومي، جرّب بكرة.' }[r.error] || 'مقدرناش نبدأ التحدي'));
          return false;
        }
        toast('بدأ التحدي ✓');
        load();
        return true;
      }).catch(function (er) { errBox.appendChild(msgBox('err', arErr(er))); return false; });
    }

    var err = h('div', {});
    var title = h('input', { id: 'cht', type: 'text', maxlength: '100', placeholder: 'اسم التحدي' });
    var desc = h('input', { id: 'chd', type: 'text', maxlength: '500', placeholder: 'وصف (اختياري)' });
    var days = h('input', { id: 'chn', type: 'number', min: '1', max: '365', value: '7', inputmode: 'numeric' });
    var addBtn = h('button', { class: 'btn primary', type: 'submit' }, 'ابدأ التحدي');
    var form = h('form', { novalidate: true, onsubmit: function (e) {
      e.preventDefault(); clearNode(err);
      if (!title.value.trim()) { err.appendChild(msgBox('err', 'اكتب اسم التحدي الأول')); return; }
      busy(addBtn, 'ثواني...', function () { return startChallenge(title.value, desc.value, Number(days.value) || 7, err); })
        .then(function (ok) { if (ok) { title.value = ''; desc.value = ''; } });
    } },
      h('div', { class: 'field' }, h('label', { for: 'cht' }, 'تحدي جديد'), title),
      h('div', { class: 'field' }, h('label', { for: 'chd' }, 'الوصف'), desc),
      h('div', { class: 'field' }, h('label', { for: 'chn' }, 'المدة بالأيام'), days), err, addBtn);

    function usePreset(p) { title.value = p.t; desc.value = p.d; days.value = String(p.days); title.focus(); }
    var presets = h('div', { class: 'chips preset-box', style: 'flex-wrap:wrap' }, CH_PRESETS.map(function (p) {
      return h('button', { type: 'button', class: 'chip chip-btn', onclick: function () { usePreset(p); } }, p.t);
    }));
    var randBtn = h('button', { class: 'btn ghost', type: 'button', style: 'margin-top:10px', onclick: function () {
      usePreset(CH_PRESETS[Math.floor(Math.random() * CH_PRESETS.length)]);
    } }, '🎲 اقترحلنا تحدي');

    function render(items) {
      if (!listBox.isConnected) return;
      clearNode(listBox);
      if (!items.length) { listBox.appendChild(h('p', { class: 'muted', style: 'text-align:center' }, 'لسه مفيش تحديات. ابدأوا أول تحدي 🎯')); return; }
      items.forEach(function (c) {
        var full = c.my_done && c.partner_done;
        var card = h('div', { class: 'card' + (full ? ' rose' : '') },
          h('h3', {}, (full ? '✅ ' : '🎯 ') + c.title),
          c.description ? h('p', { class: 'answer' }, c.description) : null,
          h('div', { class: 'chips' },
            h('span', { class: 'chip' }, (c.my_done ? '✓ ' : '○ ') + 'إنت'),
            h('span', { class: 'chip' }, (c.partner_done ? '✓ ' : '○ ') + pn),
            c.due_date ? h('span', { class: 'chip' }, 'لحد ' + dateLabel(c.due_date)) : null));
        if (!c.my_done) {
          card.appendChild(h('button', { class: 'btn gold', type: 'button', style: 'margin-top:10px', onclick: function () {
            sb.rpc('mark_challenge_done', { p_id: c.id }).then(function (res) {
              if (res.error) throw res.error;
              toast('برافو ✓'); return load();
            }).catch(function (er) { toast(arErr(er), true); });
          } }, 'خلّصت ده'));
        }
        if (c.mine) {
          card.appendChild(h('button', { class: 'btn text', type: 'button', onclick: function () {
            confirmModal({ title: 'إخفاء التحدي؟', text: 'هيختفي من القائمة عندكم الاتنين. البيانات بتفضل محفوظة.', ok: 'إخفاء', danger: true }).then(function (yes) {
              if (!yes) return;
              sb.rpc('archive_challenge', { p_id: c.id }).then(function (res) {
                if (res.error) throw res.error;
                toast('اتخفى'); return load();
              }).catch(function (er) { toast(arErr(er), true); });
            });
          } }, 'إخفاء'));
        }
        listBox.appendChild(card);
      });
    }
    function load() {
      return sb.rpc('list_challenges').then(function (res) {
        if (res.error) throw res.error;
        render(res.data || []);
      }).catch(function (e) { if (listBox.isConnected) loadError(listBox, e, function () { load(); }); });
    }
    root.appendChild(h('div', { class: 'card' }, form, h('div', { class: 'muted small', style: 'margin:12px 0 6px' }, 'أفكار جاهزة:'), presets, randBtn));
    root.appendChild(listBox);
    Promise.resolve().then(load);
    return root;
  }

  function lettersPane() {
    var root = h('div', {});
    var listBox = h('div', {}, loadingNode());
    var pn = partnerName();
    var title = h('input', { id: 'lt', type: 'text', maxlength: '100', placeholder: 'عنوان الرسالة' });
    var body = h('textarea', { id: 'lb', rows: '5', maxlength: '5000', class: 'chat-input', style: 'width:100%;max-height:none', placeholder: 'اكتب رسالتك...' });
    var date = h('input', { id: 'ld', type: 'date', min: tomorrowIso(), value: tomorrowIso() });
    var err = h('div', {});
    var btn = h('button', { class: 'btn primary', type: 'submit' }, 'احفظ الرسالة');
    var form = h('form', { novalidate: true, onsubmit: function (e) {
      e.preventDefault(); clearNode(err);
      if (!title.value.trim()) { err.appendChild(msgBox('err', 'اكتب عنوان للرسالة')); return; }
      if (!body.value.trim()) { err.appendChild(msgBox('err', 'اكتب الرسالة الأول')); return; }
      if (!date.value) { err.appendChild(msgBox('err', 'اختار تاريخ الفتح')); return; }
      busy(btn, 'ثواني...', function () { return sb.rpc('add_letter', { p_title: title.value, p_body: body.value, p_unlock: date.value }); })
        .then(function (res) {
          if (res.error) throw res.error;
          var r = res.data || {};
          if (!r.ok) {
            err.appendChild(msgBox('err', { empty_title: 'اكتب عنوان للرسالة', title_too_long: 'العنوان طويل (الحد 100 حرف)', empty_body: 'اكتب الرسالة الأول',
              body_too_long: 'الرسالة طويلة (الحد 5000 حرف)', bad_date: 'التاريخ لازم يكون بعد النهاردة', too_many: 'وصلت للحد اليومي، جرّب بكرة.' }[r.error] || 'مقدرناش نحفظ الرسالة'));
            return;
          }
          title.value = ''; body.value = ''; date.value = tomorrowIso();
          toast('اتقفلت لحد الميعاد ✓');
          return load();
        }).catch(function (er) { err.appendChild(msgBox('err', arErr(er))); });
    } },
      h('div', { class: 'field' }, h('label', { for: 'lt' }, 'العنوان'), title),
      h('div', { class: 'field' }, h('label', { for: 'lb' }, 'الرسالة'), body),
      h('div', { class: 'field' }, h('label', { for: 'ld' }, 'تتفتح يوم'), date),
      h('p', { class: 'muted small' }, 'الرسالة هتفضل مقفولة على ' + pn + ' لحد اليوم ده، وبعدها تظهر له. مش هتتمسح ولا تتعدل.'),
      err, btn);

    function render(items) {
      if (!listBox.isConnected) return;
      clearNode(listBox);
      if (!items.length) { listBox.appendChild(h('p', { class: 'muted', style: 'text-align:center' }, 'لسه مفيش رسائل. اكتب أول رسالة لوقت لاحق ✉️')); return; }
      items.forEach(function (l) {
        var head = h('div', { class: 'muted small' }, (l.mine ? 'منك لـ ' + pn : 'من ' + pn) + ' · تتفتح ' + dateLabel(l.unlock_date));
        if (!l.mine && l.locked) {
          listBox.appendChild(h('div', { class: 'card letter locked' }, h('div', { class: 'badge-em', 'aria-hidden': 'true' }, '🔒'),
            h('h3', {}, l.title), head, h('div', { class: 'muted small' }, 'لسه مقفولة. استنى الميعاد 💌')));
          return;
        }
        var card = h('div', { class: 'card letter' + (l.mine ? '' : ' rose') },
          h('h3', {}, (l.mine ? '✉️ ' : '💌 ') + l.title), head,
          h('p', { class: 'answer' }, l.body),
          l.mine ? h('div', { class: 'chips' }, h('span', { class: 'chip' }, l.locked ? 'لسه مقفولة عند ' + pn : (l.opened ? 'اتفتحت ✓' : 'لسه ما اتفتحتش'))) : null);
        listBox.appendChild(card);
        if (!l.mine && !l.opened) sb.rpc('open_letter', { p_id: l.id });
      });
    }
    function load() {
      return sb.rpc('list_letters').then(function (res) {
        if (res.error) throw res.error;
        render(res.data || []);
      }).catch(function (e) { if (listBox.isConnected) loadError(listBox, e, function () { load(); }); });
    }
    root.appendChild(h('div', { class: 'card' }, h('h3', {}, 'رسالة لوقت لاحق'), form));
    root.appendChild(listBox);
    Promise.resolve().then(load);
    return root;
  }

  // ----- الإعدادات -----
  function settingsScreen() {
    var c = S.space && S.space.couple;
    var me = S.space && S.space.members.filter(function (m) { return m.is_me; })[0];
    var nameInput = h('input', { id: 'dn', type: 'text', maxlength: '40', value: me ? me.display_name : '' });
    var saveBtn = h('button', { class: 'btn primary', type: 'submit' }, 'حفظ الاسم');
    var box = h('div', {});
    var form = h('form', { onsubmit: function (e) {
      e.preventDefault(); box.innerHTML = '';
      var v = nameInput.value.trim();
      if (!v) { box.appendChild(msgBox('err', 'الاسم مينفعش يبقى فاضي')); return; }
      busy(saveBtn, 'ثواني...', function () { return sb.from('profiles').update({ display_name: v }).eq('id', S.user.id); })
        .then(function (res) {
          if (res.error) return box.appendChild(msgBox('err', arErr(res.error)));
          return refreshSpace().then(function () { toast('اتحفظ ✓'); settingsScreen(); });
        }).catch(function (err) { box.appendChild(msgBox('err', arErr(err))); });
    } }, h('div', { class: 'field' }, h('label', { for: 'dn' }, 'اسمك'), nameInput), saveBtn);

    var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    var standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
    var installNode = null;
    if (!standalone) {
      if (S.installPrompt) {
        installNode = h('button', { class: 'btn gold', type: 'button', onclick: function () {
          S.installPrompt.prompt(); S.installPrompt = null; settingsScreen();
        } }, 'ثبّت التطبيق على موبايلك');
      } else if (isIOS) {
        installNode = msgBox('info', 'علشان تثبته على الآيفون: من Safari دوس زرار المشاركة ثم "إضافة إلى الشاشة الرئيسية".');
      }
    }

    mount(h('div', { class: 'screen' },
      h('div', { class: 'topbar' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'رجوع', onclick: function () { renderForSpace(); } }, icon('back')),
        h('div', { class: 'title' }, 'الإعدادات')),
      h('div', { class: 'card' }, h('h3', {}, 'حسابي'), box, form,
        h('div', { class: 'kv', style: 'margin-top:12px' }, h('span', {}, 'الإيميل'), h('span', { class: 'ltr' }, S.user.email || ''))),
      c ? h('div', { class: 'card' }, h('h3', {}, 'مساحتنا'),
        h('div', { class: 'kv' }, h('span', {}, 'الاسم'), h('span', {}, c.name)),
        h('div', { class: 'kv' }, h('span', {}, 'الحالة'), h('span', {}, S.space.state === 'active' ? 'متصلين ❤️' : 'مستنيين الشريك')),
        h('button', { class: 'btn ghost', type: 'button', style: 'margin-top:12px', onclick: askLeave }, 'فصل الحسابات / مغادرة المساحة')) : null,
      installNode ? h('div', { class: 'card' }, installNode) : null,
      pushCard(),
      h('button', { class: 'btn ghost', type: 'button', onclick: logout }, 'تسجيل الخروج')));
  }


  // ----- الإشعارات (المرحلة 6) -----
  function pushSupported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function b64ToU8(b64) {
    var pad = '='.repeat((4 - b64.length % 4) % 4);
    var raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function currentSub() {
    return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); });
  }
  function enablePush() {
    if (!cfg.VAPID_PUBLIC_KEY) return Promise.reject(new Error('no_vapid'));
    return Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') throw new Error('permission_' + perm);
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (sub) {
        return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(cfg.VAPID_PUBLIC_KEY) });
      });
    }).then(function (sub) {
      var j = sub.toJSON();
      return sb.rpc('save_push_subscription', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_ua: navigator.userAgent });
    }).then(function (res) {
      if (res.error) throw res.error;
      if (!res.data || !res.data.ok) throw new Error('save_failed');
    });
  }
  function disablePush() {
    return currentSub().then(function (sub) {
      if (!sub) return;
      var ep = sub.endpoint;
      return sb.rpc('remove_push_subscription', { p_endpoint: ep }).then(function () { return sub.unsubscribe(); });
    });
  }

  function pushCard() {
    var box = h('div', {});
    var card = h('div', { class: 'card' }, h('h3', {}, 'الإشعارات'), box);
    var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone;

    function note(kind, text) { clearNode(box); box.appendChild(msgBox(kind, text)); }
    function render(on) {
      clearNode(box);
      box.appendChild(h('p', { class: 'muted small' }, on ? 'الإشعارات شغالة على الجهاز ده ✅' : 'هتوصلك إشعارات لما شريكك يبعت رسالة أو يجاوب أو يضيف ذكرى، ولما تتفتح رسالة أو يجي ميعاد حدث.'));
      var err = h('div', {});
      var btn = h('button', { class: 'btn ' + (on ? 'ghost' : 'primary'), type: 'button', onclick: function () {
        clearNode(err);
        busy(btn, 'ثواني...', function () { return on ? disablePush() : enablePush(); }).then(function () {
          if (on) { toast('اتقفلت الإشعارات'); } else { toast('اتفعلت ✓'); }
          return refresh();
        }).catch(function (e) {
          var m = String((e && e.message) || '');
          err.appendChild(msgBox('err', /permission_/.test(m) ? 'الإذن اترفض. فعّله من إعدادات الموبايل أو المتصفح للتطبيق ده وجرّب تاني.' :
            (m === 'no_vapid' ? 'مفتاح الإشعارات مش موجود في config.js' : 'معرفناش نفعّل الإشعارات: ' + arErr(e))));
        });
      } }, on ? 'قفل الإشعارات' : 'فعّل الإشعارات');
      box.appendChild(btn);
      if (on) {
        var tb = h('button', { class: 'btn text', type: 'button', onclick: function () {
          clearNode(err);
          busy(tb, 'بنبعت...', function () { return sb.functions.invoke('notify', { body: { type: 'test' } }); }).then(function (r) {
            if (r && r.error) throw r.error;
            if (r && r.data && r.data.sent) toast('اتبعت ✓ — استنى ثواني'); else err.appendChild(msgBox('err', 'السيرفر ما لقاش جهاز يبعتله. جرّب تقفل الإشعارات وتفعّلها تاني.'));
          }).catch(function (e) { err.appendChild(msgBox('err', 'مقدرناش نبعت إشعار تجريبي (تأكد إن دالة notify متنشرة): ' + arErr(e))); });
        } }, 'جرّب إشعار على الجهاز ده');
        box.appendChild(tb);
      }
      box.appendChild(err);
    }
    function refresh() {
      if (!pushSupported()) {
        return note('info', isIOS && !standalone
          ? 'على الآيفون الإشعارات بتشتغل بس لو ضفت التطبيق للشاشة الرئيسية (Safari ← مشاركة ← إضافة إلى الشاشة الرئيسية)، وبعدين تفتحه من الأيقونة وتفعّلها من هنا.'
          : 'المتصفح ده مش بيدعم الإشعارات.');
      }
      if (Notification.permission === 'denied') return note('err', 'الإشعارات متقفلة للتطبيق ده من إعدادات الجهاز. فعّلها من هناك وارجع.');
      return currentSub().then(function (sub) { render(!!sub && Notification.permission === 'granted'); },
        function () { note('err', 'مقدرناش نقرأ حالة الإشعارات.'); });
    }
    box.appendChild(loadingNode());
    Promise.resolve().then(refresh);
    return card;
  }

  function askLeave() {
    confirmModal({
      title: 'متأكد إنك عايز تفصل الحسابات؟',
      text: 'المساحة هتتقفل وهيتفصل الحسابين عن بعض. بياناتكم القديمة مش هتتحذف وهتفضل محفوظة. بعد كده تقدر تبدأ مساحة جديدة أو تنضم لواحدة.',
      ok: 'أيوه، افصل', cancel: 'لأ، ارجع', danger: true
    }).then(function (yes) {
      if (!yes) return;
      return sb.rpc('leave_couple').then(function (res) {
        if (res.error || !(res.data && res.data.ok)) return toast('معرفناش نفصل الحسابات، جرّب تاني', true);
        S.tab = 'home'; S.today = null; S.dash = null; S.editing = false;
        return refreshSpace().then(renderForSpace);
      });
    }).catch(function (e) { toast(arErr(e), true); });
  }

  function logout() {
    sb.auth.signOut().catch(function () {});
  }

  // ---------------------------------------------------------------
  // التوجيه
  // ---------------------------------------------------------------
  function refreshSpace() {
    return sb.rpc('my_space').then(function (res) {
      if (res.error) throw res.error;
      S.space = res.data;
    });
  }

  function renderForSpace() {
    var st = S.space && S.space.state;
    if (st === 'active') startPresence(); else stopPresence();
    if (st === 'waiting') waitingScreen();
    else if (st === 'active') homeScreen();
    else setupScreen();
  }

  function route() {
    if (S.recovery) return recoveryScreen();
    if (!S.user) return showAuthEntry();
    return refreshSpace().then(renderForSpace).catch(errorScreen);
  }

  function handleAuth(event, session) {
    if (event === 'PASSWORD_RECOVERY') { S.recovery = true; S.user = session ? session.user : null; return recoveryScreen(); }
    if (event === 'SIGNED_OUT') { stopPresence(); S.user = null; S.space = null; S.today = null; S.dash = null; S.editing = false; S.recovery = false; return showAuthEntry(); }
    if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') {
      var uid = session && session.user ? session.user.id : null;
      if (event === 'SIGNED_IN' && uid && S.user && S.user.id === uid && !S.recovery) { S.user = session.user; return; } // رجوع للتاب، مش دخول جديد
      S.user = session ? session.user : null;
      if (S.recovery && S.user) return recoveryScreen();
      return route();
    }
  }

  // ---------------------------------------------------------------
  // تشغيل
  // ---------------------------------------------------------------
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); S.installPrompt = e; });

  function syncOnline() { document.getElementById('offline').hidden = navigator.onLine; }
  window.addEventListener('online', syncOnline);
  window.addEventListener('offline', syncOnline);
  syncOnline();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }

  function start() {
    splashScreen();
    sb.auth.onAuthStateChange(function (event, session) {
      // مهم: منعملش نداء Supabase جوه الـ callback مباشرة (بيعمل deadlock)، فبنأجّله
      setTimeout(function () { splashDone.then(function () { handleAuth(event, session); }); }, 0);
    });
    // لو التطبيق فضل مفتوح لحد يوم جديد (أو رجعت له بعد فترة)، نحدّث سؤال اليوم
    function onResume() {
      if (document.hidden || !S.user || !S.space || S.space.state !== 'active') return;
      if (!document.querySelector('.bottom-nav')) { // إنت في شاشة فرعية: منقطعش عليك، بس نخلّي السؤال القديم يتجدد بعدين
        if (S.today && !todayFresh()) S.today = null;
        return;
      }
      if (S.editing || isTyping()) return;
      var before = JSON.stringify(S.today);
      loadToday().then(function () {
        if (JSON.stringify(S.today) !== before && (S.tab === 'home' || S.tab === 'journey') && !S.editing && !isTyping()) homeScreen();
      }).catch(function () {});
    }
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('focus', onResume);
    // لو عدّت نص الليل والتطبيق مفتوح، نجيب سؤال اليوم الجديد
    setInterval(function () { if (!document.hidden && S.today && !todayFresh()) onResume(); }, 60000);
  }

  if (!configured) {
    setupMissingScreen('config');
  } else {
    ensureLib().then(function (ok) {
      if (!ok || !initClient()) return setupMissingScreen('lib');
      start();
    });
  }
})();
