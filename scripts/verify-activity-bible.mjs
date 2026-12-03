#!/usr/bin/env node
/**
 * Validateur strict de l'Encyclopédie Mondiale des Activités LKDV ("Opération Caméléon").
 *
 * Vérifie :
 * 1. Le catalogue Open-Data 0 € transversal (`00-open-data-zero-euro-catalog.md`)
 * 2. L'index maître (`ACTIVITY_INTELLIGENCE_BIBLE.md` < 250 lignes) sauf en mode `--squads=`
 * 3. Chacun des 12 volumes d'escouade et chacune des 88 fiches d'activités :
 *    - En-tête `### \`<slugId>\`` présent
 *    - Profondeur substantielle (`>= minCharsPerActivity` caractères)
 *    - Les 10 rubriques numérotées (`1.` à `10.`) présentes
 *    - Au moins un archétype physique valide (et cohérence stricte sur eau sans téléphone / souterrain)
 *    - Les 7 clés de slots polymorphes présentes
 *    - Au moins un tag OpenStreetMap `clé=valeur` ou `N/A_INDOOR` documenté
 *    - Zéro `TODO`, `TBD` ou `À COMPLÉTER`
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '..');

export function validateActivityBible(repoRoot = DEFAULT_REPO_ROOT, options = {}) {
  const errors = [];
  const schemaPath = path.join(
    repoRoot,
    'docs/05-modules-produit/activities/activity-intelligence.schema.json',
  );

  if (!fs.existsSync(schemaPath)) {
    return {
      ok: false,
      errors: [`Missing schema file: ${schemaPath}`],
      stats: { totalActivities: 0, bonusActivities: 0, indexLines: 0 },
    };
  }

  const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
  const filterSquads = options.squadIds ? new Set(options.squadIds) : null;
  const skipGlobal = Boolean(options.skipGlobal);

  let indexLines = 0;

  if (!skipGlobal) {
    const openDataPath = path.join(repoRoot, schema.openDataCatalogFile);
    if (!fs.existsSync(openDataPath)) {
      errors.push(`Missing Open-Data 0€ catalog: ${schema.openDataCatalogFile}`);
    } else {
      const content = fs.readFileSync(openDataPath, 'utf8');
      if (content.length < 5000) {
        errors.push(
          `Open-Data 0€ catalog too short (${content.length} chars < 5000): ${schema.openDataCatalogFile}`,
        );
      }
    }

    const indexPath = path.join(repoRoot, schema.indexFile);
    if (!fs.existsSync(indexPath)) {
      errors.push(`Missing Master Index: ${schema.indexFile}`);
    } else {
      const indexContent = fs.readFileSync(indexPath, 'utf8');
      indexLines = indexContent.split('\n').length;
      if (indexLines > schema.maxIndexLines) {
        errors.push(
          `Master Index exceeds token budget: ${indexLines} lines > max ${schema.maxIndexLines}`,
        );
      }
      for (const squad of schema.squads) {
        for (const slug of squad.slugs) {
          if (!indexContent.includes(slug)) {
            errors.push(`Master Index missing canonical slug reference: ${slug}`);
          }
        }
      }
    }
  }

  let totalValidated = 0;
  let bonusActivities = 0;
  const forbiddenRegex = /\b(TODO|TBD|FIXME|À COMPLÉTER|A COMPLETER)\b/i;

  for (const squad of schema.squads) {
    if (filterSquads && !filterSquads.has(squad.id)) continue;

    const squadPath = path.join(repoRoot, squad.file);
    if (!fs.existsSync(squadPath)) {
      errors.push(`[Squad ${squad.id}] Missing file: ${squad.file}`);
      continue;
    }

    const raw = fs.readFileSync(squadPath, 'utf8');
    if (forbiddenRegex.test(raw)) {
      errors.push(`[Squad ${squad.id}] Contains forbidden placeholder (TODO/TBD) in ${squad.file}`);
    }

    // Split sections starting with `### \`slug\``
    const headingRegex = /^###\s+`([a-z0-9_]+)`[^\n]*$/gm;
    const matches = [...raw.matchAll(headingRegex)];
    const sectionBySlug = new Map();

    for (let i = 0; i < matches.length; i++) {
      const slug = matches[i][1];
      const start = matches[i].index;
      const end = i + 1 < matches.length ? matches[i + 1].index : raw.length;
      const slice = raw.slice(start, end);
      sectionBySlug.set(slug, slice);
      if (!squad.slugs.includes(slug)) {
        bonusActivities++;
      }
    }

    for (const slug of squad.slugs) {
      const block = sectionBySlug.get(slug);
      if (!block) {
        errors.push(`[Squad ${squad.id}] Missing activity heading ### \`${slug}\` in ${squad.file}`);
        continue;
      }

      totalValidated++;

      if (block.length < schema.minCharsPerActivity) {
        errors.push(
          `[Squad ${squad.id} · ${slug}] Insufficient depth (${block.length} chars < ${schema.minCharsPerActivity})`,
        );
      }

      // Check all 10 numbered rubrics (accepting `1. **...` or `#### 1.` or `**1.`)
      for (let r = 1; r <= 10; r++) {
        const rubricRe = new RegExp(`(?:^|\\n)\\s*(?:####\\s*|\\*\\*)?${r}\\.\\s+`, 'm');
        if (!rubricRe.test(block)) {
          errors.push(`[Squad ${squad.id} · ${slug}] Missing numbered rubric ${r}.`);
        }
      }

      // Check physical capture archetype
      const foundArchetypes = schema.captureArchetypes.filter((a) => block.includes(a));
      if (foundArchetypes.length === 0) {
        errors.push(
          `[Squad ${squad.id} · ${slug}] Missing valid physical capture archetype (${schema.captureArchetypes.join('|')})`,
        );
      }

      if (
        schema.mandatoryNoPhoneInWaterSlugs.includes(slug) &&
        !block.includes('WATCH_FIRST_NO_PHONE')
      ) {
        errors.push(
          `[Squad ${squad.id} · ${slug}] Water activity must declare WATCH_FIRST_NO_PHONE archetype`,
        );
      }

      if (
        schema.mandatoryUndergroundNoGpsSlugs.includes(slug) &&
        !block.includes('UNDERGROUND_NO_GPS')
      ) {
        errors.push(
          `[Squad ${squad.id} · ${slug}] Underground activity must declare UNDERGROUND_NO_GPS archetype`,
        );
      }

      // Check all 7 polymorphic slots
      for (const slot of schema.polymorphicSlots) {
        if (!block.includes(slot)) {
          errors.push(`[Squad ${squad.id} · ${slug}] Missing polymorphic slot '${slot}'`);
        }
      }

      // Check presence of OSM key=value or explicit indoor note
      const hasOsmTag = /`[a-z0-9_:]+=[a-z0-9_*:|~-]+`/i.test(block) || block.includes('indoor=');
      if (!hasOsmTag && slug !== 'manual_generic_import') {
        errors.push(
          `[Squad ${squad.id} · ${slug}] Missing concrete OpenStreetMap tag example (\`key=value\`)`,
        );
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      totalActivities: totalValidated,
      bonusActivities,
      indexLines,
    },
  };
}

// CLI execution
const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const squadArg = process.argv.find((a) => a.startsWith('--squads='));
  const squadIds = squadArg
    ? squadArg
        .replace('--squads=', '')
        .split(',')
        .map((s) => s.trim().padStart(2, '0'))
    : null;
  const skipGlobal = Boolean(squadIds) || process.argv.includes('--skip-global');

  const res = validateActivityBible(DEFAULT_REPO_ROOT, { squadIds, skipGlobal });
  console.info(
    JSON.stringify(
      {
        ok: res.ok,
        stats: res.stats,
        errorCount: res.errors.length,
        errors: res.errors.slice(0, 40),
      },
      null,
      2,
    ),
  );
  process.exit(res.ok ? 0 : 1);
}
