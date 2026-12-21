// Phrase library: my details, every topic in the chosen language, and my own phrases. Tap to hear.
import { icon, PHRASE_ICON, TOPIC_ICON } from '../icons.js';
import { esc } from '../dom.js';
import { scenarios, pick, DETAILS } from '../../core/phrases.js';

let topic = 'general';
const KEYS = { name: 'yourName', phone: 'phone', address: 'address', dob: 'dob' };

export function render(app) {
  const { t, state } = app;
  const s = state.settings;
  const tabs = [{ id: 'mine', label: { en: t('myDetails') } }, ...scenarios(state.custom)];
  const cur = tabs.find((x) => x.id === topic) || tabs[1];
  const details = { ...s.details, name: s.name };
  const body = cur.id === 'mine'
    ? `<section class="panel graphite"><p class="muted">${esc(t('myDetailsHint'))}</p>
        ${DETAILS.map((d) => `<label class="field">${esc(t(KEYS[d.id]))}<span class="row"><input class="grow" type="${d.id === 'phone' ? 'tel' : 'text'}" id="ph-d-${d.id}" data-scan data-input="ph-detail" data-key="${d.id}" value="${esc(details[d.id] || '')}" maxlength="${d.id === 'name' ? 40 : 160}">
          <button class="round" data-scan data-action="ph-say-detail" data-id="${d.id}" aria-label="${esc(t('testVoice'))}: ${esc(t(KEYS[d.id]))}">${icon('volume')}</button></span></label>`).join('')}</section>`
    : `<section class="stack tight" data-scan-group>${cur.phrases.map((p) => `<div class="say-row" ${p.custom ? '' : 'style="grid-template-columns:minmax(0,1fr)"'}>
        <button class="say" style="background:var(--surface)" data-scan data-action="ph-say" data-id="${p.id}"><span class="ic">${icon(PHRASE_ICON[p.id] || 'star')}</span><span class="grow">${esc(pick(p.text, s.lang))}${s.lang !== 'en' && !p.custom ? `<span class="hint" style="display:block">${esc(p.text.en)}</span>` : ''}</span></button>
        ${p.custom ? `<button class="round" data-scan data-action="ph-del" data-id="${p.id}" aria-label="${esc(t('delete'))}">${icon('trash')}</button>` : ''}</div>`).join('')}</section>`;
  return `<main class="screen">${app.bar()}
    <header class="row spread"><h1>${esc(t('phrasesTitle'))}</h1><button class="btn lime" data-scan data-action="ph-add">${icon('plus')}${esc(t('addPhrase'))}</button></header>
    <div class="scroll-x" id="ph-tabs" role="tablist" data-scan-group>${tabs.map((x) => `<button class="chip" role="tab" data-scan data-action="ph-tab" data-id="${x.id}" aria-selected="${x.id === cur.id}">${icon(TOPIC_ICON[x.id])}${esc(pick(x.label, s.lang))}</button>`).join('')}</div>
    ${body}</main>`;
}

export function mount() {
  document.querySelector('#ph-tabs [aria-selected="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
}

const hear = (app, text) => app.say(text, { onNoVoice: () => app.toast(app.t('noVoice')) });

export const actions = {
  'ph-tab': (app, el) => { topic = el.dataset.id; app.render(); },
  'ph-say': (app, el) => hear(app, pick(app.phrase(el.dataset.id).text, app.state.settings.lang)),
  'ph-say-detail': (app, el) => {
    const p = app.phrase(`me-${el.dataset.id}`);
    if (p) hear(app, p.text); else document.getElementById(`ph-d-${el.dataset.id}`).focus();
  },
  'ph-add': (app) => {
    const { t, state } = app;
    app.sheet(`<h2>${esc(t('addPhrase'))}</h2>
      <label class="field">${esc(t('phraseText'))}<textarea class="area" id="ph-text" rows="3" maxlength="300"></textarea></label>
      <label class="field">${esc(t('scenario'))}<select id="ph-sc">${scenarios(state.custom).map((x) => `<option value="${x.id}" ${x.id === topic ? 'selected' : ''}>${esc(pick(x.label, state.settings.lang))}</option>`).join('')}</select></label>
      <div class="row"><button class="btn grow" data-action="sheet-close">${esc(t('cancel'))}</button><button class="btn lime grow" data-action="ph-save">${esc(t('save'))}</button></div>`, { label: t('addPhrase') });
  },
  'ph-save': (app) => {
    const text = document.getElementById('ph-text').value.trim();
    if (!text) { document.getElementById('ph-text').focus(); return; }
    topic = document.getElementById('ph-sc').value;
    app.saveCustom([...app.state.custom, { id: `u${Date.now()}`, scenario: topic, text }]);
    app.closeSheet();
    app.render();
    app.toast(app.t('saved'));
  },
  'ph-del': (app, el) => { app.saveCustom(app.state.custom.filter((c) => c.id !== el.dataset.id)); app.render(); },
};

export const inputs = {
  'ph-detail': (app, el) => {
    const { key } = el.dataset;
    app.setSettings(key === 'name' ? { name: el.value } : { details: { ...app.state.settings.details, [key]: el.value } }, { rerender: false });
  },
};
