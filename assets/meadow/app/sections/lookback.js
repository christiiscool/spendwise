/* Look back (screen id: lookback). Last year, written as a letter you can edit in place:
   the word, the line, the best moments, what it taught you, one thing to stop, what to carry forward.
   Storage: "s_lookback" = { word, line, best: [], learned: [], stop, carry, sign } (copied from look_back
   in the planner file the first time, plus any notes saved under the old "lookback" key). */
(function () {
  var esc = C.esc, I = Icons.get, A = App;
  var T = A.T, on = A.on;
  var focusNext = null;

  function th() { return A.P.theme; }
  function lb(P) {
    var o = C.store.obj('s_lookback');
    if (!o.init) {
      var src = P.look_back || {}, old = C.store.state.lookback || {};
      o.word = src.word || ''; o.line = src.line || '';
      o.best = (src.best || []).slice(); o.learned = (src.learned || []).slice();
      String(old.best || '').split('\n').forEach(function (x) { if (x.trim()) o.best.push(x.trim()); });
      String(old.learned || '').split('\n').forEach(function (x) { if (x.trim()) o.learned.push(x.trim()); });
      o.stop = src.stop || ''; o.carry = old.carry || ''; o.sign = P.name && P.name !== 'friend' ? P.name : '';
      o.init = 1;
    }
    o.best = o.best || []; o.learned = o.learned || [];
    return o;
  }
  function ed(key, val, ph, tag, cls, extra) {
    tag = tag || 'p';
    return '<' + tag + ' class="lb-ed ' + (cls || '') + '" contenteditable="plaintext-only" role="textbox" spellcheck="true" data-live="lookEdit" data-lb="' + key + '"' + (extra || '') + ' data-ph="' + esc(ph) + '" aria-label="' + esc(ph) + '">' + esc(val || '') + '</' + tag + '>';
  }
  function list(o, key, ph, addLabel) {
    var items = o[key];
    return '<ol class="lb-list lb-list-' + key + '">' + items.map(function (x, i) {
      return '<li style="--n:' + i + '"><span class="lb-mark" aria-hidden="true">' + mark(key, i) + '</span>' + ed(key, x, ph, 'span', 'lb-item', ' data-i="' + i + '"') +
        '<button class="lb-x" data-act="lookRemove" data-k="' + key + '" data-i="' + i + '" aria-label="Remove this line">' + I('close') + '</button></li>';
    }).join('') + '</ol><button class="lb-add" data-act="lookAdd" data-k="' + key + '">' + I('plus') + '<span>' + addLabel + '</span></button>';
  }
  function mark(key, i) {
    var t = th();
    if (t === 'summit') return key === 'best' ? '<svg viewBox="0 0 24 24"><path d="M12 2.5c-4 0-7 3-7 6.8 0 5 7 12.2 7 12.2s7-7.2 7-12.2c0-3.8-3-6.8-7-6.8z"/><text x="12" y="12.6" text-anchor="middle">' + (i + 1) + '</text></svg>' : '<svg viewBox="0 0 24 24"><path d="M4 18L12 5l8 13z"/></svg>';
    if (t === 'blush') return key === 'best' ? '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-9.6C5 7.6 7 6 9 6c1.4 0 2.4.8 3 1.8.6-1 1.6-1.8 3-1.8 2 0 4 1.6 4 4.4C19 15.6 12 20 12 20z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M6 12.5c3-.4 8-.6 12 0"/></svg>';
    return key === 'best' ? '<svg viewBox="0 0 24 24">' + [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cx="12" cy="7.4" rx="3.3" ry="4.4" transform="rotate(' + a + ' 12 12)"/>'; }).join('') + '<circle cx="12" cy="12" r="2.6" class="c"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M12 20c0-6 2-10 7-13-1 6-3 10-7 13zM12 20c0-5-2-8-6-10 0 5 2 8 6 10z"/></svg>';
  }
  function stamp(prev) {
    var t = th();
    if (t === 'summit') return '<svg class="lb-stamp" viewBox="0 0 96 110" aria-hidden="true"><rect x="3" y="3" width="90" height="104" rx="3" fill="#EDE4D1" stroke="#1F2A36" stroke-width="1.2" stroke-dasharray="3 3"/><rect x="10" y="10" width="76" height="70" fill="#22344A"/><circle cx="66" cy="26" r="6" fill="#EDE4D1" opacity=".85"/><path d="M10 80V62l18-18 12 10 18-22 28 30v18z" fill="#3E5670"/><path d="M40 32l-6 8 4-1 2 3 3-4 3 2z" fill="#EDE5D6"/><path d="M10 80V70l26-10 22 8 28-8v20z" fill="#2B4A3E"/><text x="48" y="97" text-anchor="middle" class="lb-st-t">' + prev + '</text></svg>';
    if (t === 'blush') return '<svg class="lb-stamp" viewBox="0 0 96 110" aria-hidden="true"><rect x="3" y="3" width="90" height="104" rx="2" fill="#FFF6F5" stroke="#8E4459" stroke-width="1.1" stroke-dasharray="2.4 3"/><rect x="11" y="11" width="74" height="70" fill="#F9DDE3"/><g fill="none" stroke="#8E4459" stroke-width="1.3" stroke-linecap="round"><path d="M48 74c0-14 2-26 8-36"/><path d="M50 56c-8-2-12 2-14 8 6 0 10-2 14-8zM54 46c0-8 6-12 12-12-2 6-6 10-12 12z" fill="#F2CBD4"/><circle cx="58" cy="30" r="7" fill="#E7A1B3"/><circle cx="58" cy="30" r="2.6" fill="#FFF6F5"/></g><text x="48" y="98" text-anchor="middle" class="lb-st-t">' + prev + '</text></svg>';
    return '<svg class="lb-stamp" viewBox="0 0 96 110" aria-hidden="true"><rect x="3" y="3" width="90" height="104" rx="4" fill="#FFFFFF" stroke="#D9D2C4" stroke-width="1.2" stroke-dasharray="3 3"/><rect x="10" y="10" width="76" height="70" rx="2" fill="#F6E4EA"/><circle cx="62" cy="30" r="10" fill="#FAD98B"/><path d="M10 64c14-8 30-8 44-2s22 4 32-2v20H10z" fill="#BCD8AE"/><path d="M10 72c18-6 36-4 50 0s18 2 26-2v10H10z" fill="#9CC48D"/><text x="48" y="98" text-anchor="middle" class="lb-st-t">' + prev + '</text></svg>';
  }
  function sideArt(o) {
    var t = th(), n = o.best.length;
    if (t === 'summit') {
      var pts = [];
      for (var i = 0; i < n; i++) { var f = n > 1 ? i / (n - 1) : .5; pts.push([30 + f * 200, 150 - f * 100 + Math.sin(f * 7) * 14]); }
      return '<svg class="lb-map" viewBox="0 0 260 190" aria-hidden="true"><rect width="260" height="190" rx="14" fill="#EDE4D1"/>' +
        '<g fill="none" stroke="rgba(31,42,54,.13)" stroke-width="1"><path d="M-10 150c50-30 90-10 130-40s80-60 150-50"/><path d="M-10 168c60-30 100-6 150-36s80-50 130-40"/><path d="M-10 132c40-30 80-16 120-46s70-60 160-60"/><ellipse cx="200" cy="56" rx="26" ry="16"/><ellipse cx="200" cy="56" rx="14" ry="8"/><ellipse cx="70" cy="70" rx="30" ry="14"/></g>' +
        (n > 1 ? '<path d="M' + pts.map(function (p) { return p[0].toFixed(0) + ' ' + p[1].toFixed(0); }).join(' L') + '" fill="none" stroke="#E07A3F" stroke-width="2" stroke-dasharray="5 5" stroke-linecap="round"/>' : '') +
        pts.map(function (p, i) { return '<g class="lb-pin" style="--n:' + i + '" transform="translate(' + p[0].toFixed(0) + ' ' + (p[1] - 2).toFixed(0) + ')"><path d="M0 0c-6-7-9-11-9-15a9 9 0 0 1 18 0c0 4-3 8-9 15z" fill="#1F2A36"/><text y="-12" text-anchor="middle" fill="#EDE4D1" font-size="9" font-family="DM Mono, monospace">' + (i + 1) + '</text></g>'; }).join('') +
        '<g transform="translate(30 28)"><circle r="12" fill="none" stroke="#1F2A36" stroke-width="1"/><path d="M0 -9l3 9h-6z" fill="#E07A3F"/><text y="-15" text-anchor="middle" font-size="8" fill="#1F2A36" font-family="DM Mono, monospace">N</text></g>' +
        '<text x="14" y="180" font-size="9" fill="#5A6470" font-family="DM Mono, monospace" letter-spacing=".5">ROUTE ' + (A.P.year - 1) + ' · ' + o.best.length + ' WAYPOINTS</text></svg>';
    }
    if (t === 'blush') return '<svg class="lb-env" viewBox="0 0 260 170" aria-hidden="true" fill="none" stroke="#8E4459" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">' +
      '<g transform="rotate(-4 130 90)"><rect x="40" y="40" width="180" height="116" rx="3" fill="#FFFCF8"/><path d="M40 44l90 64 90-64"/><path d="M40 156l66-52M220 156l-66-52" opacity=".45"/></g>' +
      '<g class="lb-ribbon"><path d="M60 26c20 14 40 16 60 6" stroke-width="1.6"/><path d="M110 30c-6 10-4 20 4 28M110 30c8 8 18 10 26 6"/></g>' +
      '<g transform="translate(176 120)" class="lb-wax"><circle r="20" fill="#8E2F4C" stroke="none"/><circle r="15" stroke="#B85372" stroke-width="1.3"/><text y="5" text-anchor="middle" fill="#F2CBD4" stroke="none" font-family="Allura, cursive" font-size="17">' + esc((o.sign || 'me').slice(0, 1)) + '</text></g></svg>';
    return '<svg class="lb-env" viewBox="0 0 260 170" aria-hidden="true"><defs><linearGradient id="lbEnv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F3EEE4"/></linearGradient></defs>' +
      '<g class="lb-peek"><rect x="62" y="24" width="136" height="96" rx="6" fill="#FFFDF8" stroke="#E6DED0"/><path d="M78 46h80M78 60h100M78 74h70" stroke="#C9D3C4" stroke-width="3" stroke-linecap="round"/></g>' +
      '<path d="M36 70h188v86a8 8 0 0 1-8 8H44a8 8 0 0 1-8-8z" fill="url(#lbEnv)" stroke="#E2D9C9"/><path d="M36 74l94 56 94-56" fill="#F7F2E8" stroke="#E2D9C9"/>' +
      [[46, 150, '#F29EB2'], [62, 158, '#F2C46A'], [206, 152, '#B9A3E6'], [222, 158, '#F29EB2']].map(function (f) { return '<g transform="translate(' + f[0] + ' ' + f[1] + ')"><path d="M0 0v12" stroke="#6E9C72" stroke-width="1.5"/>' + [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cy="-3.4" rx="2.6" ry="3.6" transform="rotate(' + a + ')" fill="' + f[2] + '"/>'; }).join('') + '<circle r="1.8" fill="#FFF3C8"/></g>'; }).join('') + '</svg>';
  }

  A.screen('lookback', { nav: 'Look back', title: 'Look back', icon: 'clock', group: 'plan', rank: 1, when: on('look_back'), render: function (P) {
    var o = lb(P), prev = P.year - 1, b = th() === 'blush';
    var top = '<div class="lb-top"><div><p class="lb-kicker">' + (b ? 'a letter to ' + prev : 'A letter to ' + prev) + '</p><p class="lb-date">Written ' + C.short(C.today()) + ' ' + C.today().getFullYear() + '</p></div>' + stamp(prev) + '</div>';
    var partA = top + '<p class="lb-dear">Dear ' + prev + ',</p>' +
      '<p class="lb-para">If I had to sum you up in one word, it would be</p>' + ed('word', o.word, 'one word', 'p', 'lb-word') +
      ed('line', o.line, 'And in a line, the way you felt...', 'p', 'lb-line') +
      '<h3 class="lb-h">The moments I want to keep</h3>' + list(o, 'best', 'A moment worth keeping', 'Add a moment');
    var partB = '<h3 class="lb-h">What you taught me</h3>' + list(o, 'learned', 'Something you learned', 'Add a lesson') +
      '<h3 class="lb-h">One thing I am leaving with you</h3><div class="lb-stop-w">' + ed('stop', o.stop, 'A habit, a worry, a way of doing things you are done with', 'p', 'lb-stop') + '</div>' +
      '<h3 class="lb-h">What I am carrying into ' + P.year + '</h3>' + ed('carry', o.carry, 'What do you want more of this year?', 'p', 'lb-carry') +
      '<div class="lb-sign"><p>' + (b ? 'with love,' : 'With love,') + '</p>' + ed('sign', o.sign, 'your name', 'p', 'lb-sig') + '</div>';
    var tools = '<div class="lb-side">' + sideArt(o) + '<p class="lb-tip">Tap any line in the letter to change it. It saves by itself, and pressing Enter in a list starts a new line.</p>' +
      '<div class="lb-btns"><button class="btn btn-soft" data-act="lookCopy">' + copyIcon() + 'Copy the letter</button>' +
      '<a class="btn btn-quiet" href="#/goals">Next, plan ' + P.year + ' ' + I('right') + '</a>' +
      (P.look_back ? '<button class="btn btn-quiet lb-reset" data-act="lookReset"><span>Go back to the first draft</span></button>' : '') + '</div></div>';
    var sub = 'A few minutes with ' + prev + ' makes ' + P.year + ' easier to plan.';
    var cards = b ? [
      { span: 12, leaf: 'L', cls: 'lb-letter lb-a', body: partA },
      { span: 12, leaf: 'R', cls: 'lb-letter lb-b', body: partB },
      { span: 12, leaf: 'R', cls: 'lb-tools', body: tools }
    ] : [
      { span: 8, cls: 'lb-letter', body: '<div class="lb-paper">' + partA + partB + '</div>' },
      { span: 4, cls: 'lb-tools', body: tools }
    ];
    return A.page({ title: T('Before you plan, look back'), sub: sub, cards: cards });
  }, after: function (main) {
    bindKeys();
    if (focusNext) {
      var el = main.querySelector('[data-lb="' + focusNext.k + '"][data-i="' + focusNext.i + '"]'); focusNext = null;
      if (el) { el.focus(); placeEnd(el); }
    }
  } });

  function copyIcon() { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>'; }
  function placeEnd(el) { var r = document.createRange(); r.selectNodeContents(el); r.collapse(false); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  function flash(el) { var c = el.closest('.lb-letter'); if (!c) return; c.classList.add('lb-saved'); clearTimeout(c._t); c._t = setTimeout(function () { c.classList.remove('lb-saved'); }, 1200); }

  A.act.lookEdit = function (el) {
    var o = lb(A.P), k = el.getAttribute('data-lb'), v = el.innerText.replace(/\n+$/, '');
    if (el.hasAttribute('data-i')) o[k][+el.getAttribute('data-i')] = v.replace(/\n/g, ' ');
    else o[k] = k === 'word' || k === 'sign' ? v.replace(/\n/g, ' ') : v;
    A.save(); flash(el);
  };
  A.act.lookAdd = function (el, e, after) {
    var o = lb(A.P), k = el.getAttribute('data-k'), at = after == null ? o[k].length : after + 1;
    o[k].splice(at, 0, ''); A.save(); focusNext = { k: k, i: at }; A.render();
  };
  A.act.lookRemove = function (el) {
    var o = lb(A.P), k = el.getAttribute('data-k'), i = +el.getAttribute('data-i'), li = el.closest('li');
    var go = function () { o[k].splice(i, 1); A.save(); if (o[k].length && i > 0) focusNext = { k: k, i: i - 1 }; A.render(); };
    if (li && !matchMedia('(prefers-reduced-motion: reduce)').matches) { li.classList.add('out'); setTimeout(go, 220); } else go();
  };
  A.act.lookCopy = function () {
    var P = A.P, o = lb(P), prev = P.year - 1, L = [];
    L.push('Dear ' + prev + ',', '', 'If I had to sum you up in one word, it would be: ' + (o.word || '...'));
    if (o.line) L.push(o.line);
    L.push('', 'The moments I want to keep:'); o.best.filter(Boolean).forEach(function (x) { L.push('- ' + x); });
    L.push('', 'What you taught me:'); o.learned.filter(Boolean).forEach(function (x) { L.push('- ' + x); });
    if (o.stop) L.push('', 'One thing I am leaving with you: ' + o.stop);
    if (o.carry) L.push('', 'What I am carrying into ' + P.year + ': ' + o.carry);
    L.push('', 'With love,', o.sign || '');
    var txt = L.join('\n');
    function fallback() { var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } ta.remove(); A.toast('Letter copied. Paste it anywhere you like.'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { A.toast('Letter copied. Paste it anywhere you like.'); }, fallback); else fallback();
  };
  A.act.lookReset = function (el) {
    if (!el.classList.contains('sure')) {
      el.classList.add('sure'); el.querySelector('span').textContent = 'Tap again to undo your changes';
      setTimeout(function () { if (el.isConnected) { el.classList.remove('sure'); el.querySelector('span').textContent = 'Go back to the first draft'; } }, 3500);
      return;
    }
    C.store.state.s_lookback = {}; if (C.store.state.lookback) C.store.state.lookback = {};
    lb(A.P); A.save(); A.render(); A.toast('Back to the first draft');
  };
  var bound = false;
  function bindKeys() {
    if (bound) return; bound = true;
    document.addEventListener('keydown', function (e) {
      var el = e.target; if (!el.classList || !el.classList.contains('lb-ed')) return;
      var k = el.getAttribute('data-lb');
      if (e.key === 'Enter' && !e.shiftKey) {
        if (el.hasAttribute('data-i')) { e.preventDefault(); A.act.lookAdd(el.closest('li').querySelector('.lb-x'), e, +el.getAttribute('data-i')); }
        else if (k === 'word' || k === 'sign' || k === 'line') { e.preventDefault(); el.blur(); }
      }
      if (e.key === 'Backspace' && el.hasAttribute('data-i') && !el.innerText.trim()) { e.preventDefault(); A.act.lookRemove(el.closest('li').querySelector('.lb-x')); }
    });
    // a list line left empty is tidied away when you leave it
    document.addEventListener('focusout', function (e) {
      var el = e.target; if (!el.classList || !el.classList.contains('lb-ed') || !el.hasAttribute('data-i')) return;
      setTimeout(function () {
        if (!el.isConnected || el.innerText.trim() || document.activeElement === el) return;
        var o = lb(A.P), k = el.getAttribute('data-lb'), i = +el.getAttribute('data-i');
        if (o[k][i] === '' || o[k][i] == null) { o[k].splice(i, 1); A.save(); A.render(); }
      }, 120);
    });
    document.addEventListener('paste', function (e) {
      var el = e.target.closest && e.target.closest('.lb-ed'); if (!el) return;
      e.preventDefault(); var t = (e.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, el.hasAttribute('data-i') ? t.replace(/\n+/g, ' ') : t);
    });
  }
})();
