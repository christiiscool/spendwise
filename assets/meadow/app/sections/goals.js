/* Goals (screen id: goals). Add, edit and tick goals and milestones; a quarter-by-quarter timeline,
   next small steps, and a journey drawing per goal that suits the theme:
   Meadow: a path through the seasons; Blush: a hand-drawn ribbon; Summit: a trail to the summit.
   Your own goals and edits are kept in localStorage (goals_ui, ms, counts, goals_first); see goals-fx.js. */
(function () {
  var esc = C.esc, I = Icons.get, A = App;
  var QS = ['Q1', 'Q2', 'Q3', 'Q4'];
  var SEASON = ['Winter', 'Spring', 'Summer', 'Autumn'];
  var nid = 0;
  function S() { return C.store; }
  function th() { return A.P.theme; }
  function goalById(id) { return A.P.goals.filter(function (g) { return g.id === id; })[0]; }
  function msObj() { return S().obj('ms'); }
  function key(g, q, i) { return g.id + ':' + q + ':' + i; }
  function qDone(g, q) { var ms = msObj(); return g.quarters[q].length > 0 && g.quarters[q].every(function (m, i) { return ms[key(g, q, i)]; }); }
  function qCount(g, q) { var ms = msObj(); return g.quarters[q].filter(function (m, i) { return ms[key(g, q, i)]; }).length; }
  function areaOf(g) { return A.P.areas.filter(function (a) { return a.id === g.area || a.name === g.area || C.slug(a.name) === C.slug(g.area); })[0]; }
  function pctOf(g) { return A.goalProgress(g).pct; }

  // ---------- bezier helpers for the hand-made paths ----------
  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  function split(s, t) { var a = lerp(s[0], s[1], t), b = lerp(s[1], s[2], t), c = lerp(s[2], s[3], t), d = lerp(a, b, t), e = lerp(b, c, t); return [s[0], a, d, lerp(d, e, t)]; }
  function pt(p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
  function dOf(segs) { return segs.length ? 'M' + pt(segs[0][0]) + segs.map(function (s) { return ' C' + pt(s[1]) + ' ' + pt(s[2]) + ' ' + pt(s[3]); }).join('') : ''; }
  function partial(segs, pct) {
    pct = Math.max(0, Math.min(1, pct)); var x = pct * segs.length, k = Math.min(segs.length - 1, Math.floor(x)), t = x - k, out = segs.slice(0, k);
    if (pct >= 1) out = segs.slice(); else if (t > .001) out.push(split(segs[k], t));
    return { d: dOf(out), end: out.length ? out[out.length - 1][3] : segs[0][0] };
  }
  // the growing line starts where it was before the tick (from) and draws to the new end
  function grow(from, to) { var f = to > 0 ? Math.max(0, Math.min(1, 1 - from / to)) : 0; return 'pathLength="1" stroke-dasharray="1 1" style="--from:' + f.toFixed(3) + '"'; }

  // ---------- Meadow: a path through the seasons ----------
  var MSEG = [[[34, 112], [90, 130], [140, 80], [196, 96]], [[196, 96], [252, 112], [300, 128], [364, 112]], [[364, 112], [428, 96], [470, 70], [530, 92]], [[530, 92], [590, 114], [640, 60], [690, 66]]];
  function flower(x, y, on, big) {
    var r = big ? 1.35 : 1, o = '<g class="jm-fl' + (on ? ' on' : '') + '" transform="translate(' + x + ' ' + y + ') scale(' + r + ')"><path d="M0 0 V14" class="jm-stem"/>';
    if (on) { for (var i = 0; i < 5; i++) o += '<ellipse cx="0" cy="-7" rx="4.6" ry="7" transform="rotate(' + (i * 72) + ')" class="jm-pet"/>'; o += '<circle r="3.6" class="jm-eye"/>'; }
    else o += '<path d="M0 2 C-5 -2 -4 -10 0 -13 C4 -10 5 -2 0 2Z" class="jm-bud"/>';
    return o + '</g>';
  }
  function meadowArt(g, pct, prev) {
    var id = 'jm' + (++nid), p = partial(MSEG, pct), qd = QS.map(function (q) { return qDone(g, q); }), all = pct >= .999;
    var o = '<svg class="jr jr-meadow" viewBox="0 0 720 150" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs>' +
      '<linearGradient id="' + id + 's" x1="0" x2="1"><stop offset="0" stop-color="#E5EDF5"/><stop offset=".22" stop-color="#EAF0F4"/><stop offset=".3" stop-color="#F8E6EC"/><stop offset=".47" stop-color="#F7ECEE"/><stop offset=".55" stop-color="#FBF1D6"/><stop offset=".72" stop-color="#FAEFD3"/><stop offset=".8" stop-color="#F8E4D2"/><stop offset="1" stop-color="#F5DFCF"/></linearGradient>' +
      '<linearGradient id="' + id + 'h" x1="0" x2="1"><stop offset="0" stop-color="#F3F6F7"/><stop offset=".24" stop-color="#E4EEE6"/><stop offset=".32" stop-color="#CFE5C6"/><stop offset=".52" stop-color="#BEDDAE"/><stop offset=".6" stop-color="#B2D49D"/><stop offset=".76" stop-color="#D6D49E"/><stop offset=".84" stop-color="#E8C99B"/><stop offset="1" stop-color="#E5C39A"/></linearGradient>' +
      '<linearGradient id="' + id + 'g" x1="0" x2="1"><stop offset="0" stop-color="#EEF3F2"/><stop offset=".24" stop-color="#D5E6D3"/><stop offset=".32" stop-color="#B7D8A9"/><stop offset=".6" stop-color="#9FC98A"/><stop offset=".76" stop-color="#C7C68A"/><stop offset="1" stop-color="#D9B888"/></linearGradient></defs>' +
      '<rect width="720" height="150" rx="18" fill="url(#' + id + 's)"/>' +
      // winter snow, summer sun, autumn leaves
      '<g class="jm-snow">' + [[30, 24], [70, 44], [118, 18], [150, 52], [44, 70], [96, 66], [170, 30]].map(function (s) { return '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="1.8"/>'; }).join('') + '</g>' +
      '<circle cx="452" cy="36" r="22" fill="#FBE7A6" opacity=".55"/><circle cx="452" cy="36" r="13" fill="#F6D06A" opacity=".9"/>' +
      '<g class="jm-pblossom">' + [[260, 28], [300, 46], [330, 22]].map(function (s) { return '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="2.4"/>'; }).join('') + '</g>' +
      '<path d="M0 100 C 80 82 150 94 220 86 S 380 74 460 84 S 620 70 720 80 V150 H0Z" fill="url(#' + id + 'h)"/>' +
      // four trees, one per season
      '<g class="jm-tree" transform="translate(120 88)"><path d="M0 0 V-22 M0 -14 L-7 -21 M0 -18 L6 -26 M0 -9 L6 -14" stroke="#9A8B7E" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="-4" cy="-24" r="2" fill="#FFF"/><circle cx="5" cy="-28" r="2" fill="#FFF"/></g>' +
      '<g class="jm-tree" transform="translate(292 84)"><path d="M0 0 V-14" stroke="#8C7A66" stroke-width="2.2"/><circle cy="-24" r="13" fill="#CFE5C6"/><g fill="#F29EB2"><circle cx="-6" cy="-28" r="2.6"/><circle cx="5" cy="-30" r="2.4"/><circle cx="7" cy="-20" r="2.4"/><circle cx="-5" cy="-18" r="2.2"/><circle cx="0" cy="-24" r="2"/></g></g>' +
      '<g class="jm-tree" transform="translate(478 82)"><path d="M0 0 V-14" stroke="#7E6A55" stroke-width="2.4"/><circle cy="-25" r="15" fill="#8CC07D"/><circle cx="-5" cy="-30" r="5" fill="#A6D196" opacity=".8"/></g>' +
      '<g class="jm-tree" transform="translate(618 78)"><path d="M0 0 V-13" stroke="#7E6A55" stroke-width="2.2"/><circle cy="-23" r="13" fill="#EBA56E"/><circle cx="5" cy="-27" r="5" fill="#F2C46A" opacity=".85"/><ellipse class="jm-leaf" cx="16" cy="-6" rx="2.2" ry="3.6" fill="#E08A5A"/></g>' +
      '<path d="M0 122 C 120 110 240 130 360 120 S 600 110 720 122 V150 H0Z" fill="url(#' + id + 'g)"/>' +
      '<path d="' + dOf(MSEG) + '" class="jm-way"/>' +
      (p.d ? '<path d="' + p.d + '" class="jm-done" ' + grow(prev, pct) + '/>' : '');
    SEASON.forEach(function (s, i) { o += '<text x="' + (90 + i * 170) + '" y="20" text-anchor="middle" class="jm-season">' + s + '</text>'; });
    o += '<g transform="translate(34 112)"><rect x="-12" y="-20" width="24" height="12" rx="3" class="jm-sign"/><path d="M0 -8 V6" class="jm-stem"/><text y="-11" text-anchor="middle" class="jm-signt">Jan</text></g>';
    [MSEG[0][3], MSEG[1][3], MSEG[2][3]].forEach(function (q, i) { o += flower(q[0], q[1] - 14, qd[i]) + '<text x="' + q[0] + '" y="' + (q[1] + 16) + '" text-anchor="middle" class="jm-l">Q' + (i + 1) + '</text>'; });
    o += flower(690, 50, all, true) + '<text x="690" y="84" text-anchor="middle" class="jm-l">Dec</text>';
    o += '<g class="jr-you" transform="translate(' + pt(p.end).replace(' ', ' ') + ')"><circle r="11" class="jr-halo"/><circle r="6" class="jr-dot"/></g>';
    return o + '</svg>';
  }

  // ---------- Blush: a hand-drawn ribbon ----------
  var BSEG = [[[30, 66], [85, 26], [145, 106], [200, 66]], [[200, 66], [255, 26], [315, 106], [370, 66]], [[370, 66], [425, 26], [485, 106], [540, 66]], [[540, 66], [595, 26], [640, 96], [676, 66]]];
  function blushArt(g, pct, prev) {
    var p = partial(BSEG, pct), qd = QS.map(function (q) { return qDone(g, q); }), all = pct >= .999, gr = grow(prev, pct);
    var o = '<svg class="jr jr-blush" viewBox="0 -14 720 160" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
      '<path d="' + dOf(BSEG) + '" class="jb-pencil"/>';
    if (p.d) o += '<path d="' + p.d + '" class="jb-edge" ' + gr + '/><path d="' + p.d + '" class="jb-body" ' + gr + '/><path d="' + p.d + '" class="jb-shine" ' + gr + '/>';
    ['jan  feb  mar', 'apr  may  jun', 'jul  aug  sep', 'oct  nov  dec'].forEach(function (m, i) { o += '<text x="' + (115 + i * 170) + '" y="140" text-anchor="middle" class="jb-m">' + m + '</text>'; });
    [BSEG[0][3], BSEG[1][3], BSEG[2][3]].forEach(function (q, i) {
      var x = q[0], y = q[1];
      o += '<path d="M' + (x - 2) + ' ' + y + ' C' + (x - 14) + ' ' + (y - 4) + ' ' + (x - 10) + ' ' + (y - 22) + ' ' + x + ' ' + (y - 20) + ' C' + (x + 10) + ' ' + (y - 22) + ' ' + (x + 14) + ' ' + (y - 4) + ' ' + (x + 2) + ' ' + y + '" class="jb-knot' + (qd[i] ? ' on' : '') + '"/>' +
        '<text x="' + x + '" y="' + (y - 30) + '" text-anchor="middle" class="jb-q' + (qd[i] ? ' on' : '') + '">' + (qd[i] ? 'Q' + (i + 1) + ' tied' : 'Q' + (i + 1)) + '</text>';
    });
    // the bow, inked in when the goal is done
    o += '<g class="jb-bow' + (all ? ' on' : '') + '" transform="translate(680 60) scale(1.3)">' +
      '<path d="M0 0 C-22 -26 -38 -6 -30 6 C-24 14 -10 8 0 0Z"/><path d="M0 0 C22 -26 38 -6 30 6 C24 14 10 8 0 0Z"/>' +
      '<path d="M-2 2 C-8 16 -14 26 -20 34 L-12 32 L-10 40 C-4 30 0 18 0 4" /><path d="M2 2 C8 16 14 26 20 34 L12 32 L10 40 C4 30 0 18 0 4"/><circle r="5"/></g>';
    o += '<text x="34" y="36" class="jb-m" text-anchor="middle">begin</text>';
    o += '<g class="jr-you" transform="translate(' + pt(p.end) + ') scale(1.8)"><path d="M0 7 C-9 0 -10 -5 -7 -8 C-4 -11 -1 -9 0 -6 C1 -9 4 -11 7 -8 C10 -5 9 0 0 7Z" class="jb-heart"/></g>';
    return o + '</svg>';
  }

  function journey(g, pct, prev) {
    if (th() === 'summit') return ArtS.trail(pct, ['Q1', 'Q2', 'Q3'].map(function (q) { return qDone(g, q); }));
    return th() === 'blush' ? blushArt(g, pct, prev) : meadowArt(g, pct, prev);
  }

  // small emblem for a finished quarter (timeline and quarter boxes)
  function stamp() {
    if (th() === 'blush') return '<svg class="q-stamp" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20 C4 14 2 10 4.5 7 C7 4 10.5 5.5 12 8 C13.5 5.5 17 4 19.5 7 C22 10 20 14 12 20Z"/></svg>';
    if (th() === 'summit') return '<svg class="q-stamp" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 21 V3"/><path d="M7 4 L19 7.5 L7 11Z" class="q-cloth"/></svg>';
    return '<svg class="q-stamp" viewBox="0 0 24 24" aria-hidden="true"><g>' + [0, 1, 2, 3, 4].map(function (i) { return '<ellipse cx="12" cy="6.5" rx="3.6" ry="5.2" transform="rotate(' + i * 72 + ' 12 12)"/>'; }).join('') + '</g><circle cx="12" cy="12" r="2.8" class="q-eye"/></svg>';
  }

  // ---------- the quarter-by-quarter timeline (top card) ----------
  function timeline(P) {
    var ys = A.yearStatus(), frac = ys.before ? 0 : ys.after ? 1 : ys.frac;
    var head = '<div class="qt-row qt-head"><span class="qt-name"></span>' + QS.map(function (q, i) {
      return '<span class="qt-h"><b>' + q + '</b><small>' + (th() === 'meadow' ? SEASON[i] : C.MON[i * 3] + (th() === 'summit' ? '–' : ' to ') + C.MON[i * 3 + 2]) + '</small></span>';
    }).join('') + '</div>';
    var rows = P.goals.map(function (g) {
      var ms = msObj(), pr = A.goalProgress(g);
      return '<div class="qt-row tone-' + g.color + '"><button class="qt-name" data-act="goalJump" data-g="' + g.id + '"><span class="qt-dot"></span><span class="qt-t">' + esc(g.title) + '</span><em>' + Math.round(pr.pct * 100) + '%</em></button>' +
        QS.map(function (q) {
          var d = qDone(g, q), list = g.quarters[q];
          return '<span class="qt-c' + (d ? ' done' : '') + '" title="' + q + ': ' + qCount(g, q) + ' of ' + list.length + ' done">' +
            (list.length ? list.map(function (m, i) { return '<i class="qd' + (ms[key(g, q, i)] ? ' on' : '') + '"></i>'; }).join('') : '<i class="qd none"></i>') + (d ? stamp() : '') + '</span>';
        }).join('') + '</div>';
    }).join('');
    var mark = ys.before || ys.after ? '' : '<div class="qt-now" style="--f:' + frac.toFixed(4) + '"><span>' + (th() === 'summit' ? 'You are here' : th() === 'blush' ? 'today' : 'Today') + '</span></div>';
    return '<div class="qt">' + head + '<div class="qt-body">' + rows + '<div class="qt-track" aria-hidden="true">' + mark + '</div></div></div>';
  }
  function stats(P) {
    var d = 0, t = 0, qn = 0, qt = 0, sum = 0;
    P.goals.forEach(function (g) { var pr = A.goalProgress(g); d += pr.done; t += pr.total; sum += pr.pct; QS.forEach(function (q) { if (g.quarters[q].length) { qt++; if (qDone(g, q)) qn++; } }); });
    var avg = P.goals.length ? sum / P.goals.length : 0;
    return '<dl class="stats gq-stats"><div><dt>overall</dt><dd>' + Math.round(avg * 100) + '<small>%</small></dd></div><div><dt>milestones</dt><dd>' + d + '<small> of ' + t + '</small></dd></div><div><dt>quarters finished</dt><dd>' + qn + '<small> of ' + qt + '</small></dd></div></dl>';
  }

  // ---------- next small steps ----------
  function nextSteps(P) {
    var first = S().obj('goals_first'), ys = A.yearStatus(), out = '';
    P.goals.forEach(function (g) {
      var pr = A.goalProgress(g), nx = A.nextMilestone(g), k = '';
      if (nx) { var qi = nx.q; g.quarters[qi].some(function (m, i) { if (!msObj()[key(g, qi, i)]) { k = key(g, qi, i); return true; } }); }
      var fresh = pr.done === 0 && g.first_step && !first[g.id];
      out += '<li class="ns tone-' + g.color + (fresh ? ' fresh' : '') + '">';
      if (fresh) out += '<button class="ns-go" data-act="goalFirst" data-g="' + g.id + '">' + A.check(false) + '<span class="ns-txt"><small>' + esc(g.title) + ' · start here</small><b>' + esc(g.first_step) + '</b></span></button>';
      else if (nx) out += '<button class="ns-go" data-act="ms" data-k="' + k + '" data-g="' + g.id + '">' + A.check(false) + '<span class="ns-txt"><small>' + esc(g.title) + ' · ' + nx.q + '</small><b>' + esc(nx.text) + '</b></span></button>';
      else if (pr.total) out += '<p class="ns-done">' + I('star') + '<span class="ns-txt"><small>' + esc(g.title) + '</small><b>Every milestone ticked. Well done.</b></span></p>';
      else out += '<button class="ns-go ns-empty" data-act="goalEdit" data-g="' + g.id + '">' + I('plus') + '<span class="ns-txt"><small>' + esc(g.title) + '</small><b>Add a first milestone</b></span></button>';
      out += '</li>';
    });
    var hint = ys.before ? 'The year hasn\'t started yet. These are your first steps for January.' : 'One small step per goal. Tick it when it\'s done and the next one appears.';
    return '<p class="ns-hint">' + hint + '</p><ul class="ns-list">' + out + '</ul>';
  }

  // ---------- one goal ----------
  function goalBody(P, g, prev) {
    var pr = A.goalProgress(g), ms = msObj(), nowQ = A.quarterOf(C.today()), ys = A.yearStatus(), area = areaOf(g);
    var qs = QS.map(function (q, qi) {
      var cur = !ys.before && !ys.after && q === nowQ, d = qDone(g, q);
      return '<div class="q' + (cur ? ' now' : '') + (d ? ' done' : '') + '" data-q="' + q + '"><p class="q-h"><b>' + q + '</b><span>' + C.MON[qi * 3] + ' to ' + C.MON[qi * 3 + 2] + '</span>' + (cur ? '<em>Now</em>' : '') + (d ? stamp() : '') + '</p><ul>' +
        g.quarters[q].map(function (m, i) { var k = key(g, q, i), on = !!ms[k]; return '<li><button class="ms' + (on ? ' on' : '') + '" data-act="ms" data-k="' + k + '" data-g="' + g.id + '" aria-pressed="' + on + '">' + A.check(on) + '<span>' + esc(m) + '</span></button></li>'; }).join('') +
        '</ul><button class="q-add" data-act="msAdd" data-g="' + g.id + '" data-q="' + q + '">' + I('plus') + '<span>Add a milestone</span></button></div>';
    }).join('');
    var tgt = '';
    if (g.target) {
      var c = S().obj('counts')[g.id] || 0;
      tgt = '<div class="counter"><button class="icon-btn" data-act="count" data-g="' + g.id + '" data-v="-1" aria-label="One less">' + I('minus') + '</button><span><b>' + c + '</b> of ' + g.target.value + ' ' + esc(g.target.unit) + '</span><button class="icon-btn" data-act="count" data-g="' + g.id + '" data-v="1" aria-label="One more">' + I('plus') + '</button></div>';
    }
    var first = S().obj('goals_first')[g.id];
    return '<div class="goal-top"><span class="goal-ring">' + C.ring(pr.pct, 84) + '<b>' + Math.round(pr.pct * 100) + '%</b></span><div class="goal-head">' +
      (area ? '<span class="chip tone-' + area.color + '">' + I(area.icon) + esc(area.name) + '</span>' : '') +
      '<h2 class="goal-t">' + esc(g.title) + '</h2>' + (g.why ? '<p class="goal-why">' + esc(g.why) + '</p>' : '') + '</div>' +
      '<div class="goal-side">' + tgt + '<button class="btn btn-quiet goal-edit" data-act="goalEdit" data-g="' + g.id + '">' + I('pen') + '<span>Edit</span></button></div></div>' +
      '<div class="journey">' + journey(g, pr.pct, prev == null ? 0 : prev) + '</div>' +
      '<div class="quarters">' + qs + '</div>' +
      (g.first_step ? '<p class="first-step' + (first ? ' did' : '') + '">' + I('sprout') + '<span><b>' + (first ? 'First step, done:' : 'First step:') + '</b> ' + esc(g.first_step) + '</span></p>' : '');
  }
  function goalCard(P, g) { return { cls: 'goal tone-' + g.color + (pctOf(g) >= .999 ? ' complete' : ''), span: 12, id: 'goal-' + g.id, body: goalBody(P, g) }; }

  // refresh one goal (and the top cards) in place after a tick, so the line grows from where it was
  function refresh(g, prev) {
    var card = document.getElementById('goal-' + g.id), P = A.P;
    if (card) {
      var pr = A.goalProgress(g), ring = card.querySelector('.goal-ring');
      if (ring) {
        var m = C.ring(pr.pct, 84).match(/stroke-dashoffset="([\d.]+)"/), fg = ring.querySelector('.ring-fg');
        if (fg && m) fg.setAttribute('stroke-dashoffset', m[1]);
        ring.querySelector('b').textContent = Math.round(pr.pct * 100) + '%';
      }
      var j = card.querySelector('.journey'); if (j) j.innerHTML = journey(g, pr.pct, prev);
      QS.forEach(function (q) {
        var box = card.querySelector('.q[data-q="' + q + '"]'); if (!box) return;
        var d = qDone(g, q); box.classList.toggle('done', d);
        var st = box.querySelector('.q-h .q-stamp'); if (d && !st) box.querySelector('.q-h').insertAdjacentHTML('beforeend', stamp()); if (!d && st) st.remove();
      });
      card.classList.toggle('complete', pr.pct >= .999);
    }
    var tl = document.getElementById('gq-timeline'); if (tl) tl.innerHTML = timeline(P);
    var stt = document.getElementById('gq-stats'); if (stt) stt.innerHTML = stats(P);
    var ns = document.getElementById('gq-next'); if (ns) ns.innerHTML = nextSteps(P);
  }

  // ---------- actions ----------
  A.act.ms = function (el) {
    var gid = el.getAttribute('data-g'), g = goalById(gid), k = el.getAttribute('data-k'), ms = msObj();
    if (!g) { ms[k] = ms[k] ? 0 : 1; A.save(); return; }
    var q = k.split(':')[1], prev = pctOf(g), wasQ = qDone(g, q);
    ms[k] = ms[k] ? 0 : 1; if (!ms[k]) delete ms[k]; A.save();
    var on = !!ms[k];
    document.querySelectorAll('.ms[data-k="' + k + '"]').forEach(function (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); var t = b.querySelector('.tick'); if (t) t.classList.toggle('on', on); });
    var tk = el.querySelector('.tick') || el;
    if (on) GFX.burst(tk, false);
    var now = pctOf(g);
    setTimeout(function () { refresh(g, prev); }, el.closest('#gq-next') ? 420 : 0);
    if (on && now >= .999 && prev < .999) setTimeout(function () { GFX.celebrate(th() === 'summit' ? 'Summit reached' : th() === 'blush' ? 'all tied up' : 'In full bloom', g.title + '. You did it.', true); }, 450);
    else if (on && !wasQ && qDone(g, q)) setTimeout(function () { GFX.celebrate(q + ' done', g.title + (q !== 'Q4' ? ': on to ' + QS[QS.indexOf(q) + 1] + '.' : '.')); }, 350);
    else if (on) A.toast(['Ticked. Nice work.', 'One step closer.', 'That one counts.'][Math.floor(Math.random() * 3)]);
  };
  A.act.count = function (el) {
    var c = S().obj('counts'), gid = el.getAttribute('data-g'), g = goalById(gid); if (!g) return;
    var prev = pctOf(g), was = c[gid] || 0;
    c[gid] = Math.max(0, was + +el.getAttribute('data-v')); A.save();
    var b = el.parentNode.querySelector('b'); b.textContent = c[gid]; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    refresh(g, prev);
    if (g.target && was < g.target.value && c[gid] >= g.target.value) GFX.celebrate(g.target.value + ' ' + g.target.unit + '!', 'You reached your number for "' + g.title + '".', pctOf(g) >= .999);
    else if (pctOf(g) >= .999 && prev < .999) GFX.celebrate('Goal reached', g.title + '. You did it.', true);
  };
  A.act.goalFirst = function (el) {
    var gid = el.getAttribute('data-g'); S().obj('goals_first')[gid] = 1; A.save();
    var t = el.querySelector('.tick'); if (t) { t.classList.add('on'); GFX.burst(t, false); }
    A.toast('First step done. The hardest one.');
    setTimeout(function () { var g = goalById(gid); if (g) refresh(g, pctOf(g)); var c = document.querySelector('#goal-' + gid + ' .first-step'); if (c) { c.classList.add('did'); c.querySelector('b').textContent = 'First step, done:'; } }, 450);
  };
  A.act.goalJump = function (el) {
    var c = document.getElementById('goal-' + el.getAttribute('data-g')); if (!c) return;
    c.scrollIntoView({ behavior: GFX.reduced() ? 'auto' : 'smooth', block: 'start' });
    c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
  };
  A.act.msAdd = function (el) {
    var gid = el.getAttribute('data-g'), q = el.getAttribute('data-q');
    var w = document.createElement('div'); w.className = 'q-in';
    w.innerHTML = '<input type="text" data-enter="msAddGo" data-g="' + gid + '" data-q="' + q + '" placeholder="What will be done by the end of ' + q + '?" aria-label="New milestone for ' + q + '"><button class="icon-btn" data-act="msAddOk" aria-label="Add">' + I('check') + '</button>';
    el.replaceWith(w); var inp = w.querySelector('input'); inp.focus();
    inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); A.render(); } });
  };
  A.act.msAddOk = function (el) { A.act.msAddGo(el.parentNode.querySelector('input')); };
  A.act.msAddGo = function (el) {
    var v = el.value.trim(); if (!v) { A.render(); return; }
    var g = goalById(el.getAttribute('data-g')); if (!g) return;
    g = JSON.parse(JSON.stringify(g)); g.quarters[el.getAttribute('data-q')].push(v); GFX.saveGoal(g);
    A.render(); A.toast('Milestone added.');
    var b = document.querySelector('#goal-' + g.id + ' .q[data-q="' + el.getAttribute('data-q') + '"] .q-add'); if (b) b.focus({ preventScroll: true });
  };

  // ---------- add / edit goal ----------
  var IDEAS = ['Run a 10K race', 'Read 12 books', 'Save for a trip', 'Learn to cook five new dishes', 'Get a new job'];
  function goalForm(g) {
    var isNew = !g; g = g || { id: '', title: '', why: '', area: '', color: C.COLORS[A.P.goals.length % 6], first_step: '', target: null, quarters: { Q1: [], Q2: [], Q3: [], Q4: [] } };
    var areas = '<option value="">No area</option>' + A.P.areas.map(function (a) { var s = areaOf(g) === a; return '<option value="' + esc(a.name) + '"' + (s ? ' selected' : '') + '>' + esc(a.name) + '</option>'; }).join('');
    var qf = QS.map(function (q, i) { return GFX.field(q + ' <span class="muted">' + C.MON[i * 3] + ' to ' + C.MON[i * 3 + 2] + '</span>', '<textarea name="' + q + '" rows="2" placeholder="One milestone per line">' + esc(g.quarters[q].join('\n')) + '</textarea>'); }).join('');
    return '<form class="gfx-form goal-form" data-g="' + g.id + '" onsubmit="return false">' +
      '<h2>' + (isNew ? 'A new goal' : 'Edit goal') + '</h2>' +
      GFX.field('What do you want this year to hold?', '<input type="text" name="title" required value="' + esc(g.title) + '" placeholder="e.g. Run a 10K race">') +
      (isNew ? '<div class="gf-ideas">' + IDEAS.map(function (x) { return '<button type="button" class="gf-idea" data-act="goalIdea">' + esc(x) + '</button>'; }).join('') + '</div>' : '') +
      GFX.field('Why it matters', '<input type="text" name="why" value="' + esc(g.why) + '" placeholder="One line in your own words">') +
      '<div class="gfx-row">' + GFX.field('Life area', '<select name="area">' + areas + '</select>') +
      GFX.field('Count something? <span class="muted">(optional)</span>', '<span class="gf-tgt"><input type="number" min="0" name="tv" value="' + (g.target ? g.target.value : '') + '" placeholder="12"><input type="text" name="tu" value="' + esc(g.target ? g.target.unit : '') + '" placeholder="books"></span>') + '</div>' +
      GFX.field('Colour', GFX.swatches('color', g.color)) +
      GFX.field('First small step', '<input type="text" name="first_step" value="' + esc(g.first_step) + '" placeholder="Something you could do in 20 minutes">', 'Small enough that you can\'t say no.') +
      '<p class="gfx-fl gf-ms">Milestones, quarter by quarter <span class="muted">(two or three each is plenty)</span></p><div class="gf-qs">' + qf + '</div>' +
      '<div class="gfx-acts"><button type="button" class="btn btn-soft" data-act="goalSave">' + I('check') + (isNew ? 'Add goal' : 'Save') + '</button><button type="button" class="btn btn-quiet" data-act="closeModal">Cancel</button>' +
      (isNew ? '' : '<button type="button" class="btn btn-quiet gfx-del" data-act="goalDel" data-g="' + g.id + '">' + I('close') + '<span>Delete goal</span></button>') + '</div></form>';
  }
  A.act.goalAdd = function (el) { A.modal(goalForm(null)); var t = el && el.getAttribute('data-title'); if (t) document.querySelector('.goal-form [name=title]').value = t; };
  A.act.goalEdit = function (el) { var g = goalById(el.getAttribute('data-g')); if (g) A.modal(goalForm(g)); };
  A.act.goalIdea = function (el) { var f = el.closest('form'); f.querySelector('[name=title]').value = el.textContent; f.querySelector('[name=why]').focus(); };
  A.act.goalSave = function (el) {
    var f = el.closest('form'), v = function (n) { var x = f.querySelector('[name="' + n + '"]'); return x ? x.value.trim() : ''; };
    var title = v('title'); if (!title) { var t = f.querySelector('[name=title]'); t.focus(); t.classList.add('gf-bad'); return; }
    var id = f.getAttribute('data-g'), old = id ? goalById(id) : null, isNew = !old;
    var g = { id: id || GFX.uid('g'), title: title, why: v('why'), area: v('area'), color: (f.querySelector('[name=color]:checked') || {}).value || 'sage', first_step: v('first_step'), target: +v('tv') > 0 ? { value: +v('tv'), unit: v('tu') } : null, quarters: {} };
    var ms = msObj();
    QS.forEach(function (q) {
      g.quarters[q] = v(q).split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      if (!old) return;
      // keep ticks with the milestone text they belong to, even if lines move
      var was = old.quarters[q].map(function (m, i) { return { t: m, on: !!ms[key(old, q, i)] }; });
      old.quarters[q].forEach(function (m, i) { delete ms[key(old, q, i)]; });
      g.quarters[q].forEach(function (m, i) { var j = was.findIndex(function (w) { return w.t === m; }); if (j >= 0) { if (was[j].on) ms[key(g, q, i)] = 1; was.splice(j, 1); } });
    });
    GFX.saveGoal(g);
    A.act.closeModal();
    A.toast(isNew ? 'Goal added. Here\'s to it.' : 'Saved.');
    setTimeout(function () { var c = document.getElementById('goal-' + g.id); if (c) { c.scrollIntoView({ behavior: GFX.reduced() ? 'auto' : 'smooth', block: 'start' }); c.classList.add('flash'); } }, 80);
  };
  A.act.goalDel = function (el) {
    GFX.confirm(el, function () { GFX.deleteGoal(el.getAttribute('data-g')); A.act.closeModal(); A.toast('Goal deleted.'); });
  };

  // ---------- empty state ----------
  function emptyHero(P) {
    var demo = { id: 'x', quarters: { Q1: [], Q2: [], Q3: [], Q4: [] } };
    return '<div class="g-empty"><div class="journey">' + journey(demo, 0, 0) + '</div>' +
      '<h2 class="g-empty-t">' + (th() === 'blush' ? 'what would you love this year to hold?' : 'What would you love this year to hold?') + '</h2>' +
      '<p class="muted">Pick one to three things. We\'ll break each into four quarters and one small first step.</p>' +
      '<div class="btn-row g-empty-acts"><button class="gfx-add" data-act="goalAdd">' + I('plus') + 'Add your first goal</button></div>' +
      '<div class="gf-ideas">' + IDEAS.slice(0, 4).map(function (x) { return '<button class="gf-idea" data-act="goalAdd" data-title="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div></div>';
  }

  // Maya's demo: her first steps are long done
  if (A.seedDemoFor) A.seedDemoFor('goals', function (P, St) { var f = St.obj('goals_first'); P.goals.forEach(function (g, i) { if (i !== 3) f[g.id] = 1; }); });

  A.screen('goals', { nav: 'Goals', title: 'Goals', icon: 'goals', group: 'plan', rank: 3, render: function (P) {
    GFX.sync();
    var blush = th() === 'blush', summit = th() === 'summit';
    var title = blush ? 'where you\'re headed' : summit ? 'The climbs ahead' : 'Where you\'re headed';
    if (!P.goals.length) return A.page({ title: title, sub: 'Goals for ' + P.year + ', planned a quarter at a time.', cards: [{ span: 12, leaf: 'L', cls: 'g-empty-card', body: emptyHero(P) }].concat(blush ? [{ span: 12, leaf: 'R', title: 'how it works', body: '<ol class="g-how"><li><span><b>write the wish</b>One line for what you want the year to hold, and why it matters.</span></li><li><span><b>break it into quarters</b>Two or three small milestones for each season. Tie a knot when a quarter is done.</span></li><li><span><b>take the first step</b>Something you can do in twenty minutes. The ribbon starts to grow.</span></li></ol>' }] : []) });
    var add = '<button class="gfx-add" data-act="goalAdd">' + I('plus') + 'Add a goal</button>';
    var cards = [
      { title: A.T('Quarter by quarter'), span: 12, leaf: 'L', cls: 'gq-card', aside: add, body: '<div id="gq-stats">' + stats(P) + '</div><div id="gq-timeline">' + timeline(P) + '</div>' },
      { title: A.T('Your next small steps'), span: 12, leaf: 'R', cls: 'gq-next', body: '<div id="gq-next">' + nextSteps(P) + '</div>' }
    ];
    P.goals.forEach(function (g, i) { var c = goalCard(P, g); c.leaf = i % 2 ? 'L' : 'R'; cards.push(c); });
    var n = P.goals.length;
    return A.page({ title: title, sub: n + (n === 1 ? ' goal' : ' goals') + ' for ' + P.year + ', each broken into four quarters. Tick a milestone when it\'s done.', cards: cards });
  } });
})();
