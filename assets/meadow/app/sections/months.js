/* Monthly reset (screen id: months). Each month is its own page: an intention, a few small focuses, the moment of the month
   (a photo or a drawing), the month in numbers and a short closing reflection. Art and data helpers: year-kit.js (App.TY).
   Storage: months.<1-12> = { intention, highlight, photo, art, focus: [{t, d}], well, letgo }. */
(function () {
  var esc = C.esc, I = Icons.get, A = App, TY = A.TY;
  var IDEAS = ['Begin gently', 'Build the routine', 'Get outside more', 'Rest without guilt', 'Say yes', 'Slow mornings', 'Finish what I started', 'More friends, less phone', 'Move every day', 'Make something', 'Notice the good', 'Close the year kindly'];

  function store() { return TY.st().obj('months'); }
  function mon(m) { var mo = store(); return mo[m] || {}; }
  function monW(m) { var mo = store(); if (!mo[m] || typeof mo[m] !== 'object') mo[m] = {}; return mo[m]; }
  function cfg(P) { return P.mod.monthly || {}; }
  function intentionOf(P, m) { var x = mon(m); return x.intention != null ? x.intention : ((cfg(P).intentions || {})[m] || ''); }
  function focusOf(P, m) {
    var x = mon(m); if (Array.isArray(x.focus)) return x.focus;
    return (((cfg(P).focus || {})[m]) || []).map(function (t) { return { t: String(t), d: 0 }; });
  }
  function focusW(P, m) { var x = monW(m); if (!Array.isArray(x.focus)) x.focus = focusOf(P, m).map(function (f) { return { t: f.t, d: f.d }; }); return x.focus; }
  function selected(P) {
    if (A._tyMonth >= 1 && A._tyMonth <= 12) return A._tyMonth;
    var t = C.today(); return t.getFullYear() === P.year ? t.getMonth() + 1 : t.getFullYear() < P.year ? 1 : 12;
  }
  function picture(m, big) {
    var x = mon(m);
    if (x.photo) return '<img src="' + esc(x.photo) + '" alt="Your photo for ' + C.MONTHS[m - 1] + '">';
    if (x.art && x.art !== 'season' && Art.sceneNames.indexOf(x.art) >= 0) return Art.scene(x.art);
    return TY.art(m - 1, big ? 'scene' : 'strip');
  }
  function status(P, m) {
    var t = C.today(), s = new Date(P.year, m - 1, 1), e = new Date(P.year, m, 0);
    return t < s ? 'future' : t > e ? 'past' : 'now';
  }

  A.screen('months', { nav: 'Months', title: 'Monthly reset', icon: 'calendar', group: 'reflect', rank: 1, when: A.on('monthly'), render: function (P) {
    var m = selected(P), th = TY.theme(), y = P.year, x = mon(m), stt = status(P, m), R = TY.scan(P), M = R.months[m - 1];
    var marks = TY.marks(P), days = new Date(y, m, 0).getDate(), list = [];
    for (var d = 1; d <= days; d++) { var iso = y + '-' + C.pad(m) + '-' + C.pad(d); (marks[iso] || []).forEach(function (mk) { if (mk.k !== 'trip' || mk.first) list.push({ d: d, mk: mk }); }); }

    // month tabs
    var tabs = '<nav class="tm-tabs" aria-label="Choose a month">' + C.MON.map(function (mn, k) {
      var s = status(P, k + 1), has = intentionOf(P, k + 1) || mon(k + 1).highlight;
      return '<button class="tm-tab ' + s + (k + 1 === m ? ' on' : '') + '" data-act="tmPick" data-m="' + (k + 1) + '" aria-pressed="' + (k + 1 === m) + '" aria-label="' + C.MONTHS[k] + (s === 'now' ? ', this month' : '') + '">' + (th === 'summit' ? '<small>' + C.pad(k + 1) + '</small>' : '') + '<span>' + mn + '</span>' + (has ? '<i aria-hidden="true"></i>' : '') + '</button>';
    }).join('') + '</nav>';

    // hero
    var when = stt === 'now' ? (th === 'summit' ? 'Current month' : 'This month') : stt === 'future' ? 'Starts ' + C.inDays(C.diffDays(C.today(), new Date(y, m - 1, 1))) : 'Looking back';
    var sub = th === 'blush' ? 'the month of the ' + TY.FLOWER[m - 1] : th === 'summit' ? 'Month ' + C.pad(m) + ' / 12 · ' + TY.SEASON[m - 1] : TY.SEASON[m - 1];
    var hero = '<section class="tm-hero ' + stt + '"><div class="tm-hero-art">' + (th === 'blush' ? TY.art(m - 1, 'scene') : mon(m).photo ? picture(m, true) : TY.art(m - 1, 'wide')) + '</div>' +
      '<div class="tm-hero-txt"><p class="tm-when">' + when + '</p><h2 class="tm-name">' + C.MONTHS[m - 1] + '</h2><p class="tm-sub">' + esc(sub) + '</p></div>' +
      '<button class="icon-btn tm-nav tm-prev" data-act="tmPick" data-m="' + (m === 1 ? 12 : m - 1) + '" aria-label="Previous month">' + I('left') + '</button>' +
      '<button class="icon-btn tm-nav tm-next" data-act="tmPick" data-m="' + (m === 12 ? 1 : m + 1) + '" aria-label="Next month">' + I('right') + '</button></section>';

    // intention
    var intent = intentionOf(P, m);
    var ideas = [0, 1, 2, 3].map(function (k) { return IDEAS[(m - 1 + k * 3) % IDEAS.length]; });
    var cIntent = '<section class="tm-card tm-intent" data-reveal><h3 class="tm-h">' + label('Intention') + '<span class="tm-saved" aria-live="polite"></span></h3>' +
      '<input class="tm-int" data-live="tmField" data-in="tmField" data-m="' + m + '" data-f="intention" value="' + esc(intent) + '" maxlength="80" placeholder="One word or a gentle line" aria-label="Intention for ' + C.MONTHS[m - 1] + '">' +
      (m > 1 && intentionOf(P, m - 1) ? '<p class="tm-prevint">' + C.MONTHS[m - 2] + ' was <b>' + esc(intentionOf(P, m - 1)) + '</b>' + (mon(m - 1).highlight ? ', and the best bit: ' + esc(mon(m - 1).highlight.replace(/[.!?]+$/, '')) : '') + '.</p>' : '') +
      '<div class="tm-ideas">' + (intent ? '<span class="muted small">' + (stt === 'past' ? 'How did it go? Keep it as a reminder.' : 'Come back to this when the month feels busy.') + '</span>' : '<span class="muted small">Need a start?</span>' + ideas.map(function (s) { return '<button class="tm-idea" data-act="tmIdea" data-m="' + m + '" data-v="' + esc(s) + '">' + esc(s) + '</button>'; }).join('')) + '</div></section>';

    // focuses
    var fs = focusOf(P, m), fdone = fs.filter(function (f) { return f.d; }).length;
    var cFocus = '<section class="tm-card tm-focus" data-reveal><h3 class="tm-h">' + label('Little focuses') + '<span class="tm-count">' + (fs.length ? fdone + ' of ' + fs.length : '') + '</span></h3>' +
      (fs.length ? '<ul class="tm-fl">' + fs.map(function (f, i) {
        return '<li class="' + (f.d ? 'done' : '') + '"><button class="tm-ftick" data-act="tmFocus" data-m="' + m + '" data-i="' + i + '" aria-pressed="' + !!f.d + '">' + A.check(f.d) + '<span>' + esc(f.t) + '</span></button><button class="icon-btn tm-fdel" data-act="tmFocusDel" data-m="' + m + '" data-i="' + i + '" aria-label="Remove ' + esc(f.t) + '">' + I('close') + '</button></li>';
      }).join('') + '</ul>' : '<p class="tm-empty">Two or three small things that would make ' + C.MONTHS[m - 1] + ' feel good. Not a to-do list: a direction.</p>') +
      (fs.length < 6 ? '<div class="tm-addrow"><input id="tm-fin" data-enter="tmFocusAdd" data-m="' + m + '" maxlength="70" placeholder="' + (fs.length ? 'Add another' : 'e.g. Two early nights a week') + '" aria-label="Add a focus"><button class="btn btn-soft" data-act="tmFocusAdd" data-m="' + m + '">' + I('plus') + 'Add</button></div>' : '') + '</section>';

    // moment of the month
    var cMoment = '<section class="tm-card tm-moment" data-reveal><h3 class="tm-h">' + label('Moment of the month') + '</h3>' +
      '<button class="tm-pic' + (x.photo || x.art ? ' set' : '') + '" data-act="tmPicChoose" data-m="' + m + '" aria-label="Choose a picture for ' + C.MONTHS[m - 1] + '">' + picture(m, true) + '<span class="tm-pic-edit">' + I('camera') + (x.photo || x.art ? 'Change picture' : 'Choose a picture') + '</span></button>' +
      '<label class="tm-hl"><span class="sr">Highlight</span><input data-live="tmField" data-in="tmField" data-m="' + m + '" data-f="highlight" value="' + esc(x.highlight || '') + '" maxlength="90" placeholder="' + (stt === 'future' ? 'Fill this in when the month is done' : 'The best bit, in a line') + '"></label></section>';

    // numbers
    var cNum;
    if (stt === 'future') {
      cNum = '<section class="tm-card tm-num" data-reveal><h3 class="tm-h">' + label('Coming up') + '</h3><p class="tm-big"><b>' + C.diffDays(C.today(), new Date(y, m - 1, 1)) + '</b><span>days until ' + C.MONTHS[m - 1] + '</span></p>' +
        (list.length ? '<ul class="tm-dates">' + list.map(function (z) { return '<li><b>' + z.d + '</b>' + esc(z.mk.t) + '</li>'; }).join('') + '</ul>' : '<p class="tm-empty">Nothing planned yet. Add birthdays, trips or milestones from Year at a glance.</p>') + '</section>';
    } else {
      var cal = '', off = C.dow(new Date(y, m - 1, 1));
      for (var b = 0; b < off; b++) cal += '<i class="blank"></i>';
      for (d = 1; d <= days; d++) { var di = y + '-' + C.pad(m) + '-' + C.pad(d), dx = A.day(di) || {}; cal += '<button class="tm-dot' + (dx.mood ? ' m' + dx.mood : '') + (di > C.todayIso() ? ' fut' : '') + (dx.star ? ' star' : '') + '" data-act="dayOpen" data-d="' + di + '" aria-label="' + C.short(C.parse(di)) + (dx.mood ? ', ' + A.moodWord[dx.mood] : '') + '"></button>'; }
      var goodN = 0; for (d = 1; d <= days; d++) { var gx = A.day(y + '-' + C.pad(m) + '-' + C.pad(d)); if (gx && gx.mood >= 4) goodN++; }
      cNum = '<section class="tm-card tm-num" data-reveal><h3 class="tm-h">' + label('The month in numbers') + '</h3><div class="tm-stats">' +
        '<p>' + TY.num(goodN) + '<span>good ' + TY.plural(goodN, 'day') + '</span></p><p>' + TY.num(M.journal) + '<span>' + TY.plural(M.journal, 'page') + ' written</span></p><p>' + TY.num(M.habits) + '<span>habit ticks</span></p></div>' +
        '<div class="tm-cal" aria-label="Each day of ' + C.MONTHS[m - 1] + ' by mood">' + cal + '</div>' +
        (list.length ? '<ul class="tm-dates">' + list.slice(0, 4).map(function (z) { return '<li><b>' + z.d + '</b>' + esc(z.mk.t) + '</li>'; }).join('') + '</ul>' : '') + '</section>';
    }

    // closing
    var cClose = '<section class="tm-card tm-close" data-reveal><h3 class="tm-h">' + label('Closing the month') + '</h3>' +
      (stt === 'future' ? '<p class="tm-empty">This opens at the end of ' + C.MONTHS[m - 1] + ': what went well, and what to leave behind.</p>' :
        '<label class="tm-q"><span>What went well?</span><textarea class="lined" rows="2" data-live="tmField" data-in="tmField" data-m="' + m + '" data-f="well" placeholder="Small things count">' + esc(x.well || '') + '</textarea></label>' +
        '<label class="tm-q"><span>What will you leave behind?</span><textarea class="lined" rows="2" data-live="tmField" data-in="tmField" data-m="' + m + '" data-f="letgo" placeholder="A habit, a worry, a should">' + esc(x.letgo || '') + '</textarea></label>') + '</section>';

    // the whole year index
    var idx = '<section class="tm-index" data-reveal><h3 class="tm-h">' + label('Your year in months') + '</h3><div class="tm-tiles">' + C.MONTHS.map(function (mn, k) {
      var mm = k + 1, s = status(P, mm), it = intentionOf(P, mm), hl = mon(mm).highlight;
      return '<button class="tm-tile ' + s + (mm === m ? ' on' : '') + '" data-act="tmPick" data-m="' + mm + '"><span class="tm-tile-art">' + (th === 'blush' ? TY.art(k, 'sprig') : picture(mm, false)) + '</span><span class="tm-tile-t"><b>' + (th === 'summit' ? C.MON[k].toUpperCase() : mn) + '</b><span>' + esc(hl || it || (s === 'future' ? 'Not yet' : 'No intention set')) + '</span></span></button>';
    }).join('') + '</div></section>';

    var head = '<header class="ph tm-head"><p class="ty-kicker">' + (th === 'summit' ? 'Monthly reset · ' + y : th === 'blush' ? 'month by month' : 'Monthly reset') + '</p><h1 class="pt">' + (th === 'blush' ? 'month by month' : 'Month by month') + '</h1><p class="ty-lede">Set an intention as each month begins. At the end, keep one highlight, one picture and a line about what to let go.</p></header>';
    if (th === 'blush') {
      return '<div class="spread tm tm-blush"><div class="leaf leaf-l">' + head + tabs + hero + cIntent + cFocus + cNum + '</div><div class="spine" aria-hidden="true"></div><div class="leaf leaf-r">' + cMoment + cClose + idx + '</div></div>';
    }
    return '<div class="tm">' + head + tabs + hero + '<div class="tm-grid">' + cIntent + cFocus + cMoment + cNum + cClose + '</div>' + idx + '</div>';
  }, after: function (main) {
    TY.reveal(main);
    var on = main.querySelector('.tm-tab.on'); if (on && on.scrollIntoView && on.parentNode.scrollWidth > on.parentNode.clientWidth) on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.clientWidth / 2 + on.offsetWidth / 2;
  } });

  function label(t) { return TY.theme() === 'blush' ? t.toLowerCase() : t; }
  function flash(el) { var c = el.closest('.tm-card'), s = c && c.querySelector('.tm-saved'); if (s) { s.textContent = 'Saved'; s.classList.add('show'); clearTimeout(s._t); s._t = setTimeout(function () { s.classList.remove('show'); }, 1400); } }

  A.act.tmPick = function (el) {
    var m = +el.getAttribute('data-m'), main = document.getElementById('main');
    A._tyMonth = m; A.render();
    var h = main.querySelector('.tm-hero'); if (h && el.closest('.tm-index')) h.scrollIntoView({ behavior: TY.reduced() ? 'auto' : 'smooth', block: 'start' });
    if (h) { h.classList.add('turn'); }
  };
  A.act.tmField = function (el) {
    var x = monW(el.getAttribute('data-m')); x[el.getAttribute('data-f')] = el.value; A.save(); flash(el);
  };
  A.act.tmIdea = function (el) {
    var m = el.getAttribute('data-m'); monW(m).intention = el.getAttribute('data-v'); A.save(); A.render();
    var inp = document.querySelector('.tm-int'); if (inp) { inp.classList.add('glow'); A.sparkle(inp); }
  };
  A.act.tmFocus = function (el) {
    var P = A.P, m = el.getAttribute('data-m'), fs = focusW(P, m), f = fs[+el.getAttribute('data-i')]; if (!f) return;
    f.d = f.d ? 0 : 1; A.save();
    var li = el.parentNode; li.classList.toggle('done', !!f.d); el.setAttribute('aria-pressed', !!f.d); el.querySelector('.tick').classList.toggle('on', !!f.d);
    var n = fs.filter(function (z) { return z.d; }).length, cnt = document.querySelector('.tm-focus .tm-count'); if (cnt) cnt.textContent = n + ' of ' + fs.length;
    if (f.d) { A.sparkle(el.querySelector('.tick'), n === fs.length); if (n === fs.length) A.toast('Every focus done for ' + C.MONTHS[m - 1] + '. Lovely.'); }
  };
  A.act.tmFocusAdd = function (el) {
    var P = A.P, m = el.getAttribute('data-m'), inp = document.getElementById('tm-fin'), v = inp && inp.value.trim();
    if (!v) { if (inp) inp.focus(); return; }
    focusW(P, m).push({ t: v, d: 0 }); A.save(); A.render();
    var n = document.getElementById('tm-fin'); if (n) n.focus({ preventScroll: true });
    var li = document.querySelector('.tm-fl li:last-child'); if (li) li.classList.add('pop');
  };
  A.act.tmFocusDel = function (el) {
    var fs = focusW(A.P, el.getAttribute('data-m')), i = +el.getAttribute('data-i'); fs.splice(i, 1); A.save(); A.render();
  };
  A.act.tmPicChoose = function (el) {
    var m = +el.getAttribute('data-m'), x = mon(m), cur = x.photo ? 'photo' : x.art || 'season';
    var opts = ['season'].concat(Art.sceneNames).map(function (n) {
      return '<button class="tm-opt' + (cur === n ? ' on' : '') + '" data-act="tmPicSet" data-m="' + m + '" data-v="' + n + '" aria-pressed="' + (cur === n) + '"><span>' + (n === 'season' ? TY.art(m - 1, 'scene') : Art.scene(n)) + '</span><small>' + (n === 'season' ? C.MONTHS[m - 1] : n) + '</small></button>';
    }).join('');
    A.modal('<div class="tm-picker"><p class="muted">Moment of the month</p><h2 class="modal-t">A picture for ' + C.MONTHS[m - 1] + '</h2>' +
      '<div class="tm-opts">' + opts + '</div><h3 class="mini-h">Or your own photo</h3><p class="muted small">Put the photo in the <b>vision</b> folder next to index.html, then type its name.</p>' +
      '<div class="tm-addrow"><input id="tm-photo" data-enter="tmPhoto" data-m="' + m + '" value="' + esc(x.photo || '') + '" placeholder="vision/may-picnic.jpg" aria-label="Photo file"><button class="btn btn-on" data-act="tmPhoto" data-m="' + m + '">Use photo</button></div>' +
      (x.photo || x.art ? '<button class="btn btn-quiet" data-act="tmPicSet" data-m="' + m + '" data-v="">' + I('close') + 'Go back to the season drawing</button>' : '') + '</div>');
  };
  A.act.tmPicSet = function (el) {
    var x = monW(el.getAttribute('data-m')), v = el.getAttribute('data-v');
    x.art = v && v !== 'season' ? v : ''; x.photo = ''; A.save(); A.act.closeModal(); A.toast(v ? 'Picture set' : 'Back to the season drawing');
  };
  A.act.tmPhoto = function (el) {
    var x = monW(el.getAttribute('data-m')), inp = document.getElementById('tm-photo'), v = inp && inp.value.trim();
    if (!v) { if (inp) inp.focus(); return; }
    x.photo = v; A.save(); A.act.closeModal(); A.toast('Photo set');
  };

  // demo: focuses and closing notes for Maya's past months
  A.seedDemoFor('months', function (P, S, today) {
    var mo = S.obj('months'), y = P.year;
    var F = { 1: [['Walk-run three times a week', 1], ['Lights out by 10:30', 1], ['Call grandma on Sundays', 0]], 2: [['Run 3K without stopping', 1], ['Batch cook on Sundays', 1]], 3: [['Lunch outside twice a week', 1], ['Mum\'s birthday picnic', 1], ['Sort the spare room', 0]],
      4: [['Spring clean one room a week', 1], ['Book Lisbon flights', 1]], 5: [['Say yes to the pottery class', 1], ['Run 5K comfortably', 0], ['Read on the balcony', 0]] };
    var W = { 1: ['Showing up even when it was dark at 7.', 'Waiting to feel ready.'], 2: ['The 3K run. I cried a little.', 'Checking email in bed.'], 3: ['Mum\'s picnic in the cold sun.', 'Saying yes to everything at work.'], 4: ['Flights booked, money on track.', 'The cluttered hallway.'] };
    var lim = today.getFullYear() === y ? today.getMonth() + 1 : today.getFullYear() > y ? 12 : 0;
    for (var m = 1; m <= Math.min(5, lim); m++) {
      var x = mo[m] = mo[m] || {};
      if (F[m]) x.focus = F[m].map(function (f) { return { t: f[0], d: m < lim ? f[1] : (f[1] && m !== lim ? 1 : f[1] && f[0].indexOf('pottery') >= 0 ? 1 : 0) }; });
      if (W[m] && m < lim) { x.well = W[m][0]; x.letgo = W[m][1]; }
    }
  });
})();
