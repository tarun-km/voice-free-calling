import test from 'node:test';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';

import { LANGUAGES, SCENARIOS, scenarios, scenario, findPhrase, pick, openingScript, missedCallText, prepareSpeech, sentences, corePhrases, fillerPhrase, corpus, detailPhrases, speakable, DETAILS } from '../app/core/phrases.js';
import { asksForSecret } from '../app/core/safety.js';
import { createPredictor, applyWord, keystrokeSavings, tokenize } from '../app/core/predict.js';
import { parseIvr, mergeMenu, toDigit, DTMF } from '../app/core/ivr.js';
import { createTurnTaker } from '../app/core/turn.js';
import { summarize, record, percentile, successBar, countWords } from '../app/core/metrics.js';
import { assign, variant, hash, EXPERIMENTS } from '../app/core/experiments.js';
import { createTranscript, addEntry, endTranscript, toText, pruneHistory } from '../app/core/transcript.js';
import { THEMES, audit, contrast } from '../app/core/design.js';
import { PROFILES, resolveConfig, designMetrics } from '../app/core/profiles.js';
import { normalizeSettings, normalizePhone, smsLink, whatsappLink, telLink, dialString } from '../app/core/settings.js';

// ---------- phrase bank ----------
test('every phrase and label is translated into every language', () => {
  for (const s of SCENARIOS) {
    for (const l of LANGUAGES) assert.ok(s.label[l.code], `${s.id} label ${l.code}`);
    for (const p of s.phrases) for (const l of LANGUAGES) assert.ok(p.text[l.code], `${p.id} ${l.code}`);
  }
});

test('phrase ids are unique', () => {
  const ids = SCENARIOS.flatMap((s) => s.phrases.map((p) => p.id));
  assert.equal(new Set(ids).size, ids.length);
});

test('custom phrases merge into their scenario and fall back to English text', () => {
  const custom = [{ id: 'u1', scenario: 'bank', text: 'My account ends in 4421.' }];
  assert.ok(scenario('bank', custom).phrases.some((p) => p.id === 'u1'));
  assert.equal(pick(findPhrase('u1', custom).text, 'ta'), 'My account ends in 4421.');
  assert.equal(scenarios(custom).length, SCENARIOS.length);
});

test('opening script includes the name only when given, in the chosen language', () => {
  assert.match(openingScript('en', 'Asha'), /^Hello, this call is from Asha\. The caller cannot speak/);
  assert.match(openingScript('en', ''), /^The caller cannot speak/);
  assert.match(openingScript('hi', 'आशा'), /आशा/);
  assert.match(openingScript('en', '', 'hearing'), /hard of hearing/);
});

test('missed call text, filler and core phrases exist', () => {
  assert.match(missedCallText('en', 'Ravi'), /missed your call.*- Ravi$/);
  assert.match(fillerPhrase('en'), /wait/i);
  assert.ok(corePhrases().length >= 6);
  assert.ok(corpus('kn').length > 30);
});

test('prepareSpeech trims, collapses and caps at a sentence boundary', () => {
  assert.equal(prepareSpeech('  hello \n\n there '), 'hello there');
  assert.equal(prepareSpeech(null), '');
  const long = 'This is a sentence. '.repeat(40);
  const out = prepareSpeech(long, 100);
  assert.ok(out.length <= 100 && out.endsWith('.'));
});

test('sentences splits Latin and Devanagari punctuation', () => {
  assert.deepEqual(sentences('Hello. How are you? Fine'), ['Hello.', 'How are you?', 'Fine']);
  assert.equal(sentences('नमस्ते। धन्यवाद।').length, 2);
});

test('numbers people must write down are spoken digit by digit', () => {
  assert.equal(speakable('The last four digits are 4421.'), 'The last four digits are 4 4 2 1.');
  assert.equal(speakable('My number is 98450 12345'), 'My number is 9 8 4 5 0, 1 2 3 4 5');
  assert.equal(speakable('Card 4111 1111 1111 1111'), 'Card 4 1 1 1, 1 1 1 1, 1 1 1 1, 1 1 1 1');
  assert.equal(speakable('+919845012345'), 'plus 9 1 9 8, 4 5 0 1, 2 3 4 5');
});

test('amounts, dates, times and small numbers are left alone', () => {
  for (const s of ['Send ₹5000 today', 'It is Rs. 12500', 'I paid 5000 rupees', 'Born 12 March 1990', 'Come at 10:30', 'On 12/03/1990', 'Total 1,250.50', 'Bring 2 photos', 'Flat 304']) {
    assert.equal(speakable(s), s, s);
  }
});

test('my details become one-tap answers in every language', () => {
  for (const l of LANGUAGES) for (const d of DETAILS) assert.match(d.text[l.code] || '', /\{v\}/, `${d.id} ${l.code}`);
  const p = detailPhrases('en', { name: 'Asha', phone: '', address: ' 12 MG Road ' });
  assert.deepEqual(p.map((x) => x.text), ['My name is Asha.', 'My address is 12 MG Road.']);
  assert.deepEqual(detailPhrases('hi'), []);
});

test('fraud guard notices requests for secret codes, not reassurance', () => {
  for (const s of ['Please tell me the OTP you received', 'What is your ATM PIN?', 'share the one time password', 'अपना ओटीपी बताइए', 'your CVV please']) assert.ok(asksForSecret(s), s);
  for (const s of ['We will never ask for your OTP', 'Do not share your password with anyone', 'What is your PIN code? 560001', 'Is the area pin 560001', 'How can I help?']) assert.ok(!asksForSecret(s), s);
});

// ---------- prediction ----------
test('tokenize keeps Indic words whole', () => {
  assert.deepEqual(tokenize('मुझे अपने खाते का बैलेंस'), ['मुझे', 'अपने', 'खाते', 'का', 'बैलेंस']);
});

test('predictor completes words and predicts next words', () => {
  const p = createPredictor(['I want to block my debit card', 'I want to know my balance', 'I want to know my balance']);
  assert.ok(p.suggest('I want to kn').words.includes('know'));
  assert.equal(p.suggest('I want to know my ').words[0], 'balance');
  assert.deepEqual(p.suggest('i want to know').phrases, ['I want to know my balance']);
});

test('predictor learns the user vocabulary', () => {
  const p = createPredictor(['hello there']);
  p.learn('my ration card number', 5);
  assert.equal(p.suggest('my ra').words[0], 'ration');
});

test('applyWord replaces the partial word', () => {
  assert.equal(applyWord('I want to kn', 'know'), 'I want to know ');
  assert.equal(applyWord('I want ', 'to'), 'I want to ');
  assert.equal(applyWord('', 'Hello'), 'Hello ');
});

test('keystroke savings rate', () => {
  assert.equal(keystrokeSavings(25, 100), 0.75);
  assert.equal(keystrokeSavings(0, 0), 0);
  assert.equal(keystrokeSavings(120, 100), 0);
});

// ---------- IVR ----------
test('parses English IVR menus in both word orders', () => {
  const m = parseIvr('Welcome. Press 1 for account balance, press 2 to block your card. For all other queries, press 9.');
  assert.deepEqual(m, [
    { digit: '1', label: 'account balance' },
    { digit: '2', label: 'block your card' },
    { digit: '9', label: 'all other queries' },
  ]);
});

test('parses spelled digits, star and hash', () => {
  const m = parseIvr('To repeat this menu press star. Press zero to talk to our agent. Press hash to go back');
  assert.deepEqual(m.map((o) => o.digit), ['0', '*', '#']);
});

test('parses Hindi IVR menus', () => {
  const m = parseIvr('बैलेंस जानने के लिए 1 दबाएं, कार्ड ब्लॉक करने के लिए २ दबाएं।');
  assert.deepEqual(m, [{ digit: '1', label: 'बैलेंस जानने' }, { digit: '2', label: 'कार्ड ब्लॉक करने' }]);
});

test('ignores text without a menu and merges menus by digit', () => {
  assert.deepEqual(parseIvr('Hello, how can I help you today?'), []);
  const menu = mergeMenu([{ digit: '1', label: 'old' }], [{ digit: '1', label: 'new' }, { digit: '3', label: 'loans' }]);
  assert.deepEqual(menu, [{ digit: '1', label: 'new' }, { digit: '3', label: 'loans' }]);
  assert.equal(toDigit('पाँच'), '5');
  assert.equal(Object.keys(DTMF).length, 12);
});

// ---------- turn-taking ----------
test('your turn arrives after silence and reply latency is measured', () => {
  const t = createTurnTaker({ yourTurnAfterMs: 1000 });
  t.theirSpeech(0);
  t.theirSpeech(500);
  assert.deepEqual(t.tick(1000), []);
  assert.deepEqual(t.tick(1600), [{ type: 'yourTurn' }]);
  assert.equal(t.speakingStart(4500), 4000);
});

test('hold filler fires once while composing, then rate-limits', () => {
  const t = createTurnTaker({ yourTurnAfterMs: 1000, holdAfterMs: 5000, holdRepeatMs: 10000 });
  t.theirSpeech(0);
  t.tick(1000);
  assert.deepEqual(t.tick(4000, { composing: true }), []);
  assert.deepEqual(t.tick(5000, { composing: true }), [{ type: 'holdFiller' }]);
  assert.deepEqual(t.tick(9000, { composing: true }), []);
  assert.deepEqual(t.tick(15000, { composing: true }), [{ type: 'holdFiller' }]);
  assert.deepEqual(t.tick(40000, { composing: true }), []); // max 2 per turn
});

test('a filler keeps the turn yours and does not reset the reply latency', () => {
  const t = createTurnTaker({ yourTurnAfterMs: 1000, holdAfterMs: 3000 });
  t.theirSpeech(0);
  t.tick(1000);
  assert.deepEqual(t.tick(3000, { composing: true }), [{ type: 'holdFiller' }]);
  assert.equal(t.speakingStart(3100, { filler: true }), null);
  t.speakingEnd(5000);
  assert.equal(t.state.phase, 'yours');
  assert.equal(t.speakingStart(9000), 9000);
});

test('without captions, a long message still asks the other person to wait', () => {
  const t = createTurnTaker({ holdAfterMs: 5000, holdRepeatMs: 10000 });
  assert.deepEqual(t.tick(4000, { blindSince: 1000 }), []);
  assert.deepEqual(t.tick(6000, { blindSince: 1000 }), [{ type: 'holdFiller' }]);
  assert.deepEqual(t.tick(9000, { blindSince: 1000 }), []);
  assert.deepEqual(t.tick(16000, { blindSince: 1000 }), [{ type: 'holdFiller' }]);
  assert.deepEqual(t.tick(60000, { blindSince: 1000 }), []); // twice at most per message
  assert.deepEqual(t.tick(60000), []);
});

test('no filler when the user is not composing', () => {
  const t = createTurnTaker({ yourTurnAfterMs: 1000, holdAfterMs: 2000 });
  t.theirSpeech(0);
  t.tick(1000);
  assert.deepEqual(t.tick(9000), []);
});

test('echo guard ignores captions of our own voice', () => {
  const t = createTurnTaker({ echoTailMs: 300 });
  t.speakingStart(0);
  assert.equal(t.shouldCaption(100), false);
  t.theirSpeech(200);
  assert.equal(t.state.phase, 'speaking');
  t.speakingEnd(1000);
  assert.equal(t.shouldCaption(1100), false);
  assert.equal(t.shouldCaption(1400), true);
});

// ---------- metrics ----------
test('summarize computes completion, latency and keystroke savings', () => {
  let ev = [];
  const add = (e) => { ev = record(ev, e); };
  add({ type: 'session_start', session: 'a', mode: 'call' });
  add({ type: 'utterance', session: 'a', source: 'typed', chars: 40, keystrokes: 20, latencyMs: 6000, words: 8, composeMs: 12000 });
  add({ type: 'utterance', session: 'a', source: 'phrase', chars: 20, keystrokes: 1, latencyMs: 2000, words: 4, composeMs: 0 });
  add({ type: 'utterance', session: 'a', source: 'filler', chars: 30 });
  add({ type: 'session_end', session: 'a', outcome: 'completed', durationMs: 90000 });
  add({ type: 'session_start', session: 'b', mode: 'call' });
  add({ type: 'session_end', session: 'b', outcome: 'hung_up', durationMs: 20000 });
  const s = summarize(ev);
  assert.equal(s.calls, 2);
  assert.equal(s.completionRate, 0.5);
  assert.equal(s.utterances, 2);
  assert.equal(s.fillers, 1);
  assert.equal(s.medianReplyMs, 4000);
  assert.equal(Math.round(s.keystrokeSavings * 100), 65);
  assert.equal(s.sourceShare.phrase, 1);
  assert.equal(s.wordsPerMinute, 40, 'tapped phrases must not inflate words per minute');
  assert.equal(successBar(s).meetsCompletion, false);
});

test('percentile and event bounds', () => {
  assert.equal(percentile([1, 2, 3, 4, 5], 0.5), 3);
  assert.equal(percentile([], 0.5), null);
  let ev = [];
  for (let i = 0; i < 20; i++) ev = record(ev, { type: 'x', i }, 10);
  assert.equal(ev.length, 10);
  assert.equal(ev[0].i, 10);
  assert.equal(countWords('मुझे अपने खाते का बैलेंस'), 5);
});

// ---------- experiments ----------
test('A/B assignment is deterministic and off outside a study', () => {
  assert.equal(assign('abc', 'holdFiller'), assign('abc', 'holdFiller'));
  assert.equal(variant({ studyMode: false, installId: 'abc' }, 'holdFiller'), EXPERIMENTS.holdFiller.default);
  assert.ok(EXPERIMENTS.holdFiller.variants.includes(variant({ studyMode: true, installId: 'abc' }, 'holdFiller')));
  const arms = new Set(Array.from({ length: 50 }, (_, i) => assign(`id${i}`, 'opening')));
  assert.equal(arms.size, 2);
  assert.equal(hash('a'), hash('a'));
});

// ---------- transcripts ----------
test('transcripts record, format and prune', () => {
  let t = createTranscript({ contact: 'SBI', startedAt: 0 });
  t = addEntry(t, { who: 'them', text: 'How can I help?', at: 2000 });
  t = addEntry(t, { who: 'me', text: '  ', at: 3000 });
  t = addEntry(t, { who: 'me', text: 'Balance please', at: 65000 });
  t = endTranscript(t, { at: 70000, outcome: 'completed' });
  assert.equal(t.entries.length, 2);
  const txt = toText(t);
  assert.match(txt, /\[00:02\] Them: How can I help\?/);
  assert.match(txt, /\[01:05\] Me: Balance please/);
  assert.equal(pruneHistory([{ startedAt: 1 }, { startedAt: 3 }, { startedAt: 2 }], 2).map((x) => x.startedAt).join(), '3,2');
});

// ---------- design metrics ----------
test('every theme meets its contrast targets; high contrast meets AAA', () => {
  for (const name of Object.keys(THEMES)) {
    for (const r of audit(name)) assert.ok(r.pass, `${name}: ${r.fg} on ${r.bg} = ${r.ratio} < ${r.need}`);
  }
  assert.ok(contrast('#E1FF01', '#000000') > 15);
});

test('every profile resolves to large targets and sane config', () => {
  for (const p of PROFILES) {
    const c = resolveConfig([p.id]);
    const m = designMetrics(c);
    assert.ok(m.targetSizePx >= 56, p.id);
    assert.ok(m.meetsWcagTargetAAA, p.id);
    assert.ok(m.bodyTextPx >= 18, p.id);
  }
});

test('profiles combine with the stronger setting winning', () => {
  assert.equal(resolveConfig(['motor']).scanning, false); // big buttons first; scanning is opted into
  const c = resolveConfig(['deaf', 'lowvision', 'motor'], { scanMode: 'switch' });
  assert.equal(c.captions, 'hero');
  assert.equal(c.theme, 'contrast');
  assert.equal(c.scanning, true);
  assert.equal(c.targetSize, 88);
  assert.ok(c.captionScale >= 1.7);
  assert.equal(resolveConfig(['pictures']).layout, 'symbols');
  assert.equal(resolveConfig(['hoh']).ownVoice, true);
  assert.equal(resolveConfig(['hoh']).opening, 'hearing');
  assert.equal(resolveConfig(['hoh', 'typing']).ownVoice, false);
  assert.equal(resolveConfig(['simple']).maxChoices, 6);
  assert.equal(resolveConfig([]).profiles[0], 'typing');
});

// ---------- settings ----------
test('settings are clamped and phone links are built safely', () => {
  const s = normalizeSettings({ rate: 9, profiles: [], theme: 'neon', name: 'x'.repeat(99) });
  assert.equal(s.rate, 1.6);
  assert.deepEqual(s.profiles, ['typing']);
  assert.equal(s.theme, 'dark');
  assert.equal(s.name.length, 40);
  assert.equal(normalizeSettings({ scanMode: 'x', details: null }).scanMode, 'off');
  assert.deepEqual(normalizeSettings({ details: { phone: '98', junk: 1 } }).details, { phone: '98', address: '', dob: '' });
  assert.equal(normalizePhone('098450 12345'), '919845012345');
  assert.equal(normalizePhone('+91 98450-12345'), '919845012345');
  assert.equal(smsLink('98450 12345', 'hi there'), 'sms:9845012345?body=hi%20there');
  assert.equal(whatsappLink('9845012345', 'a&b'), 'https://wa.me/919845012345?text=a%26b');
  assert.equal(telLink('1800-425-3800'), 'tel:18004253800');
  assert.equal(dialString('1800 425 3800', '1 2'), '18004253800,,1,2');
  assert.equal(dialString('98450 12345', ''), '9845012345');
  assert.equal(dialString('', '1'), '');
});

// ---------- interface ----------
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const uiFiles = ['app/ui/main.js', 'app/ui/needs.js', ...readdirSync(new URL('../app/ui/views/', import.meta.url)).map((f) => `app/ui/views/${f}`)];

test('every interface text used in the code exists in English and Hindi', async () => {
  const { hasString, translator } = await import('../app/ui/i18n.js');
  const missing = new Set();
  for (const f of uiFiles) for (const m of read(f).matchAll(/\bt\('([A-Za-z0-9]+)'/g)) if (!hasString(m[1])) missing.add(`${f}: ${m[1]}`);
  assert.deepEqual([...missing], []);
  assert.notEqual(translator('hi')('yourTurn'), translator('en')('yourTurn'));
});

test('every action and icon used in the code exists', async () => {
  const paths = (await import('../app/ui/icon-paths.js')).default;
  const { PHRASE_ICON, TOPIC_ICON, PROFILE_ICON } = await import('../app/ui/icons.js');
  const src = uiFiles.map(read).join('\n');
  const used = new Set([...src.matchAll(/data-action="([a-z-]+)"/g)].map((m) => m[1]));
  const missing = [...used].filter((a) => !new RegExp(`['"]?${a}['"]?: (?:async )?\\(`).test(src));
  assert.deepEqual(missing, []);
  const icons = new Set([...[...src.matchAll(/icon\('([A-Za-z]+)'\)/g)].map((m) => m[1]), ...Object.values(PHRASE_ICON), ...Object.values(TOPIC_ICON), ...Object.values(PROFILE_ICON)]);
  assert.deepEqual([...icons].filter((i) => i !== 'logo' && !paths[i]), []);
  for (const s of SCENARIOS) for (const p of s.phrases) assert.ok(PHRASE_ICON[p.id], p.id);
});

test('the offline web app caches every file it needs', () => {
  const listed = [...read('app/sw.js').matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter(Boolean);
  for (const f of listed) assert.ok(existsSync(new URL(`../app/${f}`, import.meta.url)), f);
  for (const dir of ['core', 'ui', 'ui/views']) for (const f of readdirSync(new URL(`../app/${dir}/`, import.meta.url))) if (f.endsWith('.js')) assert.ok(listed.includes(`${dir}/${f}`), `${dir}/${f} is not cached`);
});

test('patterns are image tiles: as CSS gradients they froze the Android app at launch', () => {
  const css = read('app/styles/app.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /repeating-(linear|radial|conic)-gradient|mask/);
  for (const tile of css.matchAll(/background:[^;]*gradient[^;]*\/ \d+px \d+px/g)) assert.match(tile[0], /var\(--(dots|stripes)/, tile[0]);
});
