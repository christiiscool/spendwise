/* Health (screen id: health). One section per file.
   Day data (shared with the demo): days.<iso>.wo = [{ k: "Run", m: 30 }], .sleep (hours), .steps, .period (1).
   Its own state: hlth_prefs = goals, workout types and the cycle switch you set in the app (they override modules.health). */
(function () {
  var esc = C.esc, I = Icons.get, A = App;
  var T = A.T, on = A.on;
  var tab = 'workout', woType = null, woMin = 30, woDay = 0;
  function theme() { return A.P.theme; }
  function reduce() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function prefs() {
    var H = A.P.mod.health || {}, p = C.store.obj('hlth_prefs');
    return {
      weekly: +p.weekly || +H.weekly_minutes || 150, sleep: +p.sleep || +H.sleep_goal || 8, steps: +p.steps || +H.steps_goal || 8000,
      cycle: 'cycle' in p ? !!p.cycle : !!H.cycle, workouts: (p.workouts && p.workouts.length ? p.workouts : (H.workouts && H.workouts.length ? H.workouts : ['Walk', 'Run', 'Yoga', 'Strength']))
    };
  }
  function day(d) { return A.day(C.iso(d)) || {}; }
  function mins(d) { return (day(d).wo || []).reduce(function (s, w) { return s + (+w.m || 0); }, 0); }
  function weekMins(ws) { var n = 0; for (var i = 0; i < 7; i++) n += mins(C.addDays(ws, i)); return n; }
  function fmtSteps(n) { return n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n); }
  function avg(key, n) { var s = 0, c = 0; for (var i = 1; i <= n; i++) { var v = +day(C.addDays(C.today(), -i))[key]; if (v) { s += v; c++; } } return c ? s / c : 0; }

  // ---------- hero: three gauges ----------
  function gauge(cls, pct, big, unit, label, sub) {
    return '<div class="hg ' + cls + '">' + '<span class="goal-ring hg-ring">' + C.ring(Math.min(1, pct), 132) + '<b>' + big + '<small>' + unit + '</small></b></span>' +
      '<div class="hg-t"><p class="hg-l">' + label + '</p><p class="hg-s">' + sub + '</p></div></div>';
  }
  function hero(P) {
    var p = prefs(), td = C.today(), wm = weekMins(C.weekStart(td)), last = +day(td).sleep || 0, st = +day(td).steps || 0, sa = avg('sleep', 7);
    var t = theme(), left = Math.max(0, p.weekly - wm);
    var line = wm >= p.weekly ? (A.blush() ? 'movement goal met this week. lovely.' : 'Movement goal met this week. Lovely work.') : left <= 30 ? 'Only ' + left + ' minutes to your weekly goal.' : (A.blush() ? 'gentle is fine. every walk counts.' : 'Gentle counts. A walk is a workout too.');
    var back = t === 'summit' ? '<svg class="hl-back" viewBox="0 0 1000 220" preserveAspectRatio="none" aria-hidden="true"><path d="M0 170 L120 120 L210 150 L330 70 L420 120 L520 90 L640 140 L760 60 L860 110 L1000 80 V220 H0Z" fill="rgba(237,229,214,.04)"/><path d="M0 200 L150 170 L300 190 L450 160 L600 185 L780 150 L1000 180 V220 H0Z" fill="rgba(0,0,0,.18)"/></svg>'
      : t === 'meadow' ? '<svg class="hl-back" viewBox="0 0 1000 220" preserveAspectRatio="none" aria-hidden="true"><path d="M0 180 C 200 150 400 175 600 160 S 900 140 1000 155 V220 H0Z" fill="#E1EDDD" opacity=".8"/><path d="M0 205 C 300 190 650 200 1000 192 V220 H0Z" fill="#CFE5C6" opacity=".8"/></svg>' : '';
    return '<div class="hl-hero">' + back + '<div class="hl-top"><p class="hl-line">' + line + '</p><button class="btn btn-quiet hl-goals" data-act="hlGoals">' + gearIc() + (A.blush() ? 'goals' : 'Goals') + '</button></div><div class="hl-g">' +
      gauge('tone-peach', wm / p.weekly, wm, 'min', A.T('Moved this week'), 'Goal ' + p.weekly + ' min') +
      gauge('tone-lilac', last / p.sleep, last ? (+last).toFixed(1).replace(/\.0$/, '') : '–', 'h', A.T('Slept last night'), sa ? '7-night average ' + sa.toFixed(1) + ' h' : 'Goal ' + p.sleep + ' h') +
      gauge('tone-sage', st / p.steps, st ? fmtSteps(st) : '–', 'steps', A.T('Steps today'), 'Goal ' + p.steps.toLocaleString('en-GB')) + '</div></div>';
  }
  function gearIc() { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>'; }

  // ---------- quick log ----------
  function logCard(P) {
    var p = prefs(), d = C.addDays(C.today(), -woDay), dd = day(d), body = '';
    if (!woType || p.workouts.indexOf(woType) < 0) woType = p.workouts[0];
    var when = '<div class="seg hl-when" role="radiogroup" aria-label="Which day">' + ['Today', 'Yesterday'].map(function (x, i) { return '<button role="radio" aria-checked="' + (woDay === i) + '" class="' + (woDay === i ? 'on' : '') + '" data-act="hlWhen" data-v="' + i + '">' + (A.blush() ? x.toLowerCase() : x) + '</button>'; }).join('') + '</div>';
    if (tab === 'workout') {
      body = '<p class="mini-h">' + (A.blush() ? 'what did you do?' : 'What did you do?') + '</p><div class="hl-chips" role="radiogroup">' + p.workouts.map(function (w) { return '<button class="chip' + (w === woType ? ' on' : '') + '" role="radio" aria-checked="' + (w === woType) + '" data-act="hlType" data-v="' + esc(w) + '">' + esc(w) + '</button>'; }).join('') +
        '<button class="chip chip-add" data-act="hlTypeAdd" aria-label="Add a workout type">' + I('plus') + 'Other</button></div>' +
        '<p class="mini-h">' + (A.blush() ? 'for how long?' : 'For how long?') + '</p><div class="hl-step"><button class="icon-btn" data-act="hlMin" data-v="-5" aria-label="5 minutes less">' + I('minus') + '</button><b id="hl-min">' + woMin + '</b><span>min</span><button class="icon-btn" data-act="hlMin" data-v="5" aria-label="5 minutes more">' + I('plus') + '</button>' +
        '<span class="hl-quick">' + [15, 30, 45, 60].map(function (m) { return '<button class="chip sm" data-act="hlMinSet" data-v="' + m + '">' + m + '</button>'; }).join('') + '</span></div>' +
        '<button class="btn btn-on hl-go" data-act="hlLog">' + I('plus') + (A.blush() ? 'log it' : 'Log ' + esc(woType).toLowerCase()) + '</button>';
    } else if (tab === 'sleep') {
      var s = +dd.sleep || 0;
      body = '<p class="mini-h">' + (woDay ? 'The night before yesterday' : 'Last night') + '</p><div class="hl-step big"><button class="icon-btn" data-act="hlNum" data-k="sleep" data-v="-.5" aria-label="Half an hour less">' + I('minus') + '</button><b>' + (s ? s.toFixed(1).replace(/\.0$/, '') : '0') + '</b><span>hours</span><button class="icon-btn" data-act="hlNum" data-k="sleep" data-v=".5" aria-label="Half an hour more">' + I('plus') + '</button></div>' +
        '<div class="hl-chips">' + [6, 7, 7.5, 8, 9].map(function (h) { return '<button class="chip' + (s === h ? ' on' : '') + '" data-act="hlSet" data-k="sleep" data-v="' + h + '">' + h + ' h</button>'; }).join('') + '</div>' + sleepWord(s, prefs().sleep);
    } else {
      var n = +dd.steps || 0;
      body = '<p class="mini-h">' + (woDay ? 'Steps yesterday' : 'Steps today') + '</p><div class="hl-steps"><input type="number" inputmode="numeric" min="0" step="100" value="' + (n || '') + '" placeholder="0" data-in="hlSteps" aria-label="Steps"><span>steps</span></div>' +
        '<div class="hl-chips">' + [500, 1000, 2500].map(function (x) { return '<button class="chip" data-act="hlNum" data-k="steps" data-v="' + x + '">+' + x.toLocaleString('en-GB') + '</button>'; }).join('') + '</div>' +
        '<p class="muted small hl-tip">Copy the number from your phone or watch. Rough is fine.</p>';
    }
    var tabs = '<div class="seg hl-tabs" role="tablist">' + [['workout', 'Workout'], ['sleep', 'Sleep'], ['steps', 'Steps']].map(function (x) { return '<button role="tab" aria-selected="' + (tab === x[0]) + '" class="' + (tab === x[0] ? 'on' : '') + '" data-act="hlTab" data-v="' + x[0] + '">' + (A.blush() ? x[1].toLowerCase() : x[1]) + '</button>'; }).join('') + '</div>';
    return { title: T('Quick log'), span: 5, leaf: 'L', cls: 'hl-log', id: 'hl-log', aside: when, body: tabs + '<div class="hl-pane">' + body + '</div>' };
  }
  function sleepWord(s, g) { if (!s) return ''; return '<p class="muted small hl-tip">' + (s >= g ? 'A full night. Nice.' : s >= g - 1 ? 'Close to your goal.' : 'A short night. Be gentle with yourself today.') + '</p>'; }

  // ---------- charts ----------
  function moveCard(P) {
    var p = prefs(), ws = C.weekStart(C.today()), bars = '', max = p.weekly * 1.4;
    for (var k = 7; k >= 0; k--) { var w = C.addDays(ws, -7 * k), m = weekMins(w); max = Math.max(max, m); }
    for (var j = 7; j >= 0; j--) {
      var w2 = C.addDays(ws, -7 * j), m2 = weekMins(w2);
      bars += '<div class="cb' + (j === 0 ? ' now' : '') + '" title="Week of ' + C.short(w2) + ': ' + m2 + ' minutes"><em>' + (m2 || '') + '</em><span class="' + (m2 >= p.weekly ? 'met' : '') + '" style="--h:' + (m2 / max * 100).toFixed(1) + '"></span><i>' + (j === 0 ? (A.blush() ? 'now' : 'Now') : C.short(w2).replace(' ', ' ')) + '</i></div>';
    }
    var sess = [], mix = {};
    for (var i = 0; i < 40 && sess.length < 6; i++) { var d = C.addDays(C.today(), -i); (day(d).wo || []).forEach(function (w, n) { if (sess.length < 6) sess.push([d, w, n]); }); }
    for (var q = 0; q < 30; q++) (day(C.addDays(C.today(), -q)).wo || []).forEach(function (w) { mix[w.k] = (mix[w.k] || 0) + 1; });
    var mixS = Object.keys(mix).sort(function (a, b) { return mix[b] - mix[a]; }).map(function (k) { return '<span class="pill">' + esc(k) + ' <b>' + mix[k] + '</b></span>'; }).join('');
    return { title: T('Movement'), span: 7, leaf: 'R', cls: 'hl-move', id: 'hl-move', aside: '<span class="muted small">Last 8 weeks</span>',
      body: '<div class="cbars" style="--goal:' + (p.weekly / max * 100).toFixed(1) + '"><span class="cgoal"><i>' + p.weekly + ' min goal</i></span>' + bars + '</div>' +
        (mixS ? '<div class="hl-mix"><span class="muted small">Past 30 days</span>' + mixS + '</div>' : '') +
        (sess.length ? '<ul class="wo-list">' + sess.map(function (s) {
          var ago = C.diffDays(s[0], C.today());
          return '<li><span class="wo-k">' + esc(s[1].k) + '</span><span class="muted">' + s[1].m + ' min · ' + (ago === 0 ? 'today' : ago === 1 ? 'yesterday' : C.short(s[0])) + '</span><button class="icon-btn wo-x" data-act="hlWoDel" data-d="' + C.iso(s[0]) + '" data-i="' + s[2] + '" aria-label="Delete ' + esc(s[1].k) + ', ' + C.short(s[0]) + '">' + I('close') + '</button></li>';
        }).join('') + '</ul>' : '<p class="empty hl-empty">' + (A.blush() ? 'nothing logged yet. a ten-minute walk is a fine first entry.' : 'Nothing logged yet. A ten-minute walk is a perfect first entry.') + '</p>') };
  }
  function sleepCard(P) {
    var p = prefs(), td = C.today(), out = '', top = Math.max(10, p.sleep + 2), sum = 0, c = 0;
    for (var k = 13; k >= 0; k--) {
      var d = C.addDays(td, -k), v = +day(d).sleep || 0; if (v) { sum += v; c++; }
      out += '<div class="sb' + (k === 0 ? ' now' : '') + '" title="' + C.short(d) + ': ' + (v ? v + ' hours' : 'not logged') + '"><span class="' + (v >= p.sleep ? 'met' : '') + (v ? '' : ' none') + '" style="--h:' + (v / top * 100).toFixed(1) + '">' + (v ? '<b>' + v.toFixed(1).replace(/\.0$/, '') + '</b>' : '') + '</span><i>' + C.DAYS[C.dow(d)][0] + '</i></div>';
    }
    return { title: T('Sleep'), span: 6, leaf: 'R', cls: 'hl-sleep tone-lilac', id: 'hl-sleep', aside: '<span class="muted small">' + (c ? 'Average ' + (sum / c).toFixed(1) + ' h' : 'Two weeks') + '</span>',
      body: '<div class="sbars" style="--goal:' + (p.sleep / top * 100).toFixed(1) + '"><span class="cgoal"><i>' + p.sleep + ' h</i></span>' + out + '</div>' };
  }
  function stepsCard(P) {
    var p = prefs(), td = C.today(), vals = [], top = p.steps * 1.25;
    for (var k = 13; k >= 0; k--) { var v = +day(C.addDays(td, -k)).steps || 0; vals.push(v); top = Math.max(top, v * 1.08); }
    var W = 700, H = 170, pts = vals.map(function (v, i) { return [i / 13 * W, H - v / top * H]; });
    var line = pts.map(function (q, i) { if (!i) return 'M' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); var a = pts[i - 1], mx = (a[0] + q[0]) / 2; return 'C' + mx.toFixed(1) + ' ' + a[1].toFixed(1) + ' ' + mx.toFixed(1) + ' ' + q[1].toFixed(1) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ');
    var gy = (H - p.steps / top * H).toFixed(1), met = vals.filter(function (v) { return v >= p.steps; }).length;
    var dots = pts.map(function (q, i) { return '<span class="sd' + (vals[i] >= p.steps ? ' met' : '') + (i === 13 ? ' now' : '') + '" style="left:' + (q[0] / W * 100).toFixed(2) + '%;top:' + (q[1] / H * 100).toFixed(2) + '%" title="' + C.short(C.addDays(td, i - 13)) + ': ' + vals[i].toLocaleString('en-GB') + ' steps"></span>'; }).join('');
    var days = ''; for (var j = 13; j >= 0; j--) days += '<i>' + C.DAYS[C.dow(C.addDays(td, -j))][0] + '</i>';
    return { title: T('Steps'), span: 6, leaf: 'L', cls: 'hl-steps-c tone-sage', id: 'hl-stepsc', aside: '<span class="muted small">' + met + ' of 14 days over ' + fmtSteps(p.steps) + '</span>',
      body: '<div class="sline"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + line + ' L' + W + ' ' + H + ' L0 ' + H + 'Z" class="sl-area"/><path d="M0 ' + gy + ' H' + W + '" class="sl-goal"/><path d="' + line + '" class="sl-line"/></svg>' + dots + '</div><div class="sdays">' + days + '</div>' };
  }

  // ---------- cycle (optional, private) ----------
  function cycleInfo() {
    var t = C.today(), starts = [];
    for (var i = 200; i >= 0; i--) { var d = C.addDays(t, -i); if (day(d).period && !day(C.addDays(d, -1)).period) starts.push(d); }
    var gaps = []; for (var k = 1; k < starts.length; k++) { var g = C.diffDays(starts[k - 1], starts[k]); if (g >= 18 && g <= 45) gaps.push(g); }
    gaps = gaps.slice(-6);
    var len = gaps.length ? Math.round(gaps.reduce(function (a, b) { return a + b; }, 0) / gaps.length) : 28;
    var last = starts[starts.length - 1] || null, dayN = last ? C.diffDays(last, t) + 1 : 0;
    var plen = 0; if (last) for (var j = 0; j < 12; j++) { if (day(C.addDays(last, j)).period) plen++; else break; }
    return { last: last, len: len, day: dayN, next: last ? C.addDays(last, len) : null, known: gaps.length > 0, plen: plen || 5 };
  }
  function cycleCard(P) {
    var ci = cycleInfo(), t = C.today(), td = day(t), strip = '';
    for (var k = 28; k >= -7; k--) {
      var d = C.addDays(t, -k), fut = k < 0, pred = fut && ci.next && C.diffDays(ci.next, d) >= 0 && C.diffDays(ci.next, d) < ci.plen;
      strip += fut ? '<i class="cy fut' + (pred ? ' pred' : '') + '" title="' + C.short(d) + (pred ? ', period likely' : '') + '"><b>' + d.getDate() + '</b></i>'
        : '<button class="cy' + (day(d).period ? ' on' : '') + (k === 0 ? ' is-today' : '') + '" data-act="hlPeriod" data-d="' + C.iso(d) + '" aria-pressed="' + !!day(d).period + '" aria-label="' + C.nice(d) + (day(d).period ? ', period day' : '') + '"><b>' + d.getDate() + '</b></button>';
    }
    var ring = '';
    if (ci.last) {
      var n = ci.len, r = 46, cx = 56, out = '';
      for (var i = 0; i < n; i++) { var a = (i / n) * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(a) * r, y = cx + Math.sin(a) * r; out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (i === ci.day - 1 ? 5.2 : 3) + '" class="' + (i < ci.plen ? 'p' : '') + (i === ci.day - 1 ? ' me' : '') + '"/>'; }
      ring = '<div class="cy-ring"><svg viewBox="0 0 112 112" aria-hidden="true">' + out + '</svg><p><b>' + (ci.day <= n + 10 ? ci.day : '–') + '</b><small>day</small></p></div>';
    }
    var info = ci.last ? '<p class="cy-l">Day ' + ci.day + ' of about ' + ci.len + '.</p><p class="muted small">' + (ci.next && C.diffDays(t, ci.next) >= 0 ? 'Next period likely around ' + C.short(ci.next) + (ci.known ? '' : ' (a guess until two cycles are logged)') + '.' : 'Your period may be due. Bodies vary; this is only an estimate.') + '</p>'
      : '<p class="cy-l">Log the first day of your period and a rough guess for the next one appears here.</p>';
    return { title: T('Cycle'), span: 12, leaf: 'R', cls: 'hl-cycle tone-pink', id: 'hl-cycle', aside: '<button class="btn btn-quiet" data-act="hlCycleOff">Hide</button>',
      body: '<div class="cy-top">' + ring + '<div class="cy-info">' + info + '<button class="btn ' + (td.period ? 'btn-on' : 'btn-soft') + '" data-act="hlPeriod" data-d="' + C.todayIso() + '">' + (td.period ? (A.blush() ? 'period day logged' : 'Period day logged') : (A.blush() ? 'log a period day' : 'Log a period day')) + '</button></div></div>' +
        '<div class="cy-strip">' + strip + '</div><p class="muted small cy-note">' + lock() + 'Private to your Spendwise account. Tap any past day to change it.</p>' };
  }
  function lock() { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>'; }

  A.screen('health', { nav: 'Health', title: 'Health', icon: 'heart', group: 'day', rank: 5, when: on('health'), render: function (P) {
    var p = prefs(), cards = [logCard(P), moveCard(P), stepsCard(P), sleepCard(P)];
    if (p.cycle) cards.push(cycleCard(P));
    else cards.push({ span: 12, leaf: 'R', cls: 'hl-cyc-off', body: '<p class="muted small">' + lock() + 'Want to track your cycle too? It is optional and saved in your private Spendwise account. <button class="btn btn-quiet" data-act="hlCycleOn">Turn it on</button></p>' });
    return A.page({ title: T('Body and rest'), sub: theme() === 'summit' ? 'Movement, sleep and steps, logged like a trail journal. Rough numbers are fine.' : 'Movement, sleep and steps. Logging is enough; nothing here needs to be perfect.', hero: hero(P), cards: cards });
  } });

  // ---------- actions ----------
  function rerender(sel) {
    var y = document.getElementById('main').scrollTop;
    var map = { log: ['hl-log', logCard], move: ['hl-move', moveCard], sleep: ['hl-sleep', sleepCard], steps: ['hl-stepsc', stepsCard], cycle: ['hl-cycle', cycleCard] };
    (sel || Object.keys(map)).forEach(function (k) { var el = document.getElementById(map[k][0]); if (el) { var tmp = document.createElement('div'); tmp.innerHTML = A.card(map[k][1](A.P)); el.replaceWith(tmp.firstElementChild); } });
    var h = document.querySelector('.hl-hero'); if (h) { var tmp = document.createElement('div'); tmp.innerHTML = hero(A.P); h.replaceWith(tmp.firstElementChild); }
    document.getElementById('main').scrollTop = y;
  }
  function refocus(sel) { var b = document.querySelector(sel); if (b) b.focus({ preventScroll: true }); }
  A.act.hlTab = function (el) { tab = el.getAttribute('data-v'); rerender(['log']); refocus('.hl-tabs [data-v="' + tab + '"]'); };
  A.act.hlWhen = function (el) { woDay = +el.getAttribute('data-v'); rerender(['log']); refocus('.hl-when [data-v="' + woDay + '"]'); };
  A.act.hlType = function (el) { woType = el.getAttribute('data-v'); rerender(['log']); refocus('.hl-chips [data-v="' + CSS.escape(woType) + '"]'); };
  A.act.hlTypeAdd = function () {
    A.modal('<h2 class="ct">' + T('A new workout') + '</h2><p class="muted">Dancing, climbing, pilates, gardening: anything that moves you.</p><input id="hl-new" maxlength="24" placeholder="Name" data-enter="hlTypeSave"><button class="btn btn-on" data-act="hlTypeSave">Add</button>');
  };
  A.act.hlTypeSave = function () {
    var v = (document.getElementById('hl-new').value || '').trim(); if (!v) return;
    var p = C.store.obj('hlth_prefs'), list = prefs().workouts.slice(); if (list.indexOf(v) < 0) list.push(v); p.workouts = list; woType = v; A.save(); A.act.closeModal();
  };
  A.act.hlMin = function (el) { woMin = Math.max(5, Math.min(600, woMin + +el.getAttribute('data-v'))); document.getElementById('hl-min').textContent = woMin; };
  A.act.hlMinSet = function (el) { woMin = +el.getAttribute('data-v'); document.getElementById('hl-min').textContent = woMin; };
  A.act.hlLog = function (el) {
    var d = A.day(C.iso(C.addDays(C.today(), -woDay)), true), p = prefs(), before = weekMins(C.weekStart(C.today()));
    d.wo = (d.wo || []).slice(); d.wo.push({ k: woType, m: woMin }); A.save();
    var after = weekMins(C.weekStart(C.today()));
    rerender(); refocus('.hl-go');
    var b = document.querySelector('.hl-hero .hg'); if (b && !reduce()) A.sparkle(b.querySelector('.hg-ring'), before < p.weekly && after >= p.weekly);
    A.toast(before < p.weekly && after >= p.weekly ? 'Weekly goal reached. Wonderful.' : 'Logged ' + woMin + ' min of ' + woType.toLowerCase() + '. Nice work.');
  };
  A.act.hlWoDel = function (el) {
    var d = A.day(el.getAttribute('data-d'), true), i = +el.getAttribute('data-i'), w = (d.wo || [])[i]; if (!w) return;
    d.wo = d.wo.slice(); d.wo.splice(i, 1); A.save(); rerender(); A.toast('Removed ' + w.k.toLowerCase() + '.');
  };
  function setNum(k, v) {
    var d = A.day(C.iso(C.addDays(C.today(), -woDay)), true);
    d[k] = Math.max(0, k === 'sleep' ? Math.min(16, Math.round(v * 2) / 2) : Math.round(v)); A.save();
  }
  A.act.hlNum = function (el) { var k = el.getAttribute('data-k'), d = day(C.addDays(C.today(), -woDay)); setNum(k, (+d[k] || 0) + parseFloat(el.getAttribute('data-v'))); rerender(); refocus('[data-act="hlNum"][data-k="' + k + '"][data-v="' + el.getAttribute('data-v') + '"]'); };
  A.act.hlSet = function (el) { setNum(el.getAttribute('data-k'), parseFloat(el.getAttribute('data-v'))); rerender(); refocus('[data-act="hlSet"][data-v="' + el.getAttribute('data-v') + '"]'); };
  A.act.hlSteps = function (el) { setNum('steps', parseFloat(el.value) || 0); rerender(); };
  A.act.hlPeriod = function (el) {
    var d = A.day(el.getAttribute('data-d'), true); d.period = d.period ? 0 : 1; A.save(); rerender(['cycle']);
    refocus('.cy-strip [data-d="' + el.getAttribute('data-d') + '"]');
  };
  A.act.hlCycleOff = function () { C.store.obj('hlth_prefs').cycle = false; A.save(); A.render(); A.toast('Cycle tracking hidden. Your notes are kept.'); };
  A.act.hlCycleOn = function () { C.store.obj('hlth_prefs').cycle = true; A.save(); A.render(); };
  A.act.hlGoals = function () {
    var p = prefs();
    A.modal('<h2 class="ct">' + T('Your goals') + '</h2><p class="muted">Pick numbers that feel kind, not heroic. You can change them any time.</p>' +
      '<label class="mini-h" for="hg-w">Movement, minutes a week</label><input id="hg-w" type="number" min="10" step="10" value="' + p.weekly + '">' +
      '<label class="mini-h" for="hg-s">Sleep, hours a night</label><input id="hg-s" type="number" min="4" max="12" step=".5" value="' + p.sleep + '">' +
      '<label class="mini-h" for="hg-t">Steps a day</label><input id="hg-t" type="number" min="500" step="500" value="' + p.steps + '">' +
      '<button class="btn btn-on" data-act="hlGoalsSave">Save goals</button>');
  };
  A.act.hlGoalsSave = function () {
    var p = C.store.obj('hlth_prefs');
    p.weekly = Math.max(10, +document.getElementById('hg-w').value || 150); p.sleep = Math.max(4, Math.min(12, +document.getElementById('hg-s').value || 8)); p.steps = Math.max(500, +document.getElementById('hg-t').value || 8000);
    A.save(); A.act.closeModal(); A.toast('Goals saved.');
  };

  // demo only: a regular cycle so Maya's tracker has something to show
  if (A.seedDemoDay) A.seedDemoDay('health', function (iso, d) {
    var n = C.diffDays(C.parse('2026-01-05'), C.parse(iso)), len = 29;
    if (((n % len) + len) % len < 5) d.period = 1;
  });
})();
