/* Habits (screen id: habits). One section per file.
   Saves in the planner store (localStorage) under its own keys:
     hab_list   the habits as edited in the app (replaces the planner file's list once you add, edit or reorder)
     hab_seen   habit ids from the planner file already merged, so new ones Claude adds later still appear
   Daily ticks stay in days.<iso>.h[<habit id>] (shared with Today, Year and the demo). */
(function () {
  var esc = C.esc, I = Icons.get, A = App;
  var MILE_D = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 250, 300, 365];
  var MILE_W = [2, 4, 8, 12, 16, 26, 39, 52];
  var ICONS = ['walk', 'shoe', 'dumbbell', 'lotus', 'breathe', 'drop', 'apple', 'cup', 'sleep', 'moon', 'sun', 'book', 'pen', 'phone', 'music', 'brush', 'camera', 'globe', 'code', 'people', 'heart', 'home', 'jar', 'sprout', 'leaf', 'flower', 'star', 'spark', 'clock'];
  var COLOR_NAMES = { blue: 'Blue', pink: 'Pink', lilac: 'Lilac', sage: 'Sage', sand: 'Sand', peach: 'Peach' };
  var weekOff = 0, arrange = false;
  var reduce = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  function theme() { return A.P.theme; }

  // ---------- the habit list: planner file first, then your edits ----------
  var applyPlanner = A.applyPlanner;
  A.applyPlanner = function (raw) {
    try {
      var st = C.store.state;
      if (raw && st && Array.isArray(st.hab_list)) {
        var seen = st.hab_seen || [], list = st.hab_list.slice();
        (raw.habits || []).forEach(function (h) {
          if (typeof h === 'string') h = { name: h };
          var id = h.id || C.slug(h.name);
          if (seen.indexOf(id) < 0 && !list.some(function (x) { return x.id === id; })) list.push(h);
        });
        raw = Object.assign({}, raw, { habits: list });
      }
    } catch (e) { }
    return applyPlanner.call(this, raw);
  };
  function persist() {
    var S = C.store.state;
    S.hab_list = A.P.habits.map(function (h) { return { id: h.id, name: h.name, icon: h.icon, color: h.color, target: { per: h.per, times: h.times } }; });
    var seen = S.hab_seen || [];
    ((window.PLANNER && window.PLANNER.habits) || []).forEach(function (h) { var id = (h && h.id) || C.slug(typeof h === 'string' ? h : h.name); if (seen.indexOf(id) < 0) seen.push(id); });
    S.hab_seen = seen;
    A.save();
  }

  // ---------- numbers ----------
  function done(h, iso) { return A.habitDone(h, iso); }
  function yearDays(P) { var y = P.year, t = C.today(), s = C.parse(y + '-01-01'); if (t < s) return 0; return Math.min(C.daysInYear(y), C.diffDays(s, t) + 1); }
  function stats(P, h) {
    var y = P.year, s = C.parse(y + '-01-01'), n = yearDays(P), total = 0, best = 0, run = 0, runs = {};
    for (var i = 0; i < n; i++) { var iso = C.iso(C.addDays(s, i)); if (done(h, iso)) { total++; run++; runs[iso] = run; if (run > best) best = run; } else run = 0; }
    var st = A.streak(h), bestW = 0;
    if (h.per === 'week') {
      var cur = 0, ws = C.weekStart(s);
      for (var w = 0; w < 54; w++) { var d = C.addDays(ws, w * 7); if (d > C.today()) break; if (A.weekCount(h, d) >= h.times) { cur++; if (cur > bestW) bestW = cur; } else if (C.weekStart(C.today()).getTime() !== d.getTime()) cur = 0; }
    }
    var expected = h.per === 'week' ? Math.max(1, Math.ceil(n / 7) * h.times) : Math.max(1, n);
    return { now: st.now, unit: st.unit, best: h.per === 'week' ? bestW : best, bestUnit: h.per === 'week' ? 'weeks' : 'days', total: total, rate: Math.min(1, total / expected), runs: runs };
  }
  function milestones(h) { return h.per === 'week' ? MILE_W : MILE_D; }
  function nextMile(h, now) { var m = milestones(h); for (var i = 0; i < m.length; i++) if (m[i] > now) return m[i]; return null; }
  function freq(h) { return h.per === 'week' ? h.times + (h.times === 1 ? ' time' : ' times') + ' a week' : 'Every day'; }
  function lvl(run) { return run >= 14 ? 4 : run >= 7 ? 3 : run >= 3 ? 2 : 1; }

  // ---------- themed marks ----------
  function bloom(color, r) {
    var p = '';
    for (var i = 0; i < 5; i++) { var a = (i * 72 - 90) * Math.PI / 180, x = (Math.cos(a) * r * .55).toFixed(2), y = (Math.sin(a) * r * .55).toFixed(2); p += '<ellipse cx="' + x + '" cy="' + y + '" rx="' + (r * .48).toFixed(2) + '" ry="' + (r * .38).toFixed(2) + '" transform="rotate(' + (i * 72) + ' ' + x + ' ' + y + ')" fill="' + color + '"/>'; }
    return p + '<circle r="' + (r * .3).toFixed(2) + '" fill="#F6CF62"/>';
  }
  function hatch(seed) {
    var o = '', r = C.hash(seed);
    for (var i = -4; i < 6; i++) o += '<path d="M' + (i * 5 - 2) + ' 30 L' + (i * 5 + 22) + ' 4"/>';
    return '<g class="bj-hatch" style="--r:' + ((r - .5) * 6).toFixed(1) + 'deg">' + o + '</g>';
  }
  // one square in the week view: on, today, future
  function mark(h, on, iso) {
    var t = theme();
    if (t === 'summit') {
      return '<svg class="wk-mark" viewBox="-17 -20 34 36" aria-hidden="true"><circle class="wl-glow" r="15" cy="-2"/>' +
        '<path d="M0 -17 V-13 M-4.5 -12 Q0 -16 4.5 -12" class="wl-wire"/><rect x="-5.5" y="-12" width="11" height="14" rx="3" class="wl-body"/>' +
        '<path d="M-6.5 2 H6.5 L4.5 6 H-4.5Z" class="wl-base"/><path class="wl-flame" d="M0 -9 C 2.3 -6.2 2.3 -2.8 0 -1.8 C -2.3 -2.8 -2.3 -6.2 0 -9Z"/></svg>';
    }
    if (t === 'blush') {
      var r = ((C.hash(h.id + iso) - .5) * 7).toFixed(1);
      return '<svg class="wk-mark" viewBox="0 0 34 34" aria-hidden="true"><g transform="rotate(' + r + ' 17 17)"><clipPath id="bc' + h.id + iso + '"><rect x="5" y="5" width="24" height="24" rx="2"/></clipPath>' +
        '<g clip-path="url(#bc' + h.id + iso + ')" class="bj-fill">' + hatch(h.id + iso).replace('<g class="bj-hatch"', '<g class="bj-hatch" transform="translate(5 2)"') + '</g>' +
        '<path class="bj-box" d="M5.4 5.8 C 12 5 22 5.4 28.6 5.2 C 28.9 12 29 22 28.5 28.7 C 21 29 12 28.6 5.3 28.9 C 5 22 5.3 12 5.4 5.8Z"/></g></svg>';
    }
    return '<svg class="wk-mark" viewBox="-17 -17 34 34" aria-hidden="true"><circle r="14.5" class="mm-ring"/><g class="mm-bloom">' + bloom(A.FLOWER[h.color], 11) + '</g>' +
      '<g class="mm-sprout"><path d="M0 6 C -.5 2 .5 -1 0 -4" /><path d="M0 0 C 3 -3 6 -2.5 6.5 -1 C 4 .5 1.5 .5 0 0Z" class="mm-leaf"/><path d="M0 -1 C -3 -4 -6 -3.5 -6.3 -2 C -4 -.5 -1.5 -.5 0 -1Z" class="mm-leaf"/></g></svg>';
  }
  // the hero plot for one habit (flower, stamp or lantern)
  function plotArt(h, on, now) {
    var t = theme(), grow = Math.min(now, 30);
    if (t === 'summit') {
      var ph = 60 + grow * 3.1;
      return '<svg class="plot-art" viewBox="-40 -170 80 176" aria-hidden="true"><defs><radialGradient id="lg' + h.id + '"><stop offset="0" stop-color="#FFD98A" stop-opacity=".95"/><stop offset=".45" stop-color="#FFB24A" stop-opacity=".35"/><stop offset="1" stop-color="#FFB24A" stop-opacity="0"/></radialGradient></defs>' +
        '<path d="M-30 4 Q0 -6 30 4" class="pl-ground"/><path d="M0 2 V' + (-ph) + ' H12 V' + (-ph + 6) + '" class="pl-post"/>' +
        '<g transform="translate(12 ' + (-ph + 6) + ')"><circle class="pl-glow" cy="15" r="34" fill="url(#lg' + h.id + ')"/><path d="M-6 6 Q0 1 6 6" class="pl-wire"/><rect x="-7" y="6" width="14" height="18" rx="3.5" class="pl-body"/>' +
        '<path d="M-8.5 24 H8.5 L6 29 H-6Z" class="pl-base"/><path class="pl-flame" d="M0 10 C 3 13.5 3 18 0 19.5 C -3 18 -3 13.5 0 10Z"/></g></svg>';
    }
    if (t === 'blush') {
      var rot = ((C.hash(h.id + 'st') - .5) * 16).toFixed(1), id = 'sp' + h.id, nm = esc(h.name.toLowerCase());
      return '<svg class="plot-art" viewBox="-60 -60 120 120" aria-hidden="true"><defs><path id="' + id + '" d="M-40 0 A40 40 0 1 1 40 0 A40 40 0 1 1 -40 0"/></defs>' +
        '<g class="st" transform="rotate(' + rot + ')"><circle r="54" class="st-o"/><circle r="47" class="st-i"/>' +
        '<text class="st-t"><textPath href="#' + id + '" startOffset="25%" text-anchor="middle">' + nm + '</textPath></text>' +
        '<g transform="translate(-14 -14) scale(1.17)" class="st-ic">' + I(h.icon).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</g></g></svg>';
    }
    var H = 58 + grow * 3.4, c = A.FLOWER[h.color];
    return '<svg class="plot-art" viewBox="-40 -170 80 176" aria-hidden="true"><ellipse cx="0" cy="3" rx="26" ry="5" class="pl-soil"/>' +
      '<g class="pl-plant"><path d="M0 2 C -3 ' + (-H * .35) + ' 3 ' + (-H * .7) + ' 0 ' + (-H) + '" class="pl-stem"/>' +
      '<path d="M0 ' + (-H * .3) + ' C 8 ' + (-H * .3 - 8) + ' 16 ' + (-H * .3 - 6) + ' 17 ' + (-H * .3 - 1) + ' C 11 ' + (-H * .3 + 3) + ' 5 ' + (-H * .3 + 2) + ' 0 ' + (-H * .3) + 'Z" class="pl-leaf"/>' +
      '<path d="M0 ' + (-H * .55) + ' C -8 ' + (-H * .55 - 8) + ' -15 ' + (-H * .55 - 6) + ' -16 ' + (-H * .55 - 1) + ' C -10 ' + (-H * .55 + 3) + ' -4 ' + (-H * .55 + 2) + ' 0 ' + (-H * .55) + 'Z" class="pl-leaf l2"/>' +
      '<g transform="translate(0 ' + (-H) + ')"><g class="pl-open">' + bloom(c, 17) + '</g><g class="pl-bud"><path d="M0 4 C -7 0 -6 -10 0 -14 C 6 -10 7 0 0 4Z" fill="' + c + '"/><path d="M0 4 C -4 1 -4 -5 -2 -8" stroke="rgba(255,255,255,.5)" stroke-width="1.2" fill="none"/></g></g></g></svg>';
  }

  // ---------- pieces ----------
  function hero(P) {
    var td = C.todayIso(), n = P.habits.filter(function (h) { return done(h, td); }).length, t = theme();
    var yd = C.iso(C.addDays(C.today(), -1));
    var missed = P.habits.filter(function (h) { return h.per === 'day' && !done(h, yd) && !done(h, td); });
    var lead = t === 'summit' ? n + ' of ' + P.habits.length + ' lanterns lit' : t === 'blush' ? n + ' of ' + P.habits.length + ' stamped today' : n + ' of ' + P.habits.length + ' in bloom';
    var gentle = n === P.habits.length && n ? (t === 'summit' ? 'Every lantern is lit. The whole trail glows tonight.' : t === 'blush' ? 'every one stamped. what a lovely page.' : 'Everything is in bloom today. Lovely.')
      : missed.length ? (A.blush() ? 'missed yesterday? no guilt. ' : 'Missed yesterday? No guilt. ') + esc(missed[0].name) + (missed.length > 1 ? ' and ' + (missed.length - 1) + ' more' : '') + (A.blush() ? ' can start fresh today.' : ' can start fresh today. One square is all it takes.')
      : (t === 'summit' ? 'Tap a lantern to light it for today.' : t === 'blush' ? 'tap a stamp when it\'s done.' : 'Tap a flower when you have done it today.');
    var plots = P.habits.map(function (h) {
      var on = done(h, td), st = A.streak(h);
      return '<button class="plot tone-' + h.color + (on ? ' on' : '') + '" data-act="habPlot" data-id="' + h.id + '" aria-pressed="' + on + '" aria-label="' + esc(h.name) + (on ? ', done today' : ', not done yet today') + '">' +
        plotArt(h, on, st.now) + '<span class="plot-n">' + esc(h.name) + '</span><span class="plot-s">' + (st.now ? st.now + ' ' + st.unit : (A.blush() ? 'fresh start' : 'Fresh start')) + '</span></button>';
    }).join('');
    var bg = t === 'summit' ? summitBack() : t === 'blush' ? '' : meadowBack();
    return '<div class="hab-hero" id="hab-hero">' + bg + '<div class="hh-top"><div><p class="hh-lead">' + lead + '</p><p class="hh-gentle">' + gentle + '</p></div>' +
      '<button class="btn btn-soft hh-add" data-act="habNew">' + I('plus') + (A.blush() ? 'add a habit' : 'Add a habit') + '</button></div>' +
      '<div class="plots" style="--n:' + Math.max(1, P.habits.length) + '">' + plots + '</div></div>';
  }
  function meadowBack() {
    return '<svg class="hh-back" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="hhsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCEBF6"/><stop offset="1" stop-color="#F5F1E4"/></linearGradient></defs>' +
      '<rect width="1000" height="300" fill="url(#hhsky)"/>' +
      '<path d="M0 190 C 160 150 300 170 450 160 S 760 130 1000 168 V300 H0Z" fill="#D7E6CF"/><path d="M0 230 C 200 200 380 222 560 210 S 860 196 1000 214 V300 H0Z" fill="#C3DBB8"/>' +
      '<path d="M0 262 C 240 248 520 258 1000 250 V300 H0Z" fill="#B3D1A6"/></svg>';
  }
  function summitBack() {
    var stars = '';
    for (var i = 0; i < 34; i++) stars += '<circle cx="' + (C.hash('sx' + i) * 1000).toFixed(0) + '" cy="' + (C.hash('sy' + i) * 120).toFixed(0) + '" r="' + (C.hash('sr' + i) * 1.2 + .4).toFixed(1) + '" class="' + (i % 4 ? '' : 'twk') + '"/>';
    return '<svg class="hh-back" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="hhn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16202B"/><stop offset=".7" stop-color="#22344A"/><stop offset="1" stop-color="#2C4257"/></linearGradient></defs>' +
      '<rect width="1000" height="300" fill="url(#hhn)"/><g fill="#EDE5D6" opacity=".7">' + stars + '</g>' +
      '<path d="M0 200 L90 150 L160 176 L260 112 L340 160 L430 120 L520 168 L640 96 L720 140 L820 108 L900 150 L1000 128 V300 H0Z" fill="#2B3E52"/>' +
      '<path d="M640 96 L662 110 L650 108 L640 116 L628 108 L618 112Z M260 112 L276 124 L262 121 L252 128Z" fill="#DCE3EA" opacity=".55"/>' +
      '<path d="M0 238 L120 206 L230 226 L360 190 L470 222 L600 196 L760 230 L880 204 L1000 222 V300 H0Z" fill="#20303F"/>' +
      '<path d="M0 270 C 250 256 600 266 1000 258 V300 H0Z" fill="#1A2633"/></svg>';
  }

  function weekCard(P) {
    var ws = C.addDays(C.weekStart(C.today()), weekOff * 7), td = C.todayIso(), head = '';
    for (var i = 0; i < 7; i++) {
      var d = C.addDays(ws, i), iso = C.iso(d);
      head += '<span class="wk-day' + (iso === td ? ' is-today' : '') + '"><b>' + C.DAYS[C.dow(d)].slice(0, A.blush() ? 3 : 1).toLowerCase().replace(/^./, function (c) { return A.blush() ? c : c.toUpperCase(); }) + '</b><i>' + d.getDate() + '</i></span>';
    }
    var rows = P.habits.map(function (h, k) { return weekRow(P, h, ws, k); }).join('');
    var label = weekOff === 0 ? (A.blush() ? 'this week' : 'This week') : weekOff === -1 ? (A.blush() ? 'last week' : 'Last week') : A.range(ws, C.addDays(ws, 6));
    var nav = '<div class="wk-nav"><button class="icon-btn" data-act="habWeek" data-v="-1" aria-label="Previous week">' + I('left') + '</button><span class="wk-label">' + label + '</span>' +
      '<button class="icon-btn" data-act="habWeek" data-v="1" aria-label="Next week"' + (weekOff >= 0 ? ' disabled' : '') + '>' + I('right') + '</button>' +
      (weekOff ? '<button class="btn btn-quiet wk-now" data-act="habWeek" data-v="0">' + (A.blush() ? 'back to now' : 'Back to now') + '</button>' : '') + '</div>';
    var aside = '<button class="btn btn-quiet wk-arr' + (arrange ? ' on' : '') + '" data-act="habArrange" aria-pressed="' + arrange + '">' + (arrange ? (A.blush() ? 'done' : 'Done') : (A.blush() ? 'arrange' : 'Arrange')) + '</button>';
    if (!P.habits.length) return { title: A.T('Your habits'), span: 12, leaf: 'L', cls: 'hab-week', id: 'hab-week', body: emptyState() };
    return { title: A.T('Your week'), span: 12, leaf: 'L', cls: 'hab-week' + (arrange ? ' arranging' : ''), id: 'hab-week', aside: aside,
      body: nav + '<div class="wk-grid" role="table" aria-label="Habits this week"><div class="wk-row wk-head" role="row"><span class="wk-name"></span>' + head + '<span class="wk-sum"></span></div>' + rows + '</div>' +
        (P.habits.length ? '' : emptyState()) };
  }
  function weekRow(P, h, ws, k) {
    var cells = '', td = C.today(), n = 0;
    for (var i = 0; i < 7; i++) {
      var d = C.addDays(ws, i), iso = C.iso(d), on = done(h, iso), fut = d > td; if (on) n++;
      cells += '<button class="wk-cell' + (on ? ' on' : '') + (iso === C.todayIso() ? ' is-today' : '') + (fut ? ' fut' : '') + '"' + (fut ? ' disabled' : ' data-act="habCell" data-id="' + h.id + '" data-d="' + iso + '"') +
        ' aria-pressed="' + on + '" aria-label="' + esc(h.name) + ', ' + C.nice(d) + (on ? ', done' : '') + '">' + mark(h, on, iso) + '</button>';
    }
    var st = A.streak(h), goal = h.per === 'week' ? h.times : 7, met = n >= goal;
    var sum = h.per === 'week' ? n + '/' + h.times : n + '/7';
    return '<div class="wk-row tone-' + h.color + '" role="row" id="wr-' + h.id + '"><span class="wk-name">' +
      (arrange ? '<span class="wk-move"><button class="icon-btn" data-act="habMove" data-id="' + h.id + '" data-v="-1" aria-label="Move ' + esc(h.name) + ' up"' + (k === 0 ? ' disabled' : '') + '>' + arrow(-1) + '</button><button class="icon-btn" data-act="habMove" data-id="' + h.id + '" data-v="1" aria-label="Move ' + esc(h.name) + ' down"' + (k === P.habits.length - 1 ? ' disabled' : '') + '>' + arrow(1) + '</button></span>' : '') +
      '<button class="wk-edit" data-act="habEdit" data-id="' + h.id + '" aria-label="Edit ' + esc(h.name) + '"><span class="h-ic">' + I(h.icon) + '</span><span class="wk-nt"><b>' + esc(h.name) + '</b><small>' +
      (st.now ? streakWord(st) : freq(h)) + '</small></span></button></span>' + cells +
      '<span class="wk-sum' + (met ? ' met' : '') + '" title="' + (h.per === 'week' ? 'Done ' + n + ' of ' + h.times + ' this week' : n + ' of 7 days') + '">' + sum + '</span></div>';
  }
  function arrow(v) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + (v < 0 ? 'M6 14l6-6 6 6' : 'M6 10l6 6 6-6') + '"/></svg>'; }
  function streakWord(st) { return theme() === 'summit' ? st.now + ' ' + st.unit + ' on the trail' : A.blush() ? st.now + ' ' + st.unit + ' in a row' : st.now + '-' + st.unit.replace(/s$/, '') + ' streak'; }
  function emptyState() {
    var t = theme();
    return '<div class="hab-empty"><div class="he-art">' + (t === 'summit' ? '<svg viewBox="-40 -60 80 70" aria-hidden="true"><path d="M-36 8 L-12 -22 L0 -10 L14 -36 L36 8Z" class="he-m"/><path d="M14 -36 V-52 L26 -48 L14 -44" class="he-f"/></svg>' : t === 'blush' ? Art.inkSprig() : '<svg viewBox="-40 -70 80 80" aria-hidden="true"><ellipse cx="0" cy="3" rx="26" ry="5" class="pl-soil"/><path d="M0 2 C -1 -4 1 -9 0 -14" class="pl-stem"/><path d="M0 -8 C 5 -13 10 -12 11 -9 C 7 -6 3 -6 0 -8Z" class="pl-leaf"/></svg>') + '</div>' +
      '<p class="he-t">' + (A.blush() ? 'a blank page, ready for little habits' : t === 'summit' ? 'The trail is waiting for its first lantern.' : 'Your garden is ready for its first seed.') + '</p>' +
      '<p class="muted">Start with one small thing you would like to do most days. You can add more later.</p>' +
      '<div class="he-ideas">' + [['Drink water', 'drop', 'blue'], ['Morning walk', 'walk', 'sage'], ['Read 10 pages', 'book', 'lilac'], ['Stretch', 'lotus', 'pink']].map(function (x) { return '<button class="chip" data-act="habQuick" data-n="' + x[0] + '" data-i="' + x[1] + '" data-c="' + x[2] + '">' + I('plus') + x[0] + '</button>'; }).join('') +
      '</div><button class="btn btn-soft" data-act="habNew">' + I('plus') + 'Add your own</button></div>';
  }

  // ---------- the year ----------
  function yearStrip(P, h, s) {
    var y = P.year, start = C.weekStart(C.parse(y + '-01-01')), end = C.parse(y + '-12-31'), t = C.today(), cells = '', months = '', w = 0, lastM = -1;
    for (var d = start; d <= end || C.dow(d) !== 0; d = C.addDays(d, 1)) {
      if (C.dow(d) === 0) { var m = C.addDays(d, 6).getMonth(); if (m !== lastM && C.addDays(d, 6).getFullYear() === y) { months += '<span style="grid-column:' + (w + 1) + '">' + C.MON[m] + '</span>'; lastM = m; } w++; }
      cells += cell(h, d, y, t, s);
    }
    return '<div class="yheat-wrap"><div class="yheat-m" style="--weeks:' + w + '">' + months + '</div><div class="yheat" style="--weeks:' + w + '">' + cells + '</div></div>';
  }
  function yearMonths(P, h, s) {
    var y = P.year, t = C.today(), out = '';
    var last = t.getFullYear() > y ? 11 : t.getFullYear() < y ? 0 : t.getMonth();
    for (var m = 0; m <= last; m++) {
      var first = C.parse(y + '-' + C.pad(m + 1) + '-01'), cells = '', lead = C.dow(first), n = new Date(y, m + 1, 0).getDate();
      for (var b = 0; b < lead; b++) cells += '<i class="hc out"></i>';
      for (var k = 0; k < n; k++) cells += cell(h, C.addDays(first, k), y, t, s);
      out += '<div class="ym' + (t.getFullYear() === y && t.getMonth() === m ? ' now' : '') + '"><p>' + (A.blush() ? C.MONTHS[m].toLowerCase() : C.MON[m]) + '</p><div class="ym-g">' + cells + '</div></div>';
    }
    if (last < 11) out += '<div class="ym ym-rest"><p>' + (A.blush() ? C.MONTHS[last + 1].toLowerCase() + ' onwards' : C.MON[last + 1] + ' to Dec') + '</p><span>' + (A.blush() ? 'still blank, still yours' : 'Still to come') + '</span></div>';
    return '<div class="ymonths">' + out + '</div>';
  }
  function cell(h, d, y, t, s) {
    var iso = C.iso(d), inY = d.getFullYear() === y, on = inY && !!s.runs[iso], fut = d > t;
    if (!inY) return '<i class="hc out"></i>';
    var cls = 'hc' + (on ? ' on l' + (h.per === 'week' ? 3 : lvl(s.runs[iso])) : '') + (fut ? ' fut' : '') + (iso === C.todayIso() ? ' is-today' : '');
    if (fut) return '<i class="' + cls + '"></i>';
    return '<button class="' + cls + '" data-act="habCell" data-id="' + h.id + '" data-d="' + iso + '" title="' + C.short(d) + (on ? ': done' : '') + '" aria-label="' + C.short(d) + (on ? ', done' : '') + '"></button>';
  }
  function badges(h, s) {
    var m = milestones(h), t = theme(), u = h.per === 'week' ? 'w' : 'd', top = Math.max(s.best, s.now);
    var shown = m.filter(function (x, i) { return x <= top || i < 4 || (m[i - 1] <= top); }).slice(0, 7);
    return '<ul class="badges" aria-label="Streak badges">' + shown.map(function (x) {
      var got = x <= top;
      return '<li class="bd' + (got ? ' got' : '') + '" title="' + (got ? 'Earned: ' : 'Next: ') + x + (u === 'w' ? ' weeks' : ' days') + ' in a row">' + badgeArt(x, u, t) + '</li>';
    }).join('') + '</ul>';
  }
  function badgeArt(x, u, t) {
    if (t === 'summit') return '<svg viewBox="0 0 40 46" aria-hidden="true"><path d="M20 2 L37 11 V33 L20 44 L3 33 V11Z" class="bd-o"/><path d="M8 30 L16 20 L20 25 L26 16 L33 30Z" class="bd-m"/><text x="20" y="14" class="bd-n">' + x + u + '</text></svg>';
    if (t === 'blush') return '<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M22 3 C 30 2 40 9 41 20 C 42 31 33 41 22 41 C 11 41 3 33 3 22 C 3 11 12 4 22 3Z" class="bd-o"/><circle cx="22" cy="22" r="14" class="bd-i"/><text x="22" y="27" class="bd-n">' + x + '</text></svg>';
    return '<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="bd-o"/><g transform="translate(22 15)" class="bd-fl">' + bloom('currentColor', 6.5) + '</g><text x="22" y="35" class="bd-n">' + x + u + '</text></svg>';
  }
  function yearCard(P, h, i) {
    var s = stats(P, h), nx = nextMile(h, s.now), y = P.year, months = A.blush() || window.innerWidth < 700;
    var next = nx ? '<p class="hy-next">' + (s.now ? (nx - s.now) + ' more ' + (h.per === 'week' ? 'week' : 'day') + (nx - s.now === 1 ? '' : 's') + ' to a ' + nx + '-' + (h.per === 'week' ? 'week' : 'day') + ' run' : 'Your next badge is ' + nx + ' ' + (h.per === 'week' ? 'weeks' : 'days') + ' in a row away') + '</p><span class="hy-bar"><i style="width:' + (Math.min(1, s.now / nx) * 100).toFixed(0) + '%"></i></span>' : '<p class="hy-next">Every badge earned. Remarkable.</p>';
    return { cls: 'habit-year tone-' + h.color, span: 12, leaf: i % 2 ? 'R' : 'L', id: 'hy-' + h.id, body:
      '<div class="hy-head"><span class="h-ic">' + I(h.icon) + '</span><div class="hy-tt"><h2 class="hy-t">' + esc(h.name) + '</h2><p class="muted">' + freq(h) + '</p></div>' +
      '<button class="icon-btn hy-edit" data-act="habEdit" data-id="' + h.id + '" aria-label="Edit ' + esc(h.name) + '">' + pencil() + '</button>' +
      '<dl class="stats"><div><dt>Streak</dt><dd>' + s.now + ' <small>' + s.unit + '</small></dd></div><div><dt>Best run</dt><dd>' + s.best + ' <small>' + s.bestUnit + '</small></dd></div><div><dt>In ' + y + '</dt><dd>' + s.total + ' <small>days</small></dd></div><div><dt>On track</dt><dd>' + Math.round(s.rate * 100) + '<small>%</small></dd></div></dl></div>' +
      (months ? yearMonths(P, h, s) : yearStrip(P, h, s)) +
      '<div class="hy-foot"><div class="hy-prog">' + next + '</div>' + badges(h, s) + '</div>' };
  }
  function pencil() { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>'; }

  // ---------- screen ----------
  A.screen('habits', { nav: 'Habits', title: 'Habits', icon: 'flower', group: 'day', rank: 1, render: function (P) {
    var cards = [weekCard(P)];
    P.habits.forEach(function (h, i) { cards.push(yearCard(P, h, i + 1)); });
    var t = theme();
    return A.page({ title: A.blush() ? 'little habits' : 'Habits', sub: t === 'summit' ? 'One lantern for each habit. Light it when it is done, and watch the trail grow brighter.' : A.blush() ? 'a stamp for every day you showed up. gaps are fine, pages turn.' : 'Small things, most days. Every flower grows a little taller with each day in a row.',
      hero: P.habits.length ? hero(P) : '', cards: cards });
  }, after: function (main) {
    var w = main.querySelectorAll('.yheat-wrap');
    w.forEach(function (x) { var t = x.querySelector('.is-today'); if (t && x.scrollWidth > x.clientWidth) x.scrollLeft = t.offsetLeft - x.clientWidth * .6; });
  } });

  // re-render after resize only if the heatmap layout would change
  var lastNarrow = window.innerWidth < 700;
  window.addEventListener('resize', function () { var n = window.innerWidth < 700; if (n !== lastNarrow) { lastNarrow = n; if (A.current && A.current() === 'habits') A.render(); } });

  // ---------- updating in place (no full re-render, so animations stay smooth) ----------
  function find(id) { return A.P.habits.filter(function (h) { return h.id === id; })[0]; }
  function swap(sel, html) { var el = document.querySelector(sel); if (!el) return null; var tmp = document.createElement('div'); tmp.innerHTML = html; var n = tmp.firstElementChild; el.replaceWith(n); return n; }
  function refresh(h, iso) {
    var P = A.P, ws = C.addDays(C.weekStart(C.today()), weekOff * 7), k = P.habits.indexOf(h);
    swap('#wr-' + h.id, weekRow(P, h, ws, k));
    var c = A.card(yearCard(P, h, k + 1)), y = document.querySelector('#hy-' + h.id), sl = y && y.querySelector('.yheat-wrap') ? y.querySelector('.yheat-wrap').scrollLeft : 0;
    var ny = swap('#hy-' + h.id, c); if (ny && ny.querySelector('.yheat-wrap')) ny.querySelector('.yheat-wrap').scrollLeft = sl;
    var hh = document.getElementById('hab-hero'); if (hh) swap('#hab-hero', hero(P));
    var plot = document.querySelector('.plot[data-id="' + h.id + '"]'); if (plot && iso === C.todayIso() && done(h, iso)) plot.classList.add('fresh');
    var row = document.querySelector('#wr-' + h.id + ' [data-d="' + iso + '"]'); if (row && done(h, iso)) row.classList.add('fresh');
  }
  function toggle(h, iso, el) {
    var before = A.streak(h).now, d = A.day(iso, true); d.h = d.h || {}; d.h[h.id] = d.h[h.id] ? 0 : 1; A.save();
    var on = !!d.h[h.id], after = A.streak(h).now, focusSel = el && el.getAttribute('data-act') ? '[data-act="' + el.getAttribute('data-act') + '"][data-id="' + h.id + '"]' + (el.getAttribute('data-d') ? '[data-d="' + iso + '"]' : '') : null;
    var inYear = el && el.closest('.habit-year');
    refresh(h, iso);
    var again = focusSel && document.querySelector((inYear ? '#hy-' + h.id + ' ' : '') + focusSel); if (again) again.focus({ preventScroll: true });
    if (on && again) A.sparkle(again, false);
    if (on) { var hit = milestones(h).filter(function (m) { return m > before && m <= after; }).pop(); if (hit) celebrate(h, hit); }
  }
  A.act.habCell = function (el) { var h = find(el.getAttribute('data-id')); if (h) toggle(h, el.getAttribute('data-d'), el); };
  A.act.habPlot = function (el) { var h = find(el.getAttribute('data-id')); if (h) toggle(h, C.todayIso(), el); };
  A.act.habWeek = function (el) { var v = +el.getAttribute('data-v'); weekOff = v === 0 ? 0 : Math.min(0, weekOff + v); swap('#hab-week', A.card(weekCard(A.P))); var b = document.querySelector('#hab-week [data-act="habWeek"][data-v="' + v + '"]'); if (b && !b.disabled) b.focus({ preventScroll: true }); };
  A.act.habArrange = function () { arrange = !arrange; swap('#hab-week', A.card(weekCard(A.P))); var b = document.querySelector('.wk-arr'); if (b) b.focus({ preventScroll: true }); };
  A.act.habMove = function (el) {
    var P = A.P, h = find(el.getAttribute('data-id')), i = P.habits.indexOf(h), j = i + +el.getAttribute('data-v');
    if (j < 0 || j >= P.habits.length) return;
    P.habits.splice(i, 1); P.habits.splice(j, 0, h); persist(); A.render();
    var b = document.querySelector('[data-act="habMove"][data-id="' + h.id + '"][data-v="' + el.getAttribute('data-v') + '"]');
    if (b && !b.disabled) b.focus({ preventScroll: true }); else { b = document.querySelector('[data-act="habMove"][data-id="' + h.id + '"]:not([disabled])'); if (b) b.focus({ preventScroll: true }); }
  };

  // ---------- celebrations ----------
  function celebrate(h, n) {
    var t = theme(), u = h.per === 'week' ? 'weeks' : 'days', box = document.createElement('div');
    var art = plotArt(h, true, t === 'summit' ? 6 : 30);
    var line = t === 'summit' ? 'A new camp on the trail.' : t === 'blush' ? 'a stamp for this page, well earned.' : 'Your flower is in full bloom.';
    box.className = 'hab-cele tone-' + h.color + ' on';
    box.setAttribute('role', 'status');
    box.innerHTML = '<div class="hc-card"><div class="hc-art' + (t === 'blush' ? ' slam' : '') + '">' + art + '</div><p class="hc-n">' + n + ' ' + u + '</p><p class="hc-t">' + esc(h.name) + ', ' + n + ' ' + u + ' in a row.</p><p class="hc-l">' + line + '</p>' +
      '<button class="btn btn-soft" data-act="habCeleClose">' + (A.blush() ? 'thank you' : 'Lovely') + '</button></div>';
    document.body.appendChild(box);
    var b = box.querySelector('button'); setTimeout(function () { b.focus({ preventScroll: true }); }, 50);
    if (!reduce()) { var r = box.querySelector('.hc-art'); setTimeout(function () { A.sparkle(r, true); }, 380); setTimeout(function () { A.sparkle(r, true); }, 900); }
    A._habCele = setTimeout(close, 6000);
    function close() { box.classList.remove('on'); setTimeout(function () { box.remove(); }, 300); }
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    A.act.habCeleClose = function () { clearTimeout(A._habCele); close(); };
  }

  // ---------- add and edit ----------
  function editor(h) {
    var isNew = !h; h = h || { name: '', icon: 'spark', color: C.COLORS[A.P.habits.length % 6], per: 'day', times: 3 };
    var weekly = h.per === 'week';
    A.modal('<h2 class="ct he-title">' + (isNew ? A.T('A new habit') : A.T('Edit habit')) + '</h2>' +
      '<form class="hab-form" data-id="' + (isNew ? '' : h.id) + '" onsubmit="return false">' +
      '<label class="mini-h" for="hf-name">What is it?</label><input id="hf-name" maxlength="40" value="' + esc(h.name) + '" placeholder="Read 10 pages, walk after lunch..." data-enter="habSave" autocomplete="off">' +
      '<p class="mini-h">How often?</p><div class="seg hf-per" role="radiogroup"><button type="button" role="radio" class="' + (weekly ? '' : 'on') + '" aria-checked="' + !weekly + '" data-act="habPer" data-v="day">Every day</button><button type="button" role="radio" class="' + (weekly ? 'on' : '') + '" aria-checked="' + weekly + '" data-act="habPer" data-v="week">Some days a week</button></div>' +
      '<div class="hf-times"' + (weekly ? '' : ' hidden') + '><button type="button" class="icon-btn" data-act="habTimes" data-v="-1" aria-label="Fewer">' + I('minus') + '</button><b id="hf-times">' + (weekly ? h.times : 3) + '</b><span>times a week</span><button type="button" class="icon-btn" data-act="habTimes" data-v="1" aria-label="More">' + I('plus') + '</button></div>' +
      '<p class="mini-h">Colour</p><div class="hf-colors" role="radiogroup" aria-label="Colour">' + C.COLORS.map(function (c) { return '<button type="button" role="radio" aria-checked="' + (c === h.color) + '" aria-label="' + COLOR_NAMES[c] + '" class="hf-c tone-' + c + (c === h.color ? ' on' : '') + '" data-act="habColor" data-v="' + c + '"></button>'; }).join('') + '</div>' +
      '<p class="mini-h">Icon</p><div class="hf-icons" role="radiogroup" aria-label="Icon">' + ICONS.map(function (ic) { return '<button type="button" role="radio" aria-checked="' + (ic === h.icon) + '" aria-label="' + ic + '" class="hf-i' + (ic === h.icon ? ' on' : '') + '" data-act="habIcon" data-v="' + ic + '">' + I(ic) + '</button>'; }).join('') + '</div>' +
      '<div class="btn-row hf-btns"><button type="button" class="btn btn-on" data-act="habSave">' + (isNew ? 'Add habit' : 'Save') + '</button>' +
      (isNew ? '' : '<button type="button" class="btn btn-quiet hf-del" data-act="habDel">Delete</button>') + '</div>' +
      (isNew ? '' : '<p class="muted small hf-note">Your ticks stay attached when you rename it.</p>') + '</form>');
    var m = document.getElementById('modal'); m.querySelector('.modal-card').classList.add('hab-modal');
    m._hab = { color: h.color, icon: h.icon, per: h.per, times: weekly ? h.times : 3 };
    setTimeout(function () { var f = document.getElementById('hf-name'); if (f) f.focus(); }, 80);
  }
  function form() { return document.getElementById('modal')._hab; }
  function pick(el, cls) { el.parentNode.querySelectorAll('.' + cls).forEach(function (b) { b.classList.toggle('on', b === el); b.setAttribute('aria-checked', b === el); }); }
  A.act.habNew = function () { editor(null); };
  A.act.habEdit = function (el) { editor(find(el.getAttribute('data-id'))); };
  A.act.habColor = function (el) { form().color = el.getAttribute('data-v'); pick(el, 'hf-c'); };
  A.act.habIcon = function (el) { form().icon = el.getAttribute('data-v'); pick(el, 'hf-i'); };
  A.act.habPer = function (el) {
    var f = form(); f.per = el.getAttribute('data-v');
    el.parentNode.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b === el); b.setAttribute('aria-checked', b === el); });
    document.querySelector('.hf-times').hidden = f.per !== 'week';
  };
  A.act.habTimes = function (el) { var f = form(); f.times = Math.max(1, Math.min(6, f.times + +el.getAttribute('data-v'))); document.getElementById('hf-times').textContent = f.times; };
  A.act.habSave = function () {
    var f = form(), name = (document.getElementById('hf-name').value || '').trim(), id = document.querySelector('.hab-form').getAttribute('data-id'), P = A.P;
    if (!name) { var n = document.getElementById('hf-name'); n.focus(); n.classList.add('shake'); setTimeout(function () { n.classList.remove('shake'); }, 500); return; }
    if (id) { var h = find(id); h.name = name; h.icon = f.icon; h.color = f.color; h.per = f.per; h.times = f.per === 'week' ? f.times : 1; }
    else {
      var nid = C.slug(name), k = 2; while (find(nid)) nid = C.slug(name) + '-' + k++;
      P.habits.push({ id: nid, name: name, icon: f.icon, color: f.color, per: f.per, times: f.per === 'week' ? f.times : 1 });
    }
    persist(); A.act.closeModal();
    A.toast(id ? 'Saved.' : (theme() === 'summit' ? 'A new lantern on the trail.' : A.blush() ? 'added to your page.' : 'Planted. Tap it when it\'s done.'));
  };
  A.act.habQuick = function (el) {
    var P = A.P, name = el.getAttribute('data-n'), nid = C.slug(name);
    if (!find(nid)) P.habits.push({ id: nid, name: name, icon: el.getAttribute('data-i'), color: el.getAttribute('data-c'), per: 'day', times: 1 });
    persist(); A.render(); A.toast('Added ' + name + '.');
  };
  A.act.habDel = function (el) {
    if (!el.classList.contains('sure')) { el.classList.add('sure'); el.textContent = 'Tap again to delete'; return; }
    var P = A.P, id = document.querySelector('.hab-form').getAttribute('data-id'), h = find(id);
    P.habits.splice(P.habits.indexOf(h), 1); persist(); A.act.closeModal(); A.toast('Deleted ' + h.name + '.');
  };
})();
