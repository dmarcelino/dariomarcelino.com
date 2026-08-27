// Zero-dependency static server for local previewing. Not used in production —
// GitHub Pages serves dist/ directly.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.resolve(fileURLToPath(import.meta.url), '../../dist');
const port = Number(process.env.PORT ?? 3000);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const resolveFile = async (urlPath) => {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const candidate = path.join(dist, path.normalize(decoded));
  // Refuse anything that escapes dist/ via ../ traversal.
  if (!candidate.startsWith(dist)) return null;
  try {
    const info = await stat(candidate);
    return info.isDirectory() ? path.join(candidate, 'index.html') : candidate;
  } catch {
    return null;
  }
};

createServer(async (req, res) => {
  const file = await resolveFile(req.url ?? '/');
  try {
    if (!file) throw new Error('not found');
    const body = await readFile(file);
    res.writeHead(200, {
      'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    res.end(body);
  } catch {
    const notFound = await readFile(path.join(dist, '404.html')).catch(() => 'Not found');
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
    res.end(notFound);
  }
}).listen(port, () => console.log(`Serving dist/ on http://localhost:${port}`));
