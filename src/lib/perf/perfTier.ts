/**
 * PERF — Détection du palier GPU (`data-perf-tier="lite"` vs `"full"`).
 *
 * Compatible iOS WebKit / Safari : `navigator.deviceMemory` et
 * `navigator.connection` n'y existent pas ; on s'appuie donc aussi sur
 * `navigator.hardwareConcurrency <= 4`, `prefers-reduced-transparency: reduce`
 * et la préférence explicite stockée sous `lkdv_perf_tier`.
 *
 * Garder en parité stricte avec le script inline `#lkdv-theme-init`
 * dans `src/app/layout.tsx`.
 */

export type PerfTier = 'lite' | 'full';

export interface PerfTierEnv {
  deviceMemory?: number;
  hardwareConcurrency?: number;
  saveData?: boolean;
  prefersReducedTransparency?: boolean;
  userPreference?: string | null;
}

export const PERF_TIER_STORAGE_KEY = 'lkdv_perf_tier';

export function detectPerfTier(env: PerfTierEnv): PerfTier {
  if (env.userPreference === 'lite') return 'lite';
  if (env.userPreference === 'full') return 'full';

  if (env.prefersReducedTransparency === true) return 'lite';
  if (env.saveData === true) return 'lite';
  if (typeof env.deviceMemory === 'number' && env.deviceMemory <= 4) return 'lite';
  if (typeof env.hardwareConcurrency === 'number' && env.hardwareConcurrency <= 4) return 'lite';

  return 'full';
}
