import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import type { SupabaseClient } from '@supabase/supabase-js';
import type { ResolvedTripIntent } from '../../engine/deductionEngine';
import type { UserFusionContext } from '../../types';
import { buildCorridorDecisionNodes } from '../corridorEnrichmentEngine';
import { resolveActivityContract, resolveGroupCapacity, stepDualFatigue } from '../coupledFatigue';
import { evaluateLiveExplorerTick } from '../explorerLiveBridge';
import { loadGroundTruthBundle, parseOpenMonths } from '../groundTruthLoader';
import { verifySevenInvariants } from '../invariantsVerifier';
import { partitionLinearCorridorDP, solveMultiDayItinerary } from '../multiDaySolver';
import { createColdStartLearningState } from '../onlineLearner';
import { buildDayPlanB } from '../planBGenerator';
import type { DailyWeatherWindow } from '../types';
import type { DayCoupledState, GroundTruthStage, UnifiedBrainInput } from '../types';

function baseIntent(overrides?: Partial<ResolvedTripIntent>): ResolvedTripIntent {
  return {
    origin: 'Paris',
    destination: 'Écrins',
    startDate: '2026-09-10',
    endDate: '2026-09-12',
    durationDays: 3,
    partySize: 1,
    activity: 'trekking',
    pace: 'normal',
    nights: 'refuge',
    level: 'regulier',
    budgetEur: 400,
    carFree: true,
    maxPackKg: 11,
    wishes: [],
    avoid: [],
    deductions: [],
    ...overrides,
  };
}

function baseFusion(): UserFusionContext {
  return {
    userId: 'u-adv',
    displayName: 'Test',
    homeCity: 'Paris',
    homeCountryCode: 'FR',
    inferredProfile: 'aventurier',
    inferredLevel: 'regulier',
    favoriteActivities: ['trekking'],
    recentDestinations: [],
    clubNames: [],
    inventory: [],
    socialListings: [],
    shopCatalog: [],
  };
}

describe('Contre-exemples adversariaux — non-régression P0', () => {
  it('P0-1 : contrat PostGIS exact (route_id -> compas_route_stages(p_days) + map_refuges.lng/open_months + geo_pois_around.rows) + MET Norway', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          properties: {
            timeseries: [
              {
                time: '2026-09-10T12:00:00Z',
                data: {
                  instant: { details: { air_temperature: 14.5, wind_speed: 4.2 } },
                  next_1_hours: { details: { precipitation_amount: 0.2 } },
                },
              },
            ],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    const rpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = [];
    const mockSupabase = {
      rpc: (fn: string, args: Record<string, unknown>) => {
        rpcCalls.push({ fn, args });
        if (fn === 'compas_search_routes') {
          return Promise.resolve({
            data: [{ route_id: 42, name: 'Tour des Écrins', distance_km: 48 }],
          });
        }
        if (fn === 'compas_route_stages') {
          return Promise.resolve({
            data: [
              {
                day: 1,
                start_lat: 44.9,
                start_lng: 6.3,
                end_lat: 44.95,
                end_lng: 6.35,
                distance_km: 16,
                elevation_gain_m: 850,
                elevation_loss_m: 600,
              },
            ],
          });
        }
        if (fn === 'geo_pois_around') {
          return Promise.resolve({
            data: {
              covered: true,
              rows: [
                { subtype: 'drinking_water', name: 'Source Vallon', lat: 44.951, lon: 6.351 },
                { subtype: 'village', name: 'Ailefroide', lat: 44.94, lon: 6.36 },
              ],
            },
          });
        }
        return Promise.resolve({ data: [] });
      },
      from: (table: string) => ({
        select: () => ({
          gte: () => ({
            lte: () => ({
              gte: () => ({
                lte: () => ({
                  limit: () => {
                    if (table === 'map_refuges') {
                      return Promise.resolve({
                        data: [
                          {
                            id: 'r1',
                            name: 'Refuge Pelvoux',
                            lat: 44.952,
                            lng: 6.352,
                            altitude_m: 2700,
                            is_staffed: true,
                            open_months: ['6', '7', '8', 'septembre'],
                            capacity: 50,
                          },
                        ],
                      });
                    }
                    return Promise.resolve({ data: [] });
                  },
                }),
              }),
            }),
          }),
        }),
      }),
    } as unknown as SupabaseClient;

    const bundle = await loadGroundTruthBundle({
      supabase: mockSupabase,
      intent: baseIntent(),
      originCoord: { lat: 48.85, lon: 2.35 },
      destCoord: { lat: 44.92, lon: 6.35 },
    });

    expect(rpcCalls.some((c) => c.fn === 'compas_route_stages' && c.args.p_route_id === 42 && c.args.p_days === 3)).toBe(true);
    expect(bundle.candidateStages[0].source).toBe('postgis');
    expect(bundle.candidateStages[0].startLat).toBe(44.9);
    expect(bundle.candidateStages[0].lat).toBe(44.95);
    expect(bundle.refuges[0].isGuarded).toBe(true);
    expect(bundle.refuges[0].openMonths).toEqual([6, 7, 8, 9]);
    expect(bundle.waterPoints.length).toBeGreaterThan(0);
    expect(bundle.escapeAnchors.length).toBeGreaterThan(0);
    expect(bundle.weatherByDay[0].isForecastLive).toBe(true);
    expect(bundle.weatherByDay[0].maxTempC).toBe(14.5);
    expect(parseOpenMonths(['juin', '07', '8'])).toEqual([6, 7, 8]);
    fetchSpy.mockRestore();
  });

  it('ne convertit pas un refuge à moins de 2 km en chemin de repli', () => {
    const planB = buildDayPlanB({
      dayIndex: 2, stageTitle: 'Étape fictive', stageCoord: { lat: 45, lon: 6 },
      weather: { dateIso: '2026-09-11', stormAfterHour: null } as DailyWeatherWindow,
      escapeAnchors: [{ lat: 45.012, lon: 6, label: 'Refuge de l’autre côté du vallon' }],
      refuges: [], isOutdoor: true, rehabPainHigh: false,
    });
    expect(planB.source).toBe('unverified_fallback');
    expect(planB.bailoutCoord).toBeNull();
    expect(planB.distanceKm).toBeNull();
    expect(planB.durationMin).toBeNull();
  });

  it('P0-2a : Plan B sans aucune ancre réelle est marqué unverified_fallback et ÉCHOUE l invariant outdoor', () => {
    const planB = buildDayPlanB({
      dayIndex: 1,
      stageTitle: 'Col Isolé',
      stageCoord: { lat: 45.0, lon: 6.0 },
      weather: {
        dateIso: '2026-09-10',
        minTempC: 6,
        maxTempC: 16,
        precipitationMm: 0,
        maxWindKmh: 15,
        stormAfterHour: null,
        sunriseMin: 420,
        sunsetMin: 1200,
        daylightMin: 780,
        isForecastLive: true,
      },
      escapeAnchors: [],
      refuges: [],
      isOutdoor: true,
      rehabPainHigh: false,
    });
    expect(planB.source).toBe('unverified_fallback');

    const contract = resolveActivityContract('trekking', 'refuge');
    const dayState: DayCoupledState = {
      dayIndex: 1,
      dateIso: '2026-09-10',
      startCoord: { lat: 45.0, lon: 6.0 },
      endCoord: { lat: 45.05, lon: 6.05 },
      startTimeMin: 480,
      arrivalTimeMin: 800,
      sunsetTimeMin: 1200,
      availableWindowMin: 600,
      estimatedDurationMin: 320,
      distanceKm: 12,
      elevationGainM: 600,
      elevationLossM: 500,
      maxAltitudeM: 2200,
      sleepAltitudeM: 2000,
      fatigueMetabolic: 0.4,
      fatigueEccentric: 0.2,
      fatigueTotal: 0.31,
      acclimatizedAltM: 2000,
      packWeightKg: 8,
      hydrationLiters: 2.0,
      waterResupplyOk: true,
      sleepRecoveryFactor: 0.85,
      dayCostEur: 80,
      remainingBudgetEur: 320,
      fitScore: 80,
      planB,
    };

    const inv = verifySevenInvariants({
      input: {
        intent: baseIntent({ durationDays: 1 }),
        fusion: baseFusion(),
        physiology: {
          source: 'cold_start_prior',
          sessionCount: 0,
          ctl: 30,
          atl: 25,
          tsb: 5,
          acwr: 0.9,
          readinessScore: 80,
          acclimatizedAltitudeM: 2000,
          bodyMassKg: 72,
          rehabPainHigh: false,
          hardVetoes: [],
        },
        gear: {
          basePackKg: 7,
          bivouacCapable: false,
          sleepingBagComfortC: 5,
          sleepingBagLimitC: 0,
          waterCarryCapacityL: 2.5,
          wornOutItems: [],
        },
        group: resolveGroupCapacity({ size: 1, weakestLevel: 'regulier', contract, budgetPerPersonEur: 400 }),
        learningState: createColdStartLearningState(),
        groundTruth: {
          originCoord: { lat: 45.0, lon: 6.0 },
          destCoord: { lat: 45.05, lon: 6.05 },
          approachKm: 5,
          approachDurationMin: 20,
          egressDurationMin: 20,
          approachMode: 'foot',
          candidateStages: [],
          refuges: [],
          waterPoints: [],
          escapeAnchors: [],
          morOffers: [],
          weatherByDay: [],
        },
      },
      contract,
      dayStates: [dayState],
      stayKinds: ['refuge'],
    });

    expect(inv.hardPassed).toBe(false);
    expect(inv.checks.find((c) => c.id === 'plan_b_availability')?.passed).toBe(false);
  });

  it('P0-2b : rupture spatiale (fin J1 = 45,6 -> début J2 = 46,7) et budget 0 € vs 20 € ÉCHOUENT hardPassed', () => {
    const contract = resolveActivityContract('trekking', 'refuge');
    const verifiedPlanB = {
      label: 'Refuge proche',
      bailoutCoord: { lat: 45.0, lon: 6.0 },
      distanceKm: 2,
      durationMin: 30,
      triggerCondition: 'orage',
      shelterKind: 'refuge' as const,
      source: 'verified_anchor' as const,
    };
    const d1: DayCoupledState = {
      dayIndex: 1,
      dateIso: '2026-09-10',
      startCoord: { lat: 44.95, lon: 5.95 },
      endCoord: { lat: 45.0, lon: 6.0 },
      startTimeMin: 480,
      arrivalTimeMin: 800,
      sunsetTimeMin: 1200,
      availableWindowMin: 600,
      estimatedDurationMin: 320,
      distanceKm: 10,
      elevationGainM: 500,
      elevationLossM: 400,
      maxAltitudeM: 1800,
      sleepAltitudeM: 1600,
      fatigueMetabolic: 0.3,
      fatigueEccentric: 0.15,
      fatigueTotal: 0.23,
      acclimatizedAltM: 1600,
      packWeightKg: 8,
      hydrationLiters: 2.0,
      waterResupplyOk: true,
      sleepRecoveryFactor: 0.85,
      dayCostEur: 20,
      remainingBudgetEur: 0,
      fitScore: 80,
      planB: verifiedPlanB,
    };
    const d2: DayCoupledState = {
      ...d1,
      dayIndex: 2,
      dateIso: '2026-09-11',
      startCoord: { lat: 46.0, lon: 7.0 }, // Rupture > 100 km !
      endCoord: { lat: 45.1, lon: 6.0 },
    };

    const inv = verifySevenInvariants({
      input: {
        intent: baseIntent({ durationDays: 2, budgetEur: 0 }),
        fusion: baseFusion(),
        physiology: {
          source: 'cold_start_prior',
          sessionCount: 0,
          ctl: 30,
          atl: 25,
          tsb: 5,
          acwr: 0.9,
          readinessScore: 80,
          acclimatizedAltitudeM: 1600,
          bodyMassKg: 72,
          rehabPainHigh: false,
          hardVetoes: [],
        },
        gear: {
          basePackKg: 7,
          bivouacCapable: false,
          sleepingBagComfortC: 5,
          sleepingBagLimitC: 0,
          waterCarryCapacityL: 2.5,
          wornOutItems: [],
        },
        group: resolveGroupCapacity({ size: 1, weakestLevel: 'regulier', contract, budgetPerPersonEur: 0 }),
        learningState: createColdStartLearningState(),
        groundTruth: {
          originCoord: { lat: 44.95, lon: 5.95 },
          destCoord: { lat: 45.0, lon: 6.0 },
          approachKm: 5,
          approachDurationMin: 20,
          egressDurationMin: 20,
          approachMode: 'foot',
          candidateStages: [],
          refuges: [],
          waterPoints: [],
          escapeAnchors: [],
          morOffers: [],
          weatherByDay: [],
        },
      },
      contract,
      dayStates: [d1, d2],
      stayKinds: ['refuge', 'refuge'],
    });

    expect(inv.hardPassed).toBe(false);
    expect(inv.checks.find((c) => c.id === 'spatial_continuity')?.passed).toBe(false);
    expect(inv.checks.find((c) => c.id === 'budget_envelope')?.passed).toBe(false);
  });

  it('P0-2c : fenêtre porte-à-porte négative déclenche ABSTAINED (aucun plancher fictif de 90 min)', () => {
    const contract = resolveActivityContract('trekking', 'refuge');
    const input: UnifiedBrainInput = {
      intent: baseIntent({ durationDays: 2 }),
      fusion: baseFusion(),
      physiology: {
        source: 'cold_start_prior',
        sessionCount: 0,
        ctl: 30,
        atl: 25,
        tsb: 5,
        acwr: 0.9,
        readinessScore: 80,
        acclimatizedAltitudeM: 1500,
        bodyMassKg: 72,
        rehabPainHigh: false,
        hardVetoes: [],
      },
      gear: {
        basePackKg: 7,
        bivouacCapable: false,
        sleepingBagComfortC: 5,
        sleepingBagLimitC: 0,
        waterCarryCapacityL: 2.5,
        wornOutItems: [],
      },
      group: resolveGroupCapacity({ size: 1, weakestLevel: 'regulier', contract, budgetPerPersonEur: 400 }),
      learningState: createColdStartLearningState(),
      groundTruth: {
        originCoord: { lat: 48.85, lon: 2.35 },
        destCoord: { lat: 44.92, lon: 6.35 },
        approachKm: 900,
        approachDurationMin: 720, // 12h d'approche -> arrivée à 20h00 > coucher soleil !
        egressDurationMin: 120,
        approachMode: 'train',
        candidateStages: [],
        refuges: [],
        waterPoints: [],
        escapeAnchors: [{ lat: 44.92, lon: 6.36, label: 'Vallée' }],
        morOffers: [],
        weatherByDay: [
          {
            dateIso: '2026-09-10',
            minTempC: 8,
            maxTempC: 18,
            precipitationMm: 0,
            maxWindKmh: 15,
            stormAfterHour: null,
            sunriseMin: 420,
            sunsetMin: 1140,
            daylightMin: 720,
            isForecastLive: true,
          },
        ],
      },
    };

    const plan = solveMultiDayItinerary(input);
    expect(plan.abstained).toBe(true);
    expect(plan.lifecycleState).toBe('ABSTAINED');
    expect(plan.activeVetoes).toContain('impossible_door_to_door_window');
  });

  it('P0-5 : DP exacte partitionne 8 segments ordonnés en 4 journées équilibrées + repeated bout réduit la DOMS tardive', () => {
    const rawStages: GroundTruthStage[] = Array.from({ length: 8 }, (_, i) => ({
      id: `seg-${i + 1}`,
      name: `Point ${i + 1}`,
      startLat: 45.0 + i * 0.01,
      startLon: 6.0 + i * 0.01,
      lat: 45.0 + (i + 1) * 0.01,
      lon: 6.0 + (i + 1) * 0.01,
      distanceKm: i % 2 === 0 ? 5 : 9,
      elevationGainM: i % 2 === 0 ? 250 : 450,
      elevationLossM: 300,
      maxAltitudeM: 2100,
      sacGrade: 2,
      surface: 'trail',
      waterPointsCount: 1,
      maxDryStretchKm: 5,
      shelterAvailable: true,
      bivouacAllowed: false,
      resupplyAvailable: true,
      stayName: `Refuge ${i + 1}`,
      stayKind: 'refuge',
      stayPriceEur: 55,
      source: 'postgis',
    }));

    const partitioned = partitionLinearCorridorDP(rawStages, 4);
    expect(partitioned).toHaveLength(4);
    expect(partitioned.every((s) => s.distanceKm === 14)).toBe(true);

    // Effet de répétition : J4 avec historique excentrique subit moins de nouvelle charge que J1
    const day1 = stepDualFatigue({
      prevMetabolic: 0.1,
      prevEccentric: 0.05,
      prevDayEccentricLoad: 0,
      cumEccentricLoad: 0,
      restHours: 10,
      sleepRecoveryFactor: 0.85,
      durationMin: 300,
      elevationGainM: 800,
      elevationLossM: 1200,
      packWeightKg: 9,
      bodyMassKg: 72,
      ctl: 50,
    });
    const day4 = stepDualFatigue({
      prevMetabolic: 0.1,
      prevEccentric: 0.05,
      prevDayEccentricLoad: 0,
      cumEccentricLoad: 1.2,
      restHours: 10,
      sleepRecoveryFactor: 0.85,
      durationMin: 300,
      elevationGainM: 800,
      elevationLossM: 1200,
      packWeightKg: 9,
      bodyMassKg: 72,
      ctl: 50,
    });
    expect(day4.repeatedBoutProtection).toBeGreaterThan(0.3);
    expect(day4.todayEccentricLoad).toBeLessThan(day1.todayEccentricLoad);
  });

  it('Pont live Explorer v2 : priorise douleur > orage > nuit tombante en mode hors-ligne < 150 ms', async () => {
    const pack = {
      schemaVersion: 1 as const,
      tripId: 'trip-live-1',
      generatedAtIso: '2026-09-10T06:00:00Z',
      destination: 'Écrins',
      activity: 'trekking' as const,
      days: [
        {
          dayIndex: 1,
          dateIso: '2026-09-10',
          startCoord: { lat: 44.9, lon: 6.3 },
          endCoord: { lat: 44.98, lon: 6.38 },
          startTimeMin: 480,
          arrivalTimeMin: 860,
          sunsetTimeMin: 1200,
          availableWindowMin: 660,
          estimatedDurationMin: 380,
          distanceKm: 15,
          elevationGainM: 800,
          elevationLossM: 700,
          maxAltitudeM: 2400,
          sleepAltitudeM: 2100,
          fatigueMetabolic: 0.4,
          fatigueEccentric: 0.2,
          fatigueTotal: 0.31,
          acclimatizedAltM: 2000,
          packWeightKg: 8.5,
          hydrationLiters: 2.2,
          waterResupplyOk: true,
          sleepRecoveryFactor: 0.85,
          dayCostEur: 80,
          remainingBudgetEur: 320,
          fitScore: 80,
          planB: {
            label: 'Échappatoire vers Ailefroide',
            bailoutCoord: { lat: 44.91, lon: 6.45, label: 'Ailefroide' },
            distanceKm: 4.2,
            durationMin: 65,
            triggerCondition: 'douleur ou orage',
            shelterKind: 'valley_station' as const,
            source: 'verified_anchor' as const,
          },
        },
      ],
      refuges: [],
      waterPoints: [],
      escapeAnchors: [{ lat: 44.91, lon: 6.45, label: 'Ailefroide' }],
      weatherByDay: [],
      learningState: { paceUpFactor: 1, paceDownFactor: 1, packSensitivity: 1 },
    };

    const painTick = await evaluateLiveExplorerTick(
      {
        tripId: 'trip-live-1',
        currentDayIndex: 1,
        coord: { lat: 44.93, lon: 6.34 },
        currentTimeMin: 720,
        painReported: true,
        ridgeWindKmh: 75,
      },
      pack
    );

    expect(painTick).not.toBeNull();
    expect(painTick?.triggered).toBe(true);
    expect(painTick?.action).toBe('manual_route_review');
    expect(painTick?.updatedDay).toBeNull();
    expect(painTick?.offlineSafe).toBe(false);
    expect(painTick?.latencyMs).toBeLessThan(150);
  });

  it('corridorEnrichmentEngine : génère des nœuds explicables sans publier de Plan B calculé par proximité', async () => {
    const fakeSupabase = {
      from: () => ({
        select: () => ({
          gte: () => ({
            lte: () => ({
              limit: async () => ({
                data: [
                  {
                    id: 'evt-club-1',
                    title: 'Sortie Lever de soleil Pic du Pelvoux',
                    starts_at: '2026-09-10T07:30:00Z',
                    location_name: 'Ailefroide',
                    lat: 44.89,
                    lng: 6.45,
                    activity: 'trekking',
                    club_id: 'club-ecrins',
                  },
                ],
                error: null,
              }),
            }),
          }),
        }),
      }),
    } as unknown as SupabaseClient;

    const nodes = await buildCorridorDecisionNodes({
      supabase: fakeSupabase,
      intent: baseIntent({ durationDays: 2 }),
      fusion: baseFusion({ inferredProfile: 'aventurier' }),
      days: [
        {
          day: 1,
          date: '2026-09-10',
          title: 'Ailefroide -> Glacier Blanc',
          summary: 'Montée glaciaire',
          distanceKm: 12,
          elevationGainM: 850,
          stayKind: 'refuge',
          stayName: 'Refuge du Glacier Blanc',
          stayPriceEur: 65,
          lat: 44.91,
          lon: 6.44,
          notes: '',
        },
      ],
      dayStates: [
        {
          dayIndex: 1,
          dateIso: '2026-09-10',
          startCoord: { lat: 44.89, lon: 6.45 },
          endCoord: { lat: 44.91, lon: 6.44 },
          startTimeMin: 480,
          arrivalTimeMin: 820,
          sunsetTimeMin: 1180,
          availableWindowMin: 700,
          estimatedDurationMin: 340,
          distanceKm: 12,
          elevationGainM: 850,
          elevationLossM: 120,
          maxAltitudeM: 2542,
          sleepAltitudeM: 2542,
          fatigueMetabolic: 0.35,
          fatigueEccentric: 0.15,
          fatigueTotal: 0.27,
          acclimatizedAltM: 2200,
          packWeightKg: 8.5,
          hydrationLiters: 2.0,
          waterResupplyOk: true,
          sleepRecoveryFactor: 0.85,
          dayCostEur: 80,
          remainingBudgetEur: 320,
          fitScore: 84,
          planB: {
            label: 'Échappatoire Vallouise',
            bailoutCoord: { lat: 44.86, lon: 6.48, label: 'Vallouise' },
            distanceKm: 4.5,
            durationMin: 60,
            triggerCondition: 'orage',
            shelterKind: 'valley_station',
            source: 'verified_anchor',
          },
        },
      ],
      mapPois: [
        { id: 'p1', day: 1, name: 'Belvédère du Glacier', kind: 'viewpoint', lat: 44.915, lon: 6.438 },
        { id: 'p2', day: 1, name: 'Épicerie de Vallouise', kind: 'grocery', lat: 44.885, lon: 6.455 },
      ],
    });

    expect(nodes.length).toBeGreaterThanOrEqual(4);
    const kinds = new Set(nodes.map((n) => n.kind));
    expect(kinds.has('club_outing')).toBe(true);
    expect(kinds.has('grocery_resupply')).toBe(true);
    expect(kinds.has('scenic_detour')).toBe(true);
    expect(kinds.has('activity_gem')).toBe(true);
    expect(kinds.has('plan_b')).toBe(false);
    for (const n of nodes) {
      expect(n.whyChosen.length).toBeGreaterThan(20);
      expect(n.alternative.label.length).toBeGreaterThan(5);
    }
  });
});
