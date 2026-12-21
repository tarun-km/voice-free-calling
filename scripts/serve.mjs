// Static server for the web app (development and screenshots). Binds to 127.0.0.1 only.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../app/', import.meta.url)));
const PORT = Number(process.env.PORT ?? 8080);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.gz': 'application/gzip',
};

/** Resolves to the origin once listening (used by the end-to-end test). */
export const ready = new Promise((resolve) => {
http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    const path = decodeURIComponent(u.pathname);
    if (path === '/__frame') {
      // Exact-size device frame for headless screenshots: /__frame?w=412&h=915&src=/?demo=1
      const w = Number(u.searchParams.get('w')) || 412;
      const h = Number(u.searchParams.get('h')) || 915;
      const src = (u.searchParams.get('src') || '/').replace(/"/g, '');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(`<!doctype html><body style="margin:0;background:#000"><iframe src="${src.startsWith('/') ? src : '/'}" style="border:0;width:${w}px;height:${h}px;display:block"></iframe></body>`);
    }
    if (path === '/__banner') {
      // README banner: the real app, live, in four frames.
      const f = (q, x, y) => `<div style="position:absolute;left:${x}px;top:${y}px;width:412px;height:892px;border-radius:58px;overflow:hidden;background:#000;box-shadow:0 0 0 13px #000,0 46px 80px rgba(0,0,0,.35)"><iframe src="/?demo=1&device=phone&${q}" style="border:0;width:412px;height:892px"></iframe></div>`;
      const c = (x, y, r, bg) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${r}px;height:${r}px;border-radius:50%;background:${bg};opacity:.8"></div>`;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(`<!doctype html><body style="margin:0;width:2000px;height:1072px;overflow:hidden;position:relative;background:#e1ff01">
        ${c(-150, 70, 930, 'repeating-linear-gradient(90deg,#000 0 3px,transparent 3px 12px)')}${c(1220, 150, 930, 'radial-gradient(#000 3px,transparent 3.6px) 0 0/17px 17px')}
        ${f('profile=typing&seed=1&name=Asha', 90, 118)}${f('profile=deaf&route=talk&turn=theirs&type=0', 558, 60)}${f('profile=typing&route=talk', 1026, 118)}${f('profile=pictures&route=talk&lang=hi&ui=hi', 1494, 60)}</body>`);
    }
    let file = normalize(join(ROOT, path === '/' ? 'index.html' : path));
    if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(PORT, '127.0.0.1', function () {
  const origin = `http://127.0.0.1:${this.address().port}`;
  console.log(`Voice-Free Calling: ${origin}`);
  resolve(origin);
});
});
