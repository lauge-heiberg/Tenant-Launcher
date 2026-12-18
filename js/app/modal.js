'use strict';
/* Modal dialogs, including Learned searches. */

/* ---------- modal ---------- */
let modalReturn = null;
function openModal(title, build, footerBuild) {
  closeMenu(false);
  modalReturn = document.activeElement;
  const body = h('div', { class: 'body' });
  const dlg = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('header', null, h('h2', null, title), h('button', { class: 'btn small', type: 'button', onclick: closeModal }, 'Close')), body);
  if (footerBuild) { const f = h('footer'); footerBuild(f); dlg.append(f); }
  build(body);
  const backdrop = h('div', { class: 'backdrop', onmousedown: (ev) => { if (ev.target === backdrop) closeModal(); } }, dlg);
  backdrop.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { ev.preventDefault(); closeModal(); }
    else if (ev.key === 'Tab') {
      const f = [...dlg.querySelectorAll('button, input, a[href]')].filter((x) => !x.disabled);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    }
  });
  els.modalRoot.replaceChildren(backdrop);
  const focusTarget = dlg.querySelector('input') || dlg.querySelector('button'); if (focusTarget) focusTarget.focus();
}
function closeModal() {
  els.modalRoot.replaceChildren();
  if (modalReturn && modalReturn.focus && document.contains(modalReturn)) modalReturn.focus(); else els.search.focus();
}

function openLearnedModal() {
  let filter = '', confirmAll = 0;
  const listEl = h('div');
  const note = h('p', { class: 'muted' }, 'These build up on their own: when you search for something and select a customer, the search is remembered for that customer. Forgetting one only removes that link.');
  const input = h('input', { type: 'text', placeholder: 'Filter learned searches', 'aria-label': 'Filter learned searches', oninput: (ev) => { filter = norm(ev.target.value); draw(); } });

  function draw() {
    const rows = store.list().map((r) => ({ ...r, e: state.entryByKey.get(r.tenantKey) }))
      .filter((r) => !filter || r.key.includes(filter) || (r.e && norm(r.e.t.name).includes(filter)))
      .sort((a, b) => a.key.localeCompare(b.key) || b.uses - a.uses);
    if (!rows.length) { listEl.replaceChildren(h('p', { class: 'muted' }, store.count() ? 'Nothing matches that filter.' : 'Nothing learned yet.')); return; }
    listEl.replaceChildren(...rows.map((r) => h('div', { class: 'lrow' + (r.e ? '' : ' gone') },
      h('div', { class: 'main' },
        h('div', null, `“${r.key}” → ${r.e ? r.e.t.name : 'Not in the current customer list'}`),
        h('div', { class: 'meta' }, `${r.e ? (r.e.t.domain || 'no domain') + ' · ' : r.tenantKey + ' · '}used ${r.uses} time${r.uses === 1 ? '' : 's'}, last ${ago(r.lastUsed)}`)),
      h('button', { class: 'btn small', type: 'button', onclick: () => { store.forget(r.key, r.tenantKey); afterAliasChange(); draw(); } }, 'Forget'))));
  }
  openModal('Learned searches', (body) => {
    body.append(note, input, listEl); draw();
  }, (f) => {
    const forgetAll = h('button', { class: 'btn', type: 'button', onclick: () => {
      if (!store.count()) return;
      if (Date.now() - confirmAll > 4000) { confirmAll = Date.now(); forgetAll.textContent = 'Click again to forget everything'; return; }
      store.forgetAll(); afterAliasChange('Forgot all learned searches.'); forgetAll.textContent = 'Forget all'; draw();
    } }, 'Forget all');
    f.append(forgetAll,
      h('button', { class: 'btn', type: 'button', onclick: () => { store.clearCustomers(); setTenants([], null); showBanner('info', 'Saved customer list removed. Learned searches were kept.'); closeModal(); } }, 'Remove saved customer list'),
      h('button', { class: 'btn', type: 'button', onclick: () => { applySplit(62); store.setPref('splitterPosition', 62); setStatus('Layout reset.'); } }, 'Reset layout'),
      h('span', { class: 'muted' }, store.persistent ? 'Stored only in this browser.' : 'Storage is unavailable, so nothing is kept after you close this tab.'));
  });
}
els.btnLearned.addEventListener('click', openLearnedModal);
