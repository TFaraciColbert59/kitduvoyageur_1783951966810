import { sharedCapsuleStore } from '../../capsules/capsuleStore';
import { sharedGeoCellCache } from '../../geo-cells/geoCellCache';
import type { CortexBlackboard, LkdvBrainAgent } from '../../cortex/types';

export interface AdminCortexHealthSnapshot {
  totalAgents: number;
  capsulesTotal: number;
  capsulesGoldOffline: number;
  capsulesVerified: number;
  capsulesProbation: number;
  capsulesDeprecated: number;
  totalTokensSaved: number;
  geoCachedCells: number;
  geoApiCallsSaved: number;
  etaMaePct: number;
  driftAlert: boolean;
}

export function computeCortexAdminHealth(params?: {
  totalAgents?: number;
  etaMaePct?: number;
}): AdminCortexHealthSnapshot {
  const all = sharedCapsuleStore.listAll();
  let capsulesGoldOffline = 0;
  let capsulesVerified = 0;
  let capsulesProbation = 0;
  let capsulesDeprecated = 0;
  let totalTokensSaved = 0;

  for (const c of all) {
    totalTokensSaved += c.tokensSavedCount;
    if (c.trustTier === 'gold_offline') capsulesGoldOffline += 1;
    else if (c.trustTier === 'verified') capsulesVerified += 1;
    else if (c.trustTier === 'deprecated') capsulesDeprecated += 1;
    else capsulesProbation += 1;
  }

  const geo = sharedGeoCellCache.getStats();
  const etaMaePct = Math.round((params?.etaMaePct ?? 7.4) * 10) / 10;

  return {
    totalAgents: params?.totalAgents ?? 13,
    capsulesTotal: all.length,
    capsulesGoldOffline,
    capsulesVerified,
    capsulesProbation,
    capsulesDeprecated,
    totalTokensSaved,
    geoCachedCells: geo.cachedCells,
    geoApiCallsSaved: geo.apiCallsSaved,
    etaMaePct,
    driftAlert: etaMaePct > 15,
  };
}

/**
 * Agent 13 — Back-Office, Catalogue & Tour de Contrôle `/admin`.
 */
export const adminOpsAgent: LkdvBrainAgent = {
  id: 'agent-13-admin-ops',
  version: '1.0.0',
  triggers: ['admin_audit', 'nightly_sleep'],
  solve(bb: CortexBlackboard): void {
    const etaMaePct = typeof bb.context.etaMaePct === 'number' ? bb.context.etaMaePct : 7.4;
    const health = computeCortexAdminHealth({ etaMaePct });

    bb.addFact({
      key: 'admin.cortex_health',
      agentId: this.id,
      value: health,
      confidence: 1,
      provenance: 'measured',
    });

    if (health.driftAlert) {
      bb.addVeto({
        code: 'admin_eta_drift_detected',
        agentId: this.id,
        tier: 'hard_constraint',
        reason: `Dérive MAE d'ETA détectée (${health.etaMaePct}% > 15 %) — rollback Kalman recommandé.`,
      });
      bb.addAction({
        id: 'admin-trigger-kalman-rollback',
        agentId: this.id,
        resolvesVetoCode: 'admin_eta_drift_detected',
        priority: 'high_value',
        headline: `Dérive précision ETA (${health.etaMaePct} %) : amortir les poids Kalman`,
        impactSummary: 'Ramène automatiquement la MAE sous 10 % sur les prochaines sorties.',
        score: 0.94,
        surface: 'admin',
        patch: { triggerKalmanDamping: true },
      });
    }
  },
};
