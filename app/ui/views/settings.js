// Settings, grouped by the question a person is asking: what fits me, my voice, during a call,
// how it looks, privacy.
import { icon } from '../icons.js';
import { esc } from '../dom.js';
import { LANGUAGES, openingScript } from '../../core/phrases.js';
import { UI_LANGS } from '../i18n.js';
import { needsHtml, toggleNeed, pressHtml, previewHtml } from '../needs.js';
import { platform, openLink } from '../../platform/speech.js';

const REPO = 'https://github.com/tarun-km/voice-free-calling';

export function render(app) {
  const { t, state, cfg } = app;
  const s = state.settings;
  const toggle = (key, text) => `<label class="toggle"><span>${esc(t(text))}</span><input type="checkbox" role="switch" id="st-${key}" data-scan data-input="st-bool" data-key="${key}" data-on="change" ${s[key] ? 'checked' : ''}></label>`;
  const range = (key, text, min, max, step) => `<label class="field"><span id="st-l-${key}">${esc(text(s[key]))}</span><input type="range" id="st-${key}" min="${min}" max="${max}" step="${step}" value="${s[key]}" data-scan data-input="st-num" data-key="${key}"></label>`;
  return `<main class="screen" style="max-width:860px">${app.bar()}<h1>${esc(t('settingsTitle'))}</h1>
    <section class="stack"><h2>${esc(t('profileSection'))}</h2>${needsHtml(app, 'st-need')}${s.profiles.includes('motor') ? pressHtml(app) : ''}
      ${cfg.scanning ? `<section class="panel graphite">${range('scanIntervalSec', LABELS.scanIntervalSec(t), 0.6, 5, 0.2)}</section>` : ''}${previewHtml(app)}</section>

    <section class="panel graphite" data-scan-group><h2>${esc(t('speechSection'))}</h2>
      <div class="row wrap" role="radiogroup" aria-label="${esc(t('speechSection'))}" style="gap:7px">${LANGUAGES.map((l) => `<button class="chip" role="radio" lang="${l.code}" data-scan data-action="st-lang" data-lang="${l.code}" aria-checked="${s.lang === l.code}">${esc(l.native)}</button>`).join('')}</div>
      <label class="field">${esc(t('voice'))}<select id="st-voice" data-scan data-input="st-voice" data-on="change"><option value="">${esc(t('engineAuto'))}</option></select></label>
      <p class="hint" id="st-novoice" hidden>${esc(t('noVoice'))}</p>
      ${range('rate', LABELS.rate(t), 0.5, 1.6, 0.05)}${range('pitch', LABELS.pitch(t), 0.5, 1.6, 0.05)}
      <button class="btn lime" data-scan data-action="st-test">${icon('volume')}${esc(t('testVoice'))}</button></section>

    <section class="panel graphite" data-scan-group><h2>${esc(t('callSection'))}</h2>
      ${toggle('autoOpening', 'autoOpening')}${toggle('captionsOn', 'captionsAuto')}<p class="hint">${esc(t('captionsCheck'))}</p>${toggle('holdFiller', 'holdFiller')}
      ${range('holdAfterSec', LABELS.holdAfterSec(t), 3, 30, 1)}${range('yourTurnAfterSec', LABELS.yourTurnAfterSec(t), 0.6, 5, 0.1)}</section>

    <section class="panel graphite" data-scan-group><h2>${esc(t('accessSection'))}</h2>
      ${cfg.theme ? '' : `<div class="seg" role="radiogroup" aria-label="${esc(t('theme'))}">${[['dark', 'themeDark'], ['light', 'themeLight'], ['contrast', 'themeContrast']].map(([v, k]) => `<button role="radio" data-scan data-action="st-theme" data-v="${v}" aria-checked="${s.theme === v}">${esc(t(k))}</button>`).join('')}</div>`}
      ${range('fontScale', LABELS.fontScale(t), 0.85, 1.6, 0.05)}
      <div class="field"><strong>${esc(t('interfaceLang'))}</strong><div class="seg" role="radiogroup" aria-label="${esc(t('interfaceLang'))}">${UI_LANGS.map((l) => `<button role="radio" lang="${l.code}" data-scan data-action="st-ui" data-lang="${l.code}" aria-checked="${s.uiLang === l.code}">${esc(l.name)}</button>`).join('')}</div></div></section>

    <section class="panel white" data-scan-group><h2>${esc(t('dataSection'))}</h2><p>${esc(t('privacyNote'))} ${esc(t({ android: 'privacyAndroid', desktop: 'privacyDesktop' }[platform()] || 'privacyWeb'))}</p>
      <button class="btn danger" data-scan data-action="st-wipe">${icon('trash')}${esc(t('wipe'))}</button></section>
    <section class="stack" style="gap:6px"><p class="muted">${esc(t('emergency'))}</p>
      <p class="muted">${esc(t('appName'))} ${esc(app.version)} · MIT · <button data-scan data-action="st-source" style="text-decoration:underline;min-height:44px">${esc(t('source'))}</button></p></section>
  </main>`;
}

const LABELS = {
  rate: (t) => (v) => `${t('rate')} · ${Number(v).toFixed(2)}×`,
  pitch: (t) => (v) => `${t('pitch')} · ${Number(v).toFixed(2)}×`,
  holdAfterSec: (t) => (v) => t('holdAfter', { n: v }),
  yourTurnAfterSec: (t) => (v) => t('yourTurnAfter', { n: v }),
  scanIntervalSec: (t) => (v) => t('scanSpeed', { n: v }),
  fontScale: (t) => (v) => `${t('textSize')} · ${Math.round(v * 100)}%`,
};

export async function mount(app) {
  const lang = app.lang.bcp47;
  const voices = await app.out.voices(lang);
  const extra = !voices.length && window.vfcDesktop?.tts ? await window.vfcDesktop.tts.has(lang) : false;
  const sel = document.getElementById('st-voice');
  if (!sel || app.lang.bcp47 !== lang) return;
  sel.insertAdjacentHTML('beforeend', voices.map((v) => `<option value="${esc(v.id)}" ${v.id === app.state.settings.voiceURI ? 'selected' : ''}>${esc(v.name)}</option>`).join(''));
  document.getElementById('st-novoice').hidden = voices.length > 0 || extra;
}

export const actions = {
  'st-need': (app, el) => toggleNeed(app, el.dataset.id),
  'st-lang': (app, el) => app.setSettings({ lang: el.dataset.lang, voiceURI: '' }),
  'st-ui': (app, el) => app.setSettings({ uiLang: el.dataset.lang }),
  'st-theme': (app, el) => app.setSettings({ theme: el.dataset.v }),
  'st-test': (app) => app.say(openingScript(app.state.settings.lang, app.state.settings.name, app.cfg.opening), { onNoVoice: () => app.toast(app.t('noVoice')) }),
  'st-wipe': (app) => app.sheet(`<h2>${esc(app.t('wipeAsk'))}</h2><p>${esc(app.t('wipeBody'))}</p><div class="row" data-scan-group><button class="btn grow" data-scan data-action="sheet-close">${esc(app.t('cancel'))}</button><button class="btn danger grow" data-scan data-action="st-wipe-yes">${esc(app.t('delete'))}</button></div>`, { label: app.t('wipeAsk') }),
  'st-wipe-yes': (app) => app.clearEverything(),
  'st-source': () => openLink(REPO),
};

export const inputs = {
  'st-voice': (app, el) => app.setSettings({ voiceURI: el.value }, { rerender: false }),
  'st-bool': (app, el) => app.setSettings({ [el.dataset.key]: el.checked }, { rerender: false }),
  // Live while dragging: the label and the screen follow the slider without losing the thumb.
  'st-num': (app, el) => {
    const { key } = el.dataset;
    app.setSettings({ [key]: Number(el.value) }, { rerender: false });
    document.getElementById(`st-l-${key}`).textContent = LABELS[key](app.t)(el.value);
  },
};
