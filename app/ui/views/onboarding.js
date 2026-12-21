// First run: language, needs (disability profiles, multi-select), name + hear the opening message.
import { icon } from '../icons.js';
import { esc } from '../dom.js';
import { LANGUAGES, openingScript } from '../../core/phrases.js';
import { PROFILES, resolveConfig } from '../../core/profiles.js';
import { UI_LANGS } from '../i18n.js';

let step = Math.min(2, Number(new URLSearchParams(location.search).get('obstep')) || 0);

export function render(app) {
  const { t, state } = app;
  const s = state.settings;
  const dots = `<div class="steps" aria-hidden="true">${[0, 1, 2].map((i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>`;
  const brand = `<div class="topbar"><div class="brand"><span class="brand-mark">${icon('logo')}</span>${esc(t('appName'))}</div>${dots}</div>`;

  if (step === 0) {
    return `<main class="screen">${brand}
      <section class="card card-accent" style="min-height:42dvh;display:grid;align-content:end;gap:14px">
        <div class="leaf"></div><div class="halftone" style="color:#000"></div>
        <h1 style="font-size:calc(44px*var(--fs))">${esc(t('welcomeTitle'))}<br>${esc(t('welcomeLime'))}</h1>
        <p style="max-width:46ch">${esc(t('welcomeBody'))}</p>
      </section>
      <section class="stack" data-scan-group>
        <h3>${esc(t('chooseLanguage'))}</h3>
        <div class="pills" role="listbox" aria-label="${esc(t('chooseLanguage'))}">
          ${LANGUAGES.map((l) => `<button class="pill" role="option" data-scan data-action="ob-lang" data-lang="${l.code}" aria-selected="${s.lang === l.code}">${esc(l.native)}</button>`).join('')}
        </div>
        <p class="hint">Interface / इंटरफ़ेस</p>
        <div class="pills">${UI_LANGS.map((l) => `<button class="pill ${s.uiLang === l.code ? 'outline-on' : ''}" data-scan data-action="ob-ui" data-lang="${l.code}">${icon('sliders')} ${esc(l.name)}</button>`).join('')}</div>
      </section>
      <div data-scan-group><button class="btn btn-accent btn-xl btn-block" data-scan data-action="ob-next">${esc(t('start'))} ${icon('arrow')}</button></div>
    </main>`;
  }

  if (step === 1) {
    const cfg = resolveConfig(s.profiles);
    return `<main class="screen">${brand}
      <header class="stack"><h1>${esc(t('whatFits'))}</h1><p class="muted">${esc(t('chooseAll'))}</p></header>
      <section class="stack" data-scan-group>
        ${PROFILES.map((p) => {
          const on = s.profiles.includes(p.id);
          return `<button class="profile-card" data-scan data-action="ob-profile" data-id="${p.id}" aria-pressed="${on}">
            <span class="emoji" aria-hidden="true">${p.icon}</span>
            <span><strong>${esc(p.label[s.uiLang] || p.label.en)}</strong><span class="muted">${esc(p.hint[s.uiLang] || p.hint.en)}</span></span>
            <span class="check">${on ? icon('check') : ''}</span></button>`;
        }).join('')}
      </section>
      <p class="hint">${esc(summary(cfg))}</p>
      <div class="row nowrap" data-scan-group>
        <button class="btn" data-scan data-action="ob-back">${icon('back')} ${esc(t('back'))}</button>
        <button class="btn btn-accent btn-xl grow" data-scan data-action="ob-next">${esc(t('next'))} ${icon('arrow')}</button>
      </div>
    </main>`;
  }

  const cfg = resolveConfig(s.profiles);
  return `<main class="screen">${brand}
    <section class="stack">
      <label class="field">${esc(t('yourName'))}<input type="text" data-scan data-input="ob-name" value="${esc(s.name)}" autocomplete="name" maxlength="40"></label>
      <p class="hint">${esc(t('nameHint'))}</p>
    </section>
    <section class="stack">
      <p class="muted">${esc(t('previewOpening'))}</p>
      <div class="script-card" id="ob-script">${esc(openingScript(s.lang, s.name, cfg.opening))}</div>
      <div data-scan-group><button class="btn btn-card" data-scan data-action="ob-test">${icon('volume')} ${esc(t('testVoice'))}</button></div>
    </section>
    <div class="row nowrap" data-scan-group>
      <button class="btn" data-scan data-action="ob-back">${icon('back')} ${esc(t('back'))}</button>
      <button class="btn btn-accent btn-xl grow" data-scan data-action="ob-done">${esc(t('done'))} ${icon('check')}</button>
    </div>
  </main>`;
}

function summary(cfg) {
  const bits = [];
  bits.push(cfg.layout === 'symbols' ? 'Picture buttons' : cfg.layout === 'captions' ? 'Captions first, typing as backup' : 'Typing with word prediction');
  if (cfg.captions === 'hero') bits.push('large captions');
  if (cfg.scanning) bits.push('switch scanning');
  if (cfg.theme === 'contrast') bits.push('high contrast');
  if (cfg.guided) bits.push('step-by-step calls');
  bits.push(`${cfg.targetSize}px buttons`);
  return `Your layout: ${bits.join(' · ')}.`;
}

export const actions = {
  'ob-lang': (app, el) => app.setSettings({ lang: el.dataset.lang }),
  'ob-ui': (app, el) => app.setSettings({ uiLang: el.dataset.lang }),
  'ob-next': (app) => { step = Math.min(2, step + 1); app.render(); },
  'ob-back': (app) => { step = Math.max(0, step - 1); app.render(); },
  'ob-profile': (app, el) => {
    const id = el.dataset.id;
    const set = new Set(app.state.settings.profiles);
    if (set.has(id)) set.delete(id); else set.add(id);
    if (set.size === 0) set.add('typing');
    app.setSettings({ profiles: [...set] });
  },
  'ob-test': (app) => {
    const s = app.state.settings;
    app.say(openingScript(s.lang, s.name, app.cfg.opening)).then((ok) => { if (!ok) app.toast(app.t('noVoice')); });
  },
  'ob-done': (app) => { step = 0; app.setSettings({ onboarded: true }, { rerender: false }); app.go('home'); },
};

export const inputs = {
  'ob-name': (app, el) => {
    app.setSettings({ name: el.value }, { rerender: false });
    const card = document.getElementById('ob-script');
    if (card) card.textContent = openingScript(app.state.settings.lang, app.state.settings.name, app.cfg.opening);
  },
};
