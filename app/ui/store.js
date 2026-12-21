// Local persistence. Everything stays in this device's storage.
import { normalizeSettings, DEFAULT_CONTACTS } from '../core/settings.js';
import { newInstallId } from '../core/experiments.js';

const KEYS = {
  settings: 'vfc.settings',
  contacts: 'vfc.contacts',
  custom: 'vfc.customPhrases',
  history: 'vfc.history',
  events: 'vfc.events',
  learned: 'vfc.learned',
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function loadState() {
  const settings = normalizeSettings(read(KEYS.settings, {}));
  if (!settings.installId) settings.installId = newInstallId();
  return {
    settings,
    contacts: read(KEYS.contacts, DEFAULT_CONTACTS),
    custom: read(KEYS.custom, []),
    history: read(KEYS.history, []),
    events: read(KEYS.events, []),
    learned: read(KEYS.learned, []),
  };
}

export function save(name, value) {
  try {
    localStorage.setItem(KEYS[name], JSON.stringify(value));
  } catch {
    // Storage full or blocked: the app keeps working for this session.
  }
}

export function clearAll() {
  for (const k of Object.values(KEYS)) localStorage.removeItem(k);
}
