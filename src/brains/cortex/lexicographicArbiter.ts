import type {
  ArbitrationVerdict,
  CandidateAction,
  CortexBlackboard,
  ProposalPriority,
  VetoTier,
} from './types';

const VETO_TIER_RANK: Record<VetoTier, number> = {
  safety: 4,
  legality: 3,
  hard_constraint: 2,
  preference: 1,
};

const PRIORITY_RANK: Record<ProposalPriority, number> = {
  safety: 3,
  high_value: 2,
  tip: 1,
};

/**
 * Arbitre lexicographique strict du Cortex :
 * 1. Sécurité vitale > 2. Légalité/RGPD/Strava > 3. Contraintes dures > 4. Préférences.
 * Une action résolvant un veto de rang supérieur prime toujours sur une préférence même mieux scorée.
 */
export function arbitrateBlackboard(bb: CortexBlackboard): ArbitrationVerdict {
  const vetoByCode = new Map(bb.vetoes.map((v) => [v.code, v]));
  const resolvedCodes = new Set<string>();

  for (const action of bb.actions) {
    if (action.resolvesVetoCode && vetoByCode.has(action.resolvesVetoCode)) {
      resolvedCodes.add(action.resolvesVetoCode);
    }
  }

  const rankAction = (action: CandidateAction): [number, number, number] => {
    const resolvedVeto = action.resolvesVetoCode ? vetoByCode.get(action.resolvesVetoCode) : undefined;
    const vetoScore = resolvedVeto ? VETO_TIER_RANK[resolvedVeto.tier] : 0;
    const prioScore = PRIORITY_RANK[action.priority];
    return [vetoScore, prioScore, action.score];
  };

  const recommendedActions = [...bb.actions].sort((a, b) => {
    const [va, pa, sa] = rankAction(a);
    const [vb, pb, sb] = rankAction(b);
    if (vb !== va) return vb - va;
    if (pb !== pa) return pb - pa;
    return sb - sa;
  });

  const unresolvedSafetyVetoes = bb.vetoes.filter(
    (v) => v.tier === 'safety' && !resolvedCodes.has(v.code)
  );
  const unresolvedLegalityVetoes = bb.vetoes.filter(
    (v) => v.tier === 'legality' && !resolvedCodes.has(v.code)
  );
  const unresolvedHardVetoes = bb.vetoes.filter(
    (v) => v.tier === 'hard_constraint' && !resolvedCodes.has(v.code)
  );

  return {
    recommendedActions,
    unresolvedSafetyVetoes,
    unresolvedLegalityVetoes,
    unresolvedHardVetoes,
    abstainRecommended: unresolvedSafetyVetoes.length > 0 || unresolvedLegalityVetoes.length > 0,
  };
}
