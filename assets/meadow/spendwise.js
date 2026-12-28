/* Spendwise routes and account storage for the original Your Year Planner app. */
(function () {
  'use strict';
  const endpoints = { money: '/spendwise/money', plan: '/spendwise/plan' };
  const endpoint = '/meadow-state';
  const offlineAccount = 'spendwise:offline-account';
  let account = '', version = 'new', pending = '', timer, saving = false, conflict = false;
  let ready = false, refreshing = false, needsSignIn = false, lastInput = 0;
  const syncInterval = 15000;

  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function status(message) {
    window.SpendwiseMeadowStatus = message;
    const output = document.getElementById('spendwise-settings-sync');
    if (output) output.textContent = message;
    const signIn = document.getElementById('spendwise-sync-signin');
    if (signIn) signIn.hidden = !needsSignIn;
    const reload = document.getElementById('spendwise-cloud-copy');
    if (reload) reload.hidden = !conflict;
  }

  function cache(data, dirty) {
    if (read(offlineAccount) !== account) return false;
    try {
      localStorage.setItem(C.storageKey, JSON.stringify({ version, data, dirty }));
      return true;
    } catch { return false; }
  }

  function cacheRead() {
    try { return JSON.parse(read(C.storageKey)); } catch { return null; }
  }

  function save() {
    pending = JSON.stringify(C.store.state);
    syncPhotos();
    const local = cache(C.store.state, true);
    if (conflict) {
      status('Another device saved a newer Meadow copy. Download a backup or load the account copy.');
      return;
    }
    status(local ? 'Saved on this device. Syncing…' : 'Saving to your account…');
    clearTimeout(timer);
    timer = setTimeout(flush, 400);
  }

  async function flush(keepalive = false) {
    if (!pending || saving || conflict) return;
    const snapshot = pending;
    saving = true;
    let saved = false;
    try {
      const response = await fetch(endpoint, {
        method: 'PUT', keepalive,
        headers: { 'Content-Type': 'application/json', 'X-Spendwise-Account': encodeURIComponent(account) },
        body: JSON.stringify({ version, data: JSON.parse(snapshot) })
      });
      if (response.status === 401 || response.status === 403) {
        needsSignIn = true;
        cache(C.store.state, true);
        status('Sign in to the same Spendwise account to sync Meadow.');
        return;
      }
      if (response.status === 409) {
        conflict = true;
        status('Another device saved a newer Meadow copy. Download a backup or load the account copy.');
        return;
      }
      if (!response.ok) throw Error('Could not sync');
      const result = await response.json();
      version = result.version;
      needsSignIn = false;
      if (pending === snapshot) pending = '';
      cache(C.store.state, Boolean(pending));
      status('Meadow is saved to your Spendwise account.');
      saved = true;
    } catch {
      const local = cache(C.store.state, true);
      status(local ? 'Saved on this device. Sync will resume when connected.' : 'Meadow could not sync. Keep this page open and retry in Settings.');
    } finally {
      saving = false;
      if (saved && pending) flush();
    }
  }

  function meadowEditorActive() {
    return Boolean(document.activeElement?.matches('input, textarea, select, [contenteditable=true]') ||
      document.querySelector('.modal.open, .jr-focus, .wl.open, .vbx-item.is-drag, svg.dragging') ||
      Date.now() - lastInput < 1000);
  }

  async function refresh() {
    if (!ready || document.hidden || refreshing || saving || conflict) return;
    if (pending) { await flush(); return; }
    if (meadowEditorActive()) return;
    const current = version;
    refreshing = true;
    try {
      const response = await fetch(endpoint, {
        cache: 'no-store',
        headers: { 'X-Spendwise-Account': encodeURIComponent(account) }
      });
      if (response.status === 401 || response.status === 403) {
        needsSignIn = true;
        status('Sign in to the same Spendwise account to sync Meadow.');
        return;
      }
      if (!response.ok) return;
      const reconnected = needsSignIn;
      needsSignIn = false;
      const next = await response.json();
      if (next.user !== account || version !== current || saving || pending || meadowEditorActive()) return;
      if (next.version !== current) {
        C.store.open(C.storageKey, next.data);
        App.applyPlanner(window.PLANNER);
        version = next.version;
        cache(C.store.state, false);
        App.render();
        status('Meadow is up to date across your devices.');
      } else if (reconnected) {
        status('Meadow is up to date across your devices.');
      }
      syncPhotos();
      if (App.current() === 'vision') App.vtPhotos.hydrate(document.getElementById('main'));
    } catch {
      if (!navigator.onLine) status('Offline. Meadow will check for updates when you reconnect.');
    } finally {
      refreshing = false;
    }
  }

  function showFrame(id, main) {
    let host = document.getElementById('spendwise-frame-host');
    if (!host && !id) return;
    if (!host) {
      host = document.createElement('div');
      host.id = 'spendwise-frame-host';
      const frame = document.createElement('iframe');
      frame.className = 'spendwise-frame';
      frame.src = endpoints[id];
      frame.addEventListener('load', () => switchFrame(frame, host.dataset.section));
      host.append(frame);
      main.after(host);
    }
    host.hidden = !id;
    if (id) {
      const frame = host.firstElementChild;
      frame.title = id === 'money' ? 'Spendwise Money' : 'Spendwise Plan';
      host.dataset.section = id;
      switchFrame(frame, id);
    }
  }

  function switchFrame(frame, id) {
    frame.contentWindow?.postMessage({ spendwiseSection: id }, location.origin);
  }

  App.screen('plan', { nav: 'Plan', title: 'Plan', icon: 'calendar', group: 'plan', rank: 1, render: () => '' });
  App.screen('money', { nav: 'Money', title: 'Money', icon: 'jar', group: 'life', rank: 2, render: () => '' });
  const render = App.render;
  App.render = function () {
    const id = App.current();
    const main = document.getElementById('main');
    const embedded = Object.hasOwn(endpoints, id);
    render();
    main.classList.toggle('spendwise-embedded', embedded);
    main.inert = embedded;
    showFrame(embedded ? id : '', main);
    if (id === 'settings') status(window.SpendwiseMeadowStatus);
  };
  App.act.spendwiseRetry = refresh;
  App.act.spendwiseCloudCopy = function () {
    if (!conflict || !confirm('Load the account copy and discard this device’s unsynced Meadow changes?')) return;
    try { localStorage.removeItem(C.storageKey); } catch {}
    location.reload();
  };
  document.addEventListener('input', () => { lastInput = Date.now(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
  addEventListener('online', refresh);
  addEventListener('focus', refresh);
  addEventListener('pageshow', refresh);
  addEventListener('hashchange', refresh);
  setInterval(refresh, syncInterval);
  addEventListener('message', event => {
    if (event.origin === location.origin && event.data === 'spendwise-offline-enabled' && account) {
      cache(C.store.state, Boolean(pending));
    }
  });
  addEventListener('pagehide', () => {
    if (pending && new TextEncoder().encode(pending).length < 40000) flush(true);
  });

  const uploaded = new Set();
  let uploading = false;
  function photoRequest(id, options = {}) {
    return fetch('/meadow-photo/' + encodeURIComponent(id), {
      cache: 'no-store', ...options,
      headers: { 'X-Spendwise-Account': encodeURIComponent(account), ...options.headers }
    });
  }

  window.SpendwiseMeadowPhoto = async function (id) {
    if (!account || !navigator.onLine) return null;
    try {
      const response = await photoRequest(id);
      if (!response.ok) return null;
      uploaded.add(id);
      return (await response.json()).photo;
    } catch { return null; }
  };

  async function syncPhotos() {
    if (!ready || uploading || !navigator.onLine) return;
    const vision = C.store.state.s_vision;
    const ids = new Set([
      ...(Array.isArray(vision?.added) ? vision.added : []),
      ...Object.values(vision?.edits || {})
    ].map(entry => entry?.pic?.photo).filter(id => typeof id === 'string' && !uploaded.has(id)));
    if (!ids.size) return;
    uploading = true;
    try {
      for (const id of ids) {
        const photo = await App.vtPhotos.getLocal(id);
        if (!photo) continue;
        const response = await photoRequest(id, {
          method: 'PUT', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: photo
        });
        if (response.ok) uploaded.add(id);
      }
    } catch {
      // Keep the local file for the next sync.
    } finally {
      uploading = false;
    }
  }

  async function start() {
    let remote;
    try {
      const response = await fetch(endpoint, { cache: 'no-store' });
      if (response.ok) remote = await response.json();
    } catch {}
    account = remote?.user || read(offlineAccount) || '';
    if (!account) {
      document.getElementById('start-status').textContent = 'Sign in to open your private workspace.';
      const signIn = document.getElementById('start-signin');
      signIn.href = '/signin-with-chatgpt?return_to=' + encodeURIComponent('/app' + location.hash);
      signIn.hidden = false;
      return;
    }
    C.storageKey = 'spendwise:meadow:' + account;
    const local = read(offlineAccount) === account ? cacheRead() : null;
    if (!remote && !local) {
      document.getElementById('start-status').textContent = 'Connect to the internet to open your workspace on this device.';
      document.getElementById('start-signin').hidden = false;
      return;
    }
    version = local?.dirty ? local.version : remote?.version || local.version;
    C.initialState = (local?.dirty ? local.data : remote ? remote.data : local.data) || null;
    C.store.save = save;
    status(remote ? 'Meadow is saved to your Spendwise account.' : 'Opened the Meadow copy on this device.');
    window.PLANNER = {
      theme: 'meadow', year: new Date().getFullYear(), name: 'friend',
      modules: {
        water: true, mood: true, journal: true, sunday_review: true, life_wheel: true,
        look_back: true, travel: true, things: true, monthly: true, health: true,
        people: true, home: { meals: true }, learning: true, books: true, gratitude: true, year_review: true
      }
    };
    App.start(window.PLANNER, []);
    ready = true;
    syncPhotos();
    if (local?.dirty) save();
    else cache(C.store.state, false);
    C.initialState = undefined;
  }
  start();
})();
