/* Journal (screen id: journal). A calm writing page: a shuffleable prompt, autosave, word count,
   focus mode, and past entries you can browse by month, mood or words.
   Entries live in the day data (days.<iso>.j, the same field the Today card writes) plus the prompt
   they answered (days.<iso>.jp). Section state (prompt picks, browse month, mood filter) is in "s_journal". */
(function () {
  var esc = C.esc, I = Icons.get, A = App;

  // more prompts to shuffle through after the ones in the planner file
  var EXTRA = [
    'What is taking up the most room in your head right now?',
    'Describe a small moment from today in detail.',
    'What do you wish someone had asked you today?',
    'What felt easier than you expected?',
    'Write a short note to yourself a month from now.',
    'What are you holding on to that you could put down?',
    'Where did you feel most like yourself this week?',
    'What did you notice today that you usually miss?',
    'Finish this sentence: lately I have been...',
    'What would a kind friend say about your day?',
    'What is one thing you are quietly proud of?',
    'What does a good evening look like for you?'
  ];
  var MOODS = ['', 'Low', 'Meh', 'Okay', 'Good', 'Great'];
  var PAGE = 250; // words that roughly fill a page

  function th() { return A.P.theme; }
  function T(s) { return A.T(s); }
  function js() { var o = C.store.obj('s_journal'); o.pick = o.pick || {}; return o; }
  function allPrompts(P) {
    var base = P.journal_prompts.slice();
    EXTRA.forEach(function (p) { if (base.indexOf(p) < 0) base.push(p); });
    return base;
  }
  function promptFor(P, iso) {
    var d = A.day(iso) || {};
    if (d.jp) return d.jp;
    var pk = js().pick[iso];
    if (pk != null) { var all = allPrompts(P); return all[pk % all.length]; }
    return A.promptOf(P, C.parse(iso));
  }
  function words(s) { s = String(s || '').trim(); return s ? s.split(/\s+/).length : 0; }
  function textOf(d) { return d ? (d.j || d.note || '') : ''; }
  function yearStart(P) { var t = C.today(), y = Math.min(P.year, t.getFullYear()); return C.parse(y + '-01-01'); }

  // every written day from the start of the year (or the last 366 days) up to today, newest first
  function entries(P) {
    var t = C.today(), start = C.addDays(t, -366), ys = yearStart(P), out = [];
    if (ys > start) start = C.addDays(ys, -31);
    for (var d = t; d >= start; d = C.addDays(d, -1)) {
      var iso = C.iso(d), x = A.day(iso);
      if (x && textOf(x).trim()) out.push({ iso: iso, date: d, d: x });
    }
    return out;
  }
  function streak() {
    var t = C.today(), n = 0, start = textOf(A.day(C.iso(t))).trim() ? 0 : 1;
    for (var i = start; i < 400; i++) { if (textOf(A.day(C.iso(C.addDays(t, -i)))).trim()) n++; else break; }
    return n;
  }

  // ---------- small drawings, one set per theme ----------
  function art() {
    var t = th();
    if (t === 'blush') return '<svg class="jr-art" viewBox="0 0 260 150" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M70 132h86" opacity=".5"/><path d="M84 132c-4-18-2-34 6-44h38c8 10 10 26 6 44z" fill="var(--jr-wash)"/><path d="M94 88v-10h30v10"/><path d="M92 78h34"/>' +
      '<path d="M100 104c6 4 14 4 20 0" opacity=".6"/>' +
      '<path d="M150 128L214 26" stroke-width="1.6"/><path d="M214 26l9-12 2 4-5 13z" fill="var(--jr-wash)"/><path d="M150 128l-4 9 8-5"/>' +
      '<path d="M40 130c4-22 14-40 28-52"/><path d="M52 104c-8-4-14-2-18 4 6 2 12 2 18-4z" fill="var(--jr-wash)"/><path d="M60 90c2-8 8-12 14-12-2 6-6 10-14 12z" fill="var(--jr-wash)"/><circle cx="68" cy="77" r="3.2" fill="var(--jr-wash)"/>' +
      '<path d="M228 132c-2-12 0-22 6-30M234 116c6-2 10 0 12 4-4 2-8 0-12-4z" opacity=".75"/></svg>';
    if (t === 'summit') return '<svg class="jr-art" viewBox="0 0 260 150" aria-hidden="true">' +
      '<defs><linearGradient id="jrSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16202B"/><stop offset="1" stop-color="#2B3E52"/></linearGradient>' +
      '<radialGradient id="jrGlow"><stop offset="0" stop-color="#F6B36B" stop-opacity=".75"/><stop offset="1" stop-color="#F6B36B" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="260" height="150" rx="14" fill="url(#jrSky)"/>' +
      [[30, 22], [62, 40], [96, 16], [140, 30], [176, 12], [210, 34], [238, 20], [120, 50], [20, 58]].map(function (s, i) { return '<circle class="jr-star" style="--i:' + i + '" cx="' + s[0] + '" cy="' + s[1] + '" r="' + (i % 3 ? 1 : 1.6) + '" fill="#EDE5D6"/>'; }).join('') +
      '<circle cx="206" cy="30" r="9" fill="#EDE4D1" opacity=".9"/><circle cx="211" cy="27" r="8" fill="#1B2733"/>' +
      '<path d="M0 104l40-36 30 22 46-48 40 40 26-18 78 56v30H0z" fill="#3A5068"/><path d="M116 42l-12 14 8-2 4 6 6-8 6 4z" fill="#EDE5D6" opacity=".8"/>' +
      '<path d="M0 124l50-24 40 14 50-22 60 20 60-10v48H0z" fill="#223A33"/>' +
      '<g transform="translate(150 98)"><circle cx="16" cy="22" r="30" fill="url(#jrGlow)" class="jr-glow"/><path d="M0 34L16 6l16 28z" fill="#C9773F"/><path d="M16 6l-5 28h10z" fill="#F6C98B"/><path d="M-4 34h40" stroke="#16202B" stroke-width="2"/></g>' +
      '<g fill="#162922">' + [18, 46, 74, 232, 248].map(function (x, i) { return '<path d="M' + x + ' 140l8-24 8 24z" transform="translate(0 ' + (i % 2 ? -4 : 0) + ')"/>'; }).join('') + '</g></svg>';
    return '<svg class="jr-art" viewBox="0 0 260 150" aria-hidden="true">' +
      '<defs><linearGradient id="jrSkyM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8E3E8"/><stop offset=".55" stop-color="#EFE7F6"/><stop offset="1" stop-color="#E4EFF5"/></linearGradient></defs>' +
      '<rect width="260" height="150" rx="20" fill="url(#jrSkyM)"/><circle cx="196" cy="44" r="18" fill="#FBE7B0" opacity=".9"/>' +
      '<path d="M0 98c40-18 80-20 130-6s90 10 130-8v66H0z" fill="#CFE2C6"/><path d="M0 116c50-14 100-12 150 0s80 6 110-4v38H0z" fill="#AFD09F"/>' +
      '<path d="M30 78c20-6 34-22 52-22s22 14 40 4" fill="none" stroke="#B9A3E6" stroke-width="1.3" stroke-dasharray="3 5" stroke-linecap="round"/>' +
      '<g transform="translate(122 46)"><g class="jr-feather"><path d="M0 14L34 0 22 26 15 17z" fill="#FFFFFF" stroke="#8F7BC4" stroke-width="1.2" stroke-linejoin="round"/><path d="M15 17L34 0 12 15z" fill="#ECE6F7" stroke="#8F7BC4" stroke-width="1.2" stroke-linejoin="round"/></g></g>' +
      '<g fill="#FFFFFF" opacity=".85"><ellipse cx="54" cy="34" rx="20" ry="7"/><ellipse cx="66" cy="29" rx="11" ry="8"/></g>' +
      [[40, 126, '#F29EB2'], [62, 132, '#F2C46A'], [200, 128, '#B9A3E6'], [222, 120, '#F29EB2'], [180, 136, '#8DB8E6']].map(function (f) {
        return '<g transform="translate(' + f[0] + ' ' + f[1] + ')"><path d="M0 0v12" stroke="#6E9C72" stroke-width="1.4"/><circle r="4.2" fill="' + f[2] + '"/><circle r="1.6" fill="#FFF6D8"/></g>';
      }).join('') + '</svg>';
  }
  function shuffleIcon() { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h3.5c3.5 0 5.5 10 9 10H21"/><path d="M3 17h3.5c1.6 0 2.8-2 3.9-4.3M13.6 11.3C14.7 9 15.9 7 17.5 7H21"/><path d="M18.5 4.5L21 7l-2.5 2.5M18.5 14.5L21 17l-2.5 2.5"/></svg>'; }
  function focusIcon() { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/></svg>'; }
  function trashIcon() { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9l1-12.5"/></svg>'; }

  function moods(iso, cur) {
    var o = '<div class="jr-moods" role="group" aria-label="Mood for this day">';
    for (var i = 1; i <= 5; i++) o += '<button type="button" class="jr-mood mood-' + i + (cur === i ? ' on' : '') + '" data-act="jrMood" data-v="' + i + '" data-d="' + iso + '" aria-pressed="' + (cur === i) + '" title="' + MOODS[i] + '">' + Art.face(i) + '<span>' + MOODS[i] + '</span></button>';
    return o + '</div>';
  }
  function meter(n) {
    var f = Math.min(1, n / PAGE);
    return '<div class="jr-meter" aria-hidden="true"><i style="transform:scaleX(' + f.toFixed(3) + ')"></i></div>';
  }
  function countText(n) {
    if (!n) return 'No words yet';
    return n + (n === 1 ? ' word' : ' words') + (n >= PAGE ? ' · a full page' : '');
  }

  // ---------- the month calendar (browse by date) ----------
  function calendar(P) {
    var st = js(), t = C.today(), m = st.month || C.iso(t).slice(0, 7);
    var first = C.parse(m + '-01'), lead = C.dow(first), days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    var o = '<div class="jr-cal"><div class="jr-cal-h"><button class="icon-btn" data-act="jrMonth" data-v="-1" aria-label="Previous month">' + I('left') + '</button>' +
      '<p class="jr-cal-m">' + C.MONTHS[first.getMonth()] + ' <span>' + first.getFullYear() + '</span></p>' +
      '<button class="icon-btn" data-act="jrMonth" data-v="1" aria-label="Next month"' + (C.iso(first).slice(0, 7) >= C.iso(t).slice(0, 7) ? ' disabled' : '') + '>' + I('right') + '</button></div>' +
      '<div class="jr-cal-g" role="grid">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (d) { return '<span class="jr-cal-w" aria-hidden="true">' + d + '</span>'; }).join('');
    for (var i = 0; i < lead; i++) o += '<span></span>';
    for (var k = 1; k <= days; k++) {
      var d = C.parse(m + '-' + C.pad(k)), iso = C.iso(d), x = A.day(iso) || {}, fut = d > t, has = !!textOf(x).trim();
      o += '<button class="jr-day' + (x.mood ? ' mood-' + x.mood + ' has-m' : '') + (has ? ' has-j' : '') + (iso === C.todayIso() ? ' is-today' : '') + '"' + (fut ? ' disabled' : ' data-act="jrOpen" data-d="' + iso + '"') +
        ' aria-label="' + C.nice(d) + (has ? ', has an entry' : '') + (x.mood ? ', felt ' + MOODS[x.mood].toLowerCase() : '') + '"><b>' + k + '</b>' + (has ? '<i></i>' : '') + '</button>';
    }
    o += '</div><div class="jr-key" aria-hidden="true">' + [5, 4, 3, 2, 1].map(function (i) { return '<span class="mood-' + i + '"><i></i>' + MOODS[i] + '</span>'; }).join('') + '</div></div>';
    return o;
  }

  // ---------- past entries ----------
  var query = '';
  function listHtml(P) {
    var st = js(), t = C.today(), m = st.month || '', mf = +st.mood || 0, q = query.trim().toLowerCase();
    var all = entries(P).filter(function (e) { return e.iso !== C.todayIso(); });
    var list = all.filter(function (e) {
      if (q) return (textOf(e.d) + ' ' + promptFor(P, e.iso)).toLowerCase().indexOf(q) >= 0;
      return !m || e.iso.slice(0, 7) === m;
    }).filter(function (e) { return !mf || e.d.mood === mf; });
    if (!m && !q) list = list.slice(0, 12);
    if (!all.length) return '<div class="jr-empty">' + emptyArt() + '<p>Your past pages will gather here.<br>Write a few lines today and they will be waiting for you tomorrow.</p></div>';
    if (!list.length) return '<div class="jr-empty small-e"><p>' + (q ? 'Nothing matches "' + esc(query) + '".' : mf ? 'No ' + MOODS[mf].toLowerCase() + ' days this month.' : 'No entries in ' + C.MONTHS[C.parse(m + '-01').getMonth()] + '.') + '</p>' +
      '<button class="btn btn-quiet" data-act="jrClear">Show my recent pages</button></div>';
    var head = m && !q ? '<p class="jr-scope">' + list.length + (list.length === 1 ? ' page' : ' pages') + ' from ' + C.MONTHS[C.parse(m + '-01').getMonth()] + ' <button class="jr-link" data-act="jrClear">Back to recent pages</button></p>' : '';
    return head + list.map(function (e, n) {
      var x = e.d, w = words(textOf(x));
      return '<article class="jr-entry" style="--n:' + Math.min(n, 10) + '"><div class="jr-e-date"><b>' + e.date.getDate() + '</b><span>' + C.MON[e.date.getMonth()] + '</span><small>' + C.DAYS[C.dow(e.date)].slice(0, 3) + '</small></div>' +
        '<div class="jr-e-body"><p class="jr-e-q">' + (x.mood ? '<span class="jr-e-m mood-' + x.mood + '" title="Felt ' + MOODS[x.mood].toLowerCase() + '">' + Art.face(x.mood) + '</span>' : '') + esc(promptFor(P, e.iso)) + '</p>' +
        '<p class="jr-e-t">' + esc(textOf(x)) + '</p><p class="jr-e-f"><span>' + w + (w === 1 ? ' word' : ' words') + '</span>' +
        '<button class="jr-link" data-act="jrOpen" data-d="' + e.iso + '">' + I('pen') + 'Read and edit</button>' +
        '<button class="jr-link jr-del" data-act="jrDel" data-d="' + e.iso + '">' + trashIcon() + '<span>Delete</span></button></p></div></article>';
    }).join('');
  }
  function emptyArt() {
    return '<svg class="jr-empty-art" viewBox="0 0 120 80" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18c16-4 30-2 46 6v46c-16-8-30-10-46-6z" fill="var(--jr-wash)"/><path d="M106 18c-16-4-30-2-46 6v46c16-8 30-10 46-6z" fill="var(--jr-wash)"/><path d="M22 30c10-2 20 0 30 4M22 40c10-2 20 0 30 4M68 34c10-4 20-6 30-4" opacity=".5"/><path d="M92 8l-16 36" stroke-width="1.8"/><path d="M76 44l-2 6 5-4"/></svg>';
  }
  function filters() {
    var st = js(), mf = +st.mood || 0;
    var o = '<div class="jr-tools"><div class="jr-chips" role="group" aria-label="Filter by mood"><button class="jr-chip' + (!mf ? ' on' : '') + '" data-act="jrFilter" data-v="0" aria-pressed="' + !mf + '">All</button>';
    for (var i = 5; i >= 1; i--) o += '<button class="jr-chip mood-' + i + (mf === i ? ' on' : '') + '" data-act="jrFilter" data-v="' + i + '" aria-pressed="' + (mf === i) + '">' + Art.face(i) + '<span>' + MOODS[i] + '</span></button>';
    return o + '</div><label class="jr-search">' + searchIcon() + '<input type="text" role="searchbox" placeholder="Search your pages" aria-label="Search your pages" value="' + esc(query) + '" data-live="jrSearch"></label></div>';
  }
  function searchIcon() { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>'; }

  // ---------- the screen ----------
  A.screen('journal', { nav: 'Journal', title: 'Journal', icon: 'pen', group: 'day', rank: 2, when: function (P) { return !!P.mod.journal; }, render: function (P) {
    var t = C.today(), iso = C.todayIso(), d = A.day(null) || {}, txt = textOf(d), w = words(txt), st = js();
    var all = entries(P), mKey = C.iso(t).slice(0, 7), thisMonth = all.filter(function (e) { return e.iso.slice(0, 7) === mKey; }).length;
    var total = all.reduce(function (a, e) { return a + words(textOf(e.d)); }, 0), sk = streak();
    var lab = th() === 'summit' ? '<span class="jr-tag">Entry ' + C.pad(all.length + (txt.trim() ? 0 : 1)) + ' · ' + C.pad(t.getDate()) + '.' + C.pad(t.getMonth() + 1) + '.' + String(t.getFullYear()).slice(-2) + '</span>' : '<span class="jr-tag">' + C.nice(t) + '</span>';

    var write = '<div class="jr-head">' + lab + moods(iso, d.mood || 0) + '</div>' +
      '<div class="jr-prompt" id="jr-prompt"><p class="jr-plabel">' + (th() === 'blush' ? 'a question for today' : 'A question for today') + '</p>' +
      '<p class="jr-q" id="jr-q">' + esc(promptFor(P, iso)) + '</p>' +
      '<button class="jr-shuffle" data-act="jrShuffle" aria-label="Show another question">' + shuffleIcon() + '<span>Another question</span></button></div>' +
      '<textarea class="lined jr-text" id="jr-text" rows="11" data-live="jrType" data-iso="' + iso + '" aria-label="Today\'s journal entry" placeholder="Write freely. Nobody else will read this.">' + esc(txt) + '</textarea>' +
      '<div class="jr-foot"><div class="jr-count"><span class="jr-wc">' + countText(w) + '</span>' + meter(w) + '</div>' +
      '<span class="jr-status" aria-live="polite">' + (txt ? 'Saved' : 'Saves as you type') + '</span>' +
      '<button class="btn btn-soft jr-focus-btn" data-act="jrFocus">' + focusIcon() + 'Focus mode</button></div>';

    var side = '<div class="jr-art-wrap">' + art() + '</div>' +
      '<dl class="jr-stats"><div><dt>Writing streak</dt><dd>' + sk + '<small>' + (sk === 1 ? ' day' : ' days') + '</small></dd></div>' +
      '<div><dt>This month</dt><dd>' + thisMonth + '<small>' + (thisMonth === 1 ? ' page' : ' pages') + '</small></dd></div>' +
      '<div><dt>Words so far</dt><dd>' + total.toLocaleString('en-GB') + '</dd></div></dl>' + calendar(P);

    var browse = filters() + '<div class="jr-list" id="jr-list">' + listHtml(P) + '</div>';

    return A.page({ title: T('Journal'), sub: sk > 1 ? 'You have written ' + sk + ' days in a row. Lovely.' : 'A quiet page for whatever today was.', cards: [
      { span: 8, leaf: 'L', cls: 'jr-write' + (th() === 'summit' ? ' tone-paper' : ''), body: write },
      { span: 4, leaf: 'R', cls: 'jr-side', title: T('Your pages'), body: side },
      { span: 12, leaf: 'R', cls: 'jr-browse', title: T('Earlier pages'), aside: '<span class="jr-note">' + all.filter(function (e) { return e.iso !== iso; }).length + ' kept</span>', body: browse }
    ] });
  }, after: function (main) { bindKeys(); } });

  // ---------- actions ----------
  var timers = {};
  function writeTo(iso, val, root) {
    clearTimeout(timers[iso]);
    var st = root.querySelectorAll('.jr-status');
    st.forEach(function (s) { s.textContent = 'Saving...'; s.classList.add('busy'); });
    timers[iso] = setTimeout(function () {
      var d = A.day(iso, true), first = !textOf(d).trim() && val.trim();
      d.j = val; if (d.note && !val) d.note = '';
      if (val.trim()) d.jp = promptFor(A.P, iso); else delete d.jp;
      A.save();
      var now = new Date();
      st.forEach(function (s) { s.textContent = 'Saved at ' + now.getHours() + ':' + C.pad(now.getMinutes()); s.classList.remove('busy'); s.classList.add('ok'); });
      if (first && root.querySelector) { var b = root.querySelector('.jr-text, .jr-f-text, .jr-m-text'); if (b) A.sparkle(b); }
    }, 450);
  }
  function scope(el) { return el.closest('.jr-focus, .modal-card, .jr-write') || document; }
  A.act.jrType = function (el) {
    var n = words(el.value), root = scope(el);
    root.querySelectorAll('.jr-wc').forEach(function (s) { s.textContent = countText(n); });
    root.querySelectorAll('.jr-meter i').forEach(function (i) { i.style.transform = 'scaleX(' + Math.min(1, n / PAGE).toFixed(3) + ')'; });
    if (n >= PAGE && !el._page) { el._page = 1; A.toast('A whole page. Well done.'); }
    writeTo(el.getAttribute('data-iso'), el.value, root);
  };
  A.act.jrMood = function (el) {
    var iso = el.getAttribute('data-d'), v = +el.getAttribute('data-v'), d = A.day(iso, true);
    d.mood = d.mood === v ? 0 : v; A.save();
    el.parentNode.querySelectorAll('.jr-mood').forEach(function (b) { var on = +b.getAttribute('data-v') === d.mood; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    if (d.mood) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  };
  A.act.jrShuffle = function (el) {
    var P = A.P, iso = C.todayIso(), all = allPrompts(P), cur = promptFor(P, iso), i = all.indexOf(cur), d = A.day(iso, true);
    var next = (i + 1 + Math.floor(Math.random() * (all.length - 1))) % all.length;
    if (next === i) next = (i + 1) % all.length;
    js().pick[iso] = next; delete d.jp;
    if (textOf(d).trim()) d.jp = all[next];
    A.save();
    var q = document.getElementById('jr-q'), box = document.getElementById('jr-prompt');
    if (q) {
      box.classList.remove('flip'); void box.offsetWidth; box.classList.add('flip');
      setTimeout(function () { q.textContent = all[next]; }, 160);
    }
    var ic = el.querySelector('.ic'); if (ic) { ic.classList.remove('spin'); void ic.offsetWidth; ic.classList.add('spin'); }
  };
  A.act.jrMonth = function (el) {
    var st = js(), t = C.today(), m = st.month || C.iso(t).slice(0, 7), d = C.parse(m + '-01');
    d = new Date(d.getFullYear(), d.getMonth() + (+el.getAttribute('data-v')), 1);
    if (C.iso(d).slice(0, 7) > C.iso(t).slice(0, 7)) return;
    st.month = C.iso(d).slice(0, 7); query = ''; A.save(); A.render();
  };
  A.act.jrFilter = function (el) { js().mood = +el.getAttribute('data-v'); A.save(); A.render(); };
  A.act.jrClear = function () { var st = js(); st.mood = 0; st.month = ''; query = ''; A.save(); A.render(); };
  A.act.jrSearch = function (el) {
    query = el.value;
    var l = document.getElementById('jr-list'); if (l) l.innerHTML = listHtml(A.P);
  };
  A.act.jrDel = function (el) {
    if (!el.classList.contains('sure')) {
      el.classList.add('sure'); var s = el.querySelector('span'); if (s) s.textContent = 'Tap again to delete';
      setTimeout(function () { if (el.isConnected) { el.classList.remove('sure'); if (s) s.textContent = 'Delete'; } }, 3200);
      return;
    }
    var iso = el.getAttribute('data-d'), d = A.day(iso, true); d.j = ''; d.note = ''; delete d.jp; A.save();
    var m = document.getElementById('modal');
    if (m && m.classList.contains('open')) { A.act.closeModal(); } else A.render();
    A.toast('Entry deleted');
  };
  A.act.jrOpen = function (el) {
    var iso = el.getAttribute('data-d'), P = A.P, d = A.day(iso) || {}, txt = textOf(d), date = C.parse(iso), w = words(txt), isToday = iso === C.todayIso();
    if (isToday) { var tt = document.getElementById('jr-text'); if (tt) { tt.focus(); tt.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; } }
    A.modal('<div class="jr-modal">' +
      '<p class="jr-m-d">' + C.nice(date) + (date.getFullYear() !== C.today().getFullYear() ? ' ' + date.getFullYear() : '') + '</p>' + moods(iso, d.mood || 0) +
      '<p class="jr-m-q">' + esc(promptFor(P, iso)) + '</p>' +
      '<textarea class="lined jr-m-text" rows="9" data-live="jrType" data-iso="' + iso + '" aria-label="Entry for ' + C.nice(date) + '" placeholder="' + (txt ? '' : 'Nothing written on this day yet. You can still add a few lines.') + '">' + esc(txt) + '</textarea>' +
      '<div class="jr-foot"><div class="jr-count"><span class="jr-wc">' + countText(w) + '</span>' + meter(w) + '</div><span class="jr-status" aria-live="polite">' + (txt ? 'Saved' : '') + '</span></div>' +
      '<div class="btn-row jr-m-btns">' + (txt ? '<button class="jr-link jr-del" data-act="jrDel" data-d="' + iso + '">' + trashIcon() + '<span>Delete</span></button>' : '') +
      '<button class="btn btn-soft" data-act="closeModal">Done</button></div></div>');
    var ta = document.querySelector('.jr-m-text'); if (ta) setTimeout(function () { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }, 80);
  };

  // ---------- focus mode ----------
  A.act.jrFocus = function () {
    var P = A.P, iso = C.todayIso(), d = A.day(iso) || {}, txt = textOf(d), w = words(txt);
    var ex = document.getElementById('jr-focus'); if (ex) ex.remove();
    var f = document.createElement('div');
    f.className = 'jr-focus'; f.id = 'jr-focus'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-label', 'Focus mode');
    f.innerHTML = '<div class="jr-f-bg" aria-hidden="true">' + focusScene() + '</div>' +
      '<div class="jr-f-sheet"><p class="jr-f-d">' + C.nice(C.today()) + '</p><p class="jr-f-q">' + esc(promptFor(P, iso)) + '</p>' +
      '<textarea class="jr-f-text lined" data-live="jrType" data-iso="' + iso + '" aria-label="Today\'s journal entry" placeholder="Just keep writing. Everything saves on its own.">' + esc(txt) + '</textarea>' +
      '<div class="jr-foot"><div class="jr-count"><span class="jr-wc">' + countText(w) + '</span>' + meter(w) + '</div><span class="jr-status" aria-live="polite">' + (txt ? 'Saved' : 'Saves as you type') + '</span>' +
      '<button class="btn btn-soft" data-act="jrFocusOff">Done</button></div></div><p class="jr-f-hint">Press Esc to leave focus mode</p>';
    document.body.appendChild(f);
    requestAnimationFrame(function () { f.classList.add('open'); var ta = f.querySelector('textarea'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); });
  };
  A.act.jrFocusOff = function () {
    var f = document.getElementById('jr-focus'); if (!f) return;
    f.classList.remove('open'); setTimeout(function () { f.remove(); A.render(); }, 280);
  };
  function focusScene() {
    var t = th();
    if (t === 'summit') return '<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="jfS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0F1720"/><stop offset="1" stop-color="#22344A"/></linearGradient></defs><rect width="1440" height="900" fill="url(#jfS)"/>' +
      (function () { var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, o = ''; for (var i = 0; i < 80; i++) { var x = rnd() * 1440, y = rnd() * 560, big = rnd() > .86; o += '<circle class="jr-star" style="--i:' + (i % 9) + '" cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + (big ? 1.8 : 1) + '" fill="#EDE5D6"/>'; } return o; })() +
      '<path d="M0 700l220-180 160 110 260-240 220 200 140-90 440 260v140H0z" fill="#2E4258"/><path d="M0 780l300-120 220 70 260-110 320 100 340-60v240H0z" fill="#1C3029"/></svg>';
    if (t === 'blush') return '';
    return '<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="jfM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7E4E9"/><stop offset=".6" stop-color="#EEEAF5"/><stop offset="1" stop-color="#E3EEF0"/></linearGradient></defs><rect width="1440" height="900" fill="url(#jfM)"/>' +
      '<circle cx="1180" cy="210" r="70" fill="#FBE8B8" opacity=".8"/><path d="M0 690c260-90 520-100 780-40s460 50 660-30v280H0z" fill="#D5E6CC"/><path d="M0 780c300-70 620-60 900 0s400 20 540-20v160H0z" fill="#B9D7AB"/></svg>';
  }
  var bound = false;
  function bindKeys() {
    if (bound) return; bound = true;
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.getElementById('jr-focus')) { e.stopPropagation(); A.act.jrFocusOff(); }
    }, true);
  }

  // ---------- demo (Maya only): varied entries that answer their own prompts, and a few lines today ----------
  var DEMO = [
    'Walked the long way to work. The light on the river was ridiculous, all silver and pink.',
    'Hard day. Made soup, called my sister, felt better by nine.',
    'Ran further than I meant to. Legs like jelly, very happy.',
    'Read in the bath until the water went cold. No regrets.',
    'Said no to a meeting that could have been an email. Small win, but I felt it.',
    'Quiet Sunday. Cleaned the fridge, of all things, and loved it.',
    'Tried a new bread recipe. Too dense, still ate half of it with butter.',
    'Felt tired and let myself rest. That counts.',
    'Spanish lesson went better than expected. I ordered coffee in my head all afternoon.',
    'Lunch outside for the first time this year. Pigeons were bold.',
    'Grandma told the story about the bicycle again. I want to write it down properly one day.',
    'Phone in the drawer by ten. Slept like a stone.',
    'A bit lonely tonight. Texted Priya and we are getting dinner on Friday.',
    'Booked the Lisbon flights! Now I keep looking at tram maps.',
    'The new job still feels big. But I asked a good question in the meeting today.',
    'Morning yoga, then the whole day felt slower in a good way.'
  ];
  A.seedDemoDay('journal', function (iso, d, r, isToday) {
    if (isToday) { d.j = 'Lisbon in a month. I keep picturing the river at sunset. Also: book the physio, for real this time.'; return; }
    var n = C.diffDays(C.parse('2020-01-01'), C.parse(iso)), pick = DEMO[(n * 7) % DEMO.length];
    if (d.j || r('jy') < .22) d.j = pick;
  });
})();
