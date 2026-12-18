'use strict';
/* Keyboard navigation. */

/* ---------- keyboard ---------- */
function selectCursorTenant(opts) {
  const r = state.results[state.cursor]; if (!r) return null;
  selectEntry(r.e, opts); return r.e;
}
function pageRows() { return Math.max(1, Math.floor(viewportHeight() / ROW_H) - 1); }

function onTenantKey(ev, fromInput) {
  const mod = ev.ctrlKey || ev.metaKey;
  switch (ev.key) {
    case 'ArrowDown': ev.preventDefault(); moveCursor(1); break;
    case 'ArrowUp': ev.preventDefault(); moveCursor(-1); break;
    case 'PageDown': ev.preventDefault(); moveCursor(pageRows()); break;
    case 'PageUp': ev.preventDefault(); moveCursor(-pageRows()); break;
    case 'Home': if (!fromInput || mod) { ev.preventDefault(); state.cursor = 0; ensureCursorVisible(); } break;
    case 'End': if (!fromInput || mod) { ev.preventDefault(); state.cursor = Math.max(0, state.results.length - 1); ensureCursorVisible(); } break;
    case 'Enter': {
      ev.preventDefault();
      if (!state.results.length) { setStatus('No customer to select.'); break; }
      const e = selectCursorTenant();
      if (e && mod) openPortal(lastUsedPortal(), { entry: e }); else focusPortals();
      break;
    }
    case 'Escape': ev.preventDefault(); clearSearch(); break;
    case 'ArrowRight': if (!fromInput && selectedEntry()) { ev.preventDefault(); focusPortals(); } break;
    case 'Backspace': if (!fromInput) { ev.preventDefault(); els.search.focus(); els.search.value = els.search.value.slice(0, -1); onSearchInput(); } break;
    case 'ContextMenu': case 'F10':
      if (ev.key === 'ContextMenu' || ev.shiftKey) { if (!fromInput) { ev.preventDefault(); openTenantMenuAtCursor(); } }
      break;
    default: break;
  }
}
// Remember the last search that produced nothing strong once the user moves on to a different one.
function trackQuery(rawNew) {
  const nq = norm(rawNew), prev = state.lastQuery;
  if (!prev) return;
  const extended = nq.startsWith(prev.q), truncated = !!nq && prev.q.startsWith(nq) && !extended;
  if (truncated) return;                           // backspacing: keep what we had
  if (!extended) {                                 // replaced or cleared
    if (prev.q.length >= 3 && prev.top < STRONG) state.missed = { q: prev.q, raw: prev.raw, at: Date.now() };
  }
  state.lastQuery = null;
}
function noteQueryResult() {
  const q = norm(state.query);
  if (q && !state.lastQuery) state.lastQuery = { q, raw: state.query, top: state.results.length ? state.results[0].score : 0 };
}
function clearSearch() {
  if (!els.search.value && !state.query) return;
  trackQuery('');
  els.search.value = ''; state.query = ''; state.lastLearned = null;
  runSearch(); els.search.focus();
}
function onSearchInput() {
  trackQuery(els.search.value);
  state.query = els.search.value; state.lastLearned = null;
  runSearch(); noteQueryResult();
}

function onPortalKey(ev) {
  const n = state.portals.length;
  const cols = portalCols(), cur = state.portalCursor;
  const go = (i) => { state.portalCursor = clamp(i, 0, n - 1); renderPortals(); scrollPortalIntoView(); };
  switch (ev.key) {
    // Left/Right walk all tiles in reading order and wrap at both ends, so they reach every tile on their own.
    case 'ArrowRight': ev.preventDefault(); go(cur + 1 < n ? cur + 1 : 0); break;
    case 'ArrowLeft': ev.preventDefault(); go(cur - 1 >= 0 ? cur - 1 : n - 1); break;
    // Up/Down loop inside the current column.
    case 'ArrowDown': ev.preventDefault(); go(cur + cols < n ? cur + cols : cur % cols); break;
    case 'ArrowUp': {
      ev.preventDefault();
      if (cur - cols >= 0) { go(cur - cols); break; }
      let last = cur; while (last + cols < n) last += cols;   // bottom tile of this column
      go(last); break;
    }
    case 'Home': ev.preventDefault(); go(0); break;
    case 'End': ev.preventDefault(); go(n - 1); break;
    case 'Enter': case ' ': ev.preventDefault(); openPortal(state.portals[state.portalCursor]); break;
    case 'Escape': ev.preventDefault(); els.search.focus(); break;
    case 'ContextMenu': case 'F10':
      if (ev.key === 'ContextMenu' || ev.shiftKey) { ev.preventDefault(); openPortalMenuAtCursor(); }
      break;
    default: break;
  }
}

function onGlobalKey(ev) {
  if (els.modalRoot.firstChild || !els.menu.hidden) return;
  const t = ev.target, tag = t && t.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if ((ev.key === 'k' && (ev.ctrlKey || ev.metaKey)) || (ev.key === '/' && tag !== 'BUTTON')) {
    ev.preventDefault(); els.search.focus(); els.search.select(); return;
  }
  if (ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey && ev.key !== ' ') els.search.focus(); // type-ahead from anywhere
}
