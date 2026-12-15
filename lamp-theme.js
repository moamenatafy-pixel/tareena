/*
 * lamp-theme.js — زرار الدارك مود على شكل لمبة بسلك
 * اسحب السلك لتحت وسيبه: اللمبة بتطفي/تنور والدارك مود بيشتغل/يقف.
 * ملف واحد مستقل: بيحط الـ CSS والـ SVG بنفسه ومفيش مكتبات.
 *
 * الاستخدام:  <script src="lamp-theme.js"></script> (في الـ head عشان مفيش وميض)
 * اختياري:    data-side="left" | data-offset="64" (بالبكسل من الحافة) | data-scale="0.75"
 *             data-light-color / data-dark-color للون شريط الحالة (theme-color)
 *
 * الدارك مود بيتطبق عن طريق:  <html data-theme="dark" class="dark">
 * واللون بيتحفظ في localStorage باسم 'tareena-theme'.
 * API:  LampTheme.get() / .set('dark'|'light') / .toggle()
 *       والحدث:  window.addEventListener('themechange', e => e.detail.theme)
 */
(function () {
  'use strict';
  if (window.LampTheme) return;

  var KEY = 'tareena-theme';
  var scriptEl = document.currentScript;
  function attr(n, d) { var v = scriptEl && scriptEl.getAttribute(n); return v == null || v === '' ? d : v; }
  var side = attr('data-side', 'right') === 'left' ? 'left' : 'right';
  var offset = parseFloat(attr('data-offset', '10')) || 0;
  var scale = parseFloat(attr('data-scale', '1')) || 1;
  var LIGHT_COLOR = attr('data-light-color', '#ffffff');
  var DARK_COLOR = attr('data-dark-color', '#0f1115');

  /* ---------- الثيم ---------- */
  function readSaved() {
    try { var v = localStorage.getItem(KEY); if (v === 'dark' || v === 'light') return v; } catch (e) {}
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  var theme = readSaved();

  function applyTheme(t, animate) {
    theme = t;
    var root = document.documentElement;
    if (animate) {
      root.classList.add('lt-anim');
      clearTimeout(applyTheme._t);
      applyTheme._t = setTimeout(function () { root.classList.remove('lt-anim'); }, 700);
    }
    root.setAttribute('data-theme', t);
    root.classList.toggle('dark', t === 'dark');
    root.style.colorScheme = t;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    meta.content = t === 'dark' ? DARK_COLOR : LIGHT_COLOR;
    try { localStorage.setItem(KEY, t); } catch (e) {}
    if (svg) svg.classList.toggle('lt-on', t === 'light'); // اللمبة منورة = لايت مود
    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: t } }));
  }

  /* ---------- الستايل ---------- */
  var css = [
    'html.lt-anim, html.lt-anim *{transition:background-color .55s ease,color .55s ease,border-color .55s ease,box-shadow .55s ease,fill .55s ease !important}',
    '#lt-wrap{position:fixed;top:env(safe-area-inset-top,0px);' + side + ':' + offset + 'px;width:' + (140 * scale) + 'px;height:' + (330 * scale) + 'px;z-index:99999;pointer-events:none;direction:ltr;-webkit-tap-highlight-color:transparent}',
    '#lt-wrap svg{width:' + (140 * scale) + 'px;height:' + (330 * scale) + 'px;overflow:visible;display:block}',
    '#lt-wrap .lt-wire{stroke:#8a8f98;stroke-width:2}',
    '#lt-wrap .lt-shade{fill:#2f6f6a;transition:fill .5s}',
    '#lt-wrap .lt-shade-hi{fill:#fff;opacity:.16}',
    '#lt-wrap .lt-socket{fill:#555b64}',
    '#lt-wrap .lt-bulb{fill:#5b606b;transition:fill .35s}',
    '#lt-wrap .lt-glow{opacity:0;transition:opacity .45s}',
    '#lt-wrap .lt-rope{fill:none;stroke:#c9b27a;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
    '#lt-wrap .lt-bead{fill:#e6c35c;stroke:#a88a2e;stroke-width:1.2}',
    '#lt-wrap .lt-hit{fill:transparent;pointer-events:all;cursor:grab;touch-action:none}',
    '#lt-wrap .lt-hit:active{cursor:grabbing}',
    '#lt-wrap.lt-drag .lt-hit{cursor:grabbing}',
    '#lt-wrap.lt-on .lt-bulb, #lt-wrap .lt-on-flag{}',
    '#lt-wrap svg.lt-on .lt-bulb{fill:#ffd95a}',
    '#lt-wrap svg.lt-on .lt-glow{opacity:1}',
    '@media (prefers-reduced-motion: reduce){html.lt-anim, html.lt-anim *{transition:none !important}}'
  ].join('\n');

  /* ---------- الرسمة ---------- */
  var W = 140, H = 330;
  var AX = 100, AY = 81;      // نقطة تعليق السلك على حرف الأباجورة
  var N = 12, L = 112, SEG = L / N;
  var REST_Y = AY + L;        // مكان المقبض وهو مدلّي
  var MAX_PULL = 58;          // أقصى شدّ لتحت
  var TRIGGER = 20;           // لو اتشدّ أكتر من كده وسيبته → يشغّل

  var svg, wrap, ropeEl, beadEl, hitEl;
  var xs = [], ys = [], pxs = [], pys = [];
  var dragging = false, dragId = null, target = { x: AX, y: REST_Y }, moved = 0, downY = 0;
  var rafId = 0, last = 0, acc = 0, calm = 0;

  function initRope() {
    for (var i = 0; i <= N; i++) { xs[i] = AX; ys[i] = AY + i * SEG; pxs[i] = xs[i]; pys[i] = ys[i]; }
  }

  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    wrap = document.createElement('div'); wrap.id = 'lt-wrap';
    wrap.setAttribute('role', 'switch');
    wrap.setAttribute('aria-label', 'تبديل الوضع الليلي');
    wrap.innerHTML =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs><radialGradient id="lt-g"><stop offset="0" stop-color="#ffe7a0" stop-opacity=".95"/>' +
      '<stop offset=".5" stop-color="#ffe7a0" stop-opacity=".35"/><stop offset="1" stop-color="#ffe7a0" stop-opacity="0"/></radialGradient></defs>' +
      '<line class="lt-wire" x1="70" y1="-10" x2="70" y2="40"/>' +
      '<circle class="lt-glow" cx="70" cy="96" r="70" fill="url(#lt-g)"/>' +
      '<rect class="lt-socket" x="62" y="70" width="16" height="14" rx="3"/>' +
      '<ellipse class="lt-bulb" cx="70" cy="92" rx="13" ry="15"/>' +
      '<path class="lt-shade" d="M20 83 Q20 40 70 38 Q120 40 120 83 Z"/>' +
      '<path class="lt-shade-hi" d="M34 78 Q36 50 66 44 Q44 56 44 78 Z"/>' +
      '<path class="lt-rope" d=""/>' +
      '<g class="lt-bead-g"><rect x="-2" y="-9" width="4" height="9" rx="2" class="lt-bead"/>' +
      '<ellipse class="lt-bead" cx="0" cy="6" rx="6" ry="8"/></g>' +
      '<circle class="lt-hit" r="26" cx="0" cy="0"/>' +
      '</svg>';
    document.body.appendChild(wrap);
    svg = wrap.firstChild;
    ropeEl = svg.querySelector('.lt-rope');
    beadEl = svg.querySelector('.lt-bead-g');
    hitEl = svg.querySelector('.lt-hit');
    svg.classList.toggle('lt-on', theme === 'light');
    wrap.setAttribute('aria-checked', String(theme === 'dark'));
    initRope();
    draw();
    bindEvents();
    // تلميحة صغيرة: السلك يتهز بعد التحميل
    setTimeout(function () { kick(5); }, 900);
  }

  /* ---------- الفيزياء (Verlet) ---------- */
  function kick(v) { pys[N] -= v; pxs[N] -= v * 0.35; wake(); }

  function step() {
    var i, vx, vy;
    for (i = 1; i <= N; i++) {
      vx = (xs[i] - pxs[i]) * 0.987;
      vy = (ys[i] - pys[i]) * 0.987;
      pxs[i] = xs[i]; pys[i] = ys[i];
      xs[i] += vx;
      ys[i] += vy + 0.55;
    }
    if (dragging) { xs[N] = target.x; ys[N] = target.y; pxs[N] = target.x; pys[N] = target.y; }
    for (var it = 0; it < 8; it++) {
      xs[0] = AX; ys[0] = AY;
      for (i = 0; i < N; i++) {
        var dx = xs[i + 1] - xs[i], dy = ys[i + 1] - ys[i];
        var d = Math.sqrt(dx * dx + dy * dy) || 0.0001;
        var diff = (d - SEG) / d * 0.5;
        var ox = dx * diff, oy = dy * diff;
        if (i === 0) { xs[1] -= ox * 2; ys[1] -= oy * 2; }
        else if (i === N - 1 && dragging) { xs[i] += ox * 2; ys[i] += oy * 2; }
        else { xs[i] += ox; ys[i] += oy; xs[i + 1] -= ox; ys[i + 1] -= oy; }
      }
      if (dragging) { xs[N] = target.x; ys[N] = target.y; }
    }
    xs[0] = AX; ys[0] = AY;
  }

  function draw() {
    var d = 'M' + xs[0].toFixed(1) + ' ' + ys[0].toFixed(1);
    for (var i = 1; i <= N; i++) d += ' L' + xs[i].toFixed(1) + ' ' + ys[i].toFixed(1);
    ropeEl.setAttribute('d', d);
    var ang = Math.atan2(xs[N] - xs[N - 1], ys[N] - ys[N - 1]) * -180 / Math.PI;
    var tf = 'translate(' + xs[N].toFixed(1) + ' ' + ys[N].toFixed(1) + ') rotate(' + ang.toFixed(1) + ')';
    beadEl.setAttribute('transform', tf);
    hitEl.setAttribute('cx', xs[N].toFixed(1));
    hitEl.setAttribute('cy', (ys[N] + 4).toFixed(1));
  }

  function loop(t) {
    rafId = requestAnimationFrame(loop);
    if (!last) last = t;
    acc += Math.min(t - last, 50); last = t;
    while (acc >= 16.667) { step(); acc -= 16.667; }
    draw();
    // نوقف الحلقة لما السلك يهدى (توفير بطارية)
    var e = 0;
    for (var i = 1; i <= N; i++) e += Math.abs(xs[i] - pxs[i]) + Math.abs(ys[i] - pys[i]);
    if (!dragging && e < 0.05) { if (++calm > 40) sleep(); } else calm = 0;
  }
  function wake() { calm = 0; if (!rafId) { last = 0; rafId = requestAnimationFrame(loop); } }
  function sleep() { cancelAnimationFrame(rafId); rafId = 0; }

  /* ---------- التفاعل ---------- */
  function toLocal(e) {
    var r = svg.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
  }
  function clampTarget(p) {
    var x = Math.max(AX - 38, Math.min(AX + 38, p.x));
    var y = Math.max(AY + 36, Math.min(REST_Y + MAX_PULL, p.y));
    return { x: x, y: y };
  }

  function bindEvents() {
    hitEl.addEventListener('pointerdown', function (e) {
      dragging = true; dragId = e.pointerId; moved = 0; downY = e.clientY;
      try { hitEl.setPointerCapture(e.pointerId); } catch (_) {}
      wrap.classList.add('lt-drag');
      target = clampTarget(toLocal(e));
      wake(); e.preventDefault();
    });
    hitEl.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== dragId) return;
      moved = Math.max(moved, Math.abs(e.clientY - downY));
      target = clampTarget(toLocal(e));
      e.preventDefault();
    });
    function release(e) {
      if (!dragging || (e && e.pointerId !== dragId)) return;
      dragging = false; wrap.classList.remove('lt-drag');
      var pull = ys[N] - REST_Y;
      var isTap = moved < 5;
      if (e && e.type !== 'pointercancel' && (pull > TRIGGER || isTap)) {
        toggle();
        if (isTap) kick(-7); // الضغطة الخفيفة تدي السلك هزّة لتحت
      }
      wake();
    }
    hitEl.addEventListener('pointerup', release);
    hitEl.addEventListener('pointercancel', release);
    wrap.addEventListener('keydown', function () {});
  }

  function toggle() {
    var next = theme === 'dark' ? 'light' : 'dark';
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch (_) {} }
    applyTheme(next, true);
    wrap.setAttribute('aria-checked', String(next === 'dark'));
    return next;
  }

  /* ---------- تشغيل ---------- */
  applyTheme(theme, false);  // نطبق الثيم المحفوظ بدري عشان مفيش وميض
  window.LampTheme = {
    get: function () { return theme; },
    set: function (t) { applyTheme(t === 'dark' ? 'dark' : 'light', true); },
    toggle: toggle
  };
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();
