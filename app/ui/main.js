// App shell: state, theming from the disability profile, routing, actions, sheets, scanning.
import { loadState, save, clearAll } from './store.js';
import { translator } from './i18n.js';
import { icon } from './icons.js';
import { esc } from './dom.js';
import { createScanner } from './scanner.js';
import { resolveConfig } from '../core/profiles.js';
import { THEMES } from '../core/design.js';
import { language, corpus, prepareSpeech } from '../core/phrases.js';
import { createPredictor } from '../core/predict.js';
import { record } from '../core/metrics.js';
import { normalizeSettings } from '../core/settings.js';
import { createSpeechOut, platform } from '../platform/speech.js';

import * as onboarding from './views/onboarding.js';
import * as home from './views/home.js';
import * as talk from './views/talk.js';
import * as phrases from './views/phrases.js';
import * as history from './views/history.js';
import * as insights from './views/insights.js';
import * as settings from './views/settings.js';

const VIEWS = { onboarding, home, talk, phrases, history, insights, settings };
const NAV = [
  ['home', 'home', 'navHome'],
  ['talk', 'chat', 'navTalk'],
  ['phrases', 'book', 'navPhrases'],
  ['history', 'clock', 'navHistory'],
  ['insights', 'chart', 'navInsights'],
  ['settings', 'sliders', 'navSettings'],
];

const root = document.getElementById('app');
const state = loadState();
const params = new URLSearchParams(location.search);

const app = {
  state,
  route: { name: 'home', params: {} },
  platform: platform(),
  out: createSpeechOut(),
  scanner: createScanner(),
  t: null,
  cfg: null,
  lang: null,
  predictor: null,
};

// Demo / screenshot mode: ?profile=deaf,lowvision&route=talk&demo=1 (never persisted)
const demo = params.get('demo') === '1';
if (params.get('profile')) {
  state.settings.profiles = params.get('profile').split(',');
  state.settings.onboarded = true;
}
if (params.get('lang')) state.settings.lang = params.get('lang');
if (params.get('ui')) state.settings.uiLang = params.get('ui');
if (params.get('theme')) state.settings.theme = params.get('theme');
if (params.get('name')) state.settings.name = params.get('name');
app.demo = demo;
if (demo && params.get('seed') === '1') seedDemoData(state);

// Sample data for screenshots and demos only (never saved).
function seedDemoData(st) {
  const now = Date.now();
  const ev = [];
  const outcomes = ['completed', 'completed', 'completed', 'hung_up', 'completed', 'completed', 'completed', 'completed', 'needed_help', 'completed', 'completed', 'completed'];
  outcomes.forEach((outcome, i) => {
    const at = now - (outcomes.length - i) * 86400000 / 2;
    const session = `demo${i}`;
    ev.push({ type: 'session_start', session, mode: 'call', at });
    for (let k = 0; k < 5; k++) {
      const typed = k % 2 === 0;
      ev.push({ type: 'utterance', session, at: at + k * 20000, source: typed ? 'typed' : k === 1 ? 'phrase' : 'suggestion', chars: typed ? 42 : 30,
        keystrokes: typed ? 14 : 1, words: typed ? 8 : 6, composeMs: typed ? 26000 : k === 1 ? 1500 : 6000, latencyMs: 3500 + ((i * 7 + k * 13) % 9) * 900 });
    }
    if (i % 3 === 0) ev.push({ type: 'utterance', session, at: at + 9000, source: 'filler', chars: 36 });
    if (i % 4 === 0) ev.push({ type: 'ivr_press', session, at: at + 4000, digit: '2' });
    ev.push({ type: 'session_end', session, outcome, durationMs: 120000 + i * 9000, at: at + 130000 });
  });
  st.events = ev;
  const mk = (id, contact, mins, outcome, lines) => ({ id, mode: 'call', contact, lang: 'en', startedAt: now - mins * 60000, endedAt: now - mins * 60000 + 184000, outcome,
    entries: lines.map(([who, text], i) => ({ who, text, at: now - mins * 60000 + i * 15000 })) });
  st.history = [
    mk('h1', 'SBI helpline', 42, 'completed', [['them', 'How can I help you?'], ['me', 'I want to block my debit card.'], ['them', 'Done. Your reference number is 4471.']]),
    mk('h2', 'Clinic', 60 * 26, 'completed', [['them', 'Dr Rao is available at 5 pm.'], ['me', 'Is the appointment confirmed?'], ['them', 'Yes, confirmed.']]),
    mk('h3', 'Delivery', 60 * 50, 'hung_up', [['them', 'Hello? Hello?']]),
  ];
}

function refreshDerived() {
  const s = state.settings;
  app.t = translator(s.uiLang);
  app.cfg = resolveConfig(s.profiles);
  app.lang = language(s.lang);
  applyTheme();
}

function applyTheme() {
  const s = state.settings;
  const name = app.cfg.theme || s.theme;
  const t = THEMES[name] || THEMES.dark;
  const r = document.documentElement;
  const map = { bg: 'bg', surface: 'surface', surface2: 'surface2', surface3: 'surface3', text: 'text', muted: 'muted', accent: 'accent', onAccent: 'on-accent',
    card: 'card', onCard: 'on-card', danger: 'danger', onDanger: 'on-danger', line: 'line', focus: 'focus', them: 'them', onThem: 'on-them', me: 'me', onMe: 'on-me' };
  for (const [k, v] of Object.entries(map)) r.style.setProperty(`--${v}`, t[k]);
  r.style.setProperty('--fs', String(app.cfg.fontScale * s.fontScale));
  r.style.setProperty('--cs', String(app.cfg.captionScale));
  r.style.setProperty('--target', `${app.cfg.targetSize}px`);
  r.style.setProperty('--gap', `${app.cfg.gap}px`);
  r.dataset.theme = name;
  r.dataset.reduceMotion = String(app.cfg.reduceMotion);
  r.lang = s.uiLang === 'hi' ? 'hi' : 'en';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg);
}

function rebuildPredictor() {
  app.predictor = createPredictor([...corpus(state.settings.lang, state.custom), ...state.learned]);
}

// ---------------------------------------------------------------- state API
app.setSettings = (patch, { rerender = true } = {}) => {
  const prevLang = state.settings.lang;
  state.settings = normalizeSettings({ ...state.settings, ...patch });
  if (!demo) save('settings', state.settings);
  refreshDerived();
  if (state.settings.lang !== prevLang) rebuildPredictor();
  if (rerender) render();
};
app.saveContacts = (list) => { state.contacts = list; if (!demo) save('contacts', list); };
app.saveCustom = (list) => { state.custom = list; if (!demo) save('custom', list); rebuildPredictor(); };
app.saveHistory = (list) => { state.history = list; if (!demo) save('history', list); };
app.log = (event) => { state.events = record(state.events, event); if (!demo) save('events', state.events); };
app.resetMetrics = () => { state.events = []; save('events', []); };
app.learn = (text) => {
  app.predictor.learn(text, 2);
  state.learned = [...state.learned, text].slice(-500);
  if (!demo) save('learned', state.learned);
};
app.clearEverything = () => { clearAll(); location.reload(); };

/** Speak outside a call (phrase previews, onboarding, settings). */
app.say = (text, extra = {}) => {
  const s = state.settings;
  const clean = prepareSpeech(text);
  if (!clean) return Promise.resolve(false);
  app.out.stop();
  return app.out.speak(clean, { lang: app.lang.bcp47, voice: s.voiceURI, rate: s.rate, pitch: s.pitch, volume: s.volume, ...extra });
};

// ---------------------------------------------------------------- routing
let current = null;
app.go = (name, routeParams = {}) => {
  if (!VIEWS[name]) name = 'home';
  app.route = { name, params: routeParams };
  render();
  window.scrollTo(0, 0);
};

function render() {
  if (!state.settings.onboarded && app.route.name !== 'onboarding') app.route = { name: 'onboarding', params: {} };
  const view = VIEWS[app.route.name];
  if (current && current !== view) current.unmount?.(app);
  current = view;
  const navVisible = !['onboarding', 'talk'].includes(app.route.name);
  root.innerHTML = view.render(app) + (navVisible ? navHtml() : '');
  view.mount?.(app, root);
  updateScanner();
}
app.render = render;

function navHtml() {
  const allowed = app.cfg.nav;
  const items = NAV.filter(([id]) => allowed.includes(id));
  return `<nav class="nav" aria-label="Main" data-scan-group>${items
    .map(([id, ic, label]) => `<button data-scan data-action="nav" data-to="${id}" ${app.route.name === id ? 'aria-current="page"' : ''} aria-label="${esc(app.t(label))}">${icon(ic)}<span class="nav-label">${esc(app.t(label))}</span></button>`)
    .join('')}</nav>`;
}

function updateScanner() {
  if (app.cfg.scanning && (!app.demo || params.get('scan') === '1')) app.scanner.enable(state.settings.scanIntervalSec * 1000);
  else app.scanner.disable();
}

// ---------------------------------------------------------------- actions
const actions = { nav: (a, el) => a.go(el.dataset.to), 'sheet-close': (a) => a.closeSheet() };
const inputs = {};
for (const v of Object.values(VIEWS)) {
  Object.assign(actions, v.actions || {});
  Object.assign(inputs, v.inputs || {});
}

document.addEventListener('click', (e) => {
  if (e.target.classList?.contains('sheet-backdrop')) return app.closeSheet();
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) {
    e.preventDefault();
    fn(app, el, e);
  }
});
for (const type of ['input', 'change']) {
  document.addEventListener(type, (e) => {
    const el = e.target.closest?.('[data-input]');
    if (!el) return;
    const fn = inputs[el.dataset.input];
    if (fn && (type === 'input' || el.dataset.on === 'change')) fn(app, el, e);
  });
}

// ---------------------------------------------------------------- sheets and toasts
app.sheet = (html, { label = '', onMount } = {}) => {
  app.closeSheet();
  const wrap = document.createElement('div');
  wrap.className = 'sheet-backdrop';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`;
  document.body.appendChild(wrap);
  onMount?.(wrap.firstElementChild);
  wrap.querySelector('button, input, textarea, select')?.focus();
  app.scanner.refresh();
};
app.closeSheet = () => {
  document.querySelector('.sheet-backdrop')?.remove();
  app.scanner.refresh();
};

let toastTimer;
app.toast = (msg) => {
  document.querySelector('.toast')?.remove();
  const el = Object.assign(document.createElement('div'), { className: 'toast', textContent: msg });
  el.setAttribute('role', 'status');
  document.body.appendChild(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 2400);
};

// Android back button: handled in the page first.
window.vfcBack = () => {
  if (document.querySelector('.sheet-backdrop')) { app.closeSheet(); return true; }
  if (app.route.name === 'talk') { talk.requestEnd(app); return true; }
  if (app.route.name !== 'home' && state.settings.onboarded) { app.go('home'); return true; }
  return false;
};

// ---------------------------------------------------------------- boot
refreshDerived();
rebuildPredictor();
if (params.get('route')) app.route = { name: params.get('route'), params: Object.fromEntries(params) };
render();

if ('serviceWorker' in navigator && location.protocol === 'https:' && !demo) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
