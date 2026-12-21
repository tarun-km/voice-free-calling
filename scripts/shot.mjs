// Headless screenshots with the system's Edge or Chrome (no extra dependencies).
//   node scripts/shot.mjs <url> <out.png> <width> <height> [scale]
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const BROWSERS = [
  process.env.CHROME_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

export function browser() {
  const b = BROWSERS.find((p) => existsSync(p));
  if (!b) throw new Error('No Edge or Chrome found; set CHROME_PATH');
  return b;
}

export function shot(url, out, width, height, scale = 2, transparent = false) {
  execFileSync(browser(), [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--mute-audio',
    `--force-device-scale-factor=${scale}`, `--window-size=${width},${height}`, '--virtual-time-budget=4000',
    ...(transparent ? ['--default-background-color=00000000'] : []),
    `--screenshot=${resolve(out)}`, url,
  ], { stdio: 'ignore', timeout: 60000 });
}

if (process.argv[1] && process.argv[1].endsWith('shot.mjs') && process.argv.length >= 6) {
  const [, , url, out, w, h, s] = process.argv;
  shot(url, out, Number(w), Number(h), Number(s || 2));
}
