// Static server for the web app (development and screenshots). Binds to 127.0.0.1 only.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../app/', import.meta.url)));
const PORT = Number(process.env.PORT || 8080);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.gz': 'application/gzip',
};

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
}).listen(PORT, '127.0.0.1', function () { console.log(`Voice-Free Calling: http://127.0.0.1:${this.address().port}`); });
