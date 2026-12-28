/* Library (screen id: library): a bookshelf you can add to, what you are reading now, and a watch list.
   Saved in the planner store under "s_library": { books: [{id, title, author, status, rating, pages, page, note, done, src}],
   watch: [{id, title, kind, seen, rating, src}], removed: { books: [titles], watch: [titles] } }.
   Starts from window.PLANNER.modules.books (shelf, watch, goal). */
(function () {
  var esc = C.esc, I = Icons.get, A = App, T = A.T;
  var KEY = 's_library', ST = ['want', 'reading', 'done'];
  var WORD = { want: 'Want to read', reading: 'Reading', done: 'Finished' };
  var PAL = {
    meadow: ['#C9706B', '#7C9CC4', '#E1B866', '#8DAE85', '#B59BD3', '#E59C82', '#5E7F7A', '#D9A3B4', '#A6855E', '#6E84A8'],
    blush: ['#8E2F4C', '#D98A9E', '#B85C46', '#E8C9A8', '#7E4E8E', '#6B8A5E', '#C79AA7', '#5E1A2C', '#B9A27A', '#A33E5C'],
    summit: ['#2F5446', '#3B5A73', '#C9652F', '#B0893F', '#5D7491', '#8A3B2E', '#E2D5B9', '#45606E', '#6E5646', '#20384A']
  };
  function theme() { return (A.P && A.P.theme) || 'meadow'; }
  function cfg() { return A.P.mod.books || {}; }
  function uid() { return 'b' + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36); }
  function clean(b) { return { id: uid(), title: String(b.title || 'Untitled'), author: String(b.author || ''), status: ST.indexOf(b.status) >= 0 ? b.status : 'want', rating: Math.max(0, Math.min(5, +b.rating || 0)), pages: Math.max(0, +b.pages || 0), page: Math.max(0, +b.page || 0), note: String(b.note || ''), done: b.status === 'done' ? (b.done || '') : '', src: b.title }; }
  function D() {
    var s = C.store.obj(KEY), old = C.store.state;
    if (!s.removed) s.removed = { books: [], watch: [] };
    var first = !Array.isArray(s.books);
    if (first) { s.books = []; s.watch = []; }
    (cfg().shelf || []).forEach(function (b, i) {
      if (!b || !b.title || s.removed.books.indexOf(b.title) >= 0 || s.books.some(function (x) { return x.src === b.title; })) return;
      var o = clean(b); if (first && old.bookStatus && old.bookStatus[i]) o.status = old.bookStatus[i]; s.books.push(o);
    });
    (cfg().watch || []).forEach(function (w, i) {
      if (!w || !w.title || s.removed.watch.indexOf(w.title) >= 0 || s.watch.some(function (x) { return x.src === w.title; })) return;
      s.watch.push({ id: uid() + i, title: String(w.title), kind: w.kind === 'show' ? 'show' : 'film', seen: !!(w.seen || (first && old.watched && old.watched[i])), rating: +w.rating || 0, src: w.title });
    });
    if (first) {
      (old.booksExtra || []).forEach(function (b) { var o = clean(b); o.src = null; s.books.push(o); });
      (old.watchExtra || []).forEach(function (w) { s.watch.push({ id: uid(), title: w.title, kind: 'film', seen: false, rating: 0 }); });
    }
    return s;
  }
  // kept for Year in review, which counts finished books
  A.books = function () { return D().books.map(function (b, i) { return { i: i, id: b.id, title: b.title, status: b.status }; }); };
  function book(id) { return D().books.filter(function (b) { return b.id === id; })[0]; }
  function film(id) { return D().watch.filter(function (b) { return b.id === id; })[0]; }
  function colour(t) { var p = PAL[theme()]; return p[Math.floor(C.hash('c:' + t) * p.length)]; }
  function light(hex) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (r * 299 + g * 587 + b * 114) / 1000 > 165; }
  function pct(b) { if (b.status === 'done') return 1; var tot = b.pages || 100; return Math.max(0, Math.min(1, (b.page || 0) / tot)); }

  function stars(n, act, id, label) {
    var o = '<span class="lb-stars" role="radiogroup" aria-label="' + (label || 'Rating') + '">';
    for (var i = 1; i <= 5; i++) o += '<button class="lb-star' + (i <= n ? ' on' : '') + '" role="radio" aria-checked="' + (i === n) + '" aria-label="' + i + ' of 5" data-act="' + act + '" data-id="' + id + '" data-v="' + i + '"><svg viewBox="0 0 24 24"><path d="M12 3.8l2.4 5 5.4.6-4 3.7 1.1 5.4L12 15.8l-4.8 2.7 1.1-5.4-4-3.7 5.4-.6z"/></svg></button>';
    return o + '</span>';
  }
  // a cover drawn from the title: colour, motif and type all come from it
  function cover(b, big) {
    var c = colour(b.title), ink = light(c) ? '#2C2A28' : '#FFF8F0', m = Math.floor(C.hash('m:' + b.title) * 4), th = theme();
    var motif = ['<circle cx="60" cy="112" r="26" fill="' + ink + '" opacity=".18"/><circle cx="60" cy="112" r="14" fill="' + ink + '" opacity=".22"/>',
      '<path d="M0 120 q15 -10 30 0 t30 0 t30 0 t30 0 M0 132 q15 -10 30 0 t30 0 t30 0 t30 0" stroke="' + ink + '" stroke-width="2" fill="none" opacity=".3"/>',
      '<path d="M60 92 c18 8 22 30 0 46 c-22 -16 -18 -38 0 -46z M60 98 v38" stroke="' + ink + '" stroke-width="1.6" fill="' + ink + '" fill-opacity=".12" opacity=".5"/>',
      '<path d="M24 136 l20 -34 14 20 10 -12 28 26z" fill="' + ink + '" opacity=".2"/>'][m];
    var words = b.title.split(' '), lines = [], cur = '';
    words.forEach(function (w) { if ((cur + ' ' + w).trim().length > 12 && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
    if (cur) lines.push(cur); lines = lines.slice(0, 4);
    var font = th === 'blush' ? 'var(--font-display)' : 'var(--font-display)';
    return '<svg class="lb-cover' + (big ? ' big' : '') + '" viewBox="0 0 120 170" role="img" aria-label="Cover of ' + esc(b.title) + '">' +
      '<rect width="120" height="170" rx="4" fill="' + c + '"/><rect x="0" y="0" width="9" height="170" fill="#000" opacity=".12"/>' + motif +
      (th === 'blush' ? '<rect x="16" y="10" width="94" height="150" fill="none" stroke="#E9CF9B" stroke-width="1" opacity=".8"/>' : th === 'summit' ? '<rect x="16" y="150" width="88" height="1" fill="' + ink + '" opacity=".4"/>' : '') +
      lines.map(function (l, i) { return '<text x="62" y="' + (32 + i * 16) + '" text-anchor="middle" fill="' + ink + '" style="font-family:' + font + ';font-size:13px">' + esc(l) + '</text>'; }).join('') +
      (b.author ? '<text x="62" y="160" text-anchor="middle" fill="' + ink + '" opacity=".75" style="font-family:var(--font-body);font-size:7.5px;letter-spacing:.08em">' + esc(b.author.toUpperCase()).slice(0, 26) + '</text>' : '') + '</svg>';
  }
  function spine(b, isNew) {
    var h = 70 + Math.floor(C.hash('h:' + b.title) * 26), w = 30 + Math.floor(C.hash('w:' + b.title) * 18), c = colour(b.title), deco = Math.floor(C.hash('d:' + b.title) * 3);
    var label = esc(b.title) + (b.author ? ', ' + esc(b.author) : '') + '. ' + WORD[b.status] + (b.rating ? ', ' + b.rating + ' stars' : '');
    return '<button class="lb-spine st-' + b.status + ' deco-' + deco + (light(c) ? ' lt' : '') + (isNew ? ' new' : '') + '" style="--h:' + h + '%;--w:' + w + 'px;--c:' + c + '" data-act="lbOpen" data-id="' + b.id + '" title="' + label + '" aria-label="' + label + '">' +
      '<span class="lb-t">' + esc(b.title) + '</span>' + (b.status === 'reading' ? '<i class="lb-ribbon"></i>' : '') + (b.status === 'done' && b.rating >= 4 ? '<i class="lb-fav"></i>' : '') + '</button>';
  }
  function shelfDeco(k) {
    var th = theme();
    if (th === 'summit') return k === 0 ? '<svg class="lb-prop lb-lantern" viewBox="0 0 40 70" aria-hidden="true"><path d="M20 2 v8" stroke="#A9B1B4" stroke-width="2"/><circle cx="20" cy="6" r="4" fill="none" stroke="#A9B1B4" stroke-width="2"/><rect x="9" y="12" width="22" height="6" rx="2" fill="#56443A"/><rect x="11" y="18" width="18" height="36" rx="3" fill="#F6CF62" opacity=".85"/><path d="M20 26 c4 5 4 9 0 13 c-4 -4 -4 -8 0 -13z" fill="#E07A3F"/><rect x="9" y="54" width="22" height="8" rx="2" fill="#56443A"/></svg>' :
      '<svg class="lb-prop" viewBox="0 0 50 50" aria-hidden="true"><ellipse cx="25" cy="34" rx="13" ry="15" fill="#8A6A4A"/><path d="M14 28 h22 M13 35 h24 M15 42 h20" stroke="#5E4632" stroke-width="2"/><path d="M25 19 v-8" stroke="#5E4632" stroke-width="2.5"/></svg>';
    if (th === 'blush') return k === 0 ? '<svg class="lb-prop" viewBox="0 0 50 90" aria-hidden="true"><path d="M25 50 C 22 30 14 22 8 12 M25 50 C 27 28 34 18 42 8 M25 50 V 6" stroke="#6B8A5E" stroke-width="1.4" fill="none"/><circle cx="8" cy="12" r="4" fill="#E7A1B3"/><circle cx="42" cy="8" r="4" fill="#D98A9E"/><circle cx="25" cy="6" r="4.5" fill="#F2CBD4"/><circle cx="15" cy="24" r="3" fill="#E7A1B3"/><path d="M14 52 h22 l-3 34 h-16z" fill="#F6E7DF" stroke="#C79AA7"/><path d="M15 64 h20" stroke="#E7A1B3"/></svg>' :
      '<svg class="lb-prop" viewBox="0 0 50 60" aria-hidden="true"><path d="M8 58 l14 -50 6 2 -14 50z" fill="#E9CF9B"/><path d="M8 58 l14 -50" stroke="#B9A27A"/><rect x="26" y="20" width="16" height="38" rx="2" fill="#F2CBD4" stroke="#C79AA7"/></svg>';
    return k === 0 ? '<span class="lb-prop shelf-plant"></span>' : '<svg class="lb-prop" viewBox="0 0 50 60" aria-hidden="true"><path d="M10 58 h30 l-4 -18 h-22z" fill="#E5A285"/><path d="M25 40 c-12 -6 -14 -20 -6 -30 c4 10 6 20 6 30z M25 40 c10 -4 16 -14 12 -26 c-8 6 -12 16 -12 26z" fill="#8DBF86"/></svg>';
  }

  // ---------- render ----------
  A.screen('library', { nav: 'Library', title: 'Library', icon: 'book', group: 'life', rank: 6, when: A.on('books'), render: function (P) {
    var s = D(), tab = A._lbTab || C.query.get('lib') || 'books', th = theme();
    var seg = '<div class="seg lb-tabs" role="tablist"><button role="tab" aria-selected="' + (tab === 'books') + '" class="' + (tab === 'books' ? 'on' : '') + '" data-act="lbTab" data-t="books">' + I('book') + 'Books <em>' + s.books.length + '</em></button>' +
      '<button role="tab" aria-selected="' + (tab === 'watch') + '" class="' + (tab === 'watch' ? 'on' : '') + '" data-act="lbTab" data-t="watch">' + I('camera') + 'Watch list <em>' + s.watch.filter(function (w) { return !w.seen; }).length + '</em></button></div>';
    return A.page({ title: T('Library'), sub: seg, cards: tab === 'books' ? booksCards(s, th) : watchCards(s, th) });
  }, after: function (main) {
    var n = A._lbNew; A._lbNew = null;
    if (n) { var el = main.querySelector('[data-id="' + n + '"]'); if (el) { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); setTimeout(function () { A.sparkle(el, true); }, 420); } }
  } });

  function booksCards(s, th) {
    var goal = +cfg().goal || 12, done = s.books.filter(function (b) { return b.status === 'done'; }), reading = s.books.filter(function (b) { return b.status === 'reading'; });
    var flt = A._lbF || 'all', shown = s.books.filter(function (b) { return flt === 'all' || b.status === flt; });
    // currently reading hero
    var hero;
    if (reading.length) {
      var b = reading[0], f = pct(b), tot = b.pages || 100, more = reading.slice(1);
      hero = { span: 8, leaf: 'L', cls: 'lb-now', title: T(th === 'summit' ? 'In the pack' : 'Currently reading'), body:
        '<div class="lb-now-in"><button class="lb-now-cover" data-act="lbOpen" data-id="' + b.id + '" aria-label="Open ' + esc(b.title) + '">' + cover(b, true) + '</button><div class="lb-now-txt">' +
        '<h3 class="lb-now-t">' + esc(b.title) + '</h3>' + (b.author ? '<p class="lb-by">' + esc(b.author) + '</p>' : '') +
        '<div class="lb-prog"><div class="lb-pbar"><i style="width:' + (f * 100).toFixed(1) + '%"></i></div><span>' + (b.pages ? 'Page <b>' + b.page + '</b> of ' + b.pages : '<b>' + Math.round(f * 100) + '%</b> read') + '</span></div>' +
        '<label class="lb-range"><span class="sr">Where are you?</span><input type="range" min="0" max="' + tot + '" step="1" value="' + (b.page || 0) + '" data-live="lbPage" data-in="lbPageDone" data-id="' + b.id + '" aria-label="How far you are in ' + esc(b.title) + '"></label>' +
        '<div class="btn-row"><button class="btn btn-soft" data-act="lbBump" data-id="' + b.id + '">' + I('plus') + (b.pages ? '10 pages' : '10%') + '</button><button class="btn btn-soft lb-fin" data-act="lbFinish" data-id="' + b.id + '">' + I('check') + 'I finished it</button></div>' +
        (more.length ? '<p class="lb-also">Also on the go: ' + more.map(function (x) { return '<button class="lb-link" data-act="lbOpen" data-id="' + x.id + '">' + esc(x.title) + '</button>'; }).join(', ') + '</p>' : '') + '</div></div>' };
    } else {
      var pick = s.books.filter(function (b) { return b.status === 'want'; })[0];
      hero = { span: 8, leaf: 'L', cls: 'lb-now lb-now-empty', title: T('Currently reading'), body: '<div class="lb-now-in"><div class="lb-ghost" aria-hidden="true"></div><div class="lb-now-txt"><p class="lb-now-t">Nothing on the go.</p><p class="muted">' +
        (pick ? 'How about <b>' + esc(pick.title) + '</b> from your pile?</p><button class="btn btn-soft" data-act="lbStart" data-id="' + pick.id + '">' + I('book') + 'Start reading it</button>' : 'Add a book below and start it whenever you like.</p>') + '</div></div>' };
    }
    var togo = Math.max(0, goal - done.length), weeksLeft = Math.max(1, Math.round((C.daysInYear(A.P.year) - (A.yearStatus().n || 0)) / 7));
    var goalCard = { span: 4, leaf: 'R', cls: 'lb-goal tone-' + (th === 'summit' ? 'peach' : 'lilac'), title: T('Reading goal'), body:
      '<div class="lb-goal-in"><span class="goal-ring">' + C.ring(done.length / goal, 120) + '<b>' + done.length + '</b></span><div><p class="lb-goal-n">of <b>' + goal + '</b> books</p><p class="muted small">' +
      (togo ? togo + ' to go, about one every ' + Math.max(1, Math.round(weeksLeft / togo)) + ' weeks.' : 'Goal reached. Everything from here is a bonus.') + '</p></div></div>' +
      '<div class="lb-dots" aria-hidden="true">' + Array.apply(null, Array(goal)).map(function (_, i) { return '<i class="' + (i < done.length ? 'on' : '') + '" style="--c:' + (done[i] ? colour(done[i].title) : 'transparent') + '"></i>'; }).join('') + '</div>' };
    var chips = '<div class="lb-chips" role="group" aria-label="Show">' + [['all', 'All', s.books.length], ['want', 'Want to read'], ['reading', 'Reading'], ['done', 'Finished']].map(function (c) {
      var n = c[0] === 'all' ? s.books.length : s.books.filter(function (b) { return b.status === c[0]; }).length;
      return '<button class="lb-chip' + (flt === c[0] ? ' on' : '') + '" aria-pressed="' + (flt === c[0]) + '" data-act="lbFilter" data-f="' + c[0] + '">' + c[1] + ' <em>' + n + '</em></button>';
    }).join('') + '</div>';
    var per = window.innerWidth < 600 ? 7 : window.innerWidth < 1100 ? 11 : A.blush() ? 10 : 16, spines = shown.map(function (b) { return spine(b, A._lbNew === b.id); }), rows = Math.max(2, Math.ceil((spines.length + 1) / per)), shelves = '';
    spines.push('<button class="lb-spine lb-addspine" data-act="lbAddOpen" aria-label="Add a book"><span>' + I('plus') + '</span></button>');
    for (var k = 0; k < rows; k++) shelves += '<div class="lb-shelf">' + spines.slice(k * per, (k + 1) * per).join('') + (k < 2 ? shelfDeco(k) : '') + '</div>';
    var shelf = { span: 12, leaf: 'R', cls: 'lb-case-card', title: T(th === 'summit' ? 'The cabin shelf' : th === 'blush' ? 'my bookshelf' : 'Your bookshelf'), aside: chips, body:
      (shown.length || flt === 'all' ? '' : '<p class="empty lb-fempty">Nothing here yet.</p>') + '<div class="lb-case">' + shelves + '</div>' +
      '<p class="muted small lb-hint">Tap a book to rate it, note where you are, or move it along. Spines take their colour from the title.</p>' };
    var add = { span: 12, leaf: 'R', cls: 'lb-addcard', id: 'lb-add', title: T('Add a book'), body:
      '<div class="lb-addrow"><label class="lb-f"><span>Title</span><input id="lb-new-t" placeholder="The book you keep meaning to read" data-enter="lbAdd"></label>' +
      '<label class="lb-f"><span>Author (optional)</span><input id="lb-new-a" placeholder="Who wrote it" data-enter="lbAdd"></label>' +
      '<div class="lb-f"><span>Where does it go?</span><div class="seg lb-st" role="radiogroup">' + ST.map(function (x, i) { return '<button role="radio" aria-checked="' + (i === 0) + '" class="' + (i === 0 ? 'on' : '') + '" data-act="lbNewSt" data-s="' + x + '">' + WORD[x] + '</button>'; }).join('') + '</div></div>' +
      '<button class="btn btn-soft lb-go" data-act="lbAdd">' + I('plus') + 'Put it on the shelf</button></div>' };
    if (A.blush()) { goalCard.leaf = 'L'; }
    if (!s.books.length) shelf.body = '<div class="lb-case lb-case-empty">' + '<div class="lb-shelf"><button class="lb-spine lb-addspine" data-act="lbAddOpen" aria-label="Add a book"><span>' + I('plus') + '</span></button>' + shelfDeco(0) + '</div></div><p class="lb-empty-t">An empty shelf is full of possibility.</p><p class="muted small">Add the first book you want to read this year.</p>';
    return [hero, goalCard, shelf, add];
  }

  function kindIcon(k) {
    return k === 'show' ? '<svg viewBox="0 0 24 24" class="ic" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="6" width="17" height="12" rx="2.5"/><path d="M9 21h6M8.5 2.8 12 6l3.5-3.2"/></svg>' :
      '<svg viewBox="0 0 24 24" class="ic" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="7.5" r="1.8"/><circle cx="12" cy="16.5" r="1.8"/><circle cx="7.5" cy="12" r="1.8"/><circle cx="16.5" cy="12" r="1.8"/></svg>';
  }
  function watchCards(s, th) {
    var flt = A._lbW || 'to', todo = s.watch.filter(function (w) { return !w.seen; }), seen = s.watch.filter(function (w) { return w.seen; });
    var next = todo[0], list = flt === 'to' ? todo : seen;
    var hero = { span: 12, leaf: 'L', cls: 'lb-next', body: next ?
      '<div class="lb-ticket big"><div class="lb-tk-l"><p class="lb-tk-k">' + (th === 'summit' ? 'Tonight at camp' : th === 'blush' ? 'up next' : 'Up next') + '</p><h3 class="lb-tk-t">' + esc(next.title) + '</h3><p class="lb-tk-m">' + kindIcon(next.kind) + (next.kind === 'show' ? 'A show' : 'A film') + ' &middot; ' + todo.length + ' waiting on your list</p></div>' +
      '<div class="lb-tk-r"><span class="lb-admit">' + (th === 'summit' ? 'ADMIT ONE' : 'admit one') + '</span><button class="btn btn-soft" data-act="lbSeen" data-id="' + next.id + '">' + I('check') + 'Watched it</button></div></div>' :
      '<div class="lb-ticket big lb-clear"><div class="lb-tk-l"><p class="lb-tk-k">All caught up</p><h3 class="lb-tk-t">Your list is clear.</h3><p class="lb-tk-m">Add a film or show you have been meaning to see.</p></div></div>' };
    var chips = '<div class="lb-chips" role="group" aria-label="Show"><button class="lb-chip' + (flt === 'to' ? ' on' : '') + '" aria-pressed="' + (flt === 'to') + '" data-act="lbWF" data-f="to">To watch <em>' + todo.length + '</em></button><button class="lb-chip' + (flt === 'seen' ? ' on' : '') + '" aria-pressed="' + (flt === 'seen') + '" data-act="lbWF" data-f="seen">Watched <em>' + seen.length + '</em></button></div>';
    var items = list.length ? '<ul class="lb-wl">' + list.map(function (w, i) {
      return '<li class="lb-ticket' + (w.seen ? ' seen' : '') + '" data-id="' + w.id + '" style="--i:' + i + ';--c:' + colour(w.title) + '"><button class="lb-wtick" data-act="lbSeen" data-id="' + w.id + '" aria-pressed="' + w.seen + '" aria-label="' + (w.seen ? 'Mark ' + esc(w.title) + ' as not watched' : 'Mark ' + esc(w.title) + ' as watched') + '">' + A.check(w.seen) + '</button>' +
        '<div class="lb-wbody"><b>' + esc(w.title) + '</b><span class="lb-kind">' + kindIcon(w.kind) + (w.kind === 'show' ? 'Show' : 'Film') + '</span>' + (w.seen ? stars(w.rating, 'lbWRate', w.id, 'Rate ' + esc(w.title)) : '') + '</div>' +
        '<button class="icon-btn lb-wdel" data-act="lbWDel" data-id="' + w.id + '" aria-label="Remove ' + esc(w.title) + '">' + I('close') + '</button></li>';
    }).join('') + '</ul>' : '<p class="empty">' + (flt === 'to' ? 'Nothing waiting. Add something you have been meaning to watch.' : 'Nothing watched yet. Tick one off and rate it here.') + '</p>';
    var listCard = { span: 8, leaf: 'L', cls: 'lb-wcard', title: T('Watch list'), aside: chips, body: items };
    var add = { span: 4, leaf: 'R', cls: 'lb-addcard lb-wadd', title: T('Add to the list'), body:
      '<label class="lb-f"><span>Title</span><input id="lb-w-t" placeholder="A film or show" data-enter="lbWAdd"></label>' +
      '<div class="lb-f"><span>Which is it?</span><div class="seg lb-st" role="radiogroup"><button role="radio" aria-checked="true" class="on" data-act="lbWKind" data-k="film">' + kindIcon('film') + 'Film</button><button role="radio" aria-checked="false" data-act="lbWKind" data-k="show">' + kindIcon('show') + 'Show</button></div></div>' +
      '<button class="btn btn-soft lb-go" data-act="lbWAdd">' + I('plus') + 'Add to my list</button>' +
      (seen.length ? '<p class="muted small lb-wstat">' + seen.length + ' watched so far' + (seen.filter(function (w) { return w.rating >= 4; }).length ? ', ' + seen.filter(function (w) { return w.rating >= 4; }).length + ' you loved.' : '.') + '</p>' : '') };
    return [hero, listCard, add];
  }

  // ---------- actions ----------
  A.act.lbTab = function (el) { A._lbTab = el.getAttribute('data-t'); A.render(); };
  A.act.lbFilter = function (el) { A._lbF = el.getAttribute('data-f'); A.render(); };
  A.act.lbWF = function (el) { A._lbW = el.getAttribute('data-f'); A.render(); };
  function radio(el) { el.parentNode.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b === el); b.setAttribute('aria-checked', b === el); }); }
  A.act.lbNewSt = radio; A.act.lbWKind = radio; A.act.lbMSt = radio;
  A.act.lbAddOpen = function () { var c = document.getElementById('lb-add'); if (c) { c.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(function () { document.getElementById('lb-new-t').focus({ preventScroll: true }); }, 350); } };
  A.act.lbAdd = function () {
    var t = document.getElementById('lb-new-t'), title = t.value.trim();
    if (!title) { t.focus(); t.classList.add('lb-shake'); setTimeout(function () { t.classList.remove('lb-shake'); }, 450); return; }
    var stb = document.querySelector('#lb-add .lb-st .on'), b = clean({ title: title, author: document.getElementById('lb-new-a').value.trim(), status: stb ? stb.getAttribute('data-s') : 'want' });
    b.src = null; if (b.status === 'done') b.done = C.todayIso();
    D().books.push(b); A._lbF = 'all'; A._lbNew = b.id; A.save(); A.render(); A.toast(title + ' is on the shelf');
  };
  A.act.lbStart = function (el) { var b = book(el.getAttribute('data-id')); if (!b) return; b.status = 'reading'; A.save(); A.render(); A.toast('Enjoy ' + b.title); };
  A.act.lbPage = function (el) {
    var b = book(el.getAttribute('data-id')); if (!b) return; b.page = +el.value;
    var card = el.closest('.lb-now'), f = pct(b);
    card.querySelector('.lb-pbar i').style.width = (f * 100).toFixed(1) + '%';
    card.querySelector('.lb-prog span').innerHTML = b.pages ? 'Page <b>' + b.page + '</b> of ' + b.pages : '<b>' + Math.round(f * 100) + '%</b> read';
  };
  A.act.lbPageDone = function (el) { A.act.lbPage(el); A.save(); var b = book(el.getAttribute('data-id')); if (b && b.page >= (b.pages || 100)) A.act.lbFinish(el); };
  A.act.lbBump = function (el) { var b = book(el.getAttribute('data-id')); if (!b) return; var tot = b.pages || 100; b.page = Math.min(tot, (b.page || 0) + 10); A.save(); if (b.page >= tot) { A.act.lbFinish(el); return; } A.render(); };
  A.act.lbFinish = function (el) {
    var b = book(el.getAttribute('data-id')); if (!b) return;
    b.status = 'done'; b.done = C.todayIso(); if (b.pages) b.page = b.pages; A.save();
    var n = D().books.filter(function (x) { return x.status === 'done'; }).length, goal = +cfg().goal || 12;
    A._lbNew = b.id; A.render();
    A.toast(n === goal ? 'That is ' + n + ' books. Reading goal reached!' : 'Finished ' + b.title + '. Book ' + n + ' of ' + goal + '.');
    setTimeout(function () { A.act.lbOpen({ getAttribute: function () { return b.id; } }, null, true); }, 650);
  };
  A.act.lbOpen = function (el, e, justDone) {
    var b = book(el.getAttribute('data-id')); if (!b) return;
    A.modal('<div class="lb-modal" data-id="' + b.id + '"><div class="lb-m-top">' + cover(b) + '<div><h2 class="ct">' + esc(b.title) + '</h2>' + (b.author ? '<p class="lb-by">' + esc(b.author) + '</p>' : '') +
      (justDone ? '<p class="lb-cheer">Another one read. How was it?</p>' : '') +
      '<div class="lb-mrate"><span class="muted small">Your rating</span>' + stars(b.rating, 'lbRate', b.id, 'Rate ' + esc(b.title)) + '</div></div></div>' +
      '<div class="lb-f"><span>Where is it?</span><div class="seg lb-st lb-mst" role="radiogroup">' + ST.map(function (x) { return '<button role="radio" aria-checked="' + (b.status === x) + '" class="' + (b.status === x ? 'on' : '') + '" data-act="lbMSt" data-s="' + x + '">' + WORD[x] + '</button>'; }).join('') + '</div></div>' +
      '<div class="lb-m2"><label class="lb-f"><span>Title</span><input id="lb-m-t" value="' + esc(b.title) + '"></label><label class="lb-f"><span>Author</span><input id="lb-m-a" value="' + esc(b.author) + '"></label></div>' +
      '<div class="lb-m2"><label class="lb-f"><span>Page you are on</span><input id="lb-m-p" type="number" min="0" value="' + (b.page || 0) + '"></label><label class="lb-f"><span>Pages in total</span><input id="lb-m-n" type="number" min="0" value="' + (b.pages || '') + '" placeholder="optional"></label></div>' +
      '<label class="lb-f"><span>A line to remember it by</span><textarea id="lb-m-note" rows="2" placeholder="A quote, a feeling, who recommended it">' + esc(b.note) + '</textarea></label>' +
      '<div class="btn-row lb-mrow"><button class="btn btn-soft" data-act="lbSave" data-id="' + b.id + '">' + I('check') + 'Save</button><button class="btn btn-quiet lb-del" data-act="lbDel" data-id="' + b.id + '">Remove from shelf</button></div></div>');
  };
  A.act.lbRate = function (el) {
    var b = book(el.getAttribute('data-id')), v = +el.getAttribute('data-v'); if (!b) return;
    b.rating = b.rating === v ? 0 : v; A.save();
    el.parentNode.querySelectorAll('.lb-star').forEach(function (s, i) { s.classList.toggle('on', i < b.rating); s.setAttribute('aria-checked', i + 1 === b.rating); });
    if (b.rating === 5) A.sparkle(el);
  };
  A.act.lbSave = function (el) {
    var b = book(el.getAttribute('data-id')); if (!b) return;
    var st = document.querySelector('.lb-mst .on'), ns = st ? st.getAttribute('data-s') : b.status;
    if (ns === 'done' && b.status !== 'done') b.done = C.todayIso();
    b.status = ns; b.title = document.getElementById('lb-m-t').value.trim() || b.title; b.author = document.getElementById('lb-m-a').value.trim();
    b.pages = Math.max(0, Math.round(+document.getElementById('lb-m-n').value || 0)); b.page = Math.max(0, Math.round(+document.getElementById('lb-m-p').value || 0));
    if (b.pages && b.page > b.pages) b.page = b.pages;
    b.note = document.getElementById('lb-m-note').value; A.save(); A.act.closeModal(); A.toast('Saved');
  };
  A.act.lbDel = function (el) {
    if (!el.classList.contains('sure')) { el.classList.add('sure'); el.textContent = 'Tap again to remove it'; return; }
    var s = D(), b = book(el.getAttribute('data-id')); if (!b) return;
    if (b.src) s.removed.books.push(b.src);
    s.books = s.books.filter(function (x) { return x !== b; }); A.save(); A.act.closeModal(); A.toast('Removed ' + b.title);
  };
  A.act.lbSeen = function (el) {
    var w = film(el.getAttribute('data-id')); if (!w) return;
    w.seen = !w.seen; A.save();
    if (w.seen) { A.toast(w.title + ' watched. Give it some stars.'); A._lbW = 'seen'; A._lbNew = w.id; }
    A.render();
  };
  A.act.lbWRate = function (el) {
    var w = film(el.getAttribute('data-id')), v = +el.getAttribute('data-v'); if (!w) return;
    w.rating = w.rating === v ? 0 : v; A.save();
    el.parentNode.querySelectorAll('.lb-star').forEach(function (s, i) { s.classList.toggle('on', i < w.rating); s.setAttribute('aria-checked', i + 1 === w.rating); });
  };
  A.act.lbWDel = function (el) {
    var s = D(), w = film(el.getAttribute('data-id')); if (!w) return;
    var li = el.closest('li'); if (li) li.classList.add('gone');
    setTimeout(function () { if (w.src) s.removed.watch.push(w.src); s.watch = s.watch.filter(function (x) { return x !== w; }); A.save(); A.render(); A.toast('Removed ' + w.title); }, 260);
  };
  A.act.lbWAdd = function () {
    var t = document.getElementById('lb-w-t'), title = t.value.trim();
    if (!title) { t.focus(); t.classList.add('lb-shake'); setTimeout(function () { t.classList.remove('lb-shake'); }, 450); return; }
    var k = document.querySelector('.lb-wadd .lb-st .on'), w = { id: uid(), title: title, kind: k ? k.getAttribute('data-k') : 'film', seen: false, rating: 0 };
    D().watch.push(w); A._lbW = 'to'; A._lbNew = w.id; A.save(); A.render(); A.toast(title + ' added to your list');
  };

  // ---------- Maya's demo: authors, pages, ratings ----------
  A.seedDemoFor('library', function () {
    var s = D(), meta = {
      'Tomorrow, and Tomorrow, and Tomorrow': ['Gabrielle Zevin', 5], 'Braiding Sweetgrass': ['Robin Wall Kimmerer', 5], 'The Midnight Library': ['Matt Haig', 3], 'Four Thousand Weeks': ['Oliver Burkeman', 0, 288, 164],
      'Piranesi': ['Susanna Clarke'], 'Klara and the Sun': ['Kazuo Ishiguro'], 'The Overstory': ['Richard Powers', 4], 'A Gentleman in Moscow': ['Amor Towles'], 'Small Things Like These': ['Claire Keegan', 4], 'Lessons in Chemistry': ['Bonnie Garmus'], 'The Hobbit': ['J.R.R. Tolkien']
    };
    s.books.forEach(function (b) { var m = meta[b.title]; if (!m) return; b.author = b.author || m[0]; if (m[1]) b.rating = m[1]; if (m[2]) { b.pages = m[2]; b.page = m[3]; } });
    var fb = s.books.filter(function (b) { return b.title === 'Four Thousand Weeks'; })[0]; if (fb) fb.note = 'Recommended by my sister. Already changing how I plan.';
    s.watch.forEach(function (w) { if (w.title === 'Past Lives') { w.seen = true; w.rating = 5; } });
  });
})();
