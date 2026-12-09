// Hub adapter for Home Base: gives the page the same db / user / sample interface it had as a
// Claude artifact, backed by /api/homebase in the TPC Hub.
(function () {
  let store = {}, me = null, owner = 'Jordana', ai = false, pending = 0;
  const subs = new Set();
  const snapKey = new Map();
  const notify = () => subs.forEach(f => f());
  async function pull() {
    if (pending) return;
    try {
      const r = await fetch('/api/homebase', { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      if (pending) return;
      store = j.store || {}; me = j.me; owner = j.owner; ai = j.ai; notify();
    } catch (e) { subs.forEach(f => f.err && f.err(e)); }
  }
  async function write(op, path, id, data) {
    pending++;
    (store[path] ||= {});
    if (op === 'delete') delete store[path][id]; else store[path][id] = data;
    notify();
    try {
      const r = await fetch('/api/homebase', { method: 'POST', body: JSON.stringify({ op, path, id, data }) });
      if (!r.ok) { const e = new Error('write'); e.code = r.status === 403 ? 'invalid_argument' : 'http_' + r.status; throw e; }
    } finally { pending--; setTimeout(pull, 300); }
  }
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(15)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('').slice(0, 20);
  function watch(key, build, cb, err) {
    const f = () => { const v = build(), s = JSON.stringify(v.raw); if (snapKey.get(f) === s) return; snapKey.set(f, s); cb(v.snap); };
    f.err = err; subs.add(f); if (Object.keys(store).length) f();
    return () => subs.delete(f);
  }
  const docRef = (path, id) => ({
    id,
    set: data => write('set', path, id, JSON.parse(JSON.stringify(data))),
    delete: () => write('delete', path, id),
    onSnapshot: (cb, err) => watch(path + '/' + id, () => { const d = (store[path] || {})[id]; return { raw: d ?? null, snap: { exists: !!d, data: () => d } }; }, cb, err),
  });
  const db = {
    collection: path => ({
      doc: id => docRef(path, id || newId()),
      onSnapshot: (cb, err) => watch(path, () => { const c = store[path] || {}; return { raw: c, snap: { docs: Object.entries(c).map(([id, d]) => ({ id, data: () => d })), metadata: { fromCache: false } } }; }, cb, err),
    }),
    doc: p => { const i = p.lastIndexOf('/'); return docRef(p.slice(0, i), p.slice(i + 1)); },
  };
  const ready = pull();
  setInterval(pull, 4000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
  window.claude = {
    use: async name => {
      await ready;
      if (name === 'db') return db;
      if (name === 'user') return { isOwner: async () => me === owner, id: async () => me, can: async () => true, search: async () => [] };
      if (name === 'sample') return ai ? { json: async prompt => {
        const r = await fetch('/api/homebase/extract', { method: 'POST', body: JSON.stringify({ prompt }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { const e = new Error(j.message || j.error || 'error'); e.code = j.error || 'error'; throw e; }
        return j.items;
      } } : null;
      return null;
    },
  };
})();
