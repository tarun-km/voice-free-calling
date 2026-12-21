// Home: who to call, face to face, missed-call reply, recent conversations.
// The visual version shows contacts as overlapping patterned circles. People who chose limited
// hand movement, low vision or "simple" get the calm version: one column of large buttons.
import { icon, TOPIC_ICON } from '../icons.js';
import { esc, seconds, pct, when, duration } from '../dom.js';
import { summarize } from '../../core/metrics.js';
import { scenarios, missedCallText, pick } from '../../core/phrases.js';
import { smsLink, whatsappLink } from '../../core/settings.js';
import { openLink, copyText } from '../../platform/speech.js';

export const OUTCOME_ICON = { completed: ['ok', 'ok'], hung_up: ['phoneMissed', 'bad'], needed_help: ['people', ''] };

export function historyRow(app, h) {
  const [ic, cls] = OUTCOME_ICON[h.outcome] || [h.mode === 'face' ? 'chats' : 'phone', ''];
  const last = [...h.entries].reverse().find((e) => e.who === 'them') || h.entries.at(-1);
  return `<button class="item" data-scan data-action="history-open" data-id="${h.id}"><span class="ic ${cls}">${icon(ic)}</span>
    <span class="grow"><strong>${esc(h.contact || app.t(h.mode === 'face' ? 'faceToFace' : 'callWith'))}</strong>
    <span class="hint" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(last?.text || '')}</span></span>
    <span class="hint" style="text-align:right">${when(h.startedAt)}<br>${duration((h.endedAt || h.startedAt) - h.startedAt)}</span></button>`;
}

export function render(app) {
  const { t, state, cfg } = app;
  const s = state.settings;
  const m = summarize(state.events);
  const greet = `<header class="greet"><h1>${esc(s.name ? t('helloName', { name: s.name }) : t('hello'))}<br><span class="ghost">${esc(t('whoCall'))}</span></h1></header>`;
  const recent = `<section class="panel graphite side"><div class="row spread"><h3>${esc(t('recent'))}</h3>${state.history.length > 3 ? `<button class="chip line" data-scan data-action="nav" data-to="history">${esc(t('seeAll'))}</button>` : ''}</div>
    ${state.history.length ? `<div class="list" data-scan-group>${state.history.slice(0, 3).map((h) => historyRow(app, h)).join('')}</div>` : `<p class="muted">${esc(t('noHistory'))}</p>`}</section>`;

  if (cfg.calm) {
    return `<main class="screen enter">${app.bar()}${greet}
      <section class="stack tight" data-scan-group>
        ${state.contacts.slice(0, cfg.guided ? 4 : 8).map((c) => `<button class="big-action" data-scan data-action="home-contact" data-id="${c.id}">${icon(TOPIC_ICON[c.scenario] || 'user')}<span class="grow">${esc(c.name)}</span></button>`).join('')}
        <button class="big-action lime" data-scan data-action="home-call">${icon('phone')}<span class="grow">${esc(t('startCall'))}</span></button>
        <button class="big-action white" data-scan data-action="home-face">${icon('chats')}<span class="grow">${esc(t('faceToFace'))}</span></button>
        <button class="big-action" data-scan data-action="home-missed">${icon('phoneMissed')}<span class="grow">${esc(t('missed'))}</span></button>
        <button class="big-action" data-scan data-action="home-edit">${icon('edit')}<span class="grow">${esc(t('editContacts'))}</span></button>
      </section>${recent}</main>`;
  }

  return `<main class="screen home enter">${app.bar()}${greet}
    <div class="stack tight">
      <section class="panel lime on-lime">
        <div class="row spread"><h2>${esc(t('startCall'))}</h2><button class="go" data-scan data-action="home-call" aria-label="${esc(t('startCall'))}">${icon('arrow')}</button></div>
        <div class="orbs" data-scan-group>
          ${state.contacts.map((c, i) => `<button class="orb" data-scan data-action="home-contact" data-id="${c.id}" aria-label="${esc(t('callWith'))}: ${esc(c.name)}">
            <span class="tag">${esc(c.name)}</span><span class="face"><span class="disc ${i % 2 ? 'dots' : 'stripes ringed'}"></span><span class="core">${icon(TOPIC_ICON[c.scenario] || 'user')}</span></span></button>`).join('')}
          <button class="orb add" data-scan data-action="home-edit"><span class="tag">${esc(t('addContact'))}</span><span class="face"><span class="disc"></span><span class="core">${icon('plus')}</span></span></button>
        </div>
        <button class="stats" data-scan data-action="nav" data-to="insights" aria-label="${esc(t('insightsTitle'))}">
          <span><span>${esc(t('calls'))}</span><b class="num">${m.sessions}</b></span>
          <span><span>${esc(t('completed'))}</span><b class="num">${pct(m.completionRate)}${m.completionRate == null ? '' : '<small>%</small>'}</b></span>
          <span><span>${esc(t('medianReply'))}</span><b class="num">${seconds(m.medianReplyMs)}${m.medianReplyMs == null ? '' : '<small>s</small>'}</b></span>
        </button>
      </section>
      <section class="bento" data-scan-group>
        <button class="panel white" data-scan data-action="home-face"><span class="row spread">${icon('chats')}<span class="go">${icon('arrow')}</span></span><span><h3>${esc(t('faceToFace'))}</h3><span class="hint">${esc(t('faceSub'))}</span></span></button>
        <button class="panel graphite" data-scan data-action="home-missed"><span class="row spread">${icon('phoneMissed')}<span class="go">${icon('arrow')}</span></span><span><h3>${esc(t('missed'))}</h3><span class="hint">${esc(t('missedSub'))}</span></span></button>
      </section>
    </div>
    ${recent}
  </main>`;
}

// ---------------------------------------------------------------- sheets
function contactsSheet(app) {
  const { t, state } = app;
  app.sheet(`<h2>${esc(t('editContacts'))}</h2><div class="list" data-scan-group>${state.contacts.map((c) => `<button class="item" data-scan data-action="home-contact-edit" data-id="${c.id}"><span class="ic">${icon(TOPIC_ICON[c.scenario] || 'user')}</span><span class="grow"><strong>${esc(c.name)}</strong><span class="hint">${esc(c.number || t('noNumber'))}</span></span>${icon('edit')}</button>`).join('')}</div>
    <button class="btn lime xl block" data-scan data-action="home-contact-edit" data-id="">${icon('plus')}${esc(t('newContact'))}</button>`, { label: t('editContacts') });
}

function contactSheet(app, c) {
  const { t, state } = app;
  app.sheet(`<h2>${esc(t(c ? 'editContact' : 'newContact'))}</h2>
    <label class="field">${esc(t('contactName'))}<input type="text" id="c-name" value="${esc(c?.name || '')}" maxlength="40"></label>
    <label class="field">${esc(t('contactNumber'))}<input type="tel" id="c-num" value="${esc(c?.number || '')}" inputmode="tel" maxlength="20"></label>
    <label class="field">${esc(t('scenario'))}<select id="c-sc">${scenarios(state.custom).map((s) => `<option value="${s.id}" ${c?.scenario === s.id ? 'selected' : ''}>${esc(pick(s.label, state.settings.lang))}</option>`).join('')}</select></label>
    <label class="field">${esc(t('menuKeys'))}<input type="text" id="c-menu" value="${esc((c?.menu || '').split('').join(' '))}" inputmode="tel" maxlength="16" placeholder="1 2"><span class="hint" style="font-weight:500">${esc(t('menuKeysHint'))}</span></label>
    <div class="row">${c ? `<button class="round danger" data-action="home-contact-del" data-id="${c.id}" aria-label="${esc(t('delete'))}">${icon('trash')}</button>` : ''}
      <button class="btn grow" data-action="sheet-close">${esc(t('cancel'))}</button><button class="btn lime grow" data-action="home-contact-save" data-id="${c?.id || ''}">${esc(t('save'))}</button></div>`, { label: t(c ? 'editContact' : 'newContact') });
}

const val = (id) => document.getElementById(id).value.trim();

export const actions = {
  'home-call': (app) => app.go('talk', { mode: 'call' }),
  'home-face': (app) => app.go('talk', { mode: 'face' }),
  'home-contact': (app, el) => {
    const c = app.state.contacts.find((x) => x.id === el.dataset.id);
    if (c) app.go('talk', { mode: 'call', contact: c.name, number: c.number, menuKeys: c.menu || '', scenario: c.scenario || 'general' });
  },
  'home-edit': (app) => contactsSheet(app),
  'home-contact-edit': (app, el) => contactSheet(app, app.state.contacts.find((x) => x.id === el.dataset.id)),
  'home-contact-save': (app, el) => {
    const name = val('c-name');
    if (!name) { document.getElementById('c-name').focus(); return; }
    const c = { name, number: val('c-num'), menu: val('c-menu').replace(/[^\d*#]/g, ''), scenario: val('c-sc') };
    const { id } = el.dataset;
    app.saveContacts(id ? app.state.contacts.map((x) => (x.id === id ? { ...x, ...c } : x)) : [...app.state.contacts, { id: `k${Date.now()}`, ...c }]);
    app.closeSheet();
    app.render();
    app.toast(app.t('saved'));
  },
  'home-contact-del': (app, el) => {
    app.saveContacts(app.state.contacts.filter((x) => x.id !== el.dataset.id));
    app.closeSheet();
    app.render();
  },
  'home-missed': (app) => {
    const { t, state } = app;
    app.sheet(`<h2>${esc(t('missedTitle'))}</h2>
      <label class="field">${esc(t('contactNumber'))}<input type="tel" id="m-num" inputmode="tel" maxlength="20"></label>
      <label class="field">${esc(t('message'))}<textarea class="area" id="m-text" rows="4">${esc(missedCallText(state.settings.lang, state.settings.name))}</textarea></label>
      <div class="row wrap" data-scan-group><button class="btn lime grow" data-scan data-action="home-send" data-via="sms">${icon('message')}${esc(t('sendSms'))}</button>
        <button class="btn card grow" data-scan data-action="home-send" data-via="wa">${icon('send')}${esc(t('sendWhatsApp'))}</button>
        <button class="round" data-scan data-action="home-send" data-via="copy" aria-label="${esc(t('copyText'))}">${icon('copy')}</button></div>`, { label: t('missedTitle') });
  },
  'home-send': async (app, el) => {
    const text = val('m-text');
    if (el.dataset.via === 'copy') { await copyText(text); app.toast(app.t('copied')); return; }
    const num = val('m-num');
    if (!num) { app.toast(app.t('noNumber')); document.getElementById('m-num').focus(); return; }
    openLink(el.dataset.via === 'sms' ? smsLink(num, text) : whatsappLink(num, text));
  },
};
