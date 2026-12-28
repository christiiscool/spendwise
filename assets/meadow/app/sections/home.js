/* Home and meals (screen id: home). A week of dinners you fill by tapping, a shopping list that writes itself
   from those meals, and home projects broken into small steps. Saved in the browser under "lifeHome".
   Starting content: modules.home (projects, meal_ideas) in the planner file. */
(function () {
  var esc = C.esc, I = Icons.get, A = App;
  function st() { return C.store; }
  var T = A.T, on = A.on;
  var wk = 0, armed = {}, flashDays = {}, openProj = {};

  var STARTER = [
    ['Pasta and greens', 'Pasta, Spinach, Garlic, Parmesan, Lemon'], ['Veggie curry', 'Chickpeas, Coconut milk, Curry paste, Rice, Spinach'],
    ['Soup and bread', 'Carrots, Onions, Stock cubes, Crusty bread'], ['Stir fry', 'Noodles, Peppers, Broccoli, Soy sauce, Tofu'],
    ['Tacos', 'Tortillas, Black beans, Avocado, Tomatoes, Lime'], ['Traybake', 'Sweet potatoes, Peppers, Red onions, Halloumi'],
    ['Omelette and salad', 'Eggs, Cheese, Tomatoes, Salad leaves'], ['Pizza night', 'Pizza bases, Mozzarella, Tomatoes, Basil']];

  function theme() { return A.P.theme; }
  function cfg() { return A.P.mod.home || {}; }
  function uid(p) { return p + Math.random().toString(36).slice(2, 8); }
  function splitIng(t) { return String(t || '').split(/[,\n]/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function wsOf(off) { return C.iso(C.addDays(C.weekStart(C.today()), 7 * (off || 0))); }

  // ---------- state ----------
  // lifeHome: { v, ideas:[{id,name,ing}], weeks:{ws:{mon:'Meal'}}, got:{ws:{ingredient:1}}, extra:[{id,t,d}], projects:[{id,name,steps:[{id,t,d}],done}], cfg }
  function H() {
    var s = st().obj('lifeHome'), c = cfg();
    if (!s.v) {
      s.v = 1; s.ideas = []; s.weeks = {}; s.got = {}; s.extra = []; s.projects = []; s.cfg = {};
      if (!(c.meal_ideas || []).length) STARTER.forEach(function (x) { s.ideas.push({ id: uid('i'), name: x[0], ing: splitIng(x[1]) }); });
      var om = st().state.meals || {};
      Object.keys(om).forEach(function (ws) { var w = s.weeks[ws] = {}; Object.keys(om[ws] || {}).forEach(function (k) { if (om[ws][k]) w[k] = om[ws][k]; }); });
      (st().state.grocery || []).forEach(function (g) { s.extra.push({ id: uid('x'), t: g.t, d: !!g.d }); });
      s._oldProj = st().state.projects || {};
    }
    (c.meal_ideas || []).forEach(function (m) {
      var name = typeof m === 'string' ? m : m && m.name; if (!name || s.cfg['idea:' + name]) return; s.cfg['idea:' + name] = 1;
      s.ideas.push({ id: uid('i'), name: name, ing: (m.ingredients || []).map(String) });
    });
    (c.projects || []).forEach(function (p, i) {
      var name = typeof p === 'string' ? p : p && p.name; if (!name || s.cfg['proj:' + name]) return; s.cfg['proj:' + name] = 1;
      var steps = (p.steps || []).map(function (t) { return { id: uid('s'), t: String(t), d: false }; });
      s.projects.push({ id: uid('p'), name: name, steps: steps, done: !!(s._oldProj && s._oldProj[i]) });
    });
    delete s._oldProj;
    return s;
  }
  function idea(s, name) { var low = String(name || '').toLowerCase(); for (var i = 0; i < s.ideas.length; i++) if (s.ideas[i].name.toLowerCase() === low) return s.ideas[i]; return null; }
  function pct(p) { return p.steps.length ? p.steps.filter(function (x) { return x.d; }).length / p.steps.length : p.done ? 1 : 0; }
  function shopping(s, ws) {
    var w = s.weeks[ws] || {}, map = {}, order = [];
    C.DAYKEYS.forEach(function (dk, di) {
      var m = w[dk], id = m && idea(s, m); if (!id) return;
      id.ing.forEach(function (g) { var k = g.toLowerCase(); if (!map[k]) { map[k] = { k: k, t: g, meals: [] }; order.push(k); } if (map[k].meals.indexOf(id.name) < 0) map[k].meals.push(id.name); });
    });
    return order.map(function (k) { return map[k]; });
  }

  // ---------- art ----------
  function foodTone(name) { return ['#F4A27E', '#9CCB8C', '#F2C46A', '#E8836B', '#B9A3E6', '#F29EB2'][Math.floor(C.hash('dish:' + name + name.length) * 6)]; }
  function plate(name) {
    var th = theme(), f = name ? foodTone(name) : null, r = C.hash(name || 'x');
    var food = name ? '<g class="hm-food"><ellipse cx="30" cy="29" rx="13" ry="10" fill="' + f + '"/>' +
      '<circle cx="' + (23 + r * 6).toFixed(1) + '" cy="25" r="3.4" fill="#9CCB8C"/><circle cx="36" cy="' + (30 + r * 3).toFixed(1) + '" r="3" fill="#F2C46A"/><circle cx="29" cy="33" r="2.4" fill="#FFFFFF" opacity=".7"/></g>' : '';
    if (th === 'summit') return '<svg class="hm-plate" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="25" fill="#DCE3E8"/><circle cx="30" cy="30" r="25" fill="none" stroke="#3E5C78" stroke-width="3"/><circle cx="30" cy="30" r="17" fill="#EEF2F4"/>' +
      '<path d="M14 12 l3 3" stroke="#3E5C78" stroke-width="1.4" opacity=".5"/>' + (name ? food : '<path d="M24 30 h12 M30 24 v12" stroke="#9AA9B5" stroke-width="2" stroke-linecap="round"/>') + '</svg>';
    if (th === 'blush') return '<svg class="hm-plate" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="25" fill="#FFFDF9" stroke="var(--ink)" stroke-width="1.3"/><circle cx="30.6" cy="30.4" r="18" fill="none" stroke="var(--ink)" stroke-width=".7" stroke-dasharray="2 2.4"/>' +
      (name ? '<g class="hm-food"><ellipse cx="30" cy="29" rx="12" ry="9" fill="#F2B9C6" stroke="var(--ink)" stroke-width=".9"/><path d="M22 27 q4 -4 8 0 t8 0" fill="none" stroke="var(--ink)" stroke-width=".8"/><circle cx="34" cy="32" r="2.2" fill="#6B8A5E"/></g>' : '<path d="M25 30 h10 M30 25 v10" stroke="var(--ink-3)" stroke-width="1.4" stroke-linecap="round"/>') + '</svg>';
    return '<svg class="hm-plate" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="32" r="25" fill="rgba(46,70,52,.08)"/><circle cx="30" cy="30" r="25" fill="#FFFFFF"/><circle cx="30" cy="30" r="25" fill="none" stroke="#DDE7DA" stroke-width="3"/><circle cx="30" cy="30" r="18" fill="#FBFCF9" stroke="#EEF2EA"/>' +
      (name ? food : '<path d="M25 30 h10 M30 25 v10" stroke="#B9C6BB" stroke-width="2" stroke-linecap="round"/>') + '</svg>';
  }
  function house(s) {
    var th = theme(), ps = s.projects.slice(0, 6), W = [[46, 84], [86, 84], [126, 84], [46, 130], [126, 130], [86, 36]];
    var win = ps.map(function (p, i) {
      var f = pct(p), x = W[i][0], y = W[i][1], full = f >= 1;
      return '<g class="hm-win' + (full ? ' full' : '') + '"><rect x="' + x + '" y="' + y + '" width="28" height="30" rx="' + (th === 'blush' ? 1 : 4) + '" class="hm-wf"/>' +
        '<rect x="' + x + '" y="' + (y + 30 * (1 - f)).toFixed(1) + '" width="28" height="' + (30 * f).toFixed(1) + '" rx="' + (th === 'blush' ? 1 : 4) + '" class="hm-wlit"/>' +
        '<path d="M' + (x + 14) + ' ' + y + ' v30 M' + x + ' ' + (y + 15) + ' h28" class="hm-wx"/>' +
        (full ? (th === 'summit' ? '<circle cx="' + (x + 14) + '" cy="' + (y + 15) + '" r="22" class="hm-glow"/>' : '<g class="hm-box"><rect x="' + (x - 2) + '" y="' + (y + 30) + '" width="32" height="6" rx="2" class="hm-boxb"/><circle cx="' + (x + 6) + '" cy="' + (y + 29) + '" r="3.4" class="hm-fl"/><circle cx="' + (x + 14) + '" cy="' + (y + 28) + '" r="3.4" class="hm-fl2"/><circle cx="' + (x + 22) + '" cy="' + (y + 29) + '" r="3.4" class="hm-fl"/></g>') : '') + '</g>';
    }).join('');
    var extra = th === 'summit' ? '<path d="M0 182 Q50 166 100 176 T200 172 V200 H0Z" fill="#203A30"/><path d="M8 180 L20 140 L32 180Z M176 178 L188 132 L200 178Z" fill="#1E3A2F"/><g class="hm-smoke"><circle cx="150" cy="10" r="5"/><circle cx="156" cy="0" r="6"/></g><circle cx="20" cy="24" r="1.4" fill="#EDE4D1"/><circle cx="184" cy="36" r="1.2" fill="#EDE4D1"/>' :
      th === 'blush' ? '<path d="M6 186 H194" stroke="var(--ink)" stroke-width="1.2"/><g stroke="#6B8A5E" stroke-width="1.2" fill="none"><path d="M18 186 q2 -16 10 -24 M24 172 q6 -2 8 -8"/><path d="M180 186 q-2 -14 -10 -22"/></g><g fill="#E7A1B3"><circle cx="28" cy="160" r="4"/><circle cx="168" cy="162" r="4"/></g>' :
      '<ellipse cx="100" cy="190" rx="100" ry="14" fill="#BFDDB2"/><g fill="#9CCB8C"><circle cx="22" cy="176" r="12"/><circle cx="182" cy="174" r="14"/></g><g fill="#F29EB2"><circle cx="20" cy="170" r="2.6"/><circle cx="186" cy="168" r="2.6"/></g><circle cx="174" cy="22" r="10" fill="#FCE7A8"/>';
    return '<svg class="hm-house" viewBox="0 0 200 200" aria-hidden="true">' + extra +
      '<path d="M34 76 L100 24 L166 76" class="hm-roof"/><rect x="138" y="24" width="16" height="30" class="hm-chim"/>' +
      '<rect x="36" y="72" width="128" height="114" class="hm-wall"/><path d="M28 78 L100 20 L172 78" class="hm-eave"/>' +
      '<rect x="88" y="138" width="24" height="48" rx="' + (th === 'blush' ? 1 : 10) + '" class="hm-door"/><circle cx="106" cy="164" r="1.8" class="hm-knob"/>' + win + '</svg>';
  }

  // ---------- pieces ----------
  function planner(s) {
    var ws = wsOf(wk), w = s.weeks[ws] || {}, tIso = C.todayIso(), filled = 0;
    var days = C.DAYKEYS.map(function (dk, i) {
      var date = C.addDays(C.parse(ws), i), iso = C.iso(date), m = w[dk] || '', isT = iso === tIso;
      if (m) filled++;
      return '<button class="hm-day' + (m ? ' on' : '') + (isT ? ' today' : '') + (flashDays[ws + dk] ? ' pop' : '') + '" data-act="hmPick" data-k="' + dk + '" aria-label="' + C.DAYS[i] + ': ' + (m ? esc(m) + '. Tap to change' : 'nothing planned. Tap to plan') + '">' +
        '<span class="hm-dn">' + C.DAYS[i].slice(0, 3) + '<i>' + date.getDate() + '</i></span>' + plate(m) +
        '<span class="hm-mn">' + (m ? esc(m) : 'Tap to plan') + '</span></button>';
    }).join('');
    flashDays = {};
    var label = wk === 0 ? 'This week' : wk === 1 ? 'Next week' : wk === -1 ? 'Last week' : A.range(C.parse(ws), C.addDays(C.parse(ws), 6));
    return '<div class="hm-weekbar"><button class="icon-btn" data-act="hmWeek" data-v="-1" aria-label="Previous week">' + I('left') + '</button>' +
      '<span class="hm-wl"><b>' + label + '</b><small>' + A.range(C.parse(ws), C.addDays(C.parse(ws), 6)) + ' · ' + filled + ' of 7 planned</small></span>' +
      '<button class="icon-btn" data-act="hmWeek" data-v="1" aria-label="Next week">' + I('right') + '</button>' +
      (filled < 7 && s.ideas.length ? '<button class="btn btn-soft hm-fill" data-act="hmFill">' + I('spark') + 'Fill the gaps</button>' : filled ? '<button class="btn btn-quiet hm-fill" data-act="hmClearWeek">Clear week</button>' : '') + '</div>' +
      '<div class="hm-week">' + days + '</div>' +
      '<div class="hm-ideas"><span class="hm-il">Your meal ideas</span>' + s.ideas.map(function (x) { return '<button class="hm-idea" data-act="hmIdea" data-id="' + x.id + '">' + esc(x.name) + '</button>'; }).join('') +
      '<button class="hm-idea add" data-act="hmIdea" data-id="">' + I('plus') + 'New idea</button></div>';
  }
  function groceries(s) {
    var ws = wsOf(wk), list = shopping(s, ws), got = s.got[ws] || {}, ex = s.extra, total = list.length + ex.length;
    var have = list.filter(function (g) { return got[g.k]; }).length + ex.filter(function (x) { return x.d; }).length;
    var li = function (on, act, attrs, text, sub) { return '<li><button class="ms hm-g' + (on ? ' on' : '') + '" data-act="' + act + '" ' + attrs + ' aria-pressed="' + !!on + '">' + A.check(on) + '<span>' + text + (sub ? '<small>' + sub + '</small>' : '') + '</span></button>'; };
    list.sort(function (a, b) { return (got[a.k] ? 1 : 0) - (got[b.k] ? 1 : 0); });
    var fromMeals = list.map(function (g) { return li(got[g.k], 'hmGot', 'data-k="' + esc(g.k) + '"', esc(g.t), esc(g.meals.join(', '))) + '</li>'; }).join('');
    var extras = ex.map(function (x) { return li(x.d, 'hmEx', 'data-id="' + x.id + '"', esc(x.t)) + '<button class="icon-btn hm-x" data-act="hmExDel" data-id="' + x.id + '" aria-label="Remove ' + esc(x.t) + '">' + I('close') + '</button></li>'; }).join('');
    var f = total ? have / total : 0;
    return '<div class="hm-bag"><div class="hm-bagbar"><i style="width:' + (f * 100).toFixed(1) + '%"></i></div><p>' + (total ? (have === total ? 'All in the basket. Time to go home.' : have + ' of ' + total + ' in the basket') : 'Plan a meal and its ingredients appear here.') + '</p></div>' +
      (fromMeals ? '<p class="hm-gh">For this week\'s meals</p><ul class="checklist hm-list cols">' + fromMeals + '</ul>' : '') +
      '<p class="hm-gh">Also need</p>' + (extras ? '<ul class="checklist hm-list">' + extras + '</ul>' : '') +
      '<div class="hm-addrow"><input id="hm-ex" placeholder="Milk, bin bags, flowers..." data-enter="hmExAdd" aria-label="Add to the shopping list"><button class="btn btn-soft" data-act="hmExAdd">' + I('plus') + 'Add</button></div>' +
      (have ? '<button class="btn btn-quiet hm-clear" data-act="hmClearGot">Untick everything</button>' : '');
  }
  function projects(s) {
    if (!s.projects.length) return '<div class="hm-pempty">' + house(s) + '<div>' + A.empty('Paint a room, fix a shelf, sort the box room. Add a project and break it into small steps.') + '</div></div>' + addProj();
    var avg = s.projects.reduce(function (t, p) { return t + pct(p); }, 0) / s.projects.length;
    var rows = s.projects.map(function (p, i) {
      var f = pct(p), done = f >= 1, open = openProj[p.id] != null ? openProj[p.id] : !done && i < 3;
      var steps = p.steps.map(function (x) { return '<li><button class="ms' + (x.d ? ' on' : '') + '" data-act="hmStep" data-id="' + p.id + '" data-s="' + x.id + '" aria-pressed="' + x.d + '">' + A.check(x.d) + '<span>' + esc(x.t) + '</span></button></li>'; }).join('');
      return '<article class="hm-proj' + (done ? ' done' : '') + (open ? ' open' : '') + '">' +
        '<div class="hm-ph">' + (p.steps.length ? '<span class="hm-num" aria-hidden="true">' + (i < 6 ? i + 1 : '') + '</span>' : '<button class="hm-one" data-act="hmProjDone" data-id="' + p.id + '" aria-pressed="' + done + '" aria-label="Mark ' + esc(p.name) + ' done">' + A.check(done) + '</button>') +
        '<button class="hm-pn" data-act="hmProjOpen" data-id="' + p.id + '" aria-expanded="' + open + '"><b>' + esc(p.name) + '</b><small>' + (p.steps.length ? p.steps.filter(function (x) { return x.d; }).length + ' of ' + p.steps.length + ' steps' : done ? 'Done' : 'Add steps to track it') + '</small></button>' +
        '<span class="hm-pp">' + Math.round(f * 100) + '%</span><button class="icon-btn" data-act="hmProjEdit" data-id="' + p.id + '" aria-label="Edit ' + esc(p.name) + '">' + I('pen') + '</button></div>' +
        '<div class="hm-pbar"><i style="width:' + (f * 100).toFixed(1) + '%"></i></div>' +
        (open ? '<div class="hm-steps"><ul class="checklist">' + steps + '</ul><input placeholder="Add a step, then Enter" data-enter="hmStepAdd" data-id="' + p.id + '" aria-label="New step for ' + esc(p.name) + '"></div>' : '') + '</article>';
    }).join('');
    return '<div class="hm-pwrap"><figure class="hm-hfig">' + house(s) + '<figcaption><b>' + Math.round(avg * 100) + '%</b> of the way to the home you pictured. Each window lights up as a project gets done.</figcaption></figure><div class="hm-plist">' + rows + addProj() + '</div></div>';
  }
  function addProj() { return '<div class="hm-addrow"><input id="hm-newp" placeholder="A new project, e.g. Paint the bedroom" data-enter="hmProjAdd" aria-label="New home project"><button class="btn btn-soft" data-act="hmProjAdd">' + I('plus') + 'Add</button></div>'; }

  // ---------- screen ----------
  A.screen('home', { nav: 'Home and meals', title: 'Home and meals', icon: 'home', group: 'life', rank: 4, when: on('home'), render: function (P) {
    var s = H(), meals = cfg().meals !== false;
    var cards = [];
    if (meals) cards.push({ title: T('The week\'s dinners'), span: 12, leaf: 'L', cls: 'hm-plan-card', aside: '<span class="hm-aside">Tap a plate to plan it</span>', body: planner(s) },
      { title: T('Shopping list'), span: 5, leaf: 'L', cls: 'hm-shop-card', body: groceries(s) });
    cards.push({ title: T('Home projects'), span: meals ? 7 : 12, leaf: 'R', cls: 'hm-proj-card', body: projects(s) });
    return A.page({ title: T('Home and meals'), sub: 'Plan the week\'s dinners in a few taps, let the shopping list write itself, and chip away at the house one small step at a time.', cards: cards });
  } });

  // ---------- actions: meals ----------
  A.act.hmWeek = function (el) { wk += +el.getAttribute('data-v'); A.render(); };
  A.act.hmPick = function (el) {
    var s = H(), dk = el.getAttribute('data-k'), i = C.DAYKEYS.indexOf(dk), ws = wsOf(wk), cur = (s.weeks[ws] || {})[dk] || '';
    A.modal('<div class="hm-modal"><h2 class="ct">' + C.DAYS[i] + '\'s dinner</h2><p class="muted">Pick one of your ideas, or write something new.</p>' +
      '<div class="hm-pickgrid">' + s.ideas.map(function (x) { return '<button class="hm-pick' + (x.name === cur ? ' on' : '') + '" data-act="hmSet" data-k="' + dk + '" data-v="' + esc(x.name) + '">' + plate(x.name) + '<span>' + esc(x.name) + '</span></button>'; }).join('') + '</div>' +
      '<label class="hm-field"><span>Something else</span><input id="hm-other" placeholder="Leftovers, eating out, a new recipe..." data-enter="hmSetOther" data-k="' + dk + '"></label>' +
      '<label class="hm-field"><span>Ingredients to buy (optional, separated by commas)</span><input id="hm-oing" placeholder="Lentils, feta, lemons" data-enter="hmSetOther" data-k="' + dk + '"></label>' +
      '<div class="hm-mbtns"><button class="btn btn-on" data-act="hmSetOther" data-k="' + dk + '">Use this</button>' + (cur ? '<button class="btn btn-quiet" data-act="hmSet" data-k="' + dk + '" data-v="">Clear ' + C.DAYS[i] + '</button>' : '') + '</div></div>');
  };
  function setMeal(dk, v) {
    var s = H(), ws = wsOf(wk); s.weeks[ws] = s.weeks[ws] || {};
    if (v) s.weeks[ws][dk] = v; else delete s.weeks[ws][dk];
    flashDays[ws + dk] = 1; A.save(); A.act.closeModal();
    if (v) { var b = document.querySelector('.hm-day[data-k="' + dk + '"]'); if (b) A.sparkle(b, false); }
    var w = s.weeks[ws]; if (v && C.DAYKEYS.every(function (k) { return w[k]; })) A.toast('The whole week is planned. Future you says thanks.');
  }
  A.act.hmSet = function (el) { setMeal(el.getAttribute('data-k'), el.getAttribute('data-v')); };
  A.act.hmSetOther = function (el) {
    var s = H(), n = document.getElementById('hm-other'), v = n.value.trim(), ing = splitIng(document.getElementById('hm-oing').value);
    if (!v) { n.focus(); return; }
    var ex = idea(s, v); if (!ex && ing.length) s.ideas.push({ id: uid('i'), name: v, ing: ing }); else if (ex && ing.length) ex.ing = ing;
    setMeal(el.getAttribute('data-k'), v);
  };
  A.act.hmFill = function () {
    var s = H(), ws = wsOf(wk), w = s.weeks[ws] = s.weeks[ws] || {}, used = {}, pool;
    C.DAYKEYS.forEach(function (k) { if (w[k]) used[w[k]] = 1; });
    var order = C.DAYKEYS.filter(function (k) { return !w[k]; });
    order.forEach(function (k, n) {
      pool = s.ideas.filter(function (x) { return !used[x.name]; }); if (!pool.length) { used = {}; pool = s.ideas.slice(); }
      var pick = pool[Math.floor(Math.random() * pool.length)]; w[k] = pick.name; used[pick.name] = 1; flashDays[ws + k] = 1;
    });
    A.save(); A.render(); A.toast('Filled ' + order.length + ' night' + (order.length === 1 ? '' : 's') + '. Tap any plate to swap.');
  };
  A.act.hmClearWeek = function (el) {
    if (!armed.week) { armed.week = 1; el.textContent = 'Tap again to clear'; return; }
    armed = {}; delete H().weeks[wsOf(wk)]; A.save(); A.render();
  };
  A.act.hmIdea = function (el) {
    var s = H(), id = el.getAttribute('data-id'), x = id ? s.ideas.filter(function (y) { return y.id === id; })[0] : null; armed = {};
    A.modal('<div class="hm-modal"><h2 class="ct">' + (x ? 'Edit meal idea' : 'A new meal idea') + '</h2>' +
      '<label class="hm-field"><span>Meal</span><input id="hm-iname" value="' + esc(x ? x.name : '') + '" placeholder="Lemon chicken" data-enter="hmIdeaSave" data-id="' + (id || '') + '"></label>' +
      '<label class="hm-field"><span>Ingredients (separated by commas)</span><textarea id="hm-iing" rows="3" placeholder="Chicken thighs, lemons, potatoes, thyme">' + esc(x ? x.ing.join(', ') : '') + '</textarea></label>' +
      '<div class="hm-mbtns"><button class="btn btn-on" data-act="hmIdeaSave" data-id="' + (id || '') + '">Save</button>' + (x ? '<button class="btn btn-quiet hm-del" data-act="hmIdeaDel" data-id="' + id + '">Delete idea</button>' : '') + '</div></div>');
  };
  A.act.hmIdeaSave = function (el) {
    var s = H(), id = el.getAttribute('data-id'), n = document.getElementById('hm-iname').value.trim(), ing = splitIng(document.getElementById('hm-iing').value);
    if (!n) { document.getElementById('hm-iname').focus(); return; }
    var x = id ? s.ideas.filter(function (y) { return y.id === id; })[0] : null;
    if (x) {
      var old = x.name; x.name = n; x.ing = ing;
      Object.keys(s.weeks).forEach(function (ws) { C.DAYKEYS.forEach(function (k) { if (s.weeks[ws][k] === old) s.weeks[ws][k] = n; }); });
    } else s.ideas.push({ id: uid('i'), name: n, ing: ing });
    A.save(); A.act.closeModal(); A.toast(x ? 'Saved' : 'Added to your meal ideas');
  };
  A.act.hmIdeaDel = function (el) {
    var id = el.getAttribute('data-id');
    if (!armed[id]) { armed[id] = 1; el.textContent = 'Tap again to delete'; el.classList.add('armed'); return; }
    var s = H(); s.ideas = s.ideas.filter(function (y) { return y.id !== id; }); A.save(); A.act.closeModal();
  };

  // ---------- actions: shopping ----------
  function tick(el, on) { el.classList.toggle('on', on); el.querySelector('.tick').classList.toggle('on', on); el.setAttribute('aria-pressed', on); if (on) A.sparkle(el.querySelector('.tick'), false); }
  A.act.hmGot = function (el) { var s = H(), ws = wsOf(wk), g = s.got[ws] = s.got[ws] || {}, k = el.getAttribute('data-k'); g[k] = g[k] ? 0 : 1; A.save(); tick(el, !!g[k]); setTimeout(A.render, 450); };
  A.act.hmEx = function (el) { var x = H().extra.filter(function (y) { return y.id === el.getAttribute('data-id'); })[0]; if (!x) return; x.d = !x.d; A.save(); tick(el, x.d); setTimeout(A.render, 450); };
  A.act.hmExAdd = function () {
    var n = document.getElementById('hm-ex'), parts = splitIng(n.value); if (!parts.length) { n.focus(); return; }
    parts.forEach(function (t) { H().extra.push({ id: uid('x'), t: t, d: false }); }); A.save(); A.render();
    var again = document.getElementById('hm-ex'); if (again) again.focus({ preventScroll: true });
  };
  A.act.hmExDel = function (el) { var s = H(); s.extra = s.extra.filter(function (y) { return y.id !== el.getAttribute('data-id'); }); A.save(); A.render(); };
  A.act.hmClearGot = function () { var s = H(); s.got[wsOf(wk)] = {}; s.extra = s.extra.filter(function (x) { return !x.d; }); A.save(); A.render(); A.toast('Ticked extras cleared, list reset'); };

  // ---------- actions: projects ----------
  function proj(id) { return H().projects.filter(function (p) { return p.id === id; })[0]; }
  function celebrate(p, before) {
    if (before < 1 && pct(p) >= 1) { var w = document.querySelector('.hm-hfig'); if (w) A.sparkle(w, true); A.toast(p.name + ': done. ' + (theme() === 'summit' ? 'Another window lit.' : 'Another window glowing.')); }
  }
  A.act.hmStep = function (el) {
    var p = proj(el.getAttribute('data-id')); if (!p) return; var x = p.steps.filter(function (y) { return y.id === el.getAttribute('data-s'); })[0]; if (!x) return;
    var before = pct(p); x.d = !x.d; A.save(); tick(el, x.d); setTimeout(function () { A.render(); celebrate(p, before); }, 380);
  };
  A.act.hmProjDone = function (el) { var p = proj(el.getAttribute('data-id')); if (!p) return; var before = pct(p); p.done = !p.done; A.save(); A.render(); celebrate(p, before); };
  A.act.hmProjOpen = function (el) { var id = el.getAttribute('data-id'); openProj[id] = el.getAttribute('aria-expanded') !== 'true'; A.render(); };
  A.act.hmStepAdd = function (el) {
    var p = proj(el.getAttribute('data-id')), t = el.value.trim(); if (!p || !t) return;
    p.steps.push({ id: uid('s'), t: t, d: false }); openProj[p.id] = true; A.save(); A.render();
    var n = document.querySelector('[data-enter="hmStepAdd"][data-id="' + p.id + '"]'); if (n) n.focus({ preventScroll: true });
  };
  A.act.hmProjAdd = function () {
    var n = document.getElementById('hm-newp'), t = n.value.trim(); if (!t) { n.focus(); return; }
    var p = { id: uid('p'), name: t, steps: [], done: false }; H().projects.push(p); openProj[p.id] = true; A.save(); A.render();
    var st2 = document.querySelector('[data-enter="hmStepAdd"][data-id="' + p.id + '"]'); if (st2) st2.focus(); A.toast('Added. Now break it into a few small steps.');
  };
  A.act.hmProjEdit = function (el) {
    var p = proj(el.getAttribute('data-id')); if (!p) return; armed = {};
    A.modal('<div class="hm-modal"><h2 class="ct">Edit project</h2>' +
      '<label class="hm-field"><span>Project</span><input id="hm-pname" value="' + esc(p.name) + '" data-enter="hmProjSave" data-id="' + p.id + '"></label>' +
      (p.steps.length ? '<div class="hm-field"><span>Steps</span><ul class="hm-elist">' + p.steps.map(function (x) { return '<li><span>' + esc(x.t) + '</span><button class="icon-btn" data-act="hmStepDel" data-id="' + p.id + '" data-s="' + x.id + '" aria-label="Remove step ' + esc(x.t) + '">' + I('close') + '</button></li>'; }).join('') + '</ul></div>' : '') +
      '<div class="hm-mbtns"><button class="btn btn-on" data-act="hmProjSave" data-id="' + p.id + '">Save</button><button class="btn btn-quiet hm-del" data-act="hmProjDel" data-id="' + p.id + '">Delete project</button></div></div>');
  };
  A.act.hmProjSave = function (el) { var p = proj(el.getAttribute('data-id')), n = document.getElementById('hm-pname').value.trim(); if (p && n) { p.name = n; A.save(); } A.act.closeModal(); };
  A.act.hmStepDel = function (el) { var p = proj(el.getAttribute('data-id')); if (!p) return; p.steps = p.steps.filter(function (y) { return y.id !== el.getAttribute('data-s'); }); A.save(); A.act.hmProjEdit(el); };
  A.act.hmProjDel = function (el) {
    var id = el.getAttribute('data-id');
    if (!armed[id]) { armed[id] = 1; el.textContent = 'Tap again to delete'; el.classList.add('armed'); return; }
    var s = H(); s.projects = s.projects.filter(function (p) { return p.id !== id; }); A.save(); A.act.closeModal();
  };

  // Maya's demo: most of this week planned, a few things already in the basket, projects under way
  A.seedDemoFor('home', function (P, S, t) {
    if (!P.mod.home) return;
    var s = H(), ws = C.iso(C.weekStart(t));
    s.weeks[ws] = s.weeks[ws] || { mon: 'Veggie curry', tue: 'Soup and bread', wed: 'Stir fry', thu: 'Pasta and greens', fri: 'Pizza night' };
    s.got[ws] = { chickpeas: 1, 'coconut milk': 1, rice: 1, carrots: 1, onions: 1 };
    if (!s.extra.length) s.extra = [{ id: uid('x'), t: 'Oat milk', d: true }, { id: uid('x'), t: 'Coffee beans', d: false }, { id: uid('x'), t: 'Flowers for the table', d: false }];
    var plan = { 'paint the hallway': 2, 'fix the wobbly shelf': 99, 'plants on the balcony': 1, 'clear the box room': 0 };
    s.projects.forEach(function (p) { var n = plan[p.name.toLowerCase()]; if (n == null) return; p.steps.forEach(function (x, i) { x.d = i < n; }); });
  });
})();
