// IVR menu detection: turn "press 1 for balance, press 2 for cards" in live captions
// into tappable buttons. English and Hindi patterns; digits as numerals, words or Devanagari.

const DIGIT_WORDS = {
  zero: '0', oh: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9',
  star: '*', asterisk: '*', hash: '#', pound: '#',
  शून्य: '0', एक: '1', दो: '2', तीन: '3', चार: '4', पांच: '5', पाँच: '5', छह: '6', छः: '6', सात: '7', आठ: '8', नौ: '9',
  स्टार: '*', हैश: '#',
};
const DEVANAGARI = '०१२३४५६७८९';

const D = String.raw`(\d|[०-९]|\*|#|zero|oh|one|two|three|four|five|six|seven|eight|nine|star|asterisk|hash|pound|शून्य|एक|दो|तीन|चार|पांच|पाँच|छह|छः|सात|आठ|नौ|स्टार|हैश)`;
const PRESS = String.raw`(?:press|dial|enter|select|push|key\s+in)`;
const HI_PRESS = String.raw`(?:दबाएं|दबाएँ|दबाइए|दबायें|दबाए|दबाओ|प्रेस\s*करें|डायल\s*करें)`;

const PATTERNS = [
  // "press 1 for balance" / "press 1 to talk to an agent"
  { re: new RegExp(String.raw`${PRESS}\s+${D}\s+(?:for|to)\s+([^.,;:!?।]+)`, 'giu'), digit: 1, label: 2 },
  // "for balance, press 1" / "to speak to an agent please press 9"
  { re: new RegExp(String.raw`(?:^|[.,;!?।]\s*)(?:for|to|if you)\s+([^.,;:!?।]+?)[,]?\s+(?:please\s+)?${PRESS}\s+${D}`, 'giu'), digit: 2, label: 1 },
  // Hindi: "बैलेंस के लिए 1 दबाएं"
  { re: new RegExp(String.raw`([^.,;:!?।]+?)\s*के\s*लिए[,]?\s*${D}\s*${HI_PRESS}`, 'giu'), digit: 2, label: 1 },
  // Hindi: "1 दबाएं बैलेंस के लिए"
  { re: new RegExp(String.raw`${D}\s*${HI_PRESS}\s+([^.,;:!?।]+?)\s*के\s*लिए`, 'giu'), digit: 1, label: 2 },
];

export function toDigit(token) {
  const t = String(token).trim().toLowerCase();
  if (/^[0-9*#]$/.test(t)) return t;
  const dev = DEVANAGARI.indexOf(t);
  if (dev >= 0) return String(dev);
  return DIGIT_WORDS[t] ?? null;
}

function cleanLabel(s) {
  return String(s)
    .replace(/^\s*(?:the|your|a|an|please)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 48);
}

/** Parse one caption into menu options: [{ digit, label }]. */
export function parseIvr(text) {
  const src = String(text || '');
  const found = [];
  for (const p of PATTERNS) {
    p.re.lastIndex = 0;
    let m;
    while ((m = p.re.exec(src))) {
      const digit = toDigit(m[p.digit]);
      const label = cleanLabel(m[p.label]);
      if (digit && label) found.push({ digit, label });
    }
  }
  return dedupe(found);
}

/** Merge newly heard options into the current menu. Same digit: newest label wins. */
export function mergeMenu(menu, options) {
  return dedupe([...(menu || []), ...(options || [])]);
}

function dedupe(list) {
  const byDigit = new Map();
  for (const o of list) byDigit.set(o.digit, o);
  return [...byDigit.values()].sort((a, b) => order(a.digit) - order(b.digit));
}

function order(d) {
  if (d === '*') return 10;
  if (d === '#') return 11;
  return d === '0' ? 9.5 : Number(d);
}

/** Keypad tone frequencies (ITU-T Q.23). */
export const DTMF = {
  '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
  '*': [941, 1209], '0': [941, 1336], '#': [941, 1477],
};
