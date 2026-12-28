/* Vision board (screen id: vision).
   Also defines three small helpers that travel.js reuses (both files are ours):
     A.vtPhotos  add / read / remove photos (shrunk in a canvas, kept in IndexedDB, localStorage as a fallback)
     A.vtUndo    a little "Removed. Undo" bar
     A.vtViewer  a full-screen photo viewer and slideshow
   Saved state: C.store key "s_vision" = { order: [keys], edits: {key: {caption, pic}}, hidden: {key: 1}, added: [{key, caption, pic}] }
   pic is { art: "sea" } or { photo: "<photo id>" }. Items from my-planner.js (P.vision) stay live; edits sit on top. */
(function () {
  var esc = C.esc, I = Icons.get, A = App;
  function reduced() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  A.vtReduced = reduced;

  // =====================================================================
  // PHOTO KIT
  // =====================================================================
  var PK = A.vtPhotos = (function () {
    var mem = {}, dbp = null, MAXIN = 40 * 1024 * 1024, TARGET = 520 * 1024;
    function ns() { return C.storageKey + ':'; }
    function db() {
      if (dbp) return dbp;
      dbp = new Promise(function (res) {
        var done = false; function fin(v) { if (!done) { done = true; res(v); } }
        try {
          if (!window.indexedDB) return fin(null);
          var r = indexedDB.open('yyp-photos', 1);
          r.onupgradeneeded = function () { r.result.createObjectStore('p'); };
          r.onsuccess = function () { fin(r.result); };
          r.onerror = r.onblocked = function () { fin(null); };
          setTimeout(function () { fin(null); }, 2500);
        } catch (e) { fin(null); }
      });
      return dbp;
    }
    function idb(mode, fn) {
      return db().then(function (d) {
        if (!d) throw new Error('no db');
        return new Promise(function (res, rej) {
          try {
            var tx = d.transaction('p', mode), rq = fn(tx.objectStore('p'));
            tx.oncomplete = function () { res(rq && rq.result); };
            tx.onerror = tx.onabort = function () { rej(tx.error || new Error('tx')); };
          } catch (e) { rej(e); }
        });
      });
    }
    function lsKey(id) { return 'yyp.photo.' + ns() + id; }
    function put(id, data) {
      mem[id] = data;
      return idb('readwrite', function (st) { return st.put(data, ns() + id); }).then(function () { return true; }, function () {
        try { localStorage.setItem(lsKey(id), data); return true; } catch (e) { delete mem[id]; return false; }
      });
    }
    function getLocal(id) {
      if (!id) return Promise.resolve(null);
      if (mem[id]) return Promise.resolve(mem[id]);
      return idb('readonly', function (st) { return st.get(ns() + id); }).catch(function () { return null; }).then(function (v) {
        if (!v) { try { v = localStorage.getItem(lsKey(id)); } catch (e) { } }
        if (v) mem[id] = v;
        return v || null;
      });
    }
    async function get(id) {
      const local = await getLocal(id);
      if (local || !id || !window.SpendwiseMeadowPhoto) return local;
      const remote = await window.SpendwiseMeadowPhoto(id);
      if (remote) await put(id, remote);
      return remote;
    }
    function del(id) {
      if (!id) return; delete mem[id];
      try { localStorage.removeItem(lsKey(id)); } catch (e) { }
      idb('readwrite', function (st) { return st.delete(ns() + id); }).catch(function () { });
    }
    function shrink(file) {
      var okType = /^image\//.test(file.type || '') || /\.(jpe?g|png|gif|webp|heic|heif|avif|bmp)$/i.test(file.name || '');
      if (!okType) return Promise.reject(new Error('That file is not a picture. Try a JPG or PNG.'));
      if (file.size > MAXIN) return Promise.reject(new Error('That photo is very large. Try one under 40 MB.'));
      return new Promise(function (res, rej) {
        var url = URL.createObjectURL(file), img = new Image();
        img.onload = function () {
          var w = img.naturalWidth, h = img.naturalHeight, max = 1400, q = .84, out = '';
          for (var k = 0; k < 6; k++) {
            var s = Math.min(1, max / Math.max(w, h)), cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
            var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
            var cx = cv.getContext('2d'); cx.fillStyle = '#FFFFFF'; cx.fillRect(0, 0, cw, ch); cx.imageSmoothingQuality = 'high'; cx.drawImage(img, 0, 0, cw, ch);
            out = cv.toDataURL('image/jpeg', q);
            if (out.length <= TARGET * 1.37) break;
            max = Math.round(max * .8); q = Math.max(.6, q - .06);
          }
          URL.revokeObjectURL(url);
          res(out);
        };
        img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('This photo could not be opened here. Try a JPG or PNG.')); };
        img.src = url;
      });
    }
    function newId() { return 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
    // file -> stored photo id
    function add(file) {
      return shrink(file).then(function (data) {
        var id = newId();
        return put(id, data).then(function (ok) {
          if (!ok) throw new Error('Your browser is out of room for photos. Remove a few and try again.');
          return id;
        });
      });
    }
    // open the system file picker (a button calls this, so it stays keyboard friendly)
    function pick(multiple, cb) {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/*'; if (multiple) inp.multiple = true;
      inp.style.cssText = 'position:fixed;left:-9999px;opacity:0';
      document.body.appendChild(inp);
      inp.addEventListener('change', function () { var f = Array.prototype.slice.call(inp.files || []); inp.remove(); if (f.length) cb(f); });
      inp.click();
    }
    // fill <img data-photo="id"> after a render
    function hydrate(root) {
      (root || document).querySelectorAll('img[data-photo]:not([src])').forEach(function (img) {
        get(img.getAttribute('data-photo')).then(function (v) {
          if (v) { img.classList.remove('gone'); img.onload = function () { img.classList.add('ok'); }; img.src = v; } else img.classList.add('gone');
        });
      });
    }
    function img(id, alt, cls) { return '<img class="vt-photo ' + (cls || '') + '" data-photo="' + esc(id) + '" alt="' + esc(alt || '') + '" draggable="false">'; }
    return { add: add, get: get, getLocal: getLocal, put: put, del: del, pick: pick, hydrate: hydrate, img: img, shrink: shrink };
  })();

  // =====================================================================
  // UNDO BAR
  // =====================================================================
  A.vtUndo = function (text, undo, commit) {
    var old = document.querySelector('.vt-undo');
    if (old && old._fin) old._fin(true);
    var b = document.createElement('div'), done = false, t;
    b.className = 'vt-undo'; b.setAttribute('role', 'status');
    b.innerHTML = '<span>' + esc(text) + '</span><button type="button">Undo</button>';
    function fin(commitIt) {
      if (done) return; done = true; clearTimeout(t);
      if (commitIt) { if (commit) commit(); } else if (undo) undo();
      b.classList.remove('show'); setTimeout(function () { b.remove(); }, 320);
    }
    b._fin = fin;
    b.querySelector('button').addEventListener('click', function () { fin(false); });
    document.body.appendChild(b);
    requestAnimationFrame(function () { requestAnimationFrame(function () { b.classList.add('show'); }); });
    t = setTimeout(function () { fin(true); }, 7000);
  };

  // =====================================================================
  // VIEWER / SLIDESHOW   slides: [{ pic: html, cap: text, meta: text }]
  // =====================================================================
  A.vtViewer = function (slides, start, opts) {
    opts = opts || {};
    if (!slides.length) return;
    var i = start || 0, timer = null, back = document.activeElement;
    var v = document.createElement('div');
    v.className = 'vt-viewer'; v.tabIndex = -1;
    v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', opts.label || 'Photos');
    v.innerHTML = '<div class="vt-v-stage"></div><div class="vt-v-text"><p class="vt-v-meta"></p><p class="vt-v-cap" aria-live="polite"></p></div>' +
      '<div class="vt-v-bar"><button type="button" class="vt-v-btn" data-v="prev" aria-label="Previous">' + I('left') + '</button>' +
      '<span class="vt-v-dots">' + slides.map(function (s, k) { return '<button type="button" data-v="go" data-k="' + k + '" aria-label="Show ' + (k + 1) + '"></button>'; }).join('') + '</span>' +
      (slides.length > 1 ? '<button type="button" class="vt-v-btn vt-v-play" data-v="play" aria-label="Play slideshow"></button>' : '') +
      '<button type="button" class="vt-v-btn" data-v="next" aria-label="Next">' + I('right') + '</button></div>' +
      '<button type="button" class="vt-v-btn vt-v-x" data-v="close" aria-label="Close">' + I('close') + '</button>';
    if (slides.length < 2) v.classList.add('single');
    var stage = v.querySelector('.vt-v-stage');
    function show(n) {
      i = (n + slides.length) % slides.length;
      var s = slides[i], f = document.createElement('div');
      f.className = 'vt-v-frame'; f.innerHTML = s.pic;
      stage.querySelectorAll('.vt-v-frame').forEach(function (o) { o.classList.remove('in'); o.classList.add('out'); setTimeout(function () { o.remove(); }, 900); });
      stage.appendChild(f); PK.hydrate(f);
      requestAnimationFrame(function () { requestAnimationFrame(function () { f.classList.add('in'); }); });
      v.querySelector('.vt-v-cap').textContent = s.cap || '';
      v.querySelector('.vt-v-meta').textContent = s.meta || '';
      v.querySelectorAll('.vt-v-dots button').forEach(function (d, k) { d.classList.toggle('on', k === i); d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    }
    function play(on) {
      clearInterval(timer); timer = null;
      var b = v.querySelector('.vt-v-play'); if (!b) return;
      if (on) timer = setInterval(function () { show(i + 1); }, 4800);
      v.classList.toggle('playing', !!on);
      b.innerHTML = on ? '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' : '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
      b.setAttribute('aria-label', on ? 'Pause slideshow' : 'Play slideshow');
    }
    function close() { play(false); v.classList.remove('open'); setTimeout(function () { v.remove(); }, 320); if (back && back.focus) back.focus({ preventScroll: true }); }
    v.addEventListener('click', function (e) {
      var b = e.target.closest('[data-v]');
      if (!b) { if (e.target === v || e.target === stage) close(); return; }
      var k = b.getAttribute('data-v');
      if (k === 'close') close();
      else if (k === 'prev') { play(false); show(i - 1); }
      else if (k === 'next') { play(false); show(i + 1); }
      else if (k === 'go') { play(false); show(+b.getAttribute('data-k')); }
      else if (k === 'play') play(!timer);
    });
    v.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      else if (e.key === 'ArrowRight') { play(false); show(i + 1); }
      else if (e.key === 'ArrowLeft') { play(false); show(i - 1); }
      else if (e.key === 'Tab') { // keep focus inside
        var f = v.querySelectorAll('button'), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var sx = null;
    v.addEventListener('pointerdown', function (e) { sx = e.clientX; });
    v.addEventListener('pointerup', function (e) { if (sx != null && Math.abs(e.clientX - sx) > 50 && !e.target.closest('button')) { play(false); show(i + (e.clientX < sx ? 1 : -1)); } sx = null; });
    document.body.appendChild(v);
    show(i); play(!!opts.auto && slides.length > 1);
    requestAnimationFrame(function () { v.classList.add('open'); v.focus({ preventScroll: true }); });
  };

  // =====================================================================
  // VISION BOARD
  // =====================================================================
  function vs() {
    var s = C.store.obj('s_vision');
    s.order = s.order || []; s.edits = s.edits || {}; s.hidden = s.hidden || {}; s.added = s.added || [];
    return s;
  }
  function items(P) {
    var s = vs(), list = [], seen = {};
    P.vision.forEach(function (v, n) {
      var k = 'c-' + C.slug(v.caption || 'v' + n); while (seen[k]) k += '-' + n; seen[k] = 1;
      if (s.hidden[k]) return;
      var e = s.edits[k] || {}, pic = e.pic || (v.image ? { image: v.image, art: v.art || 'garden' } : { art: v.art || 'garden' });
      list.push({ key: k, caption: e.caption != null ? e.caption : (v.caption || ''), pic: pic, cfg: true });
    });
    s.added.forEach(function (a) { if (!s.hidden[a.key]) list.push({ key: a.key, caption: a.caption || '', pic: a.pic || { art: 'garden' } }); });
    var pos = {}; s.order.forEach(function (k, n) { pos[k] = n; });
    list.forEach(function (x, n) { x.n = n; });
    list.sort(function (a, b) {
      var pa = a.key in pos ? pos[a.key] : 1e4 + a.n, pb = b.key in pos ? pos[b.key] : 1e4 + b.n;
      return pa - pb;
    });
    return list;
  }
  function find(key) { return items(A.P).filter(function (x) { return x.key === key; })[0]; }
  function setEdit(key, field, val) {
    var s = vs(), a = s.added.filter(function (x) { return x.key === key; })[0];
    if (a) a[field] = val; else { s.edits[key] = s.edits[key] || {}; s.edits[key][field] = val; }
    A.save();
  }
  function picHTML(pic, caption) {
    var base = Art.scene((pic && pic.art) || 'garden');
    if (pic && pic.photo) return base + PK.img(pic.photo, caption);
    if (pic && pic.image) return base + '<img class="vt-photo ok" src="' + esc(pic.image) + '" alt="' + esc(caption) + '" draggable="false" onerror="this.remove()">';
    return base;
  }
  function tiltOf(key, n) { var t = (C.hash(key + 'tilt') * 2 - 1) * 3.4; if (Math.abs(t) < .9) t = n % 2 ? 1.6 : -1.8; return t.toFixed(2); }
  var justAdded = null;

  function polaroid(x, n, total) {
    var t = A.P.theme, fix = ['a', 'b', 'c', 'd'][Math.floor(C.hash(x.key + 'fix') * 4)];
    var meta = t === 'summit' ? '<span class="vbx-meta" aria-hidden="true">N&deg; ' + C.pad(n + 1) + ' &middot; ' + A.P.year + '</span>' : '';
    return '<li class="vbx-item' + (justAdded === x.key ? ' is-new' : '') + '" data-key="' + esc(x.key) + '" tabindex="0" aria-label="' + esc(x.caption || 'Untitled picture') + ', picture ' + (n + 1) + ' of ' + total + '. Shift and arrow keys move it." style="--tilt:' + tiltOf(x.key, n) + 'deg;--i:' + n + '">' +
      '<figure class="vbx-pol" data-fix="' + fix + '"><span class="vbx-fix" aria-hidden="true"></span>' +
      '<div class="vbx-img">' + picHTML(x.pic, x.caption) +
      '<button type="button" class="vbx-open" data-act="vbView" data-key="' + esc(x.key) + '" aria-label="Look at ' + esc(x.caption || 'this picture') + ' up close"></button>' +
      '<div class="vbx-tools">' +
      '<button type="button" class="vbx-tool vbx-grip" aria-label="Drag to move" title="Drag to move"><svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><g fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></g></svg></button>' +
      '<button type="button" class="vbx-tool" data-act="vbPic" data-key="' + esc(x.key) + '" aria-label="Change the picture" title="Change the picture">' + I('camera') + '</button>' +
      '<button type="button" class="vbx-tool" data-act="vbDel" data-key="' + esc(x.key) + '" aria-label="Take it off the board" title="Take it off the board">' + I('close') + '</button>' +
      '</div></div>' +
      '<figcaption><span class="vbx-cap" contenteditable="plaintext-only" spellcheck="false" role="textbox" aria-label="Caption" data-key="' + esc(x.key) + '" data-ph="Write a caption">' + esc(x.caption) + '</span>' + meta + '</figcaption>' +
      '</figure></li>';
  }
  function addTile() {
    return '<li class="vbx-add-li"><div class="vbx-add">' +
      '<button type="button" class="vbx-add-main" data-act="vbAddPhoto"><span class="vbx-add-ic">' + I('camera') + '</span><b>Add a photo</b><small>From your computer or phone</small></button>' +
      '<button type="button" class="vbx-add-alt" data-act="vbAddArt">or pick a drawing</button></div></li>';
  }
  function blossom(x, y, c, k) {
    var p = '';
    for (var j = 0; j < 5; j++) p += '<ellipse cx="0" cy="-6" rx="4.2" ry="6" fill="' + c + '" transform="rotate(' + (j * 72) + ')"/>';
    return '<g transform="translate(' + x + ' ' + y.toFixed(1) + ')"><g class="vbx-fl" style="--d:' + (k * .21).toFixed(2) + 's"><path d="M0 -14 V-4" stroke="#B8A07E" stroke-width="1"/>' + p + '<circle r="3.2" fill="#FFF1C2"/></g></g>';
  }
  function garland(t) {
    if (t === 'summit') {
      var L = '', xs = [90, 250, 410, 570, 730, 890, 1050];
      xs.forEach(function (x, k) {
        var y = 26 + Math.sin(k * 1.3) * 6 + (k % 2) * 8;
        L += '<g class="vbx-lan" style="--d:' + (k * .37).toFixed(2) + 's" transform="translate(' + x + ' ' + y + ')"><path d="M0 -10 V0" stroke="#7D8A90" stroke-width="1.5"/><circle r="18" cy="14" fill="url(#vbxGlow)"/><rect x="-6" y="0" width="12" height="4" rx="1.5" fill="#3B4650"/><path d="M-7 4 h14 l-2 18 h-10z" fill="#F3B776"/><path d="M-7 4 h14 l-2 18 h-10z" fill="none" stroke="#3B4650" stroke-width="1.4"/><path d="M0 4 V22" stroke="#3B4650" stroke-width="1"/><rect x="-6" y="22" width="12" height="3" rx="1" fill="#3B4650"/></g>';
      });
      return '<svg class="vbx-garland" viewBox="0 0 1140 80" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs><radialGradient id="vbxGlow"><stop offset="0" stop-color="#FFC983" stop-opacity=".55"/><stop offset="1" stop-color="#FFC983" stop-opacity="0"/></radialGradient></defs><path d="M0 8 Q 170 44 330 22 T 660 26 T 1140 10" stroke="#7D8A90" stroke-width="1.6" fill="none"/>' + L + '</svg>';
    }
    if (t === 'meadow') {
      var G = '', cols = ['#F29EB2', '#F2C46A', '#B9A3E6', '#8DB8E6', '#F4A27E', '#9CCB8C'];
      for (var k = 0; k < 15; k++) {
        var x = 30 + k * 77, y = 18 + Math.sin((x / 1140) * Math.PI) * 26;
        G += '<g transform="translate(' + x + ' ' + y.toFixed(1) + ') rotate(' + ((k % 3) * 25 - 25) + ')"><path d="M0 0 C -10 -4 -14 6 -6 10 C -2 12 2 8 0 0Z" fill="#8FBF86"/><path d="M0 0 C 10 -4 14 6 6 10 C 2 12 -2 8 0 0Z" fill="#A9CF9A"/></g>';
        if (k % 2 === 0) G += blossom(x + 38, y + 12, cols[(k / 2 | 0) % 6], k);
      }
      return '<svg class="vbx-garland" viewBox="0 0 1140 70" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M0 14 Q 570 70 1140 14" stroke="#B8A07E" stroke-width="1.6" fill="none"/>' + G + '</svg>';
    }
    return '';
  }

  A.screen('vision', { nav: 'Vision board', title: 'Vision board', icon: 'image', group: 'plan', rank: 4, render: function (P) {
    var list = items(P), t = P.theme, total = list.length;
    var head = '<div class="vb-head"><p class="vb-year">' + (t === 'summit' ? 'Field notes &middot; ' : '') + P.year + '</p>' + (P.word ? '<p class="vb-word">' + esc(P.word) + '</p>' : '') + (P.intro ? '<p class="vb-intro">' + esc(P.intro) + '</p>' : '') + '</div>';
    var acts = !total ? '' : '<div class="vbx-acts">' +
      '<button type="button" class="btn btn-soft vbx-btn" data-act="vbAddPhoto">' + I('camera') + 'Add a photo</button>' +
      '<button type="button" class="btn vbx-btn vbx-btn-2" data-act="vbAddArt">' + I('brush') + 'Add a drawing</button>' +
      (total ? '<button type="button" class="btn vbx-btn vbx-btn-2" data-act="vbPlay">' + '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>' + 'Slideshow</button>' : '') +
      '</div>' + (total > 1 ? '<p class="vbx-hint">' + (t === 'blush' ? 'drag the photos around until it feels right' : 'Drag pictures to rearrange. Click a caption to change it.') + '</p>' : '');
    var empty = '<div class="vbx-empty"><div class="vbx-empty-art" aria-hidden="true">' +
      ['sea', 'path', 'moon'].map(function (a, k) { return '<span style="--r:' + [-8, 3, 10][k] + 'deg">' + Art.scene(a) + '</span>'; }).join('') + '</div>' +
      '<h2>' + A.T('An empty board, ready for you') + '</h2><p>Add a photo of a place, a feeling or a person you want more of this year. Or start with one of the drawings.</p>' +
      '<div class="btn-row"><button type="button" class="btn btn-soft vbx-btn" data-act="vbAddPhoto">' + I('camera') + 'Add a photo</button><button type="button" class="btn vbx-btn vbx-btn-2" data-act="vbAddArt">' + I('brush') + 'Pick a drawing</button></div></div>';
    var html;
    if (A.blush()) {
      var nl = Math.min(total, Math.max(2, Math.floor((total + 1) / 2) - 1));
      var left = list.slice(0, nl), right = list.slice(nl);
      html = '<div class="spread spread-vision vbx vbx-blush"><div class="leaf leaf-l"><header class="ph"><h1 class="pt">vision board</h1></header>' + head + acts +
        (total ? '<ul class="vbx-board" role="list">' + left.map(function (x, n) { return polaroid(x, n, total); }).join('') + '</ul>' : '') +
        '</div><div class="spine" aria-hidden="true"></div><div class="leaf leaf-r">' +
        (total ? '<ul class="vbx-board" role="list">' + right.map(function (x, n) { return polaroid(x, n + nl, total); }).join('') + addTile() + '</ul>' : empty) +
        '</div></div>';
    } else {
      html = '<header class="ph"><h1 class="pt">Vision board</h1></header><div class="vb vbx vbx-' + t + '">' + garland(t) + head + acts +
        (total ? '<ul class="vbx-board" role="list">' + list.map(function (x, n) { return polaroid(x, n, total); }).join('') + addTile() + '</ul>' : empty) + '</div>';
    }
    justAdded = null;
    return html;
  }, after: function (main) {
    PK.hydrate(main);
    bindBoard(main);
    if (focusCap) {
      var c = main.querySelector('.vbx-cap[data-key="' + focusCap + '"]'); focusCap = null;
      if (c) setTimeout(function () { c.focus(); var it = c.closest('.vbx-item'); if (it && it.scrollIntoView) it.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); }, 60);
    }
  } });
  var focusCap = null;

  // ---------- captions ----------
  function saveCap(el) {
    var key = el.getAttribute('data-key'), v = el.textContent.replace(/\s+/g, ' ').trim().slice(0, 80);
    var x = find(key); if (!x || x.caption === v) return;
    setEdit(key, 'caption', v);
    var it = el.closest('.vbx-item'); if (it) { it.classList.remove('saved-pop'); void it.offsetWidth; it.classList.add('saved-pop'); }
  }

  // ---------- drag to rearrange (mouse: the whole card; touch: the grip) ----------
  var drag = null, suppressClick = false;
  function saveOrder() {
    var all = document.querySelectorAll('#main .vbx-item');
    vs().order = Array.prototype.map.call(all, function (n) { return n.getAttribute('data-key'); }); A.save();
    Array.prototype.forEach.call(all, function (n, k) { var m = n.querySelector('.vbx-meta'); if (m) m.innerHTML = 'N&deg; ' + C.pad(k + 1) + ' &middot; ' + A.P.year; });
  }
  function flip(nodes, fn) {
    var r0 = nodes.map(function (n) { return n.getBoundingClientRect(); });
    fn();
    if (reduced()) return;
    nodes.forEach(function (n, k) {
      if (n.classList.contains('is-drag')) return;
      var r1 = n.getBoundingClientRect(), dx = r0[k].left - r1.left, dy = r0[k].top - r1.top;
      if (!dx && !dy) return;
      n.style.transition = 'none'; n.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      requestAnimationFrame(function () { n.style.transition = 'transform .32s cubic-bezier(.2,.8,.2,1)'; n.style.transform = ''; });
    });
  }
  function place(e) {
    var it = drag.it, par = it.offsetParent || document.body, pr = par.getBoundingClientRect();
    var x = e.clientX - drag.gx - (pr.left + it.offsetLeft - par.scrollLeft), y = e.clientY - drag.gy - (pr.top + it.offsetTop - par.scrollTop);
    it.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  }
  function bindBoard(main) {
    var root = main.querySelector('.vbx'); if (!root) return;
    root.addEventListener('pointerdown', function (e) {
      var it = e.target.closest('.vbx-item'); if (!it || (e.button && e.button > 0)) return;
      var grip = e.target.closest('.vbx-grip');
      if (!grip && (e.target.closest('.vbx-cap') || e.target.closest('.vbx-tool'))) return;
      if (e.pointerType !== 'mouse' && !grip) return;
      drag = { it: it, x0: e.clientX, y0: e.clientY, on: false };
      if (grip) e.preventDefault();
    });
    root.addEventListener('click', function (e) { if (suppressClick) { suppressClick = false; e.stopPropagation(); e.preventDefault(); } }, true);
    root.addEventListener('focusout', function (e) { if (e.target.classList && e.target.classList.contains('vbx-cap')) saveCap(e.target); });
    root.addEventListener('keydown', function (e) {
      if (e.target.classList.contains('vbx-cap')) {
        if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); }
        if (e.key === 'Escape') { var x = find(e.target.getAttribute('data-key')); e.target.textContent = x ? x.caption : ''; e.target.blur(); }
        return;
      }
      var it = e.target.classList.contains('vbx-item') ? e.target : null; if (!it) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); A.act.vbView(it); return; }
      if (!e.shiftKey || ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key) < 0) return;
      e.preventDefault();
      var all = Array.prototype.slice.call(document.querySelectorAll('#main .vbx-item')), k = all.indexOf(it), d = (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 1, to = all[k + d];
      if (!to) return;
      flip(all, function () { if (d < 0) to.parentNode.insertBefore(it, to); else to.parentNode.insertBefore(it, to.nextSibling); });
      saveOrder(); it.focus();
    });
  }
  document.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var it = drag.it;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 7) return;
      drag.on = true;
      var r = it.getBoundingClientRect(); drag.gx = drag.x0 - r.left; drag.gy = drag.y0 - r.top;
      it.classList.add('is-drag'); document.documentElement.classList.add('vbx-sorting');
    }
    e.preventDefault();
    var all = Array.prototype.slice.call(document.querySelectorAll('#main .vbx-item'));
    var over = null;
    all.forEach(function (n) { if (n === it) return; var r = n.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) over = n; });
    if (over && over !== drag.last) {
      drag.last = over;
      var r = over.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2;
      var ref = after ? over.nextSibling : over;
      if (ref !== it && (ref === null || ref.previousSibling !== it || over.parentNode !== it.parentNode)) flip(all, function () { over.parentNode.insertBefore(it, ref); });
      setTimeout(function () { if (drag) drag.last = null; }, 260);
    }
    place(e);
  }, { passive: false });
  function endDrag() {
    if (!drag) return;
    if (drag.on) {
      var it = drag.it; suppressClick = true; setTimeout(function () { suppressClick = false; }, 50);
      it.classList.remove('is-drag'); it.classList.add('is-drop'); it.style.transform = '';
      setTimeout(function () { it.classList.remove('is-drop'); }, 450);
      document.documentElement.classList.remove('vbx-sorting');
      saveOrder();
    }
    drag = null;
  }
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);

  // ---------- actions ----------
  function addPhotos(files, replaceKey) {
    A.toast(files.length > 1 ? 'Adding ' + files.length + ' photos...' : 'Adding your photo...');
    var s = vs(), last = null, chain = Promise.resolve(), fails = [];
    files.forEach(function (f, k) {
      chain = chain.then(function () {
        return PK.add(f).then(function (id) {
          if (replaceKey && k === 0) {
            var old = (find(replaceKey) || {}).pic; setEdit(replaceKey, 'pic', { photo: id, art: (old && old.art) || 'garden' });
            if (old && old.photo) PK.del(old.photo);
            last = replaceKey;
          } else {
            var key = 'u' + Date.now().toString(36) + k; s.added.push({ key: key, caption: '', pic: { photo: id, art: 'garden' } }); last = key;
          }
        }, function (err) { fails.push(err.message); });
      });
    });
    chain.then(function () {
      A.save();
      if (fails.length) A.toast(fails[0]);
      else A.toast(replaceKey ? 'Picture changed' : files.length > 1 ? 'Photos added to your board' : 'Added. Now give it a caption.');
      if (last) { justAdded = last; if (!replaceKey) focusCap = last; }
      if (A.current() === 'vision') A.render();
    });
  }
  A.act.vbAddPhoto = function () { PK.pick(true, function (f) { addPhotos(f); }); };
  function picker(key) {
    var cur = key ? (find(key) || {}).pic || {} : {};
    var grid = Art.sceneNames.map(function (n) {
      return '<button type="button" class="vbx-scene' + (!cur.photo && cur.art === n ? ' on' : '') + '" data-act="vbSetArt" data-art="' + n + '" data-key="' + esc(key || '') + '" aria-label="' + n + '">' + Art.scene(n) + '<span>' + n + '</span></button>';
    }).join('');
    A.modal('<h2 class="vbx-m-h">' + (key ? A.T('Change the picture') : A.T('Add a drawing')) + '</h2>' +
      '<p class="muted">' + (key ? 'Use one of your photos, or pick a drawing.' : 'Pick a little picture. You can change it for a photo any time.') + '</p>' +
      (key ? '<button type="button" class="btn btn-soft vbx-m-up" data-act="vbUpload" data-key="' + esc(key) + '">' + I('camera') + 'Use a photo</button>' : '') +
      '<div class="vbx-scenes">' + grid + '</div>' +
      (key ? '<button type="button" class="btn btn-quiet vbx-m-del" data-act="vbDel" data-key="' + esc(key) + '">' + I('close') + 'Take it off the board</button>' : ''));
    var m = document.querySelector('#modal .modal-card'); if (m) m.classList.add('vbx-modal');
  }
  A.act.vbAddArt = function () { picker(null); };
  A.act.vbPic = function (el) { picker(el.getAttribute('data-key')); };
  A.act.vbUpload = function (el) { var k = el.getAttribute('data-key'); A.act.closeModal(); PK.pick(false, function (f) { addPhotos(f, k); }); };
  A.act.vbSetArt = function (el) {
    var key = el.getAttribute('data-key'), art = el.getAttribute('data-art');
    if (key) { var old = (find(key) || {}).pic; setEdit(key, 'pic', { art: art }); if (old && old.photo) PK.del(old.photo); justAdded = key; }
    else { var k = 'u' + Date.now().toString(36); vs().added.push({ key: k, caption: '', pic: { art: art } }); A.save(); justAdded = k; focusCap = k; }
    A.act.closeModal();
  };
  A.act.vbDel = function (el) {
    var key = el.getAttribute('data-key'), x = find(key); if (!x) return;
    var s = vs(); s.hidden[key] = 1; A.save();
    if (document.getElementById('modal').classList.contains('open')) A.act.closeModal();
    var node = document.querySelector('#main .vbx-item[data-key="' + key + '"]');
    function gone() { A.render(); }
    if (node && !reduced()) { node.classList.add('is-leaving'); setTimeout(gone, 280); } else gone();
    A.vtUndo('Took "' + (x.caption || 'that picture') + '" off the board.', function () { delete vs().hidden[key]; A.save(); justAdded = key; A.render(); }, function () {
      var st = vs(); if (!st.hidden[key]) return;
      st.added = st.added.filter(function (a) { return a.key !== key; });
      if (x.pic && x.pic.photo) PK.del(x.pic.photo);
      A.save();
    });
  };
  function slides() {
    var P = A.P;
    return items(P).map(function (x, n) { return { pic: picHTML(x.pic, x.caption), cap: x.caption, meta: (P.word ? P.word + ' · ' : '') + (n + 1) + ' of ' + items(P).length }; });
  }
  A.act.vbView = function (el) {
    var key = el.getAttribute('data-key'), list = items(A.P), k = 0;
    list.forEach(function (x, n) { if (x.key === key) k = n; });
    A.vtViewer(slides(), k, { label: 'Vision board' });
  };
  A.act.vbPlay = function () { A.vtViewer(slides(), 0, { auto: !reduced(), label: 'Vision board slideshow' }); };
})();
