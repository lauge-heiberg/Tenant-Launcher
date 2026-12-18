'use strict';
/* Mouse and input event wiring. */

/* ---------- mouse ---------- */
els.list.addEventListener('scroll', () => requestAnimationFrame(renderTenantRows), { passive: true });
if (window.ResizeObserver) new ResizeObserver(() => renderTenantRows()).observe(els.list);
els.list.addEventListener('click', (ev) => {
  const row = ev.target.closest('.row'); if (!row) return;
  state.cursor = Number(row.dataset.i);
  const e = selectCursorTenant();
  if (e) focusPortals();
});
els.list.addEventListener('contextmenu', (ev) => {
  const row = ev.target.closest('.row'); if (!row) return;
  ev.preventDefault();
  state.cursor = Number(row.dataset.i); renderTenantRows();
  showMenu(tenantMenuItems(state.results[state.cursor].e), ev.clientX, ev.clientY);
});
els.portals.addEventListener('click', (ev) => {
  const row = ev.target.closest('.row'); if (!row) return;
  state.portalCursor = Number(row.dataset.i); renderPortals();
  if (!selectedEntry()) { setStatus('Select a tenant first.'); els.search.focus(); return; }
  openPortal(state.portals[state.portalCursor]);
});
els.portals.addEventListener('contextmenu', (ev) => {
  const row = ev.target.closest('.row'); if (!row) return;
  ev.preventDefault();
  state.portalCursor = Number(row.dataset.i); renderPortals();
  showMenu(portalMenuItems(state.portals[state.portalCursor]), ev.clientX, ev.clientY);
});
els.search.addEventListener('input', onSearchInput);
els.search.addEventListener('keydown', (ev) => onTenantKey(ev, true));
els.list.addEventListener('keydown', (ev) => onTenantKey(ev, false));
els.portals.addEventListener('keydown', onPortalKey);
document.addEventListener('keydown', onGlobalKey);
