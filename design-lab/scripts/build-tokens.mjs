#!/usr/bin/env node
/**
 * design-lab/scripts/build-tokens.mjs
 * Source unique : src/design/bank.ts (cœur, existant) + design-lab/tokens/lab.tokens.json (extension cible, DTCG).
 * Sorties (générées, ne pas éditer) :
 *   design-lab/tokens/dist/lkdv.tokens.json   — DTCG complet (cœur + extension), chaque jeton porte $extensions.com.lkdv.{source,bankPath,cssVar}
 *   design-lab/src/generated/tokens.css       — variables CSS + modes [data-contrast=more] [data-transparency=reduced] [data-motion=reduced]
 *   design-lab/src/generated/tokens.ts        — objet typé pour le JS (carte, catalogue)
 * --check : échoue si une sortie diffère de ce qui serait généré (anti-divergence, branché dans npm run lab:verify).
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { bank } from '../../src/design/bank.ts';

const here = import.meta.dirname;
const lab = JSON.parse(readFileSync(resolve(here, '../tokens/lab.tokens.json'), 'utf8'));
const check = process.argv.includes('--check');

const tok = (value, type, bankPath, description) => ({
  $value: value, $type: type,
  ...(description ? { $description: description } : {}),
  $extensions: { 'com.lkdv': { source: bankPath ? 'src/design/bank.ts' : 'design-lab/tokens/lab.tokens.json', ...(bankPath ? { bankPath } : {}) } },
});
const px = (n) => `${n}px`;

// ---- Cœur : dérivé de bank.ts (aucune valeur recopiée à la main) ----
const core = {
  color: {
    surface: Object.fromEntries(Object.entries(bank.surfaces).map(([k, v]) => [k, tok(v, 'color', `surfaces.${k}`)])),
    ink: Object.fromEntries(Object.entries(bank.inks).map(([k, v]) => [k, tok(v, 'color', `inks.${k}`)])),
    brand: Object.fromEntries(Object.entries(bank.brand).filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, tok(v, 'color', `brand.${k}`)])),
    status: Object.fromEntries(Object.entries(bank.brand.status).map(([s, c]) => [s, Object.fromEntries(Object.entries(c).map(([k, v]) => [k, tok(v, 'color', `brand.status.${s}.${k}`)]))])),
  },
  glass: Object.fromEntries(['clear', 'regular', 'prominent', 'capsule'].map((lvl) => [lvl, {
    bg: tok(bank.glass[lvl].bg, 'color', `glass.${lvl}.bg`),
    blur: tok(bank.glass[lvl].blur, 'dimension', `glass.${lvl}.blur`),
    saturate: tok(bank.glass[lvl].sat, 'string', `glass.${lvl}.sat`),
    ...(bank.glass[lvl].reducedBg ? { reducedBg: tok(bank.glass[lvl].reducedBg, 'color', `glass.${lvl}.reducedBg`) } : {}),
  }])),
  shadow: {
    rim: tok(bank.glass.rimShadow, 'shadow', 'glass.rimShadow'),
    rimInner: tok(bank.glass.rimInner, 'shadow', 'glass.rimInner'),
    highlight: tok(bank.glass.highlight, 'shadow', 'glass.highlight'),
    float: tok(bank.glass.shadow, 'shadow', 'glass.shadow'),
    elevated: tok(bank.glass.shadowElevated, 'shadow', 'glass.shadowElevated'),
  },
  typography: Object.fromEntries(Object.entries(bank.typography.styles).map(([k, s]) => [k, tok({
    fontFamily: k.startsWith('title') || k === 'largeTitle' ? bank.typography.fontFamilies.display : bank.typography.fontFamilies.sans,
    fontSize: px(s.size), lineHeight: px(s.lineHeight), fontWeight: s.weight, letterSpacing: px(s.tracking),
  }, 'typography', `typography.styles.${k}`)])),
  fontFamily: Object.fromEntries(Object.entries(bank.typography.fontFamilies).map(([k, v]) => [k, tok(v, 'fontFamily', `typography.fontFamilies.${k}`)])),
  radius: Object.fromEntries(Object.entries(bank.radii).map(([k, v]) => [k, tok(px(v), 'dimension', `radii.${k}`)])),
  space: Object.fromEntries(Object.entries(bank.spacing).map(([k, v]) => [k, tok(px(v), 'dimension', `spacing.${k}`)])),
  layer: Object.fromEntries(Object.entries(bank.zIndex).map(([k, v]) => [k, tok(v, 'number', `zIndex.${k}`)])),
  motionCore: {
    duration: Object.fromEntries(Object.entries(bank.motion.duration).map(([k, v]) => [k, tok(v, 'duration', `motion.duration.${k}`)])),
    spring: Object.fromEntries(Object.entries(bank.motion.springs ?? {}).map(([k, v]) => [k, tok({ stiffness: v.stiffness, damping: v.damping, mass: v.mass }, 'spring', `motion.springs.${k}`, 'Type non standard DTCG (ressort) — documenté dans docs/handoff/motion.md')])),
    pressScale: tok(bank.motion.pressScale, 'number', 'motion.pressScale'),
  },
};

// ---- Extension lab (cible) ----
function stampLab(node, type) {
  if (node && typeof node === 'object' && '$value' in node) {
    return { ...node, $type: node.$type ?? type, $extensions: { 'com.lkdv': { source: 'design-lab/tokens/lab.tokens.json', status: 'target' } } };
  }
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    if (k === '$type' || k === '$description') { out[k] = v; continue; }
    out[k] = stampLab(v, node.$type ?? type);
  }
  return out;
}
const { $description: _d, ...labRest } = lab;
const extension = stampLab(labRest);
const all = { $description: 'LKDV — jetons DTCG générés (cœur bank.ts + extension design-lab). NE PAS ÉDITER.', ...core, ...extension };
// fusion color.*
all.color = { ...core.color, ...extension.color };

// ---- Aplatissement → variables CSS ----
const flat = [];
function walk(node, path) {
  if (node && typeof node === 'object' && '$value' in node) { flat.push([path, node]); return; }
  for (const [k, v] of Object.entries(node)) if (!k.startsWith('$')) walk(v, [...path, k]);
}
walk(all, []);
const kebab = (s) => String(s).replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const cssName = (path) => `--${path.map(kebab).join('-')}`;
const cssValue = ([path, t]) => {
  const v = t.$value;
  if (t.$type === 'cubicBezier') return `cubic-bezier(${v.join(', ')})`;
  if (t.$type === 'typography' || t.$type === 'spring') return null;
  return String(v);
};
for (const entry of flat) entry[1].$extensions['com.lkdv'].cssVar = cssValue(entry) === null ? null : cssName(entry[0]);

const lines = ['/* Généré par design-lab/scripts/build-tokens.mjs — NE PAS ÉDITER. Source : src/design/bank.ts + design-lab/tokens/lab.tokens.json */', ':root {'];
for (const e of flat) { const v = cssValue(e); if (v !== null) lines.push(`  ${cssName(e[0])}: ${v};`); }
for (const [path, t] of flat.filter(([, t]) => t.$type === 'typography')) {
  const n = cssName(path); const v = t.$value;
  lines.push(`  ${n}-size: calc(${v.fontSize} * var(--text-scale, 1));`, `  ${n}-line: calc(${v.lineHeight} * var(--text-scale, 1));`, `  ${n}-weight: ${v.fontWeight};`, `  ${n}-tracking: ${v.letterSpacing};`);
}
lines.push('}');
lines.push(
  '/* Contraste renforcé */',
  '[data-contrast="more"] {',
  `  --color-ink-label-secondary: ${lab.contrastMore.textSecondary.$value};`,
  `  --color-ink-label-tertiary: ${lab.contrastMore.textSecondary.$value};`,
  `  --color-ink-label-quaternary: ${lab.contrastMore.textSecondary.$value};`,
  `  --color-surface-border: ${lab.contrastMore.border.$value};`,
  `  --color-surface-border-subtle: ${lab.contrastMore.border.$value};`,
  `  --glass-capsule-bg: ${lab.contrastMore.glassBg.$value};`,
  `  --glass-regular-bg: ${lab.contrastMore.glassBg.$value};`,
  `  --glass-clear-bg: ${lab.contrastMore.glassBg.$value};`,
  '}',
  '/* Transparence réduite : le verre devient opaque, pas de flou */',
  '[data-transparency="reduced"] {',
  `  --glass-clear-bg: ${bank.surfaces.surfaceElevated};`,
  `  --glass-regular-bg: ${bank.surfaces.surfaceElevated};`,
  `  --glass-capsule-bg: ${bank.surfaces.surfaceElevated};`,
  `  --glass-prominent-bg: ${bank.glass.prominent.reducedBg};`,
  '  --glass-clear-blur: 0px; --glass-regular-blur: 0px; --glass-capsule-blur: 0px; --glass-prominent-blur: 0px;',
  '}',
  '/* Mouvement réduit : fondus courts, aucun ressort ni déplacement */',
  '[data-motion="reduced"] {',
  '  --motion-duration-sheet: 0ms; --motion-duration-push: 0ms; --motion-duration-map: 0ms;',
  '}',
);
const css = lines.join('\n') + '\n';

const ts = `/* Généré par design-lab/scripts/build-tokens.mjs — NE PAS ÉDITER. */\nexport const tokens = ${JSON.stringify(Object.fromEntries(flat.map(([p, t]) => [p.join('.'), t.$value])), null, 2)} as const;\nexport type TokenPath = keyof typeof tokens;\nexport const cssVar = ${JSON.stringify(Object.fromEntries(flat.map(([p, t]) => [p.join('.'), t.$extensions['com.lkdv'].cssVar])), null, 2)} as const;\n`;
const json = JSON.stringify(all, null, 2) + '\n';

const outputs = [
  [resolve(here, '../tokens/dist/lkdv.tokens.json'), json],
  [resolve(here, '../src/generated/tokens.css'), css],
  [resolve(here, '../src/generated/tokens.ts'), ts],
];
let drift = 0;
for (const [file, content] of outputs) {
  if (check) {
    if (!existsSync(file) || readFileSync(file, 'utf8') !== content) { console.error(`[tokens] DIVERGENCE : ${file} n'est pas à jour → npm run lab:prepare`); drift++; }
  } else { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, content); }
}
if (check && drift) process.exit(1);
console.log(`[tokens] ${flat.length} jetons ${check ? 'vérifiés' : 'générés'} (${flat.filter(([, t]) => t.$extensions['com.lkdv'].bankPath).length} issus de bank.ts).`);
