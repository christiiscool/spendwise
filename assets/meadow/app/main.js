/* The app shell, router, shared pieces and the core screens. */
(function () {
  var esc = C.esc, I = Icons.get;
  var App = window.App = { screens: {}, act: {}, order: [] };
  // App.act is one global namespace: prefix every action name with your section id.
  // Assigning a name twice is almost always two sections clashing, so it is reported in the console.
  if (window.Proxy) App.act = new Proxy({}, { set: function (o, k, v) { if (o[k] && o[k] !== v && !App._actOk) console.warn('App.act.' + String(k) + ' was defined twice; the later file wins. Prefix action names with the section id.'); o[k] = v; return true; } });
  var P; // normalized planner
  var S; // store

  // ---------- screen registry ----------
  App.screen = function (id, def) { def.id = id; App.screens[id] = def; App.order.push(id); };
  App.visible = function () {
    return App.order.filter(function (id) { var s = App.screens[id]; return !s.when || s.when(P); })
      .sort(function (a, b) { return (App.screens[a].rank || 0) - (App.screens[b].rank || 0) || App.order.indexOf(a) - App.order.indexOf(b); });
  };
  App.on = function (k) { return !!P.mod[k]; };

  // ---------- layout helpers ----------
  App.blush = function () { return P.theme === 'blush'; };
  // card: {title, sub, tone, span, cls, body, leaf, id}
  App.card = function (o) {
    return '<section class="card ' + (o.tone ? 'tone-' + o.tone + ' ' : '') + (o.cls || '') + '"' + (o.id ? ' id="' + o.id + '"' : '') + ' style="--span:' + (o.span || 6) + '">' +
      (o.title ? '<header class="ch"><h2 class="ct">' + o.title + '</h2>' + (o.aside ? '<div class="ch-aside">' + o.aside + '</div>' : '') + '</header>' : '') +
      (o.sub ? '<p class="cs">' + o.sub + '</p>' : '') + o.body + '</section>';
  };
  // page: {title, sub, hero, cards:[{...card, leaf:'L'|'R'}]}
  App.page = function (o) {
    var head = o.title ? '<header class="ph"><h1 class="pt">' + o.title + '</h1>' + (o.sub ? '<div class="psub">' + o.sub + '</div>' : '') + '</header>' : '';
    if (App.blush()) {
      var L = [], R = [], n = 0;
      o.cards.forEach(function (c) {
        var side = c.leaf || (n++ % 2 ? 'R' : 'L');
        (side === 'L' ? L : R).push(App.card(c));
      });
      return '<div class="spread"><div class="leaf leaf-l">' + head + (o.hero || '') + L.join('') + '</div><div class="spine" aria-hidden="true"></div><div class="leaf leaf-r">' + R.join('') + '</div></div>';
    }
    return head + (o.hero || '') + '<div class="grid">' + o.cards.map(App.card).join('') + '</div>';
  };
  App.check = function (on) {
    return '<span class="tick' + (on ? ' on' : '') + '" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5.5 12.5l4.2 4.2L18.5 8"/></svg></span>';
  };
  // a small "go to" link for a card's aside: App.go('habits', 'All habits'); empty if that screen is hidden
  App.go = function (id, label) {
    if (!App.screens[id] || App.visible().indexOf(id) < 0) return '';
    return '<a class="go-link" href="#/' + id + '">' + label + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a>';
  };
  App.empty = function (txt) { return '<p class="empty">' + txt + '</p>'; };

  // ---------- day data ----------
  App.day = function (iso, create) { return S.day(iso || C.todayIso(), create); };
  App.habitDone = function (h, iso) { var d = S.day(iso); return !!(d && d.h && d.h[h.id]); };
  App.weekCount = function (h, date) {
    var ws = C.weekStart(date || C.today()), n = 0;
    for (var i = 0; i < 7; i++) if (App.habitDone(h, C.iso(C.addDays(ws, i)))) n++;
    return n;
  };
  App.streak = function (h) {
    var t = C.today(), n = 0, best = 0, cur = 0, i, d;
    if (h.per === 'week') {
      var ws = C.weekStart(t);
      for (i = 0; i < 60; i++) { d = C.addDays(ws, -7 * i); if (App.weekCount(h, d) >= h.times) n++; else if (i > 0) break; }
      return { now: n, unit: n === 1 ? 'week' : 'weeks' };
    }
    var start = App.habitDone(h, C.iso(t)) ? 0 : 1;
    for (i = start; i < 400; i++) { if (App.habitDone(h, C.iso(C.addDays(t, -i)))) n++; else break; }
    return { now: n, unit: n === 1 ? 'day' : 'days' };
  };
  App.bestStreak = function (h) {
    var y = P.year, best = 0, cur = 0, d = C.parse(y + '-01-01'), t = C.today();
    for (var i = 0; i < 366; i++) {
      var x = C.addDays(d, i); if (x > t || x.getFullYear() !== y) break;
      if (App.habitDone(h, C.iso(x))) { cur++; if (cur > best) best = cur; } else cur = 0;
    }
    return best;
  };
  App.goalProgress = function (g) {
    var ms = S.obj('ms'), tot = 0, done = 0;
    ['Q1', 'Q2', 'Q3', 'Q4'].forEach(function (q) { g.quarters[q].forEach(function (m, i) { tot++; if (ms[g.id + ':' + q + ':' + i]) done++; }); });
    var p = tot ? done / tot : 0;
    if (g.target) { var c = (S.obj('counts')[g.id] || 0) / g.target.value; p = tot ? (p + Math.min(1, c)) / 2 : Math.min(1, c); }
    return { pct: p, done: done, total: tot };
  };
  App.nextMilestone = function (g) {
    var ms = S.obj('ms'), out = null;
    ['Q1', 'Q2', 'Q3', 'Q4'].some(function (q) { return g.quarters[q].some(function (m, i) { if (!ms[g.id + ':' + q + ':' + i]) { out = { q: q, text: m }; return true; } }); });
    return out;
  };
  App.quarterOf = function (d) { return 'Q' + (Math.floor(d.getMonth() / 3) + 1); };
  App.yearStatus = function () {
    var t = C.today(), y = P.year, start = C.parse(y + '-01-01'), total = C.daysInYear(y);
    var dd = C.diffDays(start, t);
    if (dd < 0) return { before: true, days: -dd, total: total, frac: 0 };
    if (dd >= total) return { after: true, total: total, frac: 1 };
    return { n: dd + 1, total: total, frac: (dd + 1) / total };
  };
  App.moodWord = ['', 'Low', 'Meh', 'Okay', 'Good', 'Great'];

  // ---------- sparkle on milestone tick ----------
  App.sparkle = function (el, many) {
    var r = el.getBoundingClientRect(), box = document.createElement('div');
    box.className = 'sparkle'; box.style.left = (r.left + r.width / 2) + 'px'; box.style.top = (r.top + r.height / 2) + 'px';
    var n = many ? 14 : 8;
    for (var i = 0; i < n; i++) {
      var s = document.createElement('i'), a = (i / n) * Math.PI * 2, d = (many ? 46 : 26) + (i % 3) * 8;
      s.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px'); s.style.setProperty('--dy', (Math.sin(a) * d).toFixed(1) + 'px');
      s.style.setProperty('--c', ['var(--a-pink)', 'var(--a-sand)', 'var(--a-lilac)', 'var(--a-sage)', 'var(--a-blue)'][i % 5]);
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 900);
  };
  App.toast = function (txt) {
    var t = document.getElementById('toast'); t.textContent = txt; t.classList.add('show');
    clearTimeout(App._tt); App._tt = setTimeout(function () { t.classList.remove('show'); }, 2200);
  };

  // ---------- modal ----------
  App.modal = function (html) {
    var m = document.getElementById('modal');
    m.innerHTML = '<div class="modal-card" role="dialog" aria-modal="true"><button class="icon-btn modal-x" data-act="closeModal" aria-label="Close">' + I('close') + '</button>' + html + '</div>';
    m.classList.add('open');
    // a dialog can pick what gets focus with data-autofocus; otherwise the first field or button
    var f = m.querySelector('[data-autofocus]') || m.querySelector('textarea,input,button:not(.modal-x)'); if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 60);
  };
  App.act.closeModal = function () { var m = document.getElementById('modal'); m.classList.remove('open'); m.innerHTML = ''; App.render(); };

  // ---------- routing and render ----------
  App.current = function () {
    var h = (location.hash || '').replace(/^#\/?/, '');
    return App.screens[h] && App.visible().indexOf(h) >= 0 ? h : 'today';
  };
  App.render = function () {
    var id = App.current(), sc = App.screens[id], main = document.getElementById('main');
    var y = main.scrollTop, again = App._same === id;
    // re-rendering the same screen (after a tick or an edit) skips the entrance fade, so nothing flickers
    main.innerHTML = '<div class="view view-' + id + (again ? ' again' : '') + '">' + sc.render(P) + '</div>';
    if (App._same === id) main.scrollTop = y; else main.scrollTop = 0;
    App._same = id;
    document.querySelectorAll('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === id); a.setAttribute('aria-current', a.getAttribute('data-nav') === id ? 'page' : 'false'); });
    document.title = (sc.title || 'Today') + ' | ' + C.PRODUCT_NAME;
    if (sc.after) sc.after(main);
  };
  App.save = function () { S.save(); };

  var GROUPS = [['Every day', 'day'], ['Your year', 'plan'], ['Life', 'life'], ['Reflect', 'reflect']];
  function shell() {
    var nav = '';
    GROUPS.forEach(function (g) {
      var items = App.visible().filter(function (id) { return App.screens[id].group === g[1]; });
      if (!items.length) return;
      nav += '<div class="nav-group"><p class="nav-label">' + g[0] + '</p>' + items.map(function (id) {
        var s = App.screens[id]; return '<a href="#/' + id + '" data-nav="' + id + '">' + I(s.icon) + '<span>' + s.nav + '</span></a>';
      }).join('') + '</div>';
    });
    var tabs = ['today', 'year', 'goals', 'habits'].filter(function (id) { return App.visible().indexOf(id) >= 0; });
    var tabbar = tabs.map(function (id) { var s = App.screens[id]; return '<a href="#/' + id + '" data-nav="' + id + '">' + I(s.icon) + '<span>' + (s.tab || s.nav) + '</span></a>'; }).join('') +
      '<button data-act="more">' + I('sliders') + '<span>More</span></button>';
    var ys = P.year;
    document.getElementById('app').innerHTML =
      '<aside class="side"><a class="brand" href="#/today"><span class="brand-year">' + ys + '</span><span class="brand-name">' + C.PRODUCT_NAME + '</span></a>' +
      '<nav class="nav" aria-label="Sections">' + nav + '</nav>' +
      '<a class="nav-settings" href="#/settings" data-nav="settings">' + I('sliders') + '<span>Settings and backup</span></a></aside>' +
      '<main class="main" id="main" tabindex="-1"></main>' +
      '<nav class="tabbar" aria-label="Main">' + tabbar + '</nav>' +
      '<div class="sheet" id="sheet"><div class="sheet-card"><button class="icon-btn modal-x" data-act="more" aria-label="Close">' + I('close') + '</button><nav class="sheet-nav">' + nav + '<div class="nav-group"><a href="#/settings" data-nav="settings">' + I('sliders') + '<span>Settings and backup</span></a></div></nav></div></div>' +
      '<div class="modal" id="modal"></div><div class="toast" id="toast" role="status"></div>';
  }
  App.act.more = function () { document.getElementById('sheet').classList.toggle('open'); };

  // ---------- events ----------
  function bind() {
    document.addEventListener('click', function (e) {
      var sh = document.getElementById('sheet');
      if (sh && sh.classList.contains('open') && (e.target === sh || e.target.closest('.sheet-nav a'))) sh.classList.remove('open');
      var m = document.getElementById('modal');
      if (m && e.target === m) { App.act.closeModal(); return; }
      var el = e.target.closest('[data-act]');
      if (el && App.act[el.getAttribute('data-act')]) { e.preventDefault(); App.act[el.getAttribute('data-act')](el, e); }
    });
    document.addEventListener('change', function (e) {
      var el = e.target.closest('[data-in]');
      if (el && App.act[el.getAttribute('data-in')]) App.act[el.getAttribute('data-in')](el, e);
    });
    document.addEventListener('input', function (e) {
      var el = e.target.closest('[data-live]');
      if (el && App.act[el.getAttribute('data-live')]) App.act[el.getAttribute('data-live')](el, e);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { var m = document.getElementById('modal'); if (m.classList.contains('open')) App.act.closeModal(); document.getElementById('sheet').classList.remove('open'); }
      if (e.key === 'Enter' && e.target.matches('[data-enter]')) { e.preventDefault(); var a = App.act[e.target.getAttribute('data-enter')]; if (a) a(e.target, e); }
    });
    window.addEventListener('hashchange', App.render);
  }
  // auto-saving text fields: data-in="text" data-path="days.<iso>.j"
  App.act.text = function (el) {
    var path = el.getAttribute('data-path').split('.'), o = S.state;
    if (path[0] === 'days') { o = App.day(path[1], true); path = path.slice(2); }
    for (var i = 0; i < path.length - 1; i++) { if (!o[path[i]] || typeof o[path[i]] !== 'object') o[path[i]] = /^\d+$/.test(path[i + 1]) ? [] : {}; o = o[path[i]]; }
    o[path[path.length - 1]] = el.value;
    App.save();
    var n = el.closest('.card'); if (n) { var s = n.querySelector('.saved'); if (s) { s.classList.add('show'); setTimeout(function () { s.classList.remove('show'); }, 1600); } }
  };

  // ---------- boot ----------
  App.applyPlanner = function (raw) {
    P = App.P = C.normalize(raw);
    var st = S.state.settings || {};
    var theme = C.query.get('theme') || st.theme || P.theme;
    P.theme = ['meadow', 'blush', 'summit'].indexOf(theme) >= 0 ? theme : 'meadow';
    document.documentElement.setAttribute('data-theme', P.theme);
    document.documentElement.classList.toggle('custom', !!P.custom_colors);
  };
  App.start = function (raw, problems) {
    S = C.store;
    S.open(C.storageKey, C.initialState);
    App.applyPlanner(raw);
    if (P.demo && App.seedDemo) App.seedDemo(P, S);
    App.problems = problems || [];
    shell(); bind();
    if (C.query.get('screen')) location.hash = '#/' + C.query.get('screen');
    App.render();
    document.documentElement.classList.add('ready');
  };
})();
