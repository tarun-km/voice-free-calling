// Phrase helpers: language fallback, custom phrases, opening script, missed-call text.
import { LANGUAGES, SCENARIOS, OPENING, MISSED_CALL, DETAILS } from './phrasebank.js';

export { LANGUAGES, SCENARIOS, DETAILS };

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

/** One-tap answers built from the user's own details: [{ id: 'me-phone', icon, text }]. */
export function detailPhrases(lang, details = {}) {
  return DETAILS.filter((d) => String(details[d.id] || '').trim())
    .map((d) => ({ id: `me-${d.id}`, icon: d.icon, text: pick(d.text, lang).replace('{v}', String(details[d.id]).trim()) }));
}

const MONTH_BEFORE = /(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s*$/i;
const MONEY_AFTER = /^\s*(?:rupees?|rs\b|inr\b|lakhs?|crores?|रुपये|रुपए|रूपये)/i;

/**
 * Rewrite text for the speech engine only. Card, phone and reference numbers are read digit by digit
 * in short groups ("98450 12345" -> "9 8 4 5 0, 1 2 3 4 5"), because "nine billion eight hundred..."
 * is useless on a call. Amounts, dates, times and years after a month are left alone.
 */
export function speakable(text) {
  return String(text ?? '').replace(/(^|[^\d.,:\/₹])(\+?\d(?:[ -]?\d){3,})(?![\d]*[.,:\/]\d)/g, (all, lead, run, at, whole) => {
    const before = whole.slice(0, at + lead.length);
    const after = whole.slice(at + all.length);
    const digits = run.replace(/\D/g, '');
    if (/(?:₹|\brs\.?|\binr)\s*$/i.test(before) || MONEY_AFTER.test(after)) return all;
    if (digits.length === 4 && /^(?:19|20)/.test(digits) && MONTH_BEFORE.test(before)) return all;
    const size = digits.length === 10 ? 5 : 4;
    const groups = digits.match(new RegExp(`\\d{1,${size}}`, 'g')).map((g) => g.split('').join(' '));
    return `${lead}${run.startsWith('+') ? 'plus ' : ''}${groups.join(', ')}`;
  });
}
