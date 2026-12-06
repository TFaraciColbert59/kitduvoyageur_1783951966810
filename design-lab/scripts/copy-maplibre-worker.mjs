// Copie le worker MapLibre v6 dans design-lab/public/maplibre (même raison que scripts/atlas/copy-maplibre-worker.mjs).
import { copyFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..', '..');
const src = join(root, 'node_modules', 'maplibre-gl', 'dist');
const dest = join(root, 'design-lab', 'public', 'maplibre');
mkdirSync(dest, { recursive: true });
for (const f of ['maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs', 'maplibre-gl.css']) copyFileSync(join(src, f), join(dest, f));
console.log('[lab] worker MapLibre copié →', dest);
