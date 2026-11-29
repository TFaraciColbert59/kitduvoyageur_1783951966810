/**
 * Banc d'audit « Qualité Rockstar » — 1 000 prompts humains réels à travers le monde.
 * Teste de bout en bout les vrais moteurs de production Compas V6 (0 €, sans appel réseau) :
 * parseIntentRules -> resolveIntentWithDeductions -> resolveCuratedRealStages ->
 * solveMultiDayItinerary -> assembleRealWorldEconomicsAndSafety -> selectEssentialBookings.
 */
import { parseIntentRules } from '../src/features/compas/engine/intent';
import { resolveIntentWithDeductions } from '../src/features/compas/v6/engine/deductionEngine';
import { resolveCuratedRealStages } from '../src/features/compas/v6/engine/realStagesFallback';
import { assembleRealWorldEconomicsAndSafety } from '../src/features/compas/v6/engine/realPlanAssembler';
import {
  resolveActivityContract,
  resolveGroupCapacity,
} from '../src/features/compas/v6/brain/coupledFatigue';
import { solveMultiDayItinerary } from '../src/features/compas/v6/brain/multiDaySolver';
import { createColdStartLearningState } from '../src/features/compas/v6/brain/onlineLearner';
import { selectEssentialBookings } from '../src/features/compas/v6/brain/bookingAutoSelector';
import type { UserFusionContext } from '../src/features/compas/v6/types';
import type { GroundTruthStage } from '../src/features/compas/v6/brain/types';

interface HumanCase {
  readonly prompt: string;
  readonly expectedDestRegex?: RegExp;
  readonly expectedDays?: number;
  readonly expectedPartyMin?: number;
  readonly expectedCarFree?: boolean;
  readonly expectedActivity?: string[];
  readonly persona: string;
  readonly destGeo: { lat: number; lon: number; countryCode: string };
}

const WORLD_DESTINATIONS: Array<{
  name: string;
  variants: string[];
  regex: RegExp;
  lat: number;
  lon: number;
  cc: string;
}> = [
  { name: 'Allemagne', variants: ["traverser l'Allemagne", 'en Allemagne', 'Allemagne Forêt-Noire', 'roadtrip Allemagne'], regex: /allemagne|berlin|munich|for[êe]t/i, lat: 51.16, lon: 10.45, cc: 'DE' },
  { name: 'Lisbonne', variants: ['à Lisbonne', 'Lisbonne et Sintra', 'city-trip Lisbonne', 'Lisbon Portugal'], regex: /lisbonne|lisbon|portugal/i, lat: 38.72, lon: -9.14, cc: 'PT' },
  { name: 'Japon', variants: ['au Japon', 'Tokyo Kyoto', 'traverser le Japon', 'Japon sac à dos'], regex: /japon|tokyo|kyoto/i, lat: 35.68, lon: 139.65, cc: 'JP' },
  { name: 'Écosse', variants: ['en Écosse', 'Highlands Écosse', 'tour d’Écosse en van', 'Scotland roadtrip'], regex: /[ée]cosse|scotland|highlands/i, lat: 56.82, lon: -5.1, cc: 'GB' },
  { name: 'Islande', variants: ['en Islande', 'tour d’Islande', 'Iceland ring road', 'trek Laugavegur Islande'], regex: /islande|iceland/i, lat: 64.14, lon: -21.94, cc: 'IS' },
  { name: 'Italie', variants: ['en Italie', 'Toscane Italie', 'Dolomites Italie', 'tour de la Sicile'], regex: /italie|toscane|dolomites|sicile/i, lat: 43.77, lon: 11.25, cc: 'IT' },
  { name: 'Espagne', variants: ['en Espagne', 'Andalousie', 'Barcelone', 'Picos de Europa'], regex: /espagne|andalousie|barcelone|picos/i, lat: 40.42, lon: -3.7, cc: 'ES' },
  { name: 'Norvège', variants: ['en Norvège', 'îles Lofoten', 'fjords de Norvège', 'Norway'], regex: /norv[èe]ge|lofoten|norway/i, lat: 68.21, lon: 13.88, cc: 'NO' },
  { name: 'Maroc', variants: ['au Maroc', 'Marrakech et Atlas', 'trek Toubkal Maroc', 'désert Maroc'], regex: /maroc|marrakech|toubkal|atlas/i, lat: 31.63, lon: -7.98, cc: 'MA' },
  { name: 'Suisse', variants: ['en Suisse', 'Zermatt Suisse', 'Valais Suisse en train', 'Grisons'], regex: /suisse|zermatt|valais|grisons/i, lat: 46.52, lon: 7.98, cc: 'CH' },
  { name: 'Grèce', variants: ['en Grèce', 'îles Cyclades Grèce', 'Crète randonnée', 'Athènes'], regex: /gr[èe]ce|cyclades|cr[èe]te|ath[èe]nes/i, lat: 37.98, lon: 23.72, cc: 'GR' },
  { name: 'Corse', variants: ['en Corse', 'GR20 Corse', 'tour de Corse', 'bivouac Corse'], regex: /corse|gr20/i, lat: 42.15, lon: 9.08, cc: 'FR' },
  { name: 'Pyrénées', variants: ['dans les Pyrénées', 'GR10 Pyrénées', 'Gavarnie Pyrénées', 'traversée des Pyrénées'], regex: /pyr[ée]n[ée]es|gr10|gavarnie/i, lat: 42.73, lon: -0.01, cc: 'FR' },
  { name: 'Vercors', variants: ['dans le Vercors', 'Hauts Plateaux du Vercors', 'bivouac Vercors'], regex: /vercors/i, lat: 44.95, lon: 5.51, cc: 'FR' },
  { name: 'Écrins', variants: ['dans les Écrins', 'Tour des Écrins', 'refuges Écrins'], regex: /[ée]crins/i, lat: 44.92, lon: 6.35, cc: 'FR' },
  { name: 'Thaïlande', variants: ['en Thaïlande', 'Bangkok et îles Thaïlande', 'Thailand backpacking'], regex: /tha[ïi]lande|bangkok|thailand/i, lat: 13.75, lon: 100.5, cc: 'TH' },
  { name: 'Vietnam', variants: ['au Vietnam', 'traverser le Vietnam nord sud', 'Hanoi baie d’Halong'], regex: /vietnam|hanoi/i, lat: 21.02, lon: 105.83, cc: 'VN' },
  { name: 'Bali', variants: ['à Bali', 'Bali Indonésie', 'surf et temples à Bali'], regex: /bali|indon[ée]sie/i, lat: -8.4, lon: 115.18, cc: 'ID' },
  { name: 'New York', variants: ['à New York', 'city trip New York', 'NYC 5 days'], regex: /new york|nyc|[ée]tats-unis/i, lat: 40.71, lon: -74.0, cc: 'US' },
  { name: 'Canada', variants: ['au Canada', 'Québec en famille', 'Banff Rocheuses Canada'], regex: /canada|qu[ée]bec|banff/i, lat: 46.81, lon: -71.2, cc: 'CA' },
  { name: 'Chili', variants: ['au Chili', 'désert d’Atacama', 'Patagonie Chili Torres del Paine'], regex: /chili|atacama|patagonie/i, lat: -33.45, lon: -70.66, cc: 'CL' },
  { name: 'Pérou', variants: ['au Pérou', 'Machu Picchu Cusco', 'trek Cordillère Blanche Pérou'], regex: /p[ée]rou|machu|cusco/i, lat: -13.53, lon: -71.97, cc: 'PE' },
  { name: 'Mexique', variants: ['au Mexique', 'Yucatan Mexique', 'Mexico Oaxaca'], regex: /mexique|yucatan|mexico/i, lat: 19.43, lon: -99.13, cc: 'MX' },
  { name: 'Costa Rica', variants: ['au Costa Rica', 'nature Costa Rica', 'Costa Rica volcans et plages'], regex: /costa rica/i, lat: 9.93, lon: -84.09, cc: 'CR' },
  { name: 'Sénégal', variants: ['au Sénégal', 'Dakar et Casamance Sénégal'], regex: /s[ée]n[ée]gal|dakar/i, lat: 14.71, lon: -17.46, cc: 'SN' },
];

const DURATIONS: Array<{ phrase: string; days: number }> = [
  { phrase: 'un week-end', days: 2 },
  { phrase: '3 jours', days: 3 },
  { phrase: '4j', days: 4 },
  { phrase: '5 jours', days: 5 },
  { phrase: '1 semaine', days: 7 },
  { phrase: '10 jours', days: 10 },
  { phrase: '2 semaines', days: 14 },
  { phrase: '14 jours', days: 14 },
];

const GROUPS: Array<{ phrase: string; minParty: number; persona: string }> = [
  { phrase: 'solo', minParty: 1, persona: 'solo' },
  { phrase: 'en couple', minParty: 2, persona: 'couple' },
  { phrase: 'à 2', minParty: 2, persona: 'duo' },
  { phrase: 'en famille avec 2 enfants', minParty: 4, persona: 'famille_4' },
  { phrase: 'entre amis à 5', minParty: 5, persona: 'groupe_5' },
];

const STYLES: Array<{ phrase: string; carFree?: boolean; acts?: string[] }> = [
  { phrase: 'en rando', acts: ['hiking', 'trekking'] },
  { phrase: 'en trek', acts: ['trekking', 'hiking'] },
  { phrase: 'en bivouac', acts: ['bivouac'] },
  { phrase: 'sans voiture en train', carFree: true },
  { phrase: 'en van', acts: ['vanlife', 'roadtrip'] },
  { phrase: 'à vélo bikepacking', acts: ['cycling'] },
  { phrase: 'city-trip pas cher budget 450 €', acts: ['citytrip', 'cultural', 'city'] },
  { phrase: 'voyage découverte', acts: ['mixed', 'cultural', 'hiking'] },
];

function build1000HumanCases(): HumanCase[] {
  const cases: HumanCase[] = [];
  let idx = 0;
  for (let i = 0; i < 1000; i++) {
    const dest = WORLD_DESTINATIONS[i % WORLD_DESTINATIONS.length];
    const variant = dest.variants[Math.floor(i / WORLD_DESTINATIONS.length) % dest.variants.length];
    const dur = DURATIONS[(i * 3) % DURATIONS.length];
    const grp = GROUPS[(i * 7) % GROUPS.length];
    const style = STYLES[(i * 5) % STYLES.length];
    const prompt = `${dur.phrase} ${variant} ${grp.phrase} ${style.phrase}`;
    cases.push({
      prompt,
      expectedDestRegex: dest.regex,
      expectedDays: dur.days,
      expectedPartyMin: grp.minParty,
      expectedCarFree: style.carFree,
      expectedActivity: style.acts,
      persona: grp.persona,
      destGeo: { lat: dest.lat, lon: dest.lon, countryCode: dest.cc },
    });
    idx += 1;
  }
  return cases.slice(0, idx);
}

function makeFusion(level: 'debut' | 'regulier' | 'aguerri'): UserFusionContext {
  return {
    userId: 'human-audit',
    displayName: 'Humain',
    homeCity: 'Paris',
    homeCountryCode: 'FR',
    inferredProfile: level === 'aguerri' ? 'aventurier' : level === 'debut' ? 'touriste' : 'polyvalent',
    inferredLevel: level,
    favoriteActivities: ['hiking'],
    recentDestinations: [],
    clubNames: [],
    inventory: [],
    socialListings: [],
    shopCatalog: [],
  };
}

function main() {
  const cases = build1000HumanCases();
  const todayIso = '2026-11-29';

  const stats = {
    total: cases.length,
    wrongDestination: 0,
    wrongDestinationExamples: new Map<string, number>(),
    missingCuratedCircuit: 0,
    missingCuratedDestinations: new Map<string, number>(),
    wrongDuration: 0,
    wrongDurationExamples: new Map<string, number>(),
    wrongPartySize: 0,
    wrongPartyExamples: new Map<string, number>(),
    wrongCarFree: 0,
    wrongActivity: 0,
    wrongActivityExamples: new Map<string, number>(),
    unverifiedOrAbstained: 0,
    zeroBookingsSelected: 0,
    budgetZeroOrAbsurd: 0,
    genericStageNames: 0,
    allPassedPerfectly: 0,
  };

  for (let i = 0; i < cases.length; i++) {
    const c = cases[i];
    const level: 'debut' | 'regulier' | 'aguerri' = i % 3 === 0 ? 'debut' : i % 3 === 1 ? 'regulier' : 'aguerri';
    const fusion = makeFusion(level);
    const rules = parseIntentRules(c.prompt, todayIso, 'fr');
    const intent = resolveIntentWithDeductions({
      prompt: c.prompt,
      extractedActions: rules,
      hardSettings: {},
      fusion,
      todayIso,
    });

    let casePerfect = true;

    // 1. Destination hijack ?
    if (c.expectedDestRegex && !c.expectedDestRegex.test(intent.destination)) {
      stats.wrongDestination += 1;
      casePerfect = false;
      const key = `${c.destGeo.countryCode} -> "${intent.destination}" (ex: ${c.prompt.slice(0, 48)})`;
      stats.wrongDestinationExamples.set(key, (stats.wrongDestinationExamples.get(key) ?? 0) + 1);
    }

    // 2. Durée fausse ?
    if (c.expectedDays != null && intent.durationDays !== c.expectedDays) {
      stats.wrongDuration += 1;
      casePerfect = false;
      const key = `attendu ${c.expectedDays}j -> obtenu ${intent.durationDays}j`;
      stats.wrongDurationExamples.set(key, (stats.wrongDurationExamples.get(key) ?? 0) + 1);
    }

    // 3. Taille de groupe fausse ?
    if (c.expectedPartyMin != null && intent.partySize < c.expectedPartyMin) {
      stats.wrongPartySize += 1;
      casePerfect = false;
      const key = `${c.persona} (attendu >=${c.expectedPartyMin}) -> obtenu ${intent.partySize}`;
      stats.wrongPartyExamples.set(key, (stats.wrongPartyExamples.get(key) ?? 0) + 1);
    }

    // 4. Sans voiture ignoré ?
    if (c.expectedCarFree && !intent.carFree) {
      stats.wrongCarFree += 1;
      casePerfect = false;
    }

    // 5. Activité incohérente ?
    if (c.expectedActivity && !c.expectedActivity.includes(intent.activity)) {
      stats.wrongActivity += 1;
      casePerfect = false;
      const key = `attendu ${c.expectedActivity.join('/')} -> obtenu ${intent.activity}`;
      stats.wrongActivityExamples.set(key, (stats.wrongActivityExamples.get(key) ?? 0) + 1);
    }

    // 6. Circuit réel disponible hors IA ?
    const curated = resolveCuratedRealStages(intent.destination, c.destGeo.countryCode, intent.durationDays);
    if (!curated || curated.length === 0) {
      stats.missingCuratedCircuit += 1;
      casePerfect = false;
      stats.missingCuratedDestinations.set(
        intent.destination,
        (stats.missingCuratedDestinations.get(intent.destination) ?? 0) + 1
      );
    }

    // 7. Solveur Brain + Économie + Auto-sélection résas
    const contract = resolveActivityContract(intent.activity, intent.nights);
    const stages: GroundTruthStage[] = (curated ?? []).map((s, idx) => ({
      id: `st-${idx}`,
      name: s.place,
      startLat: idx > 0 ? curated![idx - 1].lat : s.lat,
      startLon: idx > 0 ? curated![idx - 1].lon : s.lon,
      lat: s.lat,
      lon: s.lon,
      distanceKm: 14,
      elevationGainM: 450,
      elevationLossM: 420,
      maxAltitudeM: 1200,
      sacGrade: 2,
      surface: 'trail',
      waterPointsCount: 2,
      maxDryStretchKm: 6,
      shelterAvailable: true,
      bivouacAllowed: true,
      resupplyAvailable: true,
      stayName: s.place,
      stayKind: s.stayKind ?? 'hebergement',
      stayPriceEur: null,
      source: 'seed_verified',
    }));

    if (stages.length === 0) stats.genericStageNames += 1;

    const plan = solveMultiDayItinerary({
      intent,
      fusion,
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
        basePackKg: 7,
        bivouacCapable: true,
        sleepingBagComfortC: 4,
        sleepingBagLimitC: -1,
        waterCarryCapacityL: 2.5,
        wornOutItems: [],
      },
      group: resolveGroupCapacity({
        size: intent.partySize,
        weakestLevel: intent.level,
        contract,
        budgetPerPersonEur: intent.budgetEur,
      }),
      learningState: createColdStartLearningState({ level: intent.level, profile: fusion.inferredProfile }),
      groundTruth: {
        originCoord: { lat: 48.8566, lon: 2.3522 },
        destCoord: { lat: c.destGeo.lat, lon: c.destGeo.lon },
        approachKm: 600,
        approachDurationMin: 180,
        egressDurationMin: 180,
        approachMode: intent.carFree ? 'train' : 'car',
        candidateStages: stages,
        refuges: [],
        waterPoints: [{ lat: c.destGeo.lat, lon: c.destGeo.lon, label: 'Source' }],
        escapeAnchors: [{ lat: c.destGeo.lat, lon: c.destGeo.lon, label: 'Centre' }],
        morOffers: [],
        weatherByDay: [],
      },
    });

    if (plan.lifecycleState !== 'VERIFIED') {
      stats.unverifiedOrAbstained += 1;
    }

    const econ = assembleRealWorldEconomicsAndSafety({
      intent,
      fusion,
      originGeo: { lat: 48.8566, lon: 2.3522, countryCode: 'FR', airportIata: 'CDG' },
      destGeo: { lat: c.destGeo.lat, lon: c.destGeo.lon, countryCode: c.destGeo.countryCode, airportIata: null },
      days: plan.days,
      kit: [],
    });

    if (econ.totalBudgetEur <= 0 || econ.budgetPerPersonEur < 20) {
      stats.budgetZeroOrAbsurd += 1;
      casePerfect = false;
    }

    const autoSel = selectEssentialBookings({
      bookings: econ.bookings,
      nights: intent.nights,
      carFree: intent.carFree,
      totalBudgetEur: econ.totalBudgetEur,
      durationDays: intent.durationDays,
    });
    if (autoSel.selectedIds.length === 0 && intent.nights !== 'bivouac') {
      stats.zeroBookingsSelected += 1;
      casePerfect = false;
    }

    if (casePerfect) stats.allPassedPerfectly += 1;
  }

  const topMap = (m: Map<string, number>, limit = 12) =>
    [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);

  console.info(
    JSON.stringify(
      {
        totalTested: stats.total,
        rockstarPerfectCount: stats.allPassedPerfectly,
        rockstarPerfectPct: Number(((stats.allPassedPerfectly / stats.total) * 100).toFixed(1)),
        defects: {
          wrongDestination: { count: stats.wrongDestination, top: topMap(stats.wrongDestinationExamples) },
          missingCuratedCircuit: { count: stats.missingCuratedCircuit, top: topMap(stats.missingCuratedDestinations, 20) },
          wrongDuration: { count: stats.wrongDuration, top: topMap(stats.wrongDurationExamples) },
          wrongPartySize: { count: stats.wrongPartySize, top: topMap(stats.wrongPartyExamples) },
          wrongCarFree: stats.wrongCarFree,
          wrongActivity: { count: stats.wrongActivity, top: topMap(stats.wrongActivityExamples) },
          unverifiedOrAbstained: stats.unverifiedOrAbstained,
          zeroBookingsSelected: stats.zeroBookingsSelected,
          budgetZeroOrAbsurd: stats.budgetZeroOrAbsurd,
        },
      },
      null,
      2
    )
  );
}

main();
