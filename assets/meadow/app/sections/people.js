/* People and dates (screen id: people). Countdowns to the dates that matter, gift ideas for each person,
   and gentle nudges for the people you want to see more. Saved in the browser under "lifePeople".
   Starting content: top-level dates and modules.people (see_more, gifts). Dates you add here also show on Today and Year,
   because the section keeps the planner's date list (P.dates) in step with what you edit. */
(function () {
  var esc = C.esc, I = Icons.get, A = App;
  function st() { return C.store; }
  var T = A.T;
  var openGifts = {}, armed = {}, kindSel = 'birthday';

  function theme() { return A.P.theme; }
  function uid(p) { return p + Math.random().toString(36).slice(2, 8); }
  var CAD = [[7, 'every week'], [14, 'every two weeks'], [30, 'every month'], [90, 'every few months']];

  // ---------- state ----------
  // lifePeople: { v, people:[{id,name,tone,see,every,seen,gifts:[{id,t,got}]}], dates:[{id,date,title,kind,who}], cfg:{key:1} }
  function S(P) {
    P = P || A.P;
    if (!P._cfgDates) P._cfgDates = P.dates.slice();
    var s = st().obj('lifePeople'), pc = P.mod.people || {};
    if (!s.v) { s.v = 1; s.people = []; s.dates = []; s.cfg = {}; s.fresh = 1; }
    function person(name) {
      var n = String(name).trim(), low = n.toLowerCase();
      for (var i = 0; i < s.people.length; i++) if (s.people[i].name.toLowerCase() === low) return s.people[i];
      var p = { id: uid('p'), name: n, tone: C.COLORS[s.people.length % 6], see: false, every: 30, seen: null, gifts: [] };
      s.people.push(p); return p;
    }
    P._cfgDates.forEach(function (d) {
      var k = 'date:' + d.date + '|' + d.title; if (s.cfg[k]) return; s.cfg[k] = 1;
      var x = { id: uid('d'), date: d.date, title: d.title, kind: d.kind || 'event', who: null }, m = /^(.+?)['’]s birthday$/i.exec(d.title || '');
      if ((d.kind === 'birthday' || m) && m) { x.kind = 'birthday'; x.who = person(m[1]).id; }
      s.dates.push(x);
    });
    var oldSeen = st().state.seen || {};
    (pc.see_more || []).forEach(function (o, i) {
      var name = typeof o === 'string' ? o : o && o.name; if (!name) return;
      var k = 'see:' + name; if (s.cfg[k]) return; s.cfg[k] = 1;
      var p = person(name); p.see = true; if (o.every) p.every = +o.every || 30;
      if (s.fresh && oldSeen[i]) p.seen = oldSeen[i];
    });
    Object.keys(pc.gifts || {}).forEach(function (name) {
      (pc.gifts[name] || []).forEach(function (t) { var k = 'gift:' + name + ':' + t; if (s.cfg[k]) return; s.cfg[k] = 1; person(name).gifts.push({ id: uid('g'), t: t, got: false }); });
    });
    delete s.fresh;
    // keep the planner's own list in step, so Today's "Coming up" and Year at a glance see your edits
    P.dates.length = 0;
    s.dates.forEach(function (d) { if (d.date && d.title) P.dates.push({ date: d.date, title: d.title, kind: d.kind }); });
    return s;
  }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function bdayOf(s, p) { for (var i = 0; i < s.dates.length; i++) if (s.dates[i].who === p.id && s.dates[i].kind === 'birthday') return s.dates[i]; return null; }
  function upcoming(s) {
    var td = C.today();
    return s.dates.map(function (d) { var nd = C.nextDate(d.date, td); return { d: d, nd: nd, n: C.diffDays(td, nd) }; })
      .filter(function (x) { return x.n >= 0 && !isNaN(x.n); }).sort(function (a, b) { return a.n - b.n; });
  }
  function since(p) { return p.seen ? C.diffDays(C.parse(p.seen), C.today()) : null; }
  function nudge(p) {
    var n = since(p), w = p.every || 30;
    if (n == null) return { cls: 'due', txt: 'Not logged yet. When did you last see them?', f: 0 };
    var f = Math.max(0, 1 - n / w), ago = n === 0 ? 'today' : n === 1 ? 'yesterday' : n < 14 ? n + ' days ago' : Math.round(n / 7) + ' weeks ago';
    if (n === 0) return { cls: 'fresh', txt: 'Saw them today. Lovely.', f: 1 };
    if (n < w * .6) return { cls: 'fresh', txt: 'Saw them ' + ago + '.', f: f };
    if (n < w) return { cls: 'soon', txt: 'Saw them ' + ago + '. Maybe plan the next one?', f: f };
    return { cls: 'due', txt: 'It has been ' + ago.replace(' ago', '') + '. A quick call or a coffee?', f: 0 };
  }
  function kindWord(k) { return k === 'birthday' ? 'Birthday' : k === 'anniversary' ? 'Anniversary' : 'A day to remember'; }

  // ---------- art ----------
  function heroArt() {
    var th = theme();
    if (th === 'summit') return '<svg class="pp-art" viewBox="0 0 220 170" aria-hidden="true">' +
      '<path d="M0 150 Q60 120 110 136 T220 128 V170 H0Z" fill="#2B4A3C"/><path d="M0 160 Q70 140 130 152 T220 148 V170 H0Z" fill="#203A30"/>' +
      '<path d="M18 150 L30 112 L42 150Z M34 152 L48 100 L62 152Z" fill="#1E3A2F"/><path d="M176 146 L190 104 L204 146Z" fill="#1E3A2F"/>' +
      '<rect x="104" y="40" width="9" height="118" rx="2" fill="#7A5A3C"/>' +
      '<path class="pp-sign" d="M72 48 H160 L174 62 L160 76 H72Z" fill="#A8794F" stroke="#6E4E30" stroke-width="2"/>' +
      '<path d="M128 84 H58 L46 96 L58 108 H128Z" fill="#94683F" stroke="#6E4E30" stroke-width="2"/>' +
      '<g class="pp-lamp"><path d="M150 94 v8" stroke="#8FA1B3" stroke-width="2"/><rect x="144" y="102" width="12" height="16" rx="2" fill="#F0964A"/><circle cx="150" cy="110" r="16" fill="rgba(240,150,74,.25)"/></g>' +
      '<circle cx="190" cy="26" r="2" fill="#EDE4D1"/><circle cx="30" cy="34" r="1.4" fill="#EDE4D1"/><circle cx="64" cy="18" r="1.2" fill="#EDE4D1"/></svg>';
    if (th === 'blush') return '<svg class="pp-art" viewBox="0 0 220 170" aria-hidden="true">' +
      '<g transform="rotate(-6 110 90)"><rect x="30" y="40" width="160" height="104" rx="4" fill="#FFF8F2" stroke="#5E1A2C" stroke-width="1.6"/>' +
      '<path d="M30 44 L110 104 L190 44" fill="none" stroke="#5E1A2C" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M30 140 L90 92 M190 140 L130 92" stroke="#5E1A2C" stroke-width="1" opacity=".5"/>' +
      '<circle class="pp-seal" cx="110" cy="104" r="17" fill="#8E2F4C"/><circle cx="110" cy="104" r="11" fill="none" stroke="#F6D3D9" stroke-width="1" opacity=".7"/>' +
      '<path d="M110 111 C102 105 102 98 106 96 C108 95 110 97 110 99 C110 97 112 95 114 96 C118 98 118 105 110 111Z" fill="#F6D3D9" opacity=".85"/></g>' +
      '<g class="pp-sprig" stroke="#6B8A5E" stroke-width="1.4" fill="none" stroke-linecap="round"><path d="M176 150 Q186 120 204 98"/><path d="M184 128 q8 -2 10 -10 M190 116 q-8 -2 -8 -10 M196 108 q8 0 10 -8"/></g>' +
      '<g fill="#E7A1B3"><circle cx="204" cy="96" r="5"/><circle cx="198" cy="92" r="4"/><circle cx="208" cy="90" r="4"/></g></svg>';
    return '<svg class="pp-art" viewBox="0 0 220 170" aria-hidden="true">' +
      '<ellipse cx="110" cy="160" rx="110" ry="18" fill="#BFDDB2"/>' +
      '<g class="pp-balloons"><path d="M150 96 Q146 60 160 40 M150 96 Q170 66 186 52" stroke="#8C9B90" stroke-width="1.2" fill="none"/>' +
      '<ellipse cx="160" cy="30" rx="15" ry="18" fill="#F29EB2"/><ellipse cx="188" cy="44" rx="13" ry="16" fill="#B9A3E6"/><path d="M154 22 q4 -6 10 -4" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/></g>' +
      '<rect x="62" y="88" width="86" height="64" rx="6" fill="#8DB8E6"/><rect x="56" y="76" width="98" height="18" rx="5" fill="#A8CBEE"/>' +
      '<rect x="99" y="76" width="12" height="76" fill="#F2C46A"/><path d="M105 76 C86 54 72 70 96 76 M105 76 C124 54 138 70 114 76" fill="#F2C46A" stroke="#D9A64C" stroke-width="1.5"/>' +
      '<g fill="#F29EB2"><circle cx="34" cy="148" r="4"/><circle cx="186" cy="150" r="4"/></g><g fill="#F2C46A"><circle cx="34" cy="148" r="1.6"/><circle cx="186" cy="150" r="1.6"/></g>' +
      '<path d="M34 152 v8 M186 154 v6" stroke="#6FA067" stroke-width="1.6"/></svg>';
  }
  function avatar(p) {
    var nd = nudge(p), r = 25, c = 2 * Math.PI * r;
    var ring = p.see ? '<svg class="pp-ring" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="' + r + '" class="pp-ring-bg"/><circle cx="30" cy="30" r="' + r + '" class="pp-ring-fg ' + nd.cls + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - nd.f)).toFixed(1) + '" transform="rotate(-90 30 30)"/></svg>' : '';
    return '<span class="pp-av tone-' + p.tone + '">' + ring + '<b>' + esc((p.name.trim()[0] || '?').toUpperCase()) + '</b></span>';
  }

  // ---------- pieces ----------
  function hero(s) {
    var up = upcoming(s);
    if (!up.length) return '<div class="pp-hero empty"><div class="pp-hero-t"><p class="pp-kicker">Next up</p><h2 class="pp-big">Nothing yet</h2><p class="pp-sub">Add a birthday or an anniversary and the countdown starts here.</p><button class="btn btn-on" data-act="ppDate" data-id="">' + I('plus') + 'Add a date</button></div>' + heroArt() + '</div>';
    var x = up[0], who = x.d.who ? byId(s.people, x.d.who) : null, gifts = who ? who.gifts.filter(function (g) { return !g.got; }).length : 0;
    var more = up.slice(1, 3).map(function (y) { return '<li><b>' + (y.n === 0 ? 'Today' : y.n) + '</b>' + (y.n ? '<i>' + (y.n === 1 ? 'day' : 'days') + '</i>' : '') + '<span>' + esc(y.d.title) + '</span></li>'; }).join('');
    return '<div class="pp-hero"><div class="pp-hero-t"><p class="pp-kicker">Next up · ' + C.nice(x.nd) + '</p>' +
      '<p class="pp-count"><b>' + (x.n === 0 ? 'Today' : x.n) + '</b>' + (x.n ? '<span>' + (x.n === 1 ? 'day to go' : 'days to go') + '</span>' : '') + '</p>' +
      '<h2 class="pp-big">' + esc(x.d.title) + '</h2>' +
      '<p class="pp-sub">' + (who ? (gifts ? gifts + ' gift idea' + (gifts > 1 ? 's' : '') + ' saved for ' + esc(who.name) + '.' : 'No gift ideas for ' + esc(who.name) + ' yet.') + ' <button class="pp-link" data-act="ppGifts" data-id="' + who.id + '" data-scroll="1">' + (gifts ? 'See them' : 'Add one') + '</button>' : x.n <= 7 ? 'Coming up this week.' : 'Plenty of time to plan something.') + '</p>' +
      (more ? '<ul class="pp-more" aria-label="After that">' + more + '</ul>' : '') + '</div>' + heroArt() + '</div>';
  }
  function datesCard(s) {
    var up = upcoming(s);
    var list = up.map(function (x) {
      var soon = x.n <= 30;
      return '<li><button class="pp-date soon-' + x.d.kind + '" data-act="ppDate" data-id="' + x.d.id + '" aria-label="Edit ' + esc(x.d.title) + '">' +
        '<span class="leafcal"><b>' + x.nd.getDate() + '</b><i>' + C.MON[x.nd.getMonth()] + '</i></span>' +
        '<span class="pp-dt"><span>' + esc(x.d.title) + '</span><small>' + kindWord(x.d.kind) + (/^\d{2}-\d{2}$/.test(x.d.date) ? ', every year' : '') + '</small></span>' +
        '<span class="pp-in' + (soon ? ' soon' : '') + '">' + (x.n === 0 ? 'today' : x.n === 1 ? 'tomorrow' : x.n + ' days') + '</span></button></li>';
    }).join('');
    return (list ? '<ul class="pp-dates">' + list + '</ul>' : '<div class="pp-empty">' + A.empty('Birthdays, anniversaries, a race day. Add the dates you never want to miss.') + '</div>') +
      '<button class="btn btn-soft pp-add" data-act="ppDate" data-id="">' + I('plus') + 'Add a date</button>';
  }
  function catchUp(s) {
    var list = s.people.filter(function (p) { return p.see; }).sort(function (a, b) { var x = since(a), y = since(b); return (y == null ? 9999 : y / (b.every || 30)) - (x == null ? 9999 : x / (a.every || 30)); });
    if (!list.length) return '<div class="pp-empty">' + A.empty('Who would you like to see more this year? Add them and tick "see more".') + '</div><button class="btn btn-soft pp-add" data-act="ppPerson" data-id="">' + I('plus') + 'Add a person</button>';
    return '<ul class="pp-catch">' + list.map(function (p) {
      var nd = nudge(p), today = since(p) === 0;
      return '<li class="pp-c ' + nd.cls + '">' + avatar(p) + '<span class="pp-ct"><b>' + esc(p.name) + '</b><small>' + nd.txt + '</small><em>Aim: ' + (CAD.filter(function (c) { return c[0] === p.every; })[0] || [0, 'every ' + p.every + ' days'])[1] + '</em></span>' +
        '<button class="btn ' + (today ? 'btn-on' : 'btn-soft') + ' pp-saw" data-act="ppSaw" data-id="' + p.id + '" aria-pressed="' + today + '">' + I(today ? 'check' : 'heart') + (today ? 'Seen today' : 'Saw them today') + '</button></li>';
    }).join('') + '</ul>';
  }
  function peopleCard(s) {
    var cards = s.people.map(function (p) {
      var b = bdayOf(s, p), nb = b ? C.diffDays(C.today(), C.nextDate(b.date)) : null, open = openGifts[p.id], left = p.gifts.filter(function (g) { return !g.got; }).length;
      var gifts = open ? '<div class="pp-gifts" id="ppg-' + p.id + '"><ul>' + p.gifts.map(function (g) {
        return '<li><button class="ms' + (g.got ? ' on' : '') + '" data-act="ppGift" data-id="' + p.id + '" data-g="' + g.id + '" aria-pressed="' + g.got + '">' + A.check(g.got) + '<span>' + esc(g.t) + '</span></button><button class="icon-btn pp-x" data-act="ppGiftDel" data-id="' + p.id + '" data-g="' + g.id + '" aria-label="Remove ' + esc(g.t) + '">' + I('close') + '</button></li>';
      }).join('') + '</ul><input id="ppgi-' + p.id + '" placeholder="A gift idea, then Enter" data-enter="ppGiftAdd" data-id="' + p.id + '" aria-label="New gift idea for ' + esc(p.name) + '"></div>' : '';
      return '<article class="pp-card tone-' + p.tone + (open ? ' open' : '') + '">' +
        '<div class="pp-top">' + avatar(p) + '<div class="pp-who"><h3>' + esc(p.name) + '</h3><small>' + (b ? 'Birthday ' + C.short(C.nextDate(b.date)) + ' · ' + (nb === 0 ? 'today' : 'in ' + nb + ' days') : 'No birthday saved') + '</small></div>' +
        '<button class="icon-btn pp-edit" data-act="ppPerson" data-id="' + p.id + '" aria-label="Edit ' + esc(p.name) + '">' + I('pen') + '</button></div>' +
        '<button class="pp-gbtn" data-act="ppGifts" data-id="' + p.id + '" aria-expanded="' + !!open + '"><span class="pp-gic" aria-hidden="true">' + giftIcon() + '</span>' + (p.gifts.length ? left + ' gift idea' + (left === 1 ? '' : 's') + (p.gifts.length - left ? ', ' + (p.gifts.length - left) + ' sorted' : '') : 'Add gift ideas') + '<span class="pp-chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></span></button>' +
        gifts + '</article>';
    }).join('');
    return '<div class="pp-grid">' + cards + '<button class="pp-card pp-new" data-act="ppPerson" data-id=""><span class="pp-newart" aria-hidden="true">' + I('plus') + '</span><b>' + (s.people.length ? 'Add someone' : 'Add your first person') + '</b><small>Their birthday, gift ideas, and how often you would like to see them.</small></button></div>';
  }
  function giftIcon() { return '<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="10" rx="1.5"/><rect x="3" y="7" width="18" height="4" rx="1"/><path d="M12 7v13M12 7C10 3 6.5 4.5 8.5 7M12 7c2-4 5.5-2.5 3.5 0"/></svg>'; }

  // ---------- screen ----------
  A.screen('people', { nav: 'People', title: 'People and dates', icon: 'people', group: 'life', rank: 3, when: function (P) { S(P); return !!P.mod.people || P.dates.length > 0; }, render: function (P) {
    var s = S(P);
    return A.page({ title: T('Your people'), sub: 'Count down to the days that matter, keep gift ideas in one place, and notice when it is time to see someone.', hero: hero(s), cards: [
      { title: T('Dates to remember'), span: 5, leaf: 'L', cls: 'pp-dates-card', body: datesCard(s) },
      { title: T('See more of'), span: 7, leaf: 'R', cls: 'pp-catch-card', aside: '<span class="pp-aside">Rings fade as time passes</span>', body: catchUp(s) },
      { title: T('People and gift ideas'), span: 12, leaf: 'R', cls: 'pp-people-card', body: peopleCard(s) }] });
  } });

  // ---------- actions ----------
  function done(msg) { A.save(); S(); A.render(); if (msg) A.toast(msg); }
  A.act.ppSaw = function (el) {
    var s = S(), p = byId(s.people, el.getAttribute('data-id')); if (!p) return;
    var was = p.seen; p.seen = p.seen === C.todayIso() ? p._prev || null : C.todayIso(); if (p.seen === C.todayIso()) p._prev = was;
    done();
    if (p.seen === C.todayIso()) { var b = document.querySelector('[data-act="ppSaw"][data-id="' + p.id + '"]'); if (b) A.sparkle(b, true); A.toast('Logged. Time with ' + p.name + ' counts.'); }
  };
  A.act.ppGifts = function (el) {
    var id = el.getAttribute('data-id'); openGifts[id] = !openGifts[id] || el.hasAttribute('data-scroll'); A.render();
    var box = document.getElementById('ppg-' + id);
    if (box) { if (el.hasAttribute('data-scroll')) box.scrollIntoView({ behavior: 'smooth', block: 'center' }); var i = document.getElementById('ppgi-' + id); if (i && !el.hasAttribute('data-scroll')) i.focus({ preventScroll: true }); }
  };
  A.act.ppGift = function (el) {
    var p = byId(S().people, el.getAttribute('data-id')), g = p && byId(p.gifts, el.getAttribute('data-g')); if (!g) return;
    g.got = !g.got; A.save(); el.classList.toggle('on', g.got); el.querySelector('.tick').classList.toggle('on', g.got); el.setAttribute('aria-pressed', g.got);
    if (g.got) { A.sparkle(el.querySelector('.tick'), false); A.toast('Sorted. One less thing to think about.'); }
  };
  A.act.ppGiftAdd = function (el) {
    var id = el.getAttribute('data-id'), p = byId(S().people, id), inp = document.getElementById('ppgi-' + id), t = inp && inp.value.trim(); if (!p || !t) return;
    p.gifts.push({ id: uid('g'), t: t, got: false }); openGifts[id] = true; done();
    var n = document.getElementById('ppgi-' + id); if (n) n.focus({ preventScroll: true });
  };
  A.act.ppGiftDel = function (el) {
    var p = byId(S().people, el.getAttribute('data-id')); if (!p) return;
    p.gifts = p.gifts.filter(function (g) { return g.id !== el.getAttribute('data-g'); }); done();
  };

  function dayMonthFields(val) {
    var md = val ? (/^\d{2}-\d{2}$/.test(val) ? val : val.slice(5)) : '', m = md ? +md.slice(0, 2) : 0, d = md ? +md.slice(3) : 0, days = '<option value="">Day</option>', mons = '<option value="">Month</option>';
    for (var i = 1; i <= 31; i++) days += '<option value="' + i + '"' + (i === d ? ' selected' : '') + '>' + i + '</option>';
    C.MONTHS.forEach(function (n, i) { mons += '<option value="' + (i + 1) + '"' + (i + 1 === m ? ' selected' : '') + '>' + n + '</option>'; });
    return '<span class="pp-dm"><select id="pp-day" aria-label="Day">' + days + '</select><select id="pp-mon" aria-label="Month">' + mons + '</select></span>';
  }
  function readMD() { var d = +document.getElementById('pp-day').value, m = +document.getElementById('pp-mon').value; return d && m ? C.pad(m) + '-' + C.pad(Math.min(d, new Date(2028, m, 0).getDate())) : ''; }

  // add or edit a date
  A.act.ppDate = function (el) {
    var s = S(), id = el.getAttribute('data-id'), d = id ? byId(s.dates, id) : null; armed = {};
    kindSel = d ? d.kind : 'birthday';
    var once = d && !/^\d{2}-\d{2}$/.test(d.date);
    A.modal('<div class="pp-modal"><h2 class="ct">' + (d ? 'Edit date' : 'A date to remember') + '</h2>' +
      '<label class="pp-field"><span>What is it?</span><input id="pp-title" value="' + esc(d ? d.title : '') + '" placeholder="Mum\'s birthday" data-enter="ppDateSave" data-id="' + (id || '') + '"></label>' +
      '<div class="pp-field"><span>Kind</span><div class="seg pp-seg" role="radiogroup" aria-label="Kind">' + ['birthday', 'anniversary', 'event'].map(function (k) { return '<button class="' + (k === kindSel ? 'on' : '') + '" role="radio" aria-checked="' + (k === kindSel) + '" data-act="ppKind" data-v="' + k + '">' + (k === 'event' ? 'Other' : k[0].toUpperCase() + k.slice(1)) + '</button>'; }).join('') + '</div></div>' +
      '<div class="pp-field"><span>When</span>' + dayMonthFields(d && d.date) + '</div>' +
      '<label class="pp-check"><input type="checkbox" id="pp-once"' + (once ? ' checked' : '') + '> Just once, in ' + (once ? d.date.slice(0, 4) : A.P.year) + ' (not every year)</label>' +
      '<div class="pp-mbtns"><button class="btn btn-on" data-act="ppDateSave" data-id="' + (id || '') + '">' + (d ? 'Save' : 'Add date') + '</button>' + (d ? '<button class="btn btn-quiet pp-del" data-act="ppDateDel" data-id="' + id + '">Delete</button>' : '') + '</div></div>');
  };
  A.act.ppKind = function (el) { kindSel = el.getAttribute('data-v'); el.parentNode.querySelectorAll('button').forEach(function (b) { var o = b === el; b.classList.toggle('on', o); b.setAttribute('aria-checked', o); }); };
  A.act.ppDateSave = function (el) {
    var s = S(), id = el.getAttribute('data-id'), t = document.getElementById('pp-title').value.trim(), md = readMD();
    if (!t) { document.getElementById('pp-title').focus(); return; }
    if (!md) { document.getElementById('pp-day').focus(); A.toast('Pick a day and a month'); return; }
    var old = id ? byId(s.dates, id) : null, yr = old && !/^\d{2}-\d{2}$/.test(old.date) ? old.date.slice(0, 4) : A.P.year;
    var date = document.getElementById('pp-once').checked ? yr + '-' + md : md, d = old;
    if (!d) { d = { id: uid('d'), who: null }; s.dates.push(d); }
    d.title = t; d.date = date; d.kind = kindSel;
    var m = /^(.+?)['’]s birthday$/i.exec(t);
    if (kindSel === 'birthday' && m && !d.who) { var p = s.people.filter(function (x) { return x.name.toLowerCase() === m[1].toLowerCase(); })[0]; if (p) d.who = p.id; }
    A.save(); S(); A.act.closeModal(); A.toast(id ? 'Date updated' : 'Added. It will show on Today when it gets close.');
  };
  A.act.ppDateDel = function (el) {
    var id = el.getAttribute('data-id');
    if (!armed[id]) { armed[id] = 1; el.textContent = 'Tap again to delete'; el.classList.add('armed'); return; }
    var s = S(); s.dates = s.dates.filter(function (d) { return d.id !== id; }); A.save(); S(); A.act.closeModal();
  };

  // add or edit a person
  A.act.ppPerson = function (el) {
    var s = S(), id = el.getAttribute('data-id'), p = id ? byId(s.people, id) : null, b = p ? bdayOf(s, p) : null, every = p ? p.every : 30; armed = {};
    A.modal('<div class="pp-modal"><h2 class="ct">' + (p ? esc(p.name) : 'Someone who matters') + '</h2>' +
      '<label class="pp-field"><span>Name</span><input id="pp-name" value="' + esc(p ? p.name : '') + '" placeholder="Grandma" data-enter="ppPersonSave" data-id="' + (id || '') + '"></label>' +
      '<div class="pp-field"><span>Birthday (optional)</span>' + dayMonthFields(b && b.date) + '</div>' +
      '<label class="pp-check"><input type="checkbox" id="pp-see"' + (!p || p.see ? ' checked' : '') + '> I want to see them more</label>' +
      '<div class="pp-field"><span>Nudge me if it has been longer than</span><div class="seg pp-seg" role="radiogroup" aria-label="How often">' + CAD.map(function (c) { return '<button class="' + (c[0] === every ? 'on' : '') + '" role="radio" aria-checked="' + (c[0] === every) + '" data-act="ppEvery" data-v="' + c[0] + '">' + ['a week', '2 weeks', 'a month', '3 months'][CAD.indexOf(c)] + '</button>'; }).join('') + '</div></div>' +
      (p ? '<div class="pp-field"><span>Last time you saw them</span><input type="date" id="pp-seen" value="' + (p.seen || '') + '" max="' + C.todayIso() + '"></div>' : '') +
      '<div class="pp-mbtns"><button class="btn btn-on" data-act="ppPersonSave" data-id="' + (id || '') + '">' + (p ? 'Save' : 'Add') + '</button>' + (p ? '<button class="btn btn-quiet pp-del" data-act="ppPersonDel" data-id="' + id + '">Remove ' + esc(p.name) + '</button>' : '') + '</div></div>');
  };
  A.act.ppEvery = function (el) { el.parentNode.querySelectorAll('button').forEach(function (b) { var o = b === el; b.classList.toggle('on', o); b.setAttribute('aria-checked', o); }); };
  A.act.ppPersonSave = function (el) {
    var s = S(), id = el.getAttribute('data-id'), name = document.getElementById('pp-name').value.trim(), md = readMD();
    if (!name) { document.getElementById('pp-name').focus(); return; }
    var p = id ? byId(s.people, id) : null, ev = document.querySelector('.pp-seg button.on[data-act="ppEvery"]');
    if (!p) { p = { id: uid('p'), name: name, tone: C.COLORS[s.people.length % 6], see: false, every: 30, seen: null, gifts: [] }; s.people.push(p); }
    var b = bdayOf(s, p);
    if (b && b.title.toLowerCase() === (p.name + '\'s birthday').toLowerCase()) b.title = name + '\'s birthday';
    p.name = name; p.see = document.getElementById('pp-see').checked; p.every = ev ? +ev.getAttribute('data-v') : 30;
    var se = document.getElementById('pp-seen'); if (se) p.seen = se.value || null;
    if (md && b) b.date = md;
    else if (md) s.dates.push({ id: uid('d'), date: md, title: name + '\'s birthday', kind: 'birthday', who: p.id });
    else if (b) s.dates = s.dates.filter(function (d) { return d !== b; });
    A.save(); S(); A.act.closeModal(); A.toast(id ? 'Saved' : name + ' added');
  };
  A.act.ppPersonDel = function (el) {
    var id = el.getAttribute('data-id');
    if (!armed[id]) { armed[id] = 1; el.textContent = 'Tap again to remove'; el.classList.add('armed'); return; }
    var s = S(); s.people = s.people.filter(function (p) { return p.id !== id; }); s.dates = s.dates.filter(function (d) { return d.who !== id; });
    A.save(); S(); A.act.closeModal();
  };

  // Maya's demo: when she last saw people, and a few gift ideas already sorted
  A.seedDemoFor('people', function (P, St, t) {
    var s = S(P), ago = { 'my sister': 3, 'grandma': 26, 'the old crew from uni': 64, 'neighbours upstairs': 12 }, every = { 'my sister': 14, 'grandma': 30, 'the old crew from uni': 60, 'neighbours upstairs': 30 };
    s.people.forEach(function (p) {
      var k = p.name.toLowerCase();
      if (ago[k] != null) p.seen = C.iso(C.addDays(t, -ago[k]));
      if (every[k]) p.every = every[k];
    });
    s.people.forEach(function (p) { if (p.gifts.length > 2) p.gifts[0].got = true; });
  });
})();
