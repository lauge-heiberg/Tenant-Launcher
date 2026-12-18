'use strict';
/* Builds the searchable index from tenants. */

/* ---------- search/searchIndex ---------- */

function buildIndex(tenants) {
  return tenants.map((t) => {
    const nameN = norm(t.name);
    const domainL = (t.domain || '').toLowerCase();
    const labels = domainL.split('.').filter(Boolean);
    const domainWords = [];
    labels.forEach((l, i) => {
      if (labels.length > 1 && i === labels.length - 1) return; // drop TLD
      if (l === 'onmicrosoft') return;                           // drop the noise label
      norm(l).split(' ').forEach((w) => { if (w) domainWords.push(w); });
    });
    const key = tenantKey(t.id);
    return {
      t, key, nameN, nameWords: nameN ? nameN.split(' ') : [], nameCompact: nameN.replace(/ /g, ''),
      domainL, label: labels[0] || '', domainWords, idCompact: key.replace(/[^0-9a-z]/g, ''),
    };
  });
}
