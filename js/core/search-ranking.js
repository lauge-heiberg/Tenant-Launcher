'use strict';
/* Scores and orders search results. */

/* ---------- search/searchRanking ---------- */

// Tier scores, highest first. See hierarchy in the spec; aliases add up to +500 within their tier.
const T = {
  ALIAS_EXACT: 8700, NAME_EXACT: 9000, ID_EXACT: 8000, DOMAIN_EXACT: 8500, DOMAIN_LABEL_OF_PASTED: 7200,
  ALIAS_PREFIX: 6900, NAME_PREFIX: 6800, DOMAIN_PREFIX: 6600, NAME_COMPACT_PREFIX: 6600,
  NAME_WORD: 6000, ALIAS_WORD: 5900, NAME_WORD_PREFIX: 5600, ALIAS_WORD_PREFIX: 5700,
  DOMAIN_WORD: 5500, DOMAIN_WORD_PREFIX: 5300, NAME_CONTAINS: 4800,
  FUZZY_ALIAS: 2750, FUZZY_NAME: 2000, FUZZY_DOMAIN: 1500, ID_PREFIX: 1200, ID_CONTAINS: 1000,
};
const STRONG = 5000;
const EMPTY = [];

function wordMatch(token, words) { // 2 exact, 1 prefix, 0 none
  let best = 0;
  for (const w of words) { if (w === token) return 2; if (w.startsWith(token)) best = 1; }
  return best;
}

// Best score for one query token against one tenant (+ its learned aliases).
function tokenScore(e, token, aliases, allowFuzzy) {
  let best = 0, via = null;
  const nm = wordMatch(token, e.nameWords);
  if (nm) best = nm === 2 ? T.NAME_WORD : T.NAME_WORD_PREFIX;
  const dm = wordMatch(token, e.domainWords);
  if (dm) { const s = dm === 2 ? T.DOMAIN_WORD : T.DOMAIN_WORD_PREFIX; if (s > best) best = s; }
  if (token.length >= 3 && e.nameN.includes(token) && T.NAME_CONTAINS > best) best = T.NAME_CONTAINS;
  for (const a of aliases) {
    const am = wordMatch(token, a.words);
    if (am) {
      const s = (am === 2 ? T.ALIAS_WORD : T.ALIAS_WORD_PREFIX) + 0.3 * a.boost;
      if (s > best) { best = s; via = a; }
    }
  }
  if (!best && allowFuzzy && token.length >= 4) {
    const fn = fuzzyBest(token, e.nameWords);
    if (fn) best = T.FUZZY_NAME + 500 * fn;
    const fd = fuzzyBest(token, e.domainWords);
    if (fd && T.FUZZY_DOMAIN + 500 * fd > best) best = T.FUZZY_DOMAIN + 500 * fd;
    for (const a of aliases) {
      const fa = fuzzyBest(token, a.words);
      if (fa) { const s = T.FUZZY_ALIAS + 250 * fa + 0.3 * a.boost; if (s > best) { best = s; via = a; } }
    }
  }
  return { score: best, via };
}

function scoreEntry(e, ctx, aliases, allowFuzzy) {
  const { q, qc, qRaw, qLabel, qId, tokens } = ctx;
  let best = 0, via = null;
  const bump = (s, a) => { if (s > best) { best = s; via = a || null; } };

  // whole-string matches
  if (e.nameN === q) bump(T.NAME_EXACT);
  else if (e.nameN.startsWith(q)) bump(T.NAME_PREFIX + 100 * q.length / e.nameN.length);
  else if (qc.length >= 2 && e.nameCompact.startsWith(qc)) bump(T.NAME_COMPACT_PREFIX);
  if (qRaw) {
    if (e.domainL && (e.domainL === qRaw || e.label === qRaw)) bump(T.DOMAIN_EXACT);
    else if (qLabel && e.label && e.label === qLabel) bump(T.DOMAIN_LABEL_OF_PASTED);
    else if (qRaw.length >= 2 && e.domainL.startsWith(qRaw)) bump(T.DOMAIN_PREFIX);
  }
  for (const a of aliases) {
    if (a.k === q) bump(T.ALIAS_EXACT + a.boost, a);
    else if (q.length >= 2 && a.k.startsWith(q)) bump(T.ALIAS_PREFIX + 0.3 * a.boost, a);
  }
  // token-level matches (every token must match something)
  let sum = 0, min = Infinity, viaTok = null, ok = true;
  for (const tok of tokens) {
    const r = tokenScore(e, tok, aliases, allowFuzzy);
    if (!r.score) { ok = false; break; }
    sum += r.score; if (r.score < min) { min = r.score; viaTok = r.via; }
  }
  if (ok) {
    const s = tokens.length === 1 ? min : 0.6 * min + 0.4 * (sum / tokens.length);
    bump(s, tokens.length === 1 ? viaTok : (viaTok && min === s ? viaTok : null));
  }
  // tenant ID
  if (qId && qId.length >= 4) {
    if (e.idCompact === qId) bump(T.ID_EXACT);
    else if (e.idCompact.startsWith(qId)) bump(T.ID_PREFIX);
    else if (qId.length >= 6 && e.idCompact.includes(qId)) bump(T.ID_CONTAINS);
  }
  return { score: best, via };
}

function makeQueryContext(query) {
  let raw = String(query == null ? '' : query).trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) raw = raw.slice(raw.indexOf('@') + 1); // user@domain -> domain
  const q = norm(raw);
  const qRaw = raw.toLowerCase();
  const compactId = qRaw.replace(/[\s{}-]/g, '');
  return {
    q, qc: q.replace(/ /g, ''), tokens: q ? q.split(' ') : [],
    qRaw: /\s/.test(qRaw) ? '' : qRaw,
    qLabel: /^[^\s.]+\.[^\s]+$/.test(qRaw) ? qRaw.split('.')[0] : '',
    qId: /^[0-9a-f]+$/.test(compactId) ? compactId : '',
  };
}

// index entries + alias map + query -> ranked [{e, score, via}] (or null when the query is empty)
function search(index, aliasMap, query, now, limit) {
  const ctx = makeQueryContext(query);
  if (!ctx.q) return null;
  now = now == null ? Date.now() : now;
  const results = [], pending = [];
  let strong = 0;
  for (const e of index) {
    const r = scoreEntry(e, ctx, aliasMap.get(e.key) || EMPTY, false);
    if (r.score > 0) { results.push({ e, score: r.score, via: r.via }); if (r.score >= STRONG) strong++; }
    else pending.push(e);
  }
  // Fuzzy only kicks in when exact/prefix/word matching found little: keeps typing cheap and results clean.
  if (ctx.q.length >= 3 && strong < 40) {
    for (const e of pending) {
      const r = scoreEntry(e, ctx, aliasMap.get(e.key) || EMPTY, true);
      if (r.score > 0) results.push({ e, score: r.score, via: r.via });
    }
  }
  const coll = search.collator || (search.collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true }));
  results.sort((a, b) => (b.score - a.score) || coll.compare(a.e.t.name, b.e.t.name));
  return results.length > (limit || 500) ? results.slice(0, limit || 500) : results;
}

// Is this query just a way of typing the tenant's own name/domain/ID? Those are not "aliases".
function isOwnText(e, query) {
  const ctx = makeQueryContext(query);
  if (!ctx.q) return true;
  if (e.nameN === ctx.q || (ctx.qRaw && (e.domainL === ctx.qRaw || e.label === ctx.qRaw))) return true;
  if (ctx.qId.length >= 4 && e.idCompact.includes(ctx.qId)) return true;
  if (ctx.qc.length >= 2 && e.nameCompact.startsWith(ctx.qc)) return true;
  return ctx.tokens.every((tok) =>
    wordMatch(tok, e.nameWords) || wordMatch(tok, e.domainWords) ||
    (tok.length >= 3 && e.nameN.includes(tok)) ||
    (tok.length >= 4 && (fuzzyBest(tok, e.nameWords) || fuzzyBest(tok, e.domainWords))));
}
