'use strict';
/* DOM helpers. */

const $ = (id) => document.getElementById(id);

/* ---------- tiny DOM helper (text only, never innerHTML) ---------- */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

function safeStorage() {
  try { const s = window.localStorage, k = '__tl_probe'; s.setItem(k, '1'); s.removeItem(k); return s; }
  catch (e) { return null; }
}
function ago(ts) {
  if (!ts) return 'a while ago';
  const d = Math.floor((Date.now() - ts) / DAY_MS);
  if (d <= 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 30) return `${d} days ago`;
  const m = Math.floor(d / 30);
  return m < 12 ? `${m} month${m > 1 ? 's' : ''} ago` : `${Math.floor(m / 12)} year${m >= 24 ? 's' : ''} ago`;
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fall through */ }
  try {
    const ta = h('textarea', { style: 'position:fixed;opacity:0;top:0;left:0' }); ta.value = text;
    document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch (e) { return false; }
}
