import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';
const root = import.meta.dirname;
export default defineConfig({
  root,
  resolve: { alias: { '@lab': resolve(root, 'src') } },
  test: { include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'], environment: 'node', testTimeout: 60_000 },
});
