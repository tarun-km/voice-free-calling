// Copy third-party runtime files into app/ (not committed; run by `npm run vendor` and the release builds).
//   Urbanist font (SIL OFL 1.1)  -> app/assets/fonts/   (committed, small)
//   vosk-browser (Apache-2.0)    -> app/vendor/vosk.js  (desktop offline captions, 5.8 MB, git-ignored)
import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const copies = [
  ['node_modules/@fontsource-variable/urbanist/files/urbanist-latin-wght-normal.woff2', 'app/assets/fonts/urbanist-latin-wght-normal.woff2'],
  ['node_modules/vosk-browser/dist/vosk.js', 'app/vendor/vosk.js'],
];

mkdirSync(`${root}app/vendor`, { recursive: true });
mkdirSync(`${root}app/assets/fonts`, { recursive: true });
for (const [from, to] of copies) {
  if (!existsSync(root + from)) {
    console.error(`missing ${from}: run npm install first`);
    process.exit(1);
  }
  copyFileSync(root + from, root + to);
  console.log(`vendored ${to}`);
}
