/** Poids gzip des chunks initiaux Next.js ; les imports à la demande restent hors du budget initial. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const DIST = 'apps/web/.next';
const manifestPath = `${DIST}/build-manifest.json`;
if (!existsSync(manifestPath)) throw new Error('Lancez « pnpm build » avant ce contrôle.');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const pages = manifest.pages ?? {};
const KB = 1024;
const size = (file) => gzipSync(readFileSync(`${DIST}/${file}`), { level: 9 }).length;
const appFiles = pages['/_app'] ?? [];

function weigh(route) {
  const entry = pages[route];
  if (!entry) throw new Error(`Route Next.js introuvable dans le manifeste : ${route}`);
  const files = [...new Set([...(manifest.polyfillFiles ?? []), ...appFiles, ...entry])];
  const js = files.filter((file) => file.endsWith('.js')).reduce((sum, file) => sum + size(file), 0);
  const css = files.filter((file) => file.endsWith('.css')).reduce((sum, file) => sum + size(file), 0);
  return { js, css };
}

// Next.js ajoute son runtime React/Webpack au socle commun ; les budgets incluent ce socle,
// tandis que Monaco, React Flow et les workers restent explicitement différés ci-dessous.
const checks = [
  ['/', 250],
  ['/spark', 250],
  ['/agents', 300],
  ['/system-design/modeling-agents', 300],
  ['/system-design/modeling-agents/n8n', 300],
  ['/system-design/modeling-agents/newflow', 300],
  ['/status', 250],
  // Les routes « bientôt » partagent le même composant et le même chunk.
  ['/system-design', 250],
];
let failed = false;
console.log('Page                              JS gzip   budget   CSS gzip   budget');
for (const [route, budget] of checks) {
  const { js, css } = weigh(route);
  const ok = js <= budget * KB && css <= 40 * KB;
  failed ||= !ok;
  const kb = (n) => `${(n / KB).toFixed(1)} Ko`;
  console.log(
    `${route.padEnd(32)} ${kb(js).padStart(9)} ${`${budget} Ko`.padStart(8)} ${kb(css).padStart(10)} ${'40 Ko'.padStart(8)}  ${ok ? 'conforme' : 'DÉPASSÉ'}`,
  );
}

// Signale les chunks lourds sans les compter dans le chargement initial des routes.
const initial = new Set([...appFiles, ...Object.values(pages).flat()]);
const chunkDir = `${DIST}/static/chunks`;
const deferred = readdirSync(chunkDir, { recursive: true })
  .map(String)
  .filter((file) => file.endsWith('.js') && !initial.has(`static/chunks/${file}`))
  .map((file) => ({ file, bytes: size(`static/chunks/${file}`) }))
  .sort((a, b) => b.bytes - a.bytes)
  .slice(0, 5);
for (const chunk of deferred)
  console.log(`+ ${chunk.file.padEnd(29)} ${(chunk.bytes / KB).toFixed(1)} Ko (à la demande)`);
if (failed) process.exit(1);
