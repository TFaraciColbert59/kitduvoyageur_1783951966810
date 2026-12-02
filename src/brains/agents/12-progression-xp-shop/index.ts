import type { CortexBlackboard, LkdvBrainAgent } from '../../cortex/types';

export interface ProgressionShopInput {
  monthlyDistanceKm: number;
  monthlyElevationM: number;
  clubLoanAvailable?: boolean;
}

export interface FlowChallengeFact {
  targetDistanceKm: number;
  targetElevationM: number;
  xpReward: number;
  flowMultiplier: number;
}

/**
 * Calibre un défi dans la Zone de Flow (+12 % au-dessus du volume récent) pour rester motivant.
 */
export function calibrateFlowZoneChallenge(
  monthlyDistanceKm: number,
  monthlyElevationM: number
): FlowChallengeFact {
  const flowMultiplier = 1.12;
  const baseDist = Math.max(15, monthlyDistanceKm);
  const baseElev = Math.max(400, monthlyElevationM);
  return {
    targetDistanceKm: Math.round(baseDist * flowMultiplier),
    targetElevationM: Math.round(baseElev * flowMultiplier),
    xpReward: Math.min(600, Math.round(120 + baseDist * 2.5)),
    flowMultiplier,
  };
}

/**
 * Agent 12 — Progression, Défis XP & Boutique Contextuelle (uniquement sur besoin prouvé).
 */
export const progressionXpShopAgent: LkdvBrainAgent = {
  id: 'agent-12-progression-xp-shop',
  version: '1.0.0',
  triggers: ['outing_completed', 'xp_evaluate', 'gear_check'],
  solve(bb: CortexBlackboard): void {
    const input = bb.context.progression as ProgressionShopInput | undefined;
    if (input) {
      const challenge = calibrateFlowZoneChallenge(input.monthlyDistanceKm, input.monthlyElevationM);
      bb.addFact({
        key: 'progression.flow_challenge',
        agentId: this.id,
        value: challenge,
        confidence: 0.9,
        provenance: 'measured',
      });
    }

    // Recommandation Boutique uniquement si usure critique détectée par Agent 07 ET aucun prêt Club
    const hasWearAlert = bb.actions.some((a) => a.id.startsWith('gear-wear-alert-'));
    const clubLoan = Boolean(input?.clubLoanAvailable);
    if (hasWearAlert && !clubLoan) {
      bb.addAction({
        id: 'progression-shop-verified-replacement',
        agentId: this.id,
        priority: 'tip',
        headline: 'Voir les remplacements durables compatibles (Boutique LKDV)',
        impactSummary: 'Proposé uniquement suite à ton alerte d’usure critique > 85 % (zéro pub superflue).',
        score: 0.76,
        surface: 'kit_studio',
        patch: { openShopCategory: 'replacement_verified' },
      });
    }
  },
};
