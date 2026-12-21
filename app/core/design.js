// Design tokens as data, plus the WCAG contrast maths that keeps them honest.
// The visual language follows the reference boards: black and graphite surfaces, one electric-lime
// accent (#E1FF01), white cards, pill tabs, round icon buttons and big numerals, set in Urbanist.
// Lime is only ever a fill behind black text, never text on a light surface.

export const THEMES = {
  dark: {
    bg: '#000000', surface: '#1E1E1E', surface2: '#2A2A2A', surface3: '#353535',
    text: '#FFFFFF', muted: '#B3B3B3', accent: '#E1FF01', onAccent: '#000000',
    card: '#FFFFFF', onCard: '#000000', danger: '#FF6B5E', onDanger: '#000000',
    line: '#3A3A3A', focus: '#E1FF01', them: '#2A2A2A', onThem: '#FFFFFF', me: '#E1FF01', onMe: '#000000',
  },
  light: {
    bg: '#E9E9E9', surface: '#FFFFFF', surface2: '#F3F3F3', surface3: '#E2E2E2',
    text: '#000000', muted: '#4D4D4D', accent: '#E1FF01', onAccent: '#000000',
    card: '#1E1E1E', onCard: '#FFFFFF', danger: '#C62828', onDanger: '#FFFFFF',
    line: '#CFCFCF', focus: '#000000', them: '#FFFFFF', onThem: '#000000', me: '#E1FF01', onMe: '#000000',
  },
  contrast: {
    bg: '#000000', surface: '#000000', surface2: '#000000', surface3: '#1A1A1A',
    text: '#FFFFFF', muted: '#FFFFFF', accent: '#E1FF01', onAccent: '#000000',
    card: '#FFFFFF', onCard: '#000000', danger: '#FFD400', onDanger: '#000000',
    line: '#FFFFFF', focus: '#E1FF01', them: '#000000', onThem: '#FFFFFF', me: '#E1FF01', onMe: '#000000',
  },
};

// Text/background pairs the UI actually uses: [foreground, background, minimum ratio]
export const PAIRS = [
  ['text', 'bg', 7], ['text', 'surface', 7], ['text', 'surface2', 4.5], ['muted', 'surface', 4.5], ['muted', 'bg', 4.5],
  ['onAccent', 'accent', 7], ['onCard', 'card', 7], ['onDanger', 'danger', 4.5],
  ['onThem', 'them', 7], ['onMe', 'me', 7],
];

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

/** Every pair in a theme with its ratio and pass/fail. High-contrast theme must reach AAA (7:1) everywhere. */
export function audit(themeName) {
  const t = THEMES[themeName];
  return PAIRS.map(([fg, bg, min]) => {
    const need = themeName === 'contrast' ? Math.max(min, 7) : min;
    const ratio = contrast(t[fg], t[bg]);
    return { fg, bg, ratio, need, pass: ratio >= need };
  });
}

export const FONT_STACK = `'Urbanist', 'Nirmala UI', 'Noto Sans', 'Noto Sans Devanagari', 'Noto Sans Tamil', 'Noto Sans Telugu', 'Noto Sans Kannada', 'Noto Sans Bengali', system-ui, sans-serif`;
