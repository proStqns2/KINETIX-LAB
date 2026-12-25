/** Sert le build de production en local, avec les mêmes règles que Vercel. */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, gzip } from 'node:zlib';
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
const brotli = promisify(brotliCompress);
const gzipAsync = promisify(gzip);
const compressedCache = new Map();

/** Partage la compression des chunks entre les pages et les workers du preview. */
const compressed = (target, encoding) => {
  const stat = statSync(target);
  const key = `${target}:${stat.mtimeMs}:${stat.size}:${encoding}`;
  const cached = compressedCache.get(key);
  if (cached) return cached;
  const pending = readFile(target).then((data) => (encoding === 'br' ? brotli(data) : gzipAsync(data)));
  compressedCache.set(key, pending);
  pending.catch(() => {
    if (compressedCache.get(key) === pending) compressedCache.delete(key);
  });
  return pending;
};

createServer(async (req, res) => {
  try {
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
    const encoding = accepts.includes('br') ? 'br' : accepts.includes('gzip') ? 'gzip' : null;
    if (!encoding) return res.end(readFileSync(target));
    const data = await compressed(target, encoding);
    res.setHeader('Content-Encoding', encoding);
    return res.end(data);
  } catch (error) {
    console.error('Erreur du preview local.', error);
    if (!res.headersSent) res.writeHead(500);
    return res.end();
  }
}).listen(PORT, '0.0.0.0', () => console.log(`http://localhost:${PORT}`));
