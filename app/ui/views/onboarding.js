// First run in three short steps: language, what fits you (with a live preview), how we introduce you.
import { icon } from '../icons.js';
import { esc } from '../dom.js';
import { LANGUAGES, openingScript } from '../../core/phrases.js';
import { UI_LANGS } from '../i18n.js';
import { needsHtml, toggleNeed, pressHtml, previewHtml } from '../needs.js';

let step = Math.min(2, Number(new URLSearchParams(location.search).get('obstep')) || 0);

export function render(app) {
  const { t, state, cfg } = app;
  const s = state.settings;
  const bar = `<div class="bar">${step ? `<button class="round" data-scan data-action="ob-back" aria-label="${esc(t('back'))}">${icon('back')}</button>` : `<div class="brand"><span class="mark">${icon('logo')}</span>${esc(t('appName'))}</div>`}
    <div class="steps" aria-hidden="true">${[0, 1, 2].map((i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div></div>`;
  const cta = (action, key, ic) => `<div class="sticky-cta" data-scan-group><button class="btn lime xl block" data-scan data-action="${action}">${esc(t(key))}${icon(ic)}</button></div>`;
  const wrap = (body) => `<main class="screen" style="max-width:760px;padding-bottom:0">${bar}${body}</main>`;

  if (step === 0) {
    return wrap(`<section class="panel lime on-lime welcome"><div class="art" aria-hidden="true"><span class="disc stripes"><i class="hub"></i></span><span class="disc dots plain"></span></div>
        <h1 style="font-size:calc(clamp(44px,13vw,76px)*min(var(--fs),1.1));letter-spacing:-.045em;line-height:.98">${esc(t('welcomeTitle'))}<br>${esc(t('welcomeLime'))}</h1>
        <p style="max-width:34ch;font-size:calc(19px*var(--fs));font-weight:500">${esc(t('welcomeBody'))}</p></section>
      <section class="stack" data-scan-group><h3 id="ob-l">${esc(t('chooseLanguage'))}</h3>
        <div class="row wrap" role="radiogroup" aria-labelledby="ob-l" style="gap:7px">${LANGUAGES.map((l) => `<button class="chip" role="radio" lang="${l.code}" data-scan data-action="ob-lang" data-lang="${l.code}" aria-checked="${s.lang === l.code}">${esc(l.native)}</button>`).join('')}</div></section>
      <section class="row spread wrap" data-scan-group><span class="muted">${esc(t('interfaceLang'))}</span><div class="seg" role="radiogroup" aria-label="${esc(t('interfaceLang'))}" style="min-width:220px">${UI_LANGS.map((l) => `<button role="radio" lang="${l.code}" data-scan data-action="ob-ui" data-lang="${l.code}" aria-checked="${s.uiLang === l.code}">${esc(l.name)}</button>`).join('')}</div></section>
      ${cta('ob-next', 'start', 'next')}`);
  }
  if (step === 1) {
    return wrap(`<header class="stack" style="gap:8px"><h1>${esc(t('whatFits'))}</h1><p class="muted">${esc(t('chooseAll'))}</p></header>
      ${needsHtml(app, 'ob-need')}${s.profiles.includes('motor') ? pressHtml(app) : ''}${previewHtml(app)}${cta('ob-next', 'next', 'next')}`);
  }
  return wrap(`<header class="stack" style="gap:8px"><h1>${esc(t('introTitle'))}</h1></header>
    <label class="field">${esc(t('yourName'))}<input type="text" id="ob-name" data-scan data-input="ob-name" value="${esc(s.name)}" autocomplete="given-name" maxlength="40"><span class="hint" style="font-weight:500">${esc(t('nameHint'))}</span></label>
    <section class="stack"><p class="muted">${esc(t('previewOpening'))}</p>
      <div class="panel white"><p id="ob-script" style="font-size:calc(22px*var(--fs));font-weight:550;line-height:1.32">${esc(openingScript(s.lang, s.name, cfg.opening))}</p>
      <div data-scan-group><button class="btn lime" data-scan data-action="ob-test">${icon('volume')}${esc(t('testVoice'))}</button></div></div></section>
    ${cta('ob-done', 'done', 'check')}`);
}

const to = (app, n) => { step = n; app.render(); window.scrollTo(0, 0); };

export const actions = {
  'ob-lang': (app, el) => app.setSettings({ lang: el.dataset.lang, ...(el.dataset.lang === 'hi' ? { uiLang: 'hi' } : {}) }),
  'ob-ui': (app, el) => app.setSettings({ uiLang: el.dataset.lang }),
  'ob-next': (app) => to(app, step + 1),
  'ob-back': (app) => to(app, step - 1),
  'ob-need': (app, el) => toggleNeed(app, el.dataset.id),
  'ob-test': (app) => app.say(openingScript(app.state.settings.lang, app.state.settings.name, app.cfg.opening), { onNoVoice: () => app.toast(app.t('noVoice')) }),
  'ob-done': (app) => { step = 0; app.setSettings({ onboarded: true }, { rerender: false }); app.go('home'); },
};

export const inputs = {
  'ob-name': (app, el) => {
    app.setSettings({ name: el.value }, { rerender: false });
    document.getElementById('ob-script').textContent = openingScript(app.state.settings.lang, app.state.settings.name, app.cfg.opening);
  },
};
