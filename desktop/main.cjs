// Voice-Free Calling for Windows (Electron).
// The same web app as Android and the PWA, served from a private app:// scheme, plus two desktop
// services: offline captions (Vosk models downloaded once, then fully offline) and Windows OneCore
// voices (Hindi, Tamil, Telugu, ... installed in Windows settings) for languages the browser engine lacks.
const { app, BrowserWindow, protocol, net, ipcMain, shell, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const https = require('node:https');
const { pathToFileURL } = require('node:url');
const { execFile, spawn } = require('node:child_process');

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

const APP_DIR = path.join(__dirname, '..', 'app');
const dataDir = (...p) => path.join(app.getPath('userData'), ...p);

// Offline caption models (Apache-2.0, alphacephei.com). Small models suited to laptops.
const MODELS = {
  en: { name: 'vosk-model-small-en-in-0.4', size: '36 MB', url: 'https://alphacephei.com/vosk/models/vosk-model-small-en-in-0.4.zip' },
  hi: { name: 'vosk-model-small-hi-0.22', size: '42 MB', url: 'https://alphacephei.com/vosk/models/vosk-model-small-hi-0.22.zip' },
};
const langKey = (bcp47) => String(bcp47 || '').split('-')[0].toLowerCase();
const modelFile = (m) => dataDir('models', `${m.name}.tar.gz`);

function inside(root, rel) {
  const file = path.normalize(path.join(root, rel));
  return file.startsWith(root) ? file : null;
}

function serve() {
  protocol.handle('app', (req) => {
    const u = new URL(req.url);
    const rel = decodeURIComponent(u.pathname);
    let file = null;
    if (u.host === 'models') file = inside(dataDir('models'), rel);
    else if (u.host === 'tts') file = inside(dataDir('tts'), rel);
    else file = inside(APP_DIR, rel === '/' ? 'index.html' : rel);
    if (!file || !fs.existsSync(file)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
}

let win = null;
function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 860,
    minWidth: 380,
    minHeight: 560,
    backgroundColor: '#000000',
    title: 'Voice-Free Calling',
    icon: path.join(APP_DIR, 'assets', 'icons', 'icon-512.png'),
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: true },
  });
  win.removeMenu();
  const query = process.argv.find((a) => a.startsWith('--route=')) ? `?${process.argv.find((a) => a.startsWith('--route=')).slice(2)}` : '';
  win.loadURL(`app://local/index.html${query}`);
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?|sms|tel|mailto):/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); }
  });
}

// ------------------------------------------------------------------ captions (Vosk)
ipcMain.handle('asr:status', (_e, bcp47) => {
  const m = MODELS[langKey(bcp47)];
  return { supported: !!m, languages: Object.keys(MODELS), downloaded: !!m && fs.existsSync(modelFile(m)), size: m?.size };
});

ipcMain.handle('asr:modelUrl', (_e, bcp47) => {
  const m = MODELS[langKey(bcp47)];
  if (!m || !fs.existsSync(modelFile(m))) throw new Error('Model not downloaded');
  return `app://models/${m.name}.tar.gz`;
});

function get(url, dest, onProgress, redirects = 0) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'VoiceFreeCalling-desktop' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects < 5) {
        res.resume();
        return resolve(get(new URL(res.headers.location, url).toString(), dest, onProgress, redirects + 1));
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error(`Download failed: HTTP ${res.statusCode}`)); }
      const total = Number(res.headers['content-length']) || 0;
      let done = 0;
      const out = fs.createWriteStream(dest);
      res.on('data', (c) => { done += c.length; if (total) onProgress(done / total); });
      res.pipe(out);
      out.on('finish', () => out.close(resolve));
      out.on('error', reject);
    }).on('error', reject);
  });
}

const tar = (args, cwd) => new Promise((resolve, reject) => {
  execFile(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), args, { cwd, windowsHide: true }, (err) => (err ? reject(err) : resolve()));
});

async function downloadModel(m, onProgress = () => {}) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'vfc-model-'));
  fs.mkdirSync(dataDir('models'), { recursive: true });
  try {
    const zip = path.join(work, `${m.name}.zip`);
    await get(m.url, zip, (p) => onProgress(Math.min(0.97, p)));
    await tar(['-xf', zip], work); // Windows 10+ tar.exe reads zip archives
    fs.renameSync(path.join(work, m.name), path.join(work, 'model'));
    await tar(['-czf', modelFile(m), 'model'], work); // vosk-browser loads a .tar.gz of a model folder
    onProgress(1);
    return true;
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

ipcMain.handle('asr:download', async (e, bcp47) => {
  const m = MODELS[langKey(bcp47)];
  if (!m) throw new Error('No offline model for this language');
  return downloadModel(m, (p) => e.sender.send('asr:progress', p));
});

// ------------------------------------------------------------------ Windows OneCore voices
let tts = null;
let ttsReady = null;
let ttsVoices = [];
const ttsPending = new Map();

function startTts() {
  if (ttsReady) return ttsReady;
  ttsReady = new Promise((resolve) => {
    const script = path.join(__dirname, 'winrt-tts.ps1').replace('app.asar', 'app.asar.unpacked');
    tts = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script], { windowsHide: true });
    let buf = '';
    tts.stdout.setEncoding('utf8');
    tts.stdout.on('data', (chunk) => {
      buf += chunk;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line.startsWith('{')) continue;
        let msg;
        try { msg = JSON.parse(line); } catch { continue; }
        if (msg.ready) { ttsVoices = [].concat(msg.voices || []); resolve(true); continue; }
        const p = ttsPending.get(msg.id);
        if (p) { ttsPending.delete(msg.id); p(msg); }
      }
    });
    tts.on('exit', () => { tts = null; ttsReady = null; resolve(false); for (const p of ttsPending.values()) p({ error: 'exited' }); ttsPending.clear(); });
    setTimeout(() => resolve(false), 15000);
  });
  return ttsReady;
}

ipcMain.handle('tts:voices', async () => { await startTts(); return ttsVoices; });

ipcMain.handle('tts:synth', (_e, text, bcp47, rate) => synth(text, bcp47, rate));

async function synth(text, bcp47, rate) {
  if (!(await startTts())) return { error: 'unavailable' };
  fs.mkdirSync(dataDir('tts'), { recursive: true });
  const id = `t${Date.now()}${Math.floor(Math.random() * 1e4)}`;
  const file = dataDir('tts', `${id}.wav`);
  const text64 = Buffer.from(String(text), 'utf8').toString('base64');
  const res = await new Promise((resolve) => {
    ttsPending.set(id, resolve);
    tts.stdin.write(JSON.stringify({ id, text64, lang: bcp47, rate: Number(rate) || 1, file }) + '\n');
  });
  if (res.error) return { error: res.error };
  setTimeout(() => fs.rm(file, { force: true }, () => {}), 120000);
  return { url: `app://tts/${id}.wav`, bytes: fs.statSync(file).size };
}

// ------------------------------------------------------------------ self-test (CI and release checks)
//   electron . --selftest [--selftest-wav=C:\path\speech.wav]
async function runSelftest() {
  const r = {};
  await new Promise((res) => setTimeout(res, 1500));
  r.ui = await win.webContents.executeJavaScript(`({ title: document.title, rendered: !!document.querySelector('#app main, #app .talk'), bridge: typeof window.vfcDesktop })`);
  r.voices = (await startTts()) ? ttsVoices.map((v) => v.lang) : [];
  if (r.voices.length) r.tts = await synth('Voice-Free Calling self test.', r.voices[0], 1);
  const wav = process.argv.find((a) => a.startsWith('--selftest-wav='))?.slice('--selftest-wav='.length);
  if (wav) {
    const m = MODELS.en;
    if (!fs.existsSync(modelFile(m))) await downloadModel(m);
    fs.mkdirSync(dataDir('tts'), { recursive: true });
    fs.copyFileSync(wav, dataDir('tts', 'selftest.wav'));
    const started = Date.now();
    r.asr = await win.webContents.executeJavaScript(`(async () => {
      const m = await import('./platform/vosk.js');
      const ab = await (await fetch('app://tts/selftest.wav')).arrayBuffer();
      const buf = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(ab);
      return m.transcribeSamples('app://models/${m.name}.tar.gz', buf.getChannelData(0), buf.sampleRate);
    })()`);
    r.asrMs = Date.now() - started;
  }
  r.ok = r.ui.rendered && r.ui.bridge === 'object' && (!r.tts || !r.tts.error) && (!wav || !!r.asr);
  return r;
}

ipcMain.handle('open-external', (_e, url) => {
  if (/^(https?|sms|tel|mailto):/i.test(url)) return shell.openExternal(url);
  return false;
});

// ------------------------------------------------------------------ lifecycle
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(['media', 'clipboard-sanitized-write', 'speaker-selection', 'screen-wake-lock'].includes(permission)));
    session.defaultSession.setPermissionCheckHandler((_wc, permission) => ['media', 'clipboard-sanitized-write', 'screen-wake-lock'].includes(permission));
    serve();
    createWindow();
    if (process.argv.includes('--selftest')) {
      win.webContents.once('did-finish-load', () => {
        runSelftest()
          .then((r) => { process.stdout.write(`SELFTEST ${JSON.stringify(r)}\n`); app.exit(r.ok ? 0 : 1); })
          .catch((err) => { process.stdout.write(`SELFTEST {"ok":false,"error":${JSON.stringify(String(err?.stack || err))}}\n`); app.exit(1); });
      });
    }
  });
  app.on('window-all-closed', () => { tts?.kill(); app.quit(); });
}
