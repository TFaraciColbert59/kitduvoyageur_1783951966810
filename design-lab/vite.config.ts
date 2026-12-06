import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

const root = import.meta.dirname;

// design-lab : maquette + catalogue isolés. Aucune dépendance à Next, Supabase ou aux routes de prod.
export default defineConfig({
  root,
  base: './',
  plugins: [react()],
  // Isolé du postcss/Tailwind de l'app (sinon Vite remonte jusqu'au postcss.config.cjs racine).
  css: { postcss: { plugins: [] } },
  resolve: { alias: { '@lab': resolve(root, 'src') } },
  server: { port: 4300, strictPort: true, host: '127.0.0.1' },
  preview: { port: 4301, strictPort: true, host: '127.0.0.1' },
  build: {
    outDir: resolve(root, 'dist'),
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: { index: resolve(root, 'index.html'), catalog: resolve(root, 'catalog.html') },
      output: { manualChunks: (id: string) => (id.includes('maplibre-gl') ? 'maplibre' : undefined) },
    },
  },
});
