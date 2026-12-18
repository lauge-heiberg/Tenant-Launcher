'use strict';
/* Portal tiles and opening portals. */

/* ---------- portals ---------- */
// Monogram and hue for each tile (own marks, not the vendors' logos).
const PORTAL_LOOK = {
  entra: ['E', 200], intune: ['In', 150], exchange: ['Ex', 215], m365: ['365', 12],
  sharepoint: ['SP', 175], partner: ['PC', 265], teams: ['T', 245],
};
// How many tiles sit in one grid row right now (the grid reflows with the pane width).
function portalCols() {
  const kids = els.portals.children;
  if (!kids.length) return 1;
  const top = kids[0].offsetTop; let c = 0;
  while (c < kids.length && kids[c].offsetTop === top) c++;
  return Math.max(1, c);
}
function renderPortals() {
  const e = selectedEntry();
  els.portalHint.textContent = e ? '' : 'Select a tenant first';
  const rows = state.portals.map((p, i) => {
    const missing = e && p.needs.includes('domain') && !e.t.domain;
    const disabled = !e || missing;
    return h('div', {
      class: 'row' + (i === state.portalCursor ? ' cursor' : '') + (disabled ? ' disabled' : '') + (p.id === state.lastPortalId ? ' selected' : ''),
      role: 'option', id: 'p-' + i, 'data-i': i, 'aria-disabled': disabled ? 'true' : 'false',
      title: missing ? 'This tenant has no domain in the CSV' : p.host,
    },
      h('span', { class: 'ico', style: '--h:' + (PORTAL_LOOK[p.id] ? PORTAL_LOOK[p.id][1] : 200), 'aria-hidden': 'true' }, PORTAL_LOOK[p.id] ? PORTAL_LOOK[p.id][0] : p.name.slice(0, 2)),
      h('span', { class: 'nm' }, p.name),
      h('span', { class: 'r2' }, p.host),
      missing ? h('span', { class: 'tag' }, 'needs domain') : null);
  });
  els.portals.replaceChildren(...rows);
  els.portals.setAttribute('aria-activedescendant', 'p-' + state.portalCursor);
}

function openPortal(portal, { newWindow = false, entry = null } = {}) {
  const e = entry || selectedEntry();
  if (!e) { setStatus('Select a tenant first.'); els.search.focus(); return; }
  const built = buildPortalUrl(portal, e.t);
  if (!built.ok) { showBanner('warn', built.reason); return; }
  let w = null;
  try { w = newWindow ? window.open(built.url, '_blank', 'popup=yes,width=1280,height=860') : window.open(built.url, '_blank'); }
  catch (err) { w = null; }
  state.lastPortalId = portal.id; store.setPref('lastPortalId', portal.id);
  renderPortals();
  if (!w) {
    showBanner('warn', `Your browser blocked the new tab for ${portal.name}.`, [
      { label: `Open ${portal.name}`, href: built.url },
      { label: 'Copy link', onClick: async () => setStatus((await copyText(built.url)) ? 'Link copied.' : 'Could not copy the link.') },
    ]);
  } else {
    try { w.opener = null; } catch (err) { /* cross-origin already */ }
    if (!els.banner.hidden && els.banner.classList.contains('warn')) hideBanner();
    setStatus(`Opened ${portal.name} for ${e.t.name}.`);
  }
}

function lastUsedPortal() {
  return state.portals.find((p) => p.id === state.lastPortalId) || state.portals[0];
}
function focusPortals() {
  if (!selectedEntry()) return;
  const i = state.portals.findIndex((p) => p.id === state.lastPortalId);
  state.portalCursor = i >= 0 ? i : 0;
  renderPortals(); els.portals.focus(); scrollPortalIntoView();
}
function scrollPortalIntoView() {
  const el = $('p-' + state.portalCursor); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
}
