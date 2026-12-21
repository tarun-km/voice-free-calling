// Phrase helpers: language fallback, custom phrases, opening script, missed-call text.
import { LANGUAGES, SCENARIOS, OPENING, MISSED_CALL } from './phrasebank.js';

export { LANGUAGES, SCENARIOS };

export function language(code) {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}

/** Text of a localized map in `lang`, falling back to English. */
export function pick(map, lang) {
  if (!map) return '';
  if (typeof map === 'string') return map;
  return map[lang] || map.en || '';
}

/**
 * All scenarios with the user's own phrases merged in.
 * custom: [{ id, scenario, text, icon? }]  (user-written text is used as-is in every language)
 */
export function scenarios(custom = []) {
  return SCENARIOS.map((s) => ({
    ...s,
    phrases: [
      ...s.phrases,
      ...custom.filter((c) => c.scenario === s.id).map((c) => ({ id: c.id, icon: c.icon || '⭐', custom: true, text: { en: c.text } })),
    ],
  }));
}

export function scenario(id, custom = []) {
  return scenarios(custom).find((s) => s.id === id) || null;
}

export function findPhrase(id, custom = []) {
  for (const s of scenarios(custom)) {
    const p = s.phrases.find((x) => x.id === id);
    if (p) return p;
  }
  return null;
}

/** Phrases flagged `core`: the short replies every layout keeps one tap away. */
export function corePhrases() {
  return SCENARIOS[0].phrases.filter((p) => p.core && p.id !== 'g1');
}

export function fillerPhrase(lang) {
  return pick(SCENARIOS[0].phrases.find((p) => p.filler).text, lang);
}

/**
 * Opening script spoken when the call connects.
 * kind: 'nonSpeaking' (types replies) | 'hearing' (reads captions, speaks themself)
 */
export function openingScript(lang, name = '', kind = 'nonSpeaking') {
  const who = (name || '').trim();
  const head = who ? pick(OPENING.withName, lang).replace('{name}', who) + ' ' : '';
  return head + pick(OPENING[kind] || OPENING.nonSpeaking, lang);
}

export function missedCallText(lang, name = '') {
  const who = (name || '').trim();
  return pick(MISSED_CALL, lang) + (who ? ` - ${who}` : '');
}

/** Every phrase text in a language: the seed corpus for word prediction. */
export function corpus(lang, custom = []) {
  const out = [];
  for (const s of scenarios(custom)) for (const p of s.phrases) out.push(pick(p.text, lang));
  return out;
}

/**
 * Normalize text before it is sent to a speech engine: collapse whitespace, trim,
 * cap the length so a long paste cannot keep the other person waiting.
 */
export function prepareSpeech(text, maxLength = 400) {
  const cleaned = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLength) return cleaned;
  const cut = cleaned.slice(0, maxLength);
  const lastStop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('। '), cut.lastIndexOf('? '));
  return lastStop > maxLength * 0.5 ? cut.slice(0, lastStop + 1) : cut;
}

/** Split long text into sentence-sized chunks so speech can start sooner and be interrupted. */
export function sentences(text) {
  const t = prepareSpeech(text, 2000);
  if (!t) return [];
  return t.split(/(?<=[.!?।])\s+/u).filter(Boolean);
}
