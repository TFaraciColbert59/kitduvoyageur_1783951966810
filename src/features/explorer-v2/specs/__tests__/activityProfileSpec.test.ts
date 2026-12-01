import { describe, expect, it } from 'vitest';
import { ActivityProfileSpecSchema } from '../activityProfileSpec.schema';
import {
  computeCommuteCo2Grams,
  computeMinettiGapMultiplier,
  formatPrimarySpeedMetric,
  isKnownActivitySlugOrAlias,
  listActivityProfiles,
  resolveActivityProfile,
} from '../resolveActivityProfile';
import { V1_ACTIVITY_PROFILES } from '../v1Profiles.seed';

/** 95 canonical activity IDs from the original Lot 01 catalogue. */
const CANONICAL_95_ACTIVITY_IDS = [
  'course-route',
  'trail-10k',
  'trail-ultra',
  'course-piste',
  'course-tapis',
  'marche-active',
  'marche-nordique',
  'fauteuil-marche',
  'rando-journee',
  'rando-refuge',
  'famille-balade',
  'famille-poussette',
  'trekking-expedition',
  'alpinisme',
  'via-ferrata',
  'escalade-voie',
  'escalade-bloc',
  'escalade-salle',
  'canyoning',
  'speleologie',
  'bivouac-1n',
  'bivouac-2n',
  'geocaching-orientation',
  'velo-route',
  'velo-gravel',
  'velo-vtt',
  'velo-vtt-enduro',
  'velo-bikepacking',
  'velo-vae-route',
  'velo-vttae',
  'velo-cyclocross',
  'velo-velotaf',
  'velo-handbike',
  'velo-velomobile',
  'velo-home-trainer',
  'velo-virtuel',
  'trottinette-skate-roller',
  'ski-rando',
  'ski-alpin',
  'snowboard',
  'ski-fond',
  'raquettes',
  'ski-roues',
  'patinage-glace',
  'natation-piscine',
  'natation-eau-libre',
  'kayak-riviere',
  'kayak-mer',
  'stand-up-paddle',
  'rameur-indoor',
  'aviron',
  'rafting',
  'surf-bodyboard',
  'kitesurf-windsurf-wing',
  'voile',
  'plongee-apnee',
  'aquagym-waterpolo',
  'musculation',
  'musculation-fonctionnelle',
  'crossfit-hyrox',
  'hiit-interval',
  'elliptique-stepper',
  'corde-a-sauter',
  'yoga',
  'pilates-barre',
  'mobilite-etirements',
  'danse-cardio',
  'gymnastique',
  'tennis',
  'padel',
  'badminton',
  'squash-racquetball',
  'tennis-de-table',
  'pickleball',
  'football',
  'basketball',
  'volleyball',
  'rugby',
  'handball',
  'hockey',
  'baseball-cricket-lacrosse',
  'ultimate-discgolf',
  'boxe-kickboxing',
  'arts-martiaux-mma-lutte',
  'escrime',
  'golf',
  'equitation',
  'parapente-vol-libre',
  'tir-a-larc-chasse-peche',
  'rehab-mobilite',
  'rehab-marche',
  'rehab-velo-doux',
  'rehab-aquatique',
  'triathlon-duathlon',
  'raid-multisport-aventure',
] as const;

describe('Lot 01 — ActivityProfileSpec declarative contract & 95 CSV aliases', () => {
  it('validates all 13 V1 profiles strictly against ActivityProfileSpecSchema', () => {
    expect(V1_ACTIVITY_PROFILES).toHaveLength(13);
    for (const profile of V1_ACTIVITY_PROFILES) {
      const parsed = ActivityProfileSpecSchema.safeParse(profile);
      if (!parsed.success) {
        throw new Error(`Profile ${profile.identity.slugId} failed validation: ${parsed.error.message}`);
      }
      expect(parsed.success).toBe(true);
    }
  });

  it('resolves every single one of the 95 canonical activity IDs', () => {
    expect(CANONICAL_95_ACTIVITY_IDS).toHaveLength(95);

    for (const id of CANONICAL_95_ACTIVITY_IDS) {
      expect(isKnownActivitySlugOrAlias(id), `CSV slug "${id}" must be mapped`).toBe(true);
      const resolved = resolveActivityProfile(id);
      expect(resolved.identity.slugId).toBeTruthy();
    }
  });

  it('enforces anti-km/h formatting for running & trail, VAM for mountaineering, km/h for cycling', () => {
    const run = resolveActivityProfile('course-route');
    expect(run.identity.slugId).toBe('running');
    const runFmt = formatPrimarySpeedMetric(run, { distanceM: 10_000, movingS: 3_000 });
    expect(runFmt.unitLabel).toBe('min/km');
    expect(runFmt.valueText).toBe('5:00');

    const trail = resolveActivityProfile('trail-10k');
    expect(trail.identity.slugId).toBe('trail_running');
    const trailFmt = formatPrimarySpeedMetric(trail, { distanceM: 10_000, movingS: 3_600 });
    expect(trailFmt.unitLabel).toBe('min/km');
    expect(trailFmt.valueText).toBe('6:00');

    const alpi = resolveActivityProfile('alpinisme');
    expect(alpi.algorithms.autoPause.lockDisabledBySafety).toBe(true);
    const alpiFmt = formatPrimarySpeedMetric(alpi, { distanceM: 4_000, movingS: 3_600, elevGainM: 650 });
    expect(alpiFmt.unitLabel).toBe('m/h');
    expect(alpiFmt.valueText).toBe('650');

    const road = resolveActivityProfile('velo-route');
    const roadFmt = formatPrimarySpeedMetric(road, { distanceM: 30_000, movingS: 3_600 });
    expect(roadFmt.unitLabel).toBe('km/h');
    expect(roadFmt.valueText).toBe('30,0');
  });

  it('enforces dual EPZ and private visibility on bike_commute and calculates ADEME CO2 savings', () => {
    const commute = resolveActivityProfile('velo-velotaf');
    expect(commute.identity.slugId).toBe('bike_commute');
    expect(commute.privacyAndCompliance.epzMode).toBe('dual_home_work');
    expect(commute.privacyAndCompliance.defaultVisibility).toBe('private');
    expect(computeCommuteCo2Grams(10_000)).toBe(1920);
  });

  it('computes Minetti GAP multiplier accurately and clamps extreme grades', () => {
    expect(computeMinettiGapMultiplier(0)).toBeCloseTo(1.0, 2);
    expect(computeMinettiGapMultiplier(10)).toBeCloseTo(1.658, 2);
    expect(computeMinettiGapMultiplier(15)).toBeCloseTo(2.06, 2);
    expect(computeMinettiGapMultiplier(80, -35, 35)).toBe(computeMinettiGapMultiplier(35, -35, 35));
  });

  it('lists active V1 profiles cleanly by wave', () => {
    expect(listActivityProfiles({ wave: 'V1_SOCLE' })).toHaveLength(13);
  });
});
