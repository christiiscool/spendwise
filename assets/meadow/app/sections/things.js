/* Things to do this year (screen id: things). A tick-off list as long as the year's last two digits,
   with a jar that fills: Meadow, a glass jar of blossoms; Blush, a sheet of stamps; Summit, a sky of stars.
   Add, edit, delete and filter in the app. Stored in localStorage: things (done, by id), things_ui (your edits),
   thingsExtra (older added items, still read). */
(function () {
  var esc = C.esc, I = Icons.get, A = App;
  var fresh = null; // id of the thing just ticked, so its piece drops in
  function S() { return C.store; }
  function th() { return A.P.theme; }
  function N(P) { return +P.yy || 27; }
  function ui() { var o = S().obj('things_ui'); o.edit = o.edit || {}; o.del = o.del || {}; o.add = o.add || []; return o; }
  function doneMap() { return S().obj('things'); }
  function items(P) {
    var u = ui(), base = (P.mod.things.items || []).map(String), out = [];
    base.concat(S().arr('thingsExtra').map(String)).forEach(function (t, i) { var id = String(i); if (!u.del[id]) out.push({ id: id, t: u.edit[id] != null ? u.edit[id] : t }); });
    u.add.forEach(function (x) { if (!u.del[x.id]) out.push({ id: x.id, t: u.edit[x.id] != null ? u.edit[x.id] : x.t }); });
    return out;
  }
  function isDone(id) { return !!doneMap()[id]; }
  function doneDate(id) { var v = doneMap()[id]; return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? C.parse(v) : null; }
  function counts(P) { var l = items(P), d = l.filter(function (x) { return isDone(x.id); }).length; return { list: l, done: d, n: N(P) }; }

  // ---------- the jar (one per theme) ----------
  var PET = ['#F29EB2', '#F2C46A', '#B9A3E6', '#9CCB8C', '#8DB8E6', '#F4A27E'];
  function order(P) {
    // done things in the order they were done (dated ones by date, then the rest by list order)
    var l = items(P).filter(function (x) { return isDone(x.id); });
    return l.map(function (x, i) { var d = doneDate(x.id); return { id: x.id, k: d ? d.getTime() : -1e15 + i }; }).sort(function (a, b) { return a.k - b.k; }).map(function (x) { return x.id; });
  }
  function meadowJar(P, c) {
    var ids = order(P), n = Math.max(c.n, c.done), cols = n <= 30 ? 6 : n <= 60 ? 8 : 10, sp = 150 / cols, r = sp * .52, o = '';
    o += '<svg class="tj tj-meadow" viewBox="0 0 240 300" role="img" aria-label="' + c.done + ' of ' + c.n + ' blossoms in the jar">' +
      '<defs><linearGradient id="tjg" x1="0" x2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".75"/><stop offset=".25" stop-color="#FFFFFF" stop-opacity=".15"/><stop offset=".8" stop-color="#FFFFFF" stop-opacity=".1"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".55"/></linearGradient>' +
      '<clipPath id="tjc"><path d="M52 78 C40 92 36 110 36 130 V262 C36 278 48 288 64 288 H176 C192 288 204 278 204 262 V130 C204 110 200 92 188 78Z"/></clipPath></defs>' +
      '<ellipse cx="120" cy="292" rx="92" ry="7" fill="rgba(46,70,52,.08)"/>' +
      '<path d="M52 78 C40 92 36 110 36 130 V262 C36 278 48 288 64 288 H176 C192 288 204 278 204 262 V130 C204 110 200 92 188 78Z" class="tj-glass"/>';
    o += '<g clip-path="url(#tjc)">';
    ids.forEach(function (id, k) {
      var row = Math.floor(k / cols), col = k % cols, x = 45 + sp / 2 + col * sp + (row % 2 ? sp * .22 : -sp * .22) + (C.hash('x' + id) - .5) * 3, y = 280 - r - row * sp * .86 + (C.hash('y' + id) - .5) * 3;
      var rot = Math.round(C.hash('r' + id) * 72), col2 = PET[k % 6], s = (r / 11).toFixed(3);
      o += '<g class="tj-b' + (id === fresh ? ' fresh' : '') + '" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"><g transform="rotate(' + rot + ') scale(' + s + ')">' +
        [0, 1, 2, 3, 4].map(function (i) { return '<ellipse cx="0" cy="-6" rx="5" ry="6.5" fill="' + col2 + '" transform="rotate(' + (i * 72) + ')"/>'; }).join('') + '<circle r="3.2" fill="#FFF3C4"/></g></g>';
    });
    // fill line for "all done"
    var rows = Math.ceil(n / cols), top = 280 - rows * sp * .86 - r * .6;
    o += '</g><path d="M44 ' + top.toFixed(0) + ' H196" class="tj-line"/><text x="198" y="' + (top - 4).toFixed(0) + '" text-anchor="end" class="tj-linet">full</text>' +
      '<path d="M52 78 C40 92 36 110 36 130 V262 C36 278 48 288 64 288 H176 C192 288 204 278 204 262 V130 C204 110 200 92 188 78Z" fill="url(#tjg)" class="tj-shine"/>' +
      '<rect x="56" y="52" width="128" height="28" rx="8" class="tj-lid"/><path d="M60 62 H180" class="tj-lidl"/>' +
      '<path d="M70 72 C 90 92 150 92 170 72" class="tj-string"/><g transform="translate(150 104) rotate(8)"><rect x="-26" y="-13" width="52" height="26" rx="5" class="tj-tag"/><text y="5" text-anchor="middle" class="tj-tagt">' + c.n + ' for ' + P.year + '</text></g>';
    return o + '</svg>';
  }
  var MOTIF = [
    '<path d="M0 7 C-9 0 -10 -5 -7 -8 C-4 -11 -1 -9 0 -6 C1 -9 4 -11 7 -8 C10 -5 9 0 0 7Z"/>',
    '<g>' + [0, 1, 2, 3, 4].map(function (i) { return '<ellipse cx="0" cy="-5" rx="3.2" ry="4.6" transform="rotate(' + i * 72 + ')"/>'; }).join('') + '<circle r="2.2" fill="#FFF5F3"/></g>',
    '<path d="M0 -9 L2.6 -2.8 L9 -2.6 L4 1.6 L5.6 8 L0 4.4 L-5.6 8 L-4 1.6 L-9 -2.6 L-2.6 -2.8Z"/>',
    '<path d="M4 -8 A9 9 0 1 0 6 6 A7 7 0 1 1 4 -8Z"/>'
  ];
  function blushSheet(P, c) {
    var list = c.list, n = Math.max(c.n, list.length), cols = n <= 30 ? 6 : n <= 60 ? 8 : 10, rows = Math.ceil(n / cols), w = 44, h = 52, gx = 6, gy = 8;
    var W = cols * (w + gx) + 18, H = rows * (h + gy) + 18, o = '<svg class="tj tj-blush" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + c.done + ' of ' + c.n + ' stamps collected">';
    o += '<rect x="2" y="2" width="' + (W - 4) + '" height="' + (H - 4) + '" rx="3" class="tj-sheet"/>';
    for (var k = 0; k < n; k++) {
      var it = list[k], x = 11 + (k % cols) * (w + gx), y = 11 + Math.floor(k / cols) * (h + gy), on = it && isDone(it.id);
      o += '<g class="tj-st' + (on ? ' on' : '') + (it && it.id === fresh ? ' fresh' : '') + '" transform="translate(' + x + ' ' + y + ')"><rect width="' + w + '" height="' + h + '" class="tj-perf"/><rect x="4" y="4" width="' + (w - 8) + '" height="' + (h - 8) + '" class="tj-face"/>';
      if (on) {
        o += '<g transform="translate(' + w / 2 + ' ' + (h / 2 - 3) + ') scale(1.25)" class="tj-motif">' + MOTIF[k % 4] + '</g>' +
          '<g class="tj-pm" transform="translate(' + (w - 8) + ' ' + (h - 10) + ') rotate(-14)"><circle r="10"/><path d="M-26 -3 C-20 -7 -14 1 -8 -3 M-26 3 C-20 -1 -14 7 -8 3"/></g>';
      } else o += '<text x="' + w / 2 + '" y="' + (h / 2 + 7) + '" text-anchor="middle" class="tj-num">' + (k + 1) + '</text>';
      o += '</g>';
    }
    return o + '</svg>';
  }
  function summitSky(P, c) {
    var list = c.list, n = Math.max(c.n, list.length), pts = [], seedN = 0, o;
    for (var k = 0; k < n; k++) {
      var p, tries = 0;
      do { p = [20 + C.hash('sx' + k + ':' + seedN) * 280, 18 + C.hash('sy' + k + ':' + seedN) * 168]; seedN++; tries++; } while (tries < 40 && pts.some(function (q) { return Math.hypot(q[0] - p[0], q[1] - p[1]) < 22; }));
      pts.push(p);
    }
    o = '<svg class="tj tj-summit" viewBox="0 0 320 300" role="img" aria-label="' + c.done + ' of ' + c.n + ' stars lit">' +
      '<defs><linearGradient id="tjsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0C1424"/><stop offset=".6" stop-color="#182844"/><stop offset="1" stop-color="#2A3C5C"/></linearGradient>' +
      '<radialGradient id="tjglow"><stop offset="0" stop-color="#FFD27A" stop-opacity=".85"/><stop offset="1" stop-color="#FFB24A" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="320" height="300" rx="14" fill="url(#tjsky)"/>';
    // constellation lines between stars lit one after another
    var lit = []; list.forEach(function (it, k) { if (isDone(it.id)) lit.push(k); });
    for (var j = 1; j < lit.length; j++) { var a = pts[lit[j - 1]], b = pts[lit[j]]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 110) o += '<path d="M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' L' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + '" class="tj-con"/>'; }
    pts.forEach(function (p, k) {
      var it = list[k], on = it && isDone(it.id);
      if (on) o += '<g class="tj-star' + (it.id === fresh ? ' fresh' : '') + '" transform="translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')"><circle r="11" fill="url(#tjglow)" class="tj-sglow"/><path d="M0 -5.5 L1.3 -1.3 L5.5 0 L1.3 1.3 L0 5.5 L-1.3 1.3 L-5.5 0 L-1.3 -1.3Z" fill="#FFF1D0"/></g>';
      else o += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="1.6" class="tj-dim" style="animation-delay:' + (-C.hash('tw' + k) * 4).toFixed(2) + 's"/>';
    });
    o += '<path d="M0 300 V236 L40 214 L66 226 L104 190 L130 206 L168 168 L196 192 L226 178 L262 206 L292 196 L320 214 V300Z" fill="#26344F"/>' +
      '<path d="M168 168 L178 180 L172 178 L166 184 L160 178Z" fill="#C9D3E8" opacity=".7"/>' +
      '<path d="M0 300 V258 L50 240 L92 254 L140 232 L190 250 L240 236 L284 248 L320 240 V300Z" fill="#15262A"/>' +
      '<g transform="translate(206 262)"><path d="M-9 0 L0 -12 L9 0Z" fill="#E07A3F"/><path d="M0 -12 L-1.6 0 M0 -12 L1.6 0" stroke="#1B1410" stroke-width="1"/></g>' +
      '<circle cx="206" cy="257" r="16" fill="url(#tjglow)" opacity=".5"/></svg>';
    return o;
  }
  function jar(P, c) { return th() === 'blush' ? blushSheet(P, c) : th() === 'summit' ? summitSky(P, c) : meadowJar(P, c); }
  function cheer(c) {
    var f = c.n ? c.done / c.n : 0;
    if (!c.done) return th() === 'summit' ? 'A dark sky, ready for its first star.' : th() === 'blush' ? 'a fresh sheet of stamps, waiting for you.' : 'An empty jar, ready for its first blossom.';
    if (f >= 1) return 'All of them. What a year.';
    if (f >= .75) return 'Nearly there. Just ' + (c.n - c.done) + ' to go.';
    if (f >= .5) return 'More than half done. Look at that.';
    if (f >= .25) return 'A quarter of the way, and counting.';
    return 'A lovely start. One small adventure at a time.';
  }
  function jarCard(P, c) {
    return '<div class="tj-wrap">' + jar(P, c) + '</div><p class="tj-count"><b>' + c.done + '</b><span>of ' + c.n + ' ' + (th() === 'summit' ? 'stars lit' : th() === 'blush' ? 'stamps collected' : 'done') + '</span></p><p class="tj-cheer">' + cheer(c) + '</p>' +
      '<div class="tj-marks">' + [.25, .5, .75, 1].map(function (m) { var at = Math.ceil(c.n * m); return '<span class="' + (c.done >= at ? 'on' : '') + '"><i></i>' + at + '</span>'; }).join('') + '</div>';
  }

  // ---------- the list ----------
  function row(it, k, edit) {
    var on = isDone(it.id), d = doneDate(it.id);
    if (edit) return '<li class="th-row editing" data-id="' + it.id + '"><span class="th-n">' + (k + 1) + '</span><input type="text" class="th-edit" value="' + esc(it.t) + '" data-enter="thingEditGo" data-id="' + it.id + '" aria-label="Edit thing"><button class="icon-btn" data-act="thingEditOk" aria-label="Save">' + I('check') + '</button></li>';
    return '<li class="th-row' + (on ? ' on' : '') + '" data-id="' + it.id + '"><button class="thing" data-act="thing" data-id="' + it.id + '" aria-pressed="' + on + '"><span class="th-n">' + (k + 1) + '</span>' + A.check(on) +
      '<span class="th-t">' + esc(it.t) + (on && d ? '<small>Done ' + C.short(d) + '</small>' : '') + '</span></button>' +
      '<span class="th-acts"><button class="icon-btn" data-act="thingEdit" data-id="' + it.id + '" aria-label="Edit ' + esc(it.t) + '">' + I('pen') + '</button><button class="icon-btn th-del" data-act="thingDel" data-id="' + it.id + '" aria-label="Delete ' + esc(it.t) + '">' + I('close') + '</button></span></li>';
  }
  function listHTML(P) {
    var c = counts(P), f = A._thingsF || 'all', out = '', editing = A._thingEdit;
    c.list.forEach(function (it, k) { var on = isDone(it.id); if (f === 'todo' && on && editing !== it.id) return; if (f === 'done' && !on) return; out += row(it, k, editing === it.id); });
    if (!out) out = '<li class="th-none">' + (f === 'done' ? (th() === 'blush' ? 'nothing ticked yet. Pick one and make it happen.' : 'Nothing ticked yet. Pick one and make it happen.') : f === 'todo' ? 'All done. Every single one.' : 'Your list is empty. Add the first small adventure above.') + '</li>';
    var open = c.n - c.list.length;
    if (open > 0 && f !== 'done') out += '<li class="th-open"><button data-act="thingFocus">' + I('plus') + '<span>' + open + (open === 1 ? ' empty slot' : ' empty slots') + ' left. Add something you\'d love to do.</span></button></li>';
    return out;
  }
  function filters(P) {
    var c = counts(P), f = A._thingsF || 'all';
    return '<div class="seg th-filter" role="tablist" aria-label="Show">' + [['all', 'All', c.list.length], ['todo', 'To do', c.list.length - c.done], ['done', 'Done', c.done]].map(function (x) {
      return '<button role="tab" aria-selected="' + (f === x[0]) + '" class="' + (f === x[0] ? 'on' : '') + '" data-act="thingF" data-f="' + x[0] + '">' + x[1] + ' <b>' + x[2] + '</b></button>';
    }).join('') + '</div>';
  }
  function refresh() {
    var P = A.P, c = counts(P);
    var j = document.getElementById('th-jar'); if (j) j.innerHTML = jarCard(P, c);
    var l = document.getElementById('th-list'); if (l) l.innerHTML = listHTML(P);
    var f = document.getElementById('th-filter'); if (f) f.innerHTML = filters(P);
    var sub = document.querySelector('.view-things .psub'); if (sub) sub.textContent = subline(P, c);
    fresh = null;
  }
  function subline(P, c) { return c.done + ' of ' + c.n + ' done. Small adventures, one at a time.'; }

  // ---------- actions ----------
  A.act.thing = function (el) {
    var P = A.P, id = el.getAttribute('data-id'), d = doneMap(), before = counts(P).done;
    if (d[id]) delete d[id]; else d[id] = C.todayIso();
    A.save();
    var on = !!d[id], t = el.querySelector('.tick');
    el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); if (t) t.classList.toggle('on', on);
    var c = counts(P);
    if (on) {
      GFX.burst(t || el, false); fresh = id;
      var marks = [Math.ceil(c.n / 4), Math.ceil(c.n / 2), Math.ceil(c.n * 3 / 4), c.n], hit = marks.indexOf(c.done);
      if (c.done > before && hit >= 0 && before < c.done) {
        var msg = [['A quarter done', 'Already ' + c.done + ' small adventures this year.'], ['Halfway', c.done + ' of ' + c.n + '. The jar is half full.'], ['Three quarters', 'Only ' + (c.n - c.done) + ' left. You\'re on a roll.'], ['All ' + c.n + '!', 'Every single thing. What a year.']][hit];
        setTimeout(function () { GFX.celebrate(msg[0], msg[1], hit === 3); }, 500);
      } else A.toast(['Done. That one counts.', 'Lovely. Another one ticked off.', 'Look at you go.', 'Into the jar it goes.'][Math.floor(Math.random() * 4)]);
    }
    setTimeout(refresh, (A._thingsF === 'todo' && on) ? 650 : 280);
  };
  A.act.thingF = function (el) { A._thingsF = el.getAttribute('data-f'); refresh(); };
  A.act.thingAdd = function (el) {
    var inp = document.getElementById('th-new'), v = inp && inp.value.trim();
    if (!v) { if (inp) { inp.focus(); inp.classList.add('gf-bad'); setTimeout(function () { inp.classList.remove('gf-bad'); }, 900); } return; }
    ui().add.push({ id: GFX.uid('t'), t: v }); A.save();
    inp.value = ''; if ((A._thingsF || 'all') === 'done') A._thingsF = 'all';
    refresh(); inp.focus();
    var c = counts(A.P); A.toast(c.list.length > c.n ? 'Added. A bonus one, beyond your ' + c.n + '.' : 'Added. ' + (c.n - c.list.length) + ' slots left.');
    var last = document.querySelector('#th-list .th-row:last-of-type'); if (last) last.classList.add('new');
  };
  A.act.thingAddEnter = function () { A.act.thingAdd(); };
  A.act.thingFocus = function () { var i = document.getElementById('th-new'); if (i) { i.scrollIntoView({ block: 'center', behavior: GFX.reduced() ? 'auto' : 'smooth' }); i.focus({ preventScroll: true }); } };
  A.act.thingEdit = function (el) {
    A._thingEdit = el.getAttribute('data-id'); refresh();
    var i = document.querySelector('.th-edit'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); i.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); A._thingEdit = null; refresh(); } }); }
  };
  A.act.thingEditOk = function (el) { A.act.thingEditGo(el.parentNode.querySelector('input')); };
  A.act.thingEditGo = function (el) {
    var id = el.getAttribute('data-id'), v = el.value.trim();
    if (v) { ui().edit[id] = v; A.save(); }
    A._thingEdit = null; refresh(); A.toast('Saved.');
  };
  A.act.thingDel = function (el) {
    if (!el.classList.contains('sure')) { el.classList.add('sure'); el.setAttribute('aria-label', 'Tap again to delete'); el.innerHTML = '<span>Delete?</span>'; setTimeout(function () { if (el.isConnected && el.classList.contains('sure')) { el.classList.remove('sure'); el.innerHTML = I('close'); } }, 3000); return; }
    var id = el.getAttribute('data-id'), u = ui(); u.del[id] = 1; delete u.edit[id]; delete doneMap()[id]; A.save();
    var r = el.closest('.th-row'); if (r) { r.classList.add('gone'); setTimeout(refresh, 260); } else refresh();
    A.toast('Deleted.');
  };
  A.act.thingSurprise = function () {
    var P = A.P, todo = counts(P).list.filter(function (x) { return !isDone(x.id); });
    if (!todo.length) { A.toast('Nothing left to pick. You did them all.'); return; }
    if ((A._thingsF || 'all') === 'done') { A._thingsF = 'all'; refresh(); }
    var it = todo[Math.floor(Math.random() * todo.length)], r = document.querySelector('.th-row[data-id="' + it.id + '"]');
    if (r) { r.scrollIntoView({ block: 'center', behavior: GFX.reduced() ? 'auto' : 'smooth' }); r.classList.remove('picked'); void r.offsetWidth; r.classList.add('picked'); }
    A.toast('How about this one: ' + it.t);
  };

  // Maya's demo: give the ticked things the days they were done, so the list shows dates
  if (A.seedDemoFor) A.seedDemoFor('things', function (P, St, today) {
    var d = St.obj('things'), keys = Object.keys(d).filter(function (k) { return d[k] === 1; }), span = Math.max(20, C.diffDays(C.parse(P.year + '-01-01'), today));
    keys.forEach(function (k, i) { d[k] = C.iso(C.addDays(today, -Math.round(span * (1 - (i + 1) / (keys.length + 1))) )); });
  });

  A.screen('things', { nav: 'Things to do', title: 'Things for the year', icon: 'star', group: 'plan', rank: 5, when: A.on('things'), render: function (P) {
    var c = counts(P), blush = th() === 'blush';
    A._thingEdit = null;
    var add = '<div class="th-add"><input type="text" id="th-new" data-enter="thingAddEnter" placeholder="' + (blush ? 'something you\'d love to do…' : 'Something you\'d love to do this year') + '" aria-label="Add a thing"><button class="gfx-add" data-act="thingAdd">' + I('plus') + 'Add</button></div>';
    var tools = '<div class="th-tools"><div id="th-filter">' + filters(P) + '</div><button class="btn btn-quiet th-surprise" data-act="thingSurprise">' + I('spark') + '<span>Pick one for me</span></button></div>';
    var title = blush ? c.n + ' things for ' + P.year : th() === 'summit' ? c.n + ' things for ' + P.year : c.n + ' things for ' + P.year;
    return A.page({ title: title, sub: subline(P, c), cards: [
      { span: 4, leaf: 'L', cls: 'th-jar-card', body: '<div id="th-jar">' + jarCard(P, c) + '</div>' },
      { span: 8, leaf: blush ? 'R' : 'R', cls: 'things-card', title: A.T('Your list'), body: add + tools + '<ol class="things" id="th-list">' + listHTML(P) + '</ol>' }] });
  } });
})();
