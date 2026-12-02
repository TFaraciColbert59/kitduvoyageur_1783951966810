import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  GDPR_EXPORT_SCHEMA_VERSION,
  GDPR_OPTIONAL_TABLES,
  GDPR_USER_TABLES,
} from '@/server/gdprExport';

const MIGRATION_PATH = path.resolve(
  process.cwd(),
  'supabase/migrations/20261202204500_lkdv_cortex_foundations.sql'
);

describe('Chantier 1A — Migration SQL LKDV Cortex & Conformité RGPD A14-v4', () => {
  it('déclare les 4 tables cortex_* avec RLS activée, zéro DROP CASCADE et ON DELETE CASCADE sur les tables utilisateur', () => {
    const sql = readFileSync(MIGRATION_PATH, 'utf8');

    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.cortex_explorer_twins');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.cortex_system0_capsules');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.cortex_geo_cells_cache');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.cortex_proactive_proposals');

    expect(sql).toContain('ALTER TABLE public.cortex_explorer_twins ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain('ALTER TABLE public.cortex_system0_capsules ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain('ALTER TABLE public.cortex_geo_cells_cache ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain('ALTER TABLE public.cortex_proactive_proposals ENABLE ROW LEVEL SECURITY');

    expect(sql).toContain('(select auth.uid()) = user_id');
    expect(sql).not.toMatch(/DROP\s+TABLE[^;]*CASCADE/i);
    expect(sql).toMatch(/cortex_explorer_twins[\s\S]*REFERENCES auth\.users\(id\) ON DELETE CASCADE/i);
    expect(sql).toMatch(/cortex_proactive_proposals[\s\S]*REFERENCES auth\.users\(id\) ON DELETE CASCADE/i);
  });

  it('enregistre les tables cortex_* et compas_* dans GDPR_USER_TABLES et GDPR_OPTIONAL_TABLES (a14-v4)', () => {
    expect(GDPR_EXPORT_SCHEMA_VERSION).toBe('a14-v4');
    const names = GDPR_USER_TABLES.map((t) => t.table);
    for (const expected of [
      'cortex_explorer_twins',
      'cortex_proactive_proposals',
      'compas_user_learning_state',
      'compas_feedback_events',
      'compas_plan_snapshots',
    ]) {
      expect(names).toContain(expected);
      expect(GDPR_OPTIONAL_TABLES.has(expected)).toBe(true);
    }
  });
});
