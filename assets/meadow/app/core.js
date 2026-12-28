/* Core helpers: dates, storage, planner defaults. */
(function () {
  var PRODUCT_NAME = 'Spendwise';
  var C = { PRODUCT_NAME: PRODUCT_NAME };
  var Q = new URLSearchParams(location.search);
  C.query = Q;

  // ---------- dates ----------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  C.pad = pad;
  C.iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  C.parse = function (s) { var p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2] || 1); };
  C.addDays = function (d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; };
  C.diffDays = function (a, b) { return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); };
  C.today = function () {
    var t = Q.get('today');
    if (t && /^\d{4}-\d{2}-\d{2}$/.test(t)) return C.parse(t);
    var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  };
  C.todayIso = function () { return C.iso(C.today()); };
  C.MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  C.MON = C.MONTHS.map(function (m) { return m.slice(0, 3); });
  C.DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  C.DAYKEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  C.dow = function (d) { return (d.getDay() + 6) % 7; }; // Monday = 0
  C.weekStart = function (d) { return C.addDays(d, -C.dow(d)); };
  C.nice = function (d) { return C.DAYS[C.dow(d)] + ', ' + d.getDate() + ' ' + C.MONTHS[d.getMonth()]; };
  C.short = function (d) { return d.getDate() + ' ' + C.MON[d.getMonth()]; };
  C.daysInYear = function (y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365; };

  // the time of day decides the sky: ?time=dawn|day|golden|night overrides
  C.phase = function () {
    var t = Q.get('time');
    if (t && ['dawn', 'day', 'golden', 'night'].indexOf(t) >= 0) return t;
    var n = new Date(), h = n.getHours() + n.getMinutes() / 60;
    if (h >= 5 && h < 7.5) return 'dawn';
    if (h >= 7.5 && h < 17) return 'day';
    if (h >= 17 && h < 19.5) return 'golden';
    return 'night';
  };
  C.greeting = function () {
    var t = Q.get('time'), h;
    if (t) h = { dawn: 6.5, day: 10, golden: 18, night: 22 }[t] || 10;
    else { var n = new Date(); h = n.getHours(); }
    if (h < 4) return 'Still up';
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    if (h < 22) return 'Good evening';
    return 'Good night';
  };

  // ---------- planner data with safe defaults ----------
  C.plannerYear = function (p) {
    if (p && +p.year > 1900) return +p.year;
    var n = new Date(); return n.getMonth() >= 9 ? n.getFullYear() + 1 : n.getFullYear();
  };
  C.slug = function (s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x'; };
  var COLORS = ['blue', 'pink', 'lilac', 'sage', 'sand', 'peach'];
  C.COLORS = COLORS;
  C.normalize = function (p) {
    p = p || {};
    var o = {};
    o.demo = !!p.demo;
    o.name = p.name || 'friend';
    o.year = C.plannerYear(p);
    o.yy = String(o.year).slice(-2);
    o.theme = ['meadow', 'blush', 'summit'].indexOf(p.theme) >= 0 ? p.theme : 'meadow';
    o.custom_colors = !!p.custom_colors;
    o.word = p.word_of_the_year || '';
    o.intro = p.intro || '';
    o.areas = (p.areas || []).map(function (a, i) {
      if (typeof a === 'string') a = { name: a };
      return { id: a.id || C.slug(a.name), name: a.name, color: COLORS.indexOf(a.color) >= 0 ? a.color : COLORS[i % 6], icon: a.icon || 'spark', score: +a.score || 0 };
    });
    o.goals = (p.goals || []).map(function (g, i) {
      var qs = {};
      ['Q1', 'Q2', 'Q3', 'Q4'].forEach(function (q) { qs[q] = ((g.quarters || {})[q] || []).map(String); });
      return { id: g.id || 'g' + (i + 1) + '-' + C.slug(g.title).slice(0, 18), title: g.title || 'A goal', why: g.why || '', area: g.area || '', target: g.target && +g.target.value ? { value: +g.target.value, unit: g.target.unit || '' } : null, quarters: qs, first_step: g.first_step || '', color: COLORS.indexOf(g.color) >= 0 ? g.color : COLORS[i % 6] };
    });
    o.habits = (p.habits || []).map(function (h, i) {
      if (typeof h === 'string') h = { name: h };
      var t = h.target || {};
      return { id: h.id || C.slug(h.name), name: h.name, icon: h.icon || 'spark', color: COLORS.indexOf(h.color) >= 0 ? h.color : COLORS[i % 6], per: t.per === 'week' ? 'week' : 'day', times: Math.max(1, +t.times || 1) };
    });
    o.week = p.week || {};
    o.week.blocks = (o.week.blocks || []).filter(function (b) { return b && b.day; });
    o.week.busy_days = (o.week.busy_days || []).map(function (d) { return String(d).slice(0, 3).toLowerCase(); });
    o.vision = (p.vision || []).map(function (v) { return typeof v === 'string' ? { caption: v, art: 'garden' } : v; });
    o.journal_prompts = (p.journal_prompts && p.journal_prompts.length) ? p.journal_prompts : ['What made today feel like yours?', 'What are you looking forward to?', 'What did you let go of today?'];
    o.sunday_review = (p.sunday_review && p.sunday_review.length) ? p.sunday_review : ['What went well this week?', 'What felt heavy?', 'One thing to carry into next week'];
    o.dates = (p.dates || []).filter(function (d) { return d && d.date && d.title; });
    var m = p.modules || {};
    var def = { water: true, mood: true, journal: true, sunday_review: true };
    o.mod = {};
    ['water', 'mood', 'journal', 'sunday_review', 'look_back', 'life_wheel', 'travel', 'things', 'monthly', 'money', 'health', 'people', 'home', 'learning', 'books', 'gratitude', 'year_review'].forEach(function (k) {
      var v = (k in m) ? m[k] : def[k];
      o.mod[k] = v ? (typeof v === 'object' ? v : {}) : null;
    });
    if (o.mod.water) o.mod.water.glasses = +o.mod.water.glasses || 8;
    if (o.mod.monthly && o.mod.year_review === null && !('year_review' in m)) o.mod.year_review = {};
    o.look_back = p.look_back || null;
    return o;
  };
  // next occurrence of a date: "03-14" repeats yearly, "YYYY-03-14" is one-off
  C.nextDate = function (s, from) {
    from = from || C.today();
    if (/^\d{2}-\d{2}$/.test(s)) {
      var d = C.parse(from.getFullYear() + '-' + s);
      if (C.diffDays(from, d) < 0) d = C.parse((from.getFullYear() + 1) + '-' + s);
      return d;
    }
    return C.parse(s);
  };
  C.inDays = function (n) { return n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days'; };

  // ---------- storage ----------
  var state = null, key = 'yyp.mine';
  C.store = {
    open: function (k, initialState) {
      key = k;
      try { state = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { state = {}; }
      if (initialState !== undefined) state = initialState || {};
      if (!state.v) state = { v: 1, days: {} };
      state.days = state.days || {};
      return state;
    },
    get state() { return state; },
    save: function () { try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) { } },
    obj: function (name) { if (!state[name] || typeof state[name] !== 'object') state[name] = {}; return state[name]; },
    arr: function (name) { if (!Array.isArray(state[name])) state[name] = []; return state[name]; },
    day: function (iso, create) {
      var d = state.days[iso];
      if (!d && C.seed) { var s = C.seed(iso); if (s) { d = s; if (create) state.days[iso] = d; } }
      if (!d && create) d = state.days[iso] = {};
      return d || null;
    },
    exportJSON: function () { return JSON.stringify(state, null, 2); },
    importJSON: function (txt) { var o = JSON.parse(txt); if (!o || typeof o !== 'object' || !o.days) throw new Error('This file is not a planner backup.'); state = o; C.store.save(); },
    // clears tracking but keeps the look the person chose (settings)
    reset: function () { var keep = state && state.settings; state = { v: 1, days: {}, seeded: true }; if (keep) state.settings = keep; C.store.save(); }
  };

  // ---------- tiny helpers ----------
  C.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  C.hash = function (s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  C.ring = function (pct, size, cls) {
    size = size || 56; var r = size / 2 - 5, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, pct)));
    return '<svg class="ring ' + (cls || '') + '" viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" class="ring-bg"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" class="ring-fg" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + off.toFixed(2) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>';
  };
  C.money = function (n, cur) { n = Math.round(+n || 0); return (cur || '') + n.toLocaleString('en-GB'); };
  window.C = C;
})();
