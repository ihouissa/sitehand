// A small web server for the demo. Only this computer can open it. No packages needed.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../prototype', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };

export const server = createServer(async (req, res) => {
  const say = (code, text, more = {}) => { res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', ...more }); res.end(text); };
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { return say(400, 'Bad address'); }
  if (path === '/painting') return say(301, '', { Location: '/painting/' });
  const file = normalize(join(root, path.endsWith('/') ? `${path}index.html` : path));
  if (!file.startsWith(root + sep) || file.includes('\0')) return say(403, 'Not allowed');
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  } catch { say(404, 'Not found'); }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 4173;
  server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. Try: PORT=4174 npm start` : e.message); process.exit(1); });
  server.listen(port, '127.0.0.1', () => console.log(`Sitehand is open at http://localhost:${port}\nPress Ctrl+C to stop.`));
}
