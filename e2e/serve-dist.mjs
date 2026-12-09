/**
 * Serves the exported Expo web build (dist/) for Playwright.
 * Run `npx expo export --platform web` first.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const port = Number(process.env.PORT) || 8082;

const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

createServer(async (req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const requested = normalize(join(root, urlPath === '/' ? 'index.html' : urlPath));
  const file = requested.startsWith(normalize(root)) ? requested : join(root, 'index.html');
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    // SPA fallback for unknown paths.
    try {
      const data = await readFile(join(root, 'index.html'));
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end('dist/ not found - run: npx expo export --platform web');
    }
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Serving dist/ on http://127.0.0.1:${port}`);
});
