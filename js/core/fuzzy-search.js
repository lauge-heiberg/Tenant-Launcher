'use strict';
/* Fuzzy matching. */

/* ---------- search/fuzzySearch ---------- */

// Optimal-string-alignment edit distance (counts a transposition as one edit), bounded by `max`.
function osaDistance(a, b, max) {
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  let prev2 = new Array(lb + 1), prev = new Array(lb + 1), cur = new Array(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;
  for (let i = 1; i <= la; i++) {
    cur[0] = i; let rowMin = i;
    for (let j = 1; j <= lb; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) {
        v = Math.min(v, prev2[j - 2] + 1);
      }
      cur[j] = v; if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    const tmp = prev2; prev2 = prev; prev = cur; cur = tmp;
  }
  return prev[lb];
}
function maxEdits(len) { return len < 4 ? 0 : len < 7 ? 1 : 2; }
// 0 = no match, otherwise 0..1. Also matches a typo'd *start* of a longer word (typing "mircos").
function fuzzySim(token, word) {
  const L = token.length, max = maxEdits(L);
  if (!max) return 0;
  let best = 0;
  const d = osaDistance(token, word, max);
  if (d <= max) best = 1 - d / Math.max(L, word.length);
  if (word.length > L) {
    const d2 = osaDistance(token, word.slice(0, L), max);
    if (d2 <= max) best = Math.max(best, (1 - d2 / L) * 0.92);
  }
  return best;
}
function fuzzyBest(token, words) {
  let best = 0;
  for (const w of words) { const s = fuzzySim(token, w); if (s > best) best = s; }
  return best;
}
