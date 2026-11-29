import { describe, expect, it } from 'vitest';
import { parseIntentRules } from '@/features/compas/engine/intent';
import { resolveIntentWithDeductions } from '../engine/deductionEngine';
import { resolveCuratedCircuitMeta } from '../engine/realStagesFallback';
import { buildFusionKit } from '../engine/fusionGearEngine';
import { assembleRealWorldEconomicsAndSafety, straightLineKm } from '../engine/realPlanAssembler';
import { computeTripBiomechanicsRust } from '../engine/rustBiomechanics';
import { resolveActivityContract, resolveGroupCapacity } from '../brain/coupledFatigue';
import { solveMultiDayItinerary } from '../brain/multiDaySolver';
import { createColdStartLearningState } from '../brain/onlineLearner';
import type { CompasActivity, CompasV6Day, UserFusionContext } from '../types';
import type { GroundTruthStage } from '../brain/types';

// Générateur PRNG déterministe + varié pour 50 profils humains aléatoires couvrant le monde entier
function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const DEST_POOL = [
  { label: 'Espagne', cc: 'ES' },
  { label: 'Andalousie', cc: 'ES' },
  { label: 'Lisbonne', cc: 'PT' },
  { label: 'Portugal', cc: 'PT' },
  { label: 'Italie', cc: 'IT' },
  { label: 'Sardaigne', cc: 'IT' },
  { label: 'Dolomites', cc: 'IT' },
  { label: 'Japon', cc: 'JP' },
  { label: 'Vietnam', cc: 'VN' },
  { label: 'Bali', cc: 'ID' },
  { label: 'Costa Rica', cc: 'CR' },
  { label: 'Pérou', cc: 'PE' },
  { label: 'Chili', cc: 'CL' },
  { label: 'Argentine', cc: 'AR' },
  { label: 'Maroc', cc: 'MA' },
  { label: 'Islande', cc: 'IS' },
  { label: 'Écosse', cc: 'GB' },
  { label: 'Slovénie', cc: 'SI' },
  { label: 'Amsterdam', cc: 'NL' },
  { label: 'Prague', cc: 'CZ' },
  { label: 'Croatie', cc: 'HR' },
  { label: 'Jordanie', cc: 'JO' },
  { label: 'La Réunion', cc: 'RE' },
  { label: 'Grèce', cc: 'GR' },
  { label: 'Norvège', cc: 'NO' },
  { label: 'Madère', cc: 'PT' },
  { label: 'Égypte', cc: 'EG' },
  { label: 'Bretagne', cc: 'FR' },
  { label: 'Alsace', cc: 'FR' },
  { label: 'Chamonix', cc: 'FR' },
  { label: 'Écrins', cc: 'FR' },
  { label: 'Vercors', cc: 'FR' },
  { label: 'Corse', cc: 'FR' },
  { label: 'Mercantour', cc: 'FR' },
];

const DURATIONS = ['2 jours', '3j', '4 jours', '5 jours', 'une semaine', '8 jours', '10 jours', '12 jours', '14 jours'];
const ACTIVITIES = [
  '',
  'en rando',
  'trek itinérant',
  'en bivouac',
  'road trip',
  'en van aménagé',
  'à vélo gravel',
  'city-trip musées et gastronomie',
  'plage et snorkeling',
  'ski et raquettes',
  'kayak et canyoning',
  'saut en parapente',
  'visites culturelles et grottes',
];
const GROUPS = ['', 'solo', 'en couple', 'entre amis à 4', 'en famille avec 2 enfants', 'groupe de 5 potes'];
const EXTRAS = ['', 'pas cher', 'sans voiture', 'en train depuis Lyon', 'niveau débutant', 'en refuge', 'rythme tranquille'];
const PROFILES: Array<'aventurier' | 'touriste' | 'polyvalent'> = ['aventurier', 'touriste', 'polyvalent'];
const FAVS: CompasActivity[][] = [['trekking'], ['citytrip'], ['roadtrip'], ['hiking'], []];

describe('Compas V6 — 50 tests aléatoires unitaires (Qualité Grand Public)', () => {
  const rng = makeRng(20261129);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];

  const cases = Array.from({ length: 50 }, (_, idx) => {
    const dest = pick(DEST_POOL);
    const dur = pick(DURATIONS);
    const act = pick(ACTIVITIES);
    const grp = pick(GROUPS);
    const ex = pick(EXTRAS);
    const profile = pick(PROFILES);
    const fav = pick(FAVS);
    const prompt = [dur, `à ${dest.label}`, act, grp, ex].filter(Boolean).join(' ');
    return { idx: idx + 1, dest, prompt, profile, fav };
  });

  for (const tc of cases) {
    it(`#${tc.idx} — "${tc.prompt}"`, async () => {
      const fusion = {
        userId: `u-${tc.idx}`,
        homeCity: 'Paris',
        inferredProfile: tc.profile,
        inferredLevel: 'regulier' as const,
        favoriteActivities: tc.fav,
        inventory: [],
        socialListings: [],
        shopCatalog: [],
        clubs: [],
        ownedGearCount: 3,
        wornOutCount: 0,
        clubCount: 1,
        recentTripCount: 2,
      } as unknown as UserFusionContext;

      const actions = parseIntentRules(tc.prompt, '2026-11-29');
      const intent = resolveIntentWithDeductions({
        prompt: tc.prompt,
        extractedActions: actions,
        hardSettings: {},
        fusion,
        todayIso: '2026-11-29',
      });

      // 1. Destination jamais polluée par l'activité, le groupe ou le niveau
      expect(intent.destination).not.toMatch(
        /\b(city[- ]?trip|road[- ]?trip|bivouac|niveau|famille|couple|mus[ée]es|kayak|parapente|saut|gravel|snorkeling|grottes|potes|sans voiture|pas cher)\b/i
      );

      // 2. Circuit curé réel trouvé avec un vrai code pays (jamais de faux repli Grenoble/FR sur l'étranger)
      const meta = resolveCuratedCircuitMeta(intent.destination, tc.dest.cc, intent.durationDays);
      expect(meta).not.toBeNull();
      expect(meta!.stops.length).toBe(intent.durationDays);

      const contract = resolveActivityContract(intent.activity, intent.nights);
      const isOutdoor = contract.family !== 'city_multimodal' && contract.family !== 'roadtrip_vanlife';

      const candidateStages: GroundTruthStage[] = meta!.stops.map((s, i) => ({
        order: i + 1,
        title: s.place,
        summary: s.note,
        startCoord: i === 0 ? { lat: s.lat, lon: s.lon } : { lat: meta!.stops[i - 1].lat, lon: meta!.stops[i - 1].lon },
        endCoord: { lat: s.lat, lon: s.lon },
        distanceKm:
          i === 0
            ? 8
            : Math.max(3, straightLineKm(meta!.stops[i - 1].lat, meta!.stops[i - 1].lon, s.lat, s.lon)),
        elevationGainM: isOutdoor ? 420 : 90,
        elevationLossM: isOutdoor ? 380 : 80,
        maxAltitudeM: s.stayKind === 'refuge' ? 2100 : 350,
        sleepAltitudeM: s.stayKind === 'refuge' ? 1900 : 250,
        stayKind: s.stayKind ?? (intent.nights === 'bivouac' ? 'bivouac' : 'hebergement'),
        stayName: s.place,
        source: 'curated_circuit',
      }));

      const approachKm = straightLineKm(48.8566, 2.3522, meta!.centerLat, meta!.centerLon);
      const approachMode = approachKm > 900 ? 'flight' : 'train';
      const approachDurationMin = approachMode === 'flight' ? Math.round((approachKm / 750) * 60 + 180) : 240;

      const group = resolveGroupCapacity({
        size: intent.partySize,
        weakestLevel: intent.level,
        contract,
        budgetPerPersonEur: intent.budgetEur ? Math.round(intent.budgetEur / Math.max(1, intent.partySize)) : null,
      });

      const verified = solveMultiDayItinerary({
        intent,
        fusion,
        physiology: {
          source: 'cold_start_prior',
          sessionCount: 0,
          ctl: 32,
          atl: 26,
          tsb: 6,
          acwr: 0.9,
          readinessScore: 78,
          acclimatizedAltitudeM: 1200,
          bodyMassKg: 72,
          rehabPainHigh: false,
          hardVetoes: [],
        },
        gear: {
          basePackKg: isOutdoor ? 6.2 : 2.8,
          bivouacCapable: intent.nights === 'bivouac',
          sleepingBagComfortC: 5,
          sleepingBagLimitC: 0,
          waterCarryCapacityL: 2.2,
          wornOutItems: [],
        },
        group,
        learningState: createColdStartLearningState(),
        groundTruth: {
          originCoord: { lat: 48.8566, lon: 2.3522 },
          destCoord: { lat: meta!.centerLat, lon: meta!.centerLon },
          approachKm,
          approachDurationMin,
          egressDurationMin: approachDurationMin,
          approachMode,
          candidateStages,
          refuges: [],
          waterPoints: [],
          escapeAnchors: [],
          morOffers: [],
          weatherByDay: [],
        },
      });

      // 3. Jamais d'abstention injustifiée sur un vol long-courrier
      expect(verified.abstained).toBe(false);
      expect(verified.days.length).toBe(intent.durationDays);

      // 4. Zéro anglicisme "approche flight" dans les tradeoffs
      for (const tr of verified.tradeoffs) {
        expect(tr).not.toMatch(/approche flight/i);
      }

      const days: CompasV6Day[] = verified.days.map((d) => ({
        day: d.day,
        date: d.date,
        title: d.title,
        summary: d.summary,
        distanceKm: d.distanceKm,
        elevationGainM: d.elevationGainM,
        stayKind: d.stayKind,
        stayName: d.stayName,
        stayPriceEur: d.stayPriceEur,
        lat: d.lat,
        lon: d.lon,
        notes: d.notes,
      }));

      // 5. Kit réaliste : pas de tente en city-trip / roadtrip / beach, >= 8 items pour >= 7 jours
      const kit = buildFusionKit({
        activity: intent.activity,
        nights: intent.nights,
        durationDays: intent.durationDays,
        startDate: intent.startDate,
        climate: { minTempC: 8, maxAltitudeM: 800, isTropical: tc.dest.cc === 'ID' || tc.dest.cc === 'CR' },
        fusion,
      });
      if (['citytrip', 'cultural', 'beach', 'roadtrip', 'vanlife'].includes(intent.activity)) {
        expect(kit.some((k) => /tente/i.test(k.name))).toBe(false);
      }
      if (intent.durationDays >= 7) {
        expect(kit.length).toBeGreaterThanOrEqual(8);
      }

      // 6. Économie & copy 100 % FR propre (pas de "(hebergement)" sans accent)
      const econ = assembleRealWorldEconomicsAndSafety({
        intent,
        fusion,
        originGeo: { lat: 48.8566, lon: 2.3522, countryCode: 'FR', airportIata: 'CDG' },
        destGeo: { lat: meta!.centerLat, lon: meta!.centerLon, countryCode: meta!.countryCode, maxAltitudeM: 800, airportIata: null },
        days,
        kit,
        minTempC: 8,
        entryRequirementSummary: null,
        fxRateToLocal: null,
        officialAlerts: [],
      });
      expect(econ.totalBudgetEur).toBeGreaterThan(30);
      for (const line of econ.budgetLines) {
        expect(line.label).not.toContain('(hebergement)');
      }

      // 7. Biomécanique réaliste : jamais ~360h / 81 000 kcal sur un roadtrip ou city-trip !
      const bio = await computeTripBiomechanicsRust({
        days,
        kit,
        activity: intent.activity,
        level: intent.level,
      });
      if (bio && !isOutdoor) {
        const hours = bio.totalDurationMin / 60;
        expect(hours).toBeLessThan(intent.durationDays * 6);
        expect(bio.totalKcal).toBeLessThan(intent.durationDays * 2200);
      }
    });
  }
});
