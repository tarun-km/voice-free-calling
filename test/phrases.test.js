const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../src/phrases.js');

test('every scenario from the v1 scope has phrases', () => {
  for (const key of ['bank', 'doctor', 'delivery']) {
    const s = P.getScenario(key);
    assert.ok(s, `scenario ${key} exists`);
    assert.ok(s.phrases.length >= 3, `${key} has phrases`);
  }
  assert.equal(P.getScenario('police'), null);
});

test('prepareSpeech trims and collapses whitespace', () => {
  assert.equal(P.prepareSpeech('  hello \n\n  there\t you '), 'hello there you');
});

test('prepareSpeech returns empty string for empty or null input', () => {
  assert.equal(P.prepareSpeech(''), '');
  assert.equal(P.prepareSpeech('   '), '');
  assert.equal(P.prepareSpeech(null), '');
  assert.equal(P.prepareSpeech(undefined), '');
});

test('prepareSpeech caps length', () => {
  assert.equal(P.prepareSpeech('abcdef', 4), 'abcd');
  assert.equal(P.prepareSpeech('x'.repeat(500)).length, 300);
});

test('scriptCard includes the name when given and omits it when not', () => {
  assert.match(P.scriptCard('Asha'), /I am Asha and I cannot speak/);
  assert.match(P.scriptCard(''), /I am and I cannot speak/);
  assert.match(P.scriptCard(), /type my replies/);
});
