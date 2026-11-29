import type { CompasActivity } from '../../engine/compasModel';
import type {
  ActivityContract,
  DailyWeatherWindow,
  GearReadinessSnapshot,
  GroupCapacitySnapshot,
  HardSafetyVeto,
  PhysiologySnapshot,
  UserLearningState,
} from './types';

const TAU_METABOLIC_H = 18;
const TAU_ECCENTRIC_H = 60;
const FOOD_KG_PER_DAY = 0.65;

/** Retourne le contrat physique et logistique de la famille d'activité. */
export function resolveActivityContract(
  activity: CompasActivity,
  nights: 'bivouac' | 'refuge' | 'hebergement' | 'mixte'
): ActivityContract {
  if (activity === 'cycling') {
    return {
      family: 'cycling_bikepacking',
      maxDailyKmByLevel: { debut: 55, regulier: 85, aguerri: 125 },
      maxDailyDplusByLevel: { debut: 550, regulier: 1100, aguerri: 1850 },
      defaultPackBaseKg: 6.5,
      waterCapacityL: 2.0,
      sunsetSafetyMarginMin: 40,
      requiresPlanB: true,
      allowsBivouac: true,
      maxSacGradeByLevel: { debut: 1, regulier: 2, aguerri: 3 },
    };
  }
  if (activity === 'roadtrip' || activity === 'vanlife') {
    return {
      family: 'roadtrip_vanlife',
      maxDailyKmByLevel: { debut: 280, regulier: 380, aguerri: 480 },
      maxDailyDplusByLevel: { debut: 800, regulier: 1200, aguerri: 1600 },
      defaultPackBaseKg: 0,
      waterCapacityL: 5.0,
      sunsetSafetyMarginMin: 15,
      requiresPlanB: false,
      allowsBivouac: activity === 'vanlife',
      maxSacGradeByLevel: { debut: 2, regulier: 2, aguerri: 3 },
    };
  }
  if (
    activity === 'citytrip' ||
    activity === 'city' ||
    activity === 'cultural' ||
    activity === 'culture' ||
    activity === 'beach'
  ) {
    return {
      family: 'city_multimodal',
      maxDailyKmByLevel: { debut: 8, regulier: 12, aguerri: 16 },
      maxDailyDplusByLevel: { debut: 100, regulier: 160, aguerri: 220 },
      defaultPackBaseKg: 2.5,
      waterCapacityL: 1.5,
      sunsetSafetyMarginMin: 0,
      requiresPlanB: false,
      allowsBivouac: false,
      maxSacGradeByLevel: { debut: 1, regulier: 1, aguerri: 2 },
    };
  }
  if (activity === 'bivouac' || nights === 'bivouac') {
    return {
      family: 'bivouac_autonomy',
      maxDailyKmByLevel: { debut: 12, regulier: 18, aguerri: 24 },
      maxDailyDplusByLevel: { debut: 650, regulier: 1050, aguerri: 1500 },
      defaultPackBaseKg: 8.5,
      waterCapacityL: 3.5,
      sunsetSafetyMarginMin: 45,
      requiresPlanB: true,
      allowsBivouac: true,
      maxSacGradeByLevel: { debut: 2, regulier: 3, aguerri: 4 },
    };
  }
  return {
    family: 'trekking_hiking',
    maxDailyKmByLevel: { debut: 13, regulier: 19, aguerri: 26 },
    maxDailyDplusByLevel: { debut: 700, regulier: 1150, aguerri: 1650 },
    defaultPackBaseKg: 6.2,
    waterCapacityL: 2.5,
    sunsetSafetyMarginMin: 45,
    requiresPlanB: true,
    allowsBivouac: nights === 'mixte',
    maxSacGradeByLevel: { debut: 2, regulier: 3, aguerri: 4 },
  };
}

/** Calibre la capacité de groupe sur le maillon contraignant. */
export function resolveGroupCapacity(params: {
  size: number;
  weakestLevel: 'debut' | 'regulier' | 'aguerri';
  contract: ActivityContract;
  budgetPerPersonEur: number | null;
  hasMixedLevels?: boolean;
}): GroupCapacitySnapshot {
  const { size, weakestLevel, contract, budgetPerPersonEur, hasMixedLevels = false } = params;
  return {
    size: Math.max(1, size),
    weakestLevel,
    maxDailyKm: contract.maxDailyKmByLevel[weakestLevel],
    maxDailyDplusM: contract.maxDailyDplusByLevel[weakestLevel],
    maxSacGrade: contract.maxSacGradeByLevel[weakestLevel],
    minBudgetPerPersonEur: budgetPerPersonEur,
    hasMixedLevels: hasMixedLevels && size > 1,
  };
}

/** Calcule le facteur de récupération nocturne rho_d in [0.55, 1.0]. */
export function computeSleepRecoveryFactor(params: {
  stayKind: 'bivouac' | 'refuge' | 'hebergement';
  minTempC: number;
  sleepingBagComfortC: number | null;
}): number {
  if (params.stayKind === 'hebergement') return 1.0;
  if (params.stayKind === 'refuge') return 0.85;
  const comfort = params.sleepingBagComfortC ?? 5;
  return params.minTempC >= comfort ? 0.78 : 0.55;
}

/** Masse dynamique du sac W_d^pack décroissant jusqu'au prochain ravitaillement. */
export function computeDynamicPackWeightKg(params: {
  basePackKg: number;
  waterLitersCarried: number;
  daysToNextResupply: number;
  isRoadOrCity: boolean;
}): number {
  if (params.isRoadOrCity) return Number(Math.min(4, params.basePackKg).toFixed(1));
  const foodKg = Math.max(0.5, params.daysToNextResupply) * FOOD_KG_PER_DAY;
  return Number((params.basePackKg + params.waterLitersCarried + foodKg).toFixed(1));
}

/** Besoin hydrique journalier en litres (durée + D+ + stress thermique). */
export function computeDailyHydrationLiters(params: {
  durationMin: number;
  elevationGainM: number;
  maxTempC: number;
}): number {
  const baseL = (params.durationMin / 60) * 0.45 + (params.elevationGainM / 1000) * 0.45;
  const heatBonus = params.maxTempC > 24 ? (params.maxTempC - 24) * 0.08 : 0;
  return Number(Math.max(1.2, Math.min(5.5, baseL + heatBonus)).toFixed(2));
}

/**
 * Estime la durée journalière (minutes) en intégrant :
 * - vitesse de base selon activité & dénivelé (parité Tobler/Minetti)
 * - calibration personnelle Kalman (paceUpFactor, paceDownFactor, packSensitivity)
 * - pénalité poids sac (Looney 2019), hypoxie altitude (MOVE 2026), fatigue cumulée
 */
export function estimateStageDurationMin(params: {
  distanceKm: number;
  elevationGainM: number;
  elevationLossM: number;
  maxAltitudeM: number;
  acclimatizedAltM: number;
  packWeightKg: number;
  bodyMassKg: number;
  priorFatigueTotal: number;
  activityFamily: ActivityContract['family'];
  learning: Pick<UserLearningState, 'paceUpFactor' | 'paceDownFactor' | 'packSensitivity'>;
  surface: 'paved' | 'trail' | 'gravel' | 'rock_scree' | 'snow_ice';
  windKmh?: number;
}): number {
  const { distanceKm, elevationGainM, elevationLossM, activityFamily, learning } = params;

  if (activityFamily === 'roadtrip_vanlife') {
    return Math.max(20, Math.round((distanceKm / 62) * 60));
  }

  if (activityFamily === 'cycling_bikepacking') {
    const flatH = distanceKm / 17.5;
    const climbH = (elevationGainM / 550) * learning.paceUpFactor;
    const windFactor = params.windKmh && params.windKmh > 25 ? 1 + (params.windKmh - 25) * 0.012 : 1;
    const fatigueFactor = 1 + 0.14 * Math.min(2.0, params.priorFatigueTotal);
    return Math.max(25, Math.round((flatH + climbH) * 60 * windFactor * fatigueFactor));
  }

  const surfaceEta: Record<typeof params.surface, number> = {
    paved: 1.0,
    trail: 1.12,
    gravel: 1.16,
    rock_scree: 1.45,
    snow_ice: 1.75,
  };
  const baseFlatH = distanceKm / (activityFamily === 'city_multimodal' ? 4.2 : 4.1);
  const upH = (elevationGainM / 380) * learning.paceUpFactor;
  const downH = (elevationLossM / 650) * learning.paceDownFactor;
  const rawH = Math.max(baseFlatH, baseFlatH * 0.65 + upH + downH * 0.45);

  const packRatio = params.bodyMassKg > 0 ? params.packWeightKg / params.bodyMassKg : 0.1;
  const packFactor = 1 + 0.014 * (packRatio * 100) * learning.packSensitivity;

  const altGap = Math.max(0, params.maxAltitudeM - Math.max(2200, params.acclimatizedAltM));
  const altitudeFactor = 1 + (altGap / 1000) * 0.12;
  const fatigueFactor = 1 + 0.16 * Math.min(2.0, params.priorFatigueTotal);

  return Math.max(
    25,
    Math.round(rawH * 60 * surfaceEta[params.surface] * packFactor * altitudeFactor * fatigueFactor)
  );
}

/**
 * Propage la fatigue à double compartiment (métabolique rapide + DOMS excentrique retardée 24-48h
 * avec effet de répétition / repeated bout effect P_d sur les treks longs).
 */
export function stepDualFatigue(params: {
  prevMetabolic: number;
  prevEccentric: number;
  prevDayEccentricLoad: number;
  cumEccentricLoad?: number;
  restHours: number;
  sleepRecoveryFactor: number;
  durationMin: number;
  elevationGainM: number;
  elevationLossM: number;
  packWeightKg: number;
  bodyMassKg: number;
  ctl: number;
}): {
  fatigueMetabolic: number;
  fatigueEccentric: number;
  fatigueTotal: number;
  todayEccentricLoad: number;
  repeatedBoutProtection: number;
} {
  const effectiveRest = Math.max(4, params.restHours) * params.sleepRecoveryFactor;
  const trimpApprox = params.durationMin * 0.72 + params.elevationGainM * 0.055;
  const metLoad = 0.1 * (trimpApprox / (Math.max(10, params.ctl) + 15));

  const fatigueMetabolic =
    params.prevMetabolic * Math.exp(-effectiveRest / TAU_METABOLIC_H) + metLoad;

  const loadRatio = params.bodyMassKg > 0 ? params.packWeightKg / params.bodyMassKg : 0.1;
  const rawEccentricLoad =
    0.22 * Math.pow(Math.max(0, params.elevationLossM) / 1000, 1.25) * (1 + loadRatio);

  // Effet de répétition (repeated bout effect) : réduit les micro-lésions cumulées après J2-J3
  const repeatedBoutProtection = Math.min(0.6, 0.35 * (params.cumEccentricLoad ?? 0));
  const todayEccentricLoad = rawEccentricLoad * (1 - repeatedBoutProtection);

  // Pic DOMS décalé à 24-48h : 60 % charge du jour + 40 % charge de la veille
  const fatigueEccentric =
    params.prevEccentric * Math.exp(-effectiveRest / TAU_ECCENTRIC_H) +
    0.6 * todayEccentricLoad +
    0.4 * params.prevDayEccentricLoad;

  const fatigueTotal = 0.55 * fatigueMetabolic + 0.45 * fatigueEccentric;

  return {
    fatigueMetabolic: Number(fatigueMetabolic.toFixed(3)),
    fatigueEccentric: Number(fatigueEccentric.toFixed(3)),
    fatigueTotal: Number(fatigueTotal.toFixed(3)),
    todayEccentricLoad: Number(todayEccentricLoad.toFixed(3)),
    repeatedBoutProtection: Number(repeatedBoutProtection.toFixed(3)),
  };
}

/** Calcule le score d'adéquation physiologique/sécurité (plafonné <= 25 sur veto dur). */
export function computeDayFitScore(params: {
  physiology: PhysiologySnapshot;
  gear: GearReadinessSnapshot;
  weather: DailyWeatherWindow;
  stayKind: 'bivouac' | 'refuge' | 'hebergement';
  fatigueTotal: number;
  maxAltitudeM: number;
  acclimatizedAltM: number;
  sacGrade: number;
  maxSacGrade: number;
}): { fitScore: number; vetoes: HardSafetyVeto[] } {
  const vetoes: HardSafetyVeto[] = [...params.physiology.hardVetoes];

  if (params.physiology.rehabPainHigh && !vetoes.includes('rehab_pain_high')) {
    vetoes.push('rehab_pain_high');
  }
  if (
    (params.weather.maxWindKmh >= 80 || params.weather.precipitationMm >= 35) &&
    !vetoes.includes('storm')
  ) {
    vetoes.push('storm');
  }
  if (
    params.maxAltitudeM > 3200 &&
    params.maxAltitudeM - params.acclimatizedAltM > 1400 &&
    !vetoes.includes('high_altitude_unacclimatized')
  ) {
    vetoes.push('high_altitude_unacclimatized');
  }
  if (
    params.stayKind === 'bivouac' &&
    params.gear.sleepingBagLimitC != null &&
    params.weather.minTempC < params.gear.sleepingBagLimitC &&
    !vetoes.includes('bivouac_thermal_unsafe')
  ) {
    vetoes.push('bivouac_thermal_unsafe');
  }

  let score = 92;
  score -= Math.round(params.fatigueTotal * 26);
  if (params.physiology.acwr > 1.35) score -= 12;
  if (params.physiology.tsb < -18) score -= 10;
  if (params.sacGrade > params.maxSacGrade) score -= 18;
  if (params.gear.wornOutItems.some((i) => i.critical)) score -= 8;

  score = Math.max(10, Math.min(100, score));
  if (vetoes.length > 0) {
    score = Math.min(score, 25);
  }
  return { fitScore: score, vetoes };
}
