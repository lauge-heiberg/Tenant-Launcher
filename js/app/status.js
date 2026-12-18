'use strict';
/* Status line and banner. */

/* ---------- status + banner ---------- */
let statusTimer = 0;
function setStatus(text) {
  els.status.textContent = text || '';
  clearTimeout(statusTimer);
  if (text) statusTimer = setTimeout(() => { els.status.textContent = ''; }, 9000);
}
function showBanner(kind, text, actions) {
  els.banner.className = 'banner' + (kind === 'info' ? '' : ' ' + kind);
  els.banner.replaceChildren(h('span', { class: 'msg' }, text));
  (actions || []).forEach((a) => els.banner.append(
    a.href ? h('a', { href: a.href, target: '_blank', rel: 'noopener noreferrer' }, a.label)
           : h('button', { class: 'link', type: 'button', onclick: a.onClick }, a.label)));
  els.banner.append(h('button', { class: 'link', type: 'button', 'aria-label': 'Dismiss', onclick: hideBanner }, 'Dismiss'));
  els.banner.hidden = false;
}
function hideBanner() { els.banner.hidden = true; els.banner.replaceChildren(); }
