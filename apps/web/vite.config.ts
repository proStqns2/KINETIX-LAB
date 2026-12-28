import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./', import.meta.url));

export default defineConfig({
  root,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': `${root}src`,
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    minify: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-router': ['@tanstack/react-router'],
          'vendor-three': ['three', '@react-three/fiber', '@react-three/drei'],
          'vendor-cad': ['manifold-3d'],
          'vendor-monaco': ['monaco-editor'],
          'vendor-graph': ['@xyflow/react', 'elkjs'],
          'vendor-state': ['zustand', 'zundo', 'immer'],
        },
      },
    },
  },
});
