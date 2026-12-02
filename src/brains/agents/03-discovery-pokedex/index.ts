import type { CortexBlackboard, LkdvBrainAgent } from '../../cortex/types';

export interface DiscoveryCandidate {
  id: string;
  title: string;
  category: string;
  tags: string[];
  estimatedCostEur: number;
  indoorFallback?: boolean;
  pokedexSpecies?: string;
  seasonMatchScore?: number; // 0..1
  communityVotes?: number;
}

/**
 * Classe les activités/spots/espèces Pokédex avec affinité ADN + pénalité de diversité MMR
 * (jamais 3 activités de la même catégorie d'affilée) + adaptation météo pluie.
 */
export function rankDiscoveryWithMmr(
  candidates: readonly DiscoveryCandidate[],
  params: {
    wishes: readonly string[];
    budgetMaxEur?: number;
    isRainy?: boolean;
    limit?: number;
  }
): Array<DiscoveryCandidate & { finalScore: number }> {
  const wishSet = new Set(params.wishes.map((w) => w.toLowerCase()));
  const scored = candidates.map((c) => {
    let score = 0.45 + (c.seasonMatchScore ?? 0.5) * 0.25;
    for (const tag of c.tags) {
      if (wishSet.has(tag.toLowerCase())) score += 0.22;
    }
    if (c.pokedexSpecies) score += 0.1;
    if ((c.communityVotes ?? 0) >= 2) score += 0.12;
    if (typeof params.budgetMaxEur === 'number' && c.estimatedCostEur > params.budgetMaxEur) {
      score -= 0.45;
    }
    if (params.isRainy && c.indoorFallback) {
      score += 0.28;
    }
    return { ...c, baseScore: Math.round(score * 1000) / 1000 };
  });

  const selected: Array<DiscoveryCandidate & { finalScore: number }> = [];
  const categoryCount = new Map<string, number>();
  const pool = [...scored];
  const limit = params.limit ?? 5;

  while (selected.length < limit && pool.length > 0) {
    let bestIdx = 0;
    let bestVal = -Infinity;
    for (let i = 0; i < pool.length; i += 1) {
      const item = pool[i];
      const dupPenalty = (categoryCount.get(item.category) ?? 0) * 0.25;
      const val = item.baseScore - dupPenalty;
      if (val > bestVal) {
        bestVal = val;
        bestIdx = i;
      }
    }
    const [picked] = pool.splice(bestIdx, 1);
    categoryCount.set(picked.category, (categoryCount.get(picked.category) ?? 0) + 1);
    selected.push({ ...picked, finalScore: Math.round(bestVal * 1000) / 1000 });
  }

  return selected;
}

/**
 * Agent 03 — Découverte, Activités & Biodiversité Pokédex.
 */
export const discoveryPokedexAgent: LkdvBrainAgent = {
  id: 'agent-03-discovery-pokedex',
  version: '1.0.0',
  triggers: ['trip_plan', 'trip_check', 'fuzzy_intent', 'feed_rank'],
  solve(bb: CortexBlackboard): void {
    const candidates = bb.context.discoveryCandidates as DiscoveryCandidate[] | undefined;
    if (!candidates || candidates.length === 0) return;

    const isRainy = bb.hasVeto('weather_ridge_storm');
    const ranked = rankDiscoveryWithMmr(candidates, {
      wishes: bb.twin.wishes,
      budgetMaxEur: bb.twin.typicalDailyBudgetEur > 0 ? bb.twin.typicalDailyBudgetEur : undefined,
      isRainy,
      limit: 4,
    });

    bb.addFact({
      key: 'discovery.ranked_gems',
      agentId: this.id,
      value: ranked,
      confidence: 0.85,
      provenance: 'estimated',
    });

    const top = ranked[0];
    if (top && top.finalScore >= 0.72) {
      bb.addAction({
        id: `discovery-gem-${top.id}`,
        agentId: this.id,
        priority: 'high_value',
        headline: top.pokedexSpecies
          ? `Fenêtre Pokédex : ${top.pokedexSpecies} (${top.title})`
          : `Pépite calibrée ADN : ${top.title}`,
        impactSummary:
          top.estimatedCostEur === 0
            ? 'Accès libre 0 €, aligné avec tes envies et la saison.'
            : `Environ ${top.estimatedCostEur} €, forte affinité avec ton profil.`,
        score: Math.min(0.92, top.finalScore),
        surface: bb.surface,
        patch: { addDiscoveryId: top.id },
      });
    }
  },
};
