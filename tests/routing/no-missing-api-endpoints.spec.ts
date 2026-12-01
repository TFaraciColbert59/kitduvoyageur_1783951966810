import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Garde statique P1 : aucune référence `/api/*` dans `src/` ne doit cibler une
 * route API inexistante sous `src/app/api/<route>/route.ts`.
 */

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');
const API_DIR = path.join(SRC_DIR, 'app', 'api');

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs']);

function walkSourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      walkSourceFiles(full, acc);
      continue;
    }
    if (!SOURCE_EXTENSIONS.has(path.extname(entry.name))) continue;
    if (/\.(test|spec)\.[^.]+$/.test(entry.name)) continue;
    acc.push(full);
  }
  return acc;
}

function collectApiRoutes(): string[] {
  const routes: string[] = [];
  for (const file of walkSourceFiles(API_DIR)) {
    if (!/\/route\.(ts|tsx|js|mjs)$/.test(file)) continue;
    const relDir = path.relative(API_DIR, path.dirname(file));
    const segments = relDir ? relDir.split(path.sep) : [];
    routes.push('/api' + (segments.length ? `/${segments.join('/')}` : ''));
  }
  return routes.sort();
}

function matchesApiRoute(apiPath: string, registeredRoutes: readonly string[]): boolean {
  const clean = apiPath.split('?')[0].split('#')[0].replace(/\/+$/, '');
  const parts = clean.split('/');
  for (const route of registeredRoutes) {
    const routeParts = route.split('/');
    let matched = true;
    let j = 0;
    for (let i = 0; i < routeParts.length; i++) {
      const seg = routeParts[i];
      if (seg.startsWith('[[...') || seg.startsWith('[...')) return true;
      if (j >= parts.length) {
        matched = false;
        break;
      }
      if (seg.startsWith('[') && seg.endsWith(']')) {
        j++;
      } else if (seg === parts[j] || parts[j] === 'param') {
        j++;
      } else {
        matched = false;
        break;
      }
    }
    if (matched && j === parts.length) return true;
  }
  return false;
}

interface MissingEndpoint {
  file: string;
  line: number;
  endpoint: string;
}

function findMissingApiEndpoints(): MissingEndpoint[] {
  const registeredRoutes = collectApiRoutes();
  const missing: MissingEndpoint[] = [];
  const literalRe = /(["'`])(\/api\/[^"'`\s]+)\1/g;

  for (const file of walkSourceFiles(SRC_DIR)) {
    const relFile = path.relative(ROOT, file);
    const lines = fs.readFileSync(file, 'utf8').split('\n');

    lines.forEach((line, index) => {
      let match: RegExpExecArray | null;
      literalRe.lastIndex = 0;
      while ((match = literalRe.exec(line)) !== null) {
        const raw = match[2];
        // Ignore concatenation prefixes (e.g. '/api/trips/' + id) and doc wildcards
        if (raw.endsWith('/')) continue;
        if (raw.includes('*') || raw.includes('...') || raw.includes('…')) continue;
        if (raw.includes('//') || /\/\{/.test(raw)) continue;

        const pathOnly = raw
          .split('?')[0]
          .replace(/\$\{(?:qs|query|search|params|isIos[^}]*|suffix)\}$/i, '');
        const normalized = pathOnly.replace(/\$\{[^}]+\}/g, 'param');

        if (!matchesApiRoute(normalized, registeredRoutes)) {
          missing.push({
            file: relFile,
            line: index + 1,
            endpoint: normalized,
          });
        }
      }
    });
  }

  return missing;
}

describe('P1 — intégrité des endpoints /api/* dans src/', () => {
  it('découvre les routes API déclarées sous src/app/api/**/route.ts', () => {
    expect(collectApiRoutes().length).toBeGreaterThan(0);
  });

  it('aucune référence /api/* dans src/ ne pointe vers un endpoint inexistant', () => {
    const missingEndpoints = findMissingApiEndpoints();
    expect(missingEndpoints).toEqual([]);
  });
});
