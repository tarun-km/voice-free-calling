// Offline app shell for the web/PWA build. Network-first for HTML, cache-first for everything else.
const CACHE = 'vfc-0.3.1';
const SHELL = [
  './', './index.html', './manifest.webmanifest', './styles/app.css', './assets/icons/icon.svg',
  './assets/fonts/urbanist-latin-wght-normal.woff2',
  './ui/main.js', './ui/store.js', './ui/i18n.js', './ui/icons.js', './ui/icon-paths.js', './ui/labels.js', './ui/needs.js', './ui/dom.js', './ui/scanner.js',
  './ui/views/onboarding.js', './ui/views/home.js', './ui/views/talk.js', './ui/views/phrases.js',
  './ui/views/history.js', './ui/views/insights.js', './ui/views/settings.js',
  './core/phrasebank.js', './core/phrases.js', './core/predict.js', './core/ivr.js', './core/safety.js', './core/turn.js',
  './core/metrics.js', './core/experiments.js', './core/transcript.js', './core/design.js', './core/profiles.js', './core/settings.js',
  './platform/speech.js', './platform/dtmf.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { caches.open(CACHE).then((c) => c.put(req, r.clone())); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) caches.open(CACHE).then((c) => c.put(req, r.clone())); return r; })));
});
