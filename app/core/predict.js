// Word and phrase prediction. Pure, offline, works for Latin and Indic scripts.
//
// Two layers:
//  1. phraseMatches: whole saved phrases whose start matches what is typed (largest keystroke savings).
//  2. word suggestions: complete the current word, or predict the next word from bigrams.
// It learns from every utterance the user speaks, so their own vocabulary rises to the top.

const WORD = /[\p{L}\p{M}\p{N}'’-]+/gu;

export function tokenize(text) {
  return (String(text || '').toLocaleLowerCase().match(WORD) || []).filter(Boolean);
}

export function createPredictor(seed = []) {
  const uni = new Map();
  const bi = new Map();
  const phrases = new Map(); // normalized -> { text, count }

  function learn(text, weight = 1) {
    const toks = tokenize(text);
    for (let i = 0; i < toks.length; i++) {
      uni.set(toks[i], (uni.get(toks[i]) || 0) + weight);
      if (i > 0) {
        const key = toks[i - 1];
        if (!bi.has(key)) bi.set(key, new Map());
        const m = bi.get(key);
        m.set(toks[i], (m.get(toks[i]) || 0) + weight);
      }
    }
    const norm = normalize(text);
    if (norm.length > 2) {
      const prev = phrases.get(norm);
      phrases.set(norm, { text: String(text).trim(), count: (prev ? prev.count : 0) + weight });
    }
  }

  for (const s of seed) learn(s, 1);

  /**
   * Suggestions for the current text.
   * Returns { words: string[], phrases: string[] }.
   */
  function suggest(text, limit = 4) {
    const raw = String(text || '');
    const endsWithSpace = raw.length === 0 || /\s$/u.test(raw);
    const toks = tokenize(raw);
    let words = [];
    if (endsWithSpace) {
      const prev = toks[toks.length - 1];
      words = ranked(prev && bi.get(prev), limit);
      if (words.length < limit) {
        for (const w of ranked(uni, limit * 3)) if (!words.includes(w) && words.length < limit) words.push(w);
      }
    } else {
      const prefix = toks[toks.length - 1] || '';
      const prev = toks[toks.length - 2];
      const nextCounts = prev && bi.get(prev);
      const scored = [];
      for (const [w, c] of uni) {
        if (w.length > prefix.length && w.startsWith(prefix)) {
          scored.push([w, c + (nextCounts?.get(w) || 0) * 3]);
        }
      }
      scored.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      words = scored.slice(0, limit).map((x) => x[0]);
    }
    return { words, phrases: phraseMatches(raw, limit) };
  }

  function phraseMatches(text, limit = 3) {
    const norm = normalize(text);
    if (norm.length < 2) return [];
    const out = [];
    for (const { text: t, count } of phrases.values()) {
      const n = normalize(t);
      if (n.startsWith(norm) && n !== norm) out.push([t, count]);
    }
    out.sort((a, b) => b[1] - a[1] || a[0].length - b[0].length);
    return out.slice(0, limit).map((x) => x[0]);
  }

  return { learn, suggest, phraseMatches, size: () => uni.size };
}

function ranked(map, limit) {
  if (!map) return [];
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map((x) => x[0]);
}

function normalize(text) {
  return tokenize(text).join(' ');
}

/** Replace the word being typed with `word` and add a space. */
export function applyWord(text, word) {
  const raw = String(text || '');
  if (raw.length === 0 || /\s$/u.test(raw)) return raw + word + ' ';
  const m = raw.match(/[\p{L}\p{M}\p{N}'’-]+$/u);
  return (m ? raw.slice(0, raw.length - m[0].length) : raw) + word + ' ';
}

/**
 * Keystroke savings rate, the standard AAC measure: share of characters the user did not have to type.
 * keystrokes: key presses + suggestion taps; chars: characters in the spoken message.
 */
export function keystrokeSavings(keystrokes, chars) {
  if (!chars) return 0;
  return Math.max(0, Math.min(1, 1 - keystrokes / chars));
}
