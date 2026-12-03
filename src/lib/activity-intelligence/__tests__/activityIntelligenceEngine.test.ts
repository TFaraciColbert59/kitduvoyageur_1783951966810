import { describe, expect, it } from 'vitest';
import { listActivityProfiles } from '@/features/explorer-v2/specs/resolveActivityProfile';
import { getGearItemById } from '@/lib/materiel/taxonomy';
import {
  computeAstroNpfAndDarkSky,
  computeMushroomFruitingScore,
  computeScubaNitroxAndNoFly,
  computeSurfEnergyAndStars,
  computeTrackLaneDistanceM,
  computeVanFourWheelLeveling,
  computeWindFoilKiteSizing,
  evaluateAvalancheAndRadiativeRefreeze,
  evaluateCanineHeatSafety,
  evaluateColdWaterImmersion,
  evaluateRockDryingReadiness,
  evaluateSystem0ActivitySafetyVeto,
  resolvePolymorphicActivitySlots,
} from '../index';

describe('Moteurs Scientifiques 0 € & Résolveur Polymorphe des 88 Activités', () => {
  it('calcule précisément les kJ Surf, les étoiles pleines vs grisées (MSW), Iribarren et Néoprène/Wax', () => {
    const cleanOffshore = computeSurfEnergyAndStars({
      swellHeightM: 2.0,
      swellPeriodS: 14,
      windKmh: 16,
      windRelativeToShoreDeg: 175,
      waterTempC: 13.5,
    });
    expect(cleanOffshore.energyKj).toBeGreaterThan(260);
    expect(cleanOffshore.energyKj).toBeLessThan(290);
    expect(cleanOffshore.solidStars).toBe(4);
    expect(cleanOffshore.fadedStars).toBe(0);
    expect(cleanOffshore.windQualityLabel).toBe('Offshore Propre');
    expect(cleanOffshore.wetsuitLabel).toContain('4/3 mm');

    const blownOnshore = computeSurfEnergyAndStars({
      swellHeightM: 2.0,
      swellPeriodS: 14,
      windKmh: 30,
      windRelativeToShoreDeg: 15,
      waterTempC: 25,
    });
    expect(blownOnshore.solidStars).toBe(1);
    expect(blownOnshore.fadedStars).toBe(3);
    expect(blownOnshore.windQualityLabel).toBe('Onshore Dégradé');
    expect(blownOnshore.wetsuitLabel).toContain('Boardshort');
  });

  it('calcule les tailles Kite/Wing, les couloirs 400 m World Athletics et le nivellement 4-roues Vanlife', () => {
    expect(computeTrackLaneDistanceM(1)).toBe(400);
    expect(computeTrackLaneDistanceM(4)).toBeCloseTo(422.37, 1);
    expect(computeTrackLaneDistanceM(8)).toBeCloseTo(453.03, 1);

    const kite20kts = computeWindFoilKiteSizing({ windKnots: 20, gustKnots: 25, riderWeightKg: 75 });
    expect(kite20kts.kiteSizeM2).toBe(9);
    expect(kite20kts.wingSizeM2).toBe(4);
    expect(kite20kts.status).toBe('optimal_green');

    const offshoreVeto = computeWindFoilKiteSizing({ windKnots: 18, isOffshoreWind: true });
    expect(offshoreVeto.status).toBe('veto_red');

    // Nez bas (-2°) -> cales requises à l'avant
    const vanLevel = computeVanFourWheelLeveling({ pitchDeg: -2.5, rollDeg: 0 });
    expect(vanLevel.isLevelEnough).toBe(false);
    expect(vanLevel.frontLeftCm).toBeGreaterThan(10);
    expect(vanLevel.rearLeftCm).toBe(0);
  });

  it('applique les vétos physiques : chien ≥ 22 °C, grès mouillé, Nitrox MOD/No-Fly, Afterdrop, Munter, NPF & Mycologie', () => {
    expect(evaluateCanineHeatSafety({ tempC: 23.5, humidityPct: 65 }).status).toBe('veto_red');
    expect(evaluateCanineHeatSafety({ tempC: 11, humidityPct: 55 }).status).toBe('optimal_green');

    const wetBleau = evaluateRockDryingReadiness({
      lithology: 'sandstone_fontainebleau',
      precipLast24hMm: 3.2,
      humidityPct: 84,
    });
    expect(wetBleau.status).toBe('veto_red');
    expect(wetBleau.readyToClimb).toBe(false);

    const ean32 = computeScubaNitroxAndNoFly({ fo2Fraction: 0.32, maxPo2Bar: 1.4 });
    expect(ean32.modMeters).toBeCloseTo(33.8, 0);
    expect(ean32.noFlyHoursRequired).toBe(24);

    const iceSwim = evaluateColdWaterImmersion(4.2);
    expect(iceSwim.status).toBe('veto_red');
    expect(iceSwim.afterdropWatchMinutes).toBeGreaterThanOrEqual(30);

    const munter = evaluateAvalancheAndRadiativeRefreeze({ beraLevel: 4, plannedMaxSlopeDeg: 35 });
    expect(munter.status).toBe('veto_red');
    expect(munter.maxRecommendedSlopeDeg).toBe(29);

    const astro = computeAstroNpfAndDarkSky({
      focalLengthMm: 24,
      apertureF: 2.8,
      tempC: 6,
      dewPointC: 4.5,
    });
    expect(astro.maxShutterSeconds).toBeCloseTo(11.5, 1);
    expect(astro.dewRisk).toBe(true);

    const cèpes = computeMushroomFruitingScore({
      rain6to11DaysAgoMm: 32,
      minTempLast3DaysC: 11,
      currentHumidityPct: 82,
    });
    expect(cèpes.score100).toBeGreaterThanOrEqual(80);
    expect(cèpes.status).toBe('optimal_green');
  });

  it('résout les 7 slots polymorphes valides et un item LKDV_GEAR_TAXONOMY réel sur chacune des 88 activités', () => {
    const all88 = listActivityProfiles();
    expect(all88).toHaveLength(88);

    const mandatoryWatchSlugs = [
      'surf_shortboard_longboard',
      'bodyboard_bodysurf',
      'swim_pool',
      'swim_open_water',
      'ice_cold_swimming',
      'scuba_diving',
      'freediving_snorkeling_spear',
    ];

    for (const spec of all88) {
      const slug = spec.identity.slugId;
      const slots = resolvePolymorphicActivitySlots(slug, { tempC: 16, windKmh: 14 });
      expect(slots.slugId).toBe(slug);
      expect(slots.spotConditionBadge.labelFr.length).toBeGreaterThan(2);
      expect(slots.liveEyePreview.metrics.length).toBeGreaterThanOrEqual(3);
      expect(slots.sessionPrimaryKpis).toHaveLength(3);
      expect(slots.communitySpotPulse).toHaveLength(4);
      expect(slots.shareTrophyCard.badgeTitleFr.length).toBeGreaterThan(2);

      const gear = getGearItemById(slots.gearOfTheDayPill.taxonomyItemId);
      expect(gear, `Missing taxonomy gear '${slots.gearOfTheDayPill.taxonomyItemId}' for ${slug}`).toBeDefined();

      if (mandatoryWatchSlugs.includes(slug)) {
        expect(slots.captureArchetype).toBe('WATCH_FIRST_NO_PHONE');
      }
      if (slug === 'speleologie') {
        expect(slots.captureArchetype).toBe('UNDERGROUND_NO_GPS');
      }
    }

    // Véto System 0 déterministe pour LKDV Cortex
    const dogVeto = evaluateSystem0ActivitySafetyVeto('cani_trail_run', { tempC: 25, humidityPct: 70 });
    expect(dogVeto.vetoed).toBe(true);
    expect(dogVeto.reasonFr).toContain('22 °C');
  });
});
