/** Assemble l'API en un seul fichier Node : dist-api/index.mjs, sans dépendance à installer. */
import { mkdirSync } from 'node:fs';
import { build } from 'esbuild';
import { buildInfo } from './build-info.mjs';

mkdirSync('services/api/dist', { recursive: true });
await build({
  entryPoints: ['services/api/src/vercel.ts'],
  outfile: 'services/api/dist/index.mjs',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  minify: true,
  legalComments: 'none',
  define: { __BUILD_INFO__: JSON.stringify(buildInfo()) },
  logLevel: 'info',
});
