import { describe, expect, it } from 'vitest';
import { buildExplorerTwinV1 } from '@/brains/cortex/twinBuilder';
import { runBlackboardSession } from '@/brains/cortex/blackboard';
import { arbitrateBlackboard } from '@/brains/cortex/lexicographicArbiter';
import { geographerTracesAgent } from '@/brains/agents/01-geographer-traces';
import { weatherHazardsAgent } from '@/brains/agents/02-weather-hazards';
import { discoveryPokedexAgent } from '@/brains/agents/03-discovery-pokedex';
import { budgetBookingsAgent } from '@/brains/agents/04-budget-bookings';

describe('Chantier 2 — Escouade Aventure (Agents 01, 02, 03, 04)', () => {
  const twin = buildExplorerTwinV1({
    userId: 'adv-user',
    level: 'regulier',
    archetype: 'explorateur_sauvage',
    sessions: [
      { sourceOrigin: 'lkdv_native', distanceKm: 15, elevationGainM: 800, durationMin: 240, paceFlatKmh: 4.1 },
    ],
    gearSummary: { basePackKg: 9.0, sleepingBagComfortC: 5, criticalWearAlerts: 0 },
    wishes: ['faune_sauvage', 'bivouac_etoiles'],
    clubs: ['Club Alpin'],
    pokedexKingdoms: ['Animalia'],
    typicalDailyBudgetEur: 40,
  });

  it('orchestre les 4 Agents Aventure sur un scénario orage + budget dépassé + diversité MMR en < 25 ms', () => {
    const bb = runBlackboardSession({
      trigger: 'trip_check',
      surface: 'hub',
      twin,
      agents: [
        geographerTracesAgent,
        weatherHazardsAgent,
        discoveryPokedexAgent,
        budgetBookingsAgent,
      ],
      context: {
        stage: { distanceKm: 24, elevationGainM: 1450, departHour: 11, sunsetHour: 19, mode: 'trail' },
        weather: {
          valleyTempC: 12,
          valleyElevationM: 600,
          targetElevationM: 2400,
          windKmh: 55,
          stormExpectedAfterHour: 14,
          slopeDegrees: 22,
          beraAvalancheRisk: 2,
        },
        budget: {
          durationDays: 3,
          budgetCapEur: 120,
          transitEur: 50,
          stayPerNightEur: 65,
          foodPerDayEur: 25,
        },
        discoveryCandidates: [
          { id: 'd1', title: 'Musée A', category: 'musee', tags: ['culture'], estimatedCostEur: 15, indoorFallback: true },
          { id: 'd2', title: 'Musée B', category: 'musee', tags: ['culture'], estimatedCostEur: 12, indoorFallback: true },
          { id: 'd3', title: 'Affût Chamois', category: 'faune', tags: ['faune_sauvage'], estimatedCostEur: 0, pokedexSpecies: 'Chamois alpin', seasonMatchScore: 0.9 },
        ],
      },
    });

    expect(bb.elapsedMs).toBeLessThan(25);
    expect(bb.hasVeto('weather_ridge_storm')).toBe(true);
    expect(bb.hasVeto('geographer_daylight_breach')).toBe(true);
    expect(bb.hasVeto('budget_cap_exceeded')).toBe(true);

    const verdict = arbitrateBlackboard(bb);
    // Sécurité (météo/soleil) passe strictement avant budget et découvertes
    expect(verdict.recommendedActions[0]?.priority).toBe('safety');
    expect(verdict.unresolvedSafetyVetoes.map((v) => v.code)).toEqual(expect.arrayContaining(['weather_ridge_storm', 'geographer_daylight_breach']));
    expect(verdict.abstainRecommended).toBe(true);
    expect(verdict.unresolvedHardVetoes).toHaveLength(0);
  });
});
