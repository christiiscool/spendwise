/* Life wheel (screen id: wheel). Drag or tap a petal to rate each part of life from 1 to 10,
   at the start of the year and again each quarter. Compare with the start, or play the whole year back.
   Meadow: a flower; Blush: watercolour petals in ink; Summit: a compass rose over contour lines.
   Stored in localStorage: wheel (start, Q1..Q4 ratings), wheel_notes, areas_ui (see goals-fx.js). */
(function () {
  var esc = C.esc, I = Icons.get, A = App;
  var AC = { blue: ['#A9C7E8', '#4F7FB0'], pink: ['#F3B5C4', '#C25C78'], lilac: ['#C9B9EC', '#7861B0'], sage: ['#B3D6A8', '#568A5D'], sand: ['#EBCF97', '#A57C3E'], peach: ['#F5BE9D', '#C06C47'] };
  var ACS = { blue: ['#8DB7DC', '#8DB7DC'], pink: ['#E59A8C', '#E59A8C'], lilac: ['#ABA0DA', '#ABA0DA'], sage: ['#8CBF95', '#8CBF95'], sand: ['#E2C083', '#E2C083'], peach: ['#EE8E54', '#EE8E54'] };
  var ACB = { blue: ['#C9D0E6', '#5B6B9A'], pink: ['#F2B6C4', '#B03E5E'], lilac: ['#DCC6E6', '#7E4E8E'], sage: ['#CFDDC2', '#6B8A5E'], sand: ['#EED6B4', '#A0703E'], peach: ['#F5C6B4', '#B85C46'] };
  A.AC = AC;
  var TABS = ['start', 'Q1', 'Q2', 'Q3', 'Q4'];
  var R = 170, live = null, committed = {}; // live: { vals, ghost } of what is drawn now
  function S() { return C.store; }
  function th() { return A.P.theme; }
  function wh() { return S().obj('wheel'); }
  function cols(c) { return (th() === 'summit' ? ACS : th() === 'blush' ? ACB : AC)[c] || AC.sage; }
  function base(P) { var w = wh(), st = w.start || {}, o = {}; P.areas.forEach(function (a) { o[a.id] = st[a.id] != null ? st[a.id] : (a.score || 0); }); return o; }
  function valsOf(P, t) { return t === 'start' ? base(P) : Object.assign({}, wh()[t] || {}); }
  function rated(P, t) { var v = valsOf(P, t); return P.areas.some(function (a) { return v[a.id] > 0; }); }
  function latest(P) { var l = 'start'; ['Q1', 'Q2', 'Q3', 'Q4'].forEach(function (q) { if (rated(P, q)) l = q; }); return l; }
  function sel(P) { return A._wheelTab && TABS.indexOf(A._wheelTab) >= 0 ? A._wheelTab : latest(P); }
  function label(t) { return t === 'start' ? (th() === 'blush' ? 'start' : 'Start') : t; }
  function avg(P, v) { var n = 0, s = 0; P.areas.forEach(function (a) { if (v[a.id]) { n++; s += v[a.id]; } }); return n ? s / n : 0; }

  // ---------- geometry ----------
  function ang(i, n) { return -Math.PI / 2 + i * 2 * Math.PI / n; }
  function P2(a, r) { return (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); }
  function petal(a, r, n) {
    if (r <= 0.5) return 'M0 0Z';
    var w = Math.PI / n * (th() === 'summit' ? .92 : 1.12);
    if (th() === 'summit') return 'M0 0 L' + P2(a - w, r * .78) + ' L' + P2(a - w * .35, r * .96) + ' L' + P2(a, r) + ' L' + P2(a + w * .35, r * .96) + ' L' + P2(a + w, r * .78) + 'Z';
    return 'M0 0 C' + P2(a - w, r * .5) + ' ' + P2(a - w * .55, r * 1.02) + ' ' + P2(a, r) + ' C' + P2(a + w * .55, r * 1.02) + ' ' + P2(a + w, r * .5) + ' 0 0Z';
  }
  function radius(v) { return v ? Math.max(18, R * v / 10) : 0; }
  // a wobbly ring for the hand-drawn and contour looks
  function wobble(r, amp, seed) {
    var s = '', N = 72;
    for (var k = 0; k <= N; k++) { var a = k / N * Math.PI * 2, rr = r + amp * (Math.sin(a * 3 + seed) * .6 + Math.sin(a * 7 + seed * 2.3) * .4); s += (k ? ' L' : 'M') + P2(a, rr); }
    return s + 'Z';
  }

  function wheelSVG(P, vals, ghost) {
    var n = P.areas.length, t = th(), uid = 'wh' + Math.floor(Math.random() * 1e6), o = '';
    o += '<svg class="wheel wheel-' + t + '" viewBox="-292 -246 584 492" role="group" aria-label="Life wheel. Drag a petal outwards or use the arrow keys to rate it.">';
    o += '<defs><radialGradient id="' + uid + 'h"><stop offset="0" stop-color="#FFF8DC" stop-opacity=".9"/><stop offset="1" stop-color="#FFF8DC" stop-opacity="0"/></radialGradient>' +
      '<filter id="' + uid + 'w" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter>' +
      P.areas.map(function (a, i) { var c = cols(a.color); return '<radialGradient id="' + uid + 'p' + i + '" cx="0" cy="0" r="' + R + '" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".9"/><stop offset=".45" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '" stop-opacity=".75"/></radialGradient>'; }).join('') + '</defs>';
    // the backdrop for each theme
    if (t === 'meadow') {
      o += '<circle r="' + (R + 46) + '" fill="url(#' + uid + 'h)"/>';
      for (var k = 2; k <= 10; k += 2) o += '<circle r="' + (R * k / 10) + '" class="wh-guide"/>';
    } else if (t === 'blush') {
      for (k = 2; k <= 10; k += 2) o += '<path d="' + wobble(R * k / 10, 2.2, k) + '" class="wh-guide"/>';
    } else {
      for (k = 1; k <= 10; k++) o += '<path d="' + wobble(R * k / 10, k % 5 === 0 ? 1.5 : 3.5, k * 1.7) + '" class="wh-guide' + (k % 5 === 0 ? ' major' : '') + '"/>';
      for (k = 0; k < 72; k++) { var aa = k / 72 * Math.PI * 2, l = k % 18 === 0 ? 14 : k % 6 === 0 ? 9 : 5; o += '<path d="M' + P2(aa, R + 8) + ' L' + P2(aa, R + 8 + l) + '" class="wh-tick"/>'; }
    }
    // spokes
    P.areas.forEach(function (a, i) { o += '<path d="M0 0 L' + P2(ang(i, n) + Math.PI / n, R) + '" class="wh-spoke"/>'; });
    // the starting shape (ghost) and the petals
    o += '<g class="wh-ghosts">' + P.areas.map(function (a, i) { return '<path data-i="' + i + '" d="' + petal(ang(i, n), radius(ghost ? ghost[a.id] : 0), n) + '" class="wh-ghost"/>'; }).join('') + '</g>';
    o += '<g class="wh-petals"' + (t === 'blush' ? ' filter="url(#' + uid + 'w)"' : '') + '>' + P.areas.map(function (a, i) {
      var c = cols(a.color);
      return '<path data-i="' + i + '" d="' + petal(ang(i, n), radius(vals[a.id]), n) + '" fill="' + (t === 'meadow' ? 'url(#' + uid + 'p' + i + ')' : c[0]) + '" stroke="' + c[1] + '" class="wh-petal"/>';
    }).join('') + '</g>';
    if (t === 'blush') o += '<g class="wh-inks">' + P.areas.map(function (a, i) { return '<path data-i="' + i + '" d="' + petal(ang(i, n), radius(vals[a.id]), n) + '" stroke="' + cols(a.color)[1] + '" class="wh-ink"/>'; }).join('') + '</g>';
    // centre
    if (t === 'meadow') o += '<circle r="22" class="wh-center"/>' + [0, 1, 2, 3, 4, 5, 6].map(function (k) { var a2 = k * 2.4; return '<circle cx="' + (Math.cos(a2) * k * 2).toFixed(1) + '" cy="' + (Math.sin(a2) * k * 2).toFixed(1) + '" r="1.6" class="wh-seed"/>'; }).join('');
    else if (t === 'blush') o += '<path d="M0 9 C-12 0 -13 -7 -9 -11 C-5 -14 -1 -12 0 -8 C1 -12 5 -14 9 -11 C13 -7 12 0 0 9Z" class="wh-center"/>';
    else o += '<path d="M0 -24 L5 -5 L24 0 L5 5 L0 24 L-5 5 L-24 0 L-5 -5Z" class="wh-center"/><circle r="3" class="wh-pin"/>';
    // labels and the invisible handles you drag
    P.areas.forEach(function (a, i) {
      var g = ang(i, n), lx = Math.cos(g) * (R + 44), ly = Math.sin(g) * (R + 44), anc = Math.abs(Math.cos(g)) < .3 ? 'middle' : Math.cos(g) > 0 ? 'start' : 'end';
      o += '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anc + '" dominant-baseline="middle" class="wh-label"><tspan class="wh-name">' + esc(a.name) + '</tspan><tspan class="wh-v" data-i="' + i + '" dx="6">' + (vals[a.id] || '') + '</tspan></text>';
    });
    P.areas.forEach(function (a, i) {
      var g = ang(i, n), w = Math.PI / n;
      o += '<path class="wh-hit" data-i="' + i + '" tabindex="0" role="slider" aria-valuemin="1" aria-valuemax="10" aria-valuenow="' + (vals[a.id] || 0) + '" aria-label="' + esc(a.name) + '" d="M0 0 L' + P2(g - w, R + 26) + ' A' + (R + 26) + ' ' + (R + 26) + ' 0 0 1 ' + P2(g + w, R + 26) + 'Z"/>';
    });
    return o + '</svg>';
  }

  // ---------- drawing updates ----------
  function setPetal(i, r) {
    var n = A.P.areas.length, d = petal(ang(i, n), r, n);
    document.querySelectorAll('.wh-petals [data-i="' + i + '"], .wh-inks [data-i="' + i + '"]').forEach(function (p) { p.setAttribute('d', d); });
  }
  function setGhost(i, r) { var n = A.P.areas.length, p = document.querySelector('.wh-ghosts [data-i="' + i + '"]'); if (p) p.setAttribute('d', petal(ang(i, n), r, n)); }
  var raf = 0;
  function tween(from, to, gFrom, gTo, ms, done) {
    cancelAnimationFrame(raf);
    var P = A.P, t0 = performance.now();
    if (GFX.reduced()) ms = 1;
    function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    (function step(now) {
      var k = Math.min(1, (now - t0) / ms), e = ease(k);
      P.areas.forEach(function (a, i) {
        setPetal(i, radius(from[a.id] || 0) * (1 - e) + radius(to[a.id] || 0) * e);
        setGhost(i, radius(gFrom ? gFrom[a.id] || 0 : 0) * (1 - e) + radius(gTo ? gTo[a.id] || 0 : 0) * e);
      });
      if (k < 1) raf = requestAnimationFrame(step); else if (done) done();
    })(t0);
  }
  function setLabels(v) {
    A.P.areas.forEach(function (a, i) {
      var t = document.querySelector('.wh-v[data-i="' + i + '"]'); if (t) t.textContent = v[a.id] || '';
      var h = document.querySelector('.wh-hit[data-i="' + i + '"]'); if (h) { h.setAttribute('aria-valuenow', v[a.id] || 0); h.setAttribute('aria-valuetext', a.name + ': ' + (v[a.id] ? v[a.id] + ' out of 10' : 'not rated')); }
    });
  }

  // ---------- side panel ----------
  function rows(P, t, v, b) {
    return P.areas.map(function (a) {
      var x = v[a.id] || 0, d = t !== 'start' && x ? x - (b[a.id] || 0) : 0;
      return '<div class="wr tone-' + a.color + '" data-a="' + a.id + '"><span class="wr-n">' + I(a.icon) + '<span>' + esc(a.name) + '</span></span>' +
        '<input type="range" min="0" max="10" step="1" value="' + x + '" class="wr-range" style="--v:' + x + '" data-live="wheelRange" data-in="wheelRangeDone" data-a="' + a.id + '" aria-label="' + esc(a.name) + ', out of 10">' +
        '<b class="wr-x">' + (x || '–') + '</b><span class="wr-d ' + (d > 0 ? 'up' : d < 0 ? 'down' : '') + '">' + (d > 0 ? '+' + d : d < 0 ? '−' + (-d) : '') + '</span></div>';
    }).join('');
  }
  function insight(P, t, v, b) {
    var list = P.areas.filter(function (a) { return v[a.id] > 0; });
    if (!list.length) return '<p class="wh-in">' + (t === 'start' ? 'Give each part of your life a number from 1 to 10. There are no wrong answers.' : 'How does each part feel at the end of ' + t + '? Drag the petals out, or copy your last ratings and adjust.') + '</p>';
    var low = list.slice().sort(function (x, y) { return v[x.id] - v[y.id]; })[0], out = '';
    if (t !== 'start') {
      var best = null, bd = 0; list.forEach(function (a) { var d = v[a.id] - (b[a.id] || 0); if (d > bd) { bd = d; best = a; } });
      if (best) out += '<p class="wh-in up">' + I('sprout') + '<span><b>' + esc(best.name) + '</b> has grown the most: up ' + bd + ' since the start.</span></p>';
    }
    out += '<p class="wh-in">' + I('heart') + '<span><b>' + esc(low.name) + '</b> is lowest at ' + v[low.id] + '. What one small thing would make it a ' + Math.min(10, v[low.id] + 1) + '?</span></p>';
    var notes = S().obj('wheel_notes');
    out += '<textarea class="lined wh-note" rows="2" data-in="text" data-path="wheel_notes.' + t + '" placeholder="Write it here, so you remember.">' + esc(notes[t] || '') + '</textarea>';
    return out;
  }
  function panel(P, t) {
    var v = valsOf(P, t), b = base(P), prev = TABS[Math.max(0, TABS.indexOf(t) - 1)];
    var tabs = '<div class="seg wh-tabs" role="tablist">' + TABS.map(function (x) { return '<button role="tab" aria-selected="' + (x === t) + '" class="' + (x === t ? 'on' : '') + (rated(P, x) ? ' has' : '') + '" data-act="wheelTab" data-t="' + x + '">' + label(x) + '</button>'; }).join('') + '</div>';
    var canCopy = t !== 'start' && !rated(P, t) && rated(P, prev);
    var a = avg(P, v), ab = avg(P, b);
    return tabs +
      '<div class="wh-sum"><p class="wh-avg"><b data-k="avg">' + (a ? a.toFixed(1) : '–') + '</b><span>average' + (t === 'start' ? ' at the start' : ' in ' + t) + (t !== 'start' && a ? ' <em class="' + (a >= ab ? 'up' : 'down') + '">' + (a >= ab ? '+' : '−') + Math.abs(a - ab).toFixed(1) + ' since the start</em>' : '') + '</span></p>' +
      '<div class="wh-btns">' + (canCopy ? '<button class="btn btn-soft" data-act="wheelCopy" data-t="' + t + '">' + I('plus') + 'Start from ' + label(prev) + '</button>' : '') +
      '<button class="btn btn-quiet wh-play" data-act="wheelPlay">' + I('spark') + '<span>Play the year</span></button></div></div>' +
      '<div class="wrows">' + rows(P, t, v, b) + '</div>' +
      '<div class="wh-ins">' + insight(P, t, v, b) + '</div>' +
      '<button class="btn btn-quiet wh-areas" data-act="wheelAreas">' + I('pen') + '<span>Rename, add or remove areas</span></button>';
  }
  function refreshPanel() {
    var P = A.P, t = sel(P), box = document.getElementById('wh-panel'); if (!box) return;
    var v = valsOf(P, t), b = base(P);
    box.querySelectorAll('.wr').forEach(function (row) {
      var id = row.getAttribute('data-a'), x = v[id] || 0, d = t !== 'start' && x ? x - (b[id] || 0) : 0, r = row.querySelector('input');
      if (document.activeElement !== r) r.value = x; r.style.setProperty('--v', x);
      row.querySelector('.wr-x').textContent = x || '–';
      var dd = row.querySelector('.wr-d'); dd.className = 'wr-d ' + (d > 0 ? 'up' : d < 0 ? 'down' : ''); dd.textContent = d > 0 ? '+' + d : d < 0 ? '−' + (-d) : '';
    });
    var a = avg(P, v), av = box.querySelector('[data-k="avg"]'); if (av) av.textContent = a ? a.toFixed(1) : '–';
  }

  // ---------- rating ----------
  function setVal(id, x, commit) {
    var P = A.P, t = sel(P), w = wh();
    if (t === 'start' && !w.start) { w.start = base(P); }
    w[t] = w[t] || {};
    w[t][id] = x;
    if (t !== A._wheelTab) A._wheelTab = t;
    var i = P.areas.findIndex(function (a) { return a.id === id; }), v = valsOf(P, t);
    live.vals = v; setPetal(i, radius(x)); setLabels(v); refreshPanel();
    if (commit) {
      A.save();
      var key = t + ':' + id, was = committed[key] != null ? committed[key] : -1; committed[key] = x;
      if (x === 10 && was !== 10) { var h = document.querySelector('.wh-hit[data-i="' + i + '"]'); if (h) GFX.burst(h, false); A.toast(P.areas[i].name + ' at 10. Lovely.'); }
      var tabs = document.querySelectorAll('.wh-tabs button'); tabs.forEach(function (b) { if (b.getAttribute('data-t') === t) b.classList.add('has'); });
    }
  }
  A.act.wheelRange = function (el) { el.style.setProperty('--v', el.value); setVal(el.getAttribute('data-a'), +el.value, false); };
  A.act.wheelRangeDone = function (el) { setVal(el.getAttribute('data-a'), +el.value, true); var ins = document.querySelector('.wh-ins'); if (ins) { var P = A.P, t = sel(P); ins.innerHTML = insight(P, t, valsOf(P, t), base(P)); } };

  function bindWheel(main) {
    var svg = main.querySelector('svg.wheel'); if (!svg) return;
    var drag = null;
    function pick(e) {
      var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      var p = pt.matrixTransform(svg.getScreenCTM().inverse()), n = A.P.areas.length;
      var a = Math.atan2(p.y, p.x) + Math.PI / 2; a = (a % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      return { i: Math.round(a / (Math.PI * 2 / n)) % n, v: Math.max(1, Math.min(10, Math.round(Math.hypot(p.x, p.y) / R * 10))) };
    }
    svg.addEventListener('pointerdown', function (e) {
      if (!e.target.closest('.wh-hit')) return;
      var k = pick(e); drag = k.i; svg.setPointerCapture(e.pointerId); svg.classList.add('dragging');
      setVal(A.P.areas[drag].id, k.v, false); e.preventDefault();
    });
    svg.addEventListener('pointermove', function (e) { if (drag == null) return; var k = pick(e); var id = A.P.areas[drag].id; if ((valsOf(A.P, sel(A.P))[id] || 0) !== k.v) setVal(id, k.v, false); });
    function end() { if (drag == null) return; var id = A.P.areas[drag].id; setVal(id, valsOf(A.P, sel(A.P))[id] || 1, true); drag = null; svg.classList.remove('dragging'); A.act.wheelRangeDone({ getAttribute: function () { return id; }, value: valsOf(A.P, sel(A.P))[id] }); }
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    svg.addEventListener('keydown', function (e) {
      var h = e.target.closest('.wh-hit'); if (!h) return;
      var i = +h.getAttribute('data-i'), id = A.P.areas[i].id, x = valsOf(A.P, sel(A.P))[id] || 0, d = 0;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') d = 1; else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') d = -1; else if (e.key === 'Home') d = 1 - x; else if (e.key === 'End') d = 10 - x; else return;
      e.preventDefault(); setVal(id, Math.max(1, Math.min(10, x + d)), true);
    });
  }

  // ---------- tabs, compare, play ----------
  A.act.wheelTab = function (el) {
    var P = A.P, from = live ? live.vals : {}, gFrom = live ? live.ghost : null, t = el.getAttribute('data-t');
    A._wheelTab = t; var to = valsOf(P, t), g = t === 'start' ? null : base(P);
    document.querySelectorAll('.wh-tabs button').forEach(function (b) { var on = b.getAttribute('data-t') === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    var pn = document.getElementById('wh-panel'); if (pn) pn.innerHTML = panel(P, t);
    var cap = document.querySelector('.wh-cap'); if (cap) cap.innerHTML = caption(P, t);
    live = { vals: to, ghost: g }; setLabels(to);
    tween(from, to, gFrom, g, 650);
  };
  A.act.wheelCopy = function (el) {
    var P = A.P, t = el.getAttribute('data-t'), prev = TABS[TABS.indexOf(t) - 1], w = wh();
    if (prev === 'start' && !w.start) w.start = base(P);
    w[t] = Object.assign({}, valsOf(P, prev)); A.save(); A._wheelTab = null;
    A.act.wheelTab({ getAttribute: function () { return t; } });
    A.toast('Copied from ' + label(prev) + '. Now drag what has changed.');
  };
  A.act.wheelPlay = function (el) {
    var P = A.P, seq = TABS.filter(function (t) { return rated(P, t); }), k = 0, cap = document.querySelector('.wh-cap');
    if (seq.length < 2) { A.toast('Rate at least one quarter to play the year back.'); return; }
    el.disabled = true; var back = A._wheelTab;
    var start = valsOf(P, 'start');
    (function next() {
      var t = seq[k], prev = k ? valsOf(P, seq[k - 1]) : (live ? live.vals : start);
      live = { vals: valsOf(P, t), ghost: t === 'start' ? null : start };
      if (cap) cap.innerHTML = '<span class="wh-playing">' + label(t) + '</span>';
      setLabels(live.vals);
      tween(prev, live.vals, k ? start : null, live.ghost, 900, function () {
        k++; if (k < seq.length) setTimeout(next, 450);
        else { el.disabled = false; A._wheelTab = seq[seq.length - 1]; if (cap) cap.innerHTML = caption(P, A._wheelTab); var pn = document.getElementById('wh-panel'); if (pn) pn.innerHTML = panel(P, A._wheelTab); var a = avg(P, live.vals) - avg(P, start); A.toast(a > 0 ? 'Up ' + a.toFixed(1) + ' on average since the start. That\'s growth.' : 'That\'s your year so far.'); }
      });
    })();
  };
  function caption(P, t) {
    return t === 'start' ? '<span>' + (th() === 'blush' ? 'where you started' : 'Where you started') + '</span>' : '<span>' + t + '</span><i class="wh-key"></i><small>dotted line: the start</small>';
  }

  // ---------- edit areas ----------
  function areaRow(a) {
    return '<div class="wa-row" data-id="' + esc(a.id || '') + '"><input type="text" value="' + esc(a.name || '') + '" placeholder="e.g. Creativity" aria-label="Area name">' +
      '<select aria-label="Colour">' + C.COLORS.map(function (c) { return '<option value="' + c + '"' + (c === a.color ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="icon-btn" data-act="wheelAreaRm" aria-label="Remove ' + esc(a.name || 'area') + '">' + I('close') + '</button></div>';
  }
  A.act.wheelAreas = function () {
    A.modal('<form class="gfx-form" onsubmit="return false"><h2>Your life areas</h2><p class="muted">Rename them in your own words. Between five and eight works best.</p>' +
      '<div class="wa-list">' + A.P.areas.map(areaRow).join('') + '</div>' +
      '<button type="button" class="btn btn-quiet" data-act="wheelAreaAdd">' + I('plus') + '<span>Add an area</span></button>' +
      '<div class="gfx-acts"><button type="button" class="btn btn-soft" data-act="wheelAreasSave">' + I('check') + 'Save</button><button type="button" class="btn btn-quiet" data-act="closeModal">Cancel</button></div></form>');
  };
  A.act.wheelAreaAdd = function (el) { var l = el.closest('form').querySelector('.wa-list'); l.insertAdjacentHTML('beforeend', areaRow({ color: C.COLORS[l.children.length % 6] })); l.lastElementChild.querySelector('input').focus(); };
  A.act.wheelAreaRm = function (el) { var r = el.closest('.wa-row'); r.classList.add('gone'); r.style.display = 'none'; };
  A.act.wheelAreasSave = function (el) {
    var f = el.closest('form'), seen = {};
    f.querySelectorAll('.wa-row').forEach(function (r) {
      var id = r.getAttribute('data-id'), name = r.querySelector('input').value.trim(), color = r.querySelector('select').value;
      if (r.classList.contains('gone') || !name) { if (id) GFX.deleteArea(id); return; }
      var old = A.P.areas.filter(function (a) { return a.id === id; })[0];
      if (old) { if (old.name !== name || old.color !== color) GFX.saveArea(Object.assign({}, old, { name: name, color: color })); }
      else { var nid = C.slug(name); while (seen[nid] || A.P.areas.some(function (a) { return a.id === nid; })) nid += '-x'; seen[nid] = 1; GFX.saveArea({ id: nid, name: name, color: color, icon: GFX.ICONS[Math.floor(C.hash(name) * GFX.ICONS.length)], score: 5 }); }
    });
    A.act.closeModal(); A.toast('Areas saved.');
  };
  var CLASSIC = [['Health', 'sage', 'heart'], ['Work', 'blue', 'code'], ['Money', 'sand', 'jar'], ['Love and friends', 'pink', 'people'], ['Rest', 'lilac', 'moon'], ['Growth', 'peach', 'sprout'], ['Home', 'sage', 'home'], ['Fun', 'pink', 'spark']];
  A.act.wheelClassic = function () { CLASSIC.forEach(function (c) { if (!A.P.areas.some(function (a) { return a.id === C.slug(c[0]); })) GFX.saveArea({ id: C.slug(c[0]), name: c[0], color: c[1], icon: c[2], score: 5 }); }); A.render(); A.toast('Eight areas added. Now rate each one.'); };

  // Maya's demo: a note on her lowest area
  if (A.seedDemoFor) A.seedDemoFor('wheel', function (P, St) { St.obj('wheel_notes').Q1 = 'Rest: no screens after ten, and one slow Sunday morning a month.'; });

  A.screen('wheel', { nav: 'Life wheel', title: 'Life wheel', icon: 'lotus', group: 'plan', rank: 2, when: function (P) { return !!P.mod.life_wheel; }, render: function (P) {
    GFX.sync();
    var title = th() === 'blush' ? 'life wheel' : th() === 'summit' ? 'Your bearings' : 'Life wheel';
    var sub = 'Rate each part of your life from 1 to 10 at the start, then again at the end of each quarter. Drag a petal, or use the sliders.';
    if (P.areas.length < 3) {
      live = null;
      return A.page({ title: title, sub: sub, cards: [{ span: 12, leaf: 'L', cls: 'wh-empty', body: '<div class="wh-empty-in">' + wheelSVG({ areas: CLASSIC.map(function (c, i) { return { id: 'c' + i, name: c[0], color: c[1] }; }) }, { c0: 6, c1: 7, c2: 5, c3: 8, c4: 4, c5: 6, c6: 7, c7: 5 }, null) +
        '<div><h2 class="wh-empty-t">' + (th() === 'blush' ? 'how is life, really?' : 'How is life, really?') + '</h2><p class="muted">Pick the parts of life that matter to you, then give each one a number. You\'ll see how they change over the year.</p>' +
        '<div class="btn-row"><button class="gfx-add" data-act="wheelClassic">' + I('plus') + 'Use the classic eight</button><button class="btn btn-quiet" data-act="wheelAreas">' + I('pen') + '<span>Choose my own</span></button></div></div></div>' }] });
    }
    var t = sel(P), v = valsOf(P, t), g = t === 'start' ? null : base(P);
    live = { vals: v, ghost: g }; committed = {}; TABS.forEach(function (x) { var vv = valsOf(P, x); P.areas.forEach(function (a) { committed[x + ':' + a.id] = vv[a.id] || 0; }); });
    return A.page({ title: title, sub: sub, cards: [
      { span: 7, leaf: 'L', cls: 'wheel-card', body: '<div class="wh-cap">' + caption(P, t) + '</div>' + wheelSVG(P, v, g) + '<p class="wh-hint">' + I('spark') + '<span>Drag a petal out or in. Tap a ring to set it.</span></p>' },
      { title: A.T('Your ratings'), span: 5, leaf: 'R', cls: 'wheel-panel', body: '<div id="wh-panel">' + panel(P, t) + '</div>' }] });
  }, after: function (main) { bindWheel(main); } });
})();
