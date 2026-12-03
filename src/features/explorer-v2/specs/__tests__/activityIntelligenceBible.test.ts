import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { listActivityProfiles } from '../resolveActivityProfile';
// @ts-expect-error — ESM script validator
import { validateActivityBible } from '../../../../../scripts/verify-activity-bible.mjs';

const REPO_ROOT = path.resolve(__dirname, '../../../../..');
const SCHEMA_PATH = path.join(
  REPO_ROOT,
  'docs/05-modules-produit/activities/activity-intelligence.schema.json',
);

describe('Encyclopédie Mondiale des Activités LKDV (Opération Caméléon)', () => {
  it('couvre 100 % des 49 ActivityProfileSpec existants (direct ou mapping rétrocompatible) et totalise 88 activités canoniques', () => {
    const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8')) as {
      squads: Array<{ id: string; slugs: string[] }>;
      legacyProfileMappings: Record<string, string>;
    };

    const allCanonicalSlugs = new Set(schema.squads.flatMap((s) => s.slugs));
    expect(allCanonicalSlugs.size).toBe(88);

    const existingProfiles = listActivityProfiles();
    expect(existingProfiles).toHaveLength(88);

    const profileSlugSet = new Set(existingProfiles.map((p) => p.identity.slugId));
    expect(profileSlugSet.size).toBe(88);

    for (const canonicalSlug of allCanonicalSlugs) {
      expect(
        profileSlugSet.has(canonicalSlug),
        `Canonical Bible slug '${canonicalSlug}' is missing from listActivityProfiles()`,
      ).toBe(true);
    }

    for (const profile of existingProfiles) {
      const slug = profile.identity.slugId;
      const mapped = schema.legacyProfileMappings[slug] ?? slug;
      expect(
        allCanonicalSlugs.has(mapped),
        `Existing profile '${slug}' (mapped to '${mapped}') is missing from the 88 canonical slugs`,
      ).toBe(true);
    }
  });

  it('valide les 12 volumes, le catalogue Open-Data 0 €, l’index maître (< 250 lignes), les 10 rubriques et les 7 slots polymorphes des 88 activités', () => {
    const result = validateActivityBible(REPO_ROOT);
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.stats.totalActivities).toBe(88);
    expect(result.stats.indexLines).toBeGreaterThan(20);
    expect(result.stats.indexLines).toBeLessThan(250);
  });
});
