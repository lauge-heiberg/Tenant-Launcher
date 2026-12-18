'use strict';
/* Text normalisation and tenant identity. */

/* ---------- text normalisation ---------- */

// Lowercase, strip diacritics, turn every run of punctuation/space into one space.
function norm(s) {
  return String(s == null ? '' : s)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}
// Stable tenant identity used everywhere (aliases, selection, dedupe).
function tenantKey(id) { return String(id == null ? '' : id).trim().toLowerCase(); }
