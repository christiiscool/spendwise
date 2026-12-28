/* Settings and backup (screen id: settings), plus the first-run welcome.
   Saved: theme in the store's "settings.theme" (read by main.js at start); this section's own bits in "s_settings"
   ({ lastBackup }); the welcome flag in localStorage "yyp.welcomed"; a safety copy before a reset or restore in "yyp.undo". */
(function () {
  var esc = C.esc, I = Icons.get, A = App;
  var UNDO = 'yyp.undo', WELCOMED = 'yyp.welcomed';
  function own() { return C.store.obj('s_settings'); }
  function ls(k, v) { k = C.storageKey + ':' + k; try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; }
  function theme() { return (A.P && A.P.theme) || 'meadow'; }
  function niceDate(iso) { if (!iso) return ''; var d = C.parse(iso.slice(0, 10)), n = C.diffDays(d, C.today()); return n === 0 ? 'today' : n === 1 ? 'yesterday' : n < 7 ? n + ' days ago' : C.short(d) + (d.getFullYear() !== C.today().getFullYear() ? ' ' + d.getFullYear() : ''); }

  // ---------- live previews of the three themes ----------
  var PREVIEW = {
    meadow: '<svg viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#F1F3EC"/><rect width="70" height="200" fill="#F7F8F3"/><text x="12" y="26" font-family="Fraunces, Georgia, serif" font-size="17" fill="#2C3A31">2027</text>' +
      [44, 58, 72, 86, 100, 114].map(function (y, i) { return '<rect x="12" y="' + y + '" width="' + (36 + (i * 7) % 14) + '" height="5" rx="2.5" fill="' + (i ? '#D5DBD3' : '#FFFFFF') + '"/>'; }).join('') +
      '<defs><linearGradient id="pvm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A8CBEA"/><stop offset="1" stop-color="#DCEBF3"/></linearGradient></defs>' +
      '<rect x="80" y="10" width="230" height="92" rx="12" fill="url(#pvm)"/><circle cx="282" cy="30" r="11" fill="#FBEFB4"/><path d="M80 78 q50 -22 110 -6 t120 -8 V90 a12 12 0 0 1 -12 12 H92 a12 12 0 0 1 -12 -12z" fill="#9DC69A"/><path d="M80 86 q60 -14 120 0 t110 -2 V90 a12 12 0 0 1 -12 12 H92 a12 12 0 0 1 -12 -12z" fill="#78B06E"/>' +
      '<path d="M228 64 l9 -8 9 8 v10 h-18z" fill="#FFF"/><path d="M226 64 l11 -10 11 10" fill="none" stroke="#D9675A" stroke-width="3"/><text x="94" y="40" font-family="Fraunces, Georgia, serif" font-size="16" fill="#26352B">Good morning</text>' +
      '<rect x="80" y="110" width="150" height="80" rx="12" fill="#FFF"/><rect x="238" y="110" width="72" height="80" rx="12" fill="#E1ECF7"/>' +
      [0, 1, 2].map(function (i) { return '<rect x="' + (90 + i * 46) + '" y="124" width="40" height="28" rx="8" fill="' + ['#E1EDDD', '#ECE6F7', '#F9E2E7'][i] + '"/><circle cx="' + (118 + i * 46) + '" cy="146" r="4" fill="' + ['#9CCB8C', '#B9A3E6', '#F29EB2'][i] + '"/>'; }).join('') +
      '<rect x="252" y="122" width="16" height="50" rx="3" fill="none" stroke="#A3B9C8" stroke-width="2"/><rect x="254" y="144" width="12" height="26" fill="#74B3DD"/></svg>',
    blush: '<svg viewBox="0 0 320 200" aria-hidden="true"><defs><pattern id="pvb" width="20" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#F2C4CC"/><rect x="10" width="10" height="10" fill="#FBE8EB"/></pattern></defs><rect width="320" height="200" fill="url(#pvb)"/>' +
      '<rect x="10" y="12" width="58" height="176" rx="3" fill="#FFFCF8"/><text x="16" y="34" font-family="Allura, cursive" font-size="20" fill="#5E1A2C">2027</text>' + [50, 64, 78, 92, 106].map(function (y, i) { return '<rect x="18" y="' + y + '" width="' + (30 + i * 3) + '" height="3" rx="1.5" fill="' + (i ? '#EFD9DE' : '#F2CBD4') + '"/>'; }).join('') +
      '<rect x="78" y="10" width="112" height="180" rx="4" fill="#FFFCF8"/><rect x="196" y="10" width="116" height="180" rx="4" fill="#FFFCF8"/>' +
      [30, 46, 62, 78, 94, 110, 126, 142, 158, 174].map(function (y) { return '<path d="M80 ' + y + ' h108 M198 ' + y + ' h112" stroke="rgba(176,92,112,.14)"/>'; }).join('') +
      [18, 34, 50, 66, 82, 98, 114, 130, 146, 162, 178].map(function (y) { return '<circle cx="193" cy="' + y + '" r="3" fill="#FFF" stroke="#B9A3A8" stroke-width="1.2"/>'; }).join('') +
      '<text x="88" y="52" font-family="Allura, cursive" font-size="30" fill="#5E1A2C">your</text><text x="96" y="86" font-family="Allura, cursive" font-size="34" fill="#5E1A2C">2027</text>' +
      '<g transform="rotate(-6 130 140)"><rect x="96" y="112" width="58" height="54" fill="#FFF" stroke="#EADCDC"/><rect x="101" y="117" width="48" height="36" fill="#F6C9B8"/><path d="M101 145 h48 v8 h-48z" fill="#8FC1D9"/></g><rect x="120" y="108" width="26" height="8" fill="#F2CBD4" opacity=".9" transform="rotate(-8 133 112)"/>' +
      '<text x="208" y="36" font-family="Allura, cursive" font-size="22" fill="#5E1A2C">habits</text>' + [52, 70, 88].map(function (y, i) { return '<rect x="208" y="' + (y - 8) + '" width="10" height="10" fill="none" stroke="#5E1A2C"/>' + (i < 2 ? '<path d="M209 ' + (y - 3) + ' l3 3 6 -7" fill="none" stroke="#5E1A2C" stroke-width="1.5"/>' : '') + '<rect x="224" y="' + (y - 5) + '" width="' + (50 - i * 8) + '" height="4" rx="2" fill="#E7C3CC"/>'; }).join('') +
      '<text x="208" y="122" font-family="Allura, cursive" font-size="22" fill="#5E1A2C">drink water</text><rect x="210" y="132" width="16" height="34" rx="2" fill="none" stroke="#8E4459" stroke-width="1.5"/><rect x="212" y="148" width="12" height="16" fill="#D98A9E"/><rect x="236" y="146" width="44" height="14" rx="2" fill="#6E1F35"/></svg>',
    summit: '<svg viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#18222D"/><rect width="70" height="200" fill="#1B2631"/><text x="12" y="26" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="17" fill="#EDE5D6">2027</text>' +
      [44, 58, 72, 86, 100, 114].map(function (y, i) { return '<rect x="12" y="' + y + '" width="' + (36 + (i * 7) % 14) + '" height="5" rx="2.5" fill="' + (i ? '#2E3B48' : '#E07A3F') + '"/>'; }).join('') +
      '<defs><linearGradient id="pvs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6E97C2"/><stop offset="1" stop-color="#B7CCE0"/></linearGradient></defs>' +
      '<rect x="80" y="10" width="230" height="92" rx="10" fill="url(#pvs)"/><circle cx="292" cy="26" r="8" fill="#FBF3D9"/><path d="M80 80 L130 44 L160 62 L210 26 L250 54 L280 38 L310 58 V92 a10 10 0 0 1 -10 10 H90 a10 10 0 0 1 -10 -10z" fill="#5D7491"/><path d="M205 30 l5 -4 5 4 -5 3z M276 41 l4 -3 4 3z" fill="#FFF"/>' +
      '<path d="M80 88 L100 74 L110 82 L130 70 L150 84 L170 72 L190 86 L220 74 L250 86 L280 76 L310 86 V92 a10 10 0 0 1 -10 10 H90 a10 10 0 0 1 -10 -10z" fill="#2F5446"/><path d="M210 26 v-12 l8 3 -8 3" fill="#E07A3F" stroke="#E07A3F"/>' +
      '<path d="M190 70 q8 -14 14 -30" stroke="#F6CF62" stroke-dasharray="2 3" fill="none"/><text x="94" y="40" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="15" fill="#FFF">Good morning</text>' +
      '<rect x="80" y="110" width="150" height="80" rx="10" fill="#212E3B" stroke="rgba(237,229,214,.1)"/><rect x="238" y="110" width="72" height="80" rx="10" fill="#EDE4D1"/>' +
      [0, 1, 2].map(function (i) { return '<rect x="' + (90 + i * 46) + '" y="124" width="40" height="28" rx="6" fill="' + ['#22392F', '#2B2D44', '#3A2A23'][i] + '"/><rect x="' + (114 + i * 46) + '" y="136" width="6" height="11" rx="2" fill="' + (i < 2 ? '#F6CF62' : '#55626C') + '"/>'; }).join('') +
      '<path d="M246 130 h50 M246 142 h40 M246 154 h46" stroke="#1F2A36" stroke-width="3" stroke-linecap="round" opacity=".5"/><circle cx="250" cy="174" r="6" fill="#E07A3F"/></svg>'
  };
  var THEMES = [['meadow', 'Meadow', 'Soft and illustrated. A little world whose sky follows the time of day.'], ['blush', 'Blush', 'A paper notebook on pink striped fabric, written in burgundy ink.'], ['summit', 'Summit', 'Mountains, navy and pine, like an outdoor field journal.']];

  // little drawing for the backup card, one per theme
  function backupArt() {
    var t = theme();
    if (t === 'blush') return '<svg viewBox="0 0 140 110" class="st-art" aria-hidden="true"><path d="M14 30 h112 v66 h-112z" fill="#FFF6F6" stroke="#B9A3A8"/><path d="M14 30 l56 40 56 -40" fill="none" stroke="#B9A3A8"/><path d="M14 96 l42 -32 M126 96 l-42 -32" stroke="#E7C3CC"/><circle cx="70" cy="70" r="14" fill="#8E2F4C"/><path d="M63 70 c4 -6 10 -6 14 0 c-4 6 -10 6 -14 0z" fill="none" stroke="#E7A1B3" stroke-width="1.4"/><path d="M96 20 c4 -10 16 -10 18 2" fill="none" stroke="#6B8A5E"/><circle cx="114" cy="22" r="4" fill="#E7A1B3"/></svg>';
    if (t === 'summit') return '<svg viewBox="0 0 140 110" class="st-art" aria-hidden="true"><path d="M8 100 L46 50 L64 70 L92 30 L132 100z" fill="#2F5446"/><path d="M86 38 l6 -8 6 8z" fill="#EDE5D6"/><rect x="36" y="62" width="60" height="40" rx="6" fill="#B0893F"/><rect x="36" y="62" width="60" height="12" rx="4" fill="#8A6A2F"/><rect x="60" y="70" width="12" height="10" rx="2" fill="#EDE5D6"/><path d="M40 86 h52 M40 94 h52" stroke="#8A6A2F"/><circle cx="114" cy="22" r="8" fill="#F6CF62" opacity=".85"/></svg>';
    return '<svg viewBox="0 0 140 110" class="st-art" aria-hidden="true"><ellipse cx="70" cy="102" rx="54" ry="6" fill="rgba(46,70,52,.1)"/><path d="M38 40 h64 v52 a10 10 0 0 1 -10 10 h-44 a10 10 0 0 1 -10 -10z" fill="#E1ECF7" stroke="#A3B9BC" stroke-width="2"/><rect x="34" y="30" width="72" height="12" rx="4" fill="#CFAE86"/>' +
      '<circle cx="58" cy="70" r="7" fill="#F29EB2"/><circle cx="76" cy="80" r="6" fill="#F2C46A"/><circle cx="84" cy="62" r="6" fill="#B9A3E6"/><circle cx="64" cy="88" r="5" fill="#9CCB8C"/><circle cx="52" cy="84" r="4" fill="#8DB8E6"/><path d="M110 92 c0 -16 6 -24 14 -28 c-2 10 -6 18 -14 28z" fill="#8DBF86"/></svg>';
  }
  function stats() {
    var s = C.store.state || {}, days = s.days || {}, n = 0, ticks = 0, pages = 0, seen = {};
    // stored days, plus (in the demo) the days that are filled in as they are read
    var keys = Object.keys(days), y = A.P.year, d0 = C.parse(y + '-01-01'), t = C.today();
    for (var i = 0; i < 366; i++) { var x = C.addDays(d0, i); if (x > t || x.getFullYear() !== y) break; keys.push(C.iso(x)); }
    keys.forEach(function (k) { if (seen[k]) return; seen[k] = 1; var d = C.store.day(k) || {}, any = false; if (d.h) { var c = Object.keys(d.h).filter(function (h) { return d.h[h]; }).length; ticks += c; if (c) any = true; } if (d.j && String(d.j).trim()) { pages++; any = true; } if (d.mood || d.water || (d.top3 && d.top3.length) || d.grat) any = true; if (any) n++; });
    var L = s.s_learning || {}, B = s.s_library || {};
    return [[n, n === 1 ? 'day with something in it' : 'days with something in them'], [ticks, ticks === 1 ? 'habit tick' : 'habit ticks'], [pages, pages === 1 ? 'journal page' : 'journal pages'], [(B.books || []).length, 'books on your shelf'], [(L.log || []).length, 'practice sessions']].filter(function (x, i) { return x[0] || i < 2; });
  }

  // ---------- render ----------
  A.screen('settings', { nav: 'Settings', title: 'Settings and backup', icon: 'sliders', group: 'none', render: function (P) {
    var t = theme(), o = own(), undo = ls(UNDO);
    var picks = THEMES.map(function (x) {
      var on = t === x[0];
      return '<button class="st-pick st-' + x[0] + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-act="stTheme" data-t="' + x[0] + '"><span class="st-prev">' + PREVIEW[x[0]] + '</span>' +
        '<span class="st-pick-t"><b>' + x[1] + '</b>' + (on ? '<em>' + I('check') + 'In use</em>' : '<em class="try">Try it</em>') + '</span><small>' + x[2] + '</small></button>';
    }).join('');
    var probs = (A.problems || []).length ? '<div class="note warn"><b>my-planner.js needs a fix:</b><ul>' + A.problems.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul><p>Ask Claude: "fix my planner file".</p></div>' : '';
    var st = stats();
    var cards = [
      { title: A.T('How it looks'), span: 12, leaf: 'L', cls: 'st-look', aside: '<span class="muted small">Changes straight away. Your writing stays put.</span>', body: '<div class="st-picks" role="radiogroup" aria-label="Theme">' + picks + '</div>' + probs },
      { title: A.T('Your backup'), span: 7, leaf: 'R', cls: 'st-backup', body:
        '<div class="st-bk-in">' + backupArt() + '<div><p class="st-bk-lead">Your Meadow entries sync to your private Spendwise account. Download a backup to keep a separate copy.</p>' +
        '<ul class="st-stats">' + st.map(function (x) { return '<li><b>' + x[0] + '</b> ' + x[1] + '</li>'; }).join('') + '</ul>' +
        '<p class="st-last">' + I('clock') + (o.lastBackup ? 'Last backup ' + niceDate(o.lastBackup) + '.' : 'No backup yet. It takes a second.') + '</p></div></div>' +
        '<div class="btn-row st-bk-btns"><button class="btn btn-soft st-main" data-act="stExport">' + I('download') + 'Download backup</button>' +
        '<button class="btn btn-soft st-quiet" data-act="stPick">' + I('upload') + 'Restore a backup</button><input type="file" id="st-file" accept=".json,application/json" data-in="stImport" hidden></div>' +
        '<p class="muted small">Tip: download one now and then, or to move your planner to another computer.</p>' },
      { title: A.T('Start fresh'), span: 5, leaf: 'R', cls: 'st-fresh', body:
        '<p>Clears your Meadow tracking from your account, so you can begin again.</p><p class="muted small">Your Spendwise budget and Plan calendar are saved separately.</p>' +
        '<button class="btn st-danger" data-act="stResetOpen">' + I('close') + 'Clear my tracking...</button>' +
        (undo ? '<div class="st-undo"><p class="small">A safety copy from ' + esc(niceDate(JSON.parse(undo).at)) + ' is kept.</p><button class="btn btn-soft" data-act="stUndo">' + I('left') + 'Bring it back</button></div>' : '') },
      { title: 'Spendwise account', span: 12, leaf: 'L', cls: 'st-help', body:
        '<div class="st-help-in"><div><p id="spendwise-settings-sync" role="status">' + esc(window.SpendwiseMeadowStatus || '') + '</p>' +
        '<p class="muted small">Vision board photos also sync to your private Spendwise account.</p>' +
        '<div class="btn-row"><button class="btn btn-soft" data-act="spendwiseRetry">Sync now</button><a class="btn btn-soft" id="spendwise-sync-signin" href="/signin-with-chatgpt?return_to=%2Fapp%23%2Fsettings" hidden>Sign in to sync</a><button class="btn btn-soft" id="spendwise-cloud-copy" data-act="spendwiseCloudCopy" hidden>Load account copy</button><a class="btn btn-soft" href="#/money">Install &amp; offline in Money</a><a class="btn btn-soft" href="/workbench">Open your previous workspace</a></div></div>' +
        '<div class="st-help-r"><button class="btn btn-soft" data-act="stWelcome">' + I('spark') + 'Show the welcome again</button></div></div>' }];
    return A.page({ title: A.T('Settings and backup'), sub: P.demo ? 'Make it look how you like, and keep a copy of everything safe.' : 'Your planner, made for ' + esc(P.name) + '. Make it look how you like, and keep a copy safe.', cards: cards });
  } });

  // ---------- theme ----------
  A.act.stTheme = function (el) {
    var t = el.getAttribute('data-t'); if (t === theme()) return;
    C.store.obj('settings').theme = t; A.save();
    try { var u = new URL(location.href); if (u.searchParams.has('theme')) { u.searchParams.delete('theme'); history.replaceState(null, '', u.toString()); } } catch (e) { }
    var root = document.documentElement, reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function swap() { A.P.theme = t; root.setAttribute('data-theme', t); A.render(); var b = document.querySelector('.st-pick.on'); if (b) { b.focus({ preventScroll: true }); A.sparkle(b, true); } A.toast({ meadow: 'Meadow it is. Fresh air.', blush: 'Blush it is. Pen at the ready.', summit: 'Summit it is. Onwards and upwards.' }[t]); }
    if (reduce) { swap(); return; }
    root.classList.add('st-anim', 'st-fading'); setTimeout(function () { swap(); setTimeout(function () { root.classList.remove('st-fading'); setTimeout(function () { root.classList.remove('st-anim'); }, 260); }, 30); }, 220);
  };
  // the old act name, in case anything still uses it
  A.act.theme = A.act.stTheme;

  // ---------- backup ----------
  A.act.stExport = function () {
    own().lastBackup = C.todayIso(); A.save();
    var b = new Blob([C.store.exportJSON()], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'planner-backup-' + C.todayIso() + '.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    A.render(); A.toast('Backup saved to your Downloads folder');
  };
  A.act.export = A.act.stExport;
  A.act.stPick = function () { var f = document.getElementById('st-file'); if (f) f.click(); };
  function safety() { ls(UNDO, JSON.stringify({ at: C.todayIso(), data: C.store.exportJSON() })); }
  A.act.stImport = function (el) {
    var f = el.files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () {
      var o; try { o = JSON.parse(r.result); if (!o || typeof o !== 'object' || !o.days) throw 0; } catch (e) { A.modal('<h2 class="ct">That file is not a backup</h2><p>It should be a file called something like <b>planner-backup-2027-03-01.json</b>, made with "Download backup". Nothing has changed.</p><button class="btn btn-soft" data-act="closeModal">OK</button>'); el.value = ''; return; }
      var days = Object.keys(o.days).filter(function (k) { return o.days[k] && Object.keys(o.days[k]).length; }).sort();
      A._stPending = r.result; el.value = '';
      A.modal('<h2 class="ct">' + A.T('Restore this backup?') + '</h2><div class="st-restore"><p><b>' + esc(f.name) + '</b></p><ul class="st-stats">' +
        '<li><b>' + days.length + '</b> days of notes and ticks</li>' + (days.length ? '<li>from <b>' + C.short(C.parse(days[0])) + '</b> to <b>' + C.short(C.parse(days[days.length - 1])) + '</b></li>' : '') +
        ((o.s_library || {}).books ? '<li><b>' + o.s_library.books.length + '</b> books</li>' : '') + '</ul>' +
        '<p class="muted">This replaces the Meadow data in your Spendwise account. A safety copy of the current version is kept, so you can bring it back from Settings.</p>' +
        '<div class="btn-row"><button class="btn btn-soft st-main" data-act="stRestore">' + I('upload') + 'Yes, restore it</button><button class="btn btn-quiet" data-act="closeModal">Keep what I have</button></div></div>');
    };
    r.readAsText(f);
  };
  A.act.import = A.act.stImport;
  A.act.stRestore = function () {
    if (!A._stPending) return; safety();
    try { C.store.importJSON(A._stPending); A._stPending = null; A.act.closeModal(); A.toast('Backup restored. Welcome back.'); } catch (e) { A.toast(e.message); }
  };

  // ---------- reset ----------
  A.act.stResetOpen = function () {
    A.modal('<h2 class="ct">' + A.T('Clear your tracking?') + '</h2><div class="st-reset">' +
      '<div class="st-warn">' + I('spark') + '<p>This removes Meadow habits, goals, journal pages, lists and notes from your account. Your Spendwise Money and Plan data stays.</p></div>' +
      '<p>If you might want any of it later, download a backup first.</p><button class="btn btn-soft" data-act="stExport">' + I('download') + 'Download a backup first</button>' +
      '<label class="st-check"><input type="checkbox" id="st-sure" data-in="stSure"><span>I understand. Clear it.</span></label>' +
      '<div class="btn-row"><button class="btn st-danger" id="st-go" data-act="stReset" disabled>Clear my tracking</button><button class="btn btn-quiet" data-act="closeModal">Never mind</button></div></div>');
  };
  A.act.stSure = function (el) { document.getElementById('st-go').disabled = !el.checked; };
  A.act.stReset = function (el) {
    if (el.disabled) return;
    var keep = (C.store.state.settings || {}).theme; safety();
    C.store.reset(); if (keep) C.store.obj('settings').theme = keep; C.store.save();
    A.act.closeModal(); A.toast('All clear. A fresh start.');
  };
  A.act.reset = A.act.stResetOpen;
  A.act.stUndo = function () {
    var u = ls(UNDO); if (!u) return;
    try { var o = JSON.parse(u); C.store.importJSON(o.data); ls(UNDO, null); A.render(); A.toast('Brought back from ' + niceDate(o.at)); } catch (e) { A.toast('Could not bring that copy back'); }
  };
  A.act.stCopy = function (el) {
    var q = el.getAttribute('data-q');
    function done() { el.classList.add('copied'); A.toast('Copied. Paste it into Claude Code.'); setTimeout(function () { el.classList.remove('copied'); }, 1400); }
    try { navigator.clipboard.writeText(q).then(done, function () { A.toast('Say to Claude: "' + q + '"'); }); } catch (e) { A.toast('Say to Claude: "' + q + '"'); }
  };

  // ---------- first-run welcome ----------
  var STEPS = [
    ['Tap to tick', 'Your day lives on Today. Tick habits, pour a glass of water, jot a line. Everything saves by itself.',
      '<svg viewBox="0 0 120 90" aria-hidden="true"><rect x="14" y="14" width="92" height="62" rx="12" fill="var(--t-sage)"/><circle cx="38" cy="45" r="13" fill="var(--a-sage)" class="wl-pop"/><path d="M32 45 l5 5 9 -10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="wl-tick"/><rect x="58" y="38" width="36" height="6" rx="3" fill="var(--a-sage)" opacity=".5"/><rect x="58" y="50" width="24" height="5" rx="2.5" fill="var(--a-sage)" opacity=".3"/></svg>'],
    ['It is all yours', 'Your entries sync to your private Spendwise account. You can also download a backup from Settings.',
      '<svg viewBox="0 0 120 90" aria-hidden="true"><rect x="30" y="34" width="60" height="44" rx="10" fill="var(--t-lilac)"/><path d="M44 34 v-8 a16 16 0 0 1 32 0 v8" fill="none" stroke="var(--a-lilac)" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="54" r="6" fill="var(--a-lilac)"/><rect x="58" y="56" width="4" height="12" rx="2" fill="var(--a-lilac)"/></svg>'],
    ['Plan and manage spending', 'Use Plan for your calendar and tasks. Open Money to see your existing budget and transactions.',
      '<svg viewBox="0 0 120 90" aria-hidden="true"><rect x="12" y="18" width="70" height="34" rx="14" fill="var(--t-peach)"/><path d="M26 52 l-4 12 14 -12" fill="var(--t-peach)"/><rect x="24" y="30" width="40" height="5" rx="2.5" fill="var(--a-peach)" opacity=".6"/><rect x="24" y="40" width="26" height="4" rx="2" fill="var(--a-peach)" opacity=".4"/><path d="M92 30 c.6 4.4 2.1 5.9 6.5 6.5 -4.4.6-5.9 2.1-6.5 6.5 -.6-4.4-2.1-5.9-6.5-6.5 4.4-.6 5.9-2.1 6.5-6.5z" fill="var(--a-peach)" class="wl-spark"/><path d="M100 54 c.4 2.8 1.3 3.7 4 4 -2.7.4-3.6 1.3-4 4 -.4-2.7-1.3-3.6-4-4 2.7-.3 3.6-1.2 4-4z" fill="var(--a-sand)" class="wl-spark"/></svg>']
  ];
  function welcome() {
    if (document.getElementById('wl')) return;
    var P = A.P, w = document.createElement('div');
    w.id = 'wl'; w.className = 'wl'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'wl-t');
    w.innerHTML = '<div class="wl-card"><p class="wl-hi">' + (P.demo ? 'Welcome' : 'Hello, ' + esc(P.name)) + '</p><h2 id="wl-t" class="wl-t">' + A.T('Your ' + P.year + ' planner is ready') + '</h2>' +
      '<p class="wl-sub">Three things to know, then it is all yours.</p><ol class="wl-steps">' + STEPS.map(function (s, i) { return '<li style="--i:' + i + '"><span class="wl-art">' + s[2] + '</span><span class="wl-n">' + (i + 1) + '</span><b>' + s[0] + '</b><p>' + s[1] + '</p></li>'; }).join('') + '</ol>' +
      '<div class="wl-foot"><button class="btn btn-soft wl-go" data-wl="go">' + I('check') + 'Let\'s begin</button><button class="btn btn-quiet" data-wl="settings">Settings and backup</button></div></div>';
    document.body.appendChild(w);
    requestAnimationFrame(function () { w.classList.add('open'); });
    var go = w.querySelector('.wl-go'); setTimeout(function () { go.focus({ preventScroll: true }); }, 80);
    function close(where) {
      ls(WELCOMED, C.todayIso()); w.classList.remove('open'); document.removeEventListener('keydown', key, true);
      setTimeout(function () { w.remove(); }, 320);
      if (where === 'settings') location.hash = '#/settings';
    }
    function key(e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      if (e.key === 'Tab') { var f = w.querySelectorAll('button'), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    }
    document.addEventListener('keydown', key, true);
    w.addEventListener('click', function (e) { var b = e.target.closest('[data-wl]'); if (b) close(b.getAttribute('data-wl')); else if (e.target === w) close(); });
  }
  A.showWelcome = welcome;
  A.act.stWelcome = function () { welcome(); };
  // show it once on a person's own new planner (never on the demo unless ?welcome is in the address)
  var start = A.start;
  A.start = function () {
    start.apply(this, arguments);
    var q = C.query.has('welcome');
    if (q || (!A.P.demo && !ls(WELCOMED))) setTimeout(welcome, q ? 50 : 500);
  };
})();
