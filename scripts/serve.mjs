/** Sert le build de production en local, avec les mêmes règles que Vercel. */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { createBrotliCompress, createGzip } from 'node:zlib';
import api from '../services/api/dist/index.mjs';
import { IMMUTABLE, REVALIDATE, securityHeaders } from './headers.mjs';

const ROOT = 'apps/web/dist';
const PORT = Number(process.env.PORT) || 4173;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};
const COMPRESSED = new Set(['.html', '.js', '.css', '.svg', '.txt']);
if (!existsSync(join(ROOT, 'index.html'))) throw new Error('Lancez « pnpm build » avant « pnpm serve ».');
const headers = securityHeaders({ framable: process.env.FRAMABLE === '1' });

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://local').pathname);
  for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
  if (path === '/api' || path.startsWith('/api/')) return api(req, res);

  const file = join(ROOT, normalize(path));
  const found =
    file.startsWith(ROOT) && !path.startsWith('/.') && existsSync(file) && statSync(file).isFile();
  if (!found && path.startsWith('/assets/')) return res.writeHead(404).end();
  const target = found ? file : join(ROOT, 'index.html');
  const type = extname(target);
  res.setHeader('Content-Type', TYPES[type] ?? 'application/octet-stream');
  res.setHeader('Cache-Control', found && path.startsWith('/assets/') ? IMMUTABLE : REVALIDATE);
  const accepts = req.headers['accept-encoding'] ?? '';
  if (!COMPRESSED.has(type)) return createReadStream(target).pipe(res);
  if (accepts.includes('br')) {
    res.setHeader('Content-Encoding', 'br');
    return createReadStream(target).pipe(createBrotliCompress()).pipe(res);
  }
  if (accepts.includes('gzip')) {
    res.setHeader('Content-Encoding', 'gzip');
    return createReadStream(target).pipe(createGzip()).pipe(res);
  }
  return res.end(readFileSync(target));
}).listen(PORT, '0.0.0.0', () => console.log(`http://localhost:${PORT}`));
