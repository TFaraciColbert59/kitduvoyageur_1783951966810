import { describe, expect, it } from 'vitest';
import { resolveIntentWithDeductions } from '../deductionEngine';
import { buildChaptersAndProlongation } from '../chapterEngine';
import {
  buildDnaParameterizedStages,
  type DispatchedStageSeed,
} from '../worldDispatchFallback';
import { extractImplicitWishesFromTexts, synthesizeTravelerDna } from '../travelerDnaEngine';
import type { CompasV6Day, UserFusionContext } from '../../types';

function addDaysIso(iso: string, delta: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function seedsToDays(seeds: DispatchedStageSeed[], startDate: string): CompasV6Day[] {
  return seeds.map((s) => ({
    day: s.day,
    date: addDaysIso(startDate, s.day - 1),
    title: `J${s.day} · ${s.place}`,
    from: s.from,
    to: s.place,
    lat: s.lat,
    lon: s.lon,
    distanceKm: s.distanceKm,
    elevationGainM: s.elevationGainM,
    move: s.move,
    stayName: s.stayName,
    stayKind: s.stayKind,
    stayPriceEur: s.stayKind === 'bivouac' ? 0 : s.stayKind === 'refuge' ? 28 : 95,
    notes: s.note,
    countryCode: s.countryCode,
    dnaReason: s.dnaReason,
    dnaSourceTag: s.dnaSourceTag,
    petitPlaisir: s.petitPlaisir,
  }));
}

function makeBaseFusion(overrides: Partial<UserFusionContext> = {}): UserFusionContext {
  return {
    userId: 'user-test',
    displayName: 'Testeur LKDV',
    homeCity: 'Lyon',
    homeCountryCode: 'FR',
    inferredProfile: 'polyvalent',
    inferredLevel: 'regulier',
    favoriteActivities: ['hiking'],
    recentDestinations: [],
    clubNames: [],
    inventory: [],
    socialListings: [],
    shopCatalog: [],
    ...overrides,
  };
}

describe('Task 3 — Multi-scale intent, Lapland aurora DNA, Chapters & World Divergence', () => {
  it('Test 1: "4 jours en Laponie" + community aurora wish + tight budget 450 € preserves Laponie and uses 0 € dark-sky tactic', () => {
    const implicitWishes = extractImplicitWishesFromTexts([
      {
        text: "J'ai toujours rêvé de voir des aurores boréales sous un ciel arctique pur en Laponie !",
        source: 'community_post',
      },
    ]);
    const dna = synthesizeTravelerDna({
      inferredProfile: 'aventurier',
      inferredLevel: 'regulier',
      favoriteActivities: ['hiking', 'bivouac'],
      clubNames: ['Club Nordique Lyon'],
      recentDestinations: ['Vercors', 'Norvège'],
      implicitWishes,
    });
    const fusion = makeBaseFusion({
      inferredProfile: 'aventurier',
      favoriteActivities: ['hiking', 'bivouac'],
      dna,
    });

    const intent = resolveIntentWithDeductions({
      prompt: '4 jours en Laponie budget 450 €',
      extractedActions: [{ type: 'set_budget', amount: 450 }],
      hardSettings: {},
      fusion,
      todayIso: '2026-12-01',
    });

    // Must NOT fall back to Suède
    expect(intent.destination).toBe('Laponie');
    expect(intent.durationDays).toBe(4);
    expect(intent.budgetEur).toBe(450);

    // Implicit aurora wish must be injected into intent.wishes & recorded in deductions
    expect(intent.wishes).toContain('aurores_boreales');
    expect(
      intent.deductions.some(
        (d) => /adn|envie|aurores/i.test(`${d.label} ${d.value} ${d.reason}`)
      )
    ).toBe(true);

    const stages = buildDnaParameterizedStages({
      intent,
      fusion,
      destLat: 66.5039,
      destLon: 25.7294,
      countryCode: 'FI',
    });

    expect(stages).toHaveLength(4);
    // Zero "Secteur N"
    for (const s of stages) {
      expect(s.place).not.toMatch(/Secteur \d+/i);
    }

    // Must schedule an aurora borealis dark-sky viewpoint with 0 € tactic & community provenance
    const auroraStage = stages.find(
      (s) =>
        s.suggestedActivities.some(
          (a) => /aurore/i.test(`${a.title} ${a.whyChosen}`) && a.costEur === 0
        ) &&
        s.dnaSourceTag != null &&
        /post communaut[ée]/i.test(s.dnaSourceTag)
    );
    expect(auroraStage).toBeDefined();
    expect(
      stages.some((s) => /autiotupa|cabane libre|0\s*€/i.test(`${s.stayName} ${s.note}`))
    ).toBe(true);

    // Short single-region trip -> no unnecessary chapter noise, but concrete prolongation
    const days = seedsToDays(stages, intent.startDate);
    const { chapters, prolongation } = buildChaptersAndProlongation({
      intent,
      days,
      fusion,
      remainingBudgetEur: 120,
    });

    expect(chapters).toEqual([]);
    expect(prolongation.startFromPlace).toBe(days[days.length - 1].to);
    expect(prolongation.nextStartDate).toBe(addDaysIso(intent.endDate, 1));
    expect(prolongation.nextDestination.length).toBeGreaterThan(2);
    expect(prolongation.prompt.length).toBeGreaterThan(15);
  });

  it('Test 2: "Tour du monde 120 jours" diverges radically between Athlete/Bivouac DNA and Cultural/Epicurean DNA', () => {
    const athleteDna = synthesizeTravelerDna({
      inferredProfile: 'aventurier',
      inferredLevel: 'aguerri',
      favoriteActivities: ['trail', 'bivouac', 'trekking'],
      clubNames: ['Ultra Trail Chamonix', 'CAF Alpes'],
      recentDestinations: ['Chamonix', 'Patagonie', 'Lofoten'],
      implicitWishes: extractImplicitWishesFromTexts([
        {
          text: 'Je rêve de sommets à 4000m, de bivouac sauvage sous les étoiles et de faune sauvage.',
          source: 'community_post',
        },
      ]),
      pokedexObservations: [
        { commonName: 'Bouquetin', kingdom: 'Animalia' },
        { commonName: 'Condor des Andes', kingdom: 'Animalia' },
        { commonName: 'Aigle royal', kingdom: 'Animalia' },
      ],
      kalmanProfile: { flat_speed_kmh: 6.1, ascent_speed_m_per_h: 560, sample_count: 25 },
      physiology: { ctl: 76, readinessScore: 90, sessionCount: 24 },
    });

    const culturalDna = synthesizeTravelerDna({
      inferredProfile: 'touriste',
      inferredLevel: 'debut',
      favoriteActivities: ['cultural', 'citytrip'],
      clubNames: [],
      recentDestinations: ['Florence', 'Kyoto', 'Lisbonne'],
      implicitWishes: extractImplicitWishesFromTexts([
        {
          text: "J'adore les musées, les temples, l'architecture, la gastronomie, les marchés et les bains thermaux.",
          source: 'community_post',
        },
      ]),
      kalmanProfile: { flat_speed_kmh: 3.4, ascent_speed_m_per_h: 200, sample_count: 5 },
      physiology: { ctl: 14, readinessScore: 78, sessionCount: 3 },
    });

    const athleteFusion = makeBaseFusion({
      userId: 'user-athlete',
      inferredProfile: 'aventurier',
      inferredLevel: 'aguerri',
      favoriteActivities: ['trail', 'bivouac', 'trekking'],
      dna: athleteDna,
    });
    const culturalFusion = makeBaseFusion({
      userId: 'user-cultural',
      inferredProfile: 'touriste',
      inferredLevel: 'debut',
      favoriteActivities: ['cultural', 'citytrip'],
      dna: culturalDna,
    });

    const athleteIntent = resolveIntentWithDeductions({
      prompt: 'Tour du monde 120 jours',
      extractedActions: [],
      hardSettings: {},
      fusion: athleteFusion,
      todayIso: '2026-09-15',
    });
    const culturalIntent = resolveIntentWithDeductions({
      prompt: 'Tour du monde 120 jours',
      extractedActions: [],
      hardSettings: {},
      fusion: culturalFusion,
      todayIso: '2026-09-15',
    });

    expect(athleteIntent.destination).toBe('Tour du monde');
    expect(athleteIntent.durationDays).toBe(120);
    expect(culturalIntent.destination).toBe('Tour du monde');
    expect(culturalIntent.durationDays).toBe(120);

    const athleteStages = buildDnaParameterizedStages({
      intent: athleteIntent,
      fusion: athleteFusion,
      destLat: 0,
      destLon: 0,
      countryCode: null,
    });
    const culturalStages = buildDnaParameterizedStages({
      intent: culturalIntent,
      fusion: culturalFusion,
      destLat: 0,
      destLon: 0,
      countryCode: null,
    });

    expect(athleteStages).toHaveLength(120);
    expect(culturalStages).toHaveLength(120);

    // Zero "Secteur N" anywhere
    for (const s of [...athleteStages, ...culturalStages]) {
      expect(s.place).not.toMatch(/Secteur \d+/i);
    }

    // Place overlap must be < 20%
    const athletePlaces = new Set(athleteStages.map((s) => s.place.toLowerCase()));
    const culturalPlaces = new Set(culturalStages.map((s) => s.place.toLowerCase()));
    let overlapCount = 0;
    for (const p of athletePlaces) {
      if (culturalPlaces.has(p)) overlapCount += 1;
    }
    const overlapRatio = overlapCount / Math.max(1, Math.min(athletePlaces.size, culturalPlaces.size));
    expect(overlapRatio).toBeLessThan(0.2);

    // Significantly different daily km & D+
    const avgKm = (arr: DispatchedStageSeed[]) =>
      arr.reduce((sum, s) => sum + s.distanceKm, 0) / arr.length;
    const avgGain = (arr: DispatchedStageSeed[]) =>
      arr.reduce((sum, s) => sum + s.elevationGainM, 0) / arr.length;

    expect(avgKm(athleteStages)).toBeGreaterThan(avgKm(culturalStages) * 1.4);
    expect(avgGain(athleteStages)).toBeGreaterThan(avgGain(culturalStages) * 2);

    // Chapters & prolongation
    const athleteDays = seedsToDays(athleteStages, athleteIntent.startDate);
    const culturalDays = seedsToDays(culturalStages, culturalIntent.startDate);

    const athleteBuilt = buildChaptersAndProlongation({
      intent: athleteIntent,
      days: athleteDays,
      fusion: athleteFusion,
    });
    const culturalBuilt = buildChaptersAndProlongation({
      intent: culturalIntent,
      days: culturalDays,
      fusion: culturalFusion,
    });

    expect(athleteBuilt.chapters.length).toBeGreaterThanOrEqual(4);
    expect(culturalBuilt.chapters.length).toBeGreaterThanOrEqual(4);
    expect(athleteBuilt.daysWithChapters.every((d) => Boolean(d.chapterId))).toBe(true);
    expect(culturalBuilt.daysWithChapters.every((d) => Boolean(d.chapterId))).toBe(true);

    // Prolongation starts from final stage & next calendar day
    const lastAthlete = athleteBuilt.daysWithChapters[athleteBuilt.daysWithChapters.length - 1];
    expect(athleteBuilt.prolongation.startFromPlace).toBe(lastAthlete.to);
    expect(athleteBuilt.prolongation.startLat).toBe(lastAthlete.lat);
    expect(athleteBuilt.prolongation.startLon).toBe(lastAthlete.lon);
    expect(athleteBuilt.prolongation.nextStartDate).toBe(addDaysIso(athleteIntent.endDate, 1));
  });

  it('Test 3: "Voyage d\'un an autour du monde" resolves to 365 days, >= 6 chapters, and Year 2 prolongation', () => {
    const fusion = makeBaseFusion({
      inferredProfile: 'polyvalent',
      dna: synthesizeTravelerDna({
        inferredProfile: 'polyvalent',
        inferredLevel: 'regulier',
        favoriteActivities: ['hiking', 'cultural'],
        clubNames: [],
        recentDestinations: ['Islande'],
        implicitWishes: [],
      }),
    });

    const intent = resolveIntentWithDeductions({
      prompt: "Voyage d'un an autour du monde",
      extractedActions: [],
      hardSettings: {},
      fusion,
      todayIso: '2026-05-01',
    });

    expect(intent.destination).toBe('Tour du monde');
    expect(intent.durationDays).toBe(365);

    const stages = buildDnaParameterizedStages({
      intent,
      fusion,
      destLat: 0,
      destLon: 0,
      countryCode: null,
    });
    expect(stages).toHaveLength(365);
    expect(stages.some((s) => /Secteur \d+/i.test(s.place))).toBe(false);

    const days = seedsToDays(stages, intent.startDate);
    const { chapters, daysWithChapters, prolongation } = buildChaptersAndProlongation({
      intent,
      days,
      fusion,
    });

    expect(chapters.length).toBeGreaterThanOrEqual(6);
    expect(chapters.length).toBeLessThanOrEqual(12);
    expect(daysWithChapters).toHaveLength(365);
    expect(daysWithChapters.every((d) => Boolean(d.chapterId))).toBe(true);
    expect(prolongation.title).toMatch(/an\s*2|année\s*2|prolongation/i);
    expect(prolongation.nextStartDate).toBe(addDaysIso(intent.endDate, 1));
    expect(prolongation.estimatedBudgetEur).toBeGreaterThan(0);
  });

  it('supports multi-scale duration parsing (months, weeks, default world tour) and generic destinations without "Secteur N"', () => {
    const fusion = makeBaseFusion();

    const sixMonths = resolveIntentWithDeductions({
      prompt: '6 mois en Amérique du Sud',
      extractedActions: [],
      hardSettings: {},
      fusion,
      todayIso: '2026-06-01',
    });
    expect(sixMonths.durationDays).toBe(180);

    const threeWeeks = resolveIntentWithDeductions({
      prompt: '3 semaines en Islande',
      extractedActions: [],
      hardSettings: {},
      fusion,
      todayIso: '2026-06-01',
    });
    expect(threeWeeks.durationDays).toBe(21);

    const defaultWorldTour = resolveIntentWithDeductions({
      prompt: 'Je veux faire un tour du monde',
      extractedActions: [],
      hardSettings: {},
      fusion,
      todayIso: '2026-06-01',
    });
    expect(defaultWorldTour.destination).toBe('Tour du monde');
    expect(defaultWorldTour.durationDays).toBe(90);

    // Generic unknown destination must never emit "Secteur N"
    const genericIntent = resolveIntentWithDeductions({
      prompt: '6 jours à Valdoria',
      extractedActions: [],
      hardSettings: { destination: 'Valdoria' },
      fusion,
      todayIso: '2026-06-01',
    });
    const genericStages = buildDnaParameterizedStages({
      intent: genericIntent,
      fusion,
      destLat: 45.2,
      destLon: 6.4,
      countryCode: 'FR',
    });
    expect(genericStages).toHaveLength(6);
    for (const s of genericStages) {
      expect(s.place).not.toMatch(/Secteur \d+/i);
      expect(s.suggestedActivities.length).toBeGreaterThan(0);
    }
  });
});
