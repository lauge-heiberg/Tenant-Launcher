'use strict';
/* Start-up. */

/* ---------- init ---------- */
// The GitHub Pages preview, and any page opened with ?demo, starts with the sample customers loaded.
function isDemo() {
  return /[?&]demo(?:[=&]|$)/.test(location.search) || /\.github\.io$/i.test(location.hostname);
}

function init() {
  store = createStore(safeStorage());
  store.load();
  const v = validatePortals(PORTALS);
  state.portals = v.portals;
  if (v.errors.length) showBanner('error', 'Portal configuration problem: ' + v.errors.join(' '));
  const prefs = store.prefs();
  applySplit(prefs.splitterPosition);
  state.lastPortalId = prefs.lastPortalId && state.portals.some((p) => p.id === prefs.lastPortalId) ? prefs.lastPortalId : null;
  state.portalCursor = Math.max(0, state.portals.findIndex((p) => p.id === state.lastPortalId));
  if (store.loadNote) showBanner('warn', store.loadNote);
  else if (!store.persistent) showBanner('warn', 'Browser storage is unavailable. Learned searches and settings will be lost when you close this tab.');

  const cached = store.loadCustomers();
  if (cached) {
    const res = parseCustomers(cached.text);
    state.selectedKey = prefs.lastTenantId;
    setTenants(res.tenants, { source: cached.name === 'sample data' ? 'sample' : 'file', name: cached.name });
  } else if (isDemo()) { loadSample(); }
  else { setTenants([], null); }
  updateCounts();
  els.search.focus();
}
init();
