#!/usr/bin/env node
/**
 * LKDV Design & UX Fluidity Guardrail Audit (`npm run design:audit`)
 * Fast static check (< 300ms) enforcing:
 *   1. No pure black (#000, #000000, #101010, #121815) in V2 Liquid Glass stylesheets
 *   2. No `.xp20-root` applied inside portaled `ExplorerNestedSubDrawer` consumers
 *   3. Zero new raw `body.classList.*('lkdv-dialog-open')` / `document.body.style.overflow =` outside `src/lib/ui/overlayStack.ts`
 *   4. Zero new hardcoded `z-index > 750` outside documented ratchet baseline
 *   5. Zero `will-change: height` / `will-change: width` (strict zero-tolerance)
 *   6. Zero new `<AnimatePresence mode="wait">` outside documented ratchet baseline
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BASELINE_PATH = path.join(ROOT, 'scripts/agent/design-audit-baseline.json');
const WRITE_BASELINE = process.argv.includes('--write-baseline');

const V2_CSS_FILES = [
  'src/styles/carnet-v2.css',
  'src/styles/carnet-v2-lenses.css',
  'src/components/clubs/drawer/club-drawers-v2.css',
  'src/styles/communaute-v2.css',
];

const PURE_BLACK_RE = /(?:#000000|#000(?![0-9a-fA-F])|#101010|#121815)\b/g;
const RAW_BODY_LOCK_RE =
  /classList\.(?:add|remove|toggle)\(\s*['"]lkdv-dialog-open['"]|document\.body\.style\.overflow\s*=/;
const HIGH_Z_RE = /(?:z-index\s*:\s*|zIndex\s*:\s*|z-\[)(\d+)/g;
const LAYOUT_WILL_CHANGE_RE =
  /(?:will-change\s*:\s*[^;\n}]*(?:\bheight\b|\bwidth\b)|willChange\s*:\s*['"][^'"]*(?:\bheight\b|\bwidth\b)[^'"]*['"])/;
const ANIMATE_PRESENCE_WAIT_RE =
  /<AnimatePresence\b[^>]*\bmode\s*=\s*(?:['"]wait['"]|\{\s*['"]wait['"]\s*\})/gs;

const OVERLAY_STACK_FILE = 'src/lib/ui/overlayStack.ts';

function walkSrc(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === '__tests__' || ent.name === 'node_modules') continue;
      walkSrc(full, out);
    } else if (
      /\.(?:ts|tsx|js|jsx|css)$/.test(ent.name) &&
      !/\.(?:test|spec)\./.test(ent.name)
    ) {
      out.push(full);
    }
  }
  return out;
}

function recordMatch(map, rel, lineNum, snippet) {
  if (!map[rel]) map[rel] = [];
  map[rel].push({ line: lineNum, snippet });
}

let issues = 0;

console.log('=== LKDV Design Bible & Fluidity Audit ===');

// 1. Pure black in V2 Liquid Glass stylesheets
for (const rel of V2_CSS_FILES) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) continue;
  const lines = fs.readFileSync(full, 'utf8').split('\n');
  let inMaskDecl = false;
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('//')) return;
    if (/(?:-webkit-)?mask-image\s*:/.test(trimmed)) inMaskDecl = true;
    if (!inMaskDecl) {
      const m = line.match(PURE_BLACK_RE);
      if (m) {
        console.error(`❌ Pure black forbidden in ${rel}:${idx + 1} → ${m.join(', ')}`);
        issues++;
      }
    }
    if (inMaskDecl && trimmed.includes(';')) inMaskDecl = false;
  });
}

// 2. Portaled .xp20-root leak check
const summarySubDrawer = path.join(
  ROOT,
  'src/features/explorer-v2/redesign/summary/SummaryExpertAnalysisSubDrawer.tsx',
);
if (fs.existsSync(summarySubDrawer)) {
  const src = fs.readFileSync(summarySubDrawer, 'utf8');
  if (src.includes('xp20-root')) {
    console.error(
      '❌ Forbidden `.xp20-root` found in SummaryExpertAnalysisSubDrawer.tsx (must use `.xp20-exp-scope`).',
    );
    issues++;
  }
}

// 3–6. UX Fluidity guardrails across src/
const srcRoot = path.join(ROOT, 'src');
const allFiles = fs.existsSync(srcRoot) ? walkSrc(srcRoot).sort() : [];

const found = {
  rawBodyLock: {},
  highZIndex: {},
  layoutWillChange: {},
  animatePresenceWait: {},
};

for (const full of allFiles) {
  const rel = path.relative(ROOT, full).replace(/\\/g, '/');
  const content = fs.readFileSync(full, 'utf8');
  const lines = content.split('\n');

  lines.forEach((raw, idx) => {
    const line = raw.trim();
    if (!line || line.startsWith('//') || line.startsWith('*') || line.startsWith('/*')) return;

    // Rule 3: Raw body scroll lock / lkdv-dialog-open outside overlayStack.ts
    if (rel !== OVERLAY_STACK_FILE && RAW_BODY_LOCK_RE.test(line)) {
      recordMatch(found.rawBodyLock, rel, idx + 1, line.slice(0, 120));
    }

    // Rule 4: Hardcoded z-index > 750
    for (const m of line.matchAll(HIGH_Z_RE)) {
      const z = Number(m[1]);
      if (z > 750) {
        recordMatch(found.highZIndex, rel, idx + 1, `z=${z} (${line.slice(0, 100)})`);
      }
    }

    // Rule 5: will-change: height / width
    if (LAYOUT_WILL_CHANGE_RE.test(line)) {
      recordMatch(found.layoutWillChange, rel, idx + 1, line.slice(0, 120));
    }
  });

  // Rule 6: <AnimatePresence mode="wait"> (supports single and multi-line JSX)
  for (const m of content.matchAll(ANIMATE_PRESENCE_WAIT_RE)) {
    const before = content.slice(0, m.index);
    const lineNum = before.split('\n').length;
    recordMatch(
      found.animatePresenceWait,
      rel,
      lineNum,
      m[0].replace(/\s+/g, ' ').slice(0, 120),
    );
  }
}

if (WRITE_BASELINE) {
  const toCountMap = (rec) =>
    Object.fromEntries(
      Object.entries(rec)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, arr]) => [k, arr.length]),
    );
  const nextBaseline = {
    $comment:
      'Ratchet baseline for LKDV UX Fluidity guardrails (scripts/agent/design-audit.mjs). Counts may only decrease; never add new files or increase counts.',
    rawBodyLock: toCountMap(found.rawBodyLock),
    highZIndex: toCountMap(found.highZIndex),
    layoutWillChange: toCountMap(found.layoutWillChange),
    animatePresenceWait: toCountMap(found.animatePresenceWait),
  };
  fs.writeFileSync(BASELINE_PATH, JSON.stringify(nextBaseline, null, 2) + '\n', 'utf8');
  console.log(`✅ Baseline written to ${path.relative(ROOT, BASELINE_PATH)}`);
  process.exit(0);
}

if (!fs.existsSync(BASELINE_PATH)) {
  console.error(`❌ Missing ratchet baseline: ${path.relative(ROOT, BASELINE_PATH)}`);
  process.exit(1);
}

const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));

function checkRatchet(ruleKey, label, allowBaseline = true) {
  const allowedMap = allowBaseline ? baseline[ruleKey] || {} : {};
  for (const [rel, matches] of Object.entries(found[ruleKey])) {
    const maxAllowed = allowBaseline ? allowedMap[rel] ?? 0 : 0;
    if (matches.length > maxAllowed) {
      const excess = matches.length - maxAllowed;
      console.error(
        `❌ [${ruleKey}] ${label} in ${rel} (${matches.length} found, baseline allows ${maxAllowed}, +${excess} new):`,
      );
      for (const item of matches) {
        console.error(`   L${item.line}: ${item.snippet}`);
      }
      issues += excess;
    }
  }
}

checkRatchet(
  'rawBodyLock',
  'Raw body scroll-lock / lkdv-dialog-open outside overlayStack.ts (use useOverlayEntry / pushOverlay)',
  true,
);
checkRatchet(
  'highZIndex',
  'Hardcoded z-index > 750 outside bank.ts scale (max 750 emergency)',
  true,
);
checkRatchet(
  'layoutWillChange',
  'Forbidden layout will-change (height/width causes compositor thrashing)',
  false,
);
checkRatchet(
  'animatePresenceWait',
  'Forbidden <AnimatePresence mode="wait"> (blocks interaction; use popLayout or crossfade)',
  true,
);

if (issues === 0) {
  console.log(
    '✅ Design Bible & Fluidity audit passed (0 pure-black, 0 .xp20-root leaks, 0 new raw body locks, 0 new z>750, 0 layout will-change, 0 new mode="wait").',
  );
  process.exit(0);
} else {
  console.error(`\n❌ Design Bible & Fluidity audit failed with ${issues} violation(s).`);
  process.exit(1);
}
