// RANGER FILES — live database used by the teacher page and the team iPads.
// ONLINE (github.io): Firebase Realtime Database, everything under "ranger/".
// LOCAL (localhost / 192.168.x.x on this laptop): the small server in server.js. Same functions either way.
(function () {
  const LOCAL = /^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname) || location.protocol === 'file:';
  const listeners = new Set(); let online = true;
  function setOnline(v) { if (v === online) return; online = v; listeners.forEach(f => f(v)); }
  const clean = v => v === undefined ? null : JSON.parse(JSON.stringify(v));   // Firebase refuses "undefined"

  if (!LOCAL && window.firebase && window.FIREBASE_CONFIG) {
    const app = firebase.initializeApp(window.FIREBASE_CONFIG), auth = firebase.auth(), db = firebase.database();
    let offset = 0, uid = null;
    db.ref('.info/serverTimeOffset').on('value', s => { offset = s.val() || 0; });
    let seen = false;   // Firebase says 'not connected' for a moment while it starts: only warn if it really drops
    db.ref('.info/connected').on('value', s => { if (s.val()) { seen = true; setOnline(true); } else if (seen) setOnline(false); });
    setTimeout(() => { if (!seen) setOnline(false); }, 8000);
    const ready = new Promise(res => { auth.onAuthStateChanged(u => { if (u) { uid = u.uid; res(u); } }); auth.signInAnonymously().catch(e => console.warn('auth', e)); });
    const R = p => db.ref('ranger/' + String(p).replace(/^\/+/, ''));
    const isMeta = p => /^sessions\/[^/]+\/meta$/.test(p);
    async function wrap(f) { try { await ready; const r = await f(); return Object.assign({ ok: true }, r || {}); } catch (e) { console.warn('DB', e); return { ok: false, error: String(e && e.message || e) }; } }
    window.DB = {
      mode: 'online',
      now: () => Date.now() + offset,
      on(path, cb) { let off = null, stop = false; ready.then(() => { if (stop) return; const r = R(path), h = r.on('value', s => cb(s.val()), e => console.warn('listen', path, e)); off = () => r.off('value', h); }); return () => { stop = true; if (off) off(); }; },
      get: async path => { try { await ready; return (await R(path).once('value')).val(); } catch (e) { console.warn('get', path, e); return null; } },
      set: (path, value) => wrap(() => R(path).set(isMeta(path) && value ? Object.assign(clean(value), { owner: uid }) : clean(value))),
      update: (path, value) => wrap(() => R(path).update(clean(value))),
      remove: path => wrap(() => R(path).remove()),
      push: (path, value) => wrap(async () => { const r = R(path).push(); await r.set(clean(value)); return { id: r.key }; }),
      claim: (path, value) => wrap(async () => { const t = await R(path).transaction(cur => (cur == null || cur === value) ? value : undefined); return t.committed ? {} : { ok: false, by: t.snapshot.val() }; }),
      onConnection: f => { listeners.add(f); f(online); }
    };
    return;
  }

  // ---------------- local preview: server.js ----------------
  const base = '';
  let offset = 0;   // server clock minus this device's clock, so START begins at the same moment on every iPad
  async function syncClock() {
    try { const t0 = Date.now(); const r = await (await fetch(base + '/db/time', { cache: 'no-store' })).json(); const t1 = Date.now(); offset = r.now - (t0 + t1) / 2; } catch (e) {}
  }
  syncClock(); setInterval(syncClock, 60000);
  async function op(o) {
    for (let i = 0; i < 4; i++) {
      try { const r = await fetch(base + '/db', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }); return await r.json(); }
      catch (e) { await new Promise(r => setTimeout(r, 600 * (i + 1))); }
    }
    return { ok: false, error: 'offline' };
  }
  // all listeners share ONE live connection (browsers allow only 6 per server)
  const subsL = new Set(); let es = null, reopenT = null;
  function reopen() {
    clearTimeout(reopenT);
    reopenT = setTimeout(() => {
      if (es) es.close(); es = null;
      const paths = [...new Set([...subsL].map(l => l.path))]; if (!paths.length) return;
      es = new EventSource(base + '/db/stream?paths=' + encodeURIComponent(paths.join('|')));
      es.onmessage = e => { setOnline(true); const { p, v } = JSON.parse(e.data); subsL.forEach(l => { if (l.path === p) l.cb(v); }); };
      es.onerror = () => { setOnline(false); es.close(); es = null; reopenT = setTimeout(reopen, 1500); };
    }, 30);
  }
  window.DB = {
    mode: 'local',
    now: () => Date.now() + offset,
    on(path, cb) {   // calls cb(value) now and on every change; returns a function that stops listening
      const L = { path, cb }; subsL.add(L); reopen();
      return () => { subsL.delete(L); reopen(); };
    },
    get: async path => (await op({ op: 'get', path })).value,
    set: (path, value) => op({ op: 'set', path, value }),
    update: (path, value) => op({ op: 'update', path, value }),
    remove: path => op({ op: 'remove', path }),
    push: (path, value) => op({ op: 'push', path, value }),
    claim: (path, value) => op({ op: 'claim', path, value }),   // set only if empty (or already ours) -> {ok}
    onConnection: f => { listeners.add(f); f(online); }
  };
})();
