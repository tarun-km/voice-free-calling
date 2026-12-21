// Past conversations, kept on this device: read again, share as text, delete.
import { icon } from '../icons.js';
import { esc, duration, isIndic } from '../dom.js';
import { toText } from '../../core/transcript.js';
import { shareText, copyText } from '../../platform/speech.js';
import { historyRow } from './home.js';

let openId = null;
const current = (app) => app.state.history.find((h) => h.id === openId);

export function render(app) {
  const { t, state } = app;
  const h = current(app);
  if (!h) {
    return `<main class="screen">${app.bar()}<header class="row spread"><h1>${esc(t('historyTitle'))}</h1><button class="btn" data-scan data-action="nav" data-to="insights">${icon('chart')}${esc(t('insightsTitle'))}</button></header>
      <section class="panel graphite">${state.history.length ? `<div class="list" data-scan-group>${state.history.map((x) => historyRow(app, x)).join('')}</div>` : `<div class="empty" style="padding:40px 0">${icon('clock')}<p>${esc(t('noHistory'))}</p></div>`}</section></main>`;
  }
  return `<main class="screen" style="max-width:820px">
    <header class="row"><button class="round" data-scan data-action="history-close" aria-label="${esc(t('back'))}">${icon('back')}</button>
      <div class="grow"><h2>${esc(h.contact || t(h.mode === 'face' ? 'faceToFace' : 'callWith'))}</h2><span class="muted">${new Date(h.startedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} · ${duration((h.endedAt || h.startedAt) - h.startedAt)}</span></div></header>
    <section class="panel graphite" style="gap:16px;display:flex;flex-direction:column">${h.entries.map((e) => `<p class="said ${e.who === 'me' ? `me ${e.source === 'filler' || e.source === 'opening' ? 'auto' : ''}` : 'them'} ${isIndic(e.text) ? 'indic' : ''}" ${e.who === 'them' ? 'style="color:var(--text);font-size:calc(20px*var(--fs))"' : ''}>${esc(e.text)}</p>`).join('')}</section>
    <div class="row wrap" data-scan-group><button class="btn lime grow" data-scan data-action="history-share">${icon('share')}${esc(t('exportText'))}</button>
      <button class="btn grow" data-scan data-action="history-copy">${icon('copy')}${esc(t('copyText'))}</button>
      <button class="round danger" data-scan data-action="history-delete" aria-label="${esc(t('delete'))}">${icon('trash')}</button></div></main>`;
}

export function unmount() { openId = null; }

export const actions = {
  'history-open': (app, el) => { const { id } = el.dataset; if (app.route.name !== 'history') { openId = id; app.go('history'); } else { openId = id; app.render(); window.scrollTo(0, 0); } },
  'history-close': (app) => { openId = null; app.render(); },
  'history-share': (app) => { const h = current(app); if (h) shareText(toText(h), `conversation-${new Date(h.startedAt).toISOString().slice(0, 16).replace(/[:T]/g, '-')}.txt`); },
  'history-copy': async (app) => { const h = current(app); if (h && (await copyText(toText(h)))) app.toast(app.t('copied')); },
  'history-delete': (app) => app.sheet(`<h2>${esc(app.t('deleteAsk'))}</h2><div class="row" data-scan-group><button class="btn grow" data-scan data-action="sheet-close">${esc(app.t('cancel'))}</button><button class="btn danger grow" data-scan data-action="history-delete-yes">${esc(app.t('delete'))}</button></div>`, { label: app.t('deleteAsk') }),
  'history-delete-yes': (app) => { app.saveHistory(app.state.history.filter((h) => h.id !== openId)); openId = null; app.closeSheet(); app.render(); },
};
