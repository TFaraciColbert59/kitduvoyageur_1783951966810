import { describe, expect, it } from 'vitest';
import { buildExplorerTwinV1 } from '@/brains/cortex/twinBuilder';
import { runBlackboardSession } from '@/brains/cortex/blackboard';
import { arbitrateBlackboard } from '@/brains/cortex/lexicographicArbiter';
import { weatherHazardsAgent } from '@/brains/agents/02-weather-hazards';
import { budgetBookingsAgent } from '@/brains/agents/04-budget-bookings';
import { regulationsBivouacWaterAgent } from '@/brains/agents/05-regulations-bivouac-water';
import { bodyBiomechanicsAgent } from '@/brains/agents/06-body-biomechanics';
import { gearKitLifecycleAgent, computeWeibullWearProbability } from '@/brains/agents/07-gear-kit-lifecycle';
import { safetySosLiveAgent, buildOfflineSosCard } from '@/brains/agents/08-safety-sos-live';

describe('Chantier 3 — Escouade Terrain, Corps, Sac & Sécurité (Agents 05 à 08)', () => {
  const twin = buildExplorerTwinV1({
    userId: 'terrain-user',
    level: 'regulier',
    archetype: 'explorateur_sauvage',
    sessions: [
      { sourceOrigin: 'lkdv_native', distanceKm: 14, elevationGainM: 750, durationMin: 210, paceFlatKmh: 4.3 },
    ],
    gearSummary: { basePackKg: 7.5, sleepingBagComfortC: 5, criticalWearAlerts: 0 },
    wishes: ['bivouac_etoiles'],
    clubs: ['Club Isère'],
    pokedexKingdoms: [],
    typicalDailyBudgetEur: 35,
  });

  it('couplage Météo (-6 °C) -> Matériel (veto duvet +5 °C) -> Budget (prêt club 0 €) + Bivouac interdit + Eau + UIAA', () => {
    const bb = runBlackboardSession({
      trigger: 'trip_check',
      surface: 'hub',
      twin,
      agents: [
        weatherHazardsAgent,
        gearKitLifecycleAgent,
        budgetBookingsAgent,
        regulationsBivouacWaterAgent,
        bodyBiomechanicsAgent,
      ],
      context: {
        weather: { valleyTempC: 6, valleyElevationM: 600, targetElevationM: 2500, windKmh: 20 },
        gear: {
          stayKind: 'bivouac',
          waterLiters: 2.0,
          daysToResupply: 2,
          trackedWearItems: [{ id: 'shoe-1', name: 'Chaussures Trail', usedKm: 920, scaleEtaKm: 750 }],
        },
        budget: {
          durationDays: 2,
          budgetCapEur: 80,
          transitEur: 20,
          stayPerNightEur: 0,
          foodPerDayEur: 15,
          clubLoanAvailable: true,
        },
        regulations: {
          stayKind: 'bivouac',
          parkBivouacRule: 'forbidden',
          waterGapHours: 7,
          carryCapacityLiters: 2.0,
          ambientTempC: 26,
          transportMode: 'flight',
          packedGearNames: ['cartouche de gaz'],
        },
        body: {
          prevSleepAltitudeM: 2800,
          nextSleepAltitudeM: 3500,
          descentM: 1200,
          elevationGainM: 900,
        },
      },
    });

    expect(bb.hasVeto('gear_bag_under_rated')).toBe(true);
    expect(bb.hasVeto('regulations_bivouac_forbidden')).toBe(true);
    expect(bb.hasVeto('regulations_water_deficit')).toBe(true);
    expect(bb.hasVeto('body_acclimatation_breach')).toBe(true);
    expect((bb.getFactValue<string[]>('regulations.iata_cabin_blocked') ?? []).length).toBeGreaterThan(0);
    expect(bb.actions.some((a) => a.id === 'regulations-iata-hold-luggage')).toBe(true);
    expect(bb.getFactValue<number>('gear.taxonomy_count')).toBeGreaterThanOrEqual(190);
    expect(computeWeibullWearProbability(920, 750)).toBeGreaterThan(0.8);

    const verdict = arbitrateBlackboard(bb);
    expect(verdict.recommendedActions.some((a) => a.id === 'budget-club-loan-sleeping-bag')).toBe(true);
    expect(verdict.unresolvedSafetyVetoes.map((v) => v.code)).toEqual(expect.arrayContaining(['gear_bag_under_rated', 'regulations_water_deficit', 'body_acclimatation_breach']));
    expect(verdict.abstainRecommended).toBe(true);
    expect(verdict.unresolvedLegalityVetoes).toHaveLength(0);
  });

  it('Agent 08 Sécurité SOS génère la fiche offline DD/DMS, active Mode Survie < 15 % et détecte voiture > 35 km/h', () => {
    const sos = buildOfflineSosCard({ lat: 45.8326, lon: 6.8652, altitudeM: 2450, batteryPct: 12 });
    expect(sos.sms114Body).toContain('SOS LKDV GPS 45.83260, 6.86520');
    expect(sos.dms).toContain('45°49');

    const bb = runBlackboardSession({
      trigger: 'live_gps',
      surface: 'explorer',
      twin,
      agents: [safetySosLiveAgent],
      context: {
        liveSafety: {
          lat: 45.8326,
          lon: 6.8652,
          altitudeM: 2450,
          batteryPct: 12,
          speedKmh: 58,
          highSpeedDurationSec: 60,
          sportFamily: 'foot',
        },
      },
    });

    expect(bb.hasVeto('safety_low_battery_survival')).toBe(true);
    expect(bb.actions.some((a) => a.id === 'safety-enable-survival-mode')).toBe(true);
    expect(bb.actions.some((a) => a.id === 'safety-crop-vehicle-segment')).toBe(true);
  });
});
