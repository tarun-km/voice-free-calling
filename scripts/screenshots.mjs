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
const PHONE = [412, 915];
const shots = [
  ['01-welcome', '&obstep=0', PHONE],
  ['02-profiles', '&obstep=1&profile=deaf,motor', PHONE],
  ['03-home', '&profile=typing&seed=1&name=Asha', PHONE],
  ['04-call-typing', '&profile=typing&route=talk', PHONE],
  ['05-call-pictures-hindi', '&profile=pictures&route=talk&lang=hi&ui=hi', PHONE],
  ['06-call-deaf-lowvision', '&profile=deaf,lowvision&route=talk', PHONE],
  ['07-call-hard-of-hearing-light', '&profile=hoh&route=talk&theme=light', PHONE],
  ['08-call-simple-guided', '&profile=simple&route=talk', PHONE],
  ['09-call-motor-scanning', '&profile=motor&route=talk&scan=1', PHONE],
  ['10-insights', '&profile=typing&seed=1&route=insights', PHONE],
  ['11-settings', '&profile=typing&route=settings', PHONE],
  ['12-desktop-call', '&profile=typing&route=talk', [1440, 900]],
  ['13-desktop-home', '&profile=typing&seed=1&name=Asha', [1440, 900]],
];

try {
  for (const [name, q, [w, h]] of shots) {
    // Headless browsers enforce a minimum window width, so phone sizes render inside an exact-size iframe.
    const url = w > 1000 ? `${base}${q}` : `${origin}/__frame?w=${w}&h=${h}&src=${encodeURIComponent(`/?demo=1${q}`)}`;
    shot(url, `${out}/${name}.png`, w, h, w > 1000 ? 1 : 1.5);
    console.log(`docs/screenshots/${name}.png`);
  }
} finally {
  server.kill();
}
