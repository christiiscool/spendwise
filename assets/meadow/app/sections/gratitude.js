/* Gratitude (screen id: gratitude). One section per file.
   Good things live in days.<iso>.grat (a list of three texts, shared with Today and the demo).
   Its own state (key grat_ui): nothing personal, only the last memory shown so "shake" never repeats it straight away. */
(function () {
  var esc = C.esc, I = Icons.get, A = App;
  var T = A.T, on = A.on;
  var editIso = null, listN = 24, query = '';
  var PH = ['Something small that was good', 'Someone you are glad of', 'A moment you want to keep'];
  var NUDGE = ['a smell, a taste, a sound', 'a message that made you smile', 'something your body did today', 'a bit of weather you liked', 'something you finished', 'a kindness, given or received', 'a place you were glad to be', 'something you are looking forward to'];
  function theme() { return A.P.theme; }
  function rnd(i, k) { var x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }
  function reduce() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  // ---------- reading entries ----------
  function range(P) {
    var ys = A.yearStatus(), t = C.today();
    return { from: ys.before ? C.addDays(t, -120) : C.parse(P.year + '-01-01'), to: t };
  }
  function all(P) {
    var r = range(P), out = [], n = C.diffDays(r.from, r.to);
    for (var i = n; i >= 0; i--) {
      var d = C.addDays(r.from, i), iso = C.iso(d), x = A.day(iso);
      if (x && x.grat) x.grat.forEach(function (g, k) { if (g && String(g).trim()) out.push({ iso: iso, d: d, i: k, t: String(g) }); });
    }
    return out;
  }
  function gratCount(P) { return all(P).length; }
  function daysWith(P) { var s = {}; all(P).forEach(function (e) { s[e.iso] = 1; }); return s; }
  function streak() {
    var t = C.today(), n = 0, has = function (d) { var x = A.day(C.iso(d)); return x && x.grat && x.grat.some(function (g) { return g && String(g).trim(); }); };
    for (var i = has(t) ? 0 : 1; i < 400; i++) { if (has(C.addDays(t, -i))) n++; else break; }
    return n;
  }

  // ---------- the jar, drawn per theme ----------
  var JAR = 'M30 44 Q22 56 22 76 V180 Q22 198 40 198 H100 Q118 198 118 180 V76 Q118 56 110 44Z';
  var jid = 0;
  function notesJar(n, big) {
    var t = theme(), id = 'gj' + (jid++), k = Math.min(n, big ? 90 : 48), inner = '';
    if (t === 'summit') {
      for (var i = 0; i < k; i++) {
        var x = 32 + rnd(i, 1) * 76, y = 194 - Math.pow(rnd(i, 2), .8) * Math.min(140, 40 + k * 1.4);
        inner += '<g class="ff" style="--d:' + (-rnd(i, 3) * 5).toFixed(2) + 's;--dx:' + ((rnd(i, 4) - .5) * 10).toFixed(1) + 'px"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="5" class="ff-g"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="1.6" class="ff-c"/></g>';
      }
      return '<svg class="jar grat-jar" viewBox="0 0 140 210" aria-hidden="true"><defs><clipPath id="' + id + '"><path d="' + JAR + '"/></clipPath><radialGradient id="' + id + 'g"><stop offset="0" stop-color="#FFD98A" stop-opacity=".55"/><stop offset="1" stop-color="#FFB24A" stop-opacity="0"/></radialGradient></defs>' +
        '<ellipse cx="70" cy="150" rx="' + (30 + Math.min(40, k)) + '" ry="' + (40 + Math.min(40, k)) + '" fill="url(#' + id + 'g)" class="jar-halo"/>' +
        '<path d="' + JAR + '" fill="rgba(20,30,42,.55)"/><g clip-path="url(#' + id + ')">' + inner + '</g>' +
        '<path d="' + JAR + '" fill="rgba(237,229,214,.05)" stroke="#8FA1B3" stroke-width="2.6"/><rect x="34" y="26" width="72" height="20" rx="4" fill="#5B6B78"/><path d="M38 33 H102 M38 39 H102" stroke="#8FA1B3" stroke-width="1.2"/>' +
        '<path d="M36 28 C 36 6 104 6 104 28" fill="none" stroke="#8FA1B3" stroke-width="2"/><path d="M32 80 V170" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".18"/></svg>';
    }
    var cols = t === 'blush' ? ['#F2C4CD', '#FBE2E7', '#E7A1B3', '#F8D7DE', '#FFF1F3', '#EDB6C3'] : ['#F7C3CF', '#FFE3A3', '#CDE6C4', '#CFE0F4', '#DCD0F2', '#F9D2BE'];
    for (var j = 0; j < k; j++) {
      var r = Math.floor(j / 6), c = j % 6, nx = 28 + c * 14 + (r % 2) * 6, ny = 186 - r * 10, rot = ((C.hash('n' + j) - .5) * 60).toFixed(0);
      inner += t === 'blush'
        ? '<path d="M' + nx + ' ' + ny + ' c-4 -5 2 -9 5 -4 c3 -5 9 -1 5 4 l-5 5z" fill="' + cols[j % 6] + '" stroke="#8E4459" stroke-width=".7" transform="rotate(' + rot + ' ' + (nx + 5) + ' ' + ny + ')"/>'
        : '<g transform="rotate(' + rot + ' ' + (nx + 6) + ' ' + (ny + 4) + ')"><rect x="' + nx + '" y="' + ny + '" width="13" height="9" rx="1.5" fill="' + cols[j % 6] + '"/><path d="M' + nx + ' ' + (ny + 4.5) + ' H' + (nx + 13) + '" stroke="rgba(0,0,0,.08)" stroke-width=".8"/></g>';
    }
    if (t === 'blush') {
      return '<svg class="jar grat-jar" viewBox="0 0 140 210" aria-hidden="true"><defs><clipPath id="' + id + '"><path d="' + JAR + '"/></clipPath></defs><g clip-path="url(#' + id + ')">' + inner + '</g>' +
        '<path d="' + JAR + '" fill="none" stroke="#6E1F35" stroke-width="1.8" stroke-linejoin="round"/><path d="M31.5 45.5 Q24 57 23.5 77" fill="none" stroke="#6E1F35" stroke-width=".8" opacity=".6"/>' +
        '<path d="M34 46 V26 H106 V46" fill="#FFFCF8" stroke="#6E1F35" stroke-width="1.6"/><path d="M34 32 H106 M34 38 H106" stroke="#6E1F35" stroke-width=".7" stroke-dasharray="2 2.5"/>' +
        '<path d="M70 26 C 58 14 50 22 62 28 M70 26 C 82 14 90 22 78 28 M70 26 L 62 40 M70 26 L 79 41" fill="none" stroke="#B03E5E" stroke-width="1.4" stroke-linecap="round"/>' +
        '<g class="jar-label"><path d="M42 98 H98 V128 H42Z" fill="#FFFCF8" stroke="#6E1F35" stroke-width="1"/><text x="70" y="118" text-anchor="middle">good things</text></g></svg>';
    }
    return '<svg class="jar grat-jar" viewBox="0 0 140 210" aria-hidden="true"><defs><clipPath id="' + id + '"><path d="' + JAR + '"/></clipPath></defs><g clip-path="url(#' + id + ')">' + inner + '</g>' +
      '<path d="' + JAR + '" fill="rgba(255,255,255,.22)" stroke="var(--jar-line)" stroke-width="3"/><rect x="34" y="24" width="72" height="22" rx="6" fill="var(--jar-lid)"/><path d="M38 31 H102 M38 38 H102" stroke="#FFFFFF" stroke-width="1.5" opacity=".4"/>' +
      '<path d="M34 46 Q70 54 106 46" fill="none" stroke="#E79AAE" stroke-width="3"/><path d="M98 50 C 106 46 112 52 104 56 C 110 60 104 66 98 58Z" fill="#F29EB2"/>' +
      '<path d="M32 80 V170" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".55"/></svg>';
  }

  // ---------- inputs (Today card and this page) ----------
  function gratInputs(iso) {
    var g = (A.day(iso || null) || {}).grat || [];
    return [0, 1, 2].map(function (i) {
      return '<label class="gi"><span class="gi-n" aria-hidden="true">' + (i + 1) + '</span><input data-in="grat" data-live="gratLive" data-i="' + i + '"' + (iso ? ' data-d="' + iso + '"' : '') + ' value="' + esc(g[i] || '') + '" placeholder="' + PH[i] + '" aria-label="Good thing ' + (i + 1) + '" maxlength="140"></label>';
    }).join('');
  }
  A.act.gratLive = function (el) { var d = A.day(el.getAttribute('data-d') || null, true); d.grat = d.grat || []; d.grat[+el.getAttribute('data-i')] = el.value; A.save(); };
  A.act.grat = function (el) {
    var iso = el.getAttribute('data-d') || null, d = A.day(iso, true); d.grat = d.grat || [];
    var before = d._g3; d.grat[+el.getAttribute('data-i')] = el.value; A.save();
    var filled = d.grat.filter(function (x) { return x && String(x).trim(); }).length;
    var jar = el.closest('.card') && (document.querySelector('.gj-btn') || document.querySelector('.grat-mini'));
    if (el.value.trim()) dropNote(jar);
    if (filled === 3 && !before) { d._g3 = 1; A.save(); A.toast(theme() === 'summit' ? 'Three fireflies in the jar tonight.' : A.blush() ? 'three good things, kept.' : 'Three good things, kept.'); }
    var c = document.querySelector('.gj-count'); if (c) c.textContent = gratCount(A.P);
    var lat = document.getElementById('gr-lately'); if (lat) swap(lat, A.card(latelyCard(A.P)));
    var cal = document.getElementById('gr-cal'); if (cal) swap(cal, A.card(calCard(A.P)));
  };
  function dropNote(jar) {
    if (!jar || reduce()) return;
    var r = jar.getBoundingClientRect(), n = document.createElement('i');
    n.className = 'grat-drop'; n.style.left = (r.left + r.width / 2) + 'px'; n.style.top = (r.top - 10) + 'px';
    document.body.appendChild(n); setTimeout(function () { n.remove(); }, 900);
    jar.classList.remove('wobble'); void jar.offsetWidth; jar.classList.add('wobble');
  }
  A.gratitudeCard = function (P, span) {
    return { title: T('Three good things'), span: span || 5, leaf: 'R', tone: 'peach', cls: 'grat-card', body: '<div class="grat-row"><div class="grat-in">' + gratInputs() + '</div><a class="grat-mini" href="#/gratitude" aria-label="Open the gratitude jar">' + notesJar(gratCount(P)) + '</a></div>' };
  };

  // ---------- page cards ----------
  function jarCard(P) {
    var n = gratCount(P), t = theme(), word = t === 'summit' ? (n === 1 ? 'firefly in the jar' : 'fireflies in the jar') : (n === 1 ? 'good thing kept' : 'good things kept');
    var body = '<div class="gj-wrap"><button class="gj-btn" data-act="gratShake" aria-label="Shake the jar for a random good thing">' + notesJar(n, true) + '</button>' +
      '<div class="gj-side"><p class="big-num gj-count">' + n + '</p><p class="muted gj-word">' + word + (A.yearStatus().before ? ' lately' : ' in ' + P.year) + '</p>' +
      (n ? '<div class="btn-row"><button class="btn btn-soft" data-act="gratShake">' + I('spark') + (A.blush() ? 'shake the jar' : 'Shake the jar') + '</button><button class="btn btn-quiet" data-act="gratOpen">' + (A.blush() ? 'open it' : 'Open it') + '</button></div>'
        : '<p class="gj-empty">' + (A.blush() ? 'empty for now. write one small thing and watch it fall in.' : t === 'summit' ? 'No fireflies yet. Each good thing you write lights one up.' : 'Empty for now. Write one small thing and it drops in.') + '</p>') + '</div></div>' +
      '<div class="gj-memory" id="gr-memory" aria-live="polite"></div>';
    return { span: 5, leaf: 'L', tone: t === 'summit' ? '' : 'peach', cls: 'jar-card gj-card', id: 'gr-jar', body: body };
  }
  function todayCard(P) {
    var iso = editIso || C.todayIso(), d = C.parse(iso), isT = iso === C.todayIso();
    var nudge = NUDGE[Math.floor(C.hash(iso) * NUDGE.length)];
    var nav = '<div class="gt-nav"><button class="icon-btn" data-act="gratDay" data-v="-1" aria-label="Previous day">' + I('left') + '</button><span>' + (isT ? (A.blush() ? 'today' : 'Today') : C.nice(d)) + '</span>' +
      '<button class="icon-btn" data-act="gratDay" data-v="1" aria-label="Next day"' + (isT ? ' disabled' : '') + '>' + I('right') + '</button></div>';
    return { title: isT ? T('Three good things today') : T('Three good things'), span: 7, leaf: 'R', cls: 'gt-card', id: 'gr-today', aside: nav,
      body: '<div class="grat-in gt-in">' + gratInputs(isT ? null : iso) + '</div><p class="gt-nudge">' + (A.blush() ? 'stuck? try ' : 'Stuck? Try ') + nudge + '.</p>' };
  }
  function calCard(P) {
    var t = C.today(), y = t.getFullYear(), m = t.getMonth(), first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate(), lead = C.dow(first), cells = '', w = daysWith(P), cnt = 0;
    for (var b = 0; b < lead; b++) cells += '<i></i>';
    for (var k = 1; k <= n; k++) {
      var d = new Date(y, m, k), iso = C.iso(d), has = !!w[iso], fut = d > t; if (has) cnt++;
      cells += fut ? '<i class="gc fut"><b>' + k + '</b></i>' : '<button class="gc' + (has ? ' has' : '') + (iso === C.todayIso() ? ' is-today' : '') + (iso === editIso ? ' sel' : '') + '" data-act="gratPick" data-d="' + iso + '" aria-label="' + C.nice(d) + (has ? ', has good things' : '') + '"><b>' + k + '</b></button>';
    }
    var s = streak();
    return { title: T(C.MONTHS[m]), span: 5, leaf: 'L', cls: 'gc-card', id: 'gr-cal', aside: '<span class="muted small">' + cnt + (cnt === 1 ? ' good day' : ' good days') + '</span>',
      body: '<div class="gc-head">' + C.DAYS.map(function (x) { return '<span>' + x[0] + '</span>'; }).join('') + '</div><div class="gc-grid">' + cells + '</div>' +
        '<p class="gc-foot">' + (s ? (A.blush() ? s + (s === 1 ? ' day' : ' days') + ' in a row of noticing.' : s + (s === 1 ? ' day' : ' days') + ' in a row of noticing good things.') : (A.blush() ? 'tap a day to fill it in.' : 'Tap any day to add to it.')) + '</p>' };
  }
  function latelyCard(P) {
    var list = all(P).filter(function (e) { return e.iso !== C.todayIso(); }), q = query.trim().toLowerCase();
    if (q) list = list.filter(function (e) { return e.t.toLowerCase().indexOf(q) >= 0; });
    var shown = list.slice(0, A.blush() && listN === 24 ? 12 : listN), groups = '', cur = null;
    shown.forEach(function (e) {
      if (e.iso !== cur) { if (cur) groups += '</ul></li>'; cur = e.iso; groups += '<li class="gl-day"><p class="gl-date">' + C.DAYS[C.dow(e.d)].slice(0, 3) + ' ' + C.short(e.d) + '</p><ul>'; }
      groups += '<li class="slip" style="--r:' + ((C.hash(e.iso + e.i) - .5) * 3).toFixed(1) + 'deg"><span>' + esc(e.t) + '</span><button class="icon-btn gl-x" data-act="gratDel" data-d="' + e.iso + '" data-i="' + e.i + '" aria-label="Delete: ' + esc(e.t) + '">' + I('close') + '</button></li>';
    });
    if (cur) groups += '</ul></li>';
    var search = '<label class="gl-search">' + searchIc() + '<input type="search" data-live="gratFind" value="' + esc(query) + '" placeholder="' + (A.blush() ? 'find a good thing' : 'Find a good thing') + '" aria-label="Search your good things"></label>';
    return { title: T('Lately'), span: 7, leaf: 'R', cls: 'gl-card', id: 'gr-lately', aside: search,
      body: shown.length ? '<ul class="gl">' + groups + '</ul>' + (list.length > shown.length ? '<button class="btn btn-soft gl-more" data-act="gratMore">Show more (' + (list.length - listN) + ')</button>' : '')
        : A.empty(q ? 'Nothing matches "' + esc(query) + '" yet.' : 'Your good things will collect here, day by day.') };
  }
  function searchIc() { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>'; }

  A.screen('gratitude', { nav: 'Gratitude', title: 'Gratitude', icon: 'heart', group: 'day', rank: 4, when: on('gratitude'), render: function (P) {
    var t = theme();
    return A.page({ title: T('Good things'), sub: t === 'summit' ? 'Three a day. Each one becomes a firefly in the jar. Shake it on a dark day.' : A.blush() ? 'three a day, folded into the jar. shake it when you need a reminder.' : 'Three a day. Every one becomes a little note in the jar. Shake it when you need a reminder.',
      cards: [jarCard(P), todayCard(P), calCard(P), latelyCard(P)] });
  } });

  // ---------- actions ----------
  function swap(el, html) { var tmp = document.createElement('div'); tmp.innerHTML = html; var n = tmp.firstElementChild; el.replaceWith(n); return n; }
  A.act.gratShake = function () {
    var P = A.P, list = all(P).filter(function (e) { return e.iso !== C.todayIso(); }), jar = document.querySelector('.gj-btn'), box = document.getElementById('gr-memory');
    if (!list.length) { A.toast('Write a good thing first, then shake.'); return; }
    var ui = C.store.obj('grat_ui'), pickE, tries = 0;
    do { pickE = list[Math.floor(Math.random() * list.length)]; } while (list.length > 1 && ui.last === pickE.iso + ':' + pickE.i && tries++ < 6);
    ui.last = pickE.iso + ':' + pickE.i; A.save();
    if (jar) { jar.classList.remove('shaking'); void jar.offsetWidth; jar.classList.add('shaking'); }
    var ago = C.diffDays(pickE.d, C.today());
    setTimeout(function () {
      box.innerHTML = '<div class="memo"><p class="memo-when">' + C.nice(pickE.d) + ' <span>' + (ago === 1 ? 'yesterday' : ago + ' days ago') + '</span></p><p class="memo-t">' + esc(pickE.t) + '</p>' +
        '<div class="memo-btns"><button class="btn btn-quiet" data-act="gratShake">' + (A.blush() ? 'another' : 'Another') + '</button><button class="btn btn-quiet" data-act="gratFold">' + (A.blush() ? 'fold it back' : 'Fold it back') + '</button></div></div>';
      var m = box.querySelector('.memo'); if (m) m.classList.add('in');
      if (!reduce() && jar) A.sparkle(jar, false);
    }, reduce() ? 0 : 650);
  };
  A.act.gratFold = function () { var b = document.getElementById('gr-memory'); if (b) b.innerHTML = ''; var j = document.querySelector('.gj-btn'); if (j) j.focus(); };
  A.act.gratOpen = function () {
    var list = all(A.P), byM = {}, order = [];
    list.forEach(function (e) { var k = e.d.getFullYear() + '-' + e.d.getMonth(); if (!byM[k]) { byM[k] = []; order.push(k); } byM[k].push(e); });
    A.modal('<h2 class="ct">' + T('Everything in the jar') + '</h2><p class="muted">' + list.length + ' good things. Read slowly.</p><div class="go-list">' + order.map(function (k) {
      var m = +k.split('-')[1];
      return '<p class="mini-h">' + C.MONTHS[m] + ' <span class="muted">' + byM[k].length + '</span></p><ul>' + byM[k].map(function (e) { return '<li><small>' + e.d.getDate() + '</small>' + esc(e.t) + '</li>'; }).join('') + '</ul>';
    }).join('') + '</div>');
    document.querySelector('#modal .modal-card').classList.add('grat-modal');
  };
  A.act.gratDay = function (el) {
    var cur = C.parse(editIso || C.todayIso()), d = C.addDays(cur, +el.getAttribute('data-v'));
    if (d > C.today()) return;
    editIso = C.iso(d) === C.todayIso() ? null : C.iso(d); redrawDay(el.getAttribute('data-v'));
  };
  A.act.gratPick = function (el) { var iso = el.getAttribute('data-d'); editIso = iso === C.todayIso() ? null : iso; redrawDay(); var f = document.querySelector('#gr-today input'); if (f) f.focus({ preventScroll: false }); };
  function redrawDay(v) {
    var P = A.P; swap(document.getElementById('gr-today'), A.card(todayCard(P))); swap(document.getElementById('gr-cal'), A.card(calCard(P)));
    var b = v && document.querySelector('#gr-today [data-act="gratDay"][data-v="' + v + '"]'); if (b && !b.disabled) b.focus({ preventScroll: true });
  }
  A.act.gratDel = function (el) {
    var iso = el.getAttribute('data-d'), i = +el.getAttribute('data-i'), d = A.day(iso, true), old = d.grat[i];
    d.grat = d.grat.slice(); d.grat[i] = ''; A.save();
    var li = el.closest('.slip'); li.classList.add('gone');
    setTimeout(function () { var P = A.P; swap(document.getElementById('gr-lately'), A.card(latelyCard(P))); swap(document.getElementById('gr-cal'), A.card(calCard(P))); var c = document.querySelector('.gj-count'); if (c) c.textContent = gratCount(P); }, reduce() ? 0 : 280);
    A._gratUndo = { iso: iso, i: i, t: old };
    A.toast('Removed. Write it again any time.');
  };
  A.act.gratFind = function (el) { query = el.value; listN = 24; var lat = document.getElementById('gr-lately'), pos = el.selectionStart; var n = swap(lat, A.card(latelyCard(A.P))); var f = n.querySelector('.gl-search input'); f.focus(); try { f.setSelectionRange(pos, pos); } catch (e) { } };
  A.act.gratMore = function () { listN = Math.max(listN, 12) + 36; swap(document.getElementById('gr-lately'), A.card(latelyCard(A.P))); };
})();
