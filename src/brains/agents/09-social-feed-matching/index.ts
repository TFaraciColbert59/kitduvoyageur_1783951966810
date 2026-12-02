import type { CortexBlackboard, LkdvBrainAgent } from '../../cortex/types';

export interface SocialFeedItemCandidate {
  id: string;
  tags: string[];
  region?: string;
  terrainQualityScore: number; // 0..1 (trace réelle, photos terrain, avis constructif)
  ageHours: number;
  alreadySeen?: boolean;
}

export interface BuddyClubCandidate {
  id: string;
  name: string;
  avgFlatKmh: number;
  region: string;
  nextEventTitle?: string;
}

/**
 * Classement sain du Fil/Reels/Stories : affinité ADN + zone du prochain projet + qualité terrain + fraîcheur.
 * Zéro amplification de polémique.
 */
export function rankHealthySocialFeed(
  items: readonly SocialFeedItemCandidate[],
  params: { wishes: readonly string[]; upcomingRegion?: string }
): Array<SocialFeedItemCandidate & { rankScore: number }> {
  const wishSet = new Set(params.wishes.map((w) => w.toLowerCase()));
  const regionTarget = params.upcomingRegion?.toLowerCase();

  return items
    .map((item) => {
      const dnaMatches = item.tags.filter((t) => wishSet.has(t.toLowerCase())).length;
      const dnaScore = Math.min(1, dnaMatches * 0.45);
      const regionBoost =
        regionTarget && item.region && item.region.toLowerCase().includes(regionTarget) ? 0.35 : 0;
      const freshness = Math.exp(-Math.max(0, item.ageHours) / 72);
      const seenPenalty = item.alreadySeen ? 0.45 : 0;
      const rankScore =
        Math.round(
          (0.35 * dnaScore + 0.25 * regionBoost + 0.25 * item.terrainQualityScore + 0.15 * freshness - seenPenalty) *
            1000
        ) / 1000;
      return { ...item, rankScore };
    })
    .sort((a, b) => b.rankScore - a.rankScore);
}

/**
 * Agent 09 — Pertinence Sociale, Fil, Reels & Matching Clubs/Cordée.
 */
export const socialFeedMatchingAgent: LkdvBrainAgent = {
  id: 'agent-09-social-feed-matching',
  version: '1.0.0',
  triggers: ['feed_rank', 'trip_plan', 'trip_check'],
  solve(bb: CortexBlackboard): void {
    const feedItems = bb.context.feedCandidates as SocialFeedItemCandidate[] | undefined;
    const upcomingRegion = bb.context.upcomingRegion as string | undefined;

    if (Array.isArray(feedItems) && feedItems.length > 0) {
      const ranked = rankHealthySocialFeed(feedItems, {
        wishes: bb.twin.wishes,
        upcomingRegion,
      });
      bb.addFact({
        key: 'social.ranked_feed',
        agentId: this.id,
        value: ranked,
        confidence: 0.86,
        provenance: 'estimated',
      });
    }

    const buddies = bb.context.buddyCandidates as BuddyClubCandidate[] | undefined;
    if (Array.isArray(buddies) && buddies.length > 0) {
      const myPace = bb.twin.aiCleanMetrics.avgFlatKmh;
      const compatible = buddies.filter(
        (b) => Math.abs(b.avgFlatKmh - myPace) / Math.max(2, myPace) <= 0.15
      );
      bb.addFact({
        key: 'social.compatible_buddies',
        agentId: this.id,
        value: compatible,
        confidence: 0.88,
        provenance: 'measured',
      });

      const best = compatible[0];
      if (best && best.nextEventTitle) {
        bb.addAction({
          id: `social-club-match-${best.id}`,
          agentId: this.id,
          priority: 'tip',
          headline: `Sortie Club à ton rythme : ${best.nextEventTitle} (${best.name})`,
          impactSummary: `Allure compatible (${best.avgFlatKmh} km/h vs ${myPace} km/h) dans ta zone.`,
          score: 0.82,
          surface: 'communaute',
          patch: { openClubEventId: best.id },
        });
      }
    }
  },
};
