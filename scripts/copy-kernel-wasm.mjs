/**
 * Copie le WASM du noyau de solides (manifold-3d) dans `apps/web/public/`.
 * Le noyau CSG est chargé à la demande par `src/shared/cad/kernel.ts`, jamais dans le bundle initial.
 */
import { copyFileSync, mkdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../apps/web/package.json', import.meta.url));
const source = require.resolve('manifold-3d/manifold.wasm');
const publicDir = fileURLToPath(new URL('../apps/web/public', import.meta.url));
const target = fileURLToPath(new URL('../apps/web/public/manifold.wasm', import.meta.url));

mkdirSync(publicDir, { recursive: true });
copyFileSync(source, target);
const kilobytes = (statSync(target).size / 1024).toFixed(0);
console.log(`Noyau CSG copié vers apps/web/public/manifold.wasm (${kilobytes} Ko).`);
