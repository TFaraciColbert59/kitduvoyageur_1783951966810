import { describe, expect, it } from 'vitest';
import { buildExplorerTwinV1, TWIN_MAX_BYTES } from '@/brains/cortex/twinBuilder';
import { runBlackboardSession } from '@/brains/cortex/blackboard';
import { arbitrateBlackboard } from '@/brains/cortex/lexicographicArbiter';
import type { LkdvBrainAgent } from '@/brains/cortex/types';

describe('Chantier 1B — Socle LKDV Cortex (Twin, Blackboard & Arbitre Lexicographique)', () => {
  it('construit un ExplorerTwinV1 < 8 Ko, sans donnée santé Art. 9, et isole Strava hors de aiCleanMetrics', () => {
    const twin = buildExplorerTwinV1({
      userId: 'user-1',
      level: 'regulier',
      archetype: 'explorateur_sauvage',
      sessions: [
        { sourceOrigin: 'strava_api', distanceKm: 25, elevationGainM: 1200, durationMin: 180, paceFlatKmh: 8.3 },
        { sourceOrigin: 'lkdv_native', distanceKm: 12, elevationGainM: 600, durationMin: 180, paceFlatKmh: 4.0 },
        { sourceOrigin: 'garmin_fit', distanceKm: 14, elevationGainM: 700, durationMin: 200, paceFlatKmh: 4.2 },
      ],
      gearSummary: { basePackKg: 7.4, sleepingBagComfortC: 5, criticalWearAlerts: 1 },
      wishes: ['aurores_boreales', 'bivouac_etoiles'],
      clubs: ['Alpinisme Vercors'],
      pokedexKingdoms: ['Animalia', 'Plantae'],
      typicalDailyBudgetEur: 35,
    });

    const serialized = JSON.stringify(twin);
    expect(new TextEncoder().encode(serialized).byteLength).toBeLessThanOrEqual(TWIN_MAX_BYTES);

    // Zéro champ médical/santé Art. 9 dans le Jumeau
    expect(serialized).not.toMatch(/heartRate|hrv|rehabPain|medical|bloodPressure/i);

    // Double-vue : localMetrics inclut les 3 sessions (dont Strava), aiCleanMetrics exclut Strava
    expect(twin.localMetrics.sessionCount).toBe(3);
    expect(twin.localMetrics.avgFlatKmh).toBeGreaterThan(5.0);
    expect(twin.aiCleanMetrics.sessionCount).toBe(2);
    expect(twin.aiCleanMetrics.avgFlatKmh).toBeCloseTo(4.1, 1);
    expect(twin.hasStravaData).toBe(true);
  });

  it('converge en <= 3 passes sur CortexBlackboard à 4 agents en < 25 ms et applique la priorité lexicographique', () => {
    const weatherAgent: LkdvBrainAgent = {
      id: 'agent-02-weather',
      version: '1.0.0',
      triggers: ['trip_check'],
      solve(bb) {
        if (!bb.hasFact('weather.night_min_c')) {
          bb.addFact({
            key: 'weather.night_min_c',
            agentId: 'agent-02-weather',
            value: -6,
            confidence: 0.9,
            provenance: 'estimated',
          });
        }
      },
    };

    const gearAgent: LkdvBrainAgent = {
      id: 'agent-07-gear',
      version: '1.0.0',
      triggers: ['trip_check'],
      solve(bb) {
        const minC = bb.getFactValue<number>('weather.night_min_c');
        const bagComfort = bb.twin.gear.sleepingBagComfortC;
        if (typeof minC === 'number' && typeof bagComfort === 'number' && minC < bagComfort - 5) {
          bb.addVeto({
            code: 'gear_bag_under_rated',
            agentId: 'agent-07-gear',
            tier: 'safety',
            reason: `Bivouac à ${minC} °C incompatible avec un duvet confort +${bagComfort} °C.`,
          });
        }
      },
    };

    const budgetAgent: LkdvBrainAgent = {
      id: 'agent-04-budget',
      version: '1.0.0',
      triggers: ['trip_check'],
      solve(bb) {
        if (bb.hasVeto('gear_bag_under_rated')) {
          bb.addAction({
            id: 'switch-to-refuge',
            agentId: 'agent-04-budget',
            resolvesVetoCode: 'gear_bag_under_rated',
            priority: 'safety',
            headline: 'Basculer la nuit J2 en refuge gardé (22 €)',
            impactSummary: 'Évite -6 °C en bivouac avec ton duvet +5 °C (+1,8 km).',
            score: 0.92,
            patch: { stayKind: 'refuge', estimatedCostEur: 22 },
          });
        }
      },
    };

    const prefAgent: LkdvBrainAgent = {
      id: 'agent-03-discovery',
      version: '1.0.0',
      triggers: ['trip_check'],
      solve(bb) {
        bb.addAction({
          id: 'scenic-detour',
          agentId: 'agent-03-discovery',
          priority: 'tip',
          headline: 'Détour belvédère panoramique (+1,2 km)',
          impactSummary: 'Point de vue dégagé sur le massif.',
          score: 0.98,
          patch: { addPoi: 'belvedere' },
        });
      },
    };

    const twin = buildExplorerTwinV1({
      userId: 'user-2',
      level: 'regulier',
      archetype: 'explorateur_sauvage',
      sessions: [],
      gearSummary: { basePackKg: 8.1, sleepingBagComfortC: 5, criticalWearAlerts: 0 },
      wishes: [],
      clubs: [],
      pokedexKingdoms: [],
      typicalDailyBudgetEur: 30,
    });

    const t0 = performance.now();
    const bb = runBlackboardSession({
      trigger: 'trip_check',
      twin,
      agents: [weatherAgent, gearAgent, budgetAgent, prefAgent],
      maxPasses: 3,
    });
    const elapsedMs = performance.now() - t0;

    expect(elapsedMs).toBeLessThan(25);
    expect(bb.passesExecuted).toBeLessThanOrEqual(3);
    expect(bb.vetoes).toHaveLength(1);

    const verdict = arbitrateBlackboard(bb);
    // La sécurité passe TOUJOURS avant une préférence même mieux scorée (0.98)
    expect(verdict.recommendedActions[0]?.id).toBe('switch-to-refuge');
    expect(verdict.unresolvedSafetyVetoes).toHaveLength(1);
    expect(verdict.abstainRecommended).toBe(true);
  });

  it('un veto legality non résolu bloque storytelling-open-carnet-draft et les conflits departHour sont fusionnés au plus prudent', () => {
    const twin = buildExplorerTwinV1({
      userId: 'user-3',
      level: 'regulier',
      archetype: 'polyvalent',
      sessions: [],
      gearSummary: { basePackKg: 7.5, sleepingBagComfortC: 5, criticalWearAlerts: 0 },
      wishes: [],
      clubs: [],
      pokedexKingdoms: [],
      typicalDailyBudgetEur: 40,
    });

    const privacyAgent: LkdvBrainAgent = {
      id: 'agent-11-trust-moderation-privacy',
      version: '1.0.0',
      triggers: ['publish_intent'],
      solve(bb) {
        bb.addVeto({
          code: 'privacy_epz_blocked',
          agentId: this.id,
          tier: 'legality',
          reason: 'Zone protégée EPZ détectée.',
        });
      },
    };

    const storyAgent: LkdvBrainAgent = {
      id: 'agent-10-storytelling-carnets-media',
      version: '1.0.0',
      triggers: ['publish_intent'],
      solve(bb) {
        bb.addAction({
          id: 'storytelling-open-carnet-draft',
          agentId: this.id,
          priority: 'tip',
          headline: 'Publier le brouillon carnet',
          impactSummary: 'Partage public.',
          score: 0.9,
          surface: 'carnet',
          patch: { openCarnetDraft: true },
        });
      },
    };

    const hourAgentA: LkdvBrainAgent = {
      id: 'agent-01-geographer-traces',
      version: '1.0.0',
      triggers: ['publish_intent'],
      solve(bb) {
        bb.addAction({
          id: 'depart-10h',
          agentId: this.id,
          priority: 'high_value',
          headline: 'Départ 10h',
          impactSummary: 'Créneau classique.',
          score: 0.8,
          surface: 'hub',
          patch: { departHour: 10 },
        });
      },
    };

    const hourAgentB: LkdvBrainAgent = {
      id: 'agent-02-weather-hazards',
      version: '1.0.0',
      triggers: ['publish_intent'],
      solve(bb) {
        bb.addAction({
          id: 'depart-8h',
          agentId: this.id,
          priority: 'safety',
          headline: 'Départ 8h avant orage',
          impactSummary: 'Évite la crête à 14h.',
          score: 0.95,
          surface: 'hub',
          patch: { departHour: 8 },
        });
      },
    };

    const bb = runBlackboardSession({
      trigger: 'publish_intent',
      twin,
      agents: [privacyAgent, storyAgent, hourAgentA, hourAgentB],
      maxPasses: 2,
    });

    const verdict = arbitrateBlackboard(bb);
    expect(verdict.abstainRecommended).toBe(true);
    expect(verdict.recommendedActions.some((a) => a.id === 'storytelling-open-carnet-draft')).toBe(false);
    const departActions = verdict.recommendedActions.filter((a) => typeof a.patch.departHour === 'number');
    expect(departActions).toHaveLength(1);
    expect(departActions[0]?.patch.departHour).toBe(8);
  });
});
