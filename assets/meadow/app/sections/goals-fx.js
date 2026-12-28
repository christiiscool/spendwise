/* Shared helpers for the Goals, Life wheel and Things sections (owned together):
   - your own goals and life areas, added or edited in the app, merged over the planner file
   - themed celebrations (petals in Meadow, hearts and ink in Blush, embers in Summit)
   - a small "morph" that moves SVG pieces smoothly from one state to the next */
(function () {
  var A = App, esc = C.esc;
  var GFX = window.GFX = {};
  function S() { return C.store; }
  GFX.reduced = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  GFX.theme = function () { return document.documentElement.getAttribute('data-theme') || 'meadow'; };
  GFX.uid = function (p) { return (p || 'u') + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); };

  // ---------------------------------------------------------------
  // Your edits over the planner file (stored as goals_ui and areas_ui)
  // ---------------------------------------------------------------
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  GFX.ui = function (name) { var o = S().obj(name); o.edit = o.edit || {}; o.add = o.add || []; o.del = o.del || {}; return o; };
  GFX.sync = function () {
    var P = A.P; if (!P || !S().state) return;
    if (!P.__base) P.__base = { goals: clone(P.goals), areas: clone(P.areas) };
    var ga = GFX.ui('areas_ui');
    P.areas = P.__base.areas.filter(function (a) { return !ga.del[a.id]; }).map(function (a) { return Object.assign({}, a, ga.edit[a.id] || {}); }).concat(ga.add.map(clone));
    var gu = GFX.ui('goals_ui');
    P.goals = P.__base.goals.filter(function (g) { return !gu.del[g.id]; }).map(function (g) { var e = gu.edit[g.id]; return e ? Object.assign(clone(g), clone(e)) : g; }).concat(gu.add.map(clone));
  };
  // keep the merged goals in place for every screen (Today, Year in review...) as soon as the store opens
  var open0 = C.store.open;
  C.store.open = function () { var r = open0.apply(this, arguments); try { GFX.sync(); } catch (e) { } return r; };
  ['importJSON', 'reset'].forEach(function (k) {
    var f = C.store[k]; C.store[k] = function () { var r = f.apply(this, arguments); try { GFX.sync(); } catch (e) { } return r; };
  });
  GFX.saveGoal = function (g) {
    var gu = GFX.ui('goals_ui'), base = (A.P.__base.goals || []).some(function (b) { return b.id === g.id; });
    var data = { title: g.title, why: g.why, area: g.area, color: g.color, first_step: g.first_step, target: g.target, quarters: g.quarters };
    if (base) gu.edit[g.id] = data;
    else { var i = gu.add.findIndex(function (x) { return x.id === g.id; }); var full = Object.assign({ id: g.id }, data); if (i >= 0) gu.add[i] = full; else gu.add.push(full); }
    A.save(); GFX.sync();
  };
  GFX.deleteGoal = function (id) {
    var gu = GFX.ui('goals_ui'), i = gu.add.findIndex(function (x) { return x.id === id; });
    if (i >= 0) gu.add.splice(i, 1); else { gu.del[id] = 1; delete gu.edit[id]; }
    var ms = S().obj('ms'); Object.keys(ms).forEach(function (k) { if (k.indexOf(id + ':') === 0) delete ms[k]; });
    delete S().obj('counts')[id];
    A.save(); GFX.sync();
  };
  GFX.saveArea = function (a) {
    var au = GFX.ui('areas_ui'), base = A.P.__base.areas.some(function (b) { return b.id === a.id; });
    if (base) au.edit[a.id] = { name: a.name, color: a.color, icon: a.icon };
    else { var i = au.add.findIndex(function (x) { return x.id === a.id; }); if (i >= 0) au.add[i] = clone(a); else au.add.push(clone(a)); }
    A.save(); GFX.sync();
  };
  GFX.deleteArea = function (id) {
    var au = GFX.ui('areas_ui'), i = au.add.findIndex(function (x) { return x.id === id; });
    if (i >= 0) au.add.splice(i, 1); else { au.del[id] = 1; delete au.edit[id]; }
    A.save(); GFX.sync();
  };

  // ---------------------------------------------------------------
  // Morph: copy attributes from a freshly rendered copy onto the live one, by data-k
  // (so CSS transitions on stroke-dashoffset, transform and opacity can play)
  // ---------------------------------------------------------------
  GFX.morph = function (live, html) {
    if (!live) return;
    var tmp = document.createElement('div'); tmp.innerHTML = html;
    var fresh = tmp.firstElementChild; if (!fresh) return;
    var map = {}; fresh.querySelectorAll('[data-k]').forEach(function (n) { map[n.getAttribute('data-k')] = n; });
    var ok = true;
    live.querySelectorAll('[data-k]').forEach(function (n) {
      var f = map[n.getAttribute('data-k')]; if (!f) { ok = false; return; }
      for (var i = 0; i < f.attributes.length; i++) { var at = f.attributes[i]; if (n.getAttribute(at.name) !== at.value) n.setAttribute(at.name, at.value); }
      if (n.childElementCount === 0 && f.childElementCount === 0 && n.textContent !== f.textContent) n.textContent = f.textContent;
      delete map[n.getAttribute('data-k')];
    });
    if (!ok || Object.keys(map).length) { live.outerHTML = html; }
  };

  // ---------------------------------------------------------------
  // Celebrations
  // ---------------------------------------------------------------
  var PAL = {
    meadow: ['#F29EB2', '#F2C46A', '#B9A3E6', '#9CCB8C', '#8DB8E6', '#F4A27E'],
    blush: ['#B03E5E', '#E7A1B3', '#5E1A2C', '#F3C6CF', '#C9788D'],
    summit: ['#E07A3F', '#FFD27A', '#F4B26A', '#EDE5D6', '#8CBF95']
  };
  function piece(th, i) {
    if (th === 'blush') return i % 3 === 0 ? '<svg viewBox="0 0 20 18"><path d="M10 17 C2 11 0 7 3 3.5 6 .5 9 2.5 10 5 11 2.5 14 .5 17 3.5 20 7 18 11 10 17Z" fill="currentColor"/></svg>' : i % 3 === 1 ? '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="currentColor"/></svg>' : '<svg viewBox="0 0 20 6"><path d="M1 3 C5 0 8 6 12 3 S 17 0 19 3" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>';
    if (th === 'summit') return i % 2 ? '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="3" fill="currentColor"/></svg>' : '<svg viewBox="0 0 20 20"><path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8Z" fill="currentColor"/></svg>';
    return i % 2 ? '<svg viewBox="0 0 12 20"><ellipse cx="6" cy="10" rx="5" ry="9" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24"><g fill="currentColor"><circle cx="12" cy="6" r="5"/><circle cx="18" cy="11" r="5"/><circle cx="15.5" cy="18" r="5"/><circle cx="8.5" cy="18" r="5"/><circle cx="6" cy="11" r="5"/></g><circle cx="12" cy="13" r="3" fill="#FFF3C4"/></svg>';
  }
  // a burst of themed pieces from an element (or a point)
  GFX.burst = function (el, big) {
    if (!el) return;
    var r = el.getBoundingClientRect ? el.getBoundingClientRect() : el, th = GFX.theme();
    if (GFX.reduced()) { A.sparkle && el.getBoundingClientRect && A.sparkle(el, false); return; }
    var box = document.createElement('div'); box.className = 'gfx-burst gfx-' + th;
    box.style.left = (r.left + r.width / 2) + 'px'; box.style.top = (r.top + r.height / 2) + 'px';
    var n = big ? 26 : 12, pal = PAL[th];
    for (var i = 0; i < n; i++) {
      var s = document.createElement('i'), a = (i / n) * Math.PI * 2 + Math.random() * .4, d = (big ? 90 : 46) + Math.random() * (big ? 90 : 30);
      var up = th === 'summit' ? -1 : 1;
      s.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px');
      s.style.setProperty('--dy', (Math.sin(a) * d * .8 + (th === 'summit' ? -40 : 30) * (big ? 1.6 : 1) * (up)).toFixed(1) + 'px');
      s.style.setProperty('--rot', Math.round(Math.random() * 540 - 270) + 'deg');
      s.style.setProperty('--sz', (big ? 10 + Math.random() * 8 : 7 + Math.random() * 5).toFixed(1) + 'px');
      s.style.animationDelay = (Math.random() * 90).toFixed(0) + 'ms';
      s.style.color = pal[i % pal.length];
      s.innerHTML = piece(th, i);
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 1700);
  };
  // emblem for the big moment
  function emblem(th) {
    if (th === 'blush') return '<svg viewBox="0 0 120 120" class="gfx-emb" aria-hidden="true"><defs><radialGradient id="gfxwax" cx=".4" cy=".35"><stop offset="0" stop-color="#C9586F"/><stop offset="1" stop-color="#7A2038"/></radialGradient></defs>' +
      '<path d="M60 8 C76 6 84 16 96 20 C108 30 106 44 112 56 C114 72 104 80 100 94 C88 106 76 104 62 112 C46 112 38 104 26 100 C12 90 14 76 8 64 C6 48 16 38 20 26 C32 12 44 12 60 8Z" fill="url(#gfxwax)"/>' +
      '<circle cx="60" cy="60" r="34" fill="none" stroke="#F6C9D3" stroke-opacity=".55" stroke-width="1.5"/>' +
      '<path d="M60 80 C42 68 38 58 44 50 C50 43 57 46 60 52 C63 46 70 43 76 50 C82 58 78 68 60 80Z" fill="#F6C9D3" fill-opacity=".85"/></svg>';
    if (th === 'summit') return '<svg viewBox="0 0 120 120" class="gfx-emb" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#1F2A36" stroke="#E07A3F" stroke-width="2"/>' +
      '<path d="M14 92 L44 54 L56 68 L72 38 L106 92Z" fill="#2E4A5E"/><path d="M72 38 L80 52 L74 50 L68 56 L64 48Z" fill="#EDE5D6"/>' +
      '<path d="M72 38 V16" stroke="#EDE5D6" stroke-width="2.4" stroke-linecap="round"/><path class="gfx-flag" d="M72 16 L92 22 L72 28Z" fill="#E07A3F"/>' +
      '<g fill="#FFD27A"><circle cx="30" cy="30" r="1.6"/><circle cx="96" cy="40" r="1.3"/><circle cx="44" cy="22" r="1.1"/><circle cx="102" cy="64" r="1"/></g></svg>';
    return '<svg viewBox="0 0 120 120" class="gfx-emb" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#F4F7EE"/>' +
      '<path d="M60 112 V70" stroke="#6E9C72" stroke-width="3" stroke-linecap="round"/><path d="M60 96 C48 96 40 88 40 80 C52 80 60 86 60 96Z" fill="#9CCB8C"/>' +
      '<g class="gfx-bloom">' + [0, 1, 2, 3, 4, 5].map(function (i) { var a = i * 60; return '<ellipse cx="60" cy="34" rx="11" ry="17" fill="' + ['#F29EB2', '#F4A27E', '#F2C46A', '#B9A3E6', '#8DB8E6', '#F29EB2'][i] + '" transform="rotate(' + a + ' 60 52)" opacity=".92"/>'; }).join('') +
      '<circle cx="60" cy="52" r="10" fill="#F6CF62"/><circle cx="57" cy="49" r="2" fill="#FFF3C4"/></g></svg>';
  }
  // a calm, centred moment: title + line, tap anywhere or wait to close
  GFX.celebrate = function (title, line, big) {
    var th = GFX.theme(), old = document.querySelector('.gfx-moment'); if (old) old.remove();
    var m = document.createElement('div'); m.className = 'gfx-moment gfx-' + th; m.setAttribute('role', 'status');
    m.innerHTML = '<div class="gfx-card">' + emblem(th) + '<p class="gfx-t">' + esc(title) + '</p>' + (line ? '<p class="gfx-l">' + esc(line) + '</p>' : '') + '</div>';
    document.body.appendChild(m);
    requestAnimationFrame(function () { m.classList.add('on'); });
    setTimeout(function () { GFX.burst(m.querySelector('.gfx-emb'), true); }, 260);
    if (big) setTimeout(function () { GFX.burst(m.querySelector('.gfx-emb'), true); }, 700);
    function close() { m.classList.remove('on'); setTimeout(function () { m.remove(); }, 400); document.removeEventListener('keydown', close); }
    m.addEventListener('click', close); document.addEventListener('keydown', close);
    setTimeout(close, big ? 4200 : 3200);
  };

  // ---------------------------------------------------------------
  // Small form bits for modals
  // ---------------------------------------------------------------
  GFX.swatches = function (name, sel) {
    return '<div class="gfx-sw" role="radiogroup" aria-label="Colour">' + C.COLORS.map(function (c) {
      return '<label class="tone-' + c + '"><input type="radio" name="' + name + '" value="' + c + '"' + (c === sel ? ' checked' : '') + '><span title="' + c + '"></span></label>';
    }).join('') + '</div>';
  };
  GFX.ICONS = ['heart', 'code', 'jar', 'people', 'moon', 'sprout', 'home', 'spark', 'sun', 'book', 'walk', 'globe', 'music', 'brush', 'camera', 'plane', 'cup', 'lotus', 'star', 'leaf'];
  GFX.field = function (label, inner, hint) { return '<label class="gfx-f"><span class="gfx-fl">' + label + '</span>' + inner + (hint ? '<small class="muted">' + hint + '</small>' : '') + '</label>'; };
  // two-step delete button: first tap asks, second tap does it
  GFX.confirm = function (el, fn) {
    if (el.classList.contains('sure')) { fn(); return; }
    el.classList.add('sure'); var t = el.innerHTML; el.innerHTML = '<span>Tap again to delete</span>';
    setTimeout(function () { if (el.isConnected) { el.classList.remove('sure'); el.innerHTML = t; } }, 3200);
  };
})();
