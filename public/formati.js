export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const nf = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0, useGrouping: 'always' });
export const n1 = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1, useGrouping: 'always' });
export const eur = (x) =>
  x == null || !isFinite(x) ? 'n.d.' : nf.format(Math.abs(x) < 0.5 ? 0 : x) + '\u00a0€';
export const ec = (x) => `<span class="${x < -0.5 ? 'neg' : ''}">${eur(x)}</span>`;
export const num = (x) => Number(x) || 0;
export const has = (s, l = 15) => String(s || '').trim().length >= l;
export const segno = (x) => (x > 0 ? '+' : '') + n1.format(x);
export const data = (x) => (x ? x.split('-').reverse().join('/') : '');
