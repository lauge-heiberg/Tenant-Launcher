'use strict';
/* Customers.csv parsing. */

/* ---------- data/csvParser ---------- */

function parseCSVRows(text, delim) {
  const rows = [];
  let row = [], field = '', inQ = false, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else if (c === '"' && !quoted && field.trim() === '') { inQ = true; quoted = true; field = ''; }
    else if (c === delim) { row.push(field); field = ''; quoted = false; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = ''; quoted = false;
    } else field += c;
  }
  if (field !== '' || row.length || quoted) { row.push(field); rows.push(row); }
  return { rows, unterminated: inQ };
}

function detectDelimiter(text) {
  const line = text.split(/\r\n|\n|\r/).find((l) => l.trim() !== '') || '';
  const counts = { ',': 0, ';': 0, '\t': 0 };
  let q = false;
  for (const c of line) { if (c === '"') q = !q; else if (!q && c in counts) counts[c]++; }
  let best = ',';
  for (const d of [';', '\t']) if (counts[d] > counts[best]) best = d;
  return best;
}

function looksLikeHeader(c) {
  return /^tenant\s*[_-]?\s*id$/i.test(c[0] || '') || /^id$/i.test(c[0] || '') ||
         (/^name$/i.test(c[1] || '') && !GUID_RE.test(c[0] || ''));
}

// text -> { tenants:[{id,name,domain}], stats, issues }
function parseCustomers(text) {
  const stats = { rows: 0, skippedSparse: 0, skippedNoId: 0, duplicates: 0, missingDomain: 0,
                  unusualIds: 0, headerSkipped: false, unterminatedQuote: false, replacementChars: 0 };
  const issues = [];
  text = String(text == null ? '' : text).replace(/^\uFEFF/, '');
  stats.replacementChars = (text.match(/\uFFFD/g) || []).length;
  const parsed = parseCSVRows(text, detectDelimiter(text));
  stats.unterminatedQuote = parsed.unterminated;
  const byKey = new Map(), out = [];
  let first = true;
  parsed.rows.forEach((cells, i) => {
    const c = cells.map((x) => x.trim());
    if (c.every((x) => x === '')) return;
    if (first) { first = false; if (looksLikeHeader(c)) { stats.headerSkipped = true; return; } }
    stats.rows++;
    const id = c[0] || '', name = c[1] || '', domain = c[2] || '';
    const useful = [id, name, domain].filter(Boolean).length;
    if (useful < 2) { stats.skippedSparse++; if (issues.length < 25) issues.push({ row: i + 1, reason: 'Fewer than two usable fields' }); return; }
    if (!id) { stats.skippedNoId++; if (issues.length < 25) issues.push({ row: i + 1, reason: 'Missing tenant ID' }); return; }
    const key = tenantKey(id);
    const existing = byKey.get(key);
    if (existing) {
      stats.duplicates++;
      if (!existing.name || existing.name === existing.domain) { if (name) existing.name = name; }
      if (!existing.domain && domain) existing.domain = domain;
      return;
    }
    if (!GUID_RE.test(id)) stats.unusualIds++;
    if (!domain) stats.missingDomain++;
    const t = { id, name: name || domain || id, domain };
    byKey.set(key, t); out.push(t);
  });
  const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });
  out.sort((a, b) => collator.compare(a.name, b.name) || a.id.localeCompare(b.id));
  return { tenants: out, stats, issues };
}

// bytes -> string, UTF-8 by default, UTF-16 when a BOM says so
function decodeBytes(buf) {
  const b = new Uint8Array(buf);
  if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xFE && b[1] === 0xFF) return new TextDecoder('utf-16be').decode(b);
  return new TextDecoder('utf-8').decode(b); // strips a UTF-8 BOM
}
