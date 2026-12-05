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

const PUBLICATION_ACTION_PREFIXES = ['storytelling-', 'social-publish-', 'share-'];

function isBlockedByUnresolvedLegality(
  action: CandidateAction,
  vetoByCode: ReadonlyMap<string, { tier: VetoTier }>
): boolean {
  const resolved = action.resolvesVetoCode ? vetoByCode.get(action.resolvesVetoCode) : undefined;
  if (resolved && (resolved.tier === 'safety' || resolved.tier === 'legality')) {
    return false;
  }
  if (action.surface === 'carnet' || action.surface === 'communaute') return true;
  return PUBLICATION_ACTION_PREFIXES.some((prefix) => action.id.startsWith(prefix));
}

function reconcileConflictingActions(actions: CandidateAction[]): CandidateAction[] {
  const merged: CandidateAction[] = [];
  let departHourIdx = -1;

  for (const action of actions) {
    const rawHour = action.patch?.departHour;
    if (typeof rawHour === 'number' && Number.isFinite(rawHour)) {
      if (departHourIdx === -1) {
        departHourIdx = merged.length;
        merged.push(action);
      } else {
        const existing = merged[departHourIdx]!;
        const existingHour = Number(existing.patch.departHour);
        const saferHour = Math.min(existingHour, rawHour);
        merged[departHourIdx] = {
          ...existing,
          patch: { ...existing.patch, ...action.patch, departHour: saferHour },
          impactSummary:
            saferHour !== existingHour
              ? `${existing.impactSummary} (horaire consolidé à ${saferHour}h00)`
              : existing.impactSummary,
        };
      }
      continue;
    }
    merged.push(action);
  }
  return merged;
}

/**
 * Arbitre lexicographique strict du Cortex :
 * 1. Sécurité vitale > 2. Légalité/RGPD/Strava > 3. Contraintes dures > 4. Préférences.
 * Une action proposée pour traiter un veto prime sur une préférence, mais ne
 * lève pas un veto de sécurité : seul un nouveau calcul sur le plan modifié le peut.
 * Les vetos `legality` non résolus bloquent les actions de publication/partage incompatibles,
 * et les conflits d'horaire (`departHour`) sont fusionnés sur l'horaire le plus prudent.
 */
export function arbitrateBlackboard(bb: CortexBlackboard): ArbitrationVerdict {
  const vetoByCode = new Map(bb.vetoes.map((v) => [v.code, v]));
  const resolvedCodes = new Set<string>();

  for (const action of bb.actions) {
    if (action.resolvesVetoCode && vetoByCode.has(action.resolvesVetoCode)) {
      resolvedCodes.add(action.resolvesVetoCode);
    }
  }

  const unresolvedSafetyVetoes = bb.vetoes.filter((v) => v.tier === 'safety');
  const unresolvedLegalityVetoes = bb.vetoes.filter(
    (v) => v.tier === 'legality' && !resolvedCodes.has(v.code)
  );
  const unresolvedHardVetoes = bb.vetoes.filter(
    (v) => v.tier === 'hard_constraint' && !resolvedCodes.has(v.code)
  );

  const rankAction = (action: CandidateAction): [number, number, number] => {
    const resolvedVeto = action.resolvesVetoCode ? vetoByCode.get(action.resolvesVetoCode) : undefined;
    const vetoScore = resolvedVeto ? VETO_TIER_RANK[resolvedVeto.tier] : 0;
    const prioScore = PRIORITY_RANK[action.priority];
    return [vetoScore, prioScore, action.score];
  };

  const filtered =
    unresolvedLegalityVetoes.length > 0
      ? bb.actions.filter((a) => !isBlockedByUnresolvedLegality(a, vetoByCode))
      : [...bb.actions];

  const sorted = filtered.sort((a, b) => {
    const [va, pa, sa] = rankAction(a);
    const [vb, pb, sb] = rankAction(b);
    if (vb !== va) return vb - va;
    if (pb !== pa) return pb - pa;
    return sb - sa;
  });

  const recommendedActions = reconcileConflictingActions(sorted);

  return {
    recommendedActions,
    unresolvedSafetyVetoes,
    unresolvedLegalityVetoes,
    unresolvedHardVetoes,
    abstainRecommended: unresolvedSafetyVetoes.length > 0 || unresolvedLegalityVetoes.length > 0,
  };
}
