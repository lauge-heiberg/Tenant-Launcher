'use strict';
/* Tenant selection, selected-tenant card and learning from selections. */

/* ---------- selection + learning ---------- */
function refreshAliasMap() { state.aliasMap = store.buildAliasMap(Date.now()); }

function learnFromSelection(entry) {
  const notes = [];
  const k = norm(state.query);
  const last = state.lastLearned;
  const duplicate = last && last.q === k && last.key === entry.key; // same search + same pick: not a new signal
  if (k.length >= MIN_ALIAS_LEN && !duplicate) {
    state.lastLearned = { q: k, key: entry.key };
    if (store.shouldLearn(entry, state.query)) { const r = store.learn(k, entry.key); if (r) notes.push(r.key); }
  }
  // Abandoned search ("foo" found nothing) followed by the search that did work ("bar" -> Bar Ltd)
  const m = state.missed;
  if (m && Date.now() - m.at < MISSED_TTL && m.q !== k) {
    if (store.shouldLearnMissed(entry, m.raw)) { const r = store.learn(m.q, entry.key); if (r) notes.push(r.key); }
    state.missed = null;
  }
  if (notes.length) {
    refreshAliasMap(); updateCounts();
    setStatus(`Remembered ${notes.map((x) => `“${x}”`).join(' and ')} for ${entry.t.name}.`);
  }
}

function selectEntry(entry, { learn = true } = {}) {
  state.selectedKey = entry.key;
  if (learn) learnFromSelection(entry);
  store.setPref('lastTenantId', entry.key);
  renderSelected(); renderPortals(); renderTenantRows(); renderFooter();
}

function selectedEntry() { return state.entryByKey.get(state.selectedKey) || null; }

function renderSelected() {
  const e = selectedEntry();
  if (!e) {
    els.card.replaceChildren(h('div', { class: 'lbl' }, 'Selected tenant'),
      h('div', { class: 'name muted' }, 'None yet'),
      h('div', { class: 'dom' }, state.tenants.length ? 'Search, then press Enter to select.' : 'Load a customer list to begin.'));
    return;
  }
  els.card.replaceChildren(
    h('div', { class: 'lbl' }, 'Selected tenant'),
    h('div', { class: 'name' }, e.t.name),
    h('div', { class: 'dom' }, e.t.domain || 'No domain in CSV'),
    h('div', { class: 'idline' }, h('span', { class: 'mono' }, e.t.id),
      h('button', { class: 'btn small', type: 'button', onclick: async () => setStatus((await copyText(e.t.id)) ? 'Tenant ID copied.' : 'Could not copy.') }, 'Copy ID')));
}

function renderFooter() {
  const e = selectedEntry();
  els.selSummary.textContent = e ? `Selected: ${e.t.name}` : 'No tenant selected';
}
