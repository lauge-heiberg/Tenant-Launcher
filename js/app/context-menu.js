'use strict';
/* Right-click and keyboard context menu. */

/* ---------- context menu ---------- */
let menuReturn = null;
function showMenu(items, x, y) {
  menuReturn = document.activeElement;
  els.menu.replaceChildren(...items.map((it) => it.sep ? h('hr') :
    h('button', { type: 'button', role: 'menuitem', disabled: !!it.disabled, onclick: () => { closeMenu(false); it.action(); } }, it.label)));
  els.menu.hidden = false;
  const r = els.menu.getBoundingClientRect();
  els.menu.style.left = clamp(x, 4, window.innerWidth - r.width - 4) + 'px';
  els.menu.style.top = clamp(y, 4, window.innerHeight - r.height - 4) + 'px';
  const first = els.menu.querySelector('button:not([disabled])'); if (first) first.focus();
}
function closeMenu(restore = true) {
  if (els.menu.hidden) return;
  els.menu.hidden = true; els.menu.replaceChildren();
  if (restore && menuReturn && menuReturn.focus) menuReturn.focus();
}
els.menu.addEventListener('keydown', (ev) => {
  const btns = [...els.menu.querySelectorAll('button:not([disabled])')];
  const i = btns.indexOf(document.activeElement);
  if (ev.key === 'ArrowDown') { ev.preventDefault(); btns[(i + 1) % btns.length].focus(); }
  else if (ev.key === 'ArrowUp') { ev.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
  else if (ev.key === 'Home') { ev.preventDefault(); btns[0].focus(); }
  else if (ev.key === 'End') { ev.preventDefault(); btns[btns.length - 1].focus(); }
  else if (ev.key === 'Escape') { ev.preventDefault(); closeMenu(); }
  else if (ev.key === 'Tab') { ev.preventDefault(); closeMenu(); }
});
document.addEventListener('pointerdown', (ev) => { if (!els.menu.hidden && !els.menu.contains(ev.target)) closeMenu(false); }, true);
window.addEventListener('resize', () => closeMenu(false));
window.addEventListener('blur', () => closeMenu(false));
els.list.addEventListener('scroll', () => closeMenu(false), { passive: true });

function tenantMenuItems(entry) {
  const portal = lastUsedPortal();
  const q = norm(state.query);
  const mine = store.forTenant(entry.key);
  const items = [
    { label: 'Select', action: () => selectEntry(entry) },
    { label: `Open ${portal.name}`, action: () => { selectEntry(entry); openPortal(portal, { entry }); } },
    { label: 'Copy tenant ID', action: async () => setStatus((await copyText(entry.t.id)) ? 'Tenant ID copied.' : 'Could not copy.') },
  ];
  if (mine.length) {
    items.push({ sep: true });
    if (q && store.has(q, entry.key)) items.push({ label: `Forget “${q}” for this tenant`, action: () => forgetAssoc(q, entry) });
    items.push({ label: `Forget all learned searches (${mine.length})`, action: () => { store.forgetTenant(entry.key); afterAliasChange(`Forgot ${mine.length} learned search${mine.length === 1 ? '' : 'es'} for ${entry.t.name}.`); } });
  }
  return items;
}
function forgetAssoc(k, entry) { store.forget(k, entry.key); afterAliasChange(`Forgot “${k}” for ${entry.t.name}.`); }
function afterAliasChange(msg) { refreshAliasMap(); updateCounts(); runSearch({ keepCursorOnSelected: true }); if (msg) setStatus(msg); }

function openTenantMenuAtCursor() {
  const r = state.results[state.cursor]; if (!r) return;
  const row = $('t-' + state.cursor);
  const rect = row ? row.getBoundingClientRect() : els.list.getBoundingClientRect();
  showMenu(tenantMenuItems(r.e), rect.left + 24, rect.bottom - 8);
}
function portalMenuItems(portal) {
  const e = selectedEntry();
  const built = e ? buildPortalUrl(portal, e.t) : { ok: false };
  return [
    { label: 'Open', disabled: !e, action: () => openPortal(portal) },
    { label: 'Open in new window', disabled: !e, action: () => openPortal(portal, { newWindow: true }) },
    { label: 'Copy link', disabled: !built.ok, action: async () => setStatus((await copyText(built.url)) ? 'Link copied.' : 'Could not copy the link.') },
  ];
}
function openPortalMenuAtCursor() {
  const p = state.portals[state.portalCursor]; if (!p) return;
  const row = $('p-' + state.portalCursor); const rect = row.getBoundingClientRect();
  showMenu(portalMenuItems(p), rect.left + 24, rect.bottom - 8);
}
