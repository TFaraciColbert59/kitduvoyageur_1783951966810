import { describe, expect, it } from 'vitest';
import type { Sport } from '@/features/explorer-v2/state/types';
import {
  SPORT_FAMILIES,
  SPORT_METRIC_LABEL,
  TRACKER_METRICS,
  availabilityLabel,
  defaultVariantForSport,
  familySummary,
  getSportFamily,
  getSportVariant,
  metricsLabel,
  missingOptionalMetrics,
  rhythmMetric,
  startAvailability,
  toSportSelection,
  type SportStartContext,
  type SportVariant,
} from '@/features/explorer-v2/sheet/sportSelection';

/** Contrat aval actuel : ces neuf identifiants ne doivent jamais changer. */
const BASE_SPORTS: Sport[] = [
  'course',
  'rando',
  'velo',
  'kayak',
  'trail',
  'ski',
  'escalade',
  'famille',
  'bivouac',
];

/** Mapping `explorer_sport_map` de la révision de référence, figé dans le test. */
const EXPECTED_BASE_CATALOG_SLUG: Record<Sport, string> = {
  course: 'course-5k',
  rando: 'rando-journee',
  velo: 'velo-route',
  kayak: 'canoe-journee',
  trail: 'trail-10k',
  ski: 'ski-randonnee',
  escalade: 'escalade-voie',
  famille: 'rando-famille',
  bivouac: 'bivouac-1n',
};

/** Slugs réellement présents dans le catalogue seedé (socle + Lot A01), vérifiés à la main. */
const EXPECTED_CATALOG_SLUGS = new Set([
  'course-5k',
  'course-tapis',
  'rando-journee',
  'rando-refuge',
  'rando-matin',
  'rando-famille',
  'velo-route',
  'gravel-bivouac',
  'bikepacking-3j',
  'velo-home-trainer',
  'velo-virtuel',
  'canoe-journee',
  'kayak-sea',
  'natation-piscine',
  'natation-eau-libre',
  'rameur-indoor',
  'trail-10k',
  'trail-ultra-65k',
  'ski-randonnee',
  'ski-alpin',
  'snowboard',
  'ski-fond',
  'escalade-voie',
  'escalade-salle',
  'bivouac-1n',
  'bivouac-2n',
]);

/** Métriques captées par la pile (GPS + modes piscine/ski/indoor Lot A01). */
const SUPPORTED_MODE_METRICS = new Set([
  ...TRACKER_METRICS,
  'laps',
  'verticalDrop',
]);

const GRANTED: SportStartContext = { locationPermission: 'granted', gpsAvailable: true };
const PROMPT: SportStartContext = { locationPermission: 'prompt', gpsAvailable: true };
const DENIED: SportStartContext = { locationPermission: 'denied', gpsAvailable: true };
const NO_GPS: SportStartContext = { locationPermission: 'granted', gpsAvailable: false };

describe('explorer-v2 · taxonomie des sports (S1.02)', () => {
  it('conserve exactement les neuf identifiants Sport existants', () => {
    expect(SPORT_FAMILIES.map((family) => family.sport).sort()).toEqual([...BASE_SPORTS].sort());
  });

  it('donne à chaque famille des variantes uniques, rattachées à un Sport existant', () => {
    const ids = SPORT_FAMILIES.flatMap((family) => family.variants.map((variant) => variant.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const family of SPORT_FAMILIES) {
      expect(family.variants.length).toBeGreaterThan(0);
      for (const variant of family.variants) {
        expect(variant.sport).toBe(family.sport);
        expect(BASE_SPORTS).toContain(variant.sport);
        expect(BASE_SPORTS).not.toContain(variant.id);
      }
    }
  });

  it('conserve le mapping Explorer → activity_catalog de la révision de référence', () => {
    for (const family of SPORT_FAMILIES) {
      const expected = EXPECTED_BASE_CATALOG_SLUG[family.sport];
      const primary = family.variants.find((variant) => variant.catalogSlug === expected);
      expect(primary, `${family.sport} → ${expected}`).toBeTruthy();
    }
  });

  it('n’invente aucun slug absent du catalogue connu', () => {
    for (const family of SPORT_FAMILIES) {
      for (const variant of family.variants) {
        if (variant.catalogSlug === null) continue;
        expect(EXPECTED_CATALOG_SLUGS.has(variant.catalogSlug), variant.catalogSlug).toBe(true);
      }
    }
  });

  it('n’expose comme démarrable que les variantes que le tracker sait réellement capturer', () => {
    for (const variant of SPORT_FAMILIES.flatMap((family) => family.variants)) {
      const availability = startAvailability(variant, GRANTED);
      if (!availability.startable) continue;
      expect(variant.catalogSlug, variant.id).not.toBeNull();
      if (variant.environment === 'outdoor') {
        expect(variant.requiresGps, variant.id).toBe(true);
      } else {
        expect(variant.requiresGps, variant.id).toBe(false);
      }
      for (const metric of variant.requiredMetrics) {
        expect(SUPPORTED_MODE_METRICS.has(metric), `${variant.id}:${metric}`).toBe(true);
      }
    }
  });

  it('démarre une variante GPS prête', () => {
    const variant = getSportVariant('rando-journee');
    expect(variant).not.toBeNull();
    expect(startAvailability(variant as SportVariant, GRANTED)).toEqual({
      status: 'ready',
      startable: true,
      reason: null,
      missingMetrics: [],
    });
  });

  it('laisse démarrer quand la permission sera demandée, en l’annonçant', () => {
    const availability = startAvailability(getSportVariant('rando-journee') as SportVariant, PROMPT);
    expect(availability.status).toBe('needs-permission');
    expect(availability.startable).toBe(true);
    expect(availability.reason).toContain('position');
    expect(availabilityLabel(availability)).toBe('GPS à autoriser');
  });

  it('bloque une permission refusée', () => {
    const availability = startAvailability(getSportVariant('rando-journee') as SportVariant, DENIED);
    expect(availability).toEqual({
      status: 'blocked',
      startable: false,
      reason: 'Position refusée : autorise la géolocalisation pour démarrer.',
      missingMetrics: [],
    });
    expect(availabilityLabel(availability)).toBe('Indisponible');
  });

  it('bloque quand la géolocalisation manque sur l’appareil', () => {
    const availability = startAvailability(getSportVariant('rando-journee') as SportVariant, NO_GPS);
    expect(availability.status).toBe('blocked');
    expect(availability.startable).toBe(false);
    expect(availability.reason).toContain('indisponible');
  });

  it('autorise les sports indoor débloqués Lot A01 même sans GPS', () => {
    for (const id of [
      'course-tapis',
      'velo-home-trainer',
      'velo-virtuel',
      'natation-piscine',
      'rameur-indoor',
      'escalade-salle',
    ]) {
      const variant = getSportVariant(id);
      expect(variant, id).not.toBeNull();
      expect(variant?.environment, id).toBe('indoor');
      expect(variant?.requiresGps, id).toBe(false);
      const grantedAvail = startAvailability(variant as SportVariant, GRANTED);
      const deniedAvail = startAvailability(variant as SportVariant, DENIED);
      expect(grantedAvail.startable, id).toBe(true);
      expect(deniedAvail.startable, id).toBe(true);
    }
  });

  it('bloque les variantes sans type de séance au catalogue et débloque ski Lot A01', () => {
    const blockedVariant = getSportVariant('escalade-bloc');
    expect(blockedVariant).not.toBeNull();
    expect(blockedVariant?.catalogSlug).toBeNull();
    expect(startAvailability(blockedVariant as SportVariant, GRANTED).startable).toBe(false);

    for (const id of ['ski-alpin', 'ski-fond', 'snowboard']) {
      const variant = getSportVariant(id);
      expect(variant, id).not.toBeNull();
      expect(variant?.catalogSlug, id).toBe(id);
      expect(startAvailability(variant as SportVariant, GRANTED).startable, id).toBe(true);
    }
  });

  it('bloque une métrique requise non captée et la nomme', () => {
    const variant: SportVariant = {
      id: 'test-puissance',
      sport: 'velo',
      label: 'Test puissance',
      catalogSlug: 'velo-route',
      environment: 'outdoor',
      requiresGps: true,
      requiredMetrics: ['power'],
    };
    const availability = startAvailability(variant, GRANTED);
    expect(availability.startable).toBe(false);
    expect(availability.missingMetrics).toEqual(['power']);
    expect(availability.reason).toContain('puissance');
  });

  it('décrit les métriques propres à chaque variante', () => {
    expect(metricsLabel(['distance', 'elevation'])).toBe('distance, D+');
    expect(missingOptionalMetrics(getSportVariant('velo-route') as SportVariant)).toEqual([
      'cadence',
      'power',
      'heartRate',
    ]);
    expect(missingOptionalMetrics(getSportVariant('rando-journee') as SportVariant)).toEqual([
      'heartRate',
    ]);
    for (const variant of SPORT_FAMILIES.flatMap((family) => family.variants)) {
      expect(variant.requiredMetrics.length, variant.id).toBeGreaterThan(0);
      for (const metric of [...variant.requiredMetrics, ...(variant.optionalMetrics ?? [])]) {
        expect(SPORT_METRIC_LABEL[metric], `${variant.id}:${metric}`).toBeTruthy();
      }
    }
  });

  it('aligne la métrique annoncée en préparation sur celle du Direct', () => {
    const course = getSportVariant('course-route') as SportVariant;
    const trail = getSportVariant('trail-10k') as SportVariant;
    const gravel = getSportVariant('velo-gravel') as SportVariant;

    expect(metricsLabel(course.requiredMetrics)).toBe('distance, durée, allure');
    expect(metricsLabel(trail.requiredMetrics)).toBe('distance, durée, D+, allure');
    expect(metricsLabel(gravel.requiredMetrics)).toBe('distance, durée, D+, vitesse');

    expect(rhythmMetric('course', toSportSelection(getSportFamily('course')!, course))).toBe('pace');
    expect(rhythmMetric('trail', toSportSelection(getSportFamily('trail')!, trail))).toBe('pace');
    expect(rhythmMetric('velo', toSportSelection(getSportFamily('velo')!, gravel))).toBe('speed');
    expect(rhythmMetric('rando')).toBe('speed');
  });

  it('résume les variantes et signale l’indoor', () => {
    expect(familySummary(getSportFamily('course')!)).toBe('2 variantes · 1 indoor');
    expect(familySummary(getSportFamily('rando')!)).toBe('3 variantes');
    expect(familySummary(getSportFamily('escalade')!)).toBe('3 variantes · 1 indoor');
  });

  it('choisit une variante démarrable par sport, et bascule sur indoor ou null quand le GPS est refusé', () => {
    const indoorFallbackSports = new Set<Sport>(['course', 'velo', 'kayak', 'escalade']);
    for (const sport of BASE_SPORTS) {
      const variant = defaultVariantForSport(sport, GRANTED);
      expect(variant, sport).not.toBeNull();
      expect(startAvailability(variant as SportVariant, GRANTED).startable, sport).toBe(true);

      const whenDenied = defaultVariantForSport(sport, DENIED);
      if (indoorFallbackSports.has(sport)) {
        expect(whenDenied, sport).not.toBeNull();
        expect(whenDenied?.environment, sport).toBe('indoor');
        expect(whenDenied?.requiresGps, sport).toBe(false);
      } else {
        expect(whenDenied, sport).toBeNull();
      }
    }
  });

  it('transmet le contrat local sans changer l’identifiant Sport', () => {
    const family = getSportFamily('rando');
    const variant = getSportVariant('rando-refuge');
    expect(family).not.toBeNull();
    expect(variant).not.toBeNull();
    expect(toSportSelection(family!, variant!)).toEqual({
      sport: 'rando',
      variantId: 'rando-refuge',
      variantLabel: 'Randonnée avec nuit en refuge',
      catalogSlug: 'rando-refuge',
      environment: 'outdoor',
      metrics: ['distance', 'duration', 'elevation'],
    });
  });

  it('retourne null sur un identifiant inconnu', () => {
    expect(getSportVariant('inconnu')).toBeNull();
    expect(getSportFamily('inconnu' as Sport)).toBeNull();
  });
});