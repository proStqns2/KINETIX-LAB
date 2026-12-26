/** Poids gzip réels de chaque page, d'après le manifeste de Vite. Échoue si un budget est dépassé. */
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const DIST = 'apps/web/dist';
if (!existsSync(`${DIST}/.vite/manifest.json`)) throw new Error('Lancez « pnpm build » avant ce contrôle.');
const manifest = JSON.parse(readFileSync(`${DIST}/.vite/manifest.json`, 'utf8'));
const KB = 1024;
const size = (file) => gzipSync(readFileSync(`${DIST}/${file}`), { level: 9 }).length;

/** Retrouve aussi les entrées lazy nommées `_page-…` quand Vite omet leur façade source. */
const resolveEntry = (key) => {
  if (manifest[key]) return key;
  if (!key.startsWith('src/') || !key.includes('/')) return key;
  const directory = key.slice(0, key.lastIndexOf('/'));
  const candidates = Object.keys(manifest).filter(
    (candidate) =>
      !manifest[candidate].isEntry &&
      (manifest[candidate].dynamicImports ?? []).some((next) => next.startsWith(`${directory}/`)),
  );
  return candidates.length === 1 ? candidates[0] : key;
};

/** Fichiers chargés par une entrée : ses imports statiques, pas ses imports à la demande. */
function closure(key, seen = new Set()) {
  const resolved = resolveEntry(key);
  if (!manifest[resolved]) throw new Error(`Entrée Vite introuvable : ${key}`);
  if (seen.has(resolved)) return seen;
  seen.add(resolved);
  for (const next of manifest[resolved]?.imports ?? []) closure(next, seen);
  return seen;
}
const weigh = (...keys) => {
  const js = new Set();
  const css = new Set();
  for (const key of keys)
    for (const k of closure(key)) {
      if (manifest[k].file.endsWith('.js')) js.add(manifest[k].file);
      for (const f of manifest[k].css ?? []) css.add(f);
    }
  const sum = (set) => [...set].reduce((total, f) => total + size(f), 0);
  return { js: sum(js), css: sum(css) };
};

const CANVAS = 'src/features/workflow/canvas.tsx';
const page = (name) => `src/features/${name}/page.tsx`;
const workflowPage = (name) => `src/features/workflow/${name}.tsx`;
const soonPage = page('soon');
/** Rollup renomme l'éditeur, partagé avec le canevas : on le retrouve par ce qu'il charge à la demande. */
const editor = Object.keys(manifest).find((k) => manifest[k].dynamicImports?.includes(CANVAS));
if (!editor) throw new Error("L'éditeur de workflows est introuvable dans le manifeste.");
const checks = [
  ['/', 170, ['index.html']],
  ['/spark', 170, ['index.html', page('spark')]],
  ['/agents', 250, ['index.html', page('agents')]],
  ['/system-design/modeling-agents', 250, ['index.html', editor]],
  ['/system-design/modeling-agents/n8n', 250, ['index.html', workflowPage('n8n-page')]],
  ['/system-design/modeling-agents/newflow', 250, ['index.html', workflowPage('newflow-page')]],
  ['/status', 170, ['index.html', page('status')]],
  // Toutes les routes « bientôt » partagent ce chunk : une route représentative suffit.
  ['/cinematique', 170, ['index.html', soonPage]],
];
/** Bibliothèques lourdes, chargées après la coque. Affichées pour information, sans budget. */
const deferred = [['Canevas React Flow', CANVAS, editor]];
let failed = false;
console.log('Page                              JS gzip   budget   CSS gzip   budget');
for (const [name, budget, keys] of checks) {
  const { js, css } = weigh(...keys);
  const ok = js <= budget * KB && css <= 40 * KB;
  failed ||= !ok;
  const kb = (n) => `${(n / KB).toFixed(1)} Ko`;
  console.log(
    `${name.padEnd(32)} ${kb(js).padStart(9)} ${`${budget} Ko`.padStart(8)} ${kb(css).padStart(10)} ${'40 Ko'.padStart(8)}  ${ok ? 'conforme' : 'DÉPASSÉ'}`,
  );
}
for (const [name, key, host] of deferred) {
  const total = weigh('index.html', host, key).js - weigh('index.html', host).js;
  console.log(`${`+ ${name}`.padEnd(32)} ${`${(total / KB).toFixed(1)} Ko`.padStart(9)}  (à la demande)`);
}
if (failed) process.exit(1);
