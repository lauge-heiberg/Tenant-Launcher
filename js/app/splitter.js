'use strict';
/* Resizable split between the two panes. */

/* ---------- splitter ---------- */
function applySplit(pct) { els.panes.style.setProperty('--split', pct + '%'); }
function splitFromX(x) {
  const r = els.panes.getBoundingClientRect(), inner = r.width - 24 - 8;
  const px = clamp(x - r.left - 12, 280, Math.max(280, inner - 240));
  return Math.round((px / (r.width - 24)) * 1000) / 10;
}
els.splitter.addEventListener('pointerdown', (ev) => {
  els.splitter.setPointerCapture(ev.pointerId); els.splitter.classList.add('drag'); ev.preventDefault();
});
els.splitter.addEventListener('pointermove', (ev) => {
  if (els.splitter.hasPointerCapture(ev.pointerId)) applySplit(splitFromX(ev.clientX));
});
const endDrag = (ev) => {
  if (!els.splitter.classList.contains('drag')) return;
  els.splitter.classList.remove('drag');
  const v = parseFloat(els.panes.style.getPropertyValue('--split'));
  if (Number.isFinite(v)) store.setPref('splitterPosition', clamp(v, 25, 85));
};
els.splitter.addEventListener('pointerup', endDrag);
els.splitter.addEventListener('pointercancel', endDrag);
els.splitter.addEventListener('keydown', (ev) => {
  if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
  ev.preventDefault();
  const cur = parseFloat(els.panes.style.getPropertyValue('--split')) || 62;
  const next = clamp(cur + (ev.key === 'ArrowLeft' ? -2 : 2), 25, 85);
  applySplit(next); store.setPref('splitterPosition', next);
});
