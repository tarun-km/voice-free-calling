// Copy the shared web app into the Android project's assets (android/app/src/main/assets/www).
// The desktop-only offline caption engine (app/vendor) and the PWA service worker are left out.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dest = `${root}android/app/src/main/assets/www`;
rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
cpSync(`${root}app`, dest, {
  recursive: true,
  filter: (src) => !/[\\/]app[\\/]vendor([\\/]|$)/.test(src) && !src.endsWith('sw.js'),
});
console.log(`synced web app -> ${dest}`);
