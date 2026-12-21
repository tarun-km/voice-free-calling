// Phrase library: every scenario in the chosen language, preview by voice, add your own phrases.
import { icon } from '../icons.js';
import { esc } from '../dom.js';
import { scenarios, pick } from '../../core/phrases.js';

let current = 'general';

export function render(app) {
  const { t, state } = app;
  const lang = state.settings.lang;
  const all = scenarios(state.custom);
  const sc = all.find((s) => s.id === current) || all[0];
  return `<main class="screen">
    <header class="row spread"><h1>${esc(t('phrasesTitle'))}</h1>
      <button class="btn btn-accent" data-scan data-action="ph-add">${icon('plus')} ${esc(t('addPhrase'))}</button></header>
    <div class="scroll-x" role="tablist" data-scan-group>${all.map((s) => `
      <button class="pill" role="tab" data-scan data-action="ph-tab" data-id="${s.id}" aria-selected="${s.id === sc.id}"><span class="emoji">${s.icon}</span>${esc(pick(s.label, lang))} <span class="badge">${s.phrases.length}</span></button>`).join('')}</div>
    <section class="phrase-list" data-scan-group>${sc.phrases.map((p) => `
      <div class="row nowrap">
        <button class="phrase grow" data-scan data-action="ph-say" data-text="${esc(pick(p.text, lang))}"><span class="emoji">${p.icon}</span><span class="txt">${esc(pick(p.text, lang))}${lang !== 'en' && !p.custom ? `<br><span class="hint">${esc(p.text.en)}</span>` : ''}</span>${icon('volume')}</button>
        ${p.custom ? `<button class="icon-btn" data-action="ph-del" data-id="${p.id}" aria-label="${esc(t('delete'))}">${icon('trash')}</button>` : ''}
      </div>`).join('')}</section>
  </main>`;
}

export const actions = {
  'ph-tab': (app, el) => { current = el.dataset.id; app.render(); },
  'ph-say': (app, el) => app.say(el.dataset.text).then((ok) => { if (!ok) app.toast(app.t('noVoice')); }),
  'ph-add': (app) => {
    const { t, state } = app;
    app.sheet(`<h2>${esc(t('addPhrase'))}</h2>
      <label class="field">${esc(t('phraseText'))}<textarea id="ph-text" rows="3" maxlength="300"></textarea></label>
      <label class="field">${esc(t('scenario'))}<select id="ph-sc">${scenarios(state.custom).map((s) => `<option value="${s.id}" ${s.id === current ? 'selected' : ''}>${s.icon} ${esc(pick(s.label, state.settings.lang))}</option>`).join('')}</select></label>
      <div class="row nowrap"><button class="btn grow" data-action="sheet-close">${esc(t('cancel'))}</button><button class="btn btn-accent grow" data-action="ph-save">${esc(t('save'))}</button></div>`);
  },
  'ph-save': (app) => {
    const text = document.getElementById('ph-text').value.trim();
    if (!text) return;
    const scenario = document.getElementById('ph-sc').value;
    app.saveCustom([...app.state.custom, { id: `u${Date.now()}`, scenario, text }]);
    current = scenario;
    app.closeSheet();
    app.toast(app.t('saved'));
    app.render();
  },
  'ph-del': (app, el) => { app.saveCustom(app.state.custom.filter((c) => c.id !== el.dataset.id)); app.render(); },
};
