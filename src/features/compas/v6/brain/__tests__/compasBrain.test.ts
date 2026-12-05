import { describe, expect, it } from 'vitest';
import type { ResolvedTripIntent } from '../../engine/deductionEngine';
import type { UserFusionContext } from '../../types';
import { resolveActivityContract, resolveGroupCapacity } from '../coupledFatigue';
import { solveMultiDayItinerary } from '../multiDaySolver';
import {
  buildOfflineFieldPack,
  deserializeOfflineFieldPack,
  serializeOfflineFieldPack,
} from '../offlineFieldPack';
import {
  applyBrainFeedback,
  createColdStartLearningState,
  scoreVariantLinUcb,
} from '../onlineLearner';
import { evaluateRealtimeFieldTrigger } from '../realtimeReoptimizer';
import type {
  DailyWeatherWindow,
  GroundTruthBundle,
  GroundTruthStage,
  UnifiedBrainInput,
} from '../types';

function makeBaseFusion(): UserFusionContext {
  return {
    userId: 'user-test-1',
    displayName: 'Alex',
    homeCity: 'Paris',
    homeCountryCode: 'FR',
    inferredProfile: 'aventurier',
    inferredLevel: 'aguerri',
    favoriteActivities: ['trekking'],
    recentDestinations: ['Chamonix'],
    clubNames: ['CAF Paris'],
    inventory: [],
    socialListings: [],
    shopCatalog: [],
  };
}

function makeWeather(days: number, overrides?: Partial<DailyWeatherWindow>): DailyWeatherWindow[] {
  return Array.from({ length: days }, (_, i) => ({
    dateIso: `2026-09-0${i + 1}`,
    minTempC: 7,
    maxTempC: 19,
    precipitationMm: 0,
    maxWindKmh: 18,
    stormAfterHour: null,
    sunriseMin: 420,
    sunsetMin: 1200,
    daylightMin: 780,
    isForecastLive: true,
    ...overrides,
  }));
}

function makeStages(
  count: number,
  baseLat: number,
  baseLon: number,
  overrides?: Partial<GroundTruthStage>
): GroundTruthStage[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `st-${i + 1}`,
    name: `Étape ${i + 1}`,
    lat: baseLat + i * 0.04,
    lon: baseLon + i * 0.03,
    distanceKm: 16,
    elevationGainM: 950,
    elevationLossM: 880,
    maxAltitudeM: 2450,
    sacGrade: 3,
    surface: 'trail',
    waterPointsCount: 2,
    maxDryStretchKm: 7,
    shelterAvailable: true,
    bivouacAllowed: true,
    resupplyAvailable: i % 2 === 1,
    stayName: `Refuge Étape ${i + 1}`,
    stayKind: 'refuge',
    stayPriceEur: 58,
    source: 'postgis',
    ...overrides,
  }));
}

describe('Compas Brain V6 — Golden Routes GR-1 à GR-4', () => {
  it('GR-1 : Trek Alpin 4j Écrins — fatigue TSB -22, approche J1, refuge fermé exclu, orage J2', () => {
    const intent: ResolvedTripIntent = {
      origin: 'Paris',
      destination: 'Massif des Écrins',
      startDate: '2026-09-10',
      endDate: '2026-09-13',
      durationDays: 4,
      partySize: 1,
      activity: 'trekking',
      pace: 'normal',
      nights: 'refuge',
      level: 'aguerri',
      budgetEur: 450,
      carFree: true,
      maxPackKg: 12,
      wishes: [],
      avoid: [],
      deductions: [],
    };
    const contract = resolveActivityContract(intent.activity, intent.nights);
    const weather = makeWeather(4);
    weather[1] = { ...weather[1], stormAfterHour: 14, maxWindKmh: 62, precipitationMm: 14 };

    const groundTruth: GroundTruthBundle = {
      originCoord: { lat: 48.8566, lon: 2.3522, label: 'Paris' },
      destCoord: { lat: 44.92, lon: 6.35, label: 'Écrins' },
      approachKm: 580,
      approachDurationMin: 300, // 5h train+bus
      egressDurationMin: 270,
      approachMode: 'train',
      candidateStages: makeStages(4, 44.92, 6.35),
      refuges: [
        {
          id: 'ref-closed',
          name: 'Refuge Fermé Septembre',
          lat: 44.93,
          lon: 6.36,
          altitudeM: 2600,
          isGuarded: true,
          openMonths: [6, 7, 8], // fermé en septembre (9)
          capacity: 40,
        },
        {
          id: 'ref-open',
          name: 'Refuge du Glacier Blanc',
          lat: 44.94,
          lon: 6.38,
          altitudeM: 2542,
          isGuarded: true,
          openMonths: [6, 7, 8, 9],
          capacity: 60,
        },
      ],
      waterPoints: [{ lat: 44.93, lon: 6.36, label: 'Source Torrent' }],
      escapeAnchors: [{ lat: 44.91, lon: 6.45, label: 'Ailefroide Vallée' }],
      morOffers: [],
      weatherByDay: weather,
    };

    const input: UnifiedBrainInput = {
      intent,
      fusion: makeBaseFusion(),
      physiology: {
        source: 'explorer_v2',
        sessionCount: 14,
        ctl: 62,
        atl: 84,
        tsb: -22,
        acwr: 1.42,
        readinessScore: 54,
        acclimatizedAltitudeM: 2100,
        bodyMassKg: 72,
        rehabPainHigh: false,
        hardVetoes: [],
      },
      gear: {
        basePackKg: 8.5,
        bivouacCapable: false,
        sleepingBagComfortC: 5,
        sleepingBagLimitC: 0,
        waterCarryCapacityL: 2.5,
        wornOutItems: [],
      },
      group: resolveGroupCapacity({
        size: 1,
        weakestLevel: 'aguerri',
        contract,
        budgetPerPersonEur: 450,
      }),
      learningState: createColdStartLearningState({ level: 'aguerri', profile: 'aventurier' }),
      groundTruth,
    };

    const plan = solveMultiDayItinerary(input);
    expect(plan.abstained).toBe(false);
    expect(plan.lifecycleState).toBe('DRAFT');
    expect(plan.invariants.hardPassed).toBe(false);
    expect(plan.invariants.checks.find((c) => c.id === 'plan_b_availability')?.passed).toBe(false);
    expect(plan.days).toHaveLength(4);
    expect(plan.variants).toHaveLength(3);
    // Refuge fermé exclu : aucun jour ne dort au Refuge Fermé Septembre
    expect(plan.days.every((d) => d.stayName !== 'Refuge Fermé Septembre')).toBe(true);
    // Orage J2 pris en compte dans les arbitrages et heure de départ avancée
    expect(plan.tradeoffs.some((t) => /orage/i.test(t))).toBe(true);
    expect(plan.days[1].state.startTimeMin).toBeLessThanOrEqual(420);
    // Aucun chiffre ni destination affichés comme itinéraire de secours.
    expect(plan.days.every((d) => d.state.planB.bailoutCoord === null && d.state.planB.durationMin === null)).toBe(true);
  });

  it('GR-2 : Bivouac 3j Vercors — duo mixte maillon faible + nuit 1°C < confort duvet +5°C', () => {
    const intent: ResolvedTripIntent = {
      origin: 'Lyon',
      destination: 'Hauts Plateaux du Vercors',
      startDate: '2026-10-05',
      endDate: '2026-10-07',
      durationDays: 3,
      partySize: 2,
      activity: 'bivouac',
      pace: 'normal',
      nights: 'bivouac',
      level: 'debut',
      budgetEur: 250,
      carFree: false,
      maxPackKg: 13,
      wishes: [],
      avoid: [],
      deductions: [],
    };
    const contract = resolveActivityContract(intent.activity, intent.nights);
    const input: UnifiedBrainInput = {
      intent,
      fusion: makeBaseFusion(),
      physiology: {
        source: 'explorer_v2',
        sessionCount: 6,
        ctl: 38,
        atl: 35,
        tsb: 3,
        acwr: 0.92,
        readinessScore: 82,
        acclimatizedAltitudeM: 1500,
        bodyMassKg: 70,
        rehabPainHigh: false,
        hardVetoes: [],
      },
      gear: {
        basePackKg: 9.0,
        bivouacCapable: true,
        sleepingBagComfortC: 5,
        sleepingBagLimitC: 0,
        waterCarryCapacityL: 4.0,
        wornOutItems: [],
      },
      group: resolveGroupCapacity({
        size: 2,
        weakestLevel: 'debut',
        contract,
        budgetPerPersonEur: 250,
        hasMixedLevels: true,
      }),
      learningState: createColdStartLearningState({ level: 'debut', profile: 'polyvalent' }),
      groundTruth: {
        originCoord: { lat: 45.764, lon: 4.8357, label: 'Lyon' },
        destCoord: { lat: 44.85, lon: 5.48, label: 'Vercors' },
        approachKm: 120,
        approachDurationMin: 110,
        egressDurationMin: 110,
        approachMode: 'car',
        candidateStages: makeStages(3, 44.85, 5.48, {
          distanceKm: 18,
          elevationGainM: 900,
          stayKind: 'bivouac',
          waterPointsCount: 0,
          maxDryStretchKm: 18,
        }),
        refuges: [
          {
            id: 'ref-vercors',
            name: 'Cabane de Pré Peyret',
            lat: 44.86,
            lon: 5.5,
            altitudeM: 1600,
            isGuarded: false,
            openMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
            capacity: 12,
          },
        ],
        waterPoints: [],
        escapeAnchors: [{ lat: 44.88, lon: 5.55, label: 'Gresse-en-Vercors' }],
        morOffers: [],
        weatherByDay: makeWeather(3, { minTempC: 1, maxTempC: 13 }),
      },
    };

    const plan = solveMultiDayItinerary(input);
    expect(plan.lifecycleState).toBe('DRAFT');
    // Maillon faible débutant : D+ plafonné <= 650 m/j
    expect(plan.days.every((d) => (d.elevationGainM ?? 0) <= 650)).toBe(true);
    // Nuit 1°C < confort +5°C - 2°C -> bivouac basculé vers refuge/abri
    expect(plan.days.every((d) => d.stayKind !== 'bivouac')).toBe(true);
    expect(plan.tradeoffs.some((t) => /Groupe hétérogène/i.test(t))).toBe(true);
  });

  it('GR-3 : Voyage 5j Lisbonne-Sintra — Cold-Start, sans voiture, arbitrage budget 550 €', () => {
    const intent: ResolvedTripIntent = {
      origin: 'Paris',
      destination: 'Lisbonne',
      startDate: '2026-11-02',
      endDate: '2026-11-06',
      durationDays: 5,
      partySize: 1,
      activity: 'city',
      pace: 'normal',
      nights: 'hebergement',
      level: 'regulier',
      budgetEur: 550,
      carFree: true,
      maxPackKg: 8,
      wishes: [],
      avoid: [],
      deductions: [],
    };
    const contract = resolveActivityContract(intent.activity, intent.nights);
    const input: UnifiedBrainInput = {
      intent,
      fusion: makeBaseFusion(),
      physiology: {
        source: 'cold_start_prior',
        sessionCount: 0,
        ctl: 20,
        atl: 18,
        tsb: 2,
        acwr: 0.9,
        readinessScore: 80,
        acclimatizedAltitudeM: 500,
        bodyMassKg: 70,
        rehabPainHigh: false,
        hardVetoes: [],
      },
      gear: {
        basePackKg: 3.5,
        bivouacCapable: false,
        sleepingBagComfortC: null,
        sleepingBagLimitC: null,
        waterCarryCapacityL: 1.5,
        wornOutItems: [],
      },
      group: resolveGroupCapacity({
        size: 1,
        weakestLevel: 'regulier',
        contract,
        budgetPerPersonEur: 550,
      }),
      learningState: createColdStartLearningState({ level: 'regulier', profile: 'touriste' }),
      groundTruth: {
        originCoord: { lat: 48.8566, lon: 2.3522, label: 'Paris' },
        destCoord: { lat: 38.7223, lon: -9.1393, label: 'Lisbonne' },
        approachKm: 1450,
        approachDurationMin: 280,
        egressDurationMin: 240,
        approachMode: 'flight',
        candidateStages: makeStages(5, 38.72, -9.14, {
          distanceKm: 11,
          elevationGainM: 220,
          elevationLossM: 220,
          maxAltitudeM: 250,
          surface: 'paved',
          stayKind: 'hebergement',
          stayPriceEur: null,
        }),
        refuges: [],
        waterPoints: [],
        escapeAnchors: [{ lat: 38.71, lon: -9.14, label: 'Gare Rossio' }],
        morOffers: [
          {
            id: 'nuitee-budget',
            vertical: 'hotel',
            provider: 'nuitee',
            title: 'GuestHouse Alfama',
            subtitle: 'Lisbonne',
            amountEur: 55,
            currency: 'EUR',
            date: '2026-11-02',
            bookableInApp: true,
          },
          {
            id: 'nuitee-lux',
            vertical: 'hotel',
            provider: 'nuitee',
            title: 'Palace Chiado 5*',
            subtitle: 'Lisbonne',
            amountEur: 260,
            currency: 'EUR',
            date: '2026-11-02',
            bookableInApp: true,
          },
        ],
        weatherByDay: makeWeather(5, { minTempC: 14, maxTempC: 21 }),
      },
    };

    const plan = solveMultiDayItinerary(input);
    expect(plan.lifecycleState).toBe('VERIFIED');
    expect(plan.invariants.allPassed).toBe(true);
    // Choisit l'offre Nuitée respectant le budget 550 €
    expect(plan.days[0].stayName).toBe('GuestHouse Alfama');
    expect(plan.days.every((d) => d.move !== 'Route')).toBe(true);
  });

  it('GR-4 : Bikepacking 4j Loire + Rééducation genou — veto douleur plafonne fitScore <= 25', () => {
    const intent: ResolvedTripIntent = {
      origin: 'Orléans',
      destination: 'Loire à Vélo',
      startDate: '2026-06-10',
      endDate: '2026-06-13',
      durationDays: 4,
      partySize: 1,
      activity: 'cycling',
      pace: 'tranquille',
      nights: 'hebergement',
      level: 'regulier',
      budgetEur: 480,
      carFree: true,
      maxPackKg: 8,
      wishes: [],
      avoid: [],
      deductions: [],
    };
    const contract = resolveActivityContract(intent.activity, intent.nights);
    const input: UnifiedBrainInput = {
      intent,
      fusion: makeBaseFusion(),
      physiology: {
        source: 'explorer_v2',
        sessionCount: 10,
        ctl: 40,
        atl: 30,
        tsb: 10,
        acwr: 0.85,
        readinessScore: 45,
        acclimatizedAltitudeM: 300,
        bodyMassKg: 74,
        rehabPainHigh: true,
        hardVetoes: ['rehab_pain_high'],
      },
      gear: {
        basePackKg: 6.0,
        bivouacCapable: false,
        sleepingBagComfortC: null,
        sleepingBagLimitC: null,
        waterCarryCapacityL: 2.0,
        wornOutItems: [
          { itemId: 'tire-1', label: 'Pneu gravel arrière', wearRatio: 0.94, critical: true },
        ],
      },
      group: resolveGroupCapacity({
        size: 1,
        weakestLevel: 'regulier',
        contract,
        budgetPerPersonEur: 480,
      }),
      learningState: createColdStartLearningState({ level: 'regulier', profile: 'polyvalent' }),
      groundTruth: {
        originCoord: { lat: 47.9, lon: 1.9, label: 'Orléans' },
        destCoord: { lat: 47.39, lon: 0.68, label: 'Tours' },
        approachKm: 110,
        approachDurationMin: 75,
        egressDurationMin: 75,
        approachMode: 'train',
        candidateStages: makeStages(4, 47.4, 0.7, {
          distanceKm: 75,
          elevationGainM: 320,
          elevationLossM: 300,
          maxAltitudeM: 180,
          surface: 'paved',
          stayKind: 'hebergement',
          stayPriceEur: 75,
        }),
        refuges: [],
        waterPoints: [],
        escapeAnchors: [{ lat: 47.41, lon: 0.71, label: 'Gare TER Amboise' }],
        morOffers: [],
        weatherByDay: makeWeather(4, { maxWindKmh: 35 }),
      },
    };

    const plan = solveMultiDayItinerary(input);
    expect(plan.activeVetoes).toContain('rehab_pain_high');
    expect(plan.days.every((d) => d.fitScore <= 25)).toBe(true);
    expect(plan.days.every((d) => (d.distanceKm ?? 0) <= 55)).toBe(true);
    expect(plan.tradeoffs.some((t) => /Pneu gravel arrière/i.test(t))).toBe(true);
  });

  it('Abstention honnête : refuse alpinisme glaciaire sans topo certifié', () => {
    const intent: ResolvedTripIntent = {
      origin: 'Chamonix',
      destination: 'Mont Blanc',
      startDate: '2026-07-15',
      endDate: '2026-07-17',
      durationDays: 3,
      partySize: 2,
      activity: 'trekking',
      pace: 'soutenu',
      nights: 'refuge',
      level: 'aguerri',
      budgetEur: 600,
      carFree: true,
      maxPackKg: 12,
      wishes: [],
      avoid: [],
      deductions: [],
    };
    const contract = resolveActivityContract(intent.activity, intent.nights);
    const plan = solveMultiDayItinerary({
      intent,
      fusion: makeBaseFusion(),
      physiology: {
        source: 'cold_start_prior',
        sessionCount: 0,
        ctl: 30,
        atl: 25,
        tsb: 5,
        acwr: 0.9,
        readinessScore: 80,
        acclimatizedAltitudeM: 1200,
        bodyMassKg: 72,
        rehabPainHigh: false,
        hardVetoes: [],
      },
      gear: {
        basePackKg: 8,
        bivouacCapable: false,
        sleepingBagComfortC: 0,
        sleepingBagLimitC: -5,
        waterCarryCapacityL: 2.5,
        wornOutItems: [],
      },
      group: resolveGroupCapacity({ size: 2, weakestLevel: 'aguerri', contract, budgetPerPersonEur: 600 }),
      learningState: createColdStartLearningState(),
      groundTruth: {
        originCoord: { lat: 45.92, lon: 6.86 },
        destCoord: { lat: 45.83, lon: 6.86 },
        approachKm: 10,
        approachDurationMin: 30,
        egressDurationMin: 30,
        approachMode: 'foot',
        candidateStages: [],
        refuges: [],
        waterPoints: [],
        escapeAnchors: [],
        morOffers: [],
        weatherByDay: makeWeather(3),
      },
      technicalDomainFlag: 'glacier_alpinism',
    });

    expect(plan.abstained).toBe(true);
    expect(plan.lifecycleState).toBe('ABSTAINED');
    expect(plan.days).toHaveLength(0);
    expect(plan.activeVetoes).toContain('unsupported_technical_domain');
  });
});

describe('Compas Brain V6 — Auto-apprentissage (Kalman 1D + LinUCB + Bradley-Terry)', () => {
  it('converge sur l allure personnelle et apprend une préférence de variante via Bradley-Terry', () => {
    let state = createColdStartLearningState({ level: 'regulier', profile: 'polyvalent' });
    const wildVec = [0.9, 0.95, 0.9, 0.1, 0.2, 0.2, 0.7, 0.5, 0.2, 0.6, 0.6, 1, 0, 1, 0.4, 0.8];
    const comfortVec = [0.2, 0.2, 0.0, 0.95, 0.8, 0.9, 0.3, 0.8, 0.2, 0.6, 0.2, 1, 1, 0, 0.4, 0.8];

    // 6 sessions où l'utilisateur est ~18 % plus lent en montée et choisit systématiquement la variante sauvage
    for (let i = 0; i < 6; i++) {
      const res = applyBrainFeedback(state, {
        eventType: 'variant_chosen',
        contextVector: wildVec,
        rejectedContextVector: comfortVec,
        reward: 0.8,
        predictedDurationSec: 10_000,
        observedDurationSec: 11_800,
        slopeBucket: 'up',
        gpsNoiseFiltered: true,
      });
      state = res.nextState;
    }

    expect(state.paceUpFactor).toBeGreaterThan(1.1);
    expect(state.calibrationSessionsCount).toBe(6);
    expect(scoreVariantLinUcb(state, wildVec, 0)).toBeGreaterThan(
      scoreVariantLinUcb(state, comfortVec, 0)
    );
  });

  it('calibre une télémétrie valide sans en faire une préférence et rejette le bruit', () => {
    const initial = createColdStartLearningState();
    const event = {
      eventType: 'telemetry_calibrated' as const,
      contextVector: Array(16).fill(0.5),
      reward: 0.8,
      predictedDurationSec: 3600,
      observedDurationSec: 4320,
      slopeBucket: 'up' as const,
    };
    const accepted = applyBrainFeedback(initial, { ...event, gpsNoiseFiltered: true }).nextState;
    const rejected = applyBrainFeedback(initial, { ...event, gpsNoiseFiltered: false }).nextState;
    expect(accepted.paceUpFactor).toBeGreaterThan(initial.paceUpFactor);
    expect(accepted.calibrationSessionsCount).toBe(1);
    expect(rejected.calibrationSessionsCount).toBe(0);
    for (const result of [accepted, rejected]) {
      expect(result.linucbUpdatesCount).toBe(0);
      expect(result.linucbB).toEqual(initial.linucbB);
      expect(result.linucbAInv).toEqual(initial.linucbAInv);
    }
  });
});

describe('Compas Brain V6 — Pack Offline & Ré-optimisation Temps Réel (< 150 ms)', () => {
  it('sérialise le pack et signale dérive ETA ou orage sans inventer de repli', () => {
    const intent: ResolvedTripIntent = {
      origin: 'Grenoble',
      destination: 'Belledonne',
      startDate: '2026-08-10',
      endDate: '2026-08-12',
      durationDays: 3,
      partySize: 1,
      activity: 'trekking',
      pace: 'normal',
      nights: 'refuge',
      level: 'regulier',
      budgetEur: 300,
      carFree: true,
      maxPackKg: 10,
      wishes: [],
      avoid: [],
      deductions: [],
    };
    const contract = resolveActivityContract(intent.activity, intent.nights);
    const groundTruth: GroundTruthBundle = {
      originCoord: { lat: 45.18, lon: 5.72 },
      destCoord: { lat: 45.22, lon: 6.02 },
      approachKm: 35,
      approachDurationMin: 45,
      egressDurationMin: 45,
      approachMode: 'train',
      candidateStages: makeStages(3, 45.22, 6.02),
      refuges: [],
      waterPoints: [{ lat: 45.23, lon: 6.03, label: 'Source du Lac' }],
      escapeAnchors: [{ lat: 45.21, lon: 5.98, label: 'Village Allemond' }],
      morOffers: [],
      weatherByDay: makeWeather(3),
    };
    const learningState = createColdStartLearningState();
    const plan = solveMultiDayItinerary({
      intent,
      fusion: makeBaseFusion(),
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
      group: resolveGroupCapacity({ size: 1, weakestLevel: 'regulier', contract, budgetPerPersonEur: 300 }),
      learningState,
      groundTruth,
    });

    const pack = buildOfflineFieldPack({
      tripId: 'trip-offline-1',
      destination: 'Belledonne',
      activity: 'trekking',
      plan,
      groundTruth,
      learningState,
    });
    const roundTripped = deserializeOfflineFieldPack(serializeOfflineFieldPack(pack));
    expect(roundTripped).not.toBeNull();

    const sunsetRes = evaluateRealtimeFieldTrigger(roundTripped!, {
      kind: 'eta_sunset_drift',
      currentDayIndex: 1,
      currentCoord: { lat: 45.1, lon: 5.9 },
      currentTimeMin: 1140, // 19h00, proche coucher soleil 20h00
      observedPaceRatio: 0.7,
    });
    expect(sunsetRes.triggered).toBe(true);
    expect(sunsetRes.offlineSafe).toBe(false);
    expect(sunsetRes.action).toBe('manual_route_review');
    expect(sunsetRes.updatedDay).toBeNull();
    expect(sunsetRes.latencyMs).toBeLessThan(150);

    const stormRes = evaluateRealtimeFieldTrigger(roundTripped!, {
      kind: 'weather_storm_alert',
      currentDayIndex: 2,
      currentCoord: { lat: 45.24, lon: 6.03 },
      currentTimeMin: 780, // 13h00
      ridgeWindKmh: 78,
      precipMmH: 12,
    });
    expect(stormRes.triggered).toBe(true);
    expect(stormRes.action).toBe('manual_route_review');
    expect(stormRes.updatedDay).toBeNull();
    const waterRes = evaluateRealtimeFieldTrigger(roundTripped!, {
      kind: 'water_or_refuge_incident', currentDayIndex: 2,
      currentCoord: { lat: 45.24, lon: 6.03 }, currentTimeMin: 570,
    });
    expect(waterRes.action).toBe('manual_route_review');
    expect(waterRes.updatedDay).toBeNull();
    expect(stormRes.latencyMs).toBeLessThan(150);
  });
});
