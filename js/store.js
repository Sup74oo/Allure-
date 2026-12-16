// Stockage. Sur ton propre hébergement : base IndexedDB de l'appareil.
// Dans un artefact Claude : base privée de l'artefact, propre à ton compte.
(function (root) {
  const wait = (p, ms) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error('timeout')), ms))]);
  function idb() {
    return new Promise((ok, ko) => {
      const r = indexedDB.open('allure', 1);
      r.onupgradeneeded = () => { for (const s of ['meta', 'activites', 'traces']) r.result.createObjectStore(s); };
      r.onerror = () => ko(r.error);
      r.onsuccess = () => {
        const d = r.result;
        const tx = (s, m, f) => new Promise((y, n) => { const t = d.transaction(s, m); const q = f(t.objectStore(s)); t.oncomplete = () => y(q && q.result); t.onerror = t.onabort = () => n(t.error); });
        ok({
          kind: 'local',
          get: (s, k) => tx(s, 'readonly', o => o.get(k)), all: s => tx(s, 'readonly', o => o.getAll()),
          set: (s, k, v) => tx(s, 'readwrite', o => o.put(v, k)), del: (s, k) => tx(s, 'readwrite', o => o.delete(k)),
        });
      };
    });
  }
  async function cloud() {
    const [db, user] = await wait(Promise.all([root.claude.use('db'), root.claude.use('user')]), 25000);
    const id = db && user && await wait(user.id(), 10000);
    if (!id) return null;
    const me = db.collection('data/users/' + id).doc('allure'), col = s => me.collection(s), cp = v => JSON.parse(JSON.stringify(v));
    const retry = async f => { try { return await f(); } catch (e) { if (e && (e.code === 'unavailable' || e.code === 'resource_exhausted')) { await new Promise(r => setTimeout(r, 700 + Math.random() * 900)); return f(); } throw e; } };
    return {
      kind: 'claude',
      get: async (s, k) => { const x = await retry(() => col(s).doc(k).get()); return x.exists ? cp(x.data()) : undefined; },
      all: async s => {
        const out = []; let last = null;
        for (;;) {
          let q = col(s).orderBy('start', 'desc'); if (last != null) q = q.where('start', '<', last);
          const r = await retry(() => q.limit(1000).get()); r.docs.forEach(d => out.push(cp(d.data())));
          if (r.docs.length < 1000) return out; last = out.at(-1).start;
        }
      },
      set: (s, k, v) => retry(() => col(s).doc(k).set(cp(v))), del: (s, k) => retry(() => col(s).doc(k).delete()),
    };
  }
  root.Store = { open: async () => { if (root.claude && root.claude.use) { const c = await cloud(); if (c) return c; } return idb(); } };
})(self);
