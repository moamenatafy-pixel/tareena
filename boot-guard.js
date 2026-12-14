/* طريقنا — كاشف أعطال: لو التطبيق وقع أو وقف عند شاشة البداية، بيظهر السبب على الشاشة بدل صفحة فاضية. */
(function () {
  'use strict';
  var box = null, lines = [];
  function esc(v) { try { return String(v); } catch (e) { return '?'; } }
  function show(msg) {
    if (lines.indexOf(msg) !== -1) return;
    lines.push(msg);
    if (lines.length > 6) lines.shift();
    function draw() {
      if (!document.body) return setTimeout(draw, 100);
      if (!box) {
        box = document.createElement('div');
        box.setAttribute('dir', 'ltr');
        box.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#fff;color:#6E1F2F;border:2px solid #6E1F2F;border-radius:12px;padding:10px;font:12px/1.4 -apple-system,Arial,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35);max-height:45vh;overflow:auto';
        var pre = document.createElement('div'); pre.id = 'tg-pre'; pre.style.whiteSpace = 'pre-wrap'; pre.style.wordBreak = 'break-word';
        var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Reload / تحديث';
        b.style.cssText = 'margin-top:8px;padding:8px 14px;border:0;border-radius:10px;background:#6E1F2F;color:#fff;font:600 13px Arial';
        b.onclick = function () { location.reload(); };
        box.appendChild(pre); box.appendChild(b); document.body.appendChild(box);
      }
      box.firstChild.textContent = 'Taree\'na error — send a screenshot of this box:\n\n' + lines.join('\n\n');
    }
    draw();
  }
  window.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t !== window && (t.src || t.href)) { show('Failed to load: ' + esc(t.src || t.href)); return; }
    show('JS error: ' + esc(e.message) + ' @ ' + esc((e.filename || '').split('/').pop()) + ':' + esc(e.lineno) + ':' + esc(e.colno));
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason;
    show('Promise error: ' + esc(r && r.message ? r.message : r));
  });
  // لو بعد ١٠ ثواني لسه على شاشة البداية، نعرض حالة المكتبات
  setTimeout(function () {
    var a = document.getElementById('app');
    if (!a || !a.firstChild || a.querySelector('.pulse')) {
      show('Stuck on splash after 10s. supabase lib: ' + (!!window.supabase) + ' | config: ' + (!!window.TAREENA_CONFIG) +
        ' | standalone: ' + (!!window.navigator.standalone) + ' | online: ' + navigator.onLine + ' | UA: ' + esc(navigator.userAgent));
    }
  }, 10000);
})();
