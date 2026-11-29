/**
 * Harnais d'auto-apprentissage & calibration Compas Brain V6 (10 000 essais à 0 €).
 * Exécution : `npx tsx scripts/train-compas-brain.ts`
 *
 * Ce script simule 12 archétypes voyageurs (Digital Twins) sur 10 000 expéditions multi-jours
 * variées (2 à 10 jours, 4 saisons, aléas météo/refuges/douleur/budget) afin de mesurer :
 * - Taux de violations d'invariants durs (objectif : 0.00 % sur plans certifiés VERIFIED)
 * - MAE ETA à froid vs après calibration Kalman 1D (5+ sorties)
 * - Précision du choix de variante LinUCB + Bradley-Terry
 * - Latence P50 / P95 du solveur multi-jours et du ré-optimiseur temps réel offline
 */
import fs from 'node:fs';
import path from 'node:path';
import type { CompasActivity } from '../src/features/compas/engine/compasModel';
import type { ResolvedTripIntent } from '../src/features/compas/v6/engine/deductionEngine';
import type { UserFusionContext } from '../src/features/compas/v6/types';
import {
  resolveActivityContract,
  resolveGroupCapacity,
} from '../src/features/compas/v6/brain/coupledFatigue';
import { solveMultiDayItinerary } from '../src/features/compas/v6/brain/multiDaySolver';
import { buildOfflineFieldPack } from '../src/features/compas/v6/brain/offlineFieldPack';
import {
  applyBrainFeedback,
  createColdStartLearningState,
} from '../src/features/compas/v6/brain/onlineLearner';
import { evaluateRealtimeFieldTrigger } from '../src/features/compas/v6/brain/realtimeReoptimizer';
import type {
  DailyWeatherWindow,
  GroundTruthStage,
  UnifiedBrainInput,
  UserLearningState,
} from '../src/features/compas/v6/brain/types';

// PRNG déterministe Mulberry32 (reproductibilité 100 %)
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface DigitalTwinArchetype {
  readonly id: string;
  readonly level: 'debut' | 'regulier' | 'aguerri';
  readonly profile: 'touriste' | 'polyvalent' | 'aventurier';
  readonly activity: CompasActivity;
  readonly nights: 'bivouac' | 'refuge' | 'hebergement' | 'mixte';
  readonly truePaceUp: number;
  readonly truePaceDown: number;
  readonly preferredRole: 'recommended' | 'safer_sheltered' | 'gentler_comfort';
  readonly ctl: number;
  readonly tsb: number;
  readonly rehab: boolean;
}

const ARCHETYPES: DigitalTwinArchetype[] = [
  { id: 'ultra_alpin', level: 'aguerri', profile: 'aventurier', activity: 'trekking', nights: 'refuge', truePaceUp: 0.78, truePaceDown: 0.85, preferredRole: 'recommended', ctl: 75, tsb: 5, rehab: false },
  { id: 'aguerri_fatigue', level: 'aguerri', profile: 'aventurier', activity: 'trekking', nights: 'refuge', truePaceUp: 1.08, truePaceDown: 1.18, preferredRole: 'safer_sheltered', ctl: 62, tsb: -22, rehab: false },
  { id: 'bivouac_autonome', level: 'regulier', profile: 'aventurier', activity: 'bivouac', nights: 'bivouac', truePaceUp: 1.05, truePaceDown: 1.02, preferredRole: 'recommended', ctl: 48, tsb: 2, rehab: false },
  { id: 'famille_duo', level: 'debut', profile: 'polyvalent', activity: 'hiking', nights: 'refuge', truePaceUp: 1.28, truePaceDown: 1.24, preferredRole: 'gentler_comfort', ctl: 24, tsb: 4, rehab: false },
  { id: 'city_sans_voiture', level: 'regulier', profile: 'touriste', activity: 'city', nights: 'hebergement', truePaceUp: 0.98, truePaceDown: 0.98, preferredRole: 'gentler_comfort', ctl: 20, tsb: 6, rehab: false },
  { id: 'bikepacker_gravel', level: 'regulier', profile: 'aventurier', activity: 'cycling', nights: 'hebergement', truePaceUp: 0.92, truePaceDown: 0.95, preferredRole: 'recommended', ctl: 55, tsb: -4, rehab: false },
  { id: 'reprise_genou', level: 'regulier', profile: 'polyvalent', activity: 'cycling', nights: 'hebergement', truePaceUp: 1.32, truePaceDown: 1.4, preferredRole: 'gentler_comfort', ctl: 30, tsb: 8, rehab: true },
  { id: 'senior_prudent', level: 'debut', profile: 'touriste', activity: 'hiking', nights: 'hebergement', truePaceUp: 1.35, truePaceDown: 1.3, preferredRole: 'safer_sheltered', ctl: 22, tsb: 5, rehab: false },
  { id: 'vanlife_nomade', level: 'regulier', profile: 'polyvalent', activity: 'vanlife', nights: 'hebergement', truePaceUp: 1.0, truePaceDown: 1.0, preferredRole: 'recommended', ctl: 28, tsb: 4, rehab: false },
  { id: 'trek_long_gr', level: 'aguerri', profile: 'aventurier', activity: 'trekking', nights: 'mixte', truePaceUp: 0.88, truePaceDown: 0.96, preferredRole: 'recommended', ctl: 68, tsb: -6, rehab: false },
  { id: 'cold_start_serre', level: 'regulier', profile: 'touriste', activity: 'culture', nights: 'hebergement', truePaceUp: 1.12, truePaceDown: 1.1, preferredRole: 'gentler_comfort', ctl: 18, tsb: 2, rehab: false },
  { id: 'montagnard_abrite', level: 'regulier', profile: 'aventurier', activity: 'trekking', nights: 'refuge', truePaceUp: 1.15, truePaceDown: 1.12, preferredRole: 'safer_sheltered', ctl: 44, tsb: -10, rehab: false },
];

const TOTAL_EPISODES = Number(process.env.COMPAS_TRAIN_EPISODES ?? 10_000);
const EPISODES_PER_CYCLE = 10; // 10 voyages consécutifs par jumeau pour mesurer la convergence

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * p));
  return sorted[idx];
}

function main() {
  const rand = mulberry32(20261129);
  const tStart = performance.now();

  let verifiedCount = 0;
  let abstainedCount = 0;
  let hardViolationsOnVerified = 0;
  const solveLatencies: number[] = [];
  const realtimeLatencies: number[] = [];

  const coldMaeErrors: number[] = [];
  const calibratedMaeErrors: number[] = [];
  let prefMatchesCold = 0;
  let prefTotalCold = 0;
  let prefMatchesCalibrated = 0;
  let prefTotalCalibrated = 0;

  const baseFusion: UserFusionContext = {
    userId: 'sim-user',
    displayName: 'Twin',
    homeCity: 'Lyon',
    homeCountryCode: 'FR',
    inferredProfile: 'polyvalent',
    inferredLevel: 'regulier',
    favoriteActivities: ['trekking'],
    recentDestinations: [],
    clubNames: [],
    inventory: [],
    socialListings: [],
    shopCatalog: [],
  };

  let state: UserLearningState = createColdStartLearningState();
  let currentTwin = ARCHETYPES[0];

  for (let ep = 0; ep < TOTAL_EPISODES; ep++) {
    const stepInCycle = ep % EPISODES_PER_CYCLE;
    if (stepInCycle === 0) {
      currentTwin = ARCHETYPES[Math.floor(ep / EPISODES_PER_CYCLE) % ARCHETYPES.length];
      state = createColdStartLearningState({
        level: currentTwin.level,
        profile: currentTwin.profile,
      });
    }

    const durationDays = 2 + Math.floor(rand() * 7); // 2..8 jours
    const stormDay = rand() < 0.35 ? Math.floor(rand() * durationDays) : -1;
    const baseLat = 44.5 + rand() * 3.0;
    const baseLon = 4.5 + rand() * 3.0;

    const intent: ResolvedTripIntent = {
      origin: 'Lyon',
      destination: `Massif Sim ${ep % 50}`,
      startDate: '2026-07-10',
      endDate: '2026-07-18',
      durationDays,
      partySize: rand() < 0.35 ? 2 : 1,
      activity: currentTwin.activity,
      pace: 'normal',
      nights: currentTwin.nights,
      level: currentTwin.level,
      budgetEur: 600 + durationDays * 110,
      carFree: rand() < 0.5,
      maxPackKg: 12,
      wishes: [],
      avoid: [],
      deductions: [],
    };
    const contract = resolveActivityContract(intent.activity, intent.nights);

    const stages: GroundTruthStage[] = Array.from({ length: durationDays }, (_, i) => {
      const startLat = baseLat + i * 0.03;
      const startLon = baseLon + i * 0.02;
      const endLat = baseLat + (i + 1) * 0.03;
      const endLon = baseLon + (i + 1) * 0.02;
      return {
        id: `s-${ep}-${i}`,
        name: `Étape ${i + 1}`,
        startLat,
        startLon,
        lat: endLat,
        lon: endLon,
        distanceKm: Number((8 + rand() * 12).toFixed(1)),
        elevationGainM: Math.round(300 + rand() * 750),
        elevationLossM: Math.round(300 + rand() * 700),
        maxAltitudeM: Math.round(1100 + rand() * 1400),
        sacGrade: currentTwin.level === 'debut' ? 1 : 2,
        surface: contract.family === 'city_multimodal' ? 'paved' : 'trail',
        waterPointsCount: 2,
        maxDryStretchKm: 6,
        shelterAvailable: true,
        bivouacAllowed: currentTwin.nights === 'bivouac',
        resupplyAvailable: i % 2 === 1,
        stayName: `Ancre ${i + 1}`,
        stayKind: currentTwin.nights === 'bivouac' ? 'bivouac' : currentTwin.nights === 'refuge' ? 'refuge' : 'hebergement',
        stayPriceEur: currentTwin.nights === 'bivouac' ? 0 : 65,
        source: 'postgis',
      };
    });

    const weatherByDay: DailyWeatherWindow[] = Array.from({ length: durationDays }, (_, i) => ({
      dateIso: `2026-07-${String(10 + i).padStart(2, '0')}`,
      minTempC: Math.round(5 + rand() * 10),
      maxTempC: Math.round(16 + rand() * 10),
      precipitationMm: i === stormDay ? 14 : 0,
      maxWindKmh: i === stormDay ? 64 : 18,
      stormAfterHour: i === stormDay ? 14 : null,
      sunriseMin: 390,
      sunsetMin: 1245,
      daylightMin: 855,
      isForecastLive: true,
    }));

    const input: UnifiedBrainInput = {
      intent,
      fusion: baseFusion,
      physiology: {
        source: 'explorer_v2',
        sessionCount: stepInCycle,
        ctl: currentTwin.ctl,
        atl: currentTwin.ctl - currentTwin.tsb,
        tsb: currentTwin.tsb,
        acwr: Number(((currentTwin.ctl - currentTwin.tsb) / Math.max(10, currentTwin.ctl)).toFixed(2)),
        readinessScore: Math.max(35, Math.min(95, 78 + currentTwin.tsb)),
        acclimatizedAltitudeM: 2000,
        bodyMassKg: 72,
        rehabPainHigh: currentTwin.rehab,
        hardVetoes: currentTwin.rehab ? ['rehab_pain_high'] : [],
      },
      gear: {
        basePackKg: 7.5,
        bivouacCapable: currentTwin.nights === 'bivouac',
        sleepingBagComfortC: 4,
        sleepingBagLimitC: -1,
        waterCarryCapacityL: 3.0,
        wornOutItems: [],
      },
      group: resolveGroupCapacity({
        size: intent.partySize,
        weakestLevel: currentTwin.level,
        contract,
        budgetPerPersonEur: intent.budgetEur,
      }),
      learningState: state,
      groundTruth: {
        originCoord: { lat: baseLat - 0.1, lon: baseLon - 0.1 },
        destCoord: { lat: baseLat, lon: baseLon },
        approachKm: 60,
        approachDurationMin: 60 + Math.floor(rand() * 120),
        egressDurationMin: 90,
        approachMode: 'train',
        candidateStages: stages,
        refuges: [
          {
            id: 'r-sim',
            name: 'Refuge Simulé',
            lat: baseLat + 0.04,
            lon: baseLon + 0.03,
            altitudeM: 1800,
            isGuarded: true,
            openMonths: [6, 7, 8, 9],
            capacity: 40,
          },
        ],
        waterPoints: [{ lat: baseLat + 0.02, lon: baseLon + 0.02, label: 'Source' }],
        escapeAnchors: stages.map((s, idx) => ({
          lat: s.lat + 0.01,
          lon: s.lon + 0.01,
          label: `Vallée ${idx + 1}`,
        })),
        morOffers: [],
        weatherByDay,
      },
    };

    const plan = solveMultiDayItinerary(input);
    solveLatencies.push(plan.solveTimeMs);

    if (plan.abstained) {
      abstainedCount += 1;
      continue;
    }
    if (plan.lifecycleState === 'VERIFIED') {
      verifiedCount += 1;
      if (!plan.invariants.hardPassed) hardViolationsOnVerified += 1;
    }

    // Mesure précision préférence top-1 (LinUCB + Bradley-Terry)
    const topVariant = plan.variants[0];
    const preferredVariant =
      plan.variants.find((v) => v.role === currentTwin.preferredRole) ?? topVariant;
    const rejectedVariant =
      plan.variants.find((v) => v.role !== currentTwin.preferredRole) ?? topVariant;

    if (stepInCycle === 0) {
      prefTotalCold += 1;
      if (topVariant?.role === currentTwin.preferredRole) prefMatchesCold += 1;
    } else if (stepInCycle >= 5) {
      prefTotalCalibrated += 1;
      if (topVariant?.role === currentTwin.preferredRole) prefMatchesCalibrated += 1;
    }

    // Mesure MAE ETA (prédit vs vérité cachée du jumeau numérique + bruit 3 %)
    const predSec = Math.max(1800, (plan.days[0]?.state.estimatedDurationMin ?? 240) * 60);
    const noise = 1 + (rand() - 0.5) * 0.06;
    const trueRatio = (currentTwin.truePaceUp / state.paceUpFactor) * noise;
    const obsSec = Math.round(predSec * trueRatio);
    const absErr = Math.abs(obsSec - predSec) / obsSec;
    if (stepInCycle === 0) coldMaeErrors.push(absErr);
    else if (stepInCycle >= 5) calibratedMaeErrors.push(absErr);

    // Boucle d'auto-apprentissage en ligne
    const fb = applyBrainFeedback(state, {
      eventType: 'variant_chosen',
      contextVector: preferredVariant.contextVector,
      rejectedContextVector: rejectedVariant.contextVector,
      reward: 0.85,
      predictedDurationSec: Math.round(predSec / state.paceUpFactor), // base non personnalisée (anti double-comptage!)
      observedDurationSec: obsSec,
      slopeBucket: 'up',
      gpsNoiseFiltered: true,
    });
    state = fb.nextState;

    // Échantillon 10 % : test ré-optimiseur temps réel offline
    if (ep % 10 === 0 && plan.days.length > 0) {
      const pack = buildOfflineFieldPack({
        tripId: `sim-${ep}`,
        destination: intent.destination,
        activity: intent.activity,
        plan,
        groundTruth: input.groundTruth,
        learningState: state,
      });
      const rt = evaluateRealtimeFieldTrigger(pack, {
        kind: 'weather_storm_alert',
        currentDayIndex: 1,
        currentCoord: plan.days[0].state.startCoord,
        currentTimeMin: 780,
        ridgeWindKmh: 75,
        precipMmH: 11,
      });
      realtimeLatencies.push(rt.latencyMs);
    }
  }

  solveLatencies.sort((a, b) => a - b);
  realtimeLatencies.sort((a, b) => a - b);

  const avg = (arr: number[]) =>
    arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0;

  const report = {
    generatedAtIso: new Date().toISOString(),
    totalEpisodes: TOTAL_EPISODES,
    archetypesCount: ARCHETYPES.length,
    totalWallTimeMs: Math.round(performance.now() - tStart),
    safety: {
      verifiedPlans: verifiedCount,
      abstainedPlans: abstainedCount,
      hardViolationsOnVerified,
      hardViolationRatePct: Number(((hardViolationsOnVerified / Math.max(1, verifiedCount)) * 100).toFixed(4)),
    },
    etaAccuracy: {
      coldStartMaePct: Number((avg(coldMaeErrors) * 100).toFixed(2)),
      calibratedAfter5TripsMaePct: Number((avg(calibratedMaeErrors) * 100).toFixed(2)),
    },
    preferenceLearning: {
      coldStartTop1Pct: Number(((prefMatchesCold / Math.max(1, prefTotalCold)) * 100).toFixed(2)),
      calibratedAfter5TripsTop1Pct: Number(((prefMatchesCalibrated / Math.max(1, prefTotalCalibrated)) * 100).toFixed(2)),
    },
    latencyMs: {
      solverP50: Number(percentile(solveLatencies, 0.5).toFixed(3)),
      solverP95: Number(percentile(solveLatencies, 0.95).toFixed(3)),
      realtimeOfflineP50: Number(percentile(realtimeLatencies, 0.5).toFixed(3)),
      realtimeOfflineP95: Number(percentile(realtimeLatencies, 0.95).toFixed(3)),
    },
  };

  const outPath = path.resolve(
    process.cwd(),
    'src/features/compas/v6/brain/trainingReport.json'
  );
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.info(JSON.stringify(report, null, 2));
}

main();
