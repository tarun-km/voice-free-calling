// End-to-end check of the real app in a hidden window, with a simulated caller (no sound, no mic).
//   npm run test:e2e
// 1. A full call: opening, captions, your turn, "please wait", typed reply, menu, fraud guard, outcome.
// 2. Every profile and screen at three sizes: nothing overflows, every button is big enough and named.
// 3. axe-core accessibility audit on every screen.
const { app, BrowserWindow } = require('electron');
const { spawn } = require('node:child_process');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
app.setPath('userData', path.join(app.getPath('temp'), `vfc-e2e-${process.pid}`));
let failed = 0;
const { writeSync } = require('node:fs');
const log = (s) => { try { writeSync(1, `${s}\n`); } catch { /* no console */ } };
const ok = (name, pass, detail = '') => { if (!pass) failed++; log(`${pass ? 'ok  ' : 'FAIL'} ${name}${pass || !detail ? '' : `\n       ${detail}`}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Installed before the app's own scripts run.
const STUBS = `
  window.__spoken = [];
  window.__rec = null;
  SpeechSynthesis.prototype.getVoices = () => ['en-IN', 'hi-IN'].map((lang) => ({ lang, name: 'Test ' + lang, voiceURI: lang, localService: true }));
  SpeechSynthesis.prototype.cancel = function () { clearTimeout(window.__t); const u = window.__u; window.__u = null; u?.onerror?.({}); };
  SpeechSynthesis.prototype.speak = function (u) { window.__spoken.push(u.text); window.__u = u; setTimeout(() => u.onstart?.({}), 5); window.__t = setTimeout(() => { window.__u = null; u.onend?.({}); }, 120); };
  Object.defineProperty(SpeechSynthesisUtterance.prototype, 'voice', { set() {}, get() { return null; } });
  window.SpeechRecognition = class { start() { window.__rec = this; setTimeout(() => this.onstart?.(), 5); } stop() { setTimeout(() => this.onend?.(), 5); } };
  window.__say = (text, final = true) => window.__rec.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal: final })] });
  window.__type = (text) => { const t = document.getElementById('t-text'); t.focus(); for (const c of text) { t.value += c; t.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: c })); } };
  window.__tap = (sel) => { const el = document.querySelector(sel); if (!el) throw new Error('no element ' + sel); el.click(); };
  window.__q = (sel) => document.querySelector(sel);
`;

app.whenReady().then(async () => {
  const server = spawn(process.env.NODE_BIN || 'node', [path.join(ROOT, 'scripts/serve.mjs')], { env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] });
  const origin = await new Promise((r) => server.stdout.on('data', (d) => { const m = String(d).match(/http:\/\/\S+/); if (m) r(m[0]); }));
  const win = new BrowserWindow({ show: false, frame: false, width: 412, height: 892, useContentSize: true, webPreferences: { backgroundThrottling: false } });
  const wc = win.webContents;
  const errors = [];
  wc.on('console-message', (e) => { if (e.level === 'error') errors.push(e.message); });
  await win.loadURL('about:blank');
  wc.debugger.attach('1.3');
  await wc.debugger.sendCommand('Page.enable');
  await wc.debugger.sendCommand('Page.addScriptToEvaluateOnNewDocument', { source: STUBS });
  const js = (code) => wc.executeJavaScript(`(async () => { ${code} })()`);
  const size = (width, height) => wc.debugger.sendCommand('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const open = async (q = '') => { await win.loadURL(`${origin}/${q}`); await wait(120); };

  // Conditions, not guessed delays, so a slow machine does not fail the test.
  const until = async (test, ms = 15000) => { const end = Date.now() + ms; do { if (await js(`return !!(${test})`)) return true; await wait(30); } while (Date.now() < end); return false; };
  const okWhen = async (name, test, ms) => { const pass = await until(test, ms); ok(name, pass, pass ? '' : await js(`return 'spoken: ' + JSON.stringify(__spoken.slice(-4)) + ' turn: ' + __q('#talk')?.dataset.turn`)); };
  const quiet = () => until(`!window.__u`);
  const said = (text) => `__spoken.at(-1) === ${JSON.stringify(text)}`;

  // ------------------------------------------------------------ 1. a whole call
  await size(412, 892);
  await open('?device=desktop');
  await js(`localStorage.clear()`);
  await open('?device=desktop');
  await js(`__tap('[data-action="ob-next"]'); __tap('[data-action="ob-need"][data-id="deaf"]'); __tap('[data-action="ob-next"]');`);
  await js(`const i = __q('#ob-name'); i.value = 'Asha'; i.dispatchEvent(new Event('input', { bubbles: true }));`);
  await okWhen('onboarding: the introduction uses the name', `__q('#ob-script').textContent.includes('Asha')`);
  await js(`__tap('[data-action="ob-done"]')`);
  await okWhen('home greets by name', `__q('h1').innerText.includes('Hello, Asha')`);
  await js(`__tap('[data-action="home-contact"]')`);
  await okWhen('before the call: steps are shown', `__q('.how li')`);
  await js(`__tap('[data-action="t-answered"]')`);
  await okWhen('someone answers: we introduce the caller', `__spoken.join(' ').includes('from Asha')`);
  await until(`__spoken.at(-1) === 'Thank you.'`);
  await quiet();
  await wait(500); // the echo guard ignores the microphone just after our own voice
  await js(`__say('Hello how can I', false)`);
  await okWhen('while they talk the turn card says so', `__q('#talk').dataset.turn === 'theirs'`);
  await okWhen('their words show live and largest', `__q('.said.now.live')?.textContent === 'Hello how can I'`);
  await js(`__say('Hello, how can I help you?')`);
  await okWhen('after a pause it is my turn', `__q('#talk').dataset.turn === 'yours'`);
  await js(`__type('I want to bl')`);
  await okWhen('typing offers the whole sentence', `__q('.chip.whole')?.dataset.phrase === 'I want to block my debit card.'`);
  await okWhen('the card counts down to "please wait"', `/wait in \\d+s/.test(__q('#t-sub').textContent)`);
  await okWhen('a slow reply triggers "please wait"', `__spoken.some((x) => x.startsWith('Please wait'))`);
  await quiet();
  ok('typing is kept while we ask them to wait', (await js(`return __q('#t-text').value`)) === 'I want to bl');
  await js(`__tap('.chip.whole'); __tap('#t-speak')`);
  await okWhen('the reply is spoken and the box clears', `${said('I want to block my debit card.')} && __q('#t-text').value === ''`);
  await quiet();
  ok('"please wait" is said only once for one reply', (await js(`return __spoken.filter((x) => x.startsWith('Please wait')).length`)) === 1);
  await js(`__type('My card ends in 4421'); __tap('#t-speak'); __tap('[data-action="t-phrase"][data-id="g7"]')`);
  await okWhen('numbers are spoken digit by digit, and a second tap queues', `JSON.stringify(__spoken.slice(-3)) === '["My card ends in 4 4 2 1","Thank you.","Goodbye."]'`);
  await quiet();
  await wait(500);
  await js(`__say('Press 1 for balance, press 2 to block your card.')`);
  await okWhen('a recorded menu becomes keys', `document.querySelectorAll('.key').length === 2`);
  await js(`__tap('.key'); __say('Please tell me the OTP you received')`);
  await okWhen('asking for an OTP raises the warning', `__q('.guard')`);
  await js(`__tap('.guard [data-id="b5"]')`);
  await okWhen('one tap refuses safely', `__spoken.at(-1).includes('cannot share an OTP') && !__q('.guard')`);
  await quiet();
  await okWhen('newest words are in view', `__q('#t-caps').scrollHeight - __q('#t-caps').scrollTop - __q('#t-caps').clientHeight < 4`);
  const before = await js(`return __spoken.length`);
  await js(`__tap('[data-action="t-tool"][data-id="again"]')`);
  await okWhen('"Repeat me" says the last reply again', `__spoken.length > ${before} && __spoken.at(-1).includes('cannot share an OTP')`);
  await quiet();
  await js(`__tap('[data-action="t-end"]')`);
  await okWhen('focus moves into the "how did it go" sheet', `document.activeElement.closest('.sheet')`);
  await js(`__tap('[data-action="t-outcome"][data-o="completed"]')`);
  await okWhen('the conversation is saved with its outcome', `JSON.parse(localStorage['vfc.history'] || '[]')[0]?.outcome === 'completed' && JSON.parse(localStorage['vfc.history'])[0].entries.length > 8`);
  const reply = await js(`return JSON.parse(localStorage['vfc.events']).find((x) => x.type === 'utterance' && x.source === 'suggestion')`);
  ok('reply time counts from their last word, through the "please wait"', reply.latencyMs > 7000, String(reply.latencyMs));
  ok('typing effort is measured', reply.keystrokes === 14, String(reply.keystrokes));

  // the call is on this phone: no captions, still asks them to wait
  await open('?device=phone');
  await js(`__tap('[data-action="home-contact"]')`);
  await until(`__q('[data-action="t-answered"]')`);
  await js(`__tap('[data-action="t-answered"]')`);
  await okWhen('call on this phone: captions are off and it says why', `__q('#t-caps')?.textContent.includes('Phones do not let apps listen')`);
  await until(`__spoken.at(-1) === 'Thank you.'`);
  await quiet();
  await js(`__type('Hello')`);
  await okWhen('call on this phone: still asks them to wait', `__spoken.some((x) => x.startsWith('Please wait'))`);

  // one switch only: reach and press "Yes" with the space bar
  await js(`const s = JSON.parse(localStorage['vfc.settings']); localStorage['vfc.settings'] = JSON.stringify({ ...s, profiles: ['motor'], scanMode: 'switch', scanIntervalSec: 1.2 })`);
  await open('?device=desktop&route=talk');
  await js(`__tap('[data-action="t-menu-call"]')`);
  const space = () => js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))`);
  const group = await until(`__q('#t-chips.scan-group-focus')`, 40000);
  await space();
  const item = await until(`__q('[data-id="g4"].scan-focus')`, 40000);
  await space();
  await okWhen(`one switch alone can answer "Yes" (group ${group}, button ${item})`, said('Yes.'));

  // ------------------------------------------------------------ 2 + 3. every screen, every profile
  if (process.env.E2E_FAST) { server.kill(); return app.exit(failed ? 1 : 0); }
  const PROFILES = process.env.E2E_PROFILES ? process.env.E2E_PROFILES.split(';') : ['typing', 'pictures', 'deaf', 'hoh', 'motor', 'lowvision', 'simple', 'deaf,lowvision,motor'];
  const SIZES = [[360, 640], [412, 892], [1280, 800]];
  const SCREENS = ['&seed=1&name=Asha', '&route=talk&pre=1', '&route=talk', '&route=talk&guard=1&menu=1', '&route=talk&tray=phrases', '&route=talk&tray=keys', '&route=phrases', '&route=history&seed=1', '&route=insights&seed=1', '&route=settings', '&obstep=0', '&obstep=1', '&obstep=2'];
  const AUDIT = `
    const out = [];
    const vw = innerWidth;
    if (document.documentElement.scrollWidth > vw + 1) out.push('page is ' + document.documentElement.scrollWidth + ' wide');
    const inView = (el) => { const r = el.getBoundingClientRect(); return r.width && r.height && getComputedStyle(el).visibility !== 'hidden'; };
    const scroller = (el) => { for (let p = el.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true; return false; };
    for (const el of document.querySelectorAll('button, input:not([type=range]), select, textarea, summary')) {
      if (!inView(el)) continue;
      const r = el.getBoundingClientRect();
      const name = (el.getAttribute('aria-label') || el.innerText || el.textContent || el.labels?.[0]?.textContent || '').trim();
      const what = (el.dataset.action || el.id || el.tagName) + ' "' + name.slice(0, 24) + '"';
      if (!name) out.push('no name: ' + what);
      if (el.type !== 'checkbox' && (r.height < 43.5 || r.width < 43.5)) out.push(Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + what);
      if ((r.right > vw + 1 || r.left < -1) && !scroller(el)) out.push('off screen: ' + what);
      if (el.matches('.btn, .chip, .tile, .tools button, .nav button, .big-action, .speak') && el.scrollWidth > el.clientWidth + 2) out.push('text cut: ' + what);
    }
    const talk = document.querySelector('.talk:not(.pre)');
    if (talk) { const d = document.querySelector('.dock').getBoundingClientRect(); if (d.bottom > innerHeight + 1) out.push('dock below the screen by ' + Math.round(d.bottom - innerHeight)); const c = document.querySelector('.caps-wrap').getBoundingClientRect(); if (c.height < 70) out.push('captions only ' + Math.round(c.height) + 'px tall'); }
    return [...new Set(out)];`;
  // Measure settled screens, not colours halfway through a transition.
  await wc.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  let screens = 0;
  const layout = new Map();
  const a11y = new Map();
  for (const profile of PROFILES) for (const [w, h] of SIZES) {
    await size(w, h);
    log(`     ${profile} at ${w}x${h}`);
    for (const q of SCREENS) {
      const device = w > 900 ? 'desktop' : 'phone';
      await open(`?demo=1&device=${device}&profile=${profile}${q}`);
      screens++;
      for (const m of await js(AUDIT)) layout.set(m, [...(layout.get(m) || []), `${profile} ${w} ${q}`]);
      if (w !== 360) {
        const v = await js(`${AXE}; const r = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }); return r.violations.flatMap((x) => x.nodes.slice(0, 2).map((n) => x.id + ': ' + n.html.slice(0, 110) + ' ' + (n.any[0]?.message || '').slice(0, 130)));`);
        for (const m of v) a11y.set(m, [...(a11y.get(m) || []), `${profile} ${w} ${q}`]);
      }
    }
  }
  for (const theme of ['light', 'contrast']) for (const q of SCREENS) {
    await size(412, 892);
    await open(`?demo=1&device=phone&profile=typing&theme=${theme}${q}`);
    screens++;
    const v = await js(`${AXE}; const r = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }); return r.violations.flatMap((x) => x.nodes.slice(0, 2).map((n) => x.id + ': ' + n.html.slice(0, 110) + ' ' + (n.any[0]?.message || '').slice(0, 130)));`);
    for (const m of v) a11y.set(m, [...(a11y.get(m) || []), `${theme} ${q}`]);
  }
  const show = (map) => [...map].map(([m, where]) => `${m}   (${where.length}x, e.g. ${where[0]})`).join('\n       ');
  ok(`layout: ${screens} screens fit, with big named buttons`, !layout.size, show(layout));
  ok('axe-core finds no WCAG 2.2 A/AA violations', !a11y.size, show(a11y));
  ok('no errors in the console', !errors.length, [...new Set(errors)].slice(0, 5).join('\n       '));

  server.kill();
  win.destroy();
  log(failed ? `\n${failed} failed` : '\nall passed');
  app.exit(failed ? 1 : 0);
}).catch((e) => { log(String(e.stack || e)); app.exit(1); });
