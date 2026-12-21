// Home: start a call, face-to-face, missed-call reply, quick contacts, headline numbers, recent talks.
import { icon } from '../icons.js';
import { esc, seconds, pct, when, duration } from '../dom.js';
import { summarize } from '../../core/metrics.js';
import { scenarios, missedCallText, pick } from '../../core/phrases.js';
import { PROFILES } from '../../core/profiles.js';
import { smsLink, whatsappLink, dialString } from '../../core/settings.js';
import { openLink, copyText } from '../../platform/speech.js';

export function render(app) {
  const { t, state, cfg } = app;
  const s = state.settings;
  const m = summarize(state.events);
  const recent = state.history.slice(0, cfg.guided ? 2 : 3);
  const chips = s.profiles.map((id) => PROFILES.find((p) => p.id === id)).filter(Boolean)
    .map((p) => `<span class="badge">${p.icon} ${esc(p.label[s.uiLang] || p.label.en)}</span>`).join(' ');

  return `<main class="screen">
    <div class="topbar">
      <div class="brand"><span class="brand-mark">${icon('logo')}</span><span>${esc(t('appName'))}</span></div>
      <button class="icon-btn" data-action="nav" data-to="settings" aria-label="${esc(t('navSettings'))}">${icon('user')}</button>
    </div>
    <header class="stack" style="gap:10px">
      <h1>${esc(s.name ? t('helloName', { name: s.name }) : t('hello'))}</h1>
      <div class="row" style="gap:6px">${chips}</div>
    </header>

    <section class="grid2" style="grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)" data-scan-group>
      <button class="card card-dark" style="min-height:220px;display:grid;align-content:space-between;gap:18px" data-scan data-action="home-call" aria-label="${esc(t('startCall'))}">
        <div class="leaf"></div><div class="halftone lime"></div>
        <div class="row spread nowrap"><span class="icon-btn accent">${icon('phone')}</span><span class="go">${icon('arrow')}</span></div>
        <div class="stack" style="gap:6px"><h2>${esc(t('startCall'))}</h2><p class="muted" style="color:#c8c8c8">${esc(t('startCallSub'))}</p></div>
      </button>
      <div class="stack">
        <button class="card card-accent" style="display:grid;gap:10px" data-scan data-action="home-face">
          <div class="row spread nowrap"><span style="font-size:30px">🗣️</span><span class="go">${icon('arrow')}</span></div>
          <h3>${esc(t('faceToFace'))}</h3><p class="muted">${esc(t('faceSub'))}</p>
        </button>
        <button class="card card-white" style="display:grid;gap:10px" data-scan data-action="home-missed">
          <div class="row spread nowrap"><span style="font-size:30px">📩</span><span class="go">${icon('arrow')}</span></div>
          <h3>${esc(t('missed'))}</h3><p class="muted">${esc(t('missedSub'))}</p>
        </button>
      </div>
    </section>

    <section class="stack">
      <div class="row spread"><h3>${esc(t('contacts'))}</h3></div>
      <div class="scroll-x" data-scan-group>
        ${state.contacts.map((c) => `
          <div class="contact">
            <button class="avatar" data-scan data-action="home-call-contact" data-id="${c.id}" aria-label="${esc(t('callWith'))} ${esc(c.name)}">${esc(c.icon || '👤')}</button>
            <span>${esc(c.name)}</span>
            <button class="btn btn-ghost" style="min-height:32px;padding:0 8px;font-size:13px" data-action="home-edit-contact" data-id="${c.id}">${icon('edit')}</button>
          </div>`).join('')}
        <div class="contact">
          <button class="avatar" style="background:var(--accent);color:#000" data-scan data-action="home-edit-contact" data-id="" aria-label="${esc(t('addContact'))}">${icon('plus')}</button>
          <span>${esc(t('addContact'))}</span>
        </div>
      </div>
    </section>

    ${cfg.guided ? '' : `<section class="grid3">
      <div class="stat lime"><span class="label">${esc(t('calls'))}</span><span class="big-num">${m.calls}</span></div>
      <div class="stat white"><span class="label">${esc(t('completed'))}</span><span class="big-num">${pct(m.completionRate)}<span class="unit">${m.completionRate == null ? '' : '%'}</span></span></div>
      <div class="stat"><span class="label">${esc(t('medianReply'))}</span><span class="big-num">${seconds(m.medianReplyMs)}<span class="unit">${m.medianReplyMs == null ? '' : 's'}</span></span></div>
    </section>`}

    <section class="stack">
      <div class="row spread"><h3>${esc(t('recent'))}</h3>${state.history.length ? `<button class="btn btn-ghost" data-action="nav" data-to="history">${esc(t('seeAll'))} ${icon('arrow')}</button>` : ''}</div>
      ${recent.length ? recent.map((h) => `
        <button class="list-item" data-action="history-open" data-id="${h.id}">
          <span class="avatar" style="width:48px;height:48px;font-size:20px">${h.mode === 'call' ? '📞' : '🗣️'}</span>
          <span class="grow"><strong>${esc(h.contact || (h.mode === 'call' ? t('callWith') : t('conversation')))}</strong><br>
          <span class="muted">${when(h.startedAt)} · ${duration((h.endedAt || h.startedAt) - h.startedAt)} · ${h.entries.length} lines</span></span>
          ${icon('arrow')}
        </button>`).join('') : `<p class="muted">${esc(t('noHistory'))}</p>`}
    </section>
  </main>`;
}

function contactSheet(app, c) {
  const { t } = app;
  const sc = scenarios(app.state.custom);
  return `<h2>${esc(c ? t('editContact') : t('addContact'))}</h2>
    <label class="field">${esc(t('contactName'))}<input type="text" id="c-name" value="${esc(c?.name || '')}" maxlength="40"></label>
    <label class="field">${esc(t('contactNumber'))}<input type="tel" id="c-num" value="${esc(c?.number || '')}" inputmode="tel" maxlength="20"></label>
    <label class="field">Menu keys to press after it connects (optional)<input type="text" id="c-menu" value="${esc(c?.menu || '')}" inputmode="tel" maxlength="12" placeholder="e.g. 1 2"></label>
    <p class="hint">For phone menus you know. On Android the keys are sent automatically with pauses.</p>
    <label class="field">${esc(t('scenario'))}<select id="c-sc">${sc.map((s) => `<option value="${s.id}" ${c?.scenario === s.id ? 'selected' : ''}>${s.icon} ${esc(pick(s.label, app.state.settings.lang))}</option>`).join('')}</select></label>
    <div class="row nowrap">
      ${c ? `<button class="btn btn-danger" data-action="home-del-contact" data-id="${c.id}">${icon('trash')}</button>` : ''}
      <button class="btn grow" data-action="sheet-close">${esc(t('cancel'))}</button>
      <button class="btn btn-accent grow" data-action="home-save-contact" data-id="${c?.id || ''}">${esc(t('save'))}</button>
    </div>`;
}

function missedSheet(app) {
  const { t, state } = app;
  const text = missedCallText(state.settings.lang, state.settings.name);
  return `<h2>${esc(t('missedTitle'))}</h2>
    <label class="field">${esc(t('number'))}<input type="tel" id="m-num" inputmode="tel" maxlength="20" placeholder="98xxxxxxxx"></label>
    <textarea id="m-text" rows="4">${esc(text)}</textarea>
    <div class="grid3">
      <button class="btn btn-accent" data-action="home-missed-send" data-via="sms">${icon('message')} ${esc(t('sendSms'))}</button>
      <button class="btn btn-card" data-action="home-missed-send" data-via="wa">${icon('chat')} ${esc(t('sendWhatsApp'))}</button>
      <button class="btn" data-action="home-missed-send" data-via="copy">${icon('copy')} ${esc(t('copyText'))}</button>
    </div>`;
}

export const actions = {
  'home-call': (app) => app.go('talk', { mode: 'call' }),
  'home-face': (app) => app.go('talk', { mode: 'face' }),
  'home-call-contact': (app, el) => {
    const c = app.state.contacts.find((x) => x.id === el.dataset.id);
    app.go('talk', { mode: 'call', contact: c?.name || '', number: c?.number || '', dial: dialString(c?.number, c?.menu), scenario: c?.scenario || 'general' });
  },
  'home-edit-contact': (app, el) => {
    const c = app.state.contacts.find((x) => x.id === el.dataset.id);
    app.sheet(contactSheet(app, c), { label: app.t('editContact') });
  },
  'home-save-contact': (app, el) => {
    const name = document.getElementById('c-name').value.trim();
    if (!name) return;
    const number = document.getElementById('c-num').value.trim();
    const menu = document.getElementById('c-menu').value.replace(/[^\d*#]/g, '');
    const scenario = document.getElementById('c-sc').value;
    const icon = scenarios(app.state.custom).find((s) => s.id === scenario)?.icon || '👤';
    const id = el.dataset.id;
    const list = id ? app.state.contacts.map((c) => (c.id === id ? { ...c, name, number, menu, scenario, icon } : c))
      : [...app.state.contacts, { id: `k${Date.now()}`, name, number, menu, scenario, icon }];
    app.saveContacts(list);
    app.closeSheet();
    app.render();
  },
  'home-del-contact': (app, el) => {
    app.saveContacts(app.state.contacts.filter((c) => c.id !== el.dataset.id));
    app.closeSheet();
    app.render();
  },
  'home-missed': (app) => app.sheet(missedSheet(app), { label: app.t('missedTitle') }),
  'home-missed-send': async (app, el) => {
    const num = document.getElementById('m-num').value.trim();
    const text = document.getElementById('m-text').value.trim();
    if (el.dataset.via === 'copy') { await copyText(text); app.toast(app.t('copied')); return; }
    openLink(el.dataset.via === 'sms' ? smsLink(num, text) : whatsappLink(num, text));
  },
};
