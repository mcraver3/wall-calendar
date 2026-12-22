/* Firebase sync shared by the wall (index.html) and the phone app (phone.html).

   Data in Firestore (project craver-calendar, only the 3 family logins can read/write):
     events/{eventId}   one document per event (same shape the apps already use)
     meta/cals          { list: [calendars] }   (names, colors, styles; NOT the show/hide filter)
     meta/seeded        set once the wall has uploaded the events it had stored on the device

   Per-device only (never synced): settings (S.set) and which calendars are hidden (filter chips).

   App API:
     CalSync.start({ wall, local(), onData(cals, events), onStatus(state) })
     CalSync.push(cals, events)   call after every local change; sends only what changed
     CalSync.live                 true once connected and the first data has arrived
     CalSync.user                 signed-in email or null
     CalSync.signOut()
*/
(function () {
  const V = '10.14.1', CDN = `https://www.gstatic.com/firebasejs/${V}/`;
  const CONFIG = {
    apiKey: 'AIzaSyDYOx7_S6-cDTz05ND_j_25BT2f5kKO_XE',
    authDomain: 'craver-calendar.firebaseapp.com',
    projectId: 'craver-calendar',
    storageBucket: 'craver-calendar.firebasestorage.app',
    messagingSenderId: '880602032395',
    appId: '1:880602032395:web:731c5d5f66023130975a0e'
  };
  const WALL_EMAIL = 'wall@craver-calendar.app';
  const HKEY = 'wallcal.hidden', EKEY = 'wallcal.lastEmail', SKIPKEY = 'wallcal.signinLater';
  // Events the app creates as preview samples; never uploaded from the wall's local copy.
  const SAMPLE_TITLES = new Set(['Thursday service', 'Sunday services', 'Dinner with family', 'Grocery pickup', 'Date night', 'Dentist', 'Book club', 'Trash day', 'Staff meeting', 'Christmas Eve', 'Oil change']);
  const PALETTE = ['#3b6ef5', '#ff6b4a', '#8b5cf6', '#d99a00', '#14a3a3', '#e84a8a', '#2f9e44', '#6b7280'];
  const DEFAULT_CALS = [
    { id: 'fam', name: 'Family', color: PALETTE[2], style: 'solid' },
    { id: 'church', name: 'Church', color: PALETTE[3], style: 'soft' },
    { id: 'wife', name: 'Becca', color: PALETTE[1], style: 'soft' },
    { id: 'me', name: 'Michael', color: PALETTE[0], style: 'soft' }
  ];

  let fb = null, auth = null, db = null, opts = null;
  let unsubs = [], gotE = false, gotC = false, ready = false, seeding = false;
  let remoteCals = null, remoteEvents = new Map();
  let syncedCals = '', syncedEv = new Map(), pending = null;

  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const clean = o => JSON.parse(JSON.stringify(o));
  const stable = v => Array.isArray(v) ? '[' + v.map(stable).join(',') + ']'
    : v && typeof v === 'object' ? '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}'
    : JSON.stringify(v);
  const noShow = cals => cals.map(c => { const o = Object.assign({}, c); delete o.show; return o; });
  const status = s => { API.state = s; try { opts && opts.onStatus && opts.onStatus(s); } catch (e) {} };
  const log = (...a) => { try { console.log('[sync]', ...a); } catch (e) {} };

  /* ---------- connect ---------- */
  async function boot() {
    // The copy built into the wall app (used only when it started before the internet was up) runs from file://.
    // It shows the last synced events and the wall app switches to the live version as soon as it's online.
    if (location.protocol === 'file:') { status('offline'); return; }
    status('loading');
    try {
      const [app, au, fs] = await Promise.all([
        import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js'), import(CDN + 'firebase-firestore.js')
      ]);
      fb = { au, fs };
      const a = app.initializeApp(CONFIG);
      auth = au.getAuth(a);
      try { db = fs.initializeFirestore(a, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
      catch (e) { log('offline cache unavailable', e); db = fs.getFirestore(a); }
      au.onAuthStateChanged(auth, u => {
        API.user = u ? u.email : null;
        if (u) { hideSignIn(); listen(); }
        else { stop(); status('signed-out'); if (!lsGet(SKIPKEY, false) || !opts.wall) showSignIn(); }
      });
    } catch (e) {
      log('could not load Firebase (offline?)', e); status('offline');
      setTimeout(boot, 30000);
    }
  }

  function stop() {
    unsubs.forEach(f => { try { f(); } catch (e) {} });
    unsubs = []; gotE = gotC = ready = false; API.live = false; pending = null;
    remoteCals = null; remoteEvents = new Map(); syncedCals = ''; syncedEv = new Map();
  }

  function listen() {
    stop(); status('connecting');
    const { fs } = fb;
    unsubs.push(fs.onSnapshot(fs.doc(db, 'meta', 'cals'), snap => {
      remoteCals = snap.exists() ? (snap.data().list || null) : null; gotC = true; after();
    }, err));
    unsubs.push(fs.onSnapshot(fs.collection(db, 'events'), qs => {
      remoteEvents = new Map(qs.docs.map(d => [d.id, Object.assign({}, d.data(), { id: d.id })])); gotE = true; after();
    }, err));
  }
  function err(e) { log('error', e); status(e && e.code === 'permission-denied' ? 'denied' : 'error'); }

  async function after() {
    if (!gotE || !gotC) return;
    if (!ready) {
      ready = true;
      try { await firstSync(); } catch (e) { log('first sync failed', e); }
    }
    emit();
  }

  /* First connection on this device: make sure calendars exist; the wall uploads what it had stored locally. */
  async function firstSync() {
    const { fs } = fb;
    const local = (opts.local && opts.local()) || {};
    const writes = [];
    if (!remoteCals || !remoteCals.length) {
      const list = local.cals && local.cals.length ? noShow(local.cals) : DEFAULT_CALS;
      remoteCals = clean(list);
      writes.push(['set', fs.doc(db, 'meta', 'cals'), { list: remoteCals }]);
    }
    if (opts.wall) {
      let seeded = true;
      try { seeded = (await fs.getDoc(fs.doc(db, 'meta', 'seeded'))).exists(); } catch (e) { log('seed check failed', e); }
      if (!seeded) {
        seeding = true;
        const mine = (local.events || []).filter(e => e && e.id && !SAMPLE_TITLES.has(e.title) && !remoteEvents.has(e.id));
        for (const e of mine) { const c = clean(e); remoteEvents.set(e.id, c); writes.push(['set', fs.doc(db, 'events', e.id), c]); }
        writes.push(['set', fs.doc(db, 'meta', 'seeded'), { at: fs.serverTimestamp(), by: 'wall', count: mine.length }]);
        log('uploading', mine.length, 'events from the wall');
      }
    }
    for (let i = 0; i < writes.length; i += 400) {
      const b = fs.writeBatch(db);
      writes.slice(i, i + 400).forEach(([op, ref, data]) => b.set(ref, data));
      await b.commit();
    }
    seeding = false;
    // Changes made on this device while it was still connecting: add/update them (never delete).
    if (pending) {
      const p = pending; pending = null; const b = fs.writeBatch(db); let n = 0;
      for (const e of p.events || []) {
        if (!e || !e.id || (!opts.wall && SAMPLE_TITLES.has(e.title) && !remoteEvents.has(e.id))) continue;
        const r = remoteEvents.get(e.id);
        if (!r || stable(clean(r)) !== stable(e)) { b.set(fs.doc(db, 'events', e.id), e); remoteEvents.set(e.id, e); n++; }
      }
      if (n) await b.commit();
    }
  }

  function emit() {
    const hidden = lsGet(HKEY, []);
    const cals = (remoteCals && remoteCals.length ? remoteCals : DEFAULT_CALS).map(c => Object.assign({}, c, { show: !hidden.includes(c.id) }));
    const events = [...remoteEvents.values()].map(e => Object.assign({ skip: [] }, e, { skip: e.skip || [] }));
    syncedCals = stable(noShow(cals));
    syncedEv = new Map(events.map(e => [e.id, stable(clean(e))]));
    API.live = true; status('live');
    try { opts.onData(clean(cals), clean(events)); } catch (e) { log('onData failed', e); }
  }

  /* ---------- local changes -> cloud ---------- */
  function push(cals, events) {
    lsSet(HKEY, (cals || []).filter(c => c.show === false).map(c => c.id));
    if (!fb || !auth || !auth.currentUser) return false;            // signed out: stays on this device
    if (!ready || seeding) { pending = { cals: clean(cals), events: clean(events) }; return false; } // connecting: send once ready
    const { fs } = fb; const b = fs.writeBatch(db); let n = 0;
    const cs = stable(clean(noShow(cals)));
    if (cs !== syncedCals) { b.set(fs.doc(db, 'meta', 'cals'), { list: clean(noShow(cals)) }); syncedCals = cs; n++; }
    const seen = new Set();
    for (const e of events) {
      if (!e || !e.id) continue;
      seen.add(e.id);
      const c = clean(e), s = stable(c);
      if (syncedEv.get(e.id) !== s) { b.set(fs.doc(db, 'events', e.id), c); syncedEv.set(e.id, s); n++; }
    }
    for (const id of [...syncedEv.keys()]) if (!seen.has(id)) { b.delete(fs.doc(db, 'events', id)); syncedEv.delete(id); n++; }
    if (n) b.commit().catch(err);
    return true;
  }

  /* ---------- sign-in screen (shown once per device) ---------- */
  let box = null;
  function showSignIn() {
    if (box) { box.hidden = false; return; }
    const wall = opts.wall;
    const css = document.createElement('style');
    css.textContent = `
#csIn{position:fixed;inset:0;z-index:19;background:#000a;display:grid;place-items:${wall ? 'start center' : 'center'};padding:${wall ? '6vh' : '5vw'} 5vw;font:inherit}
#csIn[hidden]{display:none!important}
#csIn form{background:var(--bg,#fff);color:var(--ink,#111);border-radius:18px;padding:1.6em 1.7em;width:min(30em,100%);box-shadow:0 20px 60px #0006;display:grid;gap:.8em}
#csIn h2{margin:0;font-size:1.35em}
#csIn p{margin:0;opacity:.7;font-size:.95em}
#csIn label{display:grid;gap:.3em;font-size:.9em;font-weight:600}
#csIn input{font:inherit;font-size:1.05em;padding:.7em .8em;border-radius:10px;border:1px solid #8886;background:transparent;color:inherit;width:100%;box-sizing:border-box}
#csIn .row{display:flex;gap:.6em;justify-content:flex-end;margin-top:.3em}
#csIn button{font:inherit;font-weight:600;padding:.7em 1.2em;border-radius:99px;border:0;cursor:pointer}
#csIn .go{background:var(--acc,#3b6ef5);color:#fff}
#csIn .later{background:transparent;color:inherit;opacity:.7}
#csIn .msg{color:#d33;min-height:1.2em;font-size:.9em;opacity:1}`;
    document.head.appendChild(css);
    box = document.createElement('div'); box.id = 'csIn';
    box.innerHTML = `<form autocomplete="on">
      <h2>${wall ? 'Connect the wall calendar' : 'Sign in to the family calendar'}</h2>
      <p>${wall ? 'Sign in once so the wall stays in sync with your phones.' : 'You only need to do this once on this phone.'}</p>
      <label>Email<input type="email" name="email" autocomplete="username" autocapitalize="off" spellcheck="false" required></label>
      <label>Password<input type="password" name="password" autocomplete="current-password" required></label>
      <p class="msg" role="alert"></p>
      <div class="row">${wall ? '<button type="button" class="later">Not now</button>' : ''}<button type="submit" class="go">Sign in</button></div>
    </form>`;
    document.body.appendChild(box);
    const f = box.querySelector('form'), msg = box.querySelector('.msg');
    f.email.value = wall ? WALL_EMAIL : lsGet(EKEY, '');
    const later = box.querySelector('.later');
    if (later) later.onclick = () => { lsSet(SKIPKEY, true); box.hidden = true; };
    f.password.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { cancelable: true })); } });
    f.onsubmit = async e => {
      e.preventDefault(); msg.textContent = '';
      const email = f.email.value.trim(), pw = f.password.value;
      if (!email || !pw) { msg.textContent = 'Enter the email and password.'; return; }
      const go = f.querySelector('.go'); go.disabled = true; go.textContent = 'Signing in…';
      try {
        await fb.au.signInWithEmailAndPassword(auth, email, pw);
        lsSet(EKEY, email); lsSet(SKIPKEY, false); f.password.value = '';
        hideSignIn(); try { document.activeElement && document.activeElement.blur(); } catch (z) {}
      } catch (x) {
        const c = x && x.code || '';
        msg.textContent = /invalid|wrong-password|user-not-found/.test(c) ? 'That email or password didn\u2019t match.'
          : /network/.test(c) ? 'No internet connection. Try again in a moment.'
          : /too-many/.test(c) ? 'Too many tries. Wait a minute and try again.' : 'Couldn\u2019t sign in (' + c + ').';
      }
      go.disabled = false; go.textContent = 'Sign in';
    };
  }
  function hideSignIn() { if (box) box.hidden = true; }

  const API = {
    live: false, user: null, state: 'idle',
    start(o) { opts = o || {}; boot(); },
    push,
    signIn() { lsSet(SKIPKEY, false); if (fb && !API.user) showSignIn(); },
    signOut() { if (fb && auth) return fb.au.signOut(auth); }
  };
  window.CalSync = API;
})();
