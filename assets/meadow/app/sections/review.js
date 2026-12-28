/* Sunday reset (screen id: review). A short guided ritual: a look at the week, one question at a time,
   a feeling for the week, then a small reward and a summary. Past resets are kept below.
   Storage: "s_review" = { weeks: { "<sunday iso>": { a: [answers], r: 1-5, step, done: timestamp } } }.
   Older answers saved under "reviews" are read once and moved in. Questions come from sunday_review. */
(function () {
  var esc = C.esc, I = Icons.get, A = App;
  var FEEL = ['', 'Rough', 'Wobbly', 'Steady', 'Good', 'Lovely'];
  var dir = 'fwd', wantFocus = false, viewKey = null;

  function th() { return A.P.theme; }
  function T(s) { return A.T(s); }
  function rs() {
    var o = C.store.obj('s_review'); o.weeks = o.weeks || {};
    var old = C.store.state.reviews;
    if (old && typeof old === 'object' && !o.migrated) {
      Object.keys(old).forEach(function (k) { if (!o.weeks[k] && Array.isArray(old[k]) && old[k].some(Boolean)) o.weeks[k] = { a: old[k].slice(), r: 0, step: 1 }; });
      o.migrated = 1;
    }
    return o;
  }
  function week(key, create) { var o = rs(); if (!o.weeks[key] && create) o.weeks[key] = { a: [], r: 0, step: 0 }; return o.weeks[key] || { a: [], r: 0, step: 0 }; }
  function sundayOf(d) { return C.addDays(C.weekStart(d), 6); }
  function range(key) { var sun = C.parse(key), mon = C.addDays(sun, -6); return A.range(mon, sun); }

  // ---------- the week in numbers ----------
  function stats(P, key) {
    var sun = C.parse(key), ws = C.addDays(sun, -6), t = C.today(), hd = 0, hp = 0, moods = [], pages = 0, water = 0, wd = 0, best = null, days = [];
    for (var i = 0; i < 7; i++) {
      var d = C.addDays(ws, i), x = d > t ? null : (A.day(C.iso(d)) || {});
      days.push({ d: d, m: x ? x.mood || 0 : -1 });
      if (!x) continue;
      P.habits.forEach(function (h) { if (h.per === 'day') { hp++; if (x.h && x.h[h.id]) hd++; } });
      if (x.mood) { moods.push(x.mood); if (!best || x.mood > best.m) best = { d: d, m: x.mood }; }
      if ((x.j || '').trim()) pages++;
      if (x.water) { water += x.water; wd++; }
    }
    var avg = moods.length ? Math.round(moods.reduce(function (a, b) { return a + b; }, 0) / moods.length) : 0;
    return { habits: hp ? Math.round(hd / hp * 100) : 0, avg: avg, pages: pages, water: wd ? (water / wd).toFixed(1) : 0, best: best, days: days };
  }

  // ---------- drawings ----------
  // the progress path: one stop per question, one for the feeling, and the end of the walk
  function path(n, at) {
    var t = th(), W = 640, H = t === 'summit' ? 92 : 64, pts = [];
    for (var i = 0; i < n; i++) {
      var f = n > 1 ? i / (n - 1) : 0, x = 26 + f * (W - 52), y;
      if (t === 'summit') y = H - 16 - f * (H - 36) - Math.sin(f * Math.PI * 3) * 6;
      else if (t === 'blush') y = H / 2;
      else y = H / 2 + Math.sin(f * Math.PI * 2.2) * 12;
      pts.push([x, y]);
    }
    var d = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L');
    var doneLen = Math.max(0, Math.min(n - 1, at - 1));
    var dDone = 'M' + pts.slice(0, doneLen + 1).map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L');
    var o = '<svg class="rv-path" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
    if (t === 'summit') o += '<path d="M0 ' + H + ' L90 40 L150 62 L260 20 L340 50 L430 14 L520 44 L600 8 L640 30 V' + H + 'Z" class="rv-ridge"/>';
    o += '<path d="' + d + '" class="rv-trail"/>' + (at > 1 ? '<path d="' + dDone + '" class="rv-trail-done"/>' : '');
    pts.forEach(function (p, i) {
      var step = i + 1, done = step < at, cur = step === at, last = i === n - 1, c = done ? ' done' : cur ? ' cur' : '';
      o += '<g class="rv-stop' + c + '" transform="translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')">';
      if (t === 'summit') {
        if (last) o += '<path d="M0 0 V-24" class="rv-pole"/><path d="M0 -24 L16 -19 L0 -14Z" class="rv-flag"/><circle r="4" class="rv-dot"/>';
        else o += '<circle r="14" class="rv-halo"/><path d="M-4 -8h8l2 4v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8z" class="rv-lamp"/><path d="M-3 -11h6" class="rv-pole"/><circle cy="0" r="2.2" class="rv-flame"/>';
      } else if (t === 'blush') {
        if (last) o += '<circle r="12" class="rv-seal"/><path d="M-5 0c0-3 5-4 5 0 0-4 5-3 5 0 0 3-5 6-5 6s-5-3-5-6z" transform="translate(0 -2)" class="rv-heart"/>';
        else o += '<rect x="-9" y="-9" width="18" height="18" rx="2" class="rv-box" transform="rotate(-3)"/><path d="M-5 0l4 4 8-9" class="rv-check"/>';
      } else {
        if (last) o += '<circle r="13" class="rv-sun"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { return '<path d="M0 -17v-5" transform="rotate(' + a + ')" class="rv-ray"/>'; }).join('');
        else o += '<ellipse rx="13" ry="9" class="rv-stone"/><g class="rv-bloom">' + [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cy="-6" rx="3.6" ry="5.4" transform="rotate(' + a + ')"/>'; }).join('') + '<circle r="3" class="rv-heart-c"/></g>';
      }
      o += '</g>';
    });
    return o + '</svg>';
  }
  function scene(kind) {
    var t = th();
    if (t === 'blush') {
      if (kind === 'done') return '<svg class="rv-scene rv-seal-art" viewBox="0 0 220 170" aria-hidden="true"><g class="rv-env"><rect x="30" y="44" width="160" height="104" rx="4" fill="#FFFCF8" stroke="#8E4459" stroke-width="1.4"/><path d="M30 48l80 58 80-58" fill="none" stroke="#8E4459" stroke-width="1.4"/></g>' +
        '<g class="rv-wax" transform="translate(110 104)"><circle r="26" fill="#8E2F4C"/><circle r="20" fill="none" stroke="#B85372" stroke-width="1.6"/><path d="M-9 -2c0-6 9-7 9 0 0-7 9-6 9 0 0 6-9 11-9 11s-9-5-9-11z" fill="#B85372"/></g>' +
        '<g fill="none" stroke="#8E4459" stroke-width="1.3" stroke-linecap="round" class="rv-sprig"><path d="M168 150c10-20 22-34 36-42"/><path d="M182 128c-8-2-12 2-14 8 6 0 10-2 14-8zM192 116c0-8 6-12 12-12-2 6-6 10-12 12z" fill="#F2CBD4"/></g></svg>';
      return '<svg class="rv-scene" viewBox="0 0 220 150" aria-hidden="true" fill="none" stroke="#8E4459" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M40 136h140" opacity=".45"/>' +
        '<path d="M60 92h72v8c0 20-16 34-36 34s-36-14-36-34z" fill="#F9DDE3"/><path d="M132 100c14-2 18 16 2 20"/><path d="M78 80c-4-8 4-12 0-20M96 78c-4-8 4-12 0-20M114 80c-4-8 4-12 0-20" class="rv-steam" opacity=".6"/>' +
        '<rect x="152" y="96" width="16" height="38" rx="2" fill="#FFFCF8"/><path d="M160 96v-6"/><path class="rv-candle" d="M160 88c-5-6 0-12 0-16 0 4 5 10 0 16z" fill="#F2C46A" stroke="#C88A2A"/></svg>';
    }
    if (t === 'summit') {
      var stars = [[24, 20], [60, 34], [96, 14], [150, 26], [188, 12], [204, 40], [120, 44], [40, 52]].map(function (s, i) { return '<circle class="rv-twinkle" style="--i:' + i + '" cx="' + s[0] + '" cy="' + s[1] + '" r="' + (i % 3 ? 1 : 1.6) + '" fill="#EDE5D6"/>'; }).join('');
      var body = '<defs><linearGradient id="rvSk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121B25"/><stop offset="1" stop-color="#2A3C50"/></linearGradient><radialGradient id="rvFire"><stop offset="0" stop-color="#F6B36B" stop-opacity=".8"/><stop offset="1" stop-color="#F6B36B" stop-opacity="0"/></radialGradient></defs>' +
        '<rect width="220" height="150" rx="14" fill="url(#rvSk)"/>' + stars +
        '<path d="M0 110L46 66l26 22 40-50 36 38 22-16 50 44v46H0z" fill="#384E66"/><path d="M112 38l-10 12 7-2 3 5 5-7 5 3z" fill="#EDE5D6" opacity=".85"/>' +
        '<path d="M0 126l40-18 40 10 50-20 50 16 40-8v44H0z" fill="#1F352E"/>';
      if (kind === 'done') body += '<g transform="translate(110 110)"><circle r="34" fill="url(#rvFire)" class="rv-firelight"/><path d="M-14 12l28-6M-14 6l28 6" stroke="#6B4A30" stroke-width="3" stroke-linecap="round"/><path class="rv-fire" d="M0 6c-10-4-8-14-2-20 0 6 4 6 4 2 6 4 8 14-2 18z" fill="#E07A3F"/><path class="rv-fire" d="M0 6c-4-2-3-7 0-10 1 4 3 4 2 1 3 3 2 8-2 9z" fill="#F6C98B"/></g>';
      else body += '<g transform="translate(150 96)"><circle cx="0" cy="8" r="22" fill="url(#rvFire)" class="rv-firelight"/><path d="M-14 24L0 0l14 24z" fill="#C9773F"/><path d="M0 0l-4 24h8z" fill="#F6C98B"/></g>';
      return '<svg class="rv-scene" viewBox="0 0 220 150" aria-hidden="true">' + body + '</svg>';
    }
    var fl = [[34, 120, '#F29EB2'], [58, 128, '#F2C46A'], [168, 124, '#B9A3E6'], [190, 116, '#F29EB2'], [146, 132, '#8DB8E6'], [80, 134, '#F4A27E']];
    if (kind !== 'done') fl = fl.slice(2, 5);
    var flowers = fl.map(function (f, i) {
      return '<g transform="translate(' + f[0] + ' ' + f[1] + ')"><g class="rv-grow" style="--i:' + i + '"><path d="M0 0v12" stroke="#6E9C72" stroke-width="1.6"/>' + [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cy="-3.6" rx="2.6" ry="3.8" transform="rotate(' + a + ')" fill="' + f[2] + '"/>'; }).join('') + '<circle r="2" fill="#FFF3C8"/></g></g>';
    }).join('');
    return '<svg class="rv-scene" viewBox="0 0 220 150" aria-hidden="true"><defs><linearGradient id="rvM' + kind + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (kind === 'done' ? '#FBE3C9' : '#F7E2E8') + '"/><stop offset="1" stop-color="' + (kind === 'done' ? '#F6EEDC' : '#E8EEF6') + '"/></linearGradient></defs>' +
      '<rect width="220" height="150" rx="20" fill="url(#rvM' + kind + ')"/><circle class="rv-rise" cx="110" cy="' + (kind === 'done' ? 70 : 92) + '" r="24" fill="#FAD98B" opacity=".9"/>' +
      '<path d="M0 98c40-16 80-18 120-6s70 10 100-4v62H0z" fill="#CFE2C6"/><path d="M0 116c50-12 100-10 140 0s60 4 80-2v38H0z" fill="#AFD09F"/>' +
      (kind === 'done' ? '' : '<g transform="translate(60 96)"><path d="M0 14h44M5 14v11M39 14v11M2 7h40" stroke="#8A6E52" stroke-width="2.6" stroke-linecap="round"/><path d="M8 7V2M36 7V2" stroke="#8A6E52" stroke-width="2" stroke-linecap="round"/></g>') + flowers + '</svg>';
  }

  // ---------- the ritual ----------
  function ritual(P, key) {
    var w = week(key), Q = P.sunday_review, n = Q.length, step = Math.max(0, Math.min(n + 2, w.step || 0)), st = stats(P, key), isCur = key === C.iso(sundayOf(C.today()));
    var o = '<div class="rv-ritual rv-' + dir + '">';
    if (step > 0 && step <= n + 1) o += '<div class="rv-prog"><span class="rv-step-l">' + (step <= n ? 'Question ' + step + ' of ' + n : 'Last one') + '</span>' + path(n + 2, step) + '</div>';
    o += '<div class="rv-stage" data-step="' + step + '">';
    if (step === 0) {
      o += '<div class="rv-intro">' + scene('intro') + '<div><p class="rv-kicker">' + (isCur ? (C.dow(C.today()) === 6 ? 'It is Sunday' : 'Any day works') : 'The week of ' + range(key)) + '</p>' +
        '<h3 class="rv-h">' + (th() === 'blush' ? 'ten quiet minutes for your week' : 'Ten quiet minutes for your week') + '</h3>' +
        '<p class="rv-p">We will go one question at a time. Everything saves as you write, so you can stop and come back whenever you like.</p>' +
        '<ul class="rv-glance"><li><b>' + st.habits + '%</b><span>habits kept</span></li><li>' + (st.avg ? '<span class="rv-face mood-' + st.avg + '">' + Art.face(st.avg) + '</span>' : '<b>-</b>') + '<span>' + (st.avg ? 'mostly ' + A.moodWord[st.avg].toLowerCase() : 'no moods yet') + '</span></li><li><b>' + st.pages + '</b><span>' + (st.pages === 1 ? 'page written' : 'pages written') + '</span></li></ul>' +
        '<div class="btn-row"><button class="btn btn-soft rv-big" data-act="rvGo" data-v="1">' + ((w.a || []).some(Boolean) ? 'Carry on' : 'Begin') + ' ' + I('right') + '</button></div></div></div>';
    } else if (step <= n) {
      var i = step - 1;
      o += '<label class="rv-q" for="rv-ta"><span class="rv-num">' + C.pad(step) + '</span><span class="rv-qt">' + esc(Q[i]) + '</span></label>' +
        '<textarea id="rv-ta" class="lined rv-ta" rows="5" data-live="rvType" data-k="' + key + '" data-i="' + i + '" placeholder="A few words is plenty.">' + esc((w.a || [])[i] || '') + '</textarea>' +
        '<div class="rv-nav"><button class="btn btn-quiet rv-back" data-act="rvGo" data-v="' + (step - 1) + '">' + I('left') + ' Back</button><span class="rv-hint">Ctrl + Enter for next</span>' +
        '<button class="btn btn-soft rv-big" data-act="rvGo" data-v="' + (step + 1) + '">' + ((w.a || [])[i] ? 'Next' : 'Skip for now') + ' ' + I('right') + '</button></div>';
    } else if (step === n + 1) {
      o += '<p class="rv-q" tabindex="-1"><span class="rv-qt">' + (th() === 'blush' ? 'and the week, all in all?' : 'And the week, all in all?') + '</span></p><div class="rv-feel" role="radiogroup" aria-label="How the week felt">';
      for (var k = 1; k <= 5; k++) o += '<button class="rv-f mood-' + k + (w.r === k ? ' on' : '') + '" role="radio" aria-checked="' + (w.r === k) + '" data-act="rvFeel" data-k="' + key + '" data-v="' + k + '">' + Art.face(k) + '<span>' + FEEL[k] + '</span></button>';
      o += '</div><div class="rv-nav"><button class="btn btn-quiet rv-back" data-act="rvGo" data-v="' + n + '">' + I('left') + ' Back</button><span></span>' +
        '<button class="btn btn-soft rv-big rv-finish" data-act="rvFinish" data-k="' + key + '"' + '>' + (th() === 'blush' ? 'Close the week' : th() === 'summit' ? 'Make camp' : 'Close the week') + ' ' + I('check') + '</button></div>';
    } else {
      o += '<div class="rv-done">' + scene('done') + '<div class="rv-done-t"><p class="rv-kicker">' + range(key) + '</p><h3 class="rv-h">' + (th() === 'summit' ? 'Camp made. Rest well.' : th() === 'blush' ? 'sealed, with love' : 'Week closed. Well done.') + '</h3>' +
        '<p class="rv-p">' + (w.r ? 'A ' + FEEL[w.r].toLowerCase() + ' week, and you took the time to look at it. That is the whole trick.' : 'You took the time to look at your week. That is the whole trick.') + '</p></div></div>' +
        '<ul class="rv-glance small"><li><b>' + st.habits + '%</b><span>habits kept</span></li><li><b>' + st.pages + '</b><span>' + (st.pages === 1 ? 'page' : 'pages') + '</span></li>' + (P.mod.water ? '<li><b>' + st.water + '</b><span>glasses a day</span></li>' : '') + (st.best ? '<li><span class="rv-face mood-' + st.best.m + '">' + Art.face(st.best.m) + '</span><span>best day ' + C.DAYS[C.dow(st.best.d)] + '</span></li>' : '') + '</ul>' +
        '<div class="rv-sum">' + Q.map(function (q, i) { var a = (w.a || [])[i]; return '<div class="rv-sum-i"><p class="rv-sum-q">' + esc(q) + '</p><p class="rv-sum-a' + (a ? '' : ' none') + '">' + (a ? esc(a) : 'Left blank') + '</p></div>'; }).join('') + '</div>' +
        '<div class="btn-row rv-done-btns"><button class="btn btn-quiet" data-act="rvGo" data-v="1">' + I('pen') + ' Change an answer</button>' + (isCur ? '' : '<button class="btn btn-quiet" data-act="rvView" data-k="">Back to this week</button>') + '</div>';
    }
    return o + '</div></div>';
  }

  function side(P, key) {
    var st = stats(P, key);
    var strip = '<div class="rv-strip">' + st.days.map(function (d) {
      return '<div class="rv-day' + (d.m < 0 ? ' fut' : '') + '"><span class="rv-dn">' + C.DAYS[C.dow(d.d)].slice(0, 1) + '</span>' + (d.m > 0 ? '<span class="rv-face mood-' + d.m + '">' + Art.face(d.m) + '</span>' : '<span class="rv-nil"></span>') + '</div>';
    }).join('') + '</div>';
    return '<p class="rv-side-l">How each day felt</p>' + strip +
      '<div class="rv-bars"><div class="rv-bar"><span>Habits kept</span><b>' + st.habits + '%</b><i><em style="transform:scaleX(' + (st.habits / 100) + ')"></em></i></div>' +
      '<div class="rv-bar"><span>Pages written</span><b>' + st.pages + ' of 7</b><i><em style="transform:scaleX(' + (st.pages / 7).toFixed(2) + ')"></em></i></div>' +
      (P.mod.water ? '<div class="rv-bar"><span>Water a day</span><b>' + st.water + ' of ' + P.mod.water.glasses + '</b><i><em style="transform:scaleX(' + Math.min(1, st.water / P.mod.water.glasses).toFixed(2) + ')"></em></i></div>' : '') + '</div>';
  }

  function past(P, cur) {
    var o = rs(), keys = Object.keys(o.weeks).filter(function (k) { var w = o.weeks[k]; return k !== cur && w && ((w.a || []).some(Boolean) || w.r); }).sort().reverse();
    if (!keys.length) return '<p class="rv-empty">Each reset you finish is kept here, so you can see how the weeks add up.</p>';
    return '<ul class="rv-past">' + keys.map(function (k, n) {
      var w = o.weeks[k], first = (w.a || []).filter(Boolean)[0] || '';
      return '<li style="--n:' + Math.min(n, 8) + '"><details><summary><span class="rv-p-feel">' + (w.r ? '<span class="rv-face mood-' + w.r + '">' + Art.face(w.r) + '</span>' : '<span class="rv-nil"></span>') + '</span>' +
        '<span class="rv-p-main"><b>' + range(k) + '</b><span>' + (w.r ? FEEL[w.r] + ' week' : 'Not finished') + (first ? ' · ' + esc(first.length > 70 ? first.slice(0, 68) + '...' : first) : '') + '</span></span>' + I('right') + '</summary>' +
        '<div class="rv-p-body">' + P.sunday_review.map(function (q, i) { return (w.a || [])[i] ? '<p><b>' + esc(q) + '</b>' + esc(w.a[i]) + '</p>' : ''; }).join('') +
        '<div class="btn-row"><button class="btn btn-quiet" data-act="rvView" data-k="' + k + '">' + I('pen') + ' Open this week</button><button class="btn btn-quiet rv-del" data-act="rvDel" data-k="' + k + '"><span>Delete</span></button></div></div></details></li>';
    }).join('') + '</ul>';
  }

  A.screen('review', { nav: 'Sunday reset', title: 'Sunday reset', icon: 'leaf', group: 'reflect', rank: 2, when: function (P) { return !!P.mod.sunday_review; }, render: function (P) {
    var t = C.today(), curKey = C.iso(sundayOf(t)), key = viewKey || curKey, lastKey = C.iso(C.addDays(sundayOf(t), -7));
    var lw = week(lastKey), missed = !viewKey && C.dow(t) <= 1 && !lw.done && !(week(curKey).a || []).some(Boolean);
    var sub = (key === curKey ? 'The week of ' : 'Looking back at ') + range(key) + (missed ? ' <button class="rv-miss" data-act="rvView" data-k="' + lastKey + '">Missed last week? Do that one</button>' : '');
    return A.page({ title: T('Sunday reset'), sub: sub, cards: [
      { span: 8, leaf: 'L', cls: 'rv-main' + (th() === 'summit' ? ' tone-paper' : ''), body: ritual(P, key) },
      { span: 4, leaf: 'R', cls: 'rv-side', title: T(key === curKey ? 'This week' : 'That week'), body: side(P, key) },
      { span: 12, leaf: 'R', cls: 'rv-history', title: T('Earlier resets'), body: past(P, key) }
    ] });
  }, after: function (main) {
    bindKeys();
    if (wantFocus) { wantFocus = false; var ta = main.querySelector('.rv-ta, .rv-q[tabindex], .rv-stage .btn-soft'); if (ta) { ta.focus({ preventScroll: true }); if (ta.setSelectionRange) ta.setSelectionRange(ta.value.length, ta.value.length); } }
  } });

  function curKey() { return viewKey || C.iso(sundayOf(C.today())); }
  A.act.rvGo = function (el) {
    var w = week(curKey(), true), v = +el.getAttribute('data-v');
    dir = v < (w.step || 0) ? 'back' : 'fwd'; w.step = v; A.save(); wantFocus = true; A.render();
    var r = document.querySelector('.rv-main'); if (r && r.getBoundingClientRect().top < 0) r.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  A.act.rvType = function (el) {
    var w = week(el.getAttribute('data-k'), true), i = +el.getAttribute('data-i');
    w.a = w.a || []; w.a[i] = el.value; A.save();
    var nb = el.closest('.rv-stage'); nb = nb && nb.querySelector('.rv-nav .btn-soft');
    if (nb) nb.firstChild.nodeValue = el.value.trim() ? 'Next ' : 'Skip for now ';
  };
  A.act.rvFeel = function (el) {
    var w = week(el.getAttribute('data-k'), true), v = +el.getAttribute('data-v');
    w.r = w.r === v ? 0 : v; A.save();
    el.parentNode.querySelectorAll('.rv-f').forEach(function (b) { var on = +b.getAttribute('data-v') === w.r; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  };
  A.act.rvFinish = function (el) {
    var key = el.getAttribute('data-k'), w = week(key, true), first = !w.done;
    w.done = Date.now(); w.step = A.P.sunday_review.length + 2; dir = 'fwd'; A.save();
    A.sparkle(el, true);
    setTimeout(function () { A.render(); if (first) A.toast(th() === 'summit' ? 'Lantern lit. See you next Sunday.' : 'Week closed. See you next Sunday.'); }, 260);
  };
  A.act.rvView = function (el) { var k = el.getAttribute('data-k'); viewKey = k && k !== C.iso(sundayOf(C.today())) ? k : null; dir = 'fwd'; A.render(); document.getElementById('main').scrollTop = 0; };
  A.act.rvDel = function (el) {
    if (!el.classList.contains('sure')) {
      el.classList.add('sure'); el.querySelector('span').textContent = 'Tap again to delete';
      setTimeout(function () { if (el.isConnected) { el.classList.remove('sure'); el.querySelector('span').textContent = 'Delete'; } }, 3200);
      return;
    }
    var k = el.getAttribute('data-k'); delete rs().weeks[k];
    if (C.store.state.reviews) delete C.store.state.reviews[k];
    if (viewKey === k) viewKey = null;
    A.save(); A.render(); A.toast('Reset deleted');
  };
  var bound = false;
  function bindKeys() {
    if (bound) return; bound = true;
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.classList && e.target.classList.contains('rv-ta')) {
        e.preventDefault(); var b = e.target.closest('.rv-stage').querySelector('.rv-nav .btn-soft'); if (b) b.click();
      }
    });
  }

  // ---------- demo (Maya only): a few finished resets from earlier weeks ----------
  A.seedDemoFor('review', function (P, S, today) {
    var o = S.obj('s_review'); o.weeks = o.weeks || {};
    var sun = C.addDays(C.weekStart(today), 6), sets = [
      [['Ran three times and it felt easy for once', 'The Monday deadline', 'Mostly. Two early nights', 'Keep the phone out of the bedroom'], 4],
      [['Lunch with Priya, and the bread finally rose', 'Too many evenings working late', 'Not really', 'Leave the office by six on Tuesday and Thursday'], 3],
      [['Booked Lisbon. Spanish streak of 12 days', 'Nothing much, a calm week', 'Yes, a whole lazy Sunday', 'Plan the first two days of the trip'], 5],
      [['Called grandma twice', 'Felt flat midweek, a cold coming on', 'Slept a lot, which helped', 'Gentle runs only, no pressure'], 2],
      [['Finished the report early', 'A hard conversation at work', 'Yes', 'Say the thing sooner next time'], 4]
    ];
    sets.forEach(function (s, i) { var k = C.iso(C.addDays(sun, -7 * (i + 1))); if (!o.weeks[k]) o.weeks[k] = { a: s[0], r: s[1], step: P.sunday_review.length + 2, done: 1 }; });
  });
})();
