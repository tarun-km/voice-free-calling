// User settings: defaults, validation and links for sharing text. Pure.

export const DEFAULT_SETTINGS = {
  onboarded: false,
  profiles: ['typing'],
  lang: 'en', // phrase + speech language
  uiLang: 'en', // interface language (en, hi)
  name: '',
  details: { phone: '', address: '', dob: '' }, // spoken as one-tap answers
  callDevice: '', // '' = platform default | 'this' = the call is on this phone | 'other' = on a phone next to it
  theme: 'dark', // dark | light | contrast (a profile may force contrast)
  voiceURI: '',
  rate: 0.95,
  pitch: 1,
  volume: 1,
  autoOpening: true,
  holdFiller: true,
  holdAfterSec: 7,
  yourTurnAfterSec: 1.3,
  captionsOn: true,
  captionEngine: 'auto', // auto | native | web | vosk
  scanMode: 'off', // off = press the big buttons | switch = Space/Enter/switch | anywhere = tap anywhere
  scanIntervalSec: 1.6,
  fontScale: 1, // user multiplier on top of the profile
  studyMode: false,
  installId: '',
};

const clamp = (v, lo, hi, d) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : d);

export function normalizeSettings(raw = {}) {
  const s = { ...DEFAULT_SETTINGS, ...(raw || {}) };
  s.profiles = Array.isArray(s.profiles) && s.profiles.length ? [...new Set(s.profiles)] : ['typing'];
  s.rate = clamp(s.rate, 0.5, 1.6, DEFAULT_SETTINGS.rate);
  s.pitch = clamp(s.pitch, 0.5, 1.6, DEFAULT_SETTINGS.pitch);
  s.volume = clamp(s.volume, 0.2, 1, DEFAULT_SETTINGS.volume);
  s.holdAfterSec = clamp(s.holdAfterSec, 3, 30, DEFAULT_SETTINGS.holdAfterSec);
  s.yourTurnAfterSec = clamp(s.yourTurnAfterSec, 0.6, 5, DEFAULT_SETTINGS.yourTurnAfterSec);
  s.scanIntervalSec = clamp(s.scanIntervalSec, 0.6, 5, DEFAULT_SETTINGS.scanIntervalSec);
  s.fontScale = clamp(s.fontScale, 0.85, 1.6, 1);
  if (!['dark', 'light', 'contrast'].includes(s.theme)) s.theme = 'dark';
  if (!['en', 'hi'].includes(s.uiLang)) s.uiLang = 'en';
  if (!['off', 'switch', 'anywhere'].includes(s.scanMode)) s.scanMode = 'off';
  if (!['', 'this', 'other'].includes(s.callDevice)) s.callDevice = '';
  s.name = String(s.name || '').slice(0, 40);
  const d = s.details && typeof s.details === 'object' ? s.details : {};
  s.details = Object.fromEntries(['phone', 'address', 'dob'].map((k) => [k, String(d[k] || '').slice(0, 160)]));
  return s;
}

/** Digits only; Indian 10-digit mobiles get the +91 country code. */
export function normalizePhone(number) {
  const d = String(number || '').replace(/[^\d+]/g, '');
  const digits = d.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export function smsLink(number, body) {
  const n = String(number || '').replace(/[^\d+]/g, '');
  return `sms:${n}?body=${encodeURIComponent(body)}`;
}

export function whatsappLink(number, body) {
  const n = normalizePhone(number);
  return `https://wa.me/${n}?text=${encodeURIComponent(body)}`;
}

/**
 * Number plus menu keys separated by pauses (each comma is about two seconds on Android dialers),
 * so a known phone menu is navigated without any in-call keypad access.
 */
export function dialString(number, menu = '') {
  const n = String(number || '').replace(/[^\d+]/g, '');
  const keys = String(menu || '').replace(/[^\d*#]/g, '').split('');
  if (!n) return '';
  return keys.length ? `${n},,${keys.join(',')}` : n;
}

export function telLink(number) {
  return `tel:${String(number || '').replace(/[^\d+*#]/g, '')}`;
}

export const DEFAULT_CONTACTS = [
  { id: 'k1', name: 'Bank', number: '', scenario: 'bank', icon: '🏦' },
  { id: 'k2', name: 'Clinic', number: '', scenario: 'clinic', icon: '🩺' },
  { id: 'k3', name: 'Delivery', number: '', scenario: 'delivery', icon: '📦' },
];
