// The conversation screen: the one job this product must do flawlessly.
//
// One fixed screen, nothing important below the fold:
//   turn card   whose turn it is, in colour, words and the Lens (them = stripes, you = halftone)
//   captions    the newest thing they said is the biggest thing on screen
//   dock        quick replies, composer, and a tray for phrases, pictures or keys
// The dock changes with the person's profile: typing, pictures, captions-first, or guided steps.
import { icon, PHRASE_ICON, TOPIC_ICON } from '../icons.js';
import { esc, $, isIndic, lens } from '../dom.js';
import { label } from '../labels.js';
import { corePhrases, pick, openingScript, fillerPhrase, prepareSpeech, speakable, findPhrase } from '../../core/phrases.js';
import { applyWord } from '../../core/predict.js';
import { parseIvr, mergeMenu } from '../../core/ivr.js';
import { asksForSecret } from '../../core/safety.js';
import { createTurnTaker } from '../../core/turn.js';
import { createTranscript, addEntry, endTranscript, pruneHistory } from '../../core/transcript.js';
import { countWords } from '../../core/metrics.js';
import { variant } from '../../core/experiments.js';
import { dialString } from '../../core/settings.js';
import { createSpeechIn, vibrate, placeCall, setSpeakerphone, keepAwake, isPhone } from '../../platform/speech.js';
import { playDtmf } from '../../platform/dtmf.js';

let S = null;

const layoutOf = (cfg) => (cfg.guided ? 'guided' : cfg.layout);
/** Is the call on this very phone? Then no app may listen to it, so captions start off. */
const onThisPhone = (app) => S.mode === 'call' && isPhone() && (app.state.settings.callDevice || 'this') === 'this';

function startSession(app) {
  const p = app.route.params || {};
  const s = app.state.settings;
  const layout = layoutOf(app.cfg);
  const mode = p.mode === 'face' ? 'face' : 'call';
  S = {
    id: `s${Date.now()}`,
    mode,
    contact: p.contact || '',
    number: p.number || '',
    typed: '', // a number typed on the pre-call screen
    menuKeys: p.menuKeys || '',
    topic: p.scenario || 'general',
    phase: mode === 'call' ? 'precall' : 'live',
    transcript: createTranscript({ mode, contact: p.contact || '', lang: s.lang }),
    turn: createTurnTaker({ yourTurnAfterMs: s.yourTurnAfterSec * 1000, holdAfterMs: s.holdAfterSec * 1000 }),
    compose: '', keystrokes: 0, composeStart: null, usedSuggestion: false,
    menu: [], guard: false, interim: '',
    captionsOn: s.captionsOn, listening: false, note: '', noteAction: null,
    current: null, queue: Promise.resolve(), epoch: 0, spokenText: '',
    startedAt: Date.now(), liveAt: null, logged: false,
    tray: layout === 'symbols' ? 'pictures' : layout === 'guided' ? 'guide' : window.innerWidth >= 980 ? 'phrases' : null,
    keyboard: layout === 'type',
    step: 0,
    held: false,
    asr: createSpeechIn(s.captionEngine),
    timers: [], warned: false, menuAge: 0,
  };
  if (app.demo) seedDemo(app);
}

// ================================================================ render
export function render(app) {
  if (!S) startSession(app);
  if (S.phase === 'precall') return precall(app);
  const { t, cfg } = app;
  return `<main class="talk" id="talk" data-layout="${layoutOf(cfg)}" data-turn="idle">
    <header class="t-head" data-scan-group>
      <div class="grow"><h2>${esc(title(app))}</h2><span class="timer" id="t-timer" role="timer">00:00</span></div>
      <button class="round ${S.captionsOn ? 'on' : ''}" id="t-mic" data-scan data-action="t-mic" aria-pressed="${S.captionsOn}" aria-label="${esc(t('captionsTitle'))}">${icon(S.captionsOn ? 'captions' : 'captionsOff')}</button>
      <button class="btn danger" data-scan data-action="t-end">${icon('phoneOff')}${esc(t('endCall'))}</button>
    </header>
    <section class="stage" aria-label="${esc(t('captionsTitle'))}">
      <div class="turn">${lens('hold')}<div class="grow"><h3 id="t-turn" role="status"></h3><p id="t-sub"></p></div></div>
      <div class="caps-wrap"><div class="caps" id="t-caps" tabindex="0" role="log" aria-live="off" aria-label="${esc(t('transcript'))}"></div>
        <button class="btn card newest" id="t-newest" data-action="t-newest" hidden>${icon('down')}${esc(t('newest'))}</button></div>
      <div class="alerts" id="t-alerts"></div>
      <div class="sr-only" id="t-live" aria-live="polite"></div>
    </section>
    <section class="dock" id="t-dock" aria-label="${esc(t('yourReplies'))}">${dock(app)}</section>
  </main>`;
}

const title = (app) => S.contact || S.number || S.typed || (S.mode === 'call' ? app.t('callWith') : app.t('faceToFace'));

function precall(app) {
  const { t, state, cfg } = app;
  const s = state.settings;
  const phone = isPhone();
  const here = onThisPhone(app);
  const who = S.number ? `<strong>${esc(S.number)}</strong>` : esc(t('theNumber'));
  const steps = here ? [t('stepCall'), t('stepReturn'), t('stepAnswered')]
    : [t('stepDialOther', { number: '\u0000' }), t('stepNear'), t('stepAnswered')];
  return `<main class="talk pre" id="talk" data-turn="idle">
    <header class="t-head" data-scan-group>
      <button class="round" data-scan data-action="t-cancel" aria-label="${esc(t('back'))}">${icon('back')}</button>
      <h2 class="grow">${esc(S.contact || t('startCall'))}</h2>
    </header>
    <div class="body">
      ${phone ? `<section class="panel graphite" data-scan-group><h3>${esc(t('whereCall'))}</h3>
        <div class="seg" role="radiogroup" aria-label="${esc(t('whereCall'))}">
          <button role="radio" data-scan data-action="t-device" data-v="this" aria-checked="${here}">${icon('mobile')}${esc(t('thisPhone'))}</button>
          <button role="radio" data-scan data-action="t-device" data-v="other" aria-checked="${!here}">${icon('phoneCall')}${esc(t('otherPhone'))}</button>
        </div>
        <p class="hint">${esc(here ? t('thisPhoneNote') : t('otherPhoneNote'))}</p></section>` : ''}
      <section class="panel lime on-lime">
        ${S.number ? `<div class="row spread wrap"><span class="dialno">${esc(S.number)}</span>${here ? `<button class="btn black" data-scan data-action="t-dial">${icon('phone')}${esc(t('callNow'))}</button>` : ''}</div>`
          : `<label class="field" for="t-num">${esc(t('number'))}</label>
             <div class="row"><input class="grow" type="tel" id="t-num" data-scan data-input="t-num" inputmode="tel" maxlength="20" value="${esc(S.typed)}" placeholder="1800 123 4567" style="background:#fff;color:#000">${here ? `<button class="round" style="background:#000;color:#fff" data-scan data-action="t-dial" aria-label="${esc(t('callNow'))}">${icon('phone')}</button>` : ''}</div>`}
      </section>
      <section class="panel graphite"><ol class="how">${steps.map((x) => `<li><span>${esc(x).replace('\u0000', who)}</span></li>`).join('')}</ol></section>
      <section class="panel white">
        <div class="row spread"><h3>${esc(t('scriptCard'))}</h3><button class="round" style="background:var(--accent);color:#000" data-scan data-action="t-preview" aria-label="${esc(t('testVoice'))}">${icon('volume')}</button></div>
        <p style="font-size:calc(19px*var(--fs));font-weight:500">${esc(openingScript(s.lang, s.name, cfg.opening))}</p>
      </section>
      <div class="sticky-cta stack tight" data-scan-group>
        <button class="btn lime xl block" data-scan data-action="t-answered">${icon('check')}${esc(t('answered'))}</button>
        <button class="btn block" data-scan data-action="t-menu-call">${icon('hash')}${esc(t('itsAMenu'))}</button>
      </div>
    </div>
  </main>`;
}

// ---------------------------------------------------------------- dock
function dock(app) {
  const layout = layoutOf(app.cfg);
  const parts = [];
  if (S.tray) parts.push(tray(app));
  if (layout === 'type' || layout === 'captions' || S.keyboard) parts.push(`<div class="chips" id="t-chips" data-scan-group></div>`);
  if (S.keyboard) parts.push(composer(app));
  parts.push(tools(app, layout));
  return parts.join('');
}

function composer(app) {
  const { t } = app;
  return `<div class="composer" data-scan-group>
    <textarea id="t-text" data-scan data-input="t-compose" rows="1" aria-label="${esc(t('typeHere'))}" placeholder="${esc(t('typeHere'))}" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" maxlength="600">${esc(S.compose)}</textarea>
    <button class="speak" id="t-speak" data-scan data-action="t-speak" data-mode="idle"></button>
  </div>`;
}

function tools(app, layout) {
  const { t } = app;
  const b = (id, ic, text, on) => `<button data-scan data-action="t-tool" data-id="${id}" ${on === undefined ? '' : `aria-pressed="${on}"`}>${icon(ic)}<span>${esc(text)}</span></button>`;
  const items = [];
  if (layout === 'symbols') items.push(b('pictures', 'picture', t('symbols'), S.tray === 'pictures'), b('keyboard', 'keyboard', t('keyboard'), S.keyboard));
  else if (layout === 'guided') items.push(b('guide', 'number', t('stepsTab'), S.tray === 'guide'), b('keyboard', 'keyboard', t('keyboard'), S.keyboard));
  else {
    if (layout === 'captions') items.push(b('keyboard', 'keyboard', t('keyboard'), S.keyboard));
    items.push(b('phrases', 'book', t('navPhrases'), S.tray === 'phrases'), b('pictures', 'picture', t('symbols'), S.tray === 'pictures'));
  }
  items.push(b('keys', 'hash', t('keypad'), S.tray === 'keys'), b('again', 'again', t('again')));
  return `<div class="tools" data-scan-group>${items.join('')}</div>`;
}

function tray(app) {
  if (S.tray === 'keys') return `<div class="tray bare">${keypad(app)}</div>`;
  if (S.tray === 'guide') return `<div class="tray guide">${guide(app)}</div>`;
  const lang = app.state.settings.lang;
  const topics = app.topics();
  const topic = topics.find((x) => x.id === S.topic) || topics[0];
  const pills = `<div class="chips" role="tablist" data-scan-group>${topics.map((x) => `<button class="chip" role="tab" data-scan data-action="t-topic" data-id="${x.id}" aria-selected="${x.id === topic.id}">${icon(TOPIC_ICON[x.id] || 'star')}${esc(pick(x.label, lang))}</button>`).join('')}</div>`;
  if (S.tray === 'pictures') {
    // Yes and No always come first, wherever the person is.
    const yesNo = [findPhrase('g4'), findPhrase('g5')];
    const rest = [...topic.phrases, ...(topic.id === 'general' ? [] : corePhrases())].filter((p) => !yesNo.includes(p));
    const list = [...yesNo, ...rest];
    return `<div class="tray">${pills}<div class="scroll">${tiles(app, list, app.cfg.columns)}</div></div>`;
  }
  return `<div class="tray">${pills}<div class="scroll" data-scan-group>${topic.phrases.map((p) => `<div class="say-row">
      <button class="say" data-scan data-action="t-phrase" data-id="${p.id}"><span class="ic">${icon(PHRASE_ICON[p.id] || 'star')}</span><span>${esc(pick(p.text, lang))}</span></button>
      <button class="round" data-action="t-phrase-edit" data-id="${p.id}" aria-label="${esc(app.t('editFirst'))}">${icon('edit')}</button></div>`).join('')}</div></div>`;
}

function tiles(app, list, cols) {
  const lang = app.state.settings.lang;
  return `<div class="tiles" style="--cols:${cols}" data-scan-group>${list.map((p) => `<button class="tile ${p.id === 'g4' ? 'yes' : p.id === 'g5' ? 'no' : ''}" data-scan data-action="t-phrase" data-id="${p.id}">
    <span class="pic" aria-hidden="true">${p.icon}</span><span>${esc(label(p, lang))}</span></button>`).join('')}</div>`;
}

function keypad(app) {
  return `<div class="pad" data-scan-group>${['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']
    .map((d) => `<button data-scan data-action="t-key" data-d="${d}" aria-label="${esc(app.t('keyLabel', { d }))}">${d}</button>`).join('')}</div>`;
}

function guide(app) {
  const { t, cfg } = app;
  const names = [t('guidedStep1'), t('guidedStep2'), t('guidedStep3')];
  const topic = app.topics().find((x) => x.id === S.topic);
  const p = (id) => findPhrase(id);
  const sets = [[p('g1')], [p('g4'), p('g5'), p('g3'), ...(topic && topic.id !== 'general' ? topic.phrases : [p('g2'), p('g9'), p('g6')])].slice(0, cfg.maxChoices), [p('g7')]];
  return `<div class="guide-head"><b>${S.step + 1}</b><h3 class="grow">${esc(names[S.step])}</h3><span class="steps" aria-hidden="true">${names.map((_, i) => `<i class="${i <= S.step ? 'on' : ''}"></i>`).join('')}</span></div>
    <div class="scroll">${tiles(app, sets[S.step], S.step === 1 ? cfg.columns : 1)}</div>
      <div class="row" data-scan-group>
        ${S.step > 0 ? `<button class="btn grow" data-scan data-action="t-step" data-dir="-1">${icon('back')}${esc(t('back'))}</button>` : ''}
        ${S.step < 2 ? `<button class="btn card grow" data-scan data-action="t-step" data-dir="1">${esc(t('next'))}${icon('next')}</button>` : `<button class="btn danger grow" data-scan data-action="t-end">${icon('phoneOff')}${esc(t('endCall'))}</button>`}
      </div>`;
}

// ================================================================ targeted updates
function paintCaptions(app, { force = false } = {}) {
  const el = $('#t-caps');
  if (!el) return;
  const list = S.transcript.entries;
  const stick = force || el.scrollHeight - el.scrollTop - el.clientHeight < 90;
  const lastThem = S.interim ? -1 : list.findLastIndex((e) => e.who === 'them');
  const line = (e, i) => {
    if (e.who === 'them') return `<p class="said them ${i === lastThem ? 'now' : ''} ${isIndic(e.text) ? 'indic' : ''}">${esc(e.text)}</p>`;
    if (e.who === 'system') return `<p class="said note">${esc(e.text)}</p>`;
    const auto = e.source === 'filler' || e.source === 'opening';
    return `<button class="said me ${auto ? 'auto' : ''}" data-action="t-resay" data-i="${i}" aria-label="${esc(app.t('sayAgainLabel', { text: e.text }))}">${esc(e.text)}</button>`;
  };
  let html = list.map(line).join('');
  if (S.interim) html += `<p class="said them now live ${isIndic(S.interim) ? 'indic' : ''}">${esc(S.interim)}</p>`;
  if (!html || (S.note && !list.length)) {
    html = `<div class="empty">${icon(S.captionsOn && !S.note ? 'captions' : 'captionsOff')}<p>${esc(S.note || (S.captionsOn ? `${app.t('captionsEmpty')} ${app.t('captionsCheck')}` : app.t('captionsOff')))}</p>
      ${S.noteAction === 'download' ? `<button class="btn lime" data-action="t-download">${icon('download')}${esc(app.t('downloadModel', { size: S.modelSize || '40 MB' }))}</button>` : ''}</div>${html}`;
  } else if (S.note) html += `<p class="said note">${esc(S.note)}</p>`;
  el.innerHTML = html;
  if (stick) el.scrollTop = el.scrollHeight;
  $('#t-newest').hidden = stick;
}

function paintTurn(app) {
  const root = $('#talk');
  const h = $('#t-turn');
  if (!root || !h) return;
  const { t } = app;
  const now = Date.now();
  const st = S.turn.state;
  const phase = S.demoTurn || (S.current ? 'speaking' : st.phase === 'speaking' ? 'idle' : st.phase);
  const hears = S.captionsOn && S.listening;
  let head = hears ? t('listening') : t('readyTitle');
  let sub = hears ? t('subListening') : t('subReady');
  let hold = 0;
  if (phase === 'theirs') { head = t('theirs'); sub = t('subTheirs'); }
  if (phase === 'speaking') { head = t('speaking'); sub = S.spokenText.length > 64 ? `${S.spokenText.slice(0, 62)}…` : S.spokenText; }
  if (phase === 'yours') {
    head = t('yourTurn');
    sub = S.held ? t('subHeld') : t('subYours');
    const left = S.turn.options.holdAfterMs - (now - (st.yourTurnSince ?? now));
    if (holdOn(app) && S.compose.trim() && !S.held && left > 0) {
      hold = 1 - left / S.turn.options.holdAfterMs;
      sub = t('subHoldIn', { n: Math.ceil(left / 1000) });
    }
  }
  root.dataset.turn = phase;
  root.style.setProperty('--hold', hold.toFixed(3));
  // Only touch the text when it changes, so screen readers announce each turn once.
  if (h.textContent !== head) h.textContent = head;
  const p = $('#t-sub');
  if (p.textContent !== sub) p.textContent = sub;
  const btn = $('#t-speak');
  if (btn) {
    const mode = S.current && !S.current.filler ? 'stop' : S.compose.trim() ? 'go' : 'idle';
    if (btn.dataset.mode !== mode || !btn.innerHTML) {
      btn.dataset.mode = mode;
      btn.innerHTML = mode === 'stop' ? `${icon('stop')}${esc(t('stop'))}` : `${icon('volume')}${esc(t('speak'))}`;
    }
  }
}

function paintChips(app) {
  const el = $('#t-chips');
  if (!el) return;
  const lang = app.state.settings.lang;
  if (S.compose.trim() && app.cfg.prediction) {
    const whole = variant(app.state.settings, 'suggestions') === 'phrases';
    const { words, phrases } = app.predictor.suggest(S.compose, 5);
    const html = [...(whole ? phrases.slice(0, 2) : []).map((p) => `<button class="chip whole" data-action="t-suggest" data-phrase="${esc(p)}">${esc(p.length > 40 ? `${p.slice(0, 38)}…` : p)}</button>`),
      ...words.map((w) => `<button class="chip line" data-action="t-suggest" data-word="${esc(w)}">${esc(w)}</button>`)].join('');
    if (html) { el.innerHTML = html; el.scrollLeft = 0; return; }
  }
  // The calm layout shows only what fits without swiping; the rest are one tap away in Phrases.
  const order = app.cfg.calm ? ['g4', 'g5', 'g10', 'g3', ...(app.cfg.fontScale > 1.2 ? [] : ['g6'])] : ['g4', 'g5', 'g10', 'g3', 'g2', 'g9', 'g6', 'g11', 'g7'];
  el.innerHTML = order.map((id) => findPhrase(id)).map((p) => `<button class="chip ${p.id === 'g4' ? 'yes' : p.id === 'g5' ? 'no' : ''}" data-scan data-action="t-phrase" data-id="${p.id}" title="${esc(pick(p.text, lang))}">${icon(PHRASE_ICON[p.id])}${esc(label(p, lang))}</button>`).join('');
}

function paintAlerts(app) {
  const el = $('#t-alerts');
  if (!el) return;
  const { t } = app;
  el.innerHTML = `${S.guard ? `<div class="guard" role="alert" data-scan-group><div class="row">${icon('alert')}<strong class="grow">${esc(t('guardTitle'))}</strong><button class="x" data-scan data-action="t-guard-x" aria-label="${esc(t('close'))}">${icon('x')}</button></div>
      <p>${esc(t('guardBody'))}</p><button class="btn black" data-scan data-action="t-phrase" data-id="b5">${icon('lock')}${esc(t('guardSay'))}</button></div>` : ''}
    ${S.menu.length && !S.guard ? `<div class="ivr"><div class="row spread"><span>${esc(t('ivrTitle'))}</span><button class="x" data-action="t-menu-x" aria-label="${esc(t('close'))}">${icon('x')}</button></div>
      <div class="keys" data-scan-group>${S.menu.map((o) => `<button class="key" data-scan data-action="t-key" data-d="${esc(o.digit)}"><b>${esc(o.digit)}</b><span>${esc(o.label)}</span></button>`).join('')}</div></div>` : ''}`.trim();
}

function paintTimer() {
  const el = $('#t-timer');
  if (!el) return;
  const s = Math.max(0, Math.floor((Date.now() - (S.liveAt || Date.now())) / 1000));
  el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function repaintDock(app) {
  const el = $('#t-dock');
  if (!el) return;
  const chips = [...el.querySelectorAll('.tray .chips')].map((c) => c.scrollLeft)[0] || 0;
  el.innerHTML = dock(app);
  const c = el.querySelector('.tray .chips');
  if (c) c.scrollLeft = chips;
  bindCompose(app);
  paintChips(app);
  paintTurn(app);
  paintCaptions(app, { force: true });
  app.scanner.refresh();
}

// ================================================================ lifecycle
export function mount(app) {
  if (S.phase !== 'live') return;
  bindCompose(app);
  paintCaptions(app, { force: true });
  paintAlerts(app);
  paintChips(app);
  paintTimer();
  if (!S.logged) goLive(app);
  paintTurn(app);
  // When a warning, a menu or the keyboard takes space, the newest words stay in view.
  new ResizeObserver(() => { const c = $('#t-caps'); if (c && $('#t-newest').hidden) c.scrollTop = c.scrollHeight; }).observe($('#t-caps'));
  $('#t-caps').addEventListener('scroll', (e) => {
    const c = e.currentTarget;
    if (c.scrollHeight - c.scrollTop - c.clientHeight < 60) $('#t-newest').hidden = true;
  }, { passive: true });
  // Any touch in the dock counts as working on a reply, so picture users get the "please wait" message too.
  $('#t-dock').addEventListener('pointerdown', () => S?.turn.composeActivity(Date.now()));
  if (!S.timers.length) {
    S.timers.push(setInterval(() => tick(app), 250), setInterval(paintTimer, 1000));
  }
}

export function unmount(app) {
  if (!S) return;
  S.timers.forEach(clearInterval);
  S.epoch++;
  S.asr.stop();
  app.out.stop();
  keepAwake(false);
  S = null;
}

function bindCompose(app) {
  const ta = $('#t-text');
  if (!ta) return;
  grow(ta);
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !app.scanner.enabled) {
      e.preventDefault();
      if (!S.current || S.current.filler) speakCompose(app);
    }
  });
}

// field-sizing does this natively where supported; older WebViews need the measurement
function grow(ta) {
  if (CSS.supports?.('field-sizing', 'content')) return;
  ta.style.height = 'auto';
  ta.style.height = `${Math.min(ta.scrollHeight, window.innerHeight * 0.3)}px`;
}

function goLive(app) {
  S.logged = true;
  S.liveAt = S.liveAt || Date.now();
  keepAwake(true);
  app.log({ type: 'session_start', session: S.id, mode: S.mode, profiles: app.state.settings.profiles.join(',') });
  if (app.demo) return;
  if (onThisPhone(app)) { S.captionsOn = false; syncMic(); S.note = app.t('thisPhoneCaptions'); paintCaptions(app); }
  if (S.captionsOn) startCaptions(app);
  if (S.speakOpening && app.state.settings.autoOpening) introduce(app);
}

async function startCaptions(app) {
  if (app.demo) return;
  const mine = S;
  const st = await S.asr.available(app.lang.bcp47);
  if (S !== mine || !S.captionsOn) return;
  if (!st.ok) {
    Object.assign(S, { listening: false, note: st.reason, noteAction: st.action || null, modelSize: st.size });
    paintCaptions(app);
    paintTurn(app);
    return;
  }
  S.note = '';
  S.noteAction = null;
  S.asr.start(app.lang.bcp47, (text, isFinal) => onCaption(app, text, isFinal), (state, detail) => {
    if (S !== mine) return;
    S.listening = state === 'listening' || (state !== 'stopped' && S.listening);
    if (state === 'error' && detail) { S.note = String(detail); S.listening = false; }
    else if (state === 'listening') S.note = '';
    paintCaptions(app);
    paintTurn(app);
  });
}

export function onCaption(app, text, isFinal) {
  if (!S) return;
  const now = Date.now();
  if (S.current || !S.turn.shouldCaption(now)) return; // echo guard: never caption our own voice
  const clean = String(text || '').trim();
  if (!clean) return;
  S.listening = true;
  S.held = false;
  S.turn.theirSpeech(now);
  if (isFinal) commitCaption(app, clean, now);
  else S.interim = clean;
  $('#talk')?.classList.remove('alerting');
  paintCaptions(app);
  paintTurn(app);
}

function commitCaption(app, text, now) {
  S.interim = '';
  S.transcript = addEntry(S.transcript, { who: 'them', text, at: now });
  const live = $('#t-live');
  if (live) live.textContent = text;
  app.log({ type: 'caption', session: S.id, chars: text.length });
  const opts = parseIvr(text);
  if (opts.length) {
    if (!S.menu.length && app.cfg.vibrate) vibrate(120);
    S.menu = mergeMenu(S.menu, opts);
    S.menuAge = 0;
  } else if (S.menu.length && ++S.menuAge >= 2) S.menu = []; // a person is talking now; get the menu out of the way
  if (S.topic !== 'delivery' && asksForSecret(text)) {
    S.guard = true;
    if (app.cfg.vibrate) vibrate(400);
  }
  paintAlerts(app);
}

const holdOn = (app) => app.state.settings.holdFiller && variant(app.state.settings, 'holdFiller') === 'on';

function tick(app) {
  if (!S || S.phase !== 'live' || S.demoTurn) return;
  const now = Date.now();
  const composing = S.compose.trim().length > 0;
  for (const a of S.turn.tick(now, { composing, blindSince: S.captionsOn && S.listening ? null : S.composeStart })) {
    if (a.type === 'yourTurn') {
      if (S.interim) { commitCaption(app, S.interim, now); paintCaptions(app); }
      if (app.cfg.visualAlerts) {
        const r = $('#talk');
        r.classList.remove('alerting');
        void r.offsetWidth;
        r.classList.add('alerting');
        setTimeout(() => r.classList.remove('alerting'), 1800);
      }
      if (app.cfg.vibrate) vibrate(250);
    }
    if (a.type === 'holdFiller' && holdOn(app)) {
      S.held = true;
      speak(app, fillerPhrase(app.state.settings.lang), { source: 'filler', filler: true });
    }
  }
  paintTurn(app);
}

// ================================================================ speaking
/**
 * Say something. Replies queue behind each other so a second tap never cuts off the first;
 * a real reply does interrupt an automatic "please wait".
 */
function speak(app, text, { source = 'typed', keystrokes, composeMs, filler = false } = {}) {
  const clean = prepareSpeech(text);
  if (!clean || !S) return;
  const isAuto = filler && source === 'filler';
  if (isAuto && S.current) return;
  if (S.current?.source === 'filler' && !filler) app.out.stop();
  S.transcript = addEntry(S.transcript, { who: 'me', text: clean, at: Date.now(), source });
  S.held = isAuto;
  $('#talk')?.classList.remove('alerting');
  paintCaptions(app, { force: true });
  const mine = S;
  const epoch = S.epoch;
  S.queue = S.queue.then(async () => {
    if (S !== mine || S.epoch !== epoch) return;
    const s = app.state.settings;
    S.current = { source, filler };
    S.spokenText = clean;
    let latency = null;
    let started = false;
    const onstart = () => {
      if (started || S !== mine) return;
      started = true;
      latency = S.turn.speakingStart(Date.now(), { filler });
    };
    paintTurn(app);
    if (app.demo) { onstart(); } else {
      await app.out.speak(speakable(clean), {
        lang: app.lang.bcp47, voice: s.voiceURI, rate: s.rate, pitch: s.pitch, volume: s.volume, onstart,
        onNoVoice: () => { if (S === mine && !S.warned) { S.warned = true; app.toast(app.t('noVoice')); } },
      });
    }
    if (S !== mine) return;
    onstart();
    S.turn.speakingEnd(Date.now());
    S.current = null;
    paintTurn(app);
    app.log({ type: 'utterance', session: S.id, source, chars: clean.length, words: countWords(clean), keystrokes, composeMs, latencyMs: filler ? undefined : latency });
    if (source === 'typed' || source === 'suggestion') app.learn(clean);
  });
}

function speakCompose(app) {
  if (!S.compose.trim()) { $('#t-text')?.focus(); return; }
  speak(app, S.compose, { source: S.usedSuggestion ? 'suggestion' : 'typed', keystrokes: S.keystrokes + 1, composeMs: S.composeStart ? Date.now() - S.composeStart : undefined });
  setCompose(app, '', { reset: true });
}

function setCompose(app, text, { reset = false } = {}) {
  S.compose = text;
  if (reset) Object.assign(S, { keystrokes: 0, composeStart: null, usedSuggestion: false });
  const ta = $('#t-text');
  if (ta) {
    ta.value = text;
    ta.focus();
    ta.setSelectionRange(text.length, text.length);
    grow(ta);
  }
  paintChips(app);
  paintTurn(app);
}

function introduce(app) {
  const s = app.state.settings;
  if (S.mode === 'face') return speak(app, pick(findPhrase('g1').text, s.lang), { source: 'opening', filler: true });
  const full = openingScript(s.lang, s.name, app.cfg.opening);
  const text = variant(s, 'opening') === 'short' ? `${full.split(/(?<=[.।])\s+/)[0]} ${pick(findPhrase('g2').text, s.lang)}` : full;
  speak(app, text, { source: 'opening', filler: true });
}

function syncMic() {
  const b = $('#t-mic');
  if (!b) return;
  b.classList.toggle('on', S.captionsOn);
  b.setAttribute('aria-pressed', S.captionsOn);
  b.innerHTML = icon(S.captionsOn ? 'captions' : 'captionsOff');
}

// ================================================================ end of call
export function requestEnd(app) {
  if (!S || S.phase === 'precall') return app.go('home');
  if (app.cfg.confirmEnd) {
    app.sheet(`<h2>${esc(app.t('endConfirm'))}</h2><div class="stack tight" data-scan-group>
      <button class="btn danger xl block" data-scan data-action="t-end-yes">${icon('phoneOff')}${esc(app.t('endYes'))}</button>
      <button class="btn xl block" data-scan data-action="sheet-close">${esc(app.t('keepTalking'))}</button></div>`, { label: app.t('endConfirm') });
  } else askOutcome(app);
}

function askOutcome(app) {
  const { t } = app;
  S.epoch++;
  S.asr.stop();
  app.out.stop();
  if (!S.transcript.entries.length) return finish(app, 'unknown');
  app.sheet(`<div><h2>${esc(t('howDidItGo'))}</h2><p class="hint" style="margin-top:6px">${esc(t('outcomeHint'))}</p></div>
    <div class="outcome" data-scan-group>
      <button data-scan data-action="t-outcome" data-o="completed">${icon('ok')}${esc(t('outcomeCompleted'))}</button>
      <button data-scan data-action="t-outcome" data-o="needed_help">${icon('people')}${esc(t('outcomeHelp'))}</button>
      <button data-scan data-action="t-outcome" data-o="hung_up">${icon('phoneMissed')}${esc(t('outcomeHungUp'))}</button>
    </div>
    <button class="btn block line" data-scan data-action="t-outcome" data-o="unknown">${esc(t('skip'))}</button>`, { label: t('howDidItGo'), locked: true });
}

function finish(app, outcome) {
  app.closeSheet();
  const now = Date.now();
  const tr = endTranscript(S.transcript, { at: now, outcome });
  app.log({ type: 'session_end', session: S.id, mode: S.mode, outcome, durationMs: now - (S.liveAt || S.startedAt) });
  if (tr.entries.length && !app.demo) app.saveHistory(pruneHistory([tr, ...app.state.history]));
  setSpeakerphone(false);
  app.go('home');
}

const answer = (app, speakOpening) => {
  Object.assign(S, { phase: 'live', liveAt: Date.now(), speakOpening });
  if (S.tray === 'guide' && speakOpening && app.state.settings.autoOpening) S.step = 1;
  app.out.stop();
  app.render();
};

// ================================================================ actions
export const actions = {
  't-cancel': (app) => app.go('home'),
  't-end': (app) => requestEnd(app),
  't-end-yes': (app) => { app.closeSheet(); askOutcome(app); },
  't-outcome': (app, el) => finish(app, el.dataset.o),
  't-device': (app, el) => app.setSettings({ callDevice: el.dataset.v }),
  't-dial': (app) => {
    const n = dialString(S.number || S.typed, S.menuKeys);
    if (!n) { $('#t-num')?.focus(); return; }
    setSpeakerphone(true);
    placeCall(n);
  },
  't-preview': (app) => app.say(openingScript(app.state.settings.lang, app.state.settings.name, app.cfg.opening)),
  't-answered': (app) => answer(app, true),
  't-menu-call': (app) => { S.tray = 'keys'; answer(app, false); },
  't-mic': (app) => {
    S.captionsOn = !S.captionsOn;
    S.note = '';
    if (S.captionsOn) startCaptions(app);
    else { S.asr.stop(); S.listening = false; S.interim = ''; }
    syncMic();
    paintCaptions(app);
    paintTurn(app);
  },
  't-newest': (app) => paintCaptions(app, { force: true }),
  't-speak': (app) => {
    if (S.current && !S.current.filler) { S.epoch++; app.out.stop(); return; }
    speakCompose(app);
  },
  't-suggest': (app, el) => {
    S.keystrokes += 1;
    S.usedSuggestion = true;
    S.composeStart ||= Date.now();
    setCompose(app, el.dataset.phrase ? `${el.dataset.phrase} ` : applyWord(S.compose, el.dataset.word));
  },
  't-phrase': (app, el) => {
    const p = app.phrase(el.dataset.id);
    if (!p) return;
    if (p.stem) return actions['t-phrase-edit'](app, el);
    if (p.id === 'g3') app.log({ type: 'repeat_request', session: S.id });
    if (p.id === 'b5') { S.guard = false; paintAlerts(app); }
    speak(app, pick(p.text, app.state.settings.lang), { source: S.tray === 'pictures' || S.tray === 'guide' ? 'symbol' : 'phrase', keystrokes: 1, composeMs: 0 });
    if (S.tray === 'guide' && S.step === 0) { S.step = 1; repaintDock(app); }
  },
  't-phrase-edit': (app, el) => {
    const p = app.phrase(el.dataset.id);
    if (!p) return;
    if (!S.keyboard) S.keyboard = true;
    if (window.innerWidth < 980) S.tray = null;
    S.compose = `${pick(p.text, app.state.settings.lang)} `;
    S.keystrokes += 1;
    S.usedSuggestion = true;
    S.composeStart ||= Date.now();
    repaintDock(app);
    setCompose(app, S.compose);
  },
  't-topic': (app, el) => { S.topic = el.dataset.id; repaintDock(app); },
  't-tool': (app, el) => {
    const id = el.dataset.id;
    if (id === 'again') {
      const last = S.transcript.entries.findLast((e) => e.who === 'me' && e.source !== 'filler');
      if (last) speak(app, last.text, { source: 'phrase', keystrokes: 1, composeMs: 0 });
      else introduce(app);
      return;
    }
    if (id === 'keyboard') {
      S.keyboard = !S.keyboard;
      if (S.keyboard && window.innerWidth < 980) S.tray = null;
      else if (!S.keyboard) S.tray = layoutOf(app.cfg) === 'symbols' ? 'pictures' : layoutOf(app.cfg) === 'guided' ? 'guide' : S.tray;
      repaintDock(app);
      if (S.keyboard) $('#t-text')?.focus();
      return;
    }
    const fixed = window.innerWidth >= 980 || ['symbols', 'guided'].includes(layoutOf(app.cfg));
    S.tray = S.tray === id && !fixed ? null : id;
    if (fixed && window.innerWidth < 980) S.keyboard = false;
    repaintDock(app);
  },
  't-step': (app, el) => { S.step = Math.max(0, Math.min(2, S.step + Number(el.dataset.dir))); repaintDock(app); },
  't-resay': (app, el) => { const e = S.transcript.entries[Number(el.dataset.i)]; if (e) speak(app, e.text, { source: 'phrase', keystrokes: 1, composeMs: 0 }); },
  't-guard-x': (app) => { S.guard = false; paintAlerts(app); },
  't-menu-x': (app) => { S.menu = []; paintAlerts(app); },
  't-key': (app, el) => {
    const { d } = el.dataset;
    playDtmf(d);
    app.log({ type: 'ivr_press', session: S.id, digit: d });
    if (el.classList.contains('key')) { S.menu = []; paintAlerts(app); }
    app.toast(app.t('ivrPressed', { digit: d }));
  },
  't-download': async (app) => {
    const api = window.vfcDesktop?.asr;
    if (!api) return;
    const mine = S;
    const off = api.onProgress((p) => { if (S === mine) { S.note = app.t('downloading', { p: Math.round(p * 100) }); S.noteAction = null; paintCaptions(app); } });
    try {
      await api.download(app.lang.bcp47);
      if (S === mine) startCaptions(app);
    } catch {
      if (S === mine) { S.note = app.t('downloadFailed'); S.noteAction = 'download'; paintCaptions(app); }
    } finally { off?.(); }
  },
};

export const inputs = {
  't-num': (app, el) => { S.typed = el.value; },
  't-compose': (app, el, e) => {
    if (!S) return;
    S.compose = el.value;
    S.composeStart = S.compose.trim() ? S.composeStart || Date.now() : null;
    if (e.inputType !== 'insertReplacementText') S.keystrokes += 1;
    S.turn.composeActivity(Date.now());
    grow(el);
    paintChips(app);
    paintTurn(app);
  },
};

// ================================================================ demo (screenshots only)
function seedDemo(app) {
  const q = new URLSearchParams(location.search);
  if (q.get('pre') === '1') { S.contact = 'Clinic'; S.number = '1800 123 4567'; return; }
  const lang = app.state.settings.lang;
  const say = (id) => pick(findPhrase(id).text, lang);
  S.contact = lang === 'hi' ? 'बैंक' : 'Bank helpline';
  S.phase = 'live';
  S.liveAt = Date.now() - 64000;
  S.topic = 'bank';
  S.listening = true;
  if (S.tray === 'guide') S.step = 1;
  const lines = lang === 'hi'
    ? [['them', 'नमस्ते, ग्राहक सेवा में आपका स्वागत है।'], ['me', say('g1')], ['them', 'ज़रूर, आराम से बताइए।'], ['me', say('b2')], ['them', 'कार्ड के आख़िरी चार अंक बताइए।']]
    : [['them', 'Hello, this is customer care. How may I help you?'], ['me', say('g1')], ['them', 'Sure, take your time.'], ['me', say('b2')], ['them', 'Okay. What are the last four digits of the card?']];
  if (q.get('menu') === '1') lines.splice(0, lines.length, ['them', 'Welcome. For account balance press 1, to block your card press 2, for other queries press 9.']);
  if (q.get('guard') === '1') lines.push(['them', 'Now please tell me the OTP you just received.']);
  lines.forEach(([who, text], i) => { S.transcript = addEntry(S.transcript, { who, text, at: S.liveAt + i * 9000 }); });
  S.menu = parseIvr(q.get('menu') === '1' ? lines[0][1] : '');
  S.guard = q.get('guard') === '1';
  S.demoTurn = q.get('turn') || 'yours';
  if (S.demoTurn === 'theirs') S.interim = q.get('live') || 'Okay, I can see your account now. Can you tell me';
  if (S.demoTurn === 'speaking') { S.current = { source: 'typed' }; S.spokenText = say('b2'); }
  if (q.get('tray')) S.tray = q.get('tray');
  S.compose = S.keyboard && q.get('type') !== '0' ? (lang === 'hi' ? 'आख़िरी अंक 44' : 'I want to bl') : '';
}
