// Settings: needs (profiles), voice, call behaviour, captions, display, data and privacy.
import { icon } from '../icons.js';
import { esc } from '../dom.js';
import { LANGUAGES, openingScript } from '../../core/phrases.js';
import { PROFILES } from '../../core/profiles.js';
import { UI_LANGS } from '../i18n.js';
import { platform } from '../../platform/speech.js';

let voices = null;
let voicesLang = null;

export function render(app) {
  const { t, state, cfg } = app;
  const s = state.settings;
  const p = platform();
  const engines = [['auto', t('engineAuto')], p === 'android' ? ['native', t('engineNative')] : null, p !== 'android' ? ['web', t('engineWeb')] : null, p === 'desktop' ? ['vosk', t('engineVosk')] : null].filter(Boolean);
  return `<main class="screen">
    <h1>${esc(t('settingsTitle'))}</h1>

    <section class="stack">
      <h3>${esc(t('profileSection'))}</h3>
      <div class="stack" data-scan-group>${PROFILES.map((pr) => {
        const on = s.profiles.includes(pr.id);
        return `<button class="profile-card" data-scan data-action="st-profile" data-id="${pr.id}" aria-pressed="${on}"><span class="emoji" aria-hidden="true">${pr.icon}</span>
          <span><strong>${esc(pr.label[s.uiLang] || pr.label.en)}</strong><span class="muted">${esc(pr.hint[s.uiLang] || pr.hint.en)}</span></span><span class="check">${on ? icon('check') : ''}</span></button>`;
      }).join('')}</div>
    </section>

    <section class="card stack" data-scan-group>
      <h3>${esc(t('speechSection'))}</h3>
      <div class="pills" role="listbox">${LANGUAGES.map((l) => `<button class="pill" role="option" data-scan data-action="st-lang" data-lang="${l.code}" aria-selected="${s.lang === l.code}">${esc(l.native)}</button>`).join('')}</div>
      <label class="field">${esc(t('voice'))}<select id="st-voice" data-scan data-input="st-voice" data-on="change"><option value="">${esc(t('engineAuto'))}</option></select></label>
      <label class="field">${esc(t('rate'))} · ${s.rate.toFixed(2)}<input type="range" min="0.5" max="1.6" step="0.05" value="${s.rate}" data-scan data-input="st-rate" data-on="change"></label>
      <label class="field">${esc(t('pitch'))} · ${s.pitch.toFixed(2)}<input type="range" min="0.5" max="1.6" step="0.05" value="${s.pitch}" data-scan data-input="st-pitch" data-on="change"></label>
      <button class="btn btn-card" data-scan data-action="st-test">${icon('volume')} ${esc(t('testVoice'))}</button>
    </section>

    <section class="card stack" data-scan-group>
      <h3>${esc(t('callSection'))}</h3>
      <label class="field">${esc(t('yourName'))}<input type="text" data-scan data-input="st-name" value="${esc(s.name)}" maxlength="40"></label>
      <div class="script-card" id="st-script">${esc(openingScript(s.lang, s.name, cfg.opening))}</div>
      <label class="switch"><span>${esc(t('autoOpening'))}</span><input type="checkbox" data-scan data-input="st-bool" data-key="autoOpening" data-on="change" ${s.autoOpening ? 'checked' : ''}></label>
      <label class="switch"><span>${esc(t('holdFiller'))}</span><input type="checkbox" data-scan data-input="st-bool" data-key="holdFiller" data-on="change" ${s.holdFiller ? 'checked' : ''}></label>
      <label class="field">${esc(t('holdAfter', { n: s.holdAfterSec }))}<input type="range" min="3" max="30" step="1" value="${s.holdAfterSec}" data-scan data-input="st-num" data-key="holdAfterSec" data-on="change"></label>
      <label class="field">${esc(t('yourTurnAfter', { n: s.yourTurnAfterSec }))}<input type="range" min="0.6" max="5" step="0.1" value="${s.yourTurnAfterSec}" data-scan data-input="st-num" data-key="yourTurnAfterSec" data-on="change"></label>
    </section>

    <section class="card stack" data-scan-group>
      <h3>${esc(t('captionSection'))}</h3>
      <label class="switch"><span>${esc(t('captionsTitle'))}</span><input type="checkbox" data-scan data-input="st-bool" data-key="captionsOn" data-on="change" ${s.captionsOn ? 'checked' : ''}></label>
      <label class="field">${esc(t('captionEngine'))}<select data-scan data-input="st-engine" data-on="change">${engines.map(([v, l]) => `<option value="${v}" ${s.captionEngine === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <p class="hint">${p === 'android' ? 'During a phone call, Android lets only system apps hear the call. Use your phone\'s Live Caption for call captions, or run this app on a second device next to the phone.' : p === 'desktop' ? 'Offline captions run on this computer with Vosk. Nothing is sent online.' : 'Browser captions use the browser\'s speech service, which may send audio online.'}</p>
    </section>

    <section class="card stack" data-scan-group>
      <h3>${esc(t('accessSection'))}</h3>
      <div class="pills">${['dark', 'light', 'contrast'].map((th) => `<button class="pill" data-scan data-action="st-theme" data-theme="${th}" aria-selected="${s.theme === th}" ${cfg.theme && cfg.theme !== th ? 'disabled' : ''}>${esc(t(th === 'dark' ? 'themeDark' : th === 'light' ? 'themeLight' : 'themeContrast'))}</button>`).join('')}</div>
      <label class="field">${esc(t('textSize'))} · ${Math.round(s.fontScale * 100)}%<input type="range" min="0.85" max="1.6" step="0.05" value="${s.fontScale}" data-scan data-input="st-num" data-key="fontScale" data-on="change"></label>
      <label class="field">${esc(t('uiLanguage'))}<select data-scan data-input="st-ui" data-on="change">${UI_LANGS.map((l) => `<option value="${l.code}" ${s.uiLang === l.code ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
      ${cfg.scanning ? `<label class="field">${esc(t('scanSpeed', { n: s.scanIntervalSec }))}<input type="range" min="0.6" max="5" step="0.1" value="${s.scanIntervalSec}" data-scan data-input="st-num" data-key="scanIntervalSec" data-on="change"></label><p class="hint">${esc(t('scanningOn'))}</p>` : ''}
    </section>

    <section class="card stack" data-scan-group>
      <h3>${esc(t('dataSection'))}</h3>
      <p>${icon('shield')} ${esc(t('privacyNote'))}</p>
      <button class="btn btn-danger" data-scan data-action="st-wipe">${icon('trash')} Delete all my data</button>
    </section>

    <section class="card card-white stack">
      <h3>${esc(t('aboutSection'))}</h3>
      <p>Voice-Free Calling 0.2.0 · MIT licence · Part of the Open-Source Arena.</p>
      <p class="muted">Not an emergency service. In an emergency use 112 (SMS 112 or the 112 India app work without voice).</p>
      <button class="btn" data-action="st-open" data-url="https://github.com/tarun-km/voice-free-calling">${icon('arrow')} github.com/tarun-km/voice-free-calling</button>
    </section>
  </main>`;
}

export async function mount(app) {
  const sel = document.getElementById('st-voice');
  if (!sel) return;
  if (voicesLang !== app.lang.bcp47 || !voices) {
    voices = await app.out.voices(app.lang.bcp47);
    voicesLang = app.lang.bcp47;
  }
  const cur = app.state.settings.voiceURI;
  sel.innerHTML = `<option value="">${esc(app.t('engineAuto'))}</option>` + voices.map((v) => `<option value="${esc(v.id)}" ${v.id === cur ? 'selected' : ''}>${esc(v.name)} · ${esc(v.lang)}${v.local === false ? ' · online' : ''}</option>`).join('');
  if (!voices.length) sel.insertAdjacentHTML('afterend', `<p class="hint">${esc(app.t('noVoice'))}</p>`);
}

export const actions = {
  'st-profile': (app, el) => {
    const set = new Set(app.state.settings.profiles);
    if (set.has(el.dataset.id)) set.delete(el.dataset.id); else set.add(el.dataset.id);
    if (!set.size) set.add('typing');
    app.setSettings({ profiles: [...set] });
  },
  'st-lang': (app, el) => { voices = null; app.setSettings({ lang: el.dataset.lang, voiceURI: '' }); },
  'st-theme': (app, el) => app.setSettings({ theme: el.dataset.theme }),
  'st-test': (app) => app.say(openingScript(app.state.settings.lang, app.state.settings.name, app.cfg.opening)).then((ok) => { if (!ok) app.toast(app.t('noVoice')); }),
  'st-wipe': (app) => {
    app.sheet(`<h2>Delete all data?</h2><p>Transcripts, phrases, contacts, metrics and settings on this device will be removed. This cannot be undone.</p>
      <div class="grid2"><button class="btn" data-action="sheet-close">${esc(app.t('cancel'))}</button><button class="btn btn-danger" data-action="st-wipe-yes">${esc(app.t('delete'))}</button></div>`);
  },
  'st-wipe-yes': (app) => app.clearEverything(),
  'st-open': (app, el) => import('../../platform/speech.js').then((m) => m.openLink(el.dataset.url)),
};

export const inputs = {
  'st-voice': (app, el) => app.setSettings({ voiceURI: el.value }, { rerender: false }),
  'st-rate': (app, el) => app.setSettings({ rate: Number(el.value) }),
  'st-pitch': (app, el) => app.setSettings({ pitch: Number(el.value) }),
  'st-num': (app, el) => app.setSettings({ [el.dataset.key]: Number(el.value) }),
  'st-bool': (app, el) => app.setSettings({ [el.dataset.key]: el.checked }, { rerender: false }),
  'st-engine': (app, el) => app.setSettings({ captionEngine: el.value }, { rerender: false }),
  'st-ui': (app, el) => app.setSettings({ uiLang: el.value }),
  'st-name': (app, el) => {
    app.setSettings({ name: el.value }, { rerender: false });
    const c = document.getElementById('st-script');
    if (c) c.textContent = openingScript(app.state.settings.lang, app.state.settings.name, app.cfg.opening);
  },
};
