'use strict';
/* Virtualised tenant list and search. */

/* ---------- tenant list (virtualised) ---------- */
function viewportHeight() { return els.list.clientHeight || 600; }

function renderTenantRows() {
  const n = state.results.length;
  els.inner.style.height = n * ROW_H + 'px';
  const top = els.list.scrollTop, vh = viewportHeight();
  const start = Math.max(0, Math.floor(top / ROW_H) - 6);
  const end = Math.min(n, Math.ceil((top + vh) / ROW_H) + 6);
  const frag = document.createDocumentFragment();
  for (let i = start; i < end; i++) {
    const r = state.results[i], t = r.e.t;
    const sel = r.e.key === state.selectedKey;
    const row = h('div', {
      class: 'row' + (i === state.cursor ? ' cursor' : '') + (sel ? ' selected' : ''),
      role: 'option', id: 't-' + i, 'aria-selected': sel ? 'true' : 'false',
      'aria-setsize': n, 'aria-posinset': i + 1, 'data-i': i,
      title: `${t.name}\n${t.domain || '(no domain)'}\n${t.id}`,
      style: `top:${i * ROW_H}px`,
    },
      h('div', { class: 'r1' }, h('span', { class: 'nm' }, t.name),
        r.via ? h('span', { class: 'via', title: `Used ${r.via.uses} time${r.via.uses === 1 ? '' : 's'}` }, `learned “${r.via.k}”`) : null),
      h('div', { class: 'r2' }, t.domain || 'No domain'));
    frag.append(row);
  }
  els.inner.replaceChildren(frag);
  const cur = state.results[state.cursor];
  if (cur) els.search.setAttribute('aria-activedescendant', 't-' + state.cursor);
  else els.search.removeAttribute('aria-activedescendant');
}

function ensureCursorVisible() {
  const top = state.cursor * ROW_H, vh = viewportHeight();
  if (top < els.list.scrollTop) els.list.scrollTop = top;
  else if (top + ROW_H > els.list.scrollTop + vh) els.list.scrollTop = top + ROW_H - vh;
  renderTenantRows();
}

function renderEmptyState() {
  const empty = els.empty;
  if (!state.tenants.length) {
    empty.hidden = false;
    empty.replaceChildren(
      h('strong', null, 'Load your customer list'),
      h('div', null, 'Choose Customers.csv, or drop it anywhere on this page.'),
      h('div', null, 'Columns: ', h('code', null, 'TenantId,Name,Domain')),
      h('div', { class: 'actions' },
        h('button', { class: 'btn primary', type: 'button', onclick: () => els.file.click() }, 'Load Customers.csv'),
        h('button', { class: 'btn', type: 'button', onclick: loadSample }, 'Try sample data')));
  } else if (!state.results.length) {
    empty.hidden = false;
    empty.replaceChildren(h('strong', null, 'No customers match'), h('div', null, `Nothing found for “${state.query.trim()}”. Press Esc to clear the search.`));
  } else { empty.hidden = true; empty.replaceChildren(); }
}

function updateCounts() {
  const total = state.tenants.length;
  els.count.textContent = total ? `${nf.format(total)} customer${total === 1 ? '' : 's'} loaded` : 'No customers loaded';
  els.resultInfo.textContent = !total ? '' : norm(state.query) ? `${nf.format(state.results.length)} of ${nf.format(total)}` : nf.format(total);
  els.learnedCount.textContent = nf.format(store ? store.count() : 0);
  els.btnLoad.textContent = total ? 'Reload Customers.csv' : 'Load Customers.csv';
}

function runSearch({ keepCursorOnSelected = false } = {}) {
  const q = norm(state.query);
  state.results = q ? search(state.index, state.aliasMap, state.query, Date.now(), 500) : state.allResults;
  if (!q || !keepCursorOnSelected) {
    const at = !q ? state.results.findIndex((r) => r.e.key === state.selectedKey) : -1;
    state.cursor = at >= 0 ? at : 0;
  }
  state.cursor = clamp(state.cursor, 0, Math.max(0, state.results.length - 1));
  els.list.scrollTop = 0;
  renderEmptyState(); updateCounts();
  ensureCursorVisible();
}

function moveCursor(delta) {
  const n = state.results.length; if (!n) return;
  state.cursor = clamp(state.cursor + delta, 0, n - 1);
  ensureCursorVisible();
}
