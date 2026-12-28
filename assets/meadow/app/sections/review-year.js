/* Year in review (screen id: review-year). A calm, story-like recap: big numbers, how it felt, habits, goals, places and pages,
   month highlights, days to remember and a note to next year. "Play your year" shows it as full-screen story cards.
   Helpers: year-kit.js (App.TY). Storage: ty_review = { w0, w1, w2, note }, ty_moments = [{ t }]. */
(function () {
  var esc = C.esc, I = Icons.get, A = App, TY = A.TY;

  function rv() { return TY.st().obj('ty_review'); }
  function slide(key, n, total, title, body, cls) {
    var th = TY.theme();
    var tag = th === 'summit' ? '<p class="ry-tag">' + C.pad(n) + ' / ' + C.pad(total) + ' · ' + esc(title.toUpperCase()) + '</p>' : th === 'blush' ? '<p class="ry-tag">' + esc(title.toLowerCase()) + '</p>' : '<p class="ry-tag">' + esc(title) + '</p>';
    return '<section class="ry-slide ry-' + key + ' ' + (cls || '') + '" data-reveal data-n="' + n + '">' + tag + body + '</section>';
  }

  function build(P) {
    var y = P.year, R = TY.scan(P), ys = A.yearStatus(), th = TY.theme(), st = TY.st(), mo = st.obj('months'), td = C.today(), out = [];
    var name = P.name && P.name !== 'friend' ? P.name + '\'s ' : 'Your ';
    var preview = !ys.after;
    // 1 cover
    var lastM = ys.before ? 0 : ys.after ? 11 : td.getMonth();
    out.push(['cover', 'Cover', '<div class="ry-cover-art" aria-hidden="true">' + TY.art(lastM, th === 'blush' ? 'scene' : 'wide') + '</div><div class="ry-cover-txt"><h2 class="ry-title">' + esc(name) + y + '</h2>' +
      (P.word ? '<p class="ry-word"><span>' + (th === 'summit' ? 'Word of the year' : 'your word') + '</span>' + esc(P.word) + '</p>' : '') +
      '<p class="ry-lead">' + (ys.before ? 'Your year hasn\'t started yet. This page fills itself in as you go.' : ys.after ? 'Everything you lived in ' + y + ', gathered in one place.' : 'A preview, ' + ys.n + ' days in. It keeps filling itself in until 31 December.') + '</p>' +
      '<button class="btn btn-on ry-play" data-act="ryPlay">' + I('spark') + 'Play your year</button></div>']);
    // 2 numbers
    var big = [[R.logged, 'days you showed up'], [R.journal, TY.plural(R.journal, 'page') + ' written'], [R.great, 'great ' + TY.plural(R.great, 'day')], [R.grat, 'good things noticed']].filter(function (b, i) { return i < 2 || b[0]; });
    out.push(['numbers', 'In numbers', '<h2 class="ry-h">' + (R.logged ? 'You showed up for yourself.' : 'Every number here starts at zero.') + '</h2><div class="ry-big">' + big.map(function (b) { return '<p>' + TY.num(b[0]) + '<span>' + b[1] + '</span></p>'; }).join('') + '</div>' +
      (R.logged ? '' : '<p class="ry-empty">Tick a habit or note how today felt on <a href="#/today">Today</a>, and this card starts counting.</p>')]);
    // 3 feel
    var dist = [1, 2, 3, 4, 5].map(function (i) { return R.moodCount[i]; }), dn = dist.reduce(function (a, b) { return a + b; }, 0);
    var bar = dn ? '<div class="ry-dist" aria-label="How many days felt each way">' + dist.map(function (c, i) { return c ? '<span class="m' + (i + 1) + '" style="flex:' + c + '" title="' + A.moodWord[i + 1] + ': ' + c + '"></span>' : ''; }).join('') + '</div><p class="ry-distl">' + [5, 4, 3, 2, 1].map(function (i) { return R.moodCount[i] ? '<span><i class="m' + i + '"></i>' + A.moodWord[i] + ' ' + R.moodCount[i] + '</span>' : ''; }).join('') + '</p>' : '';
    out.push(['feel', 'How it felt', '<h2 class="ry-h">' + (R.bestMonth != null ? C.MONTHS[R.bestMonth] + ' was your brightest month.' : dn ? 'The shape of your year so far.' : 'How did it feel?') + '</h2>' + TY.shape(P, R) + bar + (dn ? '' : '<p class="ry-empty">Pick a face for how each day felt and your year draws its own shape here.</p>')]);
    // 4 habits
    if (P.habits.length) {
      var hs = P.habits.map(function (h, k) { return { h: h, n: R.habit[k], best: h.per === 'day' ? A.bestStreak(h) : 0 }; }).sort(function (a, b) { return b.n - a.n; });
      var mx = Math.max(1, hs[0].n), top = hs[0];
      out.push(['habits', 'Habits', '<h2 class="ry-h">' + (top.n ? esc(top.h.name) + ', <em>' + top.n + ' times</em>.' : 'Your habits are ready when you are.') + '</h2>' +
        '<ul class="ry-hab">' + hs.map(function (x, i) { return '<li class="tone-' + x.h.color + '" style="--w:' + (x.n / mx * 100).toFixed(1) + '%;--i:' + i + '"><span class="h-ic">' + I(x.h.icon) + '</span><span class="ry-hn">' + esc(x.h.name) + (x.best > 2 ? '<small>best streak ' + x.best + ' days</small>' : '') + '</span><span class="ry-hb"><i></i></span><b data-to="' + x.n + '">' + x.n + '</b></li>'; }).join('') + '</ul>']);
    }
    // 5 goals
    if (P.goals.length) {
      var gs = P.goals.map(function (g) { return { g: g, p: A.goalProgress(g) }; }), msD = 0, msA = 0, hit = 0;
      gs.forEach(function (x) { msD += x.p.done; msA += x.p.total; if (x.p.pct >= 1) hit++; });
      out.push(['goal', 'Goals', '<h2 class="ry-h">' + (hit ? hit + ' ' + TY.plural(hit, 'goal') + ' reached, ' : '') + msD + ' of ' + msA + ' milestones ticked.</h2><ul class="ry-goals">' + gs.map(function (x, i) {
        return '<li class="tone-' + x.g.color + (x.p.pct >= 1 ? ' hit' : '') + '" style="--p:' + (x.p.pct * 100).toFixed(1) + '%;--i:' + i + '"><span class="ry-gt">' + esc(x.g.title) + '</span><span class="ry-gb"><i></i></span><b>' + Math.round(x.p.pct * 100) + '%</b></li>';
      }).join('') + '</ul><a class="btn btn-soft" href="#/goals">' + I('goals') + 'Open your goals</a>']);
    }
    // 7 months
    var strip = '';
    for (var m = 1; m <= 12; m++) { var x = mo[m]; if (x && (x.highlight || x.photo || x.art)) strip += '<figure class="ry-pol" style="--tilt:' + [-2.4, 1.6, -1, 2.2][m % 4] + 'deg"><span>' + (x.photo ? '<img src="' + esc(x.photo) + '" alt="">' : x.art && Art.sceneNames.indexOf(x.art) >= 0 ? Art.scene(x.art) : TY.art(m - 1, 'scene')) + '</span><figcaption><small>' + C.MONTHS[m - 1] + '</small>' + esc(x.highlight || '') + '</figcaption></figure>'; }
    if (P.mod.monthly) out.push(['months', 'Month by month', '<h2 class="ry-h">' + (strip ? 'The best bit of each month.' : 'One highlight a month.') + '</h2>' + (strip ? '<div class="ry-strip">' + strip + '</div>' : '<p class="ry-empty">Keep one highlight at the end of each month on the <a href="#/months">Months</a> page and they gather here.</p>')]);
    // 6 places and pages
    var trips = [], books = [];
    if (P.mod.travel && A.trips) try { trips = A.trips().filter(function (t) { return t.s && t.s <= td; }); } catch (e) { }
    if (P.mod.books && A.books) try { books = A.books().filter(function (b) { return b.status === 'done'; }); } catch (e) { }
    if (P.mod.travel || P.mod.books) {
      var SP = ['#C9706B', '#7C9CC4', '#E1B866', '#8DAE85', '#B59BD3', '#E59C82', '#5E7F7A', '#D9A3B4'];
      out.push(['places', 'Places and pages', '<h2 class="ry-h">' + [trips.length ? trips.length + ' ' + TY.plural(trips.length, 'trip') : '', books.length ? books.length + ' ' + TY.plural(books.length, 'book') + ' finished' : ''].filter(Boolean).join(' and ') + (trips.length || books.length ? '.' : 'Somewhere new, something good to read.') + '</h2><div class="ry-pp">' +
        (P.mod.travel ? '<div class="ry-trips">' + (trips.length ? trips.map(function (t) { return '<figure><span>' + Art.scene(t.art) + '</span><figcaption><b>' + esc(t.place) + '</b>' + A.range(t.s, t.e) + '</figcaption></figure>'; }).join('') : '<p class="ry-empty">Trips you take show up here. <a href="#/travel">Plan one</a></p>') + '</div>' : '') +
        (P.mod.books ? '<div class="ry-books">' + (books.length ? '<div class="ry-spines">' + books.map(function (b, i) { return '<span style="--c:' + SP[Math.floor(C.hash(b.title + 'c') * SP.length)] + ';--h:' + (70 + Math.floor(C.hash(b.title) * 30)) + '%;--i:' + i + '" title="' + esc(b.title) + '"><em>' + esc(b.title) + '</em></span>'; }).join('') + '</div>' : '<p class="ry-empty">Finish a book in the <a href="#/library">Library</a> and it lands on this shelf.</p>') + '</div>' : '') + '</div>']);
    }
    // 8 remember
    var moments = st.arr('ty_moments');
    var stars = R.stars.map(function (iso) { var d = A.day(iso) || {}; return '<li><button class="ry-star" data-act="dayOpen" data-d="' + iso + '"><b>' + C.short(C.parse(iso)) + '</b><span>' + esc(d.note || d.j || ((d.grat || [])[0] ? 'Grateful for: ' + d.grat[0].toLowerCase() : 'A day to remember')) + '</span></button></li>'; }).join('');
    out.push(['remember', 'Days to remember', '<h2 class="ry-h">' + (R.stars.length + moments.length ? 'The moments you kept.' : 'Which days do you want to keep?') + '</h2>' +
      (stars ? '<ul class="ry-stars">' + stars + '</ul>' : '<p class="ry-empty">Star a day in <a href="#/year">Year at a glance</a> and it appears here.</p>') +
      '<ul class="ry-moments">' + moments.map(function (mm, i) { return '<li>' + I('star') + '<span>' + esc(mm.t) + '</span><button class="icon-btn" data-act="ryMomentDel" data-i="' + i + '" aria-label="Remove ' + esc(mm.t) + '">' + I('close') + '</button></li>'; }).join('') + '</ul>' +
      '<div class="ry-addrow"><input class="ry-min" data-enter="ryMomentAdd" maxlength="90" placeholder="Add a moment, e.g. Swimming at 7am in Lisbon" aria-label="Add a moment"><button class="btn btn-soft" data-act="ryMomentAdd">' + I('plus') + 'Add</button></div>']);
    // 9 closing
    var r = rv();
    out.push(['close', 'Before you turn the page', '<h2 class="ry-h">' + y + ' in three words.</h2><div class="ry-words">' + [0, 1, 2].map(function (i) { return '<input data-in="ryField" data-live="ryField" data-f="w' + i + '" value="' + esc(r['w' + i] || '') + '" maxlength="20" placeholder="' + ['calm', 'brave', 'full'][i] + '" aria-label="Word ' + (i + 1) + '">'; }).join('') + '</div>' +
      '<label class="ry-note"><span>A note to next year\'s you</span><textarea class="lined" rows="3" data-in="ryField" data-live="ryField" data-f="note" placeholder="What do you want to remember? What do you want to do differently?">' + esc(r.note || '') + '</textarea></label>' +
      '<div class="btn-row ry-share"><button class="btn btn-on" data-act="ryCopy">' + I('check') + 'Copy my year as text</button><button class="btn btn-soft" data-act="ryPrint">' + I('download') + 'Print or save as PDF</button></div>']);
    A._ryText = summary(P, R, trips, books);
    return { slides: out, preview: preview };
  }

  function summary(P, R, trips, books) {
    var r = rv(), L = [P.year + (P.word ? ': ' + P.word : ''), ''];
    L.push(R.logged + ' days showed up, ' + R.journal + ' pages written, ' + R.great + ' great days.');
    if (R.bestMonth != null) L.push('Brightest month: ' + C.MONTHS[R.bestMonth] + '.');
    P.habits.forEach(function (h, k) { if (R.habit[k]) L.push(h.name + ': ' + R.habit[k]); });
    if (trips.length) L.push('Trips: ' + trips.map(function (t) { return t.place; }).join(', '));
    if (books.length) L.push('Books: ' + books.map(function (b) { return b.title; }).join(', '));
    var w = [r.w0, r.w1, r.w2].filter(Boolean); if (w.length) L.push('In three words: ' + w.join(', '));
    if (r.note) L.push('', 'Note to next year: ' + r.note);
    return L.join('\n');
  }

  A.screen('review-year', { nav: 'Year in review', title: 'Your year in review', icon: 'spark', group: 'reflect', rank: 3, when: A.on('year_review'), render: function (P) {
    var b = build(P), n = b.slides.length;
    A._rySlides = b.slides.map(function (s, i) { return slide(s[0], i + 1, n, s[1], s[2]); });
    var th = TY.theme();
    var head = '<header class="ph ry-head"><p class="ty-kicker">' + (th === 'summit' ? 'Expedition report · ' + P.year : th === 'blush' ? 'the year, kept' : 'Year in review') + '</p><h1 class="pt">' + (th === 'blush' ? 'your year in review' : 'Your year in review') + '</h1></header>';
    if (th === 'blush') {
      var L = [], Rr = []; A._rySlides.forEach(function (s, i) { (i % 2 ? Rr : L).push(s); });
      return '<div class="spread ry ry-blush"><div class="leaf leaf-l">' + head + L.join('') + '</div><div class="spine" aria-hidden="true"></div><div class="leaf leaf-r">' + Rr.join('') + '</div></div>';
    }
    return '<div class="ry">' + head + '<div class="ry-flow">' + A._rySlides.join('') + '</div></div>';
  }, after: function (main) {
    TY.reveal(main);
    main.querySelectorAll('.ry-hab li, .ry-goals li').forEach(function (li) { li.classList.add('go'); });
  } });

  // ---------------------------------------------------------------- story mode
  var story = { i: 0, t: null };
  function showStory(i) {
    var S = A._rySlides || [], box = document.getElementById('ry-story'); if (!box) return;
    story.i = Math.max(0, Math.min(S.length - 1, i));
    box.querySelector('.rys-bars').innerHTML = S.map(function (s, k) { return '<i class="' + (k < story.i ? 'done' : k === story.i ? 'now' : '') + '"><b></b></i>'; }).join('');
    var c = box.querySelector('.rys-card'); c.innerHTML = S[story.i]; c.scrollTop = 0;
    c.querySelectorAll('[data-reveal]').forEach(function (e) { e.classList.add('in'); });
    TY.reveal(c); c.querySelectorAll('.ry-hab li, .ry-goals li').forEach(function (li) { li.classList.add('go'); });
    clearTimeout(story.t);
    if (!TY.reduced() && !box.classList.contains('paused')) story.t = setTimeout(function () { if (story.i < S.length - 1) showStory(story.i + 1); }, 6500);
  }
  A.act.ryPlay = function () {
    var box = document.getElementById('ry-story');
    if (!box) { box = document.createElement('div'); box.id = 'ry-story'; box.className = 'ry-story'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Your year, as a story'); document.body.appendChild(box); }
    box.innerHTML = '<div class="rys-frame"><div class="rys-bars"></div><button class="icon-btn rys-x" data-act="ryStoryClose" aria-label="Close the story">' + I('close') + '</button>' +
      '<div class="rys-card view-review-year"></div><button class="rys-zone rys-prev" data-act="ryStoryNav" data-dir="-1" aria-label="Previous card"></button><button class="rys-zone rys-next" data-act="ryStoryNav" data-dir="1" aria-label="Next card"></button>' +
      '<p class="rys-hint">Tap the sides or use the arrow keys</p></div>';
    box.classList.remove('paused');
    requestAnimationFrame(function () { box.classList.add('open'); });
    showStory(0);
    box.querySelector('.rys-x').focus({ preventScroll: true });
  };
  A.act.ryStoryNav = function (el) {
    var d = +el.getAttribute('data-dir'), S = A._rySlides || [];
    if (d > 0 && story.i >= S.length - 1) { A.act.ryStoryClose(); return; }
    showStory(story.i + d);
  };
  A.act.ryStoryClose = function () { clearTimeout(story.t); var b = document.getElementById('ry-story'); if (b) { b.classList.remove('open'); setTimeout(function () { b.remove(); }, 300); } A.render(); };
  document.addEventListener('keydown', function (e) {
    var b = document.getElementById('ry-story'); if (!b || !b.classList.contains('open')) return;
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) { if (e.key === 'Escape') A.act.ryStoryClose(); return; }
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); A.act.ryStoryNav({ getAttribute: function () { return '1'; } }); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); showStory(story.i - 1); }
    if (e.key === 'Escape') A.act.ryStoryClose();
  });
  document.addEventListener('focusin', function (e) { var b = document.getElementById('ry-story'); if (b && b.contains(e.target) && /INPUT|TEXTAREA/.test(e.target.tagName)) { b.classList.add('paused'); clearTimeout(story.t); } });

  // ---------------------------------------------------------------- editing
  A.act.ryField = function (el) { rv()[el.getAttribute('data-f')] = el.value; A.save(); };
  A.act.ryMomentAdd = function (el) {
    var box = el.closest('.ry-slide'), inp = box && box.querySelector('.ry-min'), v = inp && inp.value.trim();
    if (!v) { if (inp) inp.focus(); return; }
    TY.st().arr('ty_moments').push({ t: v }); A.save(); A.toast('Kept');
    var inStory = el.closest('#ry-story');
    if (inStory) { A._rySlides = null; A.render(); var b = build(A.P); A._rySlides = b.slides.map(function (s, i) { return slide(s[0], i + 1, b.slides.length, s[1], s[2]); }); showStory(story.i); }
    else { A.render(); var n = document.querySelector('.ry-moments li:last-child'); if (n) { n.classList.add('pop'); A.sparkle(n); } var ni = document.querySelector('.ry-min'); if (ni) ni.focus({ preventScroll: true }); }
  };
  A.act.ryMomentDel = function (el) { TY.st().arr('ty_moments').splice(+el.getAttribute('data-i'), 1); A.save(); A.render(); };
  A.act.ryCopy = function () { build(A.P); TY.copy(A._ryText || '', 'Copied. Paste it anywhere.'); };
  A.act.ryPrint = function () { window.print(); };

  A.seedDemoFor('review-year', function (P, S) {
    var mm = S.arr('ty_moments'); if (!mm.length) mm.push({ t: 'Mum crying happy tears at her picnic' }, { t: 'The first run where I forgot I was running' });
    var r = S.obj('ty_review'); if (!r.w0) { r.w0 = 'steadier'; r.w1 = 'outdoors'; }
  });
})();
