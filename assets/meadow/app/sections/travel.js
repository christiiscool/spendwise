/* Travel (screen id: travel).
   Saved state: C.store key "s_travel" = {
     trips: { key: { place, start, end, art, budget, packing: [{ t, c, done, u }], plan: [text], memory, rating, photos: [photo ids], src } },
     added: [key], hidden: { key: 1 }, dreams: { added: [text], hidden: { text: 1 } } }
   Trips from my-planner.js (modules.travel.trips) stay the starting content; once a trip is touched in the app a copy lives in "trips".
   Photos use A.vtPhotos from vision.js. A.trips() is read by Today and the year review. */
(function () {
  var esc = C.esc, I = Icons.get, A = App;
  var T = A.T, on = A.on, mdate = A.mdate, range = A.range;
  function S() { return C.store; }
  function reduced() { return A.vtReduced ? A.vtReduced() : false; }
  var PK = function () { return A.vtPhotos; };

  // ---------- packing categories ----------
  var CATS = [
    ['docs', 'Documents', /passport|\bid\b|visa|ticket|boarding|insurance|licen[cs]e|wallet|cards?|money|cash|euros?|booking|phrasebook|map/i],
    ['clothes', 'Clothes', /shirt|t-shirt|top|jumper|sweater|jacket|coat|dress|skirt|trousers|jeans|shorts|socks|pants|underwear|pyjama|boots|shoes|sandals|trainers|swim|bikini|hat|scarf|gloves|fleece|linen|layers|cardigan/i],
    ['wash', 'Wash bag', /sunscreen|sun cream|toothbrush|toothpaste|shampoo|soap|deodorant|razor|makeup|skincare|meds|medicine|plasters|glasses|contact|lotion|spf|wash/i],
    ['tech', 'Tech', /charger|cable|phone|camera|adapter|plug|headphones|earphones|kindle|laptop|power bank|battery|torch|headtorch/i],
    ['other', 'Bits and bobs', /.*/]
  ];
  function catOf(t) { for (var i = 0; i < CATS.length; i++) if (CATS[i][2].test(t)) return CATS[i][0]; return 'other'; }
  function catName(c) { var n = 'Bits and bobs'; CATS.forEach(function (x) { if (x[0] === c) n = x[1]; }); return n; }
  var KITS = {
    beach: ['Swimsuit', 'Sunscreen', 'Sunglasses', 'Sandals', 'A sun hat', 'Beach towel', 'A paperback'],
    city: ['Comfy walking shoes', 'A light jacket', 'Phone charger', 'Power bank', 'Tote bag', 'Something nice for dinner'],
    hiking: ['Walking boots', 'Rain jacket', 'Warm layers', 'Flask', 'Head torch', 'Plasters', 'Map'],
    cold: ['Warm coat', 'Gloves', 'Woolly hat', 'Thermal layers', 'Lip balm', 'Thick socks']
  };
  var KITNAMES = { beach: 'Beach days', city: 'City break', hiking: 'Hiking', cold: 'Cold weather' };
  var ARTS = ['sea', 'mountains', 'city', 'desert', 'snow', 'path', 'garden', 'cafe', 'flight', 'moon'];

  // ---------- state ----------
  function ts() {
    var s = S().obj('s_travel');
    s.trips = s.trips || {}; s.added = s.added || []; s.hidden = s.hidden || {};
    s.dreams = s.dreams || {}; s.dreams.added = s.dreams.added || []; s.dreams.hidden = s.dreams.hidden || {};
    if (!s.mig) { // bring over what the first version of this screen saved
      s.mig = 1;
      var st = S().state;
      (st.tripsExtra || []).forEach(function (t, n) { var k = 'u-old' + n; s.trips[k] = rec(t); s.added.push(k); });
      (st.dreamsExtra || []).forEach(function (d) { s.dreams.added.push(d); });
      s.oldPack = st.trips || null;
    }
    return s;
  }
  function packList(arr) {
    if (!arr) return [];
    if (!Array.isArray(arr)) { var out = []; Object.keys(arr).forEach(function (c) { (arr[c] || []).forEach(function (t) { out.push({ t: String(t), c: catFromName(c) }); }); }); return out; }
    return arr.map(function (x) { return typeof x === 'string' ? { t: x, c: catOf(x) } : { t: String(x.t || x.item || ''), c: x.c || catOf(String(x.t || '')) }; });
  }
  function catFromName(n) { var c = 'other'; CATS.forEach(function (x) { if (x[1].toLowerCase() === String(n).toLowerCase() || x[0] === n) c = x[0]; }); return c; }
  function rec(t) {
    return { place: t.place || 'Somewhere new', start: t.start || '', end: t.end || '', art: t.art || 'sea', budget: +t.budget || 0,
      packing: packList(t.packing).map(function (p) { return { t: p.t, c: p.c, done: 0 }; }), plan: (t.plan || []).map(String), memory: t.memory || '', rating: +t.rating || 0, photos: [] };
  }
  function cfgTrips() { var P = A.P; return (P.mod.travel && P.mod.travel.trips) || []; }
  function cfgKey(t, i) { return 'c' + i + '-' + C.slug(t.place).slice(0, 24); }
  // every trip, config first, with saved edits merged in
  function allTrips() {
    var s = ts(), out = [];
    cfgTrips().forEach(function (t, i) {
      var k = cfgKey(t, i); if (s.hidden[k]) return;
      var src = String(C.hash(JSON.stringify(t))), r = s.trips[k];
      if (!r) {
        r = rec(t);
        var old = s.oldPack && s.oldPack[i] && s.oldPack[i].pack; if (old) r.packing.forEach(function (p, n) { if (old[n]) p.done = 1; });
        if (s.oldPack && s.oldPack[i] && s.oldPack[i].memory) r.memory = s.oldPack[i].memory;
        r.src = src; r.virgin = 1;
      } else if (r.src !== src) { // my-planner.js changed: take its fields, keep ticks, notes and photos
        var fresh = rec(t), done = {};
        r.packing.forEach(function (p) { if (p.done) done[p.t] = 1; });
        var mine = r.packing.filter(function (p) { return p.u; });
        ['place', 'start', 'end', 'art', 'budget', 'plan'].forEach(function (f) { r[f] = fresh[f]; });
        r.packing = fresh.packing.concat(mine).map(function (p) { p.done = done[p.t] ? 1 : 0; return p; });
        if (!r.memory) r.memory = fresh.memory;
        r.src = src;
      }
      out.push(view(k, r, i, false));
    });
    s.added.forEach(function (k, n) { if (s.trips[k] && !s.hidden[k]) out.push(view(k, s.trips[k], cfgTrips().length + n, true)); });
    return out;
  }
  function view(k, r, i, extra) {
    var y = A.P.year, s = mdate(r.start, y), e = mdate(r.end, y) || s;
    if (s && e && e < s) { var x = s; s = e; e = x; }
    return { key: k, r: r, i: i, place: r.place, art: r.art || 'sea', s: s, e: e, start: s ? C.iso(s) : '', budget: r.budget,
      packing: r.packing.map(function (p) { return p.t; }), plan: r.plan, extra: extra };
  }
  // keep the record in storage before changing it
  function own(key) {
    var s = ts(), t = allTrips().filter(function (x) { return x.key === key; })[0];
    if (!t) return null;
    delete t.r.virgin; s.trips[key] = t.r; return t.r;
  }
  A.trips = function () { return allTrips(); };
  function status(t, td) {
    var n = t.s ? C.diffDays(td, t.s) : null, after = t.e ? C.diffDays(t.e, td) : null;
    if (n == null) return { k: 'someday', n: null };
    if (n > 0) return { k: 'soon', n: n };
    if (after > 0) return { k: 'past', n: after };
    return { k: 'now', n: -n + 1, len: C.diffDays(t.s, t.e) + 1 };
  }
  function nights(t) { return t.s && t.e ? C.diffDays(t.s, t.e) : 0; }
  function code(place) { var w = String(place).replace(/^the\s+/i, '').replace(/[^A-Za-z ]/g, '').trim(); return (w.slice(0, 3) || 'NEW').toUpperCase(); }
  function cur(P) { return (P.mod.travel && P.mod.travel.currency) || (P.mod.money && P.mod.money.currency) || ''; }

  // ---------- art: the destination picture with a little moving overlay ----------
  function overlay(art) {
    var plane = '<g class="trv-plane"><path d="M-14 0 L14 -2 L18 0 L14 2Z M-2 -1 L-8 -10 L-4 -10 L6 -1Z M-2 1 L-8 10 L-4 10 L6 1Z M-14 0 L-18 -5 L-15 -5 L-10 -1Z" fill="#FFFFFF" opacity=".95"/></g>';
    var clouds = '<g class="trv-cloud" fill="#FFFFFF" opacity=".75"><ellipse cx="0" cy="0" rx="26" ry="8"/><ellipse cx="10" cy="-6" rx="14" ry="9"/><ellipse cx="-8" cy="-4" rx="10" ry="7"/></g>';
    var birds = '<g class="trv-birds" stroke="#6E5A62" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".55"><path d="M0 0 q5 -5 10 0 q5 -5 10 0"/><path d="M26 10 q4 -4 8 0 q4 -4 8 0"/></g>';
    return '<svg class="trv-over" viewBox="0 0 300 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + (art === 'city' || art === 'moon' ? '' : clouds) + (art === 'sea' || art === 'desert' ? birds : '') + '<path class="trv-trail" d="M-20 70 C 60 40 140 30 320 50" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-dasharray="3 6" opacity=".7"/>' + plane + '</svg>';
  }
  function artBox(t, cover) {
    var th = A.P.theme, pic = Art.scene(t.art) + overlay(t.art);
    if (cover) pic += PK().img(cover, t.place, 'trv-cover');
    var deco = '';
    if (th === 'meadow') deco = '<span class="trv-stamp" aria-hidden="true"><span>' + esc(code(t.place)) + '</span></span><svg class="trv-postmark" viewBox="0 0 120 60" aria-hidden="true"><circle cx="30" cy="30" r="22" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="30" cy="30" r="17" fill="none" stroke="currentColor" stroke-width=".8"/><path d="M56 18 q8 -5 16 0 t16 0 t16 0 M56 30 q8 -5 16 0 t16 0 t16 0 M56 42 q8 -5 16 0 t16 0 t16 0" fill="none" stroke="currentColor" stroke-width="1.4"/><text x="30" y="33" text-anchor="middle" font-size="8" fill="currentColor" font-family="Figtree, sans-serif" font-weight="700">' + A.P.year + '</text></svg>';
    if (th === 'summit') deco = '<svg class="trv-topo" viewBox="0 0 300 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#EDE5D6" stroke-width=".7" opacity=".35"><path d="M-10 190 C 60 170 120 200 180 180 S 280 150 320 170"/><path d="M-10 205 C 70 185 130 215 190 195 S 280 165 320 185"/><path d="M-10 220 C 80 200 140 228 200 210 S 280 182 320 200"/></g></svg>';
    return '<div class="trv-art">' + pic + deco + '</div>';
  }

  // ---------- countdown ----------
  function cdParts(ms) { ms = Math.max(0, ms); var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60; return [d, h, m, s]; }
  // the countdown uses the real clock, measured from the planner's "today" (so ?today= still works)
  function departAt(t) { return new Date(t.s.getFullYear(), t.s.getMonth(), t.s.getDate(), 9, 0, 0).getTime(); }
  function nowMs() { var td = C.today(), n = new Date(); return new Date(td.getFullYear(), td.getMonth(), td.getDate(), n.getHours(), n.getMinutes(), n.getSeconds()).getTime(); }
  var tick = null;
  function startTick() {
    clearInterval(tick);
    function run() {
      var els = document.querySelectorAll('#main [data-cd]');
      if (!els.length) { clearInterval(tick); tick = null; return; }
      var now = nowMs();
      els.forEach(function (el) {
        var p = cdParts(+el.getAttribute('data-cd') - now);
        el.querySelectorAll('[data-u]').forEach(function (u) { var v = p[+u.getAttribute('data-u')], txt = u.getAttribute('data-u') === '0' ? String(v) : C.pad(v); if (u.textContent !== txt) { u.textContent = txt; if (!reduced()) { u.classList.remove('flip'); void u.offsetWidth; u.classList.add('flip'); } } });
      });
    }
    run(); tick = setInterval(run, 1000);
  }

  // ---------- hero: the next adventure ----------
  function hero(P, trips, td) {
    var now = trips.filter(function (t) { return status(t, td).k === 'now'; })[0];
    var next = trips.filter(function (t) { return status(t, td).k === 'soon'; }).sort(function (a, b) { return a.s - b.s; })[0];
    var th = P.theme;
    if (now) {
      var st = status(now, td), today = now.plan[st.n - 1];
      return '<section class="trv-hero trv-hero-now"><div class="trv-pass"><div class="trv-pass-main">' +
        win(now) + '<p class="trv-kicker">' + (th === 'summit' ? 'On the trail' : 'You are away') + '</p><h2 class="trv-hero-place">' + esc(now.place) + '</h2>' +
        '<p class="trv-hero-sub">Day ' + st.n + ' of ' + st.len + (today ? ': ' + esc(today) : '. Enjoy every bit of it.') + '</p>' +
        '<div class="btn-row"><button type="button" class="btn btn-soft" data-act="trvGo" data-key="' + esc(now.key) + '" data-tab="memory">' + I('camera') + 'Save a memory</button></div></div>' +
        '<div class="trv-pass-stub" aria-hidden="true">' + stubArt(now) + '</div></div></section>';
    }
    if (!next) {
      return '<section class="trv-hero trv-hero-empty"><div class="trv-pass"><div class="trv-pass-main">' +
        '<p class="trv-kicker">' + (th === 'summit' ? 'Departures' : 'Next adventure') + '</p><h2 class="trv-hero-place">' + (th === 'blush' ? 'where to next?' : 'Where to next?') + '</h2>' +
        '<p class="trv-hero-sub">Nothing booked yet. Add a trip, even a rough one, and the countdown starts here.</p>' +
        '<div class="btn-row"><button type="button" class="btn btn-soft" data-act="trvNew">' + I('plus') + 'Plan a trip</button></div></div>' +
        '<div class="trv-pass-stub" aria-hidden="true">' + stubArt(null) + '</div></div></section>';
    }
    var p = cdParts(departAt(next) - nowMs()), done = next.r.packing.filter(function (x) { return x.done; }).length, all = next.r.packing.length;
    var units = [['days', 0], ['hrs', 1], ['min', 2], ['sec', 3]];
    var clock = '<div class="trv-cd" data-cd="' + departAt(next) + '" role="timer" aria-label="' + p[0] + ' days to go">' + units.map(function (u) {
      return '<span class="trv-cd-u"><b data-u="' + u[1] + '">' + (u[1] ? C.pad(p[u[1]]) : p[0]) + '</b><i>' + u[0] + '</i></span>';
    }).join('') + '</div>';
    var line = th === 'blush' ? p[0] + (p[0] === 1 ? ' more sleep' : ' more sleeps') + ' until ' + esc(next.place) : th === 'summit' ? 'Boarding ' + C.short(next.s).toUpperCase() + ' &middot; ' + nights(next) + ' nights' : 'Leaving ' + C.nice(next.s) + (nights(next) ? ' &middot; ' + nights(next) + ' nights' : '');
    return '<section class="trv-hero"><div class="trv-pass">' +
      '<div class="trv-pass-main"><p class="trv-kicker">' + (th === 'summit' ? 'Next departure' : th === 'blush' ? 'counting down to' : 'Next adventure') + '</p>' +
      '<div class="trv-route"><span class="trv-code">HOME</span><span class="trv-route-line" aria-hidden="true"><svg viewBox="0 0 160 24"><path d="M4 18 C 50 -2 110 -2 156 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 5"/><g class="trv-route-plane"><path d="M-9 0 L9 -1.4 L12 0 L9 1.4Z M-1 -1 L-5 -7 L-2 -7 L4 -1Z M-1 1 L-5 7 L-2 7 L4 1Z" fill="currentColor"/></g></svg></span><span class="trv-code trv-code-to">' + esc(code(next.place)) + '</span></div>' +
      win(next) + '<h2 class="trv-hero-place">' + esc(next.place) + '</h2><p class="trv-hero-sub">' + line + '</p>' + clock +
      '<div class="trv-hero-foot">' + (all ? '<span class="trv-mini-pack"><span class="trv-bar"><i style="width:' + Math.round(done / all * 100) + '%"></i></span>' + done + ' of ' + all + ' packed</span>' : '') +
      '<button type="button" class="btn btn-soft" data-act="trvGo" data-key="' + esc(next.key) + '" data-tab="pack">' + I('check') + (done === all && all ? 'All packed' : 'Pack for it') + '</button></div></div>' +
      '<div class="trv-pass-stub" aria-hidden="true">' + stubArt(next) + '</div></div></section>';
  }
  function win(t) { return '<div class="trv-win" aria-hidden="true"><div class="trv-win-in">' + Art.scene(t.art) + overlay(t.art) + '</div></div>'; }
  function stubArt(t) {
    var th = A.P.theme;
    if (th === 'blush') return '<span class="trv-tag-hole"></span><span class="trv-tag-txt">' + (t ? esc(t.place) : 'somewhere lovely') + '</span>';
    var bars = ''; for (var k = 0; k < 34; k++) bars += '<rect x="' + (k * 4.4) + '" y="0" width="' + (1 + Math.round(C.hash((t ? t.place : 'x') + k) * 2.4)) + '" height="40"/>';
    return '<span class="trv-seat"><small>' + (th === 'summit' ? 'GATE' : 'Seat') + '</small><b>' + (t ? (1 + Math.floor(C.hash(t.place) * 28)) + 'ABCDEF'[Math.floor(C.hash(t.place + 's') * 6)] : '--') + '</b></span><svg class="trv-barcode" viewBox="0 0 150 40" preserveAspectRatio="none"><g fill="currentColor">' + bars + '</g></svg>';
  }

  // ---------- passport of places ----------
  function stamp(t, k, visited) {
    var th = A.P.theme, rot = ((C.hash(t.place + 'r') * 2 - 1) * 9).toFixed(1), when = t.s ? C.MON[t.s.getMonth()].toUpperCase() + ' ' + String(t.s.getFullYear()).slice(-2) : 'SOMEDAY';
    var name = esc(t.place.replace(/^the\s+/i, '').slice(0, 16));
    var cls = 'trv-st' + (visited ? ' is-in' : ' is-soon');
    if (th === 'meadow') return '<li class="' + cls + ' trv-st-post" style="--r:' + rot + 'deg"><span class="trv-st-pic">' + Art.scene(t.art) + '</span><b>' + name + '</b><small>' + when + '</small></li>';
    if (th === 'summit') return '<li class="' + cls + ' trv-st-badge" style="--r:' + (rot / 3).toFixed(1) + 'deg"><svg viewBox="0 0 100 112" aria-hidden="true"><path class="b-out" d="M50 4 L94 28 V84 L50 108 L6 84 V28Z"/><path class="b-in" d="M50 11 L88 32 V80 L50 101 L12 80 V32Z"/><path class="b-mtn" d="M22 74 L40 50 L50 62 L62 44 L80 74Z"/><circle class="b-sun" cx="68" cy="36" r="5"/></svg><b>' + name + '</b><small>' + when + '</small></li>';
    return '<li class="' + cls + ' trv-st-ink" style="--r:' + rot + 'deg"><svg viewBox="0 0 120 120" aria-hidden="true"><defs><path id="trvc' + k + '" d="M60 60 m-40 0 a40 40 0 1 1 80 0 a40 40 0 1 1 -80 0"/></defs><circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="60" cy="60" r="30" fill="none" stroke="currentColor" stroke-width="1.2"/><text font-size="11.5" letter-spacing="2.4" fill="currentColor" font-family="Cormorant Garamond, serif" font-weight="600"><textPath href="#trvc' + k + '">' + name.toUpperCase() + ' &#183; ' + when + ' &#183; </textPath></text><path d="M48 66 L60 50 L72 66Z M54 66 v6 h12 v-6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><b class="sr-only">' + name + '</b></li>';
  }
  function passport(P, trips, td) {
    var past = trips.filter(function (t) { var k = status(t, td).k; return k === 'past' || k === 'now'; }), yr = past.filter(function (t) { return t.e && t.e.getFullYear() === P.year; });
    var soon = trips.filter(function (t) { return status(t, td).k === 'soon'; });
    var places = {}; past.forEach(function (t) { places[t.place.toLowerCase()] = 1; });
    var n = yr.length, th = P.theme;
    var list = past.map(function (t, k) { return stamp(t, k, true); }).concat(soon.map(function (t, k) { return stamp(t, k + 50, false); })).join('');
    return '<div class="trv-pp-head"><p class="trv-pp-num" aria-label="' + n + ' places visited">' + n + '</p><p class="trv-pp-lbl">' + (n === 1 ? 'place' : 'places') + ' visited in ' + P.year + '<small>' + (soon.length ? soon.length + ' more on the way' : 'Add a trip to fill the next page') + '</small></p></div>' +
      (list ? '<ul class="trv-stamps">' + list + '</ul>' : '<p class="empty">Your stamps land here after each trip.</p>');
  }

  // ---------- dreams ----------
  function dreams(P) {
    var s = ts(), list = ((P.mod.travel && P.mod.travel.dreams) || []).concat(s.dreams.added).filter(function (d) { return !s.dreams.hidden[d]; });
    var th = P.theme;
    return (list.length ? '<ul class="trv-dreams">' + list.map(function (d, k) {
      return '<li style="--i:' + k + '"><span class="trv-dream-pin" aria-hidden="true">' + I(th === 'summit' ? 'star' : 'pin') + '</span><span class="trv-dream-t">' + esc(d) + '</span>' +
        '<button type="button" class="trv-chip" data-act="trvPlanDream" data-d="' + esc(d) + '">Plan it</button>' +
        '<button type="button" class="trv-x" data-act="trvDelDream" data-d="' + esc(d) + '" aria-label="Remove ' + esc(d) + '">' + I('close') + '</button></li>';
    }).join('') + '</ul>' : '<p class="empty">Somewhere you have always wanted to go? Write it down, it is the first step.</p>') +
      '<div class="trv-add-row"><input id="trvDream" data-enter="trvAddDream" placeholder="A place you dream about" aria-label="A place you dream about"><button type="button" class="btn btn-soft" data-act="trvAddDream">' + I('plus') + 'Add</button></div>';
  }

  // ---------- trip card ----------
  var tabFor = {}, openAdd = {};
  function tripCard(P, t, td) {
    var st = status(t, td), r = t.r, th = P.theme, c = cur(P);
    var tab = tabFor[t.key] || (st.k === 'past' ? 'memory' : 'pack');
    var done = r.packing.filter(function (p) { return p.done; }).length, all = r.packing.length;
    var chip = st.k === 'soon' ? (st.n === 1 ? 'Tomorrow' : st.n + ' days to go') : st.k === 'now' ? 'Happening now' : st.k === 'past' ? 'Been there' : 'Someday';
    var kick = th === 'summit' ? 'Trip ' + C.pad(t.i + 1) + (nights(t) ? ' &middot; ' + nights(t) + ' nights' : '') : (nights(t) ? nights(t) + ' nights' : '');
    var cover = st.k === 'past' || st.k === 'now' ? (r.photos || [])[0] : null;
    var tabs = [['pack', 'Packing', all ? done + '/' + all : ''], ['plan', 'Day by day', r.plan.length ? String(r.plan.length) : ''], ['memory', 'Memories', (r.photos || []).length ? String(r.photos.length) : '']];
    var body = tab === 'plan' ? planPanel(t) : tab === 'memory' ? memoryPanel(t, st) : packPanel(t);
    return '<article class="trv-trip trv-' + st.k + '" data-key="' + esc(t.key) + '" id="trip-' + esc(t.key) + '">' +
      '<div class="trv-trip-art">' + artBox(t, cover) + '<span class="trv-chip-when">' + chip + '</span></div>' +
      '<div class="trv-trip-body"><header class="trv-trip-head"><div>' + (kick ? '<p class="trv-kick">' + kick + '</p>' : '') + '<h2 class="trv-trip-t">' + esc(t.place) + '</h2>' +
      '<p class="trv-trip-when">' + (t.s ? range(t.s, t.e) : 'Dates to be decided') + (t.budget ? '<span class="trv-budget">Budget ' + C.money(t.budget, c) + '</span>' : '') + '</p></div>' +
      '<button type="button" class="trv-edit" data-act="trvEdit" data-key="' + esc(t.key) + '" aria-label="Edit ' + esc(t.place) + '">' + I('pen') + '<span>Edit</span></button></header>' +
      '<div class="trv-tabs" role="tablist" aria-label="' + esc(t.place) + '">' + tabs.map(function (x) {
        return '<button type="button" role="tab" class="trv-tab' + (tab === x[0] ? ' on' : '') + '" aria-selected="' + (tab === x[0]) + '" data-act="trvTab" data-key="' + esc(t.key) + '" data-tab="' + x[0] + '">' + x[1] + (x[2] ? '<small>' + x[2] + '</small>' : '') + '</button>';
      }).join('') + '</div><div class="trv-panel" role="tabpanel">' + body + '</div></div></article>';
  }
  function packPanel(t) {
    var r = t.r, done = r.packing.filter(function (p) { return p.done; }).length, all = r.packing.length, k = esc(t.key);
    var kit = '<div class="trv-kits"><span>Start from a list:</span>' + Object.keys(KITS).map(function (x) { return '<button type="button" class="trv-chip" data-act="trvKit" data-key="' + k + '" data-kit="' + x + '">' + KITNAMES[x] + '</button>'; }).join('') + '</div>';
    if (!all) return '<div class="trv-empty-pack">' + suitcase(0) + '<p>Nothing on the list yet. Add things one by one, or start from a ready list.</p></div>' + kit + addItem(k);
    var groups = {};
    r.packing.forEach(function (p, n) { (groups[p.c] = groups[p.c] || []).push([p, n]); });
    var pct = done / all;
    var head = '<div class="trv-pack-head">' + C.ring(pct, 64, 'trv-ring') + '<div><p class="trv-pack-n"><b>' + done + '</b> of ' + all + ' packed</p><p class="trv-pack-sub">' + (done === all ? 'Everything is in. Zip it up and go.' : done ? 'Nearly there. ' + (all - done) + ' to go.' : 'Tick things off as they go in the bag.') + '</p></div>' + (done === all ? '<span class="trv-zip" aria-hidden="true">' + suitcase(1) + '</span>' : '') + '</div>';
    var cols = CATS.filter(function (c) { return groups[c[0]]; }).map(function (c) {
      var g = groups[c[0]], gd = g.filter(function (x) { return x[0].done; }).length;
      return '<div class="trv-cat' + (gd === g.length ? ' is-done' : '') + '"><h3 class="trv-cat-h">' + c[1] + '<span>' + gd + '/' + g.length + '</span></h3><ul class="trv-pack">' + g.map(function (x) {
        return '<li><button type="button" class="trv-item' + (x[0].done ? ' on' : '') + '" data-act="trvPack" data-key="' + k + '" data-n="' + x[1] + '" aria-pressed="' + !!x[0].done + '">' + A.check(x[0].done) + '<span>' + esc(x[0].t) + '</span></button>' +
          '<button type="button" class="trv-x" data-act="trvDelItem" data-key="' + k + '" data-n="' + x[1] + '" aria-label="Remove ' + esc(x[0].t) + '">' + I('close') + '</button></li>';
      }).join('') + '</ul></div>';
    }).join('');
    return head + '<div class="trv-cats">' + cols + '</div>' + addItem(k) + (all < 4 ? kit : '');
  }
  function addItem(k) {
    return '<div class="trv-add-row"><input data-enter="trvAddItem" data-key="' + k + '" placeholder="Add something to pack" aria-label="Add something to pack"><select aria-label="Which bag" data-key="' + k + '"><option value="">Sort it for me</option>' + CATS.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + '</option>'; }).join('') + '</select><button type="button" class="btn btn-soft" data-act="trvAddItem" data-key="' + k + '">' + I('plus') + 'Add</button></div>';
  }
  function suitcase(closed) {
    return '<svg class="trv-case' + (closed ? ' is-closed' : '') + '" viewBox="0 0 80 70" aria-hidden="true"><rect class="c-body" x="8" y="20" width="64" height="44" rx="8"/><path class="c-handle" d="M30 20 v-8 a4 4 0 0 1 4 -4 h12 a4 4 0 0 1 4 4 v8" fill="none" stroke-width="4"/><path class="c-strap" d="M26 20 V64 M54 20 V64" stroke-width="3"/><g class="c-lid"><rect x="8" y="20" width="64" height="8" rx="4"/></g><circle class="c-w" cx="20" cy="66" r="3"/><circle class="c-w" cx="60" cy="66" r="3"/></svg>';
  }
  function planPanel(t) {
    var r = t.r, k = esc(t.key);
    var rows = r.plan.map(function (p, n) {
      var d = t.s ? C.addDays(t.s, n) : null;
      return '<li style="--i:' + n + '"><span class="trv-day"><b>Day ' + (n + 1) + '</b>' + (d ? '<small>' + C.DAYS[C.dow(d)].slice(0, 3) + ' ' + d.getDate() + ' ' + C.MON[d.getMonth()] + '</small>' : '') + '</span>' +
        '<input class="trv-day-in" value="' + esc(p) + '" data-in="trvPlanEdit" data-key="' + k + '" data-n="' + n + '" aria-label="Plan for day ' + (n + 1) + '" placeholder="What happens this day?">' +
        '<button type="button" class="trv-x" data-act="trvDelDay" data-key="' + k + '" data-n="' + n + '" aria-label="Remove day ' + (n + 1) + '">' + I('close') + '</button></li>';
    }).join('');
    var len = t.s && t.e ? C.diffDays(t.s, t.e) + 1 : 0;
    return (rows ? '<ol class="trv-days">' + rows + '</ol>' : '<p class="empty">No plan yet. One line a day is plenty: where you sleep, one thing you want to see.</p>') +
      '<div class="btn-row trv-plan-acts"><button type="button" class="btn btn-soft" data-act="trvAddDay" data-key="' + k + '">' + I('plus') + 'Add day ' + (r.plan.length + 1) + '</button>' +
      (len > r.plan.length ? '<span class="trv-note">' + len + ' days in this trip</span>' : '') + '</div>';
  }
  function memoryPanel(t, st) {
    var r = t.r, k = esc(t.key), th = A.P.theme, photos = r.photos || [];
    var pre = st.k === 'soon' || st.k === 'someday' ? '<p class="trv-note trv-note-pre">' + (st.k === 'soon' ? 'This page waits for you. After ' + esc(t.place) + ', come back and keep the good bits here.' : 'Once you go, keep the good bits here.') + '</p>' : '';
    var icon = th === 'blush' ? 'heart' : 'star';
    var stars = '<div class="trv-rate" role="radiogroup" aria-label="How was it?"><span class="trv-rate-l">How was it?</span>' + [1, 2, 3, 4, 5].map(function (n) {
      return '<button type="button" role="radio" class="trv-star' + (r.rating >= n ? ' on' : '') + '" aria-checked="' + (r.rating === n) + '" aria-label="' + n + ' out of 5" data-act="trvRate" data-key="' + k + '" data-v="' + n + '">' + I(icon) + '</button>';
    }).join('') + '</div>';
    var strip = '<div class="trv-photos">' + photos.map(function (id, n) {
      return '<figure class="trv-ph" style="--r:' + ((C.hash(id) * 2 - 1) * 4).toFixed(1) + 'deg"><button type="button" class="trv-ph-open" data-act="trvView" data-key="' + k + '" data-n="' + n + '" aria-label="Look at photo ' + (n + 1) + '">' + PK().img(id, t.place + ' photo ' + (n + 1)) + '</button>' +
        '<button type="button" class="trv-x trv-ph-x" data-act="trvDelPhoto" data-key="' + k + '" data-n="' + n + '" aria-label="Remove photo ' + (n + 1) + '">' + I('close') + '</button></figure>';
    }).join('') + '<button type="button" class="trv-ph-add" data-act="trvAddPhotos" data-key="' + k + '">' + I('camera') + '<span>' + (photos.length ? 'Add more' : 'Add photos') + '</span></button></div>';
    return pre + stars + '<textarea class="lined trv-mem" rows="3" data-live="trvMemo" data-key="' + k + '" placeholder="What do you want to remember? A taste, a view, a funny moment.">' + esc(r.memory || '') + '</textarea><span class="trv-saved" aria-live="polite"></span>' + strip;
  }

  // ---------- the screen ----------
  A.screen('travel', { nav: 'Travel', title: 'Travel', icon: 'plane', group: 'life', rank: 1, when: on('travel'), render: function (P) {
    var td = C.today(), trips = allTrips();
    var order = { now: 0, soon: 1, someday: 2, past: 3 };
    var sorted = trips.slice().sort(function (a, b) { var sa = status(a, td).k, sb = status(b, td).k; return order[sa] - order[sb] || (sa === 'past' ? b.s - a.s : (a.s || 9e15) - (b.s || 9e15)); });
    var cards = [
      { span: 5, leaf: 'L', cls: 'trv-passport', title: T(P.theme === 'summit' ? 'Summits reached' : P.theme === 'blush' ? 'Passport' : 'Places visited'), body: passport(P, trips, td) },
      { span: 7, leaf: 'L', cls: 'trv-dream-card', title: T('Dream destinations'), body: dreams(P) }
    ];
    sorted.forEach(function (t, n) { cards.push({ span: 12, leaf: n % 2 ? 'L' : 'R', cls: 'trv-trip-card', body: tripCard(P, t, td) }); });
    cards.push({ span: 12, leaf: 'R', cls: 'trv-new-card', body: '<button type="button" class="trv-new" data-act="trvNew"><span class="trv-new-ic">' + I('plus') + '</span><span><b>' + T('Plan a new trip') + '</b><small>A weekend away, a big adventure, or just a maybe.</small></span></button>' });
    return '<div class="trv">' + A.page({ title: T(P.theme === 'summit' ? 'Expeditions' : 'Places to go'), sub: 'Count down, pack, plan each day, and keep what you loved.', hero: hero(P, trips, td), cards: cards }) + '</div>';
  }, after: function (main) {
    PK().hydrate(main);
    startTick();
    if (scrollTo) { var el = document.getElementById('trip-' + scrollTo); scrollTo = null; if (el) el.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' }); }
    if (focusSel) { var f = main.querySelector(focusSel); focusSel = null; if (f) f.focus({ preventScroll: true }); }
  } });
  var scrollTo = null, focusSel = null;
  function rerender(key, sel) { if (sel) focusSel = sel; A.render(); }

  // ---------- actions ----------
  A.act.trvTab = function (el) { var k = el.getAttribute('data-key'); tabFor[k] = el.getAttribute('data-tab'); rerender(k, '.trv-trip[data-key="' + k + '"] .trv-tab.on'); };
  A.act.trvGo = function (el) { var k = el.getAttribute('data-key'); tabFor[k] = el.getAttribute('data-tab'); scrollTo = k; A.render(); };
  A.act.trvPack = function (el) {
    var k = el.getAttribute('data-key'), n = +el.getAttribute('data-n'), r = own(k); if (!r) return;
    var p = r.packing[n]; p.done = p.done ? 0 : 1; A.save();
    var all = r.packing.length, done = r.packing.filter(function (x) { return x.done; }).length;
    if (p.done) A.sparkle(el.querySelector('.tick'));
    rerender(k, '.trv-trip[data-key="' + k + '"] .trv-item[data-n="' + n + '"]');
    if (p.done && done === all) {
      var card = document.querySelector('.trv-trip[data-key="' + k + '"]');
      if (card) { var z = card.querySelector('.trv-zip'); if (z) A.sparkle(z, true); card.classList.add('trv-cheer'); }
      A.toast('All packed for ' + r.place + '. Have the best time.');
    }
  };
  A.act.trvDelItem = function (el) {
    var k = el.getAttribute('data-key'), n = +el.getAttribute('data-n'), r = own(k); if (!r) return;
    var gone = r.packing.splice(n, 1)[0]; A.save(); rerender(k);
    A.vtUndo('Removed ' + gone.t + '.', function () { var r2 = own(k); r2.packing.splice(n, 0, gone); A.save(); A.render(); });
  };
  A.act.trvAddItem = function (el) {
    var k = el.getAttribute('data-key'), row = el.closest('.trv-add-row'), inp = row.querySelector('input'), sel = row.querySelector('select'), v = inp.value.trim();
    if (!v) { inp.focus(); A.toast('Type something to pack first'); return; }
    var r = own(k); if (!r) return;
    v.split(/\s*,\s*/).filter(Boolean).forEach(function (x) { r.packing.push({ t: x, c: sel.value || catOf(x), done: 0, u: 1 }); });
    A.save(); rerender(k, '.trv-trip[data-key="' + k + '"] .trv-add-row input');
  };
  A.act.trvKit = function (el) {
    var k = el.getAttribute('data-key'), kit = KITS[el.getAttribute('data-kit')], r = own(k); if (!r || !kit) return;
    var have = {}; r.packing.forEach(function (p) { have[p.t.toLowerCase()] = 1; });
    var n = 0; kit.forEach(function (x) { if (!have[x.toLowerCase()]) { r.packing.push({ t: x, c: catOf(x), done: 0, u: 1 }); n++; } });
    A.save(); rerender(k); A.toast(n ? 'Added ' + n + ' things to pack' : 'You already have all of those');
  };
  A.act.trvPlanEdit = function (el) { var k = el.getAttribute('data-key'), r = own(k); if (!r) return; r.plan[+el.getAttribute('data-n')] = el.value.trim(); A.save(); el.classList.remove('saved'); void el.offsetWidth; el.classList.add('saved'); };
  A.act.trvAddDay = function (el) { var k = el.getAttribute('data-key'), r = own(k); if (!r) return; r.plan.push(''); A.save(); rerender(k, '.trv-trip[data-key="' + k + '"] .trv-days li:last-child input'); };
  A.act.trvDelDay = function (el) {
    var k = el.getAttribute('data-key'), n = +el.getAttribute('data-n'), r = own(k); if (!r) return;
    var gone = r.plan.splice(n, 1)[0]; A.save(); rerender(k);
    if (gone) A.vtUndo('Removed day ' + (n + 1) + '.', function () { var r2 = own(k); r2.plan.splice(n, 0, gone); A.save(); A.render(); });
  };
  var memoT = null;
  A.act.trvMemo = function (el) { var k = el.getAttribute('data-key'), r = own(k); if (!r) return; r.memory = el.value; A.save(); var s = el.parentNode.querySelector('.trv-saved'); if (s) { s.textContent = 'Saved'; s.classList.add('show'); clearTimeout(memoT); memoT = setTimeout(function () { s.classList.remove('show'); }, 1600); } };
  A.act.trvRate = function (el) { var k = el.getAttribute('data-key'), v = +el.getAttribute('data-v'), r = own(k); if (!r) return; r.rating = r.rating === v ? 0 : v; A.save(); rerender(k, '.trv-trip[data-key="' + k + '"] .trv-star[data-v="' + v + '"]'); if (r.rating === 5) { var b = document.querySelector('.trv-trip[data-key="' + k + '"] .trv-star[data-v="5"]'); if (b) A.sparkle(b, true); } };
  A.act.trvAddPhotos = function (el) {
    var k = el.getAttribute('data-key');
    PK().pick(true, function (files) {
      A.toast(files.length > 1 ? 'Adding ' + files.length + ' photos...' : 'Adding your photo...');
      var chain = Promise.resolve(), ids = [], err = null;
      files.forEach(function (f) { chain = chain.then(function () { return PK().add(f).then(function (id) { ids.push(id); }, function (e) { err = e.message; }); }); });
      chain.then(function () {
        var r = own(k); if (!r) return; r.photos = (r.photos || []).concat(ids); A.save(); tabFor[k] = 'memory'; A.render();
        A.toast(err ? err : ids.length > 1 ? ids.length + ' photos kept' : 'Photo kept');
      });
    });
  };
  A.act.trvDelPhoto = function (el) {
    var k = el.getAttribute('data-key'), n = +el.getAttribute('data-n'), r = own(k); if (!r) return;
    var id = r.photos.splice(n, 1)[0]; A.save(); A.render();
    A.vtUndo('Photo removed.', function () { var r2 = own(k); r2.photos.splice(n, 0, id); A.save(); A.render(); }, function () { PK().del(id); });
  };
  A.act.trvView = function (el) {
    var k = el.getAttribute('data-key'), t = allTrips().filter(function (x) { return x.key === k; })[0]; if (!t) return;
    A.vtViewer(t.r.photos.map(function (id, n) { return { pic: Art.scene(t.art) + PK().img(id, t.place), cap: n === 0 && t.r.memory ? t.r.memory.split(/[.\n]/)[0] : t.place, meta: t.place + ' · ' + (n + 1) + ' of ' + t.r.photos.length }; }), +el.getAttribute('data-n'), { label: t.place + ' photos' });
  };
  // dreams
  A.act.trvAddDream = function () { var inp = document.getElementById('trvDream'), v = inp && inp.value.trim(); if (!v) { if (inp) inp.focus(); return; } var s = ts(); delete s.dreams.hidden[v]; if (s.dreams.added.indexOf(v) < 0 && ((A.P.mod.travel.dreams || []).indexOf(v) < 0)) s.dreams.added.push(v); A.save(); rerender(null, '#trvDream'); A.toast('Added to your dream list'); };
  A.act.trvDelDream = function (el) { var d = el.getAttribute('data-d'), s = ts(); s.dreams.hidden[d] = 1; A.save(); A.render(); A.vtUndo('Removed ' + d + '.', function () { delete ts().dreams.hidden[d]; A.save(); A.render(); }); };
  A.act.trvPlanDream = function (el) { form(null, el.getAttribute('data-d')); };

  // ---------- add / edit a trip ----------
  function form(key, place) {
    var t = key ? allTrips().filter(function (x) { return x.key === key; })[0] : null, r = t ? t.r : { place: place || '', start: '', end: '', art: 'sea', budget: '' };
    var y = A.P.year, sIso = t && t.s ? C.iso(t.s) : '', eIso = t && t.e ? C.iso(t.e) : '';
    A.modal('<h2 class="vbx-m-h">' + (t ? T('Edit trip') : T('Plan a trip')) + '</h2><p class="muted">' + (t ? 'Change anything. Your ticks, notes and photos stay.' : 'Rough is fine. You can change it all later.') + '</p>' +
      '<div class="trv-form">' +
      '<label class="trv-f trv-f-wide"><span>Where to?</span><input id="trvF-place" value="' + esc(r.place) + '" placeholder="Lisbon, the coast, Grandma\'s" autocomplete="off"></label>' +
      '<label class="trv-f"><span>Leaving</span><input id="trvF-s" type="date" value="' + sIso + '"></label>' +
      '<label class="trv-f"><span>Coming home</span><input id="trvF-e" type="date" value="' + eIso + '"></label>' +
      '<label class="trv-f"><span>Budget (optional)</span><input id="trvF-b" type="number" min="0" inputmode="numeric" value="' + (r.budget || '') + '" placeholder="0"></label>' +
      (t ? '' : '<label class="trv-f"><span>Packing list</span><select id="trvF-kit"><option value="">Start empty</option>' + Object.keys(KITS).map(function (x) { return '<option value="' + x + '">' + KITNAMES[x] + '</option>'; }).join('') + '</select></label>') +
      '</div><p class="mini-h">Picture</p><div class="trv-arts" role="radiogroup" aria-label="Picture">' + ARTS.map(function (a) {
        return '<button type="button" role="radio" aria-checked="' + (r.art === a) + '" class="vbx-scene' + (r.art === a ? ' on' : '') + '" data-act="trvPickArt" data-art="' + a + '">' + Art.scene(a) + '<span>' + a + '</span></button>';
      }).join('') + '</div>' +
      '<div class="btn-row trv-form-acts"><button type="button" class="btn btn-soft" data-act="trvSave" data-key="' + esc(key || '') + '">' + I('check') + (t ? 'Save changes' : 'Add trip') + '</button>' +
      (t ? '<button type="button" class="btn btn-quiet trv-del" data-act="trvDelTrip" data-key="' + esc(key) + '">Delete this trip</button>' : '') + '</div>');
    var m = document.querySelector('#modal .modal-card'); if (m) { m.classList.add('vbx-modal', 'trv-modal'); m.setAttribute('data-art', r.art || 'sea'); }
  }
  A.act.trvNew = function () { form(null); };
  A.act.trvEdit = function (el) { form(el.getAttribute('data-key')); };
  A.act.trvPickArt = function (el) {
    var m = el.closest('.modal-card'); m.setAttribute('data-art', el.getAttribute('data-art'));
    m.querySelectorAll('.trv-arts .vbx-scene').forEach(function (b) { var o = b === el; b.classList.toggle('on', o); b.setAttribute('aria-checked', o); });
  };
  A.act.trvSave = function (el) {
    var m = el.closest('.modal-card'), key = el.getAttribute('data-key'), v = function (id) { var x = m.querySelector('#' + id); return x ? x.value.trim() : ''; };
    var place = v('trvF-place'); if (!place) { m.querySelector('#trvF-place').focus(); A.toast('Where are you going? Type a place first.'); return; }
    var s = v('trvF-s'), e = v('trvF-e'); if (s && e && e < s) { var x = s; s = e; e = x; }
    if (!s && e) { s = e; }
    var data = { place: place, start: s, end: e || s, art: m.getAttribute('data-art') || 'sea', budget: +v('trvF-b') || 0 };
    var st = ts();
    if (key) { var r = own(key); Object.keys(data).forEach(function (f) { r[f] = data[f]; }); }
    else {
      key = 'u' + Date.now().toString(36);
      var nr = rec(data), kit = v('trvF-kit'); if (kit) nr.packing = KITS[kit].map(function (x) { return { t: x, c: catOf(x), done: 0, u: 1 }; });
      st.trips[key] = nr; st.added.push(key);
      var dh = st.dreams; if ((A.P.mod.travel.dreams || []).concat(dh.added).indexOf(place) >= 0) dh.hidden[place] = 1;
    }
    A.save(); scrollTo = key; A.act.closeModal(); A.toast(el.textContent.indexOf('Add') >= 0 ? 'Trip added. The countdown has started.' : 'Trip saved');
  };
  A.act.trvDelTrip = function (el) {
    var key = el.getAttribute('data-key'), st = ts(), t = allTrips().filter(function (x) { return x.key === key; })[0]; if (!t) return;
    st.hidden[key] = 1; A.save(); A.act.closeModal();
    A.vtUndo('Deleted ' + t.place + '.', function () { delete ts().hidden[key]; A.save(); A.render(); }, function () {
      var s2 = ts(); if (!s2.hidden[key]) return;
      (t.r.photos || []).forEach(function (id) { PK().del(id); });
      if (s2.added.indexOf(key) >= 0) { s2.added = s2.added.filter(function (k) { return k !== key; }); delete s2.trips[key]; delete s2.hidden[key]; }
      A.save();
    });
  };

  // ---------- Maya's demo: a trip she has been on, and a half-packed bag ----------
  A.seedDemoFor('travel', function (P, St) {
    var s = ts(), tr = allTrips();
    tr.forEach(function (t) {
      if (/lisbon/i.test(t.place)) { var r = own(t.key); r.packing.forEach(function (p, n) { if (n % 2 === 0 || /passport/i.test(p.t)) p.done = 1; }); }
      if (/copenhagen/i.test(t.place)) { var r2 = own(t.key); r2.rating = 5; r2.packing.forEach(function (p) { p.done = 1; }); }
    });
    St.save();
  });
})();
