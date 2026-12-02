import { applyNaturalSelectionFeedback } from '../capsules/naturalSelection';
import type { CapsuleStore } from '../capsules/capsuleStore';
import type { CandidateAction, CortexSurface, ProposalPriority } from '../cortex/types';

export const MAX_NON_SAFETY_PENDING_PROPOSALS = 2;

export interface ProactiveProposal {
  id: string;
  userId: string;
  surface: CortexSurface;
  targetEntityType: string;
  targetEntityId: string | null;
  agentIds: string[];
  priority: ProposalPriority;
  headline: string;
  impactSummary: string;
  actionPatch: Record<string, unknown>;
  capsuleId: string | null;
  status: 'pending' | 'applied' | 'ignored' | 'expired';
  createdAtIso: string;
  resolvedAtIso: string | null;
  expiresAtIso: string;
}

const PRIO_WEIGHT: Record<ProposalPriority, number> = {
  safety: 3,
  high_value: 2,
  tip: 1,
};

/**
 * Transforme les actions arbitrées du Tableau Noir en propositions proactives 1-tap.
 * Anti-spam strict : maximum 2 propositions non-sécurité en attente par entité cible ;
 * les propositions `safety` passent toujours en tête sans jamais être plafonnées.
 */
export function buildProactiveProposals(params: {
  userId: string;
  surface: CortexSurface;
  targetEntityType: string;
  targetEntityId?: string | null;
  actions: readonly CandidateAction[];
  nowMs?: number;
  ttlHours?: number;
}): ProactiveProposal[] {
  const now = params.nowMs ?? Date.now();
  const expiresAtIso = new Date(now + (params.ttlHours ?? 48) * 3_600_000).toISOString();
  const createdAtIso = new Date(now).toISOString();

  const sorted = [...params.actions].sort((a, b) => {
    const pw = PRIO_WEIGHT[b.priority] - PRIO_WEIGHT[a.priority];
    if (pw !== 0) return pw;
    return b.score - a.score;
  });

  const result: ProactiveProposal[] = [];
  let nonSafetyCount = 0;

  for (const action of sorted) {
    if (action.priority !== 'safety') {
      if (nonSafetyCount >= MAX_NON_SAFETY_PENDING_PROPOSALS) continue;
      nonSafetyCount += 1;
    }

    result.push({
      id: `prop_${action.id}_${now}`,
      userId: params.userId,
      surface: action.surface ?? params.surface,
      targetEntityType: params.targetEntityType,
      targetEntityId: params.targetEntityId ?? null,
      agentIds: [action.agentId],
      priority: action.priority,
      headline: action.headline,
      impactSummary: action.impactSummary,
      actionPatch: action.patch,
      capsuleId: action.capsuleId ?? null,
      status: 'pending',
      createdAtIso,
      resolvedAtIso: null,
      expiresAtIso,
    });
  }

  return result;
}

/**
 * Enregistre la décision souveraine 1-tap de l'utilisateur (`applied` / `ignored`)
 * et nourrit immédiatement la Sélection Naturelle Bêta-Binomiale de la capsule source.
 */
export function resolveProposalDecision(params: {
  proposal: ProactiveProposal;
  decision: 'applied' | 'ignored';
  capsuleStore?: CapsuleStore;
  capsuleScopeKey?: string;
  nowMs?: number;
}): { proposal: ProactiveProposal; capsuleUpdated: boolean } {
  const now = params.nowMs ?? Date.now();
  const updatedProposal: ProactiveProposal = {
    ...params.proposal,
    status: params.decision,
    resolvedAtIso: new Date(now).toISOString(),
  };

  let capsuleUpdated = false;
  if (params.capsuleStore && params.capsuleScopeKey) {
    const existing = params.capsuleStore.getByScopeKey(params.capsuleScopeKey);
    if (existing) {
      const res = applyNaturalSelectionFeedback(existing, {
        userId: params.proposal.userId,
        outcome: params.decision,
        nowMs: now,
      });
      if (!res.deduped) {
        params.capsuleStore.upsert(res.capsule);
        capsuleUpdated = true;
      }
    }
  }

  return { proposal: updatedProposal, capsuleUpdated };
}
