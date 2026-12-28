/* Learning (screen id: learning): skills and courses that grow as you practise.
   Saved in the planner store under "s_learning": { skills: [{id, name, unit, total, done, color, src}], log: [{id, d, sk, n, note}], removed: [config names] }.
   Starts from window.PLANNER.modules.learning.skills; anything added, edited or removed here is the user's own. */
(function () {
  var esc = C.esc, I = Icons.get, A = App, T = A.T;
  var KEY = 's_learning';
  var LEVELS = {
    meadow: ['Seed', 'Sprout', 'Leafing', 'In bud', 'In full bloom'],
    blush: ['Prologue', 'Part one', 'Part two', 'Part three', 'The end'],
    summit: ['Base camp', 'Camp one', 'Camp two', 'High camp', 'Summit']
  };
  var NUMS = ['0', 'I', 'II', 'III', 'IV'];
  function theme() { return (A.P && A.P.theme) || 'meadow'; }
  function cfg() { return ((A.P.mod.learning || {}).skills || []).filter(function (k) { return k && k.name; }); }
  function uid() { return 'k' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }
  function mk(k, done, i) {
    return { id: uid() + i, name: String(k.name || 'Something new'), unit: String(k.unit || 'lessons'), total: Math.max(1, Math.round(+k.total || 10)), done: Math.max(0, Math.round(+done || 0)), color: C.COLORS.indexOf(k.color) >= 0 ? k.color : C.COLORS[(i + 3) % 6], src: k.name };
  }
  // the section's data, built from the config the first time and kept in sync with new config skills
  function D() {
    var s = C.store.obj(KEY), old = C.store.state.learn || {};
    if (!Array.isArray(s.skills)) { s.skills = []; s.removed = []; }
    if (!Array.isArray(s.log)) s.log = [];
    if (!Array.isArray(s.removed)) s.removed = [];
    cfg().forEach(function (k, i) {
      var have = s.skills.some(function (x) { return x.src === k.name; });
      if (!have && s.removed.indexOf(k.name) < 0) s.skills.push(mk(k, old[i] || 0, i));
    });
    return s;
  }
  A.learningData = D;
  function find(id) { return D().skills.filter(function (x) { return x.id === id; })[0]; }
  function frac(k) { return Math.max(0, Math.min(1, k.done / (k.total || 1))); }
  function level(k) { var f = frac(k); return f >= 1 ? 4 : Math.floor(f * 4); }
  function nextAt(k) { var l = level(k); return l >= 4 ? k.total : Math.ceil(k.total * (l + 1) / 4); }
  function unitWord(k, n) { var u = k.unit || ''; if (n !== 1) return u; return /(ss|ch|sh|x)es$/.test(u) ? u.slice(0, -2) : /[^s]s$/.test(u) ? u.slice(0, -1) : u; }

  // ---------- art, one metaphor per theme ----------
  function pt(points, f) {
    var len = 0, segs = [];
    for (var i = 1; i < points.length; i++) { var dx = points[i][0] - points[i - 1][0], dy = points[i][1] - points[i - 1][1], l = Math.sqrt(dx * dx + dy * dy); segs.push(l); len += l; }
    var want = len * f;
    for (i = 0; i < segs.length; i++) {
      if (want <= segs[i] || i === segs.length - 1) { var t = segs[i] ? Math.min(1, want / segs[i]) : 0; return [points[i][0] + (points[i + 1][0] - points[i][0]) * t, points[i][1] + (points[i + 1][1] - points[i][1]) * t]; }
      want -= segs[i];
    }
    return points[points.length - 1];
  }
  // meadow: a potted plant that grows, leafs, buds and blooms
  function plantArt(k) {
    var f = frac(k), lv = level(k), col = A.FLOWER[k.color] || '#F29EB2';
    var top = 92 - (14 + f * 58), out = '<svg viewBox="0 0 160 120" class="ln-svg" aria-hidden="true">';
    out += '<ellipse cx="80" cy="113" rx="40" ry="5" fill="rgba(46,70,52,.12)"/>';
    out += '<path class="ln-stem" d="M80 94 C 80 ' + (94 - (94 - top) * .5) + ' ' + (78 + f * 6) + ' ' + (top + 12) + ' 80 ' + top + '" stroke="#5F9A5C" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
    var leaves = [[.22, -1], [.42, 1], [.6, -1], [.78, 1]];
    leaves.forEach(function (l, i) {
      if (i > lv && !(i === 0 && f > 0)) return;
      var y = 94 - (94 - top) * l[0], s = l[1];
      out += '<path class="ln-leaf" style="--i:' + i + '" d="M80 ' + y + ' q ' + (s * 12) + ' -14 ' + (s * 26) + ' -8 q ' + (s * -10) + ' 12 ' + (s * -26) + ' 8z" fill="' + (i % 2 ? '#8DBF86' : '#78B06E') + '"/>';
    });
    if (lv === 3) out += '<g class="ln-bud"><ellipse cx="80" cy="' + (top - 4) + '" rx="7" ry="10" fill="' + col + '"/><path d="M73 ' + (top + 1) + ' q7 6 14 0 l-2 6 h-10z" fill="#78B06E"/></g>';
    if (lv === 4) {
      out += '<g class="ln-bloom">';
      for (var p = 0; p < 6; p++) out += '<ellipse cx="80" cy="' + (top - 11) + '" rx="7.5" ry="12" fill="' + col + '" transform="rotate(' + (p * 60) + ' 80 ' + top + ')"/>';
      out += '<circle cx="80" cy="' + top + '" r="6.5" fill="#F6CF62"/></g>';
    }
    if (f === 0) out += '<ellipse cx="80" cy="91" rx="4" ry="3" fill="#A57C3E"/>';
    out += '<path d="M56 92 h48 l-5 22 h-38z" fill="#D98E6E"/><rect x="52" y="88" width="56" height="9" rx="3" fill="#E5A285"/>';
    return out + '</svg>';
  }
  // blush: a laurel wreath inked leaf by leaf around a chapter numeral
  function wreathArt(k) {
    var f = frac(k), lv = level(k), out = '<svg viewBox="0 0 160 120" class="ln-svg" aria-hidden="true">';
    var cx = 80, cy = 60, r = 40, c = 2 * Math.PI * r;
    out += '<circle cx="80" cy="60" r="40" fill="none" stroke="rgba(176,92,112,.16)" stroke-width="1.2" stroke-dasharray="2 4"/>';
    out += '<circle class="ln-ink" cx="80" cy="60" r="40" fill="none" stroke="#6E1F35" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="' + (c * f).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 80 60)"/>';
    var n = Math.floor(f * 24);
    for (var i = 0; i < n; i++) {
      var a = (-90 + (i + .5) * 15) * Math.PI / 180, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, deg = (i + .5) * 15;
      out += '<g transform="rotate(' + (deg + (i % 2 ? 35 : -35)) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"><ellipse class="ln-leaf" style="--i:' + (i % 8) + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="3" ry="7" fill="' + (i % 2 ? '#B03E5E' : '#E7A1B3') + '" opacity=".85"/></g>';
    }
    out += '<text x="80" y="' + (lv === 4 ? 70 : 72) + '" text-anchor="middle" class="ln-num-art">' + (lv === 4 ? 'fin' : NUMS[lv] === '0' ? '·' : NUMS[lv]) + '</text>';
    if (lv === 4) out += '<path d="M72 102 l8 -6 8 6 -3 12 -5 -4 -5 4z" fill="#B03E5E"/>';
    return out + '</svg>';
  }
  // summit: an elevation profile with camps, a climber and a summit flag
  var RIDGE = [[8, 108], [34, 92], [52, 96], [74, 70], [92, 76], [112, 46], [128, 52], [146, 18]];
  function ridgeArt(k) {
    var f = frac(k), lv = level(k), p = pt(RIDGE, f), out = '<svg viewBox="0 0 160 120" class="ln-svg" aria-hidden="true">';
    for (var g = 0; g < 4; g++) out += '<path d="M0 ' + (30 + g * 24) + ' H160" stroke="rgba(237,229,214,.06)" stroke-width="1"/>';
    var d = 'M' + RIDGE.map(function (q) { return q.join(' '); }).join(' L');
    out += '<path d="' + d + ' L160 18 L160 120 L0 120 L0 108z" fill="url(#lnr' + k.id + ')"/>';
    out += '<defs><linearGradient id="lnr' + k.id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B5A73"/><stop offset="1" stop-color="#1E2C38"/></linearGradient></defs>';
    out += '<path d="' + d + '" fill="none" stroke="rgba(237,229,214,.35)" stroke-width="1.4" stroke-dasharray="3 4"/>';
    out += '<path class="ln-trail" d="' + d + '" fill="none" stroke="#E07A3F" stroke-width="2.4" stroke-linecap="round" pathLength="100" stroke-dasharray="' + (f * 100).toFixed(1) + ' 100"/>';
    [.25, .5, .75].forEach(function (c, i) {
      var q = pt(RIDGE, c), lit = f >= c;
      out += '<g class="ln-camp' + (lit ? ' lit' : '') + '"><path d="M' + (q[0] - 5) + ' ' + (q[1] - 1) + ' l5 -8 5 8z" fill="' + (lit ? '#E07A3F' : '#6C7A84') + '"/>' + (lit ? '<circle cx="' + q[0] + '" cy="' + (q[1] - 12) + '" r="3" fill="#F6CF62" opacity=".9"/>' : '') + '</g>';
    });
    out += '<path d="M146 18 v-14 l10 4 -10 4" fill="' + (lv === 4 ? '#E07A3F' : 'none') + '" stroke="' + (lv === 4 ? '#E07A3F' : '#6C7A84') + '" stroke-width="1.4"/>';
    out += '<circle class="ln-me" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4.5" fill="#EDE5D6" stroke="#E07A3F" stroke-width="2"/>';
    return out + '</svg>';
  }
  function art(k) { var t = theme(); return t === 'blush' ? wreathArt(k) : t === 'summit' ? ridgeArt(k) : plantArt(k); }

  // ---------- practice log helpers ----------
  function byDay(log) { var m = {}; log.forEach(function (e) { m[e.d] = (m[e.d] || 0) + 1; }); return m; }
  function streak(log) {
    var m = byDay(log), t = C.today(), n = 0, i = m[C.iso(t)] ? 0 : 1;
    for (; i < 400; i++) { if (m[C.iso(C.addDays(t, -i))]) n++; else break; }
    return n;
  }
  function strip(log) {
    var m = byDay(log), t = C.today(), th = theme(), out = '<div class="ln-strip" role="img" aria-label="Practice over the last two weeks">';
    for (var i = 13; i >= 0; i--) {
      var d = C.addDays(t, -i), n = m[C.iso(d)] || 0, lbl = C.DAYS[C.dow(d)].charAt(0), cls = 'ln-day' + (i === 0 ? ' now' : '') + (n ? ' did' : '');
      var mark;
      if (th === 'blush') {
        mark = '<svg viewBox="0 0 24 34">';
        for (var j = 0; j < Math.min(n, 4); j++) mark += '<path d="M' + (5 + j * 4.5) + ' 6 l-1 22" stroke="#6E1F35" stroke-width="1.6" stroke-linecap="round"/>';
        if (n >= 5) mark += '<path d="M2 22 L22 10" stroke="#B03E5E" stroke-width="1.6" stroke-linecap="round"/>';
        if (!n) mark += '<circle cx="12" cy="24" r="1.6" fill="rgba(176,92,112,.3)"/>';
        mark += '</svg>';
      } else if (th === 'summit') {
        var h = n ? 8 + Math.min(n, 4) * 6 : 3;
        mark = '<svg viewBox="0 0 24 34"><path d="M2 34 L12 ' + (34 - h) + ' L22 34z" fill="' + (n ? '#E07A3F' : 'rgba(237,229,214,.12)') + '"/>' + (n ? '<circle cx="12" cy="' + (30 - h) + '" r="1.8" fill="#F6CF62"/>' : '') + '</svg>';
      } else {
        var sh = n ? 10 + Math.min(n, 4) * 5 : 0;
        mark = '<svg viewBox="0 0 24 34"><path d="M5 31 h14" stroke="#B98A63" stroke-width="2" stroke-linecap="round"/>' + (n ? '<path d="M12 31 V' + (31 - sh) + '" stroke="#5F9A5C" stroke-width="2" stroke-linecap="round"/><path d="M12 ' + (35 - sh) + ' q-6 -5 -8 -1 q4 4 8 1zM12 ' + (31 - sh + 2) + ' q6 -6 8 -2 q-4 5 -8 2z" fill="#78B06E"/>' + (n >= 3 ? '<circle cx="12" cy="' + (31 - sh) + '" r="3" fill="#F29EB2"/>' : '') : '<circle cx="12" cy="29" r="1.8" fill="#C7B18E"/>') + '</svg>';
      }
      out += '<span class="' + cls + '" title="' + C.short(d) + ': ' + n + ' session' + (n === 1 ? '' : 's') + '">' + mark + '<i>' + lbl + '</i></span>';
    }
    return out + '</div>';
  }

  // ---------- render ----------
  A.screen('learning', { nav: 'Learning', title: 'Learning', icon: 'sprout', group: 'life', rank: 5, when: A.on('learning'), render: function (P) {
    var s = D(), th = theme(), L = LEVELS[th], t = C.today();
    var wk = s.log.filter(function (e) { var dd = C.diffDays(C.parse(e.d), t); return dd >= 0 && dd < 7; });
    var days = Object.keys(byDay(wk)).length, sk = streak(s.log), mastered = s.skills.filter(function (k) { return level(k) === 4; }).length;
    var heroLine = !s.log.length ? 'Your first practice is the hardest one. Log it below and watch it grow.' :
      sk > 1 ? 'You have practised ' + sk + ' days in a row. Lovely and steady.' : days ? 'You showed up on ' + days + ' day' + (days === 1 ? '' : 's') + ' this week.' : 'A quiet week so far. Ten minutes counts.';
    var stripTitle = { meadow: 'Your practice garden', blush: 'tally of the fortnight', summit: 'Last 14 days' }[th];
    var hero = { span: 12, leaf: 'L', cls: 'ln-hero', body:
      '<div class="ln-hero-l"><p class="ln-kicker">' + (th === 'summit' ? 'Trail log' : th === 'blush' ? 'this week' : 'This week') + '</p>' +
      '<p class="ln-big"><b>' + wk.length + '</b> <span>practice session' + (wk.length === 1 ? '' : 's') + '</span></p><p class="ln-line">' + esc(heroLine) + '</p>' +
      '<div class="ln-stats"><span><b>' + sk + '</b> day streak</span><span><b>' + s.skills.length + '</b> learning</span><span><b>' + mastered + '</b> ' + (th === 'summit' ? 'summits' : 'finished') + '</span></div></div>' +
      '<div class="ln-hero-r"><p class="ln-strip-t">' + stripTitle + '</p>' + strip(s.log) + '</div>' };

    var cards = s.skills.map(function (k, i) {
      var f = frac(k), lv = level(k), left = Math.max(0, nextAt(k) - k.done);
      var next = lv >= 4 ? (th === 'summit' ? 'You reached the top. Plant your flag.' : 'All done. Beautifully.') : left + ' more ' + esc(unitWord(k, left)) + ' to ' + L[lv + 1];
      return { span: 4, leaf: i % 2 ? 'R' : 'L', cls: 'ln-skill tone-' + k.color + (lv === 4 ? ' ln-done' : ''), id: 'ln-' + k.id, body:
        '<button class="icon-btn ln-edit" data-act="lnEdit" data-id="' + k.id + '" aria-label="Edit ' + esc(k.name) + '">' + I('pen') + '</button>' +
        '<div class="ln-art">' + art(k) + '</div>' +
        '<p class="ln-lvl"><span class="ln-badge">' + (th === 'meadow' ? 'Level ' + (lv + 1) : th === 'blush' ? NUMS[lv] === '0' ? 'begun' : 'chapter ' + NUMS[lv] : 'Stage ' + lv + '/4') + '</span> ' + L[lv] + '</p>' +
        '<h3 class="ln-name">' + esc(k.name) + '</h3>' +
        '<div class="ln-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + k.total + '" aria-valuenow="' + k.done + '" aria-label="' + esc(k.name) + ' progress"><i style="width:' + (f * 100).toFixed(1) + '%"></i>' +
        [1, 2, 3].map(function (q) { return '<em style="left:' + q * 25 + '%"' + (f >= q / 4 ? ' class="on"' : '') + '></em>'; }).join('') + '</div>' +
        '<p class="ln-count"><b>' + k.done + '</b> of ' + k.total + ' ' + esc(k.unit) + ' <span class="ln-pct">' + Math.round(f * 100) + '%</span></p>' +
        '<p class="ln-next">' + next + '</p>' +
        '<div class="ln-act"><button class="icon-btn ln-minus" data-act="lnStep" data-id="' + k.id + '" data-v="-1" aria-label="One less ' + esc(unitWord(k, 1)) + '"' + (k.done ? '' : ' disabled') + '>' + I('minus') + '</button>' +
        '<button class="btn btn-soft ln-plus" data-act="lnStep" data-id="' + k.id + '" data-v="1"' + (lv === 4 ? ' disabled' : '') + '>' + I('plus') + '<span>One ' + esc(unitWord(k, 1)) + ' done</span></button></div>' };
    });
    var add = { span: 4, leaf: s.skills.length % 2 ? 'R' : 'L', cls: 'ln-add', title: T('Learn something new'), body:
      '<p class="muted small">A language, an instrument, a course. Break it into pieces you can count.</p>' +
      '<label class="ln-f"><span>What is it?</span><input id="ln-new-name" placeholder="Pottery, Python, French..." data-enter="lnAdd"></label>' +
      '<div class="ln-f2"><label class="ln-f"><span>How many</span><input id="ln-new-total" type="number" min="1" inputmode="numeric" value="20" data-enter="lnAdd"></label>' +
      '<label class="ln-f"><span>Of what</span><input id="ln-new-unit" placeholder="lessons" data-enter="lnAdd"></label></div>' +
      '<button class="btn btn-soft ln-go" data-act="lnAdd">' + I('plus') + 'Add to my learning</button>' };
    var opts = s.skills.map(function (k) { return '<option value="' + k.id + '">' + esc(k.name) + '</option>'; }).join('');
    var recent = s.log.slice().reverse().sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; }).slice(0, 7);
    var list = recent.length ? '<ul class="ln-log">' + recent.map(function (e) {
      var k = find(e.sk); var dd = C.diffDays(C.parse(e.d), t);
      return '<li><span class="ln-when">' + (dd === 0 ? 'Today' : dd === 1 ? 'Yesterday' : C.short(C.parse(e.d))) + '</span><span class="ln-what"><b>' + esc(k ? k.name : 'Removed skill') + '</b> +' + e.n + (e.note ? '<small>' + esc(e.note) + '</small>' : '') + '</span>' +
        '<button class="icon-btn" data-act="lnUnlog" data-id="' + e.id + '" aria-label="Remove this entry">' + I('close') + '</button></li>';
    }).join('') + '</ul>' : '<p class="empty">Nothing logged yet. Every lesson you tick lands here, with a note if you like.</p>';
    var log = { span: s.skills.length % 3 === 2 ? 12 : 8, leaf: 'R', cls: 'ln-logcard', title: T(th === 'summit' ? 'Field notes' : 'Practice log'), aside: s.log.length ? '<span class="muted small">' + s.log.length + ' in total</span>' : '', body:
      (s.skills.length ? '<div class="ln-quick"><select id="ln-q-sk" aria-label="Which skill">' + opts + '</select><input id="ln-q-n" type="number" min="1" value="1" aria-label="How many" inputmode="numeric">' +
      '<input id="ln-q-note" placeholder="What did you practise? (optional)" data-enter="lnLog"><button class="btn btn-soft" data-act="lnLog">' + I('check') + 'Log it</button></div>' : '') + list };
    if (!s.skills.length) {
      add.leaf = 'R';
      return A.page({ title: T('Learning'), sub: 'Skills and courses, one lesson at a time.', cards: [hero, { span: 8, leaf: 'L', cls: 'ln-empty', body: '<div class="ln-art">' + art({ id: 'empty', done: 0, total: 1, color: 'pink' }) + '</div><p class="ln-empty-t">What would you love to be able to do by December?</p><p class="muted">Add a skill and give it a number to count towards. Each lesson you log moves it on.</p>' }, add] });
    }
    return A.page({ title: T('Learning'), sub: 'Skills and courses, one lesson at a time. Every ' + (th === 'summit' ? 'quarter of the climb is a new camp.' : th === 'blush' ? 'quarter is a new chapter.' : 'quarter of the way is a new level.'), cards: [hero].concat(cards, [add, log]) });
  }, after: function (main) {
    var u = A._lnUp; A._lnUp = null;
    if (!u) return;
    var card = main.querySelector('#ln-' + u.id); if (!card) return;
    var L = LEVELS[theme()], b = document.createElement('div');
    b.className = 'ln-pop'; b.setAttribute('role', 'status');
    b.innerHTML = '<span>' + (u.lv === 4 ? (theme() === 'summit' ? 'Summit reached' : 'Finished') : theme() === 'blush' ? 'a new chapter' : 'Level up') + '</span><b>' + esc(L[u.lv]) + '</b>';
    card.appendChild(b); card.classList.add('ln-up');
    var art = card.querySelector('.ln-art'); if (art) A.sparkle(art, true);
    setTimeout(function () { b.classList.add('out'); card.classList.remove('ln-up'); }, 2400);
    setTimeout(function () { b.remove(); }, 2900);
  } });

  function stepBy(k, n, note) {
    var s = D(), before = level(k);
    k.done = Math.max(0, Math.min(k.total, k.done + n));
    if (n > 0) s.log.push({ id: uid(), d: C.todayIso(), sk: k.id, n: n, note: note || '' });
    var after = level(k);
    if (after > before) { A._lnUp = { id: k.id, lv: after }; A.toast(after === 4 ? k.name + ': all done. What a thing to have learned.' : k.name + ' reached ' + LEVELS[theme()][after] + '.'); }
    A.save(); A.render();
  }
  A.act.lnStep = function (el) {
    var k = find(el.getAttribute('data-id')), v = +el.getAttribute('data-v'); if (!k) return;
    if (v < 0) {
      var s = D();
      for (var i = s.log.length - 1; i >= 0; i--) if (s.log[i].sk === k.id && s.log[i].d === C.todayIso()) { s.log[i].n -= 1; if (s.log[i].n <= 0) s.log.splice(i, 1); break; }
      k.done = Math.max(0, k.done - 1); A.save(); A.render(); return;
    }
    stepBy(k, 1);
    var b = document.querySelector('#ln-' + k.id + ' .ln-plus'); if (b && !A._lnUp) A.sparkle(b);
  };
  A.act.lnLog = function () {
    var id = (document.getElementById('ln-q-sk') || {}).value, k = find(id); if (!k) return;
    var n = Math.max(1, Math.round(+document.getElementById('ln-q-n').value || 1)), note = document.getElementById('ln-q-note').value.trim();
    stepBy(k, n, note);
    A.toast('Logged ' + n + ' ' + unitWord(k, n) + ' of ' + k.name);
  };
  A.act.lnUnlog = function (el) {
    var s = D(), id = el.getAttribute('data-id');
    s.log = s.log.filter(function (e) { if (e.id === id) { var k = find(e.sk); if (k) k.done = Math.max(0, k.done - e.n); return false; } return true; });
    A.save(); A.render(); A.toast('Entry removed');
  };
  A.act.lnAdd = function () {
    var n = document.getElementById('ln-new-name'), name = n.value.trim();
    if (!name) { n.focus(); n.classList.add('ln-shake'); setTimeout(function () { n.classList.remove('ln-shake'); }, 500); return; }
    var s = D(), k = mk({ name: name, total: document.getElementById('ln-new-total').value, unit: document.getElementById('ln-new-unit').value.trim() || 'lessons' }, 0, s.skills.length);
    k.src = null; s.skills.push(k); A.save(); A.render(); A.toast(name + ' added. Here is to the first lesson.');
    var c = document.getElementById('ln-' + k.id); if (c) { c.classList.add('ln-new'); c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  };
  A.act.lnEdit = function (el) {
    var k = find(el.getAttribute('data-id')); if (!k) return;
    A.modal('<h2 class="ct">' + T('Edit skill') + '</h2><div class="ln-modal" data-id="' + k.id + '">' +
      '<label class="ln-f"><span>Name</span><input id="ln-e-name" value="' + esc(k.name) + '"></label>' +
      '<div class="ln-f2"><label class="ln-f"><span>Done so far</span><input id="ln-e-done" type="number" min="0" value="' + k.done + '"></label><label class="ln-f"><span>Out of</span><input id="ln-e-total" type="number" min="1" value="' + k.total + '"></label></div>' +
      '<label class="ln-f"><span>Counted in</span><input id="ln-e-unit" value="' + esc(k.unit) + '"></label>' +
      '<div class="ln-colors" role="radiogroup" aria-label="Colour">' + C.COLORS.map(function (c) { return '<button class="ln-sw tone-' + c + (c === k.color ? ' on' : '') + '" role="radio" aria-checked="' + (c === k.color) + '" aria-label="' + c + '" data-act="lnColor" data-c="' + c + '"></button>'; }).join('') + '</div>' +
      '<div class="btn-row ln-mrow"><button class="btn btn-soft" data-act="lnSave" data-id="' + k.id + '">' + I('check') + 'Save</button><button class="btn btn-quiet ln-del" data-act="lnDel" data-id="' + k.id + '">Delete this skill</button></div></div>');
  };
  A.act.lnColor = function (el) { el.parentNode.querySelectorAll('.ln-sw').forEach(function (b) { b.classList.toggle('on', b === el); b.setAttribute('aria-checked', b === el); }); };
  A.act.lnSave = function (el) {
    var k = find(el.getAttribute('data-id')); if (!k) return;
    k.name = document.getElementById('ln-e-name').value.trim() || k.name;
    k.total = Math.max(1, Math.round(+document.getElementById('ln-e-total').value || k.total));
    k.done = Math.max(0, Math.min(k.total, Math.round(+document.getElementById('ln-e-done').value || 0)));
    k.unit = document.getElementById('ln-e-unit').value.trim() || k.unit;
    var sw = document.querySelector('.ln-sw.on'); if (sw) k.color = sw.getAttribute('data-c');
    A.save(); A.act.closeModal(); A.toast('Saved');
  };
  A.act.lnDel = function (el) {
    if (!el.classList.contains('sure')) { el.classList.add('sure'); el.textContent = 'Tap again to delete it and its log'; return; }
    var s = D(), id = el.getAttribute('data-id'), k = find(id);
    if (k && k.src) s.removed.push(k.src);
    s.skills = s.skills.filter(function (x) { return x.id !== id; }); s.log = s.log.filter(function (e) { return e.sk !== id; });
    A.save(); A.act.closeModal(); A.toast('Removed ' + (k ? k.name : 'skill'));
  };

  // ---------- Maya's demo: a believable practice log ----------
  var NOTES = { Spanish: ['Past tense, finally clicking', 'Podcast on the bus', 'Ordered coffee in Spanish', 'Unit 9 review', 'Flashcards before bed'], Ukulele: ['F chord is less awful', 'Riptide, slowly', 'Strumming pattern practice', ''], 'Watercolour basics': ['Wet on wet skies', 'Painted the balcony plants', 'Colour mixing sheet', ''] };
  A.seedDemoFor('learning', function (P, S, today) {
    var s = D(), log = s.log;
    s.skills.forEach(function (k, i) {
      for (var d = 40; d >= 0; d--) {
        var r = C.hash(d + ':' + i + ':' + k.name);
        if (r < (i === 0 ? .55 : .22) && !(d === 0 && i)) {
          var notes = NOTES[k.name] || [''], n = i === 0 && r < .12 ? 2 : 1;
          log.push({ id: 'demo' + i + '-' + d, d: C.iso(C.addDays(today, -d)), sk: k.id, n: n, note: r < .4 ? notes[Math.floor(C.hash(d * 7 + 'n' + k.name) * notes.length)] : '' });
        }
      }
    });
    // a spread of progress so every stage shows; Watercolour is one class from finishing (try the button)
    [.56, .3, .92].forEach(function (f, i) { var k = s.skills[i]; if (k) k.done = Math.min(k.total - (i === 2 ? 1 : 0), Math.round(k.total * f)); });
  });
})();
