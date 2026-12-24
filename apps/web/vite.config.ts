import { fileURLToPath } from 'node:url';
import { getRequestListener } from '@hono/node-server';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { buildInfo } from '../../scripts/build-info.mjs';

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const heavyPackages = ['three', 'monaco-editor', 'rapier3d', 'manifold-3d', 'elkjs', 'pyodide'];
const heavyChunk = (id: string): string | undefined => {
  for (const name of heavyPackages) {
    if (id.includes(`/node_modules/${name}/`)) return name;
  }
  return undefined;
};

/** En développement, l'API tourne dans le même processus et se recharge avec le code. */
const api = (): Plugin => ({
  name: 'kinetix-api',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (!req.url?.startsWith('/api')) return next();
      try {
        const { app } = await server.ssrLoadModule(at('../../services/api/src/local.ts'));
        await getRequestListener(app.fetch)(req, res);
      } catch (error) {
        next(error);
      }
    });
  },
});

export default defineConfig({
  define: { __BUILD_INFO__: JSON.stringify(buildInfo()) },
  plugins: [react(), tailwindcss(), api()],
  resolve: { alias: { '@': at('./src') } },
  server: { host: '0.0.0.0', port: 5173, allowedHosts: true },
  worker: {
    format: 'es',
    rollupOptions: { output: { manualChunks: heavyChunk } },
  },
  // Dépendances des pages chargées à la demande : préparées d'avance, sinon Vite recharge en pleine visite.
  optimizeDeps: { include: ['@xyflow/react', 'cmdk', 'radix-ui', 'lucide-react', 'zundo', 'zod/mini'] },
  build: {
    target: 'es2022',
    manifest: true,
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        // Ces bibliothèques restent hors du socle, même lorsqu'un atelier les importe.
        // Le test sur le chemin évite de résoudre des packages facultatifs absents du monorepo.
        manualChunks: heavyChunk,
      },
    },
  },
});
