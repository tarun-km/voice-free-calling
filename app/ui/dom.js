// Tiny DOM helpers shared by the views.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function seconds(ms) {
  if (ms == null) return '–';
  return (ms / 1000).toFixed(ms < 10000 ? 1 : 0);
}

export function pct(x) {
  return x == null ? '–' : `${Math.round(x * 100)}`;
}

export function when(ts) {
  const d = new Date(ts);
  const today = new Date();
  const same = d.toDateString() === today.toDateString();
  return same ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

export function duration(ms) {
  if (!ms && ms !== 0) return '';
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Indic scripts need more line height and no negative tracking. */
export const isIndic = (s) => /[\u0900-\u0DFF]/.test(s || '');

/** The Lens: them (stripes) and you (halftone). State comes from the nearest [data-turn]. */
export const lens = (extra = '') => `<span class="lens" aria-hidden="true"><i class="them"></i><i class="you"></i>${extra ? `<i class="${extra}"></i>` : ''}</span>`;
