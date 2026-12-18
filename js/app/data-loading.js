'use strict';
/* Loading Customers.csv (picker, drag and drop, cache). */

/* ---------- data loading ---------- */
function setTenants(tenants, meta) {
  state.tenants = tenants;
  state.index = buildIndex(tenants);
  state.entryByKey = new Map(state.index.map((e) => [e.key, e]));
  state.allResults = state.index.map((e) => ({ e, score: 0, via: null }));
  state.meta = meta;
  if (!state.entryByKey.has(state.selectedKey)) state.selectedKey = null;
  refreshAliasMap();
  runSearch({ keepCursorOnSelected: false });
  renderSelected(); renderPortals(); renderFooter();
}

function summarise(res, name) {
  const s = res.stats, bits = [];
  const skipped = s.skippedNoId + s.skippedSparse;
  if (skipped) bits.push(`${skipped} row${skipped === 1 ? '' : 's'} skipped`);
  if (s.duplicates) bits.push(`${s.duplicates} duplicate ID${s.duplicates === 1 ? '' : 's'} merged`);
  if (s.missingDomain) bits.push(`${s.missingDomain} without a domain`);
  if (s.unusualIds) bits.push(`${s.unusualIds} ID${s.unusualIds === 1 ? '' : 's'} that don’t look like GUIDs`);
  if (s.unterminatedQuote) bits.push('an unclosed quote near the end');
  if (s.replacementChars) bits.push('some characters could not be decoded (is the file UTF-8?)');
  return { text: `${nf.format(res.tenants.length)} customers loaded from ${name}.` + (bits.length ? ' Heads up: ' + bits.join(', ') + '.' : ''), warn: bits.length > 0 };
}

function showImportDetails(res, name) {
  const s = res.stats;
  openModal('Import notes', (body) => {
    body.append(h('p', null, `${name}: ${nf.format(s.rows)} data rows read, ${nf.format(res.tenants.length)} customers kept.`),
      h('ul', { class: 'ul' },
        s.headerSkipped ? h('li', null, 'First row treated as a header.') : null,
        s.skippedNoId ? h('li', null, `${s.skippedNoId} rows had no tenant ID and were skipped.`) : null,
        s.skippedSparse ? h('li', null, `${s.skippedSparse} rows had fewer than two usable fields and were skipped.`) : null,
        s.duplicates ? h('li', null, `${s.duplicates} rows repeated a tenant ID. They were merged into the first occurrence.`) : null,
        s.missingDomain ? h('li', null, `${s.missingDomain} customers have no domain. Portals that need a domain are disabled for them.`) : null,
        s.unusualIds ? h('li', null, `${s.unusualIds} tenant IDs are not GUIDs. Check that the columns are in the order TenantId, Name, Domain.`) : null,
        s.unterminatedQuote ? h('li', null, 'A quoted field was never closed, so the rows after it may be merged.') : null));
    if (res.issues.length) {
      body.append(h('p', null, 'Skipped rows:'), h('ul', { class: 'ul' }, res.issues.map((i) => h('li', null, `Row ${i.row}: ${i.reason}`))));
    }
  });
}

async function importFile(file) {
  if (!file) return;
  try {
    const text = decodeBytes(await file.arrayBuffer());
    const res = parseCustomers(text);
    if (!res.tenants.length) {
      showBanner('error', `No customers found in ${file.name}. Expected columns TenantId, Name, Domain (comma separated, with or without a header row).`);
      return;
    }
    if (state.meta && state.meta.source === 'sample') state.tenants.forEach((t) => store.forgetTenant(t.id));
    setTenants(res.tenants, { source: 'file', name: file.name });
    const saved = store.saveCustomers(text, file.name);
    const sum = summarise(res, file.name);
    const actions = sum.warn ? [{ label: 'Details', onClick: () => showImportDetails(res, file.name) }] : [];
    showBanner(sum.warn ? 'warn' : 'info', sum.text + (saved ? '' : ' (Too large or storage unavailable: it will need loading again next visit.)'), actions);
    setStatus('Learned searches were kept.');
  } catch (err) {
    showBanner('error', `Could not read ${file.name}: ${err && err.message ? err.message : 'unknown error'}.`);
  } finally { els.file.value = ''; }
}

function loadSample() {
  const res = parseCustomers(SAMPLE_CSV);
  setTenants(res.tenants, { source: 'sample', name: 'sample data' });
  store.saveCustomers(SAMPLE_CSV, 'sample data');
  showBanner('info', 'Sample data loaded. Try it: search “acme” (no match), then search “bar” and select Bar Ltd. Next time, “acme” will find Bar Ltd. The sample tenants are made up, so the portals will not accept them.');
  els.search.focus();
}

els.btnLoad.addEventListener('click', () => els.file.click());
els.file.addEventListener('change', () => importFile(els.file.files[0]));

let dragDepth = 0;
const hasFiles = (ev) => ev.dataTransfer && [...ev.dataTransfer.types].includes('Files');
window.addEventListener('dragenter', (ev) => { if (hasFiles(ev)) { dragDepth++; els.drop.hidden = false; } });
window.addEventListener('dragleave', (ev) => { if (hasFiles(ev) && --dragDepth <= 0) { dragDepth = 0; els.drop.hidden = true; } });
window.addEventListener('dragover', (ev) => { if (hasFiles(ev)) ev.preventDefault(); });
window.addEventListener('drop', (ev) => {
  if (!hasFiles(ev)) return;
  ev.preventDefault(); dragDepth = 0; els.drop.hidden = true;
  importFile(ev.dataTransfer.files[0]);
});
