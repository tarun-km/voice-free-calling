// Regenerate docs/screenshots/*.png from the real app in demo mode (headless Edge/Chrome).
//   npm run screenshots
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { shot } from './shot.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = `${root}docs/screenshots`;
mkdirSync(out, { recursive: true });

// Port 0: the OS picks a free port; the server prints the URL it bound to.
const server = spawn(process.execPath, [`${root}scripts/serve.mjs`], { env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] });
const origin = await new Promise((resolve, reject) => {
  server.stdout.on('data', (d) => { const m = String(d).match(/http:\/\/127\.0\.0\.1:\d+/); if (m) resolve(m[0]); });
  setTimeout(() => reject(new Error('server did not start')), 5000);
});

const base = `${origin}/?demo=1`;
const PHONE = [412, 892];
const WIDE = [1440, 900];
const T = '&route=talk&device=phone';
const shots = [
  ['00-banner', '', [2000, 1072]],
  ['01-welcome', '&obstep=0', PHONE],
  ['02-what-fits-you', '&obstep=1&profile=deaf,typing', PHONE],
  ['03-home', '&profile=typing&seed=1&name=Asha', PHONE],
  ['04-your-turn', `&profile=typing${T}`, PHONE],
  ['05-they-are-talking', `&profile=deaf${T}&turn=theirs&type=0`, PHONE],
  ['06-pictures-hindi', `&profile=pictures${T}&lang=hi&ui=hi`, PHONE],
  ['07-fraud-guard', `&profile=typing${T}&guard=1&type=0`, PHONE],
  ['08-recorded-menu', `&profile=typing${T}&menu=1&type=0`, PHONE],
  ['09-low-vision', `&profile=lowvision,deaf${T}&type=0`, PHONE],
  ['10-one-switch', `&profile=motor${T}&scan=1&type=0`, PHONE],
  ['11-step-by-step', `&profile=simple${T}`, PHONE],
  ['12-light', `&profile=hoh${T}&theme=light&turn=theirs`, PHONE],
  ['13-before-the-call', `&profile=typing${T}&pre=1&name=Asha`, PHONE],
  ['14-is-it-working', '&profile=typing&seed=1&route=insights', PHONE],
  ['15-desktop-call', '&profile=typing&route=talk&turn=theirs&device=desktop', WIDE],
  ['16-desktop-home', '&profile=typing&seed=1&name=Asha', WIDE],
];
const only = process.argv[2]; // npm run screenshots -- 04

try {
  for (const [name, q, [w, h]] of shots.filter(([n]) => !only || n.startsWith(only))) {
    // Headless browsers enforce a minimum window width, so phone sizes render inside an exact-size iframe.
    const url = name === '00-banner' ? `${origin}/__banner` : w > 1000 ? `${base}${q}` : `${origin}/__frame?w=${w}&h=${h}&src=${encodeURIComponent(`/?demo=1${q}`)}`;
    shot(url, `${out}/${name}.png`, w, h, w === 2000 ? 0.9 : w > 1000 ? 1 : 1.5);
    console.log(`docs/screenshots/${name}.png`);
  }
} finally {
  server.kill();
}
