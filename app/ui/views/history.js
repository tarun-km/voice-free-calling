// Transcript history: every call saved on the device, readable later, shareable as text.
import { icon } from '../icons.js';
import { esc, when, duration } from '../dom.js';
import { toText } from '../../core/transcript.js';
import { shareText, copyText } from '../../platform/speech.js';

let openId = null;
const OUTCOME = { completed: ['good', '✅'], hung_up: ['bad', '📵'], needed_help: ['', '🤝'] };

export function render(app) {
  const { t, state } = app;
  const tr = openId && state.history.find((h) => h.id === openId);
  if (tr) {
    return `<main class="screen">
      <header class="row nowrap"><button class="icon-btn" data-scan data-action="history-close" aria-label="${esc(t('back'))}">${icon('back')}</button>
        <div class="grow"><h2>${esc(tr.contact || (tr.mode === 'call' ? t('callWith') : t('conversation')))}</h2><span class="muted">${new Date(tr.startedAt).toLocaleString()} · ${duration((tr.endedAt || tr.startedAt) - tr.startedAt)}</span></div></header>
      <div class="captions" style="max-height:none">${tr.entries.map((e) => `<div class="bubble ${e.who}">${esc(e.text)}<small>${new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</small></div>`).join('')}</div>
      <div class="grid3" data-scan-group>
        <button class="btn btn-accent" data-scan data-action="history-share">${icon('share')} ${esc(t('exportText'))}</button>
        <button class="btn" data-scan data-action="history-copy">${icon('copy')} ${esc(t('copyText'))}</button>
        <button class="btn btn-danger" data-scan data-action="history-delete">${icon('trash')} ${esc(t('delete'))}</button>
      </div>
    </main>`;
  }
  return `<main class="screen">
    <h1>${esc(t('historyTitle'))}</h1>
    ${state.history.length ? `<section class="stack" data-scan-group>${state.history.map((h) => {
      const [cls, emo] = OUTCOME[h.outcome] || ['', ''];
      return `<button class="list-item" data-scan data-action="history-open" data-id="${h.id}">
        <span class="avatar" style="width:52px;height:52px;font-size:22px">${h.mode === 'call' ? '📞' : '🗣️'}</span>
        <span class="grow"><strong>${esc(h.contact || (h.mode === 'call' ? t('callWith') : t('conversation')))}</strong><br>
        <span class="muted">${when(h.startedAt)} · ${duration((h.endedAt || h.startedAt) - h.startedAt)} · ${h.entries.length} lines</span></span>
        ${emo ? `<span class="badge ${cls}">${emo}</span>` : ''}${icon('arrow')}</button>`;
    }).join('')}</section>` : `<div class="card"><p class="muted">${esc(t('noHistory'))}</p></div>`}
  </main>`;
}

export function unmount() { openId = null; }

export const actions = {
  'history-open': (app, el) => { openId = el.dataset.id; if (app.route.name !== 'history') app.go('history'); else app.render(); },
  'history-close': (app) => { openId = null; app.render(); },
  'history-share': (app) => {
    const tr = app.state.history.find((h) => h.id === openId);
    if (tr) shareText(toText(tr), `transcript-${new Date(tr.startedAt).toISOString().slice(0, 16).replace(/[:T]/g, '-')}.txt`);
  },
  'history-copy': async (app) => {
    const tr = app.state.history.find((h) => h.id === openId);
    if (tr && (await copyText(toText(tr)))) app.toast(app.t('copied'));
  },
  'history-delete': (app) => {
    app.saveHistory(app.state.history.filter((h) => h.id !== openId));
    openId = null;
    app.render();
  },
};
