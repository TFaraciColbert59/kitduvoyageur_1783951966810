'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildExplorerTwinV1,
  evaluateCortex,
  type CortexSurface,
  type CortexTrigger,
  type ProactiveProposal,
} from '@/brains';
import type { BrainVeto } from '@/brains/cortex/types';

export interface UseCortexSurfaceOptions {
  trigger: CortexTrigger;
  surface: CortexSurface;
  targetEntityType?: ProactiveProposal['targetEntityType'];
  targetEntityId?: string | null;
  context?: Record<string, unknown>;
  basePackKg?: number;
  sleepingBagComfortC?: number;
  typicalDailyBudgetEur?: number;
  hydrateFromDb?: boolean;
  onApplyPatch?: (proposal: ProactiveProposal) => void | Promise<void>;
}

export interface UseCortexSurfaceResult {
  proposals: ProactiveProposal[];
  vetoes: BrainVeto[];
  abstainRecommended: boolean;
  elapsedMs: number;
  activeAgentCount: number;
  factsCount: number;
  applyProposal: (proposal: ProactiveProposal) => Promise<void>;
  ignoreProposal: (proposal: ProactiveProposal) => Promise<void>;
}

/**
 * Hook universel LKDV Cortex pour toutes les surfaces UI de l'app
 * (Hub, Explorer/Pokédex, GPS Live, Compas, Carnets, Clubs, Kit Studio).
 * - Évaluation isomorphe instantanée (< 5 ms, 100 % offline-first)
 * - Hydratation optionnelle des propositions proactives DB (`GET /api/cortex/proposals`)
 * - Feedback 1-tap persisté (`POST /api/cortex/proposals`)
 */
export function useCortexSurface({
  trigger,
  surface,
  targetEntityType = 'session',
  targetEntityId = null,
  context,
  basePackKg = 8.0,
  sleepingBagComfortC = 5,
  typicalDailyBudgetEur = 60,
  hydrateFromDb = true,
  onApplyPatch,
}: UseCortexSurfaceOptions): UseCortexSurfaceResult {
  const [dbProposals, setDbProposals] = useState<ProactiveProposal[]>([]);

  useEffect(() => {
    if (!hydrateFromDb) return;
    let cancelled = false;
    const query = surface === 'admin' ? '' : `?surface=${encodeURIComponent(surface)}`;
    fetch(`/api/cortex/proposals${query}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; proposals?: ProactiveProposal[] } | null) => {
        if (!cancelled && data?.ok && Array.isArray(data.proposals)) {
          setDbProposals(data.proposals);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [surface, targetEntityId, hydrateFromDb]);

  const contextKey = useMemo(() => {
    try {
      return JSON.stringify(context ?? {});
    } catch {
      return '';
    }
  }, [context]);

  const evaluation = useMemo(() => {
    const parsedContext = contextKey ? (JSON.parse(contextKey) as Record<string, unknown>) : {};
    const twin = buildExplorerTwinV1({
      userId: `surface-${surface}`,
      level: 'regulier',
      archetype: 'polyvalent',
      sessions: [],
      gearSummary: { basePackKg, sleepingBagComfortC, criticalWearAlerts: 0 },
      wishes: [],
      clubs: [],
      pokedexKingdoms: [],
      typicalDailyBudgetEur,
    });
    return evaluateCortex({
      trigger,
      surface,
      twin,
      targetEntityType,
      targetEntityId,
      context: parsedContext,
    });
  }, [
    trigger,
    surface,
    targetEntityType,
    targetEntityId,
    contextKey,
    basePackKg,
    sleepingBagComfortC,
    typicalDailyBudgetEur,
  ]);

  const mergedProposals = useMemo<ProactiveProposal[]>(() => {
    const seen = new Set<string>();
    const merged: ProactiveProposal[] = [];
    for (const p of [...dbProposals, ...evaluation.proposals]) {
      if (seen.has(p.headline)) continue;
      seen.add(p.headline);
      merged.push(p);
    }
    return merged;
  }, [dbProposals, evaluation.proposals]);

  const activeAgentCount = useMemo(() => {
    const ids = new Set<string>();
    for (const f of evaluation.blackboard.facts) ids.add(f.agentId);
    for (const v of evaluation.blackboard.vetoes) ids.add(v.agentId);
    for (const a of evaluation.blackboard.actions) ids.add(a.agentId);
    return ids.size;
  }, [evaluation.blackboard]);

  const applyProposal = useCallback(
    async (proposal: ProactiveProposal) => {
      if (onApplyPatch) {
        await onApplyPatch(proposal);
      }
      try {
        await fetch('/api/cortex/proposals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ proposalId: proposal.id, decision: 'applied' }),
        });
      } catch {
        /* offline-first */
      }
    },
    [onApplyPatch]
  );

  const ignoreProposal = useCallback(async (proposal: ProactiveProposal) => {
    try {
      await fetch('/api/cortex/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proposalId: proposal.id, decision: 'ignored' }),
      });
    } catch {
      /* offline-first */
    }
  }, []);

  return {
    proposals: mergedProposals,
    vetoes: [
      ...evaluation.verdict.unresolvedSafetyVetoes,
      ...evaluation.verdict.unresolvedLegalityVetoes,
      ...evaluation.verdict.unresolvedHardVetoes,
    ],
    abstainRecommended: evaluation.verdict.abstainRecommended,
    elapsedMs: evaluation.elapsedMs,
    activeAgentCount,
    factsCount: evaluation.blackboard.facts.length,
    applyProposal,
    ignoreProposal,
  };
}
