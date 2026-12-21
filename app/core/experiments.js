// A/B experiments for validation studies with real users. Off by default: outside a study every
// user gets the default variant. When a study participant opts in, the variant is fixed per install
// (deterministic hash), so each person sees one consistent arm and results can be compared.

export const EXPERIMENTS = {
  holdFiller: {
    question: 'Does an automatic "please wait, I am typing" reduce hang-ups?',
    variants: ['on', 'off'],
    default: 'on',
    metric: 'hung_up share of calls',
  },
  suggestions: {
    question: 'Do whole-phrase suggestions beat word suggestions on keystroke savings?',
    variants: ['phrases', 'words'],
    default: 'phrases',
    metric: 'keystroke savings',
  },
  opening: {
    question: 'Does the full opening script reduce early hang-ups compared with a short one?',
    variants: ['full', 'short'],
    default: 'full',
    metric: 'hung_up share of calls',
  },
};

/** FNV-1a 32-bit hash. */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function assign(installId, experimentId) {
  const exp = EXPERIMENTS[experimentId];
  if (!exp) return null;
  return exp.variants[hash(`${installId}:${experimentId}`) % exp.variants.length];
}

export function variant(settings, experimentId) {
  const exp = EXPERIMENTS[experimentId];
  if (!exp) return null;
  if (!settings?.studyMode || !settings.installId) return exp.default;
  return assign(settings.installId, experimentId);
}

export function newInstallId() {
  const bytes = new Uint8Array(8);
  (globalThis.crypto || { getRandomValues: (b) => b.map(() => Math.floor(Math.random() * 256)) }).getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}
