/* Today (the overview page) (screen id: today). One section per file: see docs/SECTION-GUIDE.md. */
(function () {
  var esc = C.esc, I = Icons.get, A = App;
  var FLOWER = A.FLOWER, moodPicker = A.moodPicker, promptCard = A.promptCard;

  // =====================================================================
  // TODAY
  // =====================================================================
  function heroFlowers(P, freshId) {
    return P.habits.map(function (h) { return { color: FLOWER[h.color], done: A.habitDone(h, C.todayIso()), fresh: h.id === freshId }; });
  }
  function yearLine(P) {
    var ys = A.yearStatus();
    if (ys.before) return ys.days + (ys.days === 1 ? ' day' : ' days') + ' until ' + P.year;
    if (ys.after) return P.year + ' is complete';
    return 'Day ' + ys.n + ' of ' + ys.total;
  }
  function lampList(P, freshId) {
    return P.habits.map(function (h) { return { done: A.habitDone(h, C.todayIso()), fresh: h.id === freshId }; });
  }
  function meadowHero(P) {
    var t = C.today(), ph = C.phase(), summit = P.theme === 'summit';
    return '<div class="hero phase-' + ph + '">' + (summit ? ArtS.hero({ phase: ph, lamps: lampList(P), compact: window.innerWidth < 640 }) : Art.meadow({ phase: ph, flowers: heroFlowers(P), compact: window.innerWidth < 640 })) +
      '<div class="hero-text"><p class="hero-date">' + C.nice(t) + '</p>' +
      '<h1 class="hero-greet">' + C.greeting() + ', ' + esc(P.name) + '</h1>' +
      '<div class="hero-meta"><span class="pill">' + yearLine(P) + '</span>' + (P.word ? '<span class="pill pill-soft">Your word: ' + esc(P.word) + '</span>' : '') + '</div></div></div>';
  }
  function blushHero(P) {
    var t = C.today(), ph = C.phase(), v = P.vision.slice(0, 3);
    var pics = v.map(function (x, i) {
      return '<figure class="snap snap-' + i + '">' + (x.image ? '<img src="' + esc(x.image) + '" alt="">' : Art.scene(x.art)) + '<span class="tape"></span></figure>';
    }).join('');
    return '<div class="bhero"><div class="bhero-top">' + Art.inkSun(ph === 'night') + '<p class="bhero-date">' + C.nice(t).toLowerCase() + '</p></div>' +
      '<h1 class="bhero-title">your ' + P.year + '</h1>' +
      '<p class="bhero-greet">' + C.greeting().toLowerCase() + ', ' + esc(P.name) + '</p>' +
      '<p class="bhero-line">' + yearLine(P).toLowerCase() + (P.word ? ', and your word is <em>' + esc(P.word) + '</em>' : '') + '</p>' +
      '<div class="collage">' + pics + Art.inkSprig() + '</div></div>';
  }
  function top3(P) {
    var d = A.day(null) || {}, list = d.top3 || [];
    var rows = '';
    for (var i = 0; i < 3; i++) {
      var it = list[i] || {};
      rows += '<li class="t3' + (it.d ? ' done' : '') + '"><button class="t3-check" data-act="top3" data-i="' + i + '" aria-label="Mark done">' + A.check(it.d) + '</button>' +
        '<input class="t3-in" value="' + esc(it.t || '') + '" placeholder="' + ['The one thing that matters most', 'Something kind for future you', 'A small win'][i] + '" data-live="top3text" data-i="' + i + '" aria-label="Priority ' + (i + 1) + '"></li>';
    }
    return '<ol class="t3-list">' + rows + '</ol>';
  }
  A.act.top3 = function (el) {
    var d = A.day(null, true), i = +el.getAttribute('data-i'); d.top3 = d.top3 || [];
    d.top3[i] = d.top3[i] || {}; d.top3[i].d = !d.top3[i].d; A.save();
    var li = el.closest('.t3'); li.classList.toggle('done', d.top3[i].d); el.querySelector('.tick').classList.toggle('on', d.top3[i].d);
    if (d.top3[i].d) A.sparkle(el);
  };
  A.act.top3text = function (el) {
    var d = A.day(null, true), i = +el.getAttribute('data-i'); d.top3 = d.top3 || [];
    d.top3[i] = d.top3[i] || {}; d.top3[i].t = el.value; A.save();
  };

  function habitTile(h) {
    var done = A.habitDone(h, C.todayIso());
    var wc = h.per === 'week' ? A.weekCount(h) : 0;
    var sub = h.per === 'week' ? (wc > h.times ? wc + ' times this week' : wc + ' of ' + h.times + ' this week') : (done ? 'Done today' : (h.times > 1 ? h.times + ' times a day' : 'Tap when done'));
    return '<button class="habit tone-' + h.color + (done ? ' done' : '') + '" data-act="habit" data-id="' + h.id + '" aria-pressed="' + done + '">' +
      '<span class="h-ic">' + I(h.icon) + '</span><span class="h-txt"><span class="h-name">' + esc(h.name) + '</span><span class="h-sub">' + sub + '</span></span>' +
      '<span class="h-flower">' + (A.P.theme === 'summit' ? ArtS.tileLantern() : Art.tileFlower(FLOWER[h.color])) + '</span>' + A.check(done) + '</button>';
  }
  A.act.habit = function (el) {
    var P = A.P, h = P.habits.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    var d = A.day(null, true); d.h = d.h || {}; d.h[h.id] = d.h[h.id] ? 0 : 1; A.save();
    var tmp = document.createElement('div'); tmp.innerHTML = habitTile(h); var n = tmp.firstChild;
    el.replaceWith(n);
    if (d.h[h.id]) { n.classList.add('just'); A.sparkle(n.querySelector('.tick')); }
    var hf = document.querySelector('.hero-flowers');
    if (hf) hf.innerHTML = Art.heroFlowers(heroFlowers(P, d.h[h.id] ? h.id : null));
    var hl = document.querySelector('.lamps');
    if (hl) hl.innerHTML = ArtS.lamps(lampList(P, d.h[h.id] ? h.id : null));
    var g = document.querySelector('.garden-count'); if (g) g.textContent = gardenCount(P);
  };
  function gardenCount(P) {
    var n = P.habits.filter(function (h) { return A.habitDone(h, C.todayIso()); }).length;
    return n + ' of ' + P.habits.length + (A.blush() ? ' done' : P.theme === 'summit' ? ' lanterns lit today' : ' flowers planted today');
  }

  function waterCard(P) {
    var g = P.mod.water.glasses, n = (A.day(null) || {}).water || 0;
    return { title: A.blush() ? 'drink water' : 'Drink water', tone: 'blue', cls: 'water', span: 4, leaf: 'R', body:
      '<div class="water-row"><div class="glass-wrap" style="--level-y:' + levelY(n, g) + 'px">' + Art.glass() + '<span class="stream"></span></div>' +
      '<div class="water-info"><p class="big-num"><span class="water-n">' + n + '</span> <span class="of">of ' + g + '</span></p><p class="muted">glasses today</p>' +
      '<div class="btn-row"><button class="btn btn-soft" data-act="pour">' + I('drop') + 'Pour a glass</button><button class="icon-btn" data-act="unpour" aria-label="Remove a glass">' + I('minus') + '</button></div></div></div>' +
      '<div class="pips">' + pips(n, g) + '</div>' };
  }
  function pips(n, g) { var o = ''; for (var i = 0; i < g; i++) o += '<i class="' + (i < n ? 'on' : '') + '"></i>'; return o; }
  function levelY(n, g) { return (144 - Math.min(1, n / g) * 126).toFixed(1); }
  function setWater(n) {
    var P = A.P, d = A.day(null, true); d.water = Math.max(0, Math.min(P.mod.water.glasses + 4, n)); A.save();
    var w = document.querySelector('.glass-wrap'); if (w) w.style.setProperty('--level-y', levelY(d.water, P.mod.water.glasses) + 'px');
    var t = document.querySelector('.water-n'); if (t) t.textContent = d.water;
    var pp = document.querySelector('.pips'); if (pp) pp.innerHTML = pips(d.water, P.mod.water.glasses);
    return d.water;
  }
  A.act.pour = function (el) {
    var w = document.querySelector('.glass-wrap'); w.classList.remove('pouring'); void w.offsetWidth; w.classList.add('pouring');
    setTimeout(function () { var n = setWater(((A.day(null) || {}).water || 0) + 1); if (n === A.P.mod.water.glasses) { A.sparkle(w, true); A.toast('All ' + n + ' glasses. Lovely.'); } }, 380);
  };
  A.act.unpour = function () { setWater(((A.day(null) || {}).water || 0) - 1); };

  function comingUp(P) {
    var t = C.today(), items = [];
    P.dates.forEach(function (d) {
      var nd = C.nextDate(d.date, t), n = C.diffDays(t, nd);
      if (n >= 0 && n <= 60) items.push({ n: n, d: nd, title: d.title, kind: d.kind || 'event' });
    });
    if (A.P.mod.travel) (A.trips ? A.trips() : []).forEach(function (tr) {
      if (!tr.start) return; var nd = C.parse(tr.start), n = C.diffDays(t, nd);
      if (n >= 0 && n <= 120) items.push({ n: n, d: nd, title: tr.place, kind: 'trip' });
    });
    var ys = A.yearStatus(); if (ys.before) items.push({ n: ys.days, d: C.parse(P.year + '-01-01'), title: 'Your ' + P.year + ' begins', kind: 'year' });
    items.sort(function (a, b) { return a.n - b.n; });
    if (!items.length) return A.empty('Nothing in the next two months. Birthdays and trips show up here.');
    return '<ul class="soon">' + items.slice(0, 4).map(function (x) {
      return '<li class="soon-' + x.kind + '"><span class="leafcal"><b>' + x.d.getDate() + '</b><i>' + C.MON[x.d.getMonth()] + '</i></span><span class="soon-t">' + esc(x.title) + '<small>' + C.inDays(x.n) + '</small></span></li>';
    }).join('') + '</ul>';
  }
  A.comingUp = comingUp;

  function headed(P) {
    if (!P.goals.length) return A.empty('Your goals will appear here.');
    return '<div class="headed">' + P.goals.map(function (g) {
      var pr = A.goalProgress(g), nx = A.nextMilestone(g);
      return '<a class="hd tone-' + g.color + '" href="#/goals"><span class="hd-ring">' + C.ring(pr.pct, 58) + '<b>' + Math.round(pr.pct * 100) + '%</b></span>' +
        '<span class="hd-t">' + esc(g.title) + (nx ? '<small>Next: ' + esc(nx.text) + '</small>' : '<small>Every milestone done</small>') + '</span></a>';
    }).join('') + '</div>';
  }

  function weekView(P) {
    var ws = C.weekStart(C.today()), cols = '', t = C.todayIso();
    var H0 = 7, H1 = 22;
    function mins(s) { var p = String(s || '0:0').split(':'); return (+p[0]) + (+p[1] || 0) / 60; }
    for (var i = 0; i < 7; i++) {
      var d = C.addDays(ws, i), k = C.DAYKEYS[i], busy = P.week.busy_days.indexOf(k) >= 0;
      var blocks = P.week.blocks.filter(function (b) { return String(b.day).slice(0, 3).toLowerCase() === k; }).map(function (b) {
        var a = Math.max(H0, mins(b.start)), z = Math.min(H1, mins(b.end || b.start) || a + 1);
        return '<span class="blk tone-' + (b.color || 'sage') + (z - a < 1.6 ? ' short' : '') + '" style="top:' + ((a - H0) / (H1 - H0) * 100).toFixed(1) + '%;height:' + (Math.max(.6, z - a) / (H1 - H0) * 100).toFixed(1) + '%"><b>' + esc(b.title) + '</b><i>' + esc(b.start || '') + '</i></span>';
      }).join('');
      cols += '<div class="wk-col' + (C.iso(d) === t ? ' is-today' : '') + (busy ? ' busy' : '') + '"><p class="wk-h"><span>' + C.DAYS[i].slice(0, 3) + '</span><b>' + d.getDate() + '</b></p><div class="wk-body">' + blocks + '</div></div>';
    }
    return '<div class="week">' + cols + '</div>' + (P.week.note ? '<p class="muted wk-note">' + esc(P.week.note) + '</p>' : '');
  }

  // overall habit consistency heatmap; weeks = number of columns
  function heat(P, weeks, habit) {
    var end = C.today(), start = C.addDays(C.weekStart(end), -7 * (weeks - 1)), cells = '';
    for (var w = 0; w < weeks; w++) for (var i = 0; i < 7; i++) {
      var d = C.addDays(start, w * 7 + i), lvl = 0;
      if (d <= end) {
        var hs = habit ? [habit] : P.habits.filter(function (h) { return h.per === 'day'; });
        if (!hs.length) hs = P.habits;
        var n = hs.filter(function (h) { return A.habitDone(h, C.iso(d)); }).length, f = hs.length ? n / hs.length : 0;
        lvl = f === 0 ? 0 : f < .34 ? 1 : f < .67 ? 2 : f < 1 ? 3 : 4;
      } else lvl = -1;
      cells += '<i class="hc l' + lvl + '" title="' + C.short(d) + '"></i>';
    }
    return '<div class="heat" style="--weeks:' + weeks + '">' + cells + '</div>';
  }
  A.heat = heat;

  function breathe() {
    return '<button class="breathe" data-act="breathe" aria-label="Start a breathing exercise"><span class="b-ring"></span><span class="b-ring b2"></span><span class="b-core"></span>' +
      '<span class="b-txt b-idle">Tap to breathe</span><span class="b-txt b-in">Breathe in</span><span class="b-txt b-out">Breathe out</span></button>';
  }
  A.act.breathe = function (el) { el.classList.toggle('on'); };

  function go(id, label) { return A.go ? A.go(id, A.blush() ? label.toLowerCase() : label) : ''; }

  A.screen('today', { nav: 'Today', title: 'Today', icon: 'sun', group: 'day', render: function (P) {
    var cards = [];
    var blush = A.blush(), ys0 = A.yearStatus();
    if (ys0.before) {
      var steps = [];
      if (P.mod.look_back) steps.push(['lookback', 'Look back at ' + (P.year - 1)]);
      if (P.mod.life_wheel && P.areas.length >= 3) steps.push(['wheel', 'Rate your life wheel']);
      steps.push(['goals', 'Read through your goals']);
      if (P.vision.length) steps.push(['vision', 'Look at your vision board']);
      cards.push({ title: blush ? 'before ' + P.year + ' begins' : 'Before ' + P.year + ' begins', cls: 'starter', span: 12, leaf: 'L', body: '<ol class="steps">' + steps.map(function (x) { return '<li><a href="#/' + x[0] + '">' + x[1] + '</a></li>'; }).join('') + '</ol>' });
    }
    if (blush) cards.push({ title: 'the daily view', cls: 'top3', span: 4, leaf: 'L', body: top3(P) });
    if (P.habits.length) cards.push({ title: blush ? 'habits' : P.theme === 'summit' ? 'Trail lanterns' : 'Habit garden', cls: 'garden', span: 8, leaf: 'R', aside: '<span class="garden-count muted">' + gardenCount(P) + '</span>' + go('habits', 'All habits'), body: '<div class="habits">' + P.habits.map(habitTile).join('') + '</div>' });
    if (P.mod.water) { var wc = waterCard(P); wc.aside = go('health', 'Health'); cards.push(wc); }
    if (!blush) cards.push({ title: 'Top three for today', cls: 'top3', span: 4, leaf: 'L', body: top3(P) });
    if (P.mod.mood) cards.push({ title: blush ? 'how do you feel?' : 'How do you feel?', tone: blush ? '' : 'pink', cls: 'moodcard', span: 4, leaf: 'L', body: moodPicker(null) });
    cards.push({ title: blush ? 'coming up' : 'Coming up', cls: 'soon-card', tone: blush ? '' : 'sand', span: 4, leaf: 'R', aside: go('people', 'People') || go('year', 'Your year'), body: comingUp(P) });
    if (P.mod.journal) { var pc = promptCard(P, 7); pc.aside = (pc.aside || '') + go('journal', 'Journal'); cards.push(pc); }
    if (P.mod.gratitude && A.gratitudeCard) cards.push(A.gratitudeCard(P, 5));
    else cards.push({ title: blush ? 'breathe' : 'Breathe', cls: 'breathe-card', tone: blush ? '' : 'lilac', span: 5, leaf: 'R', body: breathe() });
    if (P.goals.length) cards.push({ title: blush ? 'where you\'re headed' : 'Where you\'re headed', cls: 'headed-card', span: 12, leaf: 'R', aside: go('goals', 'All goals'), body: headed(P) });
    cards.push({ title: blush ? 'this week' : 'Your week', cls: 'week-card', span: 12, leaf: 'L', body: weekView(P) });
    if (P.habits.length) cards.push({ title: blush ? 'consistency' : 'Consistency', sub: 'The last 26 weeks of your daily habits', cls: 'consistency', span: 12, leaf: 'L', aside: go('year', 'Your year'), body: heat(P, 26) });
    return A.page({ hero: blush ? blushHero(P) : meadowHero(P), cards: cards });
  } });
})();
