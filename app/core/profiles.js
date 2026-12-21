// Disability profiles -> one resolved UI configuration.
//
// People pick every profile that fits them ("I am Deaf" + "I have low vision" is common), so profiles
// are combined, not exclusive. Each rule below is a design decision with a reason, documented in
// docs/design-system.md. The resolved config drives layout, sizes, input method and alerts.

export const PROFILES = [
  {
    id: 'typing', icon: '⌨️',
    label: { en: 'I type to talk', hi: 'मैं लिखकर बात करता/करती हूँ' },
    hint: { en: 'I cannot speak, but I can read and type.', hi: 'मैं बोल नहीं सकता/सकती, पर पढ़-लिख सकता/सकती हूँ।' },
  },
  {
    id: 'pictures', icon: '🖼️',
    label: { en: 'I talk with pictures', hi: 'मैं चित्रों से बात करता/करती हूँ' },
    hint: { en: 'Big picture buttons that speak when tapped.', hi: 'बड़े चित्र-बटन जो छूने पर बोलते हैं।' },
  },
  {
    id: 'deaf', icon: '🧏',
    label: { en: 'I am Deaf', hi: 'मैं बधिर हूँ' },
    hint: { en: 'Large live captions, visual and vibration alerts.', hi: 'बड़े लाइव कैप्शन, दिखने और कंपन वाले संकेत।' },
  },
  {
    id: 'hoh', icon: '👂',
    label: { en: 'I hear a little', hi: 'मुझे कम सुनाई देता है' },
    hint: { en: 'I speak myself and read captions.', hi: 'मैं खुद बोलता/बोलती हूँ और कैप्शन पढ़ता/पढ़ती हूँ।' },
  },
  {
    id: 'motor', icon: '✋',
    label: { en: 'I have limited hand movement', hi: 'मेरे हाथ कम चलते हैं' },
    hint: { en: 'Huge buttons, or one switch for everything.', hi: 'बहुत बड़े बटन, या सब कुछ एक स्विच से।' },
  },
  {
    id: 'lowvision', icon: '👁️',
    label: { en: 'I have low vision', hi: 'मुझे कम दिखाई देता है' },
    hint: { en: 'Extra large text and maximum contrast.', hi: 'बहुत बड़ा टेक्स्ट और गहरा कंट्रास्ट।' },
  },
  {
    id: 'simple', icon: '🧩',
    label: { en: 'I want it simple', hi: 'मुझे आसान चाहिए' },
    hint: { en: 'Fewer choices, step-by-step calls.', hi: 'कम विकल्प, क़दम-दर-क़दम कॉल।' },
  },
];

const BASE = {
  layout: 'type', // 'type' | 'symbols' | 'captions'
  captions: 'panel', // 'panel' | 'hero'
  ownVoice: false, // the user speaks with their own voice; our voice is optional
  opening: 'nonSpeaking', // which opening script to speak
  scanning: false,
  prediction: true,
  speakOnTap: false, // phrase tiles speak immediately instead of filling the compose box
  visualAlerts: false,
  vibrate: false,
  theme: null, // null = user's choice
  fontScale: 1,
  captionScale: 1.15,
  targetSize: 56, // px; WCAG 2.5.5 (AAA) asks for 44
  gap: 12,
  columns: 3,
  maxChoices: Infinity,
  reduceMotion: false,
  guided: false,
  confirmEnd: false,
  calm: false, // large single-column home instead of the visual one
  nav: ['home', 'phrases', 'talk', 'history', 'settings'],
};

export function resolveConfig(ids = [], { scanMode = 'off' } = {}) {
  const on = new Set(ids.filter((id) => PROFILES.some((p) => p.id === id)));
  if (on.size === 0) on.add('typing');
  const c = { ...BASE, profiles: [...on] };
  const has = (id) => on.has(id);

  // Input: pictures beat typing for people who chose them; "simple" alone also means pictures.
  if (has('pictures') || (has('simple') && !has('typing') && !has('deaf') && !has('hoh'))) {
    c.layout = 'symbols';
    c.speakOnTap = true;
    c.prediction = false;
  }

  // Hearing: captions become the main surface.
  if (has('deaf') || has('hoh')) {
    c.captions = 'hero';
    c.visualAlerts = true;
    c.vibrate = true;
    c.captionScale = Math.max(c.captionScale, has('deaf') ? 1.45 : 1.3);
  }

  // Hard of hearing alone: the person talks themselves; typing is a backup, captions lead.
  if (has('hoh') && !has('typing') && !has('deaf') && !has('pictures')) {
    c.ownVoice = true;
    c.opening = 'hearing';
    c.layout = c.layout === 'symbols' ? 'symbols' : 'captions';
  }

  if (has('motor')) {
    // Scanning is a choice, not a default: many people with tremor or weak grip press large buttons
    // fine, and tap-anywhere scanning would take that away.
    c.scanning = scanMode !== 'off';
    c.calm = true;
    c.targetSize = Math.max(c.targetSize, 88);
    c.gap = Math.max(c.gap, 20);
    c.columns = Math.min(c.columns, 2);
    c.speakOnTap = true;
    c.reduceMotion = true;
    c.confirmEnd = true;
  }

  if (has('lowvision')) {
    c.theme = 'contrast';
    c.calm = true;
    c.fontScale = Math.max(c.fontScale, 1.4);
    c.captionScale = Math.max(c.captionScale, 1.7);
    c.targetSize = Math.max(c.targetSize, 72);
    c.columns = Math.min(c.columns, 2);
    c.reduceMotion = true;
  }

  if (has('simple')) {
    c.guided = true;
    c.calm = true;
    c.maxChoices = 6;
    c.prediction = false;
    c.reduceMotion = true;
    c.confirmEnd = true;
    c.targetSize = Math.max(c.targetSize, 72);
    c.nav = ['home', 'talk', 'history', 'settings'];
  }

  return c;
}

/** Design metrics for a resolved config, checked in tests and shown in Insights. */
export function designMetrics(c) {
  return {
    targetSizePx: c.targetSize,
    meetsWcagTargetAAA: c.targetSize >= 44,
    bodyTextPx: Math.round(18 * c.fontScale),
    captionTextPx: Math.round(24 * c.captionScale * c.fontScale),
    choicesPerScreen: Number.isFinite(c.maxChoices) ? c.maxChoices : 'unlimited',
    navItems: c.nav.length,
    singleSwitchOperable: c.scanning,
    motionReduced: c.reduceMotion,
  };
}
