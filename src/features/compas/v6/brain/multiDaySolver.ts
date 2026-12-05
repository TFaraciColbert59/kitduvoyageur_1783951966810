import type { CompasV6Day } from '../types';
import {
  computeDailyHydrationLiters,
  computeDayFitScore,
  computeDynamicPackWeightKg,
  computeSleepRecoveryFactor,
  estimateStageDurationMin,
  resolveActivityContract,
  stepDualFatigue,
} from './coupledFatigue';
import { verifySevenInvariants } from './invariantsVerifier';
import { BRAIN_SOLVER_VERSION, LINUCB_DIM, scoreVariantLinUcb } from './onlineLearner';
import { buildDayPlanB } from './planBGenerator';
import { computeConformalEtaWindow } from './unifiedTrailAndConformal';
import type {
  ActivityContract,
  DayCoupledState,
  GroundTruthStage,
  HardSafetyVeto,
  RouteVariantRole,
  RouteVariantSummary,
  UnifiedBrainInput,
  VerifiedMultiDayPlan,
} from './types';

function addDaysIso(startIso: string, delta: number): string {
  const d = new Date(`${startIso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return startIso;
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Construit le vecteur de contexte normalisé x in [0, 1]^16 pour LinUCB & Bradley-Terry. */
export function buildPlanContextVector(params: {
  days: DayCoupledState[];
  stayKinds: Array<'bivouac' | 'refuge' | 'hebergement'>;
  contract: ActivityContract;
  input: UnifiedBrainInput;
  role: RouteVariantRole;
}): number[] {
  const { days, stayKinds, contract, input, role } = params;
  const n = Math.max(1, days.length);
  const avgDplus = days.reduce((s, d) => s + d.elevationGainM, 0) / n;
  const avgKm = days.reduce((s, d) => s + d.distanceKm, 0) / n;
  const avgCost = days.reduce((s, d) => s + d.dayCostEur, 0) / n;
  const maxFatigue = days.reduce((m, d) => Math.max(m, d.fatigueTotal), 0);
  const bivouacRatio = stayKinds.filter((k) => k === 'bivouac').length / n;
  const comfortRatio = stayKinds.filter((k) => k === 'hebergement').length / n;
  const isOutdoor = contract.family !== 'city_multimodal' && contract.family !== 'roadtrip_vanlife';

  const v = [
    Math.min(1, avgDplus / 1500),                                 // 0: intensité D+
    isOutdoor ? 0.9 : 0.2,                                        // 1: ratio sentier
    bivouacRatio,                                                 // 2: isolement / bivouac
    comfortRatio,                                                 // 3: confort nuitée
    Math.min(1, avgCost / 220),                                   // 4: budget/jour
    contract.family === 'city_multimodal' ? 0.9 : 0.35,           // 5: richesse culturelle
    Math.min(1, avgKm / 30),                                      // 6: distance relative
    role === 'safer_sheltered' ? 0.95 : 0.55,                     // 7: marge sécurité
    Math.min(1, input.group.size / 6),                            // 8: taille groupe
    Math.min(1, (input.physiology.tsb + 30) / 60),                // 9: fraîcheur TSB
    Math.min(1, maxFatigue / 1.8),                                // 10: charge cumulée
    input.intent.carFree ? 1 : 0,                                 // 11: sans voiture
    role === 'gentler_comfort' ? 1 : 0,                           // 12: variante douce
    role === 'recommended' ? 1 : 0,                               // 13: variante équilibrée
    Math.min(1, input.intent.durationDays / 10),                  // 14: durée multi-jours
    Math.min(1, input.physiology.readinessScore / 100),           // 15: readiness
  ];
  return v.slice(0, LINUCB_DIM).map((x) => Number(Math.max(0, Math.min(1, x)).toFixed(4)));
}

/**
 * Programmation Dynamique (DP) exacte pour un corridor linéaire (GR / traversée) :
 * partitionne K étapes élémentaires ordonnées en D journées contiguës en minimisant
 * la variance d'effort (distance + D+/100) autour de la charge cible.
 * Complexité O(D * K^2), déterministe et explicable.
 */
export function partitionLinearCorridorDP(
  stages: GroundTruthStage[],
  targetDays: number
): GroundTruthStage[] {
  const K = stages.length;
  const D = Math.max(1, targetDays);
  if (K <= D || D === 1) return stages;

  const prefixEffort = new Array<number>(K + 1).fill(0);
  for (let i = 0; i < K; i++) {
    prefixEffort[i + 1] = prefixEffort[i] + stages[i].distanceKm + stages[i].elevationGainM / 100;
  }
  const idealPerDay = prefixEffort[K] / D;

  const dp: number[][] = Array.from({ length: D + 1 }, () => new Array<number>(K + 1).fill(Infinity));
  const parent: number[][] = Array.from({ length: D + 1 }, () => new Array<number>(K + 1).fill(-1));
  dp[0][0] = 0;

  for (let d = 1; d <= D; d++) {
    for (let j = d; j <= K - (D - d); j++) {
      for (let i = d - 1; i < j; i++) {
        if (!Number.isFinite(dp[d - 1][i])) continue;
        const segEffort = prefixEffort[j] - prefixEffort[i];
        const cost = dp[d - 1][i] + (segEffort - idealPerDay) ** 2;
        if (cost < dp[d][j]) {
          dp[d][j] = cost;
          parent[d][j] = i;
        }
      }
    }
  }

  // Reconstruction des D journées optimales
  const ranges: Array<[number, number]> = [];
  let cur = K;
  for (let d = D; d >= 1; d--) {
    const prev = parent[d][cur];
    if (prev < 0) return stages.slice(0, D);
    ranges.push([prev, cur]);
    cur = prev;
  }
  ranges.reverse();

  return ranges.map(([startIdx, endIdx], dayIdx) => {
    const slice = stages.slice(startIdx, endIdx);
    const first = slice[0];
    const last = slice[slice.length - 1];
    return {
      ...last,
      id: `dp-day-${dayIdx + 1}`,
      name: last.name,
      startLat: first.startLat ?? first.lat,
      startLon: first.startLon ?? first.lon,
      lat: last.lat,
      lon: last.lon,
      distanceKm: Number(slice.reduce((s, x) => s + x.distanceKm, 0).toFixed(1)),
      elevationGainM: slice.reduce((s, x) => s + x.elevationGainM, 0),
      elevationLossM: slice.reduce((s, x) => s + x.elevationLossM, 0),
      maxAltitudeM: slice.reduce((m, x) => Math.max(m, x.maxAltitudeM), 0),
      sacGrade: slice.reduce((m, x) => Math.max(m, x.sacGrade), 1),
      waterPointsCount: slice.reduce((s, x) => s + x.waterPointsCount, 0),
      maxDryStretchKm: slice.reduce((m, x) => Math.max(m, x.maxDryStretchKm), 0),
    };
  });
}

interface SimulatedSchedule {
  days: Array<CompasV6Day & { state: DayCoupledState; fitScore: number }>;
  stayKinds: Array<'bivouac' | 'refuge' | 'hebergement'>;
  tradeoffs: string[];
  vetoes: HardSafetyVeto[];
}

/**
 * Simule et ajuste un enchaînement multi-jours couplé S_1 -> S_D pour un rôle donné.
 * Applique : porte-à-porte J1/J_fin, filtrage refuges fermés, DOMS J-1, budget cible,
 * cohérence thermique bivouac, maillon contraignant groupe et Plans B.
 */
function simulateCoupledSchedule(params: {
  input: UnifiedBrainInput;
  contract: ActivityContract;
  stages: GroundTruthStage[];
  role: RouteVariantRole;
  loadScaleOverride?: number;
}): SimulatedSchedule {
  const { input, contract, role } = params;
  const nDays = Math.max(1, input.intent.durationDays);
  const stages =
    params.stages.length > nDays
      ? partitionLinearCorridorDP(params.stages, nDays)
      : params.stages;
  const startMonth = Number(input.intent.startDate.slice(5, 7)) || 6;
  const isOutdoor = contract.family !== 'city_multimodal' && contract.family !== 'roadtrip_vanlife';

  // Filtrage strict des refuges ouverts sur le mois du séjour
  const openRefuges = input.groundTruth.refuges.filter(
    (r) => r.openMonths == null || r.openMonths.includes(startMonth)
  );

  // Coefficient d'échelle selon rôle + état physiologique + veto douleur
  let roleScale =
    role === 'gentler_comfort' ? 0.78 : role === 'safer_sheltered' ? 0.86 : 1.0;
  if (input.physiology.rehabPainHigh) roleScale = Math.min(roleScale, 0.52);
  else if (input.physiology.tsb < -18 || input.physiology.acwr > 1.35) {
    roleScale = Math.min(roleScale, 0.75);
  }
  if (params.loadScaleOverride != null) {
    roleScale = Math.min(roleScale, params.loadScaleOverride);
  }

  const tradeoffs: string[] = [];
  if (input.physiology.rehabPainHigh) {
    tradeoffs.push('Veto douleur rééducation actif : charge plafonnée et étapes douces imposées.');
  } else if (input.physiology.tsb < -18 || input.physiology.acwr > 1.35) {
    tradeoffs.push(
      `Fatigue aiguë détectée (TSB ${input.physiology.tsb}, ACWR ${input.physiology.acwr}) : charge J1–J2 réduite de ${Math.round((1 - roleScale) * 100)} %.`
    );
  }
  if (input.group.hasMixedLevels) {
    tradeoffs.push(
      `Groupe hétérogène (${input.group.size} pers.) : tronc commun calibré sur le niveau ${input.group.weakestLevel} (max ${input.group.maxDailyDplusM} m D+/j).`
    );
  }
  if (input.gear.wornOutItems.some((i) => i.critical)) {
    const names = input.gear.wornOutItems
      .filter((i) => i.critical)
      .map((i) => i.label)
      .slice(0, 2)
      .join(', ');
    tradeoffs.push(`Maintenance critique détectée dans Kit Studio : ${names}.`);
  }

  const budgetCap = input.group.minBudgetPerPersonEur ?? input.intent.budgetEur ?? null;
  const hotelOffers = input.groundTruth.morOffers
    .filter((o) => o.vertical === 'hotel' && o.amountEur > 0)
    .sort((a, b) => a.amountEur - b.amountEur);

  let prevMet = input.physiology.tsb < -15 ? 0.35 : 0.1;
  let prevEcc = 0.05;
  let prevEccLoad = 0;
  let cumEccentricLoad = 0;
  let acclimatizedAltM = input.physiology.acclimatizedAltitudeM;
  let remainingBudget = budgetCap ?? 9999;

  const outDays: Array<CompasV6Day & { state: DayCoupledState; fitScore: number }> = [];
  const stayKinds: Array<'bivouac' | 'refuge' | 'hebergement'> = [];
  const allVetoes = new Set<HardSafetyVeto>(input.physiology.hardVetoes);

  for (let i = 0; i < nDays; i++) {
    const dayIndex = i + 1;
    const isFirst = i === 0;
    const isLast = i === nDays - 1;
    const dateIso = addDaysIso(input.intent.startDate, i);
    const weather = input.groundTruth.weatherByDay[i] ?? {
      dateIso,
      minTempC: 8,
      maxTempC: 18,
      precipitationMm: 0,
      maxWindKmh: 18,
      stormAfterHour: null,
      sunriseMin: 420,
      sunsetMin: 1140,
      daylightMin: 720,
      isForecastLive: false,
    };

    const seed = stages[i] ?? stages[stages.length - 1] ?? {
      id: `stage-${dayIndex}`,
      name: `${input.intent.destination} — Étape ${dayIndex}`,
      lat: input.groundTruth.destCoord.lat,
      lon: input.groundTruth.destCoord.lon,
      distanceKm: contract.maxDailyKmByLevel[input.group.weakestLevel] * 0.72,
      elevationGainM: contract.maxDailyDplusByLevel[input.group.weakestLevel] * 0.65,
      elevationLossM: contract.maxDailyDplusByLevel[input.group.weakestLevel] * 0.6,
      maxAltitudeM: isOutdoor ? 1850 : 220,
      sacGrade: 2,
      surface: isOutdoor ? 'trail' : 'paved',
      waterPointsCount: 2,
      maxDryStretchKm: 7,
      shelterAvailable: true,
      bivouacAllowed: contract.allowsBivouac,
      resupplyAvailable: true,
      stayName: null,
      stayKind: input.intent.nights === 'bivouac' ? 'bivouac' : input.intent.nights === 'refuge' ? 'refuge' : 'hebergement',
      stayPriceEur: null,
      source: 'seed_verified',
    };

    // Fenêtre horaire porte-à-porte réelle
    // Vol long-courrier (> 6h) : arrivée la veille / vol de nuit (J0) -> J1 commence sur place à 10h00 sans faux veto
    const isLongHaulFlight =
      input.groundTruth.approachMode === 'flight' && input.groundTruth.approachDurationMin > 360;
    const departOriginMin = 480; // 08h00 par défaut
    const approachStartMin = isFirst
      ? isLongHaulFlight
        ? 600 // 10h00 sur place après vol long-courrier
        : Math.max(weather.sunriseMin + 30, departOriginMin + input.groundTruth.approachDurationMin)
      : weather.stormAfterHour != null
        ? Math.max(weather.sunriseMin, 390) // départ 06h30 si orage après-midi
        : weather.sunriseMin + 60;

    const latestFinishMin = isLast
      ? isLongHaulFlight
        ? 1020 // 17h00 avant transfert aéroport vol retour
        : Math.min(weather.sunsetMin - contract.sunsetSafetyMarginMin, 1080 - Math.min(360, input.groundTruth.egressDurationMin))
      : weather.stormAfterHour != null && isOutdoor
        ? Math.min(weather.sunsetMin - contract.sunsetSafetyMarginMin, weather.stormAfterHour * 60 - 30)
        : weather.sunsetMin - contract.sunsetSafetyMarginMin;

    const rawWindowMin = Math.max(0, latestFinishMin - approachStartMin);
    // Différencie réellement la fenêtre cible par variante (Doux = 76 %, Abrité = 88 %, Équilibré = 100 %)
    const variantWindowCap =
      role === 'gentler_comfort'
        ? Math.round(rawWindowMin * 0.76)
        : role === 'safer_sheltered'
          ? Math.round(rawWindowMin * 0.88)
          : rawWindowMin;
    const availableWindowMin = rawWindowMin;
    if (availableWindowMin < 45) {
      allVetoes.add('impossible_door_to_door_window');
      tradeoffs.push(
        `J${dayIndex} : fenêtre porte-à-porte insuffisante (${availableWindowMin} min) — avancer le départ ou ajouter une nuit d'approche.`
      );
    }

    const APPROACH_MODE_FR: Record<string, string> = {
      flight: 'en avion',
      train: 'en train',
      car: 'en voiture',
      foot: 'à pied',
    };
    if (isFirst && isLongHaulFlight) {
      tradeoffs.push(
        `Vol long-courrier (~${Math.round(input.groundTruth.approachDurationMin / 60)}h) : arrivée la veille / J0, J1 allégé sur place pour récupérer du décalage horaire.`
      );
    } else if (isFirst && input.groundTruth.approachDurationMin > 180) {
      const modeFr = APPROACH_MODE_FR[input.groundTruth.approachMode] ?? input.groundTruth.approachMode;
      tradeoffs.push(
        `J1 calibré porte-à-porte (${Math.round(input.groundTruth.approachDurationMin / 60)}h d'approche ${modeFr}) : fenêtre utile ${Math.round(availableWindowMin / 60)}h.`
      );
    }
    if (weather.stormAfterHour != null && isOutdoor) {
      tradeoffs.push(
        `J${dayIndex} : risque orage/vent après ${weather.stormAfterHour}h → départ avancé et passage sécurisé avant ${weather.stormAfterHour - 1}h.`
      );
    }

    // Choix nuitée cohérent matériel + température + refuges ouverts + budget
    let stayKind: 'bivouac' | 'refuge' | 'hebergement' = seed.stayKind;
    let stayName = seed.stayName;
    if (stayKind === 'bivouac') {
      const thermalTooCold =
        input.gear.sleepingBagComfortC != null && weather.minTempC < input.gear.sleepingBagComfortC - 2;
      if (!input.gear.bivouacCapable || thermalTooCold || !seed.bivouacAllowed) {
        stayKind = openRefuges.length > 0 ? 'refuge' : 'hebergement';
        tradeoffs.push(
          `J${dayIndex} : bivouac basculé vers ${stayKind} (${thermalTooCold ? `nuit ${weather.minTempC}°C < confort duvet ${input.gear.sleepingBagComfortC}°C` : 'équipement bivouac incomplet'}).`
        );
      }
    }

    if (!isLast && stayKind === 'refuge' && openRefuges.length > 0) {
      const ref = openRefuges[i % openRefuges.length];
      stayName = ref.name;
    }

    // Coût nuitée + repas ancré sur offres MoR réelles si disponibles
    let stayPriceEur = seed.stayPriceEur;
    if (!isLast && stayPriceEur == null) {
      if (stayKind === 'bivouac') {
        stayPriceEur = 0;
      } else if (stayKind === 'refuge') {
        stayPriceEur = 58;
      } else if (hotelOffers.length > 0) {
        // Arbitrage budgétaire : prendre l'offre la plus économique si budget serré
        const perNightBudget = budgetCap != null ? (remainingBudget / Math.max(1, nDays - i)) * 0.55 : 140;
        const affordable = hotelOffers.find((o) => o.amountEur <= perNightBudget) ?? hotelOffers[0];
        stayPriceEur = Math.round(affordable.amountEur);
        stayName = affordable.title;
      } else {
        // Arbitrage budgétaire réaliste : ajuste la gamme d'hébergement au budget cible (auberge/gîte si budget serré)
        const targetPerDay = budgetCap != null ? budgetCap / Math.max(1, nDays) : null;
        if (targetPerDay != null && targetPerDay < 65) {
          stayPriceEur = Math.max(22, Math.round(targetPerDay * 0.55));
        } else if (targetPerDay != null && targetPerDay < 110) {
          stayPriceEur = Math.round(targetPerDay * 0.6);
        } else {
          stayPriceEur = 95;
        }
      }
    }

    const mealCostEur =
      stayKind === 'bivouac'
        ? 14
        : stayKind === 'refuge'
          ? 22
          : budgetCap != null && budgetCap / Math.max(1, nDays) < 65
            ? 16
            : 30;
    const dayCostEur = (isLast ? 0 : stayPriceEur ?? 0) + mealCostEur;
    remainingBudget = Math.max(0, remainingBudget - dayCostEur);

    // Calcul masse dynamique du sac W_d^pack
    const daysToResupply = seed.resupplyAvailable ? 1 : Math.min(3, nDays - i);
    const packWeightKg = computeDynamicPackWeightKg({
      basePackKg: input.gear.basePackKg || contract.defaultPackBaseKg,
      waterLitersCarried: Math.min(input.gear.waterCarryCapacityL, seed.waterPointsCount === 0 ? 3.5 : 2.0),
      daysToNextResupply: daysToResupply,
      isRoadOrCity: !isOutdoor,
    });

    // Ajustement DOMS / fenêtre horaire (ALNS repair déterministe)
    const domsPenaltyScale = prevEcc > 0.45 ? 0.84 : 1.0;
    const dayScale = roleScale * domsPenaltyScale;

    let distKm = Number(
      Math.min(input.group.maxDailyKm, Math.max(2.5, seed.distanceKm * dayScale)).toFixed(1)
    );
    let dplusM = Math.round(
      Math.min(input.group.maxDailyDplusM, Math.max(0, seed.elevationGainM * dayScale))
    );
    let dminusM = Math.round(Math.max(0, seed.elevationLossM * dayScale));

    // Acclimatation UIAA/WMS (> 2 500 m) : couchage plafonné +500 m/nuit au-dessus de 3 000 m
    const sleepAltM = Math.min(
      seed.maxAltitudeM,
      acclimatizedAltM >= 2500 ? acclimatizedAltM + 500 : Math.max(2500, seed.maxAltitudeM)
    );

    // Estimation durée + réduction automatique si dépassement de la fenêtre solaire/porte-à-porte
    let estDurationMin = estimateStageDurationMin({
      distanceKm: distKm,
      elevationGainM: dplusM,
      elevationLossM: dminusM,
      maxAltitudeM: seed.maxAltitudeM,
      acclimatizedAltM,
      packWeightKg,
      bodyMassKg: input.physiology.bodyMassKg,
      priorFatigueTotal: 0.55 * prevMet + 0.45 * prevEcc,
      activityFamily: contract.family,
      learning: input.learningState,
      surface: seed.surface,
      windKmh: weather.maxWindKmh,
    });

    if (availableWindowMin >= 45 && estDurationMin > variantWindowCap) {
      const shrink = Math.max(0.45, (variantWindowCap * 0.92) / estDurationMin);
      distKm = Number(Math.max(2, distKm * shrink).toFixed(1));
      dplusM = Math.round(dplusM * shrink);
      dminusM = Math.round(dminusM * shrink);
      estDurationMin = Math.round(variantWindowCap * 0.92);
    }

    const arrivalTimeMin = approachStartMin + estDurationMin;
    const hydrationLiters = computeDailyHydrationLiters({
      durationMin: estDurationMin,
      elevationGainM: dplusM,
      maxTempC: weather.maxTempC,
    });

    // Autonomie eau : toujours OK en ville / roadtrip / vanlife (eau courante), ou si points d'eau / capacité suffisante
    const hasWaterResupply = !isOutdoor || (seed.waterPointsCount ?? 1) > 0 || seed.resupplyAvailable;
    const requiredCarryL = hasWaterResupply ? hydrationLiters * 0.55 : hydrationLiters;
    const waterResupplyOk = !isOutdoor || requiredCarryL <= input.gear.waterCarryCapacityL + 0.35;
    if (!waterResupplyOk) {
      tradeoffs.push(
        `J${dayIndex} : tronçon sec (${seed.maxDryStretchKm} km) → emport eau ${Math.ceil(requiredCarryL * 2) / 2} L ou passage source PostGIS requis.`
      );
    }

    const sleepRecoveryFactor = computeSleepRecoveryFactor({
      stayKind,
      minTempC: weather.minTempC,
      sleepingBagComfortC: input.gear.sleepingBagComfortC,
    });

    const fat = stepDualFatigue({
      prevMetabolic: prevMet,
      prevEccentric: prevEcc,
      prevDayEccentricLoad: prevEccLoad,
      cumEccentricLoad,
      restHours: 10,
      sleepRecoveryFactor,
      durationMin: estDurationMin,
      elevationGainM: dplusM,
      elevationLossM: dminusM,
      packWeightKg,
      bodyMassKg: input.physiology.bodyMassKg,
      ctl: input.physiology.ctl,
    });

    const { fitScore, vetoes } = computeDayFitScore({
      physiology: input.physiology,
      gear: input.gear,
      weather,
      stayKind,
      fatigueTotal: fat.fatigueTotal,
      maxAltitudeM: seed.maxAltitudeM,
      acclimatizedAltM,
      sacGrade: seed.sacGrade,
      maxSacGrade: input.group.maxSacGrade,
    });
    for (const v of vetoes) allVetoes.add(v);

    const planB = buildDayPlanB({
      dayIndex,
      stageTitle: seed.name,
      stageCoord: { lat: seed.lat, lon: seed.lon, label: seed.name },
      weather,
      escapeAnchors: input.groundTruth.escapeAnchors,
      refuges: openRefuges,
      isOutdoor,
      rehabPainHigh: input.physiology.rehabPainHigh,
    });

    const prevEndCoord = i > 0 ? outDays[i - 1].state.endCoord : null;
    const startCoord =
      seed.startLat != null && seed.startLon != null
        ? { lat: seed.startLat, lon: seed.startLon, label: prevEndCoord?.label ?? input.intent.origin }
        : prevEndCoord ?? { lat: seed.lat, lon: seed.lon, label: input.intent.origin };

    const conformalEta = computeConformalEtaWindow({
      startTimeMin: approachStartMin,
      estimatedDurationMin: estDurationMin,
      sunsetTimeMin: weather.sunsetMin,
      sunsetSafetyMarginMin: contract.sunsetSafetyMarginMin,
      sessionCount: input.physiology.sessionCount,
      hasHeartRate: input.physiology.source === 'explorer_v2',
      routeType:
        seed.maxAltitudeM >= 2200
          ? 'alpine'
          : isOutdoor
            ? 'mountain'
            : 'flat',
      recentEtaMaeRatio: input.learningState.recentEtaMaeRatio,
    });

    const state: DayCoupledState = {
      dayIndex,
      dateIso,
      startCoord,
      endCoord: { lat: seed.lat, lon: seed.lon, label: seed.name },
      startTimeMin: approachStartMin,
      arrivalTimeMin,
      etaP10Min: conformalEta.etaP10Min,
      etaP90Min: conformalEta.etaP90Min,
      turnaroundTimeMin: conformalEta.turnaroundTimeMin,
      sunsetTimeMin: weather.sunsetMin,
      availableWindowMin,
      estimatedDurationMin: estDurationMin,
      distanceKm: distKm,
      elevationGainM: dplusM,
      elevationLossM: dminusM,
      maxAltitudeM: seed.maxAltitudeM,
      sleepAltitudeM: sleepAltM,
      fatigueMetabolic: fat.fatigueMetabolic,
      fatigueEccentric: fat.fatigueEccentric,
      fatigueTotal: fat.fatigueTotal,
      acclimatizedAltM,
      packWeightKg,
      hydrationLiters,
      waterResupplyOk,
      sleepRecoveryFactor,
      dayCostEur,
      remainingBudgetEur: remainingBudget,
      fitScore,
      planB,
    };

    outDays.push({
      day: dayIndex,
      date: dateIso,
      title: seed.name,
      from: isFirst ? input.intent.origin : outDays[i - 1]?.title ?? null,
      to: seed.name,
      lat: seed.lat,
      lon: seed.lon,
      distanceKm: distKm,
      elevationGainM: dplusM,
      move:
        contract.family === 'cycling_bikepacking'
          ? 'Vélo'
          : contract.family === 'roadtrip_vanlife'
            ? 'Route'
            : contract.family === 'city_multimodal'
              ? 'Marche & transports'
              : 'Marche',
      stayName: isLast ? null : stayName ?? `Hébergement — ${seed.name}`,
      stayKind,
      stayPriceEur: isLast ? null : stayPriceEur,
      notes: seed.description
        ? `${seed.description}`
        : `Étape vers ${seed.name} · Sac ${packWeightKg} kg · Eau ${hydrationLiters} L`,
      state,
      fitScore,
    });

    stayKinds.push(stayKind);
    prevMet = fat.fatigueMetabolic;
    prevEcc = fat.fatigueEccentric;
    prevEccLoad = fat.todayEccentricLoad;
    cumEccentricLoad += fat.todayEccentricLoad;
    if (sleepAltM > acclimatizedAltM) {
      acclimatizedAltM = Math.min(sleepAltM, acclimatizedAltM + 450);
    }
  }

  return {
    days: outDays,
    stayKinds,
    tradeoffs: Array.from(new Set(tradeoffs)),
    vetoes: Array.from(allVetoes),
  };
}

/**
 * Solveur principal Compas Brain V6 (0 € strict, déterministe, anytime, lexicographique).
 * Produit 3 variantes distinctes, choisit la meilleure via LinUCB et certifie les 7 invariants.
 */
export function solveMultiDayItinerary(input: UnifiedBrainInput): VerifiedMultiDayPlan {
  const t0 = performance.now();
  const contract = resolveActivityContract(input.intent.activity, input.intent.nights);

  // Abstention honnête immédiate si domaine technique non validé (ex. alpinisme glaciaire sans topo)
  if (input.technicalDomainFlag === 'glacier_alpinism') {
    return {
      lifecycleState: 'ABSTAINED',
      solverVersion: BRAIN_SOLVER_VERSION,
      solveTimeMs: Number((performance.now() - t0).toFixed(2)),
      abstained: true,
      abstentionReason:
        'Domaine alpinisme glaciaire/technique non validé sans topo crevasses & encadrement guide certifié.',
      activeVetoes: ['unsupported_technical_domain'],
      days: [],
      variants: [],
      invariants: {
        allPassed: false,
        hardPassed: false,
        checks: [],
      },
      tradeoffs: [
        'Abstention sécurité : choisissez une randonnée alpine balisée (≤ T4) ou un itinéraire encadré.',
      ],
      copilotBriefing: {
        mode: 'deterministic_fallback',
        model: null,
        summary:
          'Compas refuse par sécurité de générer un itinéraire glaciaire technique sans données topo validées.',
        dailyNotes: [],
        sanitizedForContributor: true,
      },
      contextVector: new Array<number>(LINUCB_DIM).fill(0),
    };
  }

  const roles: Array<{ role: RouteVariantRole; label: string }> = [
    { role: 'recommended', label: 'Équilibré (Recommandé)' },
    { role: 'safer_sheltered', label: 'Abrité & Sécurisé' },
    { role: 'gentler_comfort', label: 'Doux & Récupération' },
  ];

  // Évaluation des 3 variantes distinctes (ALNS + LinUCB)
  const candidates = roles.map(({ role, label }) => {
    let sim = simulateCoupledSchedule({
      input,
      contract,
      stages: input.groundTruth.candidateStages,
      role,
    });
    let inv = verifySevenInvariants({
      input,
      contract,
      dayStates: sim.days.map((d) => d.state),
      stayKinds: sim.stayKinds,
    });

    // Raccourcir une étape ne vérifie pas soudain un chemin de repli.
    const needsOtherRepair = () =>
      inv.checks.some((check) => check.severity === 'hard' && !check.passed && check.id !== 'plan_b_availability');
    for (let iter = 0; iter < 2 && needsOtherRepair(); iter++) {
      sim = simulateCoupledSchedule({
        input,
        contract,
        stages: input.groundTruth.candidateStages,
        role,
        loadScaleOverride: iter === 0 ? 0.72 : 0.55,
      });
      inv = verifySevenInvariants({
        input,
        contract,
        dayStates: sim.days.map((d) => d.state),
        stayKinds: sim.stayKinds,
      });
    }

    const dayStates = sim.days.map((d) => d.state);
    const contextVector = buildPlanContextVector({
      days: dayStates,
      stayKinds: sim.stayKinds,
      contract,
      input,
      role,
    });
    const linucbScore = scoreVariantLinUcb(input.learningState, contextVector);

    const summary: RouteVariantSummary = {
      role,
      label,
      totalKm: Number(dayStates.reduce((s, d) => s + d.distanceKm, 0).toFixed(1)),
      totalDplusM: dayStates.reduce((s, d) => s + d.elevationGainM, 0),
      estimatedBudgetEur: Math.round(dayStates.reduce((s, d) => s + d.dayCostEur, 0)),
      maxFatigue: Number(dayStates.reduce((m, d) => Math.max(m, d.fatigueTotal), 0).toFixed(2)),
      linucbScore,
      contextVector,
    };

    return { role, sim, inv, summary };
  });

  // Priorité lexicographique : hardPassed > moins de vetos > meilleur score LinUCB
  candidates.sort((a, b) => {
    if (a.inv.hardPassed !== b.inv.hardPassed) return a.inv.hardPassed ? -1 : 1;
    if (a.sim.vetoes.length !== b.sim.vetoes.length) return a.sim.vetoes.length - b.sim.vetoes.length;
    return b.summary.linucbScore - a.summary.linucbScore;
  });

  const winner = candidates[0];
  const solveTimeMs = Number((performance.now() - t0).toFixed(2));
  const dailyNotes = winner.sim.days.map(
    (d) =>
      `J${d.day} (${d.title}) : ${d.distanceKm} km · D+${d.elevationGainM} m · Sac ${d.state.packWeightKg} kg · Plan B : ${d.state.planB.label}.`
  );

  const impossibleWindow = winner.sim.vetoes.includes('impossible_door_to_door_window');

  return {
    lifecycleState: impossibleWindow
      ? 'ABSTAINED'
      : winner.inv.hardPassed
        ? 'VERIFIED'
        : 'DRAFT',
    solverVersion: BRAIN_SOLVER_VERSION,
    solveTimeMs,
    abstained: impossibleWindow,
    abstentionReason: impossibleWindow
      ? 'Fenêtre porte-à-porte négative ou insuffisante (< 45 min) : avancer le départ ou ajouter une nuit d’approche.'
      : null,
    activeVetoes: winner.sim.vetoes,
    days: winner.sim.days,
    variants: candidates.map((c) => c.summary),
    invariants: winner.inv,
    tradeoffs: winner.sim.tradeoffs,
    copilotBriefing: {
      mode: 'deterministic_fallback',
      model: null,
      summary:
        contract.requiresPlanB
          ? ['Brouillon : aucun itinéraire de repli vérifié.', ...winner.sim.tradeoffs.slice(0, 2)].join(' ')
          : winner.sim.tradeoffs.length > 0
            ? winner.sim.tradeoffs.slice(0, 3).join(' ')
            : `Plan indicatif sur ${winner.sim.days.length} jours (${winner.summary.totalKm} km, D+${winner.summary.totalDplusM} m).`,
      dailyNotes,
      sanitizedForContributor: true,
    },
    contextVector: winner.summary.contextVector,
  };
}
