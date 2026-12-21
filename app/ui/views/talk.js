// The conversation screen: the one job this product must do flawlessly.
// Layout adapts to the resolved profile: typing (prediction), pictures (big tiles that speak),
// captions-first (hard of hearing), guided steps (simple), and single-switch scanning (motor).
import { icon } from '../icons.js';
import { esc, $ } from '../dom.js';
import { scenarios, scenario as getScenario, findPhrase, corePhrases, pick, openingScript, fillerPhrase, prepareSpeech } from '../../core/phrases.js';
import { applyWord } from '../../core/predict.js';
import { parseIvr, mergeMenu } from '../../core/ivr.js';
import { createTurnTaker } from '../../core/turn.js';
import { createTranscript, addEntry, endTranscript, pruneHistory } from '../../core/transcript.js';
import { countWords } from '../../core/metrics.js';
import { variant } from '../../core/experiments.js';
import { createSpeechIn, vibrate, placeCall, setSpeakerphone } from '../../platform/speech.js';
import { playDtmf } from '../../platform/dtmf.js';

let S = null;

function startSession(app) {
  const p = app.route.params || {};
  const s = app.state.settings;
  const mode = p.mode === 'face' ? 'face' : 'call';
  S = {
    id: `s${Date.now()}`,
    mode,
    contact: p.contact || '',
    number: p.number || '',
    dial: p.dial || '',
    scenario: p.scenario || 'general',
    phase: mode === 'call' ? 'precall' : 'live',
    transcript: createTranscript({ mode, contact: p.contact || '', lang: s.lang }),
    turn: createTurnTaker({ yourTurnAfterMs: s.yourTurnAfterSec * 1000, holdAfterMs: s.holdAfterSec * 1000 }),
    compose: '',
    keystrokes: 0,
    composeStart: null,
    usedSuggestion: false,
    lastKeyAt: 0,
    menu: [],
    interim: '',
    captionsOn: s.captionsOn,
    captionState: 'off',
    captionNote: '',
    captionAction: null,
    speaking: false,
    startedAt: Date.now(),
    liveAt: mode === 'face' ? Date.now() : null,
    showKeypad: false,
    showKeyboard: app.cfg.layout === 'type',
    guidedStep: 0,
    asr: createSpeechIn(s.captionEngine),
    timers: [],
    warnedVoice: false,
  };
  if (app.demo) seedDemo(app);
}

// ------------------------------------------------------------------ render
export function render(app) {
  if (!S) startSession(app);
  const { t, cfg } = app;
  const title = S.contact || (S.mode === 'call' ? t('callWith') : t('faceToFace'));
  const hero = cfg.captions === 'hero';

  return `<div class="talk" data-layout="${cfg.layout}">
    <header class="talk-head" data-scan-group>
      <div class="talk-title"><h2>${esc(title)}</h2><div class="row nowrap"><span class="status" id="talk-status" role="status" aria-live="polite"></span><span class="muted" id="talk-timer">00:00</span></div></div>
      <button class="icon-btn ${S.captionsOn ? 'on' : ''}" id="talk-mic" data-scan data-action="talk-mic" aria-pressed="${S.captionsOn}" aria-label="${esc(t('captionsTitle'))}">${icon(S.captionsOn ? 'mic' : 'micOff')}</button>
      <button class="btn btn-danger" data-scan data-action="talk-end" aria-label="${esc(t('endCall'))}">${icon('phoneOff')} <span aria-hidden="true">${esc(t('endCall'))}</span></button>
    </header>
    <div class="turn-banner" id="talk-yourturn" hidden>${icon('spark')} ${esc(t('yourTurn'))}</div>
    <div class="talk-body ${hero ? 'hero' : ''}">
      <section class="stack" aria-label="${esc(t('captionsTitle'))}">
        ${S.phase === 'precall' ? precall(app) : ''}
        <div class="captions" id="talk-caps" aria-live="polite"></div>
        <div id="talk-ivr"></div>
      </section>
      <section class="stack" id="talk-input">${inputPanel(app)}</section>
    </div>
  </div>`;
}

function precall(app) {
  const { t, state, cfg } = app;
  const s = state.settings;
  const canDial = app.platform === 'android' || /Android|iPhone/i.test(navigator.userAgent);
  return `<div class="card precall" id="talk-precall">
    <h3>${esc(t('precallTitle'))}</h3>
    <div class="step-head"><span class="step-num">1</span><span>${esc(S.number ? t('precall1', { number: S.number }) : t('precall1NoNumber'))}</span></div>
    ${app.platform === 'android' ? '' : `<div class="step-head"><span class="step-num">2</span><span>${esc(t('precall2'))}</span></div>`}
    <div class="step-head"><span class="step-num">${app.platform === 'android' ? 2 : 3}</span><span>${esc(t('precall3'))}</span></div>
    ${app.platform === 'android' ? `<p class="hint">Captions during a phone call: Android does not let other apps hear the call. Turn on Live Caption (press a volume button, then the captions icon) if your phone has it, or open Voice-Free Calling on a second phone or computer next to this one. Your typed replies are still spoken here.</p>` : ''}
    <p class="muted">${esc(t('scriptCard'))}</p>
    <div class="script-card">${esc(openingScript(s.lang, s.name, cfg.opening))}</div>
    <div class="row" data-scan-group>
      ${canDial ? `<button class="btn btn-card grow" data-scan data-action="talk-dial">${icon('phone')} ${esc(t('callNow'))}</button>` : ''}
      <button class="btn btn-accent btn-xl grow" data-scan data-action="talk-answered">${icon('check')} ${esc(t('answered'))}</button>
      <button class="btn grow" data-scan data-action="talk-menu-call">${icon('hash')} IVR</button>
    </div>
  </div>`;
}

function inputPanel(app) {
  const { cfg } = app;
  if (cfg.guided) return guided(app);
  const parts = [];
  if (cfg.layout === 'symbols' && !S.showKeyboard) parts.push(symbolBoard(app));
  if (cfg.layout === 'captions') parts.push(quickRow(app));
  if (S.showKeyboard) parts.push(compose(app));
  if (cfg.layout === 'type') parts.push(quickRow(app));
  if (cfg.layout !== 'symbols' || S.showKeyboard) parts.push(phraseList(app));
  parts.push(tools(app));
  if (S.showKeypad) parts.push(keypad());
  return parts.join('');
}

function compose(app) {
  const { t } = app;
  return `<div class="compose" data-scan-group>
    <label class="sr-only" for="talk-text">${esc(t('typeHere'))}</label>
    <textarea id="talk-text" data-scan data-input="talk-compose" rows="2" placeholder="${esc(t('typeHere'))}" autocomplete="off" autocapitalize="sentences" spellcheck="true">${esc(S.compose)}</textarea>
    <div class="suggest" id="talk-suggest" aria-label="Suggestions"></div>
    <div class="row nowrap">
      <button class="btn btn-accent speak-btn" id="talk-speak" data-scan data-action="talk-speak">${icon('volume')} ${esc(t('speak'))}</button>
      <button class="icon-btn" data-scan data-action="talk-clear" aria-label="${esc(t('clear'))}">${icon('x')}</button>
    </div>
  </div>`;
}

function quickRow(app) {
  const lang = app.state.settings.lang;
  return `<div class="quick" data-scan-group>${corePhrases().map((p) => `
    <button class="btn ${p.id === 'g4' ? 'btn-accent' : p.id === 'g5' ? 'btn-card' : ''}" data-scan data-action="talk-phrase" data-id="${p.id}" title="${esc(pick(p.text, lang))}">
      <span aria-hidden="true">${p.icon}</span> ${esc(shortLabel(p, lang))}</button>`).join('')}</div>`;
}

const SHORT = {
  g2: { en: 'Slower', hi: 'धीरे' }, g3: { en: 'Repeat', hi: 'फिर से' }, g6: { en: 'Wait', hi: 'रुकिए' },
  g9: { en: "Don't understand", hi: 'समझ नहीं आया' }, g7: { en: 'Thank you', hi: 'धन्यवाद' },
};
function shortLabel(p, lang) {
  const full = pick(p.text, lang);
  if (lang === 'en' || lang === 'hi') return SHORT[p.id]?.[lang] || full.replace(/[.।]$/, '');
  return full.length > 22 ? full.slice(0, 20) + '…' : full.replace(/[.।]$/, '');
}

function scenarioPills(app) {
  const lang = app.state.settings.lang;
  return `<div class="scroll-x" role="tablist" data-scan-group>${scenarios(app.state.custom).map((s) => `
    <button class="pill" role="tab" data-scan data-action="talk-scenario" data-id="${s.id}" aria-selected="${S.scenario === s.id}"><span class="emoji">${s.icon}</span>${esc(pick(s.label, lang))}</button>`).join('')}</div>`;
}

function phraseList(app) {
  const lang = app.state.settings.lang;
  const sc = getScenario(S.scenario, app.state.custom) || scenarios(app.state.custom)[0];
  const list = sc.phrases.filter((p) => !(sc.id === 'general' && p.core && p.id !== 'g1'));
  return `${scenarioPills(app)}
    <div class="phrase-list" data-scan-group>${list.map((p) => `
      <div class="row nowrap">
        <button class="phrase grow" data-scan data-action="talk-phrase" data-id="${p.id}"><span class="emoji">${p.icon}</span><span class="txt">${esc(pick(p.text, lang))}</span></button>
        ${S.showKeyboard ? `<button class="icon-btn" data-action="talk-phrase-edit" data-id="${p.id}" aria-label="Edit before speaking">${icon('edit')}</button>` : ''}
      </div>`).join('')}</div>`;
}

function symbolBoard(app) {
  const { cfg } = app;
  const lang = app.state.settings.lang;
  const core = corePhrases().filter((p) => p.id !== 'g8');
  const sc = getScenario(S.scenario, app.state.custom);
  const extra = sc && sc.id !== 'general' ? sc.phrases : [];
  const tiles = [...core, ...extra].slice(0, Number.isFinite(cfg.maxChoices) ? cfg.maxChoices : 99);
  return `${scenarioPills(app)}
    <div class="tiles" style="--cols:${cfg.columns}" data-scan-group>${tiles.map((p) => `
      <button class="tile ${p.id === 'g4' ? 'yes' : p.id === 'g5' ? 'core' : ''}" data-scan data-action="talk-phrase" data-id="${p.id}">
        <span class="emoji" aria-hidden="true">${p.icon}</span><span>${esc(shortLabel(p, lang))}</span></button>`).join('')}</div>`;
}

function guided(app) {
  const { t, cfg } = app;
  const lang = app.state.settings.lang;
  const steps = [t('guidedStep1'), t('guidedStep2'), t('guidedStep3')];
  let tiles;
  if (S.guidedStep === 0) tiles = [findPhrase('g1')];
  else if (S.guidedStep === 1) {
    const sc = getScenario(S.scenario, app.state.custom);
    tiles = [findPhrase('g4'), findPhrase('g5'), findPhrase('g3'), findPhrase('g2'), ...(sc && sc.id !== 'general' ? sc.phrases : [findPhrase('g6'), findPhrase('g9')])].slice(0, cfg.maxChoices);
  } else tiles = [findPhrase('g7')];
  return `<div class="card stack">
      <div class="steps" aria-hidden="true">${steps.map((_, i) => `<i class="${i <= S.guidedStep ? 'on' : ''}"></i>`).join('')}</div>
      <div class="step-head"><span class="step-num">${S.guidedStep + 1}</span><h2>${esc(steps[S.guidedStep])}</h2></div>
    </div>
    ${S.guidedStep === 1 ? scenarioPills(app) : ''}
    <div class="tiles" style="--cols:${S.guidedStep === 1 ? cfg.columns : 1}" data-scan-group>${tiles.map((p) => `
      <button class="tile ${p.id === 'g4' ? 'yes' : p.id === 'g5' ? 'core' : ''}" data-scan data-action="talk-phrase" data-id="${p.id}">
        <span class="emoji" aria-hidden="true">${p.icon}</span><span>${esc(S.guidedStep === 1 ? shortLabel(p, lang) : pick(p.text, lang))}</span></button>`).join('')}</div>
    <div class="row nowrap" data-scan-group>
      ${S.guidedStep > 0 ? `<button class="btn grow" data-scan data-action="talk-guided" data-dir="-1">${icon('back')} ${esc(t('back'))}</button>` : ''}
      ${S.guidedStep < 2 ? `<button class="btn btn-card grow" data-scan data-action="talk-guided" data-dir="1">${esc(t('next'))} ${icon('arrow')}</button>`
        : `<button class="btn btn-danger grow" data-scan data-action="talk-end">${icon('phoneOff')} ${esc(t('endCall'))}</button>`}
    </div>`;
}

function tools(app) {
  const { t, cfg } = app;
  return `<div class="row" data-scan-group>
    <button class="btn grow" data-scan data-action="talk-intro">${icon('user')} ${esc(t('introduce'))}</button>
    <button class="btn grow ${S.showKeypad ? 'on' : ''}" data-scan data-action="talk-keypad">${icon('hash')} ${esc(t('keypad'))}</button>
    ${cfg.layout !== 'type' ? `<button class="btn grow ${S.showKeyboard ? 'on' : ''}" data-scan data-action="talk-keyboard">${icon(S.showKeyboard ? 'grid' : 'keyboard')} ${esc(S.showKeyboard && cfg.layout === 'symbols' ? t('symbols') : t('keyboard'))}</button>` : ''}
  </div>`;
}

function keypad() {
  return `<div class="keypad" data-scan-group>${['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']
    .map((d) => `<button data-scan data-action="talk-dtmf" data-d="${d}" aria-label="Key ${d}">${d}</button>`).join('')}</div>`;
}

// ------------------------------------------------------------------ targeted updates
function paintCaptions(app) {
  const el = $('#talk-caps');
  if (!el) return;
  const { t } = app;
  const rows = S.transcript.entries.map((e) => `<div class="bubble ${e.who}">${esc(e.text)}</div>`);
  if (S.interim) rows.push(`<div class="bubble them interim">${esc(S.interim)}</div>`);
  if (!rows.length) {
    const note = S.captionNote || (S.captionsOn ? t('captionsEmpty') : t('captionsOff'));
    rows.push(`<div class="cap-empty">${icon(S.captionsOn ? 'mic' : 'micOff')}<p>${esc(note)}</p>${S.captionAction === 'download' ? `<button class="btn btn-accent" data-action="talk-download-model">${icon('download')} ${esc(t('downloadModel', { size: S.captionSize || '40 MB' }))}</button>` : ''}</div>`);
  } else if (S.captionNote) {
    rows.push(`<div class="bubble system">${esc(S.captionNote)}</div>`);
  }
  el.innerHTML = rows.join('');
  el.scrollTop = el.scrollHeight;
}

function paintStatus(app) {
  const el = $('#talk-status');
  if (!el) return;
  const { t } = app;
  const phase = S.speaking ? 'speaking' : S.turn.state.phase;
  const label = { theirs: t('theirs'), yours: t('yourTurn'), speaking: t('speaking') }[phase]
    || (S.phase === 'precall' ? t('precallTitle') : S.captionsOn && S.captionState === 'listening' ? t('listening') : S.captionsOn ? t('idle') : t('paused'));
  el.dataset.turn = phase;
  el.textContent = label;
  const btn = $('#talk-speak');
  if (btn) btn.innerHTML = S.speaking ? `${icon('stop')} Stop` : `${icon('volume')} ${esc(t('speak'))}`;
}

function paintSuggest(app) {
  const el = $('#talk-suggest');
  if (!el) return;
  if (!app.cfg.prediction) { el.innerHTML = ''; return; }
  const style = variant(app.state.settings, 'suggestions');
  const { words, phrases } = app.predictor.suggest(S.compose, 4);
  const ph = style === 'phrases' ? phrases.slice(0, 2) : [];
  el.innerHTML = [
    ...ph.map((p) => `<button class="pill phrase" data-action="talk-suggest" data-phrase="${esc(p)}">${esc(p.length > 48 ? p.slice(0, 46) + '…' : p)}</button>`),
    ...words.map((w) => `<button class="pill" data-action="talk-suggest" data-word="${esc(w)}">${esc(w)}</button>`),
  ].join('');
}

function paintIvr(app) {
  const el = $('#talk-ivr');
  if (!el) return;
  if (!S.menu.length) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="ivr" data-scan-group><strong>${esc(app.t('ivrTitle'))}</strong>
    <div class="ivr-keys">${S.menu.map((o) => `<button class="ivr-key" data-scan data-action="talk-dtmf" data-d="${esc(o.digit)}"><b>${esc(o.digit)}</b><span>${esc(o.label)}</span></button>`).join('')}</div></div>`;
}

function paintTimer() {
  const el = $('#talk-timer');
  if (!el) return;
  const from = S.liveAt || S.startedAt;
  const s = Math.floor((Date.now() - from) / 1000);
  el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}${S.liveAt ? '' : ' · ' + (S.mode === 'call' ? 'not connected' : '')}`;
}

function repaintInput(app) {
  const el = $('#talk-input');
  if (el) el.innerHTML = inputPanel(app);
  bindCompose(app);
  paintSuggest(app);
  paintStatus(app);
  app.scanner.refresh();
}

// ------------------------------------------------------------------ lifecycle
export function mount(app) {
  paintCaptions(app);
  paintStatus(app);
  paintSuggest(app);
  paintIvr(app);
  paintTimer();
  bindCompose(app);
  if (S.timers.length) return;
  S.timers.push(setInterval(() => tick(app), 250));
  S.timers.push(setInterval(paintTimer, 1000));
  if (S.phase === 'live') goLive(app, { opening: false });
}

export function unmount(app) {
  if (!S) return;
  S.timers.forEach(clearInterval);
  S.asr.stop();
  app.out.stop();
  S = null;
}

function bindCompose(app) {
  const ta = $('#talk-text');
  if (!ta || ta.dataset.bound) return;
  ta.dataset.bound = '1';
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !app.scanner.enabled) {
      e.preventDefault();
      speakCompose(app);
    }
  });
}

function goLive(app, { opening = true } = {}) {
  S.phase = 'live';
  S.liveAt = S.liveAt || Date.now();
  app.log({ type: 'session_start', session: S.id, mode: S.mode, profiles: app.state.settings.profiles.join(',') });
  if (opening && app.state.settings.autoOpening) introduce(app);
  if (S.captionsOn) startCaptions(app);
}

async function startCaptions(app) {
  if (app.demo) return;
  const st = await S.asr.available(app.lang.bcp47);
  if (!S) return;
  if (!st.ok) {
    S.captionState = 'off';
    S.captionNote = `${app.t('noCaptions')} ${st.reason}`;
    S.captionAction = st.action || null;
    S.captionSize = st.size;
    paintCaptions(app);
    paintStatus(app);
    return;
  }
  S.captionNote = '';
  S.captionAction = null;
  S.asr.start(app.lang.bcp47, (text, isFinal) => onCaption(app, text, isFinal), (state, detail) => {
    if (!S) return;
    S.captionState = state;
    if (state === 'error' && detail) { S.captionNote = String(detail); paintCaptions(app); }
    paintStatus(app);
  });
  S.captionState = 'listening';
  paintCaptions(app);
  paintStatus(app);
}

function onCaption(app, text, isFinal) {
  if (!S) return;
  const now = Date.now();
  if (!S.turn.shouldCaption(now)) return; // echo guard: never caption our own voice
  const clean = String(text || '').trim();
  if (!clean) return;
  const before = S.turn.state.phase;
  S.turn.theirSpeech(now);
  if (isFinal) {
    S.interim = '';
    S.transcript = addEntry(S.transcript, { who: 'them', text: clean, at: now });
    app.log({ type: 'caption', session: S.id, chars: clean.length });
    const opts = parseIvr(clean);
    if (opts.length) {
      const had = S.menu.length;
      S.menu = mergeMenu(S.menu, opts);
      paintIvr(app);
      if (!had && app.cfg.vibrate) vibrate(120);
    }
  } else {
    S.interim = clean;
  }
  if (before !== 'theirs') hideBanner();
  paintCaptions(app);
  paintStatus(app);
}

function tick(app) {
  if (!S || S.phase !== 'live') return;
  const now = Date.now();
  const composing = S.compose.trim().length > 0 && now - S.lastKeyAt < 4000;
  for (const a of S.turn.tick(now, { composing })) {
    if (a.type === 'yourTurn') {
      if (S.interim) {
        S.transcript = addEntry(S.transcript, { who: 'them', text: S.interim, at: now });
        S.interim = '';
        paintCaptions(app);
      }
      if (app.cfg.visualAlerts) showBanner();
      if (app.cfg.vibrate) vibrate(250);
    }
    if (a.type === 'holdFiller' && app.state.settings.holdFiller && variant(app.state.settings, 'holdFiller') === 'on') {
      speak(app, fillerPhrase(app.state.settings.lang), { source: 'filler', filler: true });
    }
  }
  paintStatus(app);
}

let bannerTimer;
function showBanner() {
  const b = $('#talk-yourturn');
  if (!b) return;
  b.hidden = false;
  document.body.classList.remove('flash');
  void document.body.offsetWidth;
  document.body.classList.add('flash');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(hideBanner, 4000);
}
function hideBanner() {
  const b = $('#talk-yourturn');
  if (b) b.hidden = true;
  document.body.classList.remove('flash');
}

// ------------------------------------------------------------------ speaking
async function speak(app, text, { source = 'typed', keystrokes, composeMs, filler = false } = {}) {
  const clean = prepareSpeech(text);
  if (!clean || !S) return false;
  const s = app.state.settings;
  if (S.phase === 'precall' && !filler) goLive(app, { opening: false });
  hideBanner();
  S.transcript = addEntry(S.transcript, { who: 'me', text: clean, at: Date.now(), source });
  paintCaptions(app);
  const onNoVoice = () => {
    if (S && !S.warnedVoice) { S.warnedVoice = true; app.toast(app.t('noVoice')); }
  };
  S.speaking = true;
  let latency = null;
  let started = false;
  paintStatus(app);
  const markStart = () => {
    if (started || !S) return;
    started = true;
    latency = S.turn.speakingStart(Date.now(), { filler });
    paintStatus(app);
  };
  const ok = await app.out.speak(clean, { lang: app.lang.bcp47, voice: s.voiceURI, rate: s.rate, pitch: s.pitch, volume: s.volume, onstart: markStart, onNoVoice });
  if (!S) return ok;
  markStart();
  S.turn.speakingEnd(Date.now());
  S.speaking = false;
  paintStatus(app);
  app.log({ type: 'utterance', session: S.id, source, chars: clean.length, words: countWords(clean), keystrokes, composeMs, latencyMs: filler ? undefined : latency });
  if (source === 'typed' || source === 'suggestion') app.learn(clean);
  return ok;
}

function speakCompose(app) {
  if (S.speaking) { app.out.stop(); return; }
  const text = S.compose;
  if (!text.trim()) return;
  const composeMs = S.composeStart ? Date.now() - S.composeStart : undefined;
  speak(app, text, { source: S.usedSuggestion ? 'suggestion' : 'typed', keystrokes: S.keystrokes + 1, composeMs });
  S.compose = '';
  S.keystrokes = 0;
  S.composeStart = null;
  S.usedSuggestion = false;
  const ta = $('#talk-text');
  if (ta) { ta.value = ''; ta.focus(); }
  paintSuggest(app);
}

function introduce(app) {
  const s = app.state.settings;
  const kind = app.cfg.opening;
  const short = variant(s, 'opening') === 'short';
  const text = short ? openingScript(s.lang, s.name, kind).split(/(?<=[.।])\s+/)[0] + ' ' + pick(findPhrase('g2').text, s.lang) : openingScript(s.lang, s.name, kind);
  speak(app, text, { source: 'opening', filler: true });
}

// ------------------------------------------------------------------ end of call
export function requestEnd(app) {
  if (!S) return app.go('home');
  if (app.cfg.confirmEnd) {
    app.sheet(`<h2>${esc(app.t('endConfirm'))}</h2><div class="grid2" data-scan-group>
      <button class="btn btn-xl" data-scan data-action="sheet-close">${esc(app.t('cancel'))}</button>
      <button class="btn btn-danger btn-xl" data-scan data-action="talk-end-confirmed">${icon('phoneOff')} ${esc(app.t('endYes'))}</button></div>`);
  } else outcomeSheet(app);
}

function outcomeSheet(app) {
  const { t } = app;
  S.asr.stop();
  app.out.stop();
  if (S.phase !== 'live' || S.transcript.entries.length === 0) return finish(app, 'unknown');
  app.sheet(`<h2>${esc(t('howDidItGo'))}</h2><p class="hint">${esc(t('outcomeHint'))}</p>
    <div class="stack" data-scan-group>
      <button class="btn btn-accent btn-xl" data-scan data-action="talk-outcome" data-o="completed">✅ ${esc(t('outcomeCompleted'))}</button>
      <button class="btn btn-card btn-xl" data-scan data-action="talk-outcome" data-o="hung_up">📵 ${esc(t('outcomeHungUp'))}</button>
      <button class="btn btn-xl" data-scan data-action="talk-outcome" data-o="needed_help">🤝 ${esc(t('outcomeHelp'))}</button>
      <button class="btn btn-ghost" data-scan data-action="talk-outcome" data-o="unknown">${esc(t('skip'))}</button>
    </div>`, { label: t('howDidItGo') });
}

function finish(app, outcome) {
  app.closeSheet();
  if (S.phase === 'live') {
    const now = Date.now();
    const tr = endTranscript(S.transcript, { at: now, outcome });
    app.log({ type: 'session_end', session: S.id, mode: S.mode, outcome, durationMs: now - (S.liveAt || S.startedAt) });
    if (tr.entries.length && !app.demo) app.saveHistory(pruneHistory([tr, ...app.state.history]));
  }
  setSpeakerphone(false);
  app.go('home');
}

// ------------------------------------------------------------------ actions
export const actions = {
  'talk-end': (app) => requestEnd(app),
  'talk-end-confirmed': (app) => { app.closeSheet(); outcomeSheet(app); },
  'talk-outcome': (app, el) => finish(app, el.dataset.o),
  'talk-dial': (app) => {
    setSpeakerphone(true);
    if (!placeCall(S.dial || S.number)) app.toast(app.t('precall1NoNumber'));
  },
  'talk-answered': (app) => { goLive(app, { opening: true }); app.render(); },
  'talk-menu-call': (app) => { S.showKeypad = true; goLive(app, { opening: false }); app.render(); },
  'talk-mic': (app) => {
    S.captionsOn = !S.captionsOn;
    if (S.captionsOn && S.phase === 'live') startCaptions(app);
    if (!S.captionsOn) { S.asr.stop(); S.captionState = 'off'; S.interim = ''; }
    const b = $('#talk-mic');
    if (b) { b.classList.toggle('on', S.captionsOn); b.setAttribute('aria-pressed', S.captionsOn); b.innerHTML = icon(S.captionsOn ? 'mic' : 'micOff'); }
    paintCaptions(app);
    paintStatus(app);
  },
  'talk-speak': (app) => speakCompose(app),
  'talk-clear': (app) => {
    S.compose = '';
    S.keystrokes = 0;
    S.composeStart = null;
    const ta = $('#talk-text');
    if (ta) { ta.value = ''; ta.focus(); }
    paintSuggest(app);
  },
  'talk-suggest': (app, el) => {
    S.keystrokes += 1;
    S.usedSuggestion = true;
    S.composeStart = S.composeStart || Date.now();
    S.compose = el.dataset.phrase ? el.dataset.phrase + ' ' : applyWord(S.compose, el.dataset.word);
    const ta = $('#talk-text');
    if (ta) { ta.value = S.compose; ta.focus(); ta.setSelectionRange(S.compose.length, S.compose.length); }
    paintSuggest(app);
  },
  'talk-phrase': (app, el) => {
    const p = findPhrase(el.dataset.id, app.state.custom);
    if (!p) return;
    const text = pick(p.text, app.state.settings.lang);
    if (p.stem) return actions['talk-phrase-edit'](app, el);
    if (p.id === 'g3') app.log({ type: 'repeat_request', session: S.id });
    speak(app, text, { source: app.cfg.layout === 'symbols' ? 'symbol' : 'phrase', keystrokes: 1, composeMs: 0 });
    if (app.cfg.guided && S.guidedStep === 0) { S.guidedStep = 1; repaintInput(app); }
  },
  'talk-phrase-edit': (app, el) => {
    const p = findPhrase(el.dataset.id, app.state.custom);
    if (!p) return;
    if (!S.showKeyboard) { S.showKeyboard = true; repaintInput(app); }
    S.compose = pick(p.text, app.state.settings.lang) + ' ';
    S.keystrokes += 1;
    S.usedSuggestion = true;
    S.composeStart = S.composeStart || Date.now();
    const ta = $('#talk-text');
    if (ta) { ta.value = S.compose; ta.focus(); ta.setSelectionRange(S.compose.length, S.compose.length); }
    paintSuggest(app);
  },
  'talk-scenario': (app, el) => { S.scenario = el.dataset.id; repaintInput(app); },
  'talk-intro': (app) => introduce(app),
  'talk-keypad': (app) => { S.showKeypad = !S.showKeypad; repaintInput(app); },
  'talk-keyboard': (app) => { S.showKeyboard = !S.showKeyboard; repaintInput(app); if (S.showKeyboard) $('#talk-text')?.focus(); },
  'talk-guided': (app, el) => { S.guidedStep = Math.max(0, Math.min(2, S.guidedStep + Number(el.dataset.dir))); repaintInput(app); },
  'talk-dtmf': (app, el) => {
    const d = el.dataset.d;
    playDtmf(d);
    app.log({ type: 'ivr_press', session: S.id, digit: d });
    app.toast(app.t('ivrPressed', { digit: d }));
  },
  'talk-download-model': async (app) => {
    const api = window.vfcDesktop?.asr;
    if (!api) return;
    const off = api.onProgress((p) => { S && (S.captionNote = app.t('downloading', { p: Math.round(p * 100) }), S.captionAction = null, paintCaptions(app)); });
    try {
      await api.download(app.lang.bcp47);
      off?.();
      if (S) startCaptions(app);
    } catch (err) {
      off?.();
      if (S) { S.captionNote = String(err?.message || err); paintCaptions(app); }
    }
  },
};

export const inputs = {
  'talk-compose': (app, el, e) => {
    if (!S) return;
    S.compose = el.value;
    S.lastKeyAt = Date.now();
    S.composeStart = S.composeStart || Date.now();
    if (e.inputType !== 'insertReplacementText') S.keystrokes += 1;
    S.turn.composeActivity(Date.now());
    paintSuggest(app);
  },
};

// ------------------------------------------------------------------ demo (screenshots only)
function seedDemo(app) {
  const lang = app.state.settings.lang;
  const at = Date.now() - 60000;
  S.contact = S.contact || 'SBI helpline';
  S.phase = 'live';
  S.liveAt = at;
  S.scenario = 'bank';
  const lines = lang === 'hi'
    ? [['them', 'नमस्ते, एसबीआई ग्राहक सेवा में आपका स्वागत है। मैं आपकी क्या मदद कर सकती हूँ?'], ['me', pick(findPhrase('g1').text, lang)], ['them', 'जी ज़रूर, आराम से लिखिए। आपको किस चीज़ में मदद चाहिए?'], ['me', pick(findPhrase('b2').text, lang)], ['them', 'कार्ड के आख़िरी चार अंक बताइए।']]
    : [['them', 'Welcome to SBI customer care. For account balance press 1, to block your card press 2, for other queries press 9.'], ['them', 'Hello, this is Priya. How may I help you?'], ['me', pick(findPhrase('g1').text, lang)], ['them', 'Sure, take your time. What do you need help with?'], ['me', pick(findPhrase('b2').text, lang)], ['them', 'Okay. Please tell me the last four digits of the card.']];
  lines.forEach(([who, text], i) => { S.transcript = addEntry(S.transcript, { who, text, at: at + i * 9000 }); });
  S.menu = parseIvr(lines[0][1]);
  S.turn.theirSpeech(Date.now() - 5000);
  S.turn.tick(Date.now());
  S.compose = lang === 'hi' ? 'कार्ड के आख़िरी अंक ' : 'The last four digits are ';
}
