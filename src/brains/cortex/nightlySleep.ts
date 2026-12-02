import type { CapsuleStore } from '../capsules/capsuleStore';

export const STALE_PROBATION_TTL_MS = 30 * 86_400_000;

export interface NightlySleepReport {
  ranAtIso: string;
  totalCapsulesEvaluated: number;
  goldOfflineCount: number;
  verifiedCount: number;
  deprecatedForContrastiveQueue: string[];
  purgedStaleProbationCount: number;
  totalTokensSaved: number;
  llmCallsMade: 0;
}

/**
 * Cycle Nocturne « Sommeil du Cortex » — 100 % déterministe SQL/TS (0 appel LLM, < 5 s).
 * Compatible avec la politique stricte de `src/lib/cron/dailyTasks.ts`.
 */
export function runNightlyCortexSleep(
  capsuleStore: CapsuleStore,
  nowMs = Date.now()
): NightlySleepReport {
  const all = capsuleStore.listAll();
  let goldOfflineCount = 0;
  let verifiedCount = 0;
  let purgedStaleProbationCount = 0;
  let totalTokensSaved = 0;
  const deprecatedForContrastiveQueue: string[] = [];

  for (const cap of all) {
    totalTokensSaved += cap.tokensSavedCount;

    if (cap.trustTier === 'probation' && nowMs - cap.lastUsedAtMs > STALE_PROBATION_TTL_MS) {
      capsuleStore.deleteByScopeKey(cap.scopeKey);
      purgedStaleProbationCount += 1;
      continue;
    }

    if (cap.trustTier === 'gold_offline') goldOfflineCount += 1;
    else if (cap.trustTier === 'verified') verifiedCount += 1;
    else if (cap.trustTier === 'deprecated') {
      deprecatedForContrastiveQueue.push(cap.scopeKey);
    }
  }

  return {
    ranAtIso: new Date(nowMs).toISOString(),
    totalCapsulesEvaluated: all.length,
    goldOfflineCount,
    verifiedCount,
    deprecatedForContrastiveQueue,
    purgedStaleProbationCount,
    totalTokensSaved,
    llmCallsMade: 0,
  };
}
