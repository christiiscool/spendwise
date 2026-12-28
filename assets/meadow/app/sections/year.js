/* Year at a glance (screen id: year). Twelve months coloured by mood, with markers for trips, birthdays and milestones.
   Tap a day for its day sheet. Helpers (art, scan, markers) live in year-kit.js (App.TY).
   Storage: days.<iso> (mood, h, note, star: shared day data), ty_marks (markers you add: [{d, t, k}]). */
(function () {
  var esc = C.esc, I = Icons.get, A = App, TY = A.TY;
  var KIND = { birthday: 'Birthday', anniversary: 'Anniversary', event: 'Event', trip: 'Trip', milestone: 'Milestone' };
  var KIND_IC = { birthday: 'heart', anniversary: 'heart', event: 'calendar', trip: 'plane', milestone: 'star' };
  function lens() { return A._tyLens || 'mood'; }

  function cell(P, iso, d, marks, t) {
    var x = A.day(iso) || {}, fut = iso > t, mk = marks[iso] || [], L = lens(), cls = 'yd';
    if (L === 'mood' && x.mood) cls += ' m' + x.mood;
    if (L === 'habits' && !fut && P.habits.length) { var hc = TY.habitCount(P, x); if (hc) cls += ' hh' + Math.max(1, Math.round(hc / P.habits.length * 4)); }
    if (L === 'moments' && !mk.length && !x.star) cls += ' dim';
    if (iso === t) cls += ' today';
    if (fut) cls += ' fut';
    if (x.star) cls += ' star';
    var trip = mk.filter(function (m) { return m.k === 'trip'; })[0];
    if (trip) cls += ' trip' + (trip.first ? ' trip-s' : '') + (trip.last ? ' trip-e' : '');
    var dot = mk.filter(function (m) { return m.k !== 'trip'; })[0];
    if (dot) cls += ' mk k-' + dot.k;
    var label = C.nice(C.parse(iso)) + (x.mood ? ', felt ' + A.moodWord[x.mood].toLowerCase() : '') + (x.star ? ', a day to remember' : '') + mk.map(function (m) { return ', ' + (m.k === 'trip' ? 'trip to ' : '') + m.t; }).join('');
    return '<button class="' + cls + '" data-act="dayOpen" data-d="' + iso + '" aria-label="' + esc(label) + '"' + (iso === t ? ' aria-current="date"' : '') + '>' + d + (dot ? '<i class="mkd" aria-hidden="true"></i>' : '') + '</button>';
  }

  function monthCard(P, m, marks, t, R) {
    var y = P.year, first = new Date(y, m, 1), off = C.dow(first), n = new Date(y, m + 1, 0).getDate(), cells = '';
    for (var k = 0; k < off; k++) cells += '<span class="yd blank" aria-hidden="true"></span>';
    var list = [];
    for (var d = 1; d <= n; d++) {
      var iso = y + '-' + C.pad(m + 1) + '-' + C.pad(d);
      cells += cell(P, iso, d, marks, t);
      (marks[iso] || []).forEach(function (mk) { if (mk.k !== 'trip' || mk.first) list.push({ d: d, mk: mk }); });
    }
    var ti = C.today(), now = ti.getFullYear() === y && ti.getMonth() === m, past = new Date(y, m + 1, 0) < ti;
    var M = R.months[m], th = TY.theme();
    var meta;
    var good = 0; for (var dd = 1; dd <= n; dd++) { var xx = A.day(y + '-' + C.pad(m + 1) + '-' + C.pad(dd)); if (xx && xx.mood >= 4) good++; }
    meta = past || now ? (good ? good + ' good ' + TY.plural(good, 'day') : M.logged ? M.logged + ' ' + TY.plural(M.logged, 'day') + ' logged' : 'Waiting for you') : (list.length ? list.length + ' ' + TY.plural(list.length, 'date') + ' ahead' : TY.SEASON[m]);
    var foot = list.slice(0, 3).map(function (x) { return '<li class="k-' + x.mk.k + '"><b>' + x.d + '</b>' + I(KIND_IC[x.mk.k] || 'star') + '<span>' + esc(x.mk.t) + '</span></li>'; }).join('') + (list.length > 3 ? '<li class="more">+' + (list.length - 3) + ' more</li>' : '');
    var art = th === 'blush' ? '' : '<div class="tym-art" aria-hidden="true">' + TY.art(m, 'strip') + '</div>';
    var openM = P.mod.monthly ? '<button class="icon-btn tym-open" data-act="tyOpenMonth" data-m="' + (m + 1) + '" aria-label="Open the ' + C.MONTHS[m] + ' page">' + I('right') + '</button>' : '';
    return '<section class="month ty-m' + (now ? ' now' : '') + (past ? ' past' : '') + '" id="ty-m-' + (m + 1) + '" style="--i:' + m + '" aria-label="' + C.MONTHS[m] + '">' + art +
      '<header class="tym-h">' + (th === 'blush' ? TY.art(m, 'sprig') : '') + '<div><h3>' + (th === 'summit' ? '<small>' + C.pad(m + 1) + '</small>' : '') + C.MONTHS[m] + '</h3><p class="tym-meta">' + (now ? '<em>' + (th === 'summit' ? 'Now' : 'This month') + '</em> ' : '') + esc(meta) + '</p></div>' + openM + '</header>' +
      '<div class="mgrid"><span class="dh">M</span><span class="dh">T</span><span class="dh">W</span><span class="dh">T</span><span class="dh">F</span><span class="dh">S</span><span class="dh">S</span>' + cells + '</div>' +
      (foot ? '<ul class="tym-foot">' + foot + '</ul>' : '') + '</section>';
  }

  function legend(P) {
    var L = lens(), out = '';
    if (L === 'mood') out = [1, 2, 3, 4, 5].map(function (i) { return '<span><i class="yd m' + i + '"></i>' + A.moodWord[i] + '</span>'; }).join('');
    if (L === 'habits') out = '<span>Fewer</span>' + [1, 2, 3, 4].map(function (i) { return '<i class="yd hh' + i + '"></i>'; }).join('') + '<span>All habits done</span>';
    out += '<span><i class="yd star"></i>Day to remember</span><span><i class="yd mk k-birthday"><i class="mkd"></i></i>Birthday or date</span>' + (P.mod.travel ? '<span><i class="yd trip trip-s trip-e"></i>Trip</span>' : '') + '<span><i class="yd mk k-milestone"><i class="mkd"></i></i>Milestone</span>';
    return '<div class="legend">' + out + '</div>';
  }

  A.screen('year', { tab: 'Year', nav: 'Year at a glance', title: 'Year at a glance', icon: 'calendar', group: 'plan', rank: 6, render: function (P) {
    var y = P.year, t = C.todayIso(), marks = TY.marks(P), R = TY.scan(P), ys = A.yearStatus(), th = TY.theme(), L = lens();
    var months = []; for (var m = 0; m < 12; m++) months.push(monthCard(P, m, marks, t, R));
    var tripN = 0, dateN = P.dates.length, mine = TY.st().arr('ty_marks').length;
    Object.keys(marks).forEach(function (k) { marks[k].forEach(function (x) { if (x.k === 'trip' && x.first) tripN++; }); });
    var stats = [
      [ys.before ? ys.days : ys.after ? ys.total : ys.n, ys.before ? 'days to go' : ys.after ? 'days lived' : 'days in', 'sun'],
      [R.logged, 'days logged', 'pen'],
      [R.great, 'great days', 'heart'],
      [R.stars.length, TY.plural(R.stars.length, 'day') + ' to remember', 'star'],
      tripN ? [tripN, TY.plural(tripN, 'trip'), 'plane'] : null,
      [dateN + mine, 'dates and milestones', 'calendar']
    ].filter(Boolean).map(function (s) { return '<li>' + I(s[2]) + '<b>' + s[0] + '</b><span>' + s[1] + '</span></li>'; }).join('');
    var best = R.bestMonth != null ? C.MONTHS[R.bestMonth] : '';
    var cap = R.moodn ? 'Each point is a month\'s average mood' + (best ? '. ' + best + ' has been your brightest so far.' : '.') : 'Log how a day felt (tap any day) and the shape of your year draws itself here.';
    var lede = ys.before ? ys.days + ' days until ' + y + ' begins. Tap any day to plan ahead.' : ys.after ? 'The whole of ' + y + ', coloured by how it felt.' : 'Day ' + ys.n + ' of ' + ys.total + '. Every square is a day: tap one to see it, change how it felt, or add a milestone.';
    var seg = '<div class="seg ty-lens" role="group" aria-label="Colour the days by">' + [['mood', 'Mood'], ['habits', 'Habits'], ['moments', 'Moments']].map(function (b) { return '<button class="' + (L === b[0] ? 'on' : '') + '" aria-pressed="' + (L === b[0]) + '" data-act="tyLens" data-l="' + b[0] + '">' + b[1] + '</button>'; }).join('') + '</div>';
    var jump = '<nav class="ty-jump" aria-label="Jump to a month">' + C.MON.map(function (mn, k) { return '<a href="#/year" data-act="tyJump" data-m="' + (k + 1) + '"' + (C.today().getMonth() === k && C.today().getFullYear() === y ? ' class="now"' : '') + '>' + mn + '</a>'; }).join('') + '</nav>';
    var hero = '<section class="ty-hero" data-reveal><div class="ty-shape-wrap">' + TY.shape(P, R) + '</div><p class="ty-cap">' + esc(cap) + '</p><ul class="ty-stats">' + stats + '</ul></section>';
    var tools = '<div class="ty-tools">' + seg + legend(P) + '<button class="btn btn-soft ty-add" data-act="dayOpen" data-d="' + (ys.before ? y + '-01-01' : ys.after ? y + '-12-31' : t) + '">' + I('plus') + 'Add a milestone</button></div>';
    var title = '<header class="ph ty-head"><p class="ty-kicker">' + (th === 'summit' ? 'Field log · ' + y : th === 'blush' ? 'my year' : 'Your year') + '</p><h1 class="pt">' + (th === 'blush' ? y + ' at a glance' : y + ' at a glance') + '</h1><p class="ty-lede">' + lede + '</p>' + (ys.before || ys.after ? '' : '<div class="yprog" aria-hidden="true"><span style="width:' + (ys.frac * 100).toFixed(1) + '%"></span></div>') + '</header>';
    if (th === 'blush') {
      return '<div class="spread spread-year ty-year"><div class="leaf leaf-l">' + title + hero + jump + '<div class="months ty-months">' + months.slice(0, 6).join('') + '</div></div><div class="spine" aria-hidden="true"></div><div class="leaf leaf-r">' + tools + '<div class="months ty-months">' + months.slice(6).join('') + '</div></div></div>';
    }
    return '<div class="ty-year">' + title + hero + tools + jump + '<div class="months ty-months">' + months.join('') + '</div></div>';
  }, after: function (main) {
    TY.reveal(main);
    if (A._tyJumpTo) { var el = document.getElementById('ty-m-' + A._tyJumpTo); A._tyJumpTo = 0; if (el) el.scrollIntoView({ block: 'start' }); }
    if (!A._tyYearKeys) {
      A._tyYearKeys = 1;
      document.addEventListener('keydown', function (e) {
        var k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
        if (!k) return;
        var tg = e.target;
        if (tg.classList && tg.classList.contains('yd') && tg.getAttribute('data-d') && tg.closest('.ty-months')) {
          var nx = C.iso(C.addDays(C.parse(tg.getAttribute('data-d')), k)), b = document.querySelector('.ty-months [data-d="' + nx + '"]');
          if (b) { e.preventDefault(); b.focus(); }
          return;
        }
        var sh = document.querySelector('#modal.open .ty-sheet');
        if (sh && (k === 1 || k === -1) && !/INPUT|TEXTAREA|SELECT/.test(tg.tagName)) { e.preventDefault(); openDay(C.iso(C.addDays(C.parse(sh.getAttribute('data-d')), k))); }
      });
    }
  } });

  A.act.tyLens = function (el) { A._tyLens = el.getAttribute('data-l'); A.render(); };
  A.act.tyJump = function (el) { var e = document.getElementById('ty-m-' + el.getAttribute('data-m')); if (e) e.scrollIntoView({ behavior: TY.reduced() ? 'auto' : 'smooth', block: 'start' }); };
  A.act.tyOpenMonth = function (el) { A._tyMonth = +el.getAttribute('data-m'); location.hash = '#/months'; };

  // ---------------------------------------------------------------- the day sheet
  function openDay(iso) {
    var P = A.P, date = C.parse(iso), d = A.day(iso) || {}, marks = TY.marks(P)[iso] || [], t = C.today(), diff = C.diffDays(t, date);
    if (date.getFullYear() !== P.year) return;
    var when = diff === 0 ? 'Today' : diff === -1 ? 'Yesterday' : diff === 1 ? 'Tomorrow' : diff < 0 ? -diff + ' days ago' : 'In ' + diff + ' days';
    var hs = P.habits.map(function (h) {
      var on = !!(d.h && d.h[h.id]);
      return '<button class="dhab tone-' + h.color + (on ? ' on' : '') + '" data-act="dayHabit" data-d="' + iso + '" data-id="' + h.id + '" aria-pressed="' + on + '">' + A.check(on) + '<span>' + esc(h.name) + '</span></button>';
    }).join('');
    var mk = marks.map(function (m) {
      return '<li class="k-' + m.k + '">' + I(KIND_IC[m.k] || 'star') + '<span><small>' + KIND[m.k] + '</small>' + esc(m.t) + '</span>' + (m.mine != null ? '<button class="icon-btn" data-act="tyMarkDel" data-i="' + m.mine + '" data-d="' + iso + '" aria-label="Remove ' + esc(m.t) + '">' + I('close') + '</button>' : '') + '</li>';
    }).join('');
    var facts = [];
    if (d.water) facts.push(I('drop') + d.water + ' ' + TY.plural(d.water, 'glass', 'glasses'));
    if (d.sleep) facts.push(I('sleep') + d.sleep + 'h sleep');
    if (d.steps) facts.push(I('walk') + d.steps.toLocaleString('en-GB') + ' steps');
    (d.wo || []).forEach(function (w) { facts.push(I('dumbbell') + esc(w.k) + ' ' + (w.m || '') + (w.m ? ' min' : '')); });
    if (d.nospend) facts.push(I('jar') + 'No-spend day');
    var grat = (d.grat || []).filter(Boolean);
    var past = diff <= 0;
    var kind = A._tyKind || 'milestone';
    A.modal('<div class="ty-sheet" data-d="' + iso + '">' +
      '<div class="tys-top"><button class="icon-btn" data-act="tyDayGo" data-d="' + C.iso(C.addDays(date, -1)) + '" aria-label="Previous day">' + I('left') + '</button>' +
      '<div class="tys-date"><p class="muted">' + C.DAYS[C.dow(date)] + ' · ' + when + '</p><h2 class="modal-t">' + date.getDate() + ' ' + C.MONTHS[date.getMonth()] + '</h2></div>' +
      '<button class="icon-btn" data-act="tyDayGo" data-d="' + C.iso(C.addDays(date, 1)) + '" aria-label="Next day">' + I('right') + '</button></div>' +
      (mk ? '<ul class="tys-marks">' + mk + '</ul>' : '') +
      (P.mod.mood && past ? '<h3 class="mini-h">How it felt</h3>' + A.moodPicker(iso) : '') +
      (hs && past ? '<h3 class="mini-h">Habits</h3><div class="dhabs">' + hs + '</div>' : '') +
      (facts.length ? '<p class="tys-facts">' + facts.map(function (f) { return '<span>' + f + '</span>'; }).join('') + '</p>' : '') +
      (d.j ? '<h3 class="mini-h">From your journal</h3><p class="quote">' + esc(d.j) + '</p>' : '') +
      (grat.length ? '<h3 class="mini-h">Good things</h3><p class="tys-grat">' + grat.map(function (g) { return '<span>' + esc(g) + '</span>'; }).join('') + '</p>' : '') +
      '<h3 class="mini-h">' + (past ? 'A note about this day' : 'A note for this day') + '</h3><textarea class="lined" rows="2" data-in="text" data-path="days.' + iso + '.note" placeholder="' + (past ? 'Anything to remember about this day' : 'Something to look forward to') + '">' + esc(d.note || '') + '</textarea>' +
      '<h3 class="mini-h">Add a marker</h3><div class="tys-add"><div class="tys-kinds" role="radiogroup" aria-label="Kind of marker">' + ['milestone', 'event', 'birthday'].map(function (k) { return '<button class="' + (kind === k ? 'on' : '') + '" role="radio" aria-checked="' + (kind === k) + '" data-act="tyKind" data-k="' + k + '">' + I(KIND_IC[k]) + KIND[k] + '</button>'; }).join('') + '</div>' +
      '<div class="tys-row"><input id="tys-in" data-enter="tyMarkAdd" data-d="' + iso + '" maxlength="60" placeholder="' + (kind === 'birthday' ? 'Whose birthday?' : kind === 'event' ? 'What\'s happening?' : 'First 5K, new job, moved house') + '" aria-label="Marker title"><button class="btn btn-on" data-act="tyMarkAdd" data-d="' + iso + '">' + I('plus') + 'Add</button></div></div>' +
      (past ? '<button class="btn ' + (d.star ? 'btn-on' : 'btn-soft') + ' tys-star" data-act="dayStar" data-d="' + iso + '" aria-pressed="' + !!d.star + '">' + I('star') + (d.star ? 'A day to remember' : 'Mark as a day to remember') + '</button>' : '') +
      '</div>');
  }
  A.openDay = openDay;
  A.act.dayOpen = function (el) { openDay(el.getAttribute('data-d')); };
  A.act.tyDayGo = function (el) { var iso = el.getAttribute('data-d'); if (C.parse(iso).getFullYear() !== A.P.year) { A.toast('That is the edge of ' + A.P.year + '.'); return; } openDay(iso); };
  A.act.tyKind = function (el) {
    A._tyKind = el.getAttribute('data-k');
    el.parentNode.querySelectorAll('button').forEach(function (b) { var on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    var inp = document.getElementById('tys-in'); if (inp) { inp.placeholder = A._tyKind === 'birthday' ? 'Whose birthday?' : A._tyKind === 'event' ? 'What\'s happening?' : 'First 5K, new job, moved house'; inp.focus(); }
  };
  A.act.tyMarkAdd = function (el) {
    var iso = el.getAttribute('data-d'), inp = document.getElementById('tys-in'), v = inp && inp.value.trim();
    if (!v) { if (inp) { inp.focus(); inp.classList.add('nudge'); setTimeout(function () { inp.classList.remove('nudge'); }, 500); } return; }
    TY.st().arr('ty_marks').push({ d: iso, t: v, k: A._tyKind || 'milestone' }); A.save();
    openDay(iso);
    var li = document.querySelector('.tys-marks li:last-child'); if (li) { li.classList.add('pop'); A.sparkle(li, true); }
    A.toast('Added to ' + C.short(C.parse(iso)));
  };
  A.act.tyMarkDel = function (el) {
    var arr = TY.st().arr('ty_marks'), i = +el.getAttribute('data-i'), gone = arr[i]; arr.splice(i, 1); A.save();
    openDay(el.getAttribute('data-d')); A.toast('Removed "' + (gone && gone.t) + '"');
  };
  A.act.dayHabit = function (el) {
    var d = A.day(el.getAttribute('data-d'), true), id = el.getAttribute('data-id'); d.h = d.h || {}; d.h[id] = d.h[id] ? 0 : 1; A.save();
    el.classList.toggle('on', !!d.h[id]); el.setAttribute('aria-pressed', !!d.h[id]); el.querySelector('.tick').classList.toggle('on', !!d.h[id]);
    if (d.h[id]) A.sparkle(el.querySelector('.tick'));
  };
  A.act.dayStar = function (el) {
    var d = A.day(el.getAttribute('data-d'), true); d.star = d.star ? 0 : 1; A.save();
    el.className = 'btn ' + (d.star ? 'btn-on' : 'btn-soft') + ' tys-star'; el.setAttribute('aria-pressed', !!d.star); el.innerHTML = I('star') + (d.star ? 'A day to remember' : 'Mark as a day to remember');
    if (d.star) A.sparkle(el, true);
  };

  // demo: moods follow the seasons a little, so the shape of Maya's year has hills and valleys
  var BIAS = [-.9, -.7, -.3, .1, .4, .9, .8, .6, .2, 0, -.4, .2];
  A.seedDemoDay('year', function (iso, d, r, isToday) {
    if (isToday || !d.mood) return;
    var m = +iso.slice(5, 7) - 1;
    d.mood = Math.max(1, Math.min(5, Math.round(d.mood + BIAS[m] + (r('ty') - .5) * .5)));
  });
  // demo: a few milestones of Maya's own, so markers show
  A.seedDemoFor('year', function (P, S) {
    var y = P.year, arr = S.arr('ty_marks');
    if (arr.length) return;
    arr.push({ d: y + '-02-21', t: 'Ran 3K without stopping', k: 'milestone' }, { d: y + '-04-09', t: 'Flights to Lisbon booked', k: 'milestone' }, { d: y + '-05-22', t: 'Pottery class with Jo', k: 'event' }, { d: y + '-08-14', t: 'Perseids picnic', k: 'event' });
    var d = S.day(y + '-02-21', true); d.star = 1; d.note = 'Three whole kilometres. Cried a bit at the end.';
  });
})();
