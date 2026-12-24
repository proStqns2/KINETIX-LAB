/**
 * Écrit `.vercel/output` (Build Output API v3) : fichiers statiques, une fonction pour /api, et les
 * règles de routage. Vercel reprend ce dossier tel quel, quel que soit le préréglage du projet.
 */
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { IMMUTABLE, REVALIDATE, securityHeaders } from './headers.mjs';

const out = '.vercel/output';
const json = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2));

rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/functions/api.func`, { recursive: true });
cpSync('apps/web/dist', `${out}/static`, { recursive: true, filter: (path) => !path.endsWith('.vite') });
cpSync('services/api/dist/index.mjs', `${out}/functions/api.func/index.mjs`);

json(`${out}/functions/api.func/.vc-config.json`, {
  runtime: 'nodejs22.x',
  handler: 'index.mjs',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
  maxDuration: 15,
});
json(`${out}/config.json`, {
  version: 3,
  routes: [
    { src: '/(.*)', headers: securityHeaders(), continue: true },
    { src: '/assets/(.*)', headers: { 'Cache-Control': IMMUTABLE }, continue: true },
    { src: '/api(/.*)?', dest: '/api' },
    { handle: 'filesystem' },
    // Un fichier haché absent doit répondre 404, pas la page d'accueil.
    { src: '/assets/(.*)', status: 404 },
    { src: '/(.*)', headers: { 'Cache-Control': REVALIDATE }, dest: '/index.html' },
  ],
});
console.log('.vercel/output prêt.');
