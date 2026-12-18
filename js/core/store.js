'use strict';
/* localStorage store: learned searches and preferences. */

/* ---------- storage/localStorageStore (+ alias learning) ---------- */

function createStore(storage) {
  const defaults = () => ({ version: SCHEMA_VERSION, aliases: {}, preferences: { splitterPosition: 62, lastTenantId: null, lastPortalId: null } });
  let data = defaults();
  const store = { persistent: !!storage, loadNote: null };

  function migrate(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.version === SCHEMA_VERSION) return raw;
    // Future: if (raw.version === 1) raw = upgradeV1toV2(raw); ...
    return null; // unknown/newer schema: don't guess
  }
  function sanitize(raw) {
    const out = defaults();
    const al = raw.aliases && typeof raw.aliases === 'object' ? raw.aliases : {};
    for (const [rk, bucket] of Object.entries(al)) {
      const k = norm(rk);
      if (k.length < MIN_ALIAS_LEN || !bucket || typeof bucket !== 'object') continue;
      for (const [tid, rec] of Object.entries(bucket)) {
        if (!rec || typeof rec !== 'object') continue;
        const uses = Math.max(1, Math.floor(Number(rec.uses)) || 1);
        const lastUsed = Number.isFinite(Number(rec.lastUsed)) ? Number(rec.lastUsed) : 0;
        const b = out.aliases[k] || (out.aliases[k] = {});
        const t = tenantKey(tid);
        if (b[t]) { b[t].uses += uses; b[t].lastUsed = Math.max(b[t].lastUsed, lastUsed); } else b[t] = { uses, lastUsed };
      }
    }
    const p = raw.preferences && typeof raw.preferences === 'object' ? raw.preferences : {};
    const sp = Number(p.splitterPosition);
    if (Number.isFinite(sp) && sp >= 25 && sp <= 85) out.preferences.splitterPosition = sp;
    if (typeof p.lastTenantId === 'string') out.preferences.lastTenantId = tenantKey(p.lastTenantId) || null;
    if (typeof p.lastPortalId === 'string') out.preferences.lastPortalId = p.lastPortalId;
    return out;
  }
  store.load = () => {
    if (!storage) return;
    let txt = null;
    try { txt = storage.getItem(STORAGE_KEY); } catch (e) { store.persistent = false; return; }
    if (txt == null) return;
    try {
      const m = migrate(JSON.parse(txt));
      if (!m) throw new Error('unsupported');
      data = sanitize(m);
    } catch (e) {
      store.loadNote = 'Saved settings could not be read, so they were reset.';
      try { storage.setItem(STORAGE_KEY + '.unreadable', txt); } catch (e2) { /* ignore */ }
      data = defaults();
    }
  };
  store.save = () => {
    if (!storage) return false;
    try { storage.setItem(STORAGE_KEY, JSON.stringify(data)); return true; }
    catch (e) { store.persistent = false; return false; }
  };
  Object.defineProperty(store, 'data', { get: () => data });
  store.prefs = () => data.preferences;
  store.setPref = (name, value) => { data.preferences[name] = value; store.save(); };

  const bucketOf = (k) => data.aliases[k];
  store.has = (k, tid) => !!(bucketOf(k) && bucketOf(k)[tenantKey(tid)]);
  store.hasOthers = (k, tid) => { const b = bucketOf(k), t = tenantKey(tid); return !!b && Object.keys(b).some((x) => x !== t); };

  function prune(tid, currentKey) {
    const mine = [];
    for (const [k, b] of Object.entries(data.aliases)) if (b[tid]) mine.push([k, b[tid]]);
    if (mine.length > MAX_ALIASES_PER_TENANT) {
      mine.filter(([k]) => k !== currentKey)
          .sort((a, b) => (a[1].uses - b[1].uses) || (a[1].lastUsed - b[1].lastUsed))
          .slice(0, mine.length - MAX_ALIASES_PER_TENANT)
          .forEach(([k]) => store.forget(k, tid, true));
    }
    const all = store.list();
    if (all.length > MAX_ASSOCIATIONS) {
      all.sort((a, b) => (a.uses - b.uses) || (a.lastUsed - b.lastUsed))
         .slice(0, all.length - MAX_ASSOCIATIONS).forEach((r) => store.forget(r.key, r.tenantKey, true));
    }
  }
  // search term + deliberate tenant selection = learned association
  store.learn = (rawQuery, tid, now) => {
    const k = norm(rawQuery);
    if (k.length < MIN_ALIAS_LEN) return null;
    const t = tenantKey(tid); if (!t) return null;
    now = now == null ? Date.now() : now;
    const b = data.aliases[k] || (data.aliases[k] = {});
    const rec = b[t] || (b[t] = { uses: 0, lastUsed: 0 });
    rec.uses += 1; rec.lastUsed = now;
    prune(t, k);
    store.save();
    return { key: k, uses: rec.uses };
  };
  store.forget = (k, tid, silent) => {
    const b = bucketOf(k); if (!b) return;
    delete b[tenantKey(tid)];
    if (!Object.keys(b).length) delete data.aliases[k];
    if (!silent) store.save();
  };
  store.forgetTenant = (tid) => {
    const t = tenantKey(tid);
    for (const k of Object.keys(data.aliases)) store.forget(k, t, true);
    store.save();
  };
  store.forgetAll = () => { data.aliases = {}; store.save(); };
  store.forTenant = (tid) => {
    const t = tenantKey(tid), out = [];
    for (const [k, b] of Object.entries(data.aliases)) if (b[t]) out.push({ key: k, ...b[t] });
    return out;
  };
  store.list = () => {
    const out = [];
    for (const [k, b] of Object.entries(data.aliases))
      for (const [t, r] of Object.entries(b)) out.push({ key: k, tenantKey: t, uses: r.uses, lastUsed: r.lastUsed });
    return out;
  };
  store.count = () => store.list().length;
  store.buildAliasMap = (now) => {
    now = now == null ? Date.now() : now;
    const m = new Map();
    for (const r of store.list()) {
      if (!m.has(r.tenantKey)) m.set(r.tenantKey, []);
      m.get(r.tenantKey).push({ k: r.key, words: r.key.split(' '), uses: r.uses, lastUsed: r.lastUsed, boost: aliasBoost(r.uses, r.lastUsed, now) });
    }
    return m;
  };
  // Learn only when it adds information: skip plain ways of typing the tenant's own name.
  store.shouldLearn = (entry, rawQuery) => {
    const k = norm(rawQuery);
    if (k.length < MIN_ALIAS_LEN) return false;
    if (store.has(k, entry.key) || store.hasOthers(k, entry.key)) return true; // reinforce, or disambiguate
    return !isOwnText(entry, rawQuery); // raw text, so pasted domains/IDs are still recognised as the tenant's own
  };

  // A search that found nothing strong, followed by a different search + selection: the abandoned term is
  // probably another name for the tenant that was finally picked. Skip typos / partial forms of its own name.
  store.shouldLearnMissed = (entry, rawQuery) => {
    const k = norm(rawQuery);
    if (k.length < 3 || isOwnText(entry, rawQuery)) return false;
    const words = entry.nameWords.concat(entry.domainWords);
    return !k.split(' ').some((tok) => words.some((w) => osaDistance(tok, w, 1) <= 1));
  };

  // cached customer list, so a reload doesn't need a re-import
  store.saveCustomers = (text, name) => {
    if (!storage) return false;
    try { storage.setItem(CUSTOMERS_KEY, JSON.stringify({ text, name, savedAt: Date.now() })); return true; }
    catch (e) { return false; }
  };
  store.loadCustomers = () => {
    if (!storage) return null;
    try { const o = JSON.parse(storage.getItem(CUSTOMERS_KEY)); return o && typeof o.text === 'string' ? o : null; }
    catch (e) { return null; }
  };
  store.clearCustomers = () => { try { storage && storage.removeItem(CUSTOMERS_KEY); } catch (e) { /* ignore */ } };
  return store;
}
