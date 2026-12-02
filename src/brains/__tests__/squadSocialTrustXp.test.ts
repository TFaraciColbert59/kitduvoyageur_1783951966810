import { describe, expect, it } from 'vitest';
import { buildExplorerTwinV1 } from '@/brains/cortex/twinBuilder';
import { runBlackboardSession } from '@/brains/cortex/blackboard';
import { socialFeedMatchingAgent } from '@/brains/agents/09-social-feed-matching';
import { storytellingCarnetsMediaAgent } from '@/brains/agents/10-storytelling-carnets-media';
import { trustModerationPrivacyAgent } from '@/brains/agents/11-trust-moderation-privacy';
import { progressionXpShopAgent, calibrateFlowZoneChallenge } from '@/brains/agents/12-progression-xp-shop';
import { gearKitLifecycleAgent } from '@/brains/agents/07-gear-kit-lifecycle';

describe('Chantier 4 — Escouade Social, Carnets, Confiance/Privacy & XP (Agents 09 à 12)', () => {
  const twin = buildExplorerTwinV1({
    userId: 'social-user',
    level: 'regulier',
    archetype: 'esthete_contemplatif',
    sessions: [
      { sourceOrigin: 'lkdv_native', distanceKm: 12, elevationGainM: 500, durationMin: 180, paceFlatKmh: 4.0 },
    ],
    gearSummary: { basePackKg: 7.0, sleepingBagComfortC: 2, criticalWearAlerts: 1 },
    wishes: ['aurores_boreales', 'faune_sauvage'],
    clubs: ['Photo Nature'],
    pokedexKingdoms: ['Animalia'],
    typicalDailyBudgetEur: 45,
  });

  it('Agent 09 classe le fil sainement (zone projet + ADN > vu) et matche les cordées à ±15 % d’allure', () => {
    const bb = runBlackboardSession({
      trigger: 'feed_rank',
      surface: 'communaute',
      twin,
      agents: [socialFeedMatchingAgent],
      context: {
        upcomingRegion: 'Laponie',
        feedCandidates: [
          { id: 'p-old', tags: ['ville'], region: 'Paris', terrainQualityScore: 0.4, ageHours: 100, alreadySeen: true },
          { id: 'p-gem', tags: ['aurores_boreales'], region: 'Laponie', terrainQualityScore: 0.95, ageHours: 6 },
        ],
        buddyCandidates: [
          { id: 'c-fast', name: 'Ultra Club', avgFlatKmh: 6.8, region: 'Alpes', nextEventTitle: 'KV' },
          { id: 'c-fit', name: 'Rando Photo', avgFlatKmh: 4.2, region: 'Alpes', nextEventTitle: 'Lever de soleil' },
        ],
      },
    });

    const feed = bb.getFactValue<Array<{ id: string }>>('social.ranked_feed');
    expect(feed?.[0]?.id).toBe('p-gem');
    const buddies = bb.getFactValue<Array<{ id: string }>>('social.compatible_buddies');
    expect(buddies?.map((b) => b.id)).toEqual(['c-fit']);
  });

  it('Agents 10, 11 et 12 gèrent le brouillon Carnet, l’anti-triche, le floutage 250 m et la Zone de Flow XP', () => {
    const bb = runBlackboardSession({
      trigger: 'outing_completed',
      surface: 'carnet',
      twin,
      agents: [
        gearKitLifecycleAgent,
        storytellingCarnetsMediaAgent,
        trustModerationPrivacyAgent,
        progressionXpShopAgent,
      ],
      context: {
        outingStory: {
          distanceKm: 16.4,
          elevationGainM: 920,
          maxAltitudeM: 2140,
          photoCount: 6,
          pokedexSpeciesFound: ['Bouquetin des Alpes'],
          weatherSummary: 'Grand soleil 11 °C',
          stripExifVerified: true,
        },
        trustCheck: {
          segmentAttempt: { sport: 'foot', avgSpeedKmh: 38, vamMPerHour: 2900 },
          proposedPublicSpot: { kind: 'bivouac', lat: 45.123456, lon: 5.654321 },
        },
        gear: {
          trackedWearItems: [{ id: 's1', name: 'Chaussures', usedKm: 1050, scaleEtaKm: 750 }],
        },
        progression: {
          monthlyDistanceKm: 60,
          monthlyElevationM: 2500,
          clubLoanAvailable: false,
        },
      },
    });

    expect(bb.hasVeto('trust_anticheat_flagged')).toBe(true);
    expect(bb.getFactValue<{ blurRadiusM: number }>('privacy.sanitized_spot')?.blurRadiusM).toBeGreaterThanOrEqual(250);
    expect(bb.actions.some((a) => a.id === 'storytelling-open-carnet-draft')).toBe(true);
    expect(bb.actions.some((a) => a.id === 'progression-shop-verified-replacement')).toBe(true);

    const flow = calibrateFlowZoneChallenge(60, 2500);
    expect(flow.targetDistanceKm).toBe(67);
    expect(flow.targetElevationM).toBe(2800);
  });
});
