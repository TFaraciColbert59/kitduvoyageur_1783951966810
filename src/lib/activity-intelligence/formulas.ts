/**
 * Moteurs scientifiques & algorithmiques purs (0 €, déterministes, offline-first)
 * propulsant l'intelligence métier des 88 activités LKDV.
 */

export type SafetySignalStatus = 'optimal_green' | 'caution_amber' | 'veto_red';

export interface SurfConditionResult {
  energyKj: number;
  solidStars: number; // 0..5 étoiles pleines (qualité réelle surfable)
  fadedStars: number; // 0..5 étoiles grisées (potentiel houle dégradé par le vent)
  windQualityLabel: 'Glassy' | 'Offshore Propre' | 'Cross-shore' | 'Onshore Dégradé';
  iribarrenXi: number;
  breakerType: 'Déferlante douce (Spilling)' | 'Creuse / Tube (Plunging)' | 'Slab violent (Collapsing)';
  wetsuitLabel: string;
  waxLabel: string;
  recommendedGearId: string;
}

/**
 * Calcule l'énergie de houle en kilojoules (échelle MSW/Surf-Forecast), les étoiles
 * pleines vs grisées par le vent, le nombre d'Iribarren et le duo néoprène/wax.
 *
 * @param swellHeightM Hauteur significative Hs (m)
 * @param swellPeriodS Période de pic Tp (s)
 * @param windKmh Vent à 10 m (km/h)
 * @param windRelativeToShoreDeg 180 = pur offshore (terre -> mer), 90 = cross, 0 = pur onshore
 * @param waterTempC Température de l'eau (°C)
 * @param beachSlopeTan Pente moyenne du banc/récif (défaut 0.05 = 1:20 beachbreak)
 */
export function computeSurfEnergyAndStars(params: {
  swellHeightM: number;
  swellPeriodS: number;
  windKmh: number;
  windRelativeToShoreDeg?: number;
  waterTempC?: number;
  beachSlopeTan?: number;
}): SurfConditionResult {
  const hs = Math.max(0.1, params.swellHeightM);
  const tp = Math.max(3, params.swellPeriodS);
  const windKmh = Math.max(0, params.windKmh);
  const relDeg = Math.max(0, Math.min(180, Math.abs(params.windRelativeToShoreDeg ?? 150)));
  const waterC = params.waterTempC ?? 16;
  const slope = Math.max(0.01, params.beachSlopeTan ?? 0.05);

  // Énergie spécifique E_kJ ≈ 4.903 * Hs^2 * Tp (ex: 2.0m @ 14s => ~275 kJ)
  const energyKj = Math.round(4.903 * hs * hs * tp);

  let potentialStars = 1;
  if (hs < 0.45 || energyKj < 35) potentialStars = 1;
  else if (energyKj < 95) potentialStars = 2;
  else if (energyKj < 190) potentialStars = 3;
  else if (energyKj < 380) potentialStars = 4;
  else potentialStars = 5;

  let windPenalty = 0;
  let windQualityLabel: SurfConditionResult['windQualityLabel'] = 'Offshore Propre';

  if (windKmh <= 9) {
    windQualityLabel = 'Glassy';
    windPenalty = 0;
  } else if (relDeg >= 135) {
    windQualityLabel = 'Offshore Propre';
    windPenalty = windKmh > 38 ? 1 : 0;
  } else if (relDeg >= 70) {
    windQualityLabel = 'Cross-shore';
    windPenalty = windKmh >= 28 ? 2 : windKmh >= 16 ? 1 : 0;
  } else {
    windQualityLabel = 'Onshore Dégradé';
    windPenalty = windKmh >= 26 ? 3 : windKmh >= 14 ? 2 : 1;
  }

  const solidStars = Math.max(0, Math.min(5, potentialStars - windPenalty));
  const fadedStars = Math.max(0, potentialStars - solidStars);

  // Nombre d'Iribarren ξ0 = tan(β) / sqrt(Hs / L0) avec L0 = g * Tp^2 / (2π) ≈ 1.56 * Tp^2
  const deepWaveLengthM = 1.5613 * tp * tp;
  const iribarrenXi = Number((slope / Math.sqrt(hs / deepWaveLengthM)).toFixed(2));
  const breakerType: SurfConditionResult['breakerType'] =
    iribarrenXi < 0.5
      ? 'Déferlante douce (Spilling)'
      : iribarrenXi <= 2.3
        ? 'Creuse / Tube (Plunging)'
        : 'Slab violent (Collapsing)';

  let wetsuitLabel = 'Intégrale 3/2 mm';
  let waxLabel = 'Wax Cool (14–19 °C)';
  let recommendedGearId = 'combinaison_neoprene';

  if (waterC >= 24) {
    wetsuitLabel = 'Boardshort & Lycra UV';
    waxLabel = 'Wax Tropical (> 24 °C)';
    recommendedGearId = 'lycra_rashguard_uv';
  } else if (waterC >= 20) {
    wetsuitLabel = 'Shorty / Spring 2 mm';
    waxLabel = 'Wax Warm (19–24 °C)';
  } else if (waterC >= 16) {
    wetsuitLabel = 'Intégrale 3/2 mm cousue-collée';
    waxLabel = 'Wax Cool (14–19 °C)';
  } else if (waterC >= 12) {
    wetsuitLabel = 'Intégrale 4/3 mm + chaussons 3 mm';
    waxLabel = 'Wax Cold (10–15 °C)';
  } else if (waterC >= 8) {
    wetsuitLabel = '5/4 mm cagoule + chaussons & gants';
    waxLabel = 'Wax Cold + Basecoat';
  } else {
    wetsuitLabel = '6/5 mm cagoule intégrée + gants 5 mm';
    waxLabel = 'Wax Ice / X-Cold (< 9 °C)';
  }

  return {
    energyKj,
    solidStars,
    fadedStars,
    windQualityLabel,
    iribarrenXi,
    breakerType,
    wetsuitLabel,
    waxLabel,
    recommendedGearId,
  };
}

export interface WindGliderSizingResult {
  kiteSizeM2: number;
  wingSizeM2: number;
  windsurfSailM2: number;
  gustSpreadKnots: number;
  status: SafetySignalStatus;
  warningFr: string | null;
}

/** Dimensionnement d'aile Kite / Wing / Windsurf (gabarit réf. 75 kg, modulable) & véto vent offshore/rafales. */
export function computeWindFoilKiteSizing(params: {
  windKnots: number;
  gustKnots?: number;
  riderWeightKg?: number;
  isOffshoreWind?: boolean;
}): WindGliderSizingResult {
  const wind = Math.max(1, params.windKnots);
  const gust = Math.max(wind, params.gustKnots ?? wind);
  const weightRatio = Math.max(0.65, Math.min(1.45, (params.riderWeightKg ?? 75) / 75));
  const spread = Math.round(gust - wind);

  const rawKite = (180 / Math.max(10, wind)) * weightRatio;
  const kiteSizeM2 = Math.max(4, Math.min(17, Math.round(rawKite)));

  const rawWing = (82 / Math.max(10, wind)) * weightRatio;
  const wingSizeM2 = Number(Math.max(2.5, Math.min(7.0, Math.round(rawWing * 2) / 2)).toFixed(1));

  const rawSail = (92 / Math.max(10, wind)) * weightRatio;
  const windsurfSailM2 = Number(Math.max(3.2, Math.min(8.5, Math.round(rawSail * 10) / 10)).toFixed(1));

  if (params.isOffshoreWind) {
    return {
      kiteSizeM2,
      wingSizeM2,
      windsurfSailM2,
      gustSpreadKnots: spread,
      status: 'veto_red',
      warningFr: 'Vent de terre (Offshore) : dérive vers le large en cas de casse — navigation déconseillée sans bateau sécu.',
    };
  }

  if (gust >= 38 || spread >= 14) {
    return {
      kiteSizeM2,
      wingSizeM2,
      windsurfSailM2,
      gustSpreadKnots: spread,
      status: 'caution_amber',
      warningFr: ` Train de grains / rafales +${spread} nds (max ${Math.round(gust)} nds) : sous-toiler et vérifier le largueur.`,
    };
  }

  return {
    kiteSizeM2,
    wingSizeM2,
    windsurfSailM2,
    gustSpreadKnots: spread,
    status: 'optimal_green',
    warningFr: null,
  };
}

/** Longueur officielle World Athletics d'un tour de piste 400 m selon le couloir (1 à 8, largeur 1,22 m). */
export function computeTrackLaneDistanceM(laneNumber: number): number {
  const lane = Math.max(1, Math.min(9, Math.round(laneNumber)));
  if (lane === 1) return 400;
  return Number((400 + 2 * Math.PI * ((lane - 1) * 1.22 - 0.1)).toFixed(2));
}

export interface CanineHeatSafetyResult {
  status: SafetySignalStatus;
  headlineFr: string;
  detailFr: string;
  maxRecommendedKm: number;
}

/** Seuils thermiques vétérinaires IFSS / FFST pour Canicross, Cani-trail et Cani-rando. */
export function evaluateCanineHeatSafety(params: {
  tempC: number;
  humidityPct?: number;
  directSunOnAsphalt?: boolean;
}): CanineHeatSafetyResult {
  const t = params.tempC;
  const rh = params.humidityPct ?? 55;
  const thermoIndex = t + (rh > 70 ? (rh - 70) * 0.12 : 0) + (params.directSunOnAsphalt ? 3.5 : 0);

  if (t >= 22 || thermoIndex >= 23.5) {
    return {
      status: 'veto_red',
      headlineFr: 'Véto thermique canin (≥ 22 °C IFSS)',
      detailFr: 'Risque vital de coup de chaleur et brûlure des coussinets : pas de traction canine, report à l’aube fraîche.',
      maxRecommendedKm: 0,
    };
  }
  if (t >= 16 || thermoIndex >= 17.5) {
    return {
      status: 'caution_amber',
      headlineFr: 'Vigilance chaleur binôme chien (16–21 °C)',
      detailFr: 'Réduire l’allure, privilégier sous-bois et ruisseaux, mouiller le poitrail (jamais d’eau glacée brutale) toutes les 20 min.',
      maxRecommendedKm: 7,
    };
  }
  return {
    status: 'optimal_green',
    headlineFr: 'Fenêtre fraîche idéale traction canine (< 16 °C)',
    detailFr: 'Thermorégulation canine optimale ; contrôler les coussinets sur terrain abrasif.',
    maxRecommendedKm: 22,
  };
}

export type RockLithology = 'sandstone_fontainebleau' | 'limestone' | 'granite' | 'gneiss';

export interface RockDryingResult {
  status: SafetySignalStatus;
  readyToClimb: boolean;
  headlineFr: string;
  detailFr: string;
}

/** Évalue la praticabilité et le risque de casse de prises selon la roche (grès poreux vs calcaire/granit). */
export function evaluateRockDryingReadiness(params: {
  lithology: RockLithology;
  precipLast24hMm: number;
  precipLast72hMm?: number;
  humidityPct?: number;
  windKmh?: number;
}): RockDryingResult {
  const p24 = Math.max(0, params.precipLast24hMm);
  const p72 = Math.max(p24, params.precipLast72hMm ?? p24);
  const rh = params.humidityPct ?? 60;
  const wind = params.windKmh ?? 10;

  if (params.lithology === 'sandstone_fontainebleau') {
    if (p24 > 0.5 || (p72 > 4 && rh > 75)) {
      return {
        status: 'veto_red',
        readyToClimb: false,
        headlineFr: 'Grès humide : risque majeur d’arrachement de prises (-75 % résistance)',
        detailFr: 'Éthique Bleau / Annot : ne jamais grimper ni brosser un grès humide ; attendre 24 à 72 h de vent sec.',
      };
    }
    if (p72 > 1.5 && wind < 12) {
      return {
        status: 'caution_amber',
        readyToClimb: true,
        headlineFr: 'Séchage partiel du grès',
        detailFr: 'Privilégier les dalles exposées au soleil et au vent ; tester l’humidité au pied du bloc.',
      };
    }
  }

  if (params.lithology === 'limestone' && (p24 > 8 || p72 > 22)) {
    return {
      status: 'caution_amber',
      readyToClimb: true,
      headlineFr: 'Résurgences calcaires possibles sur colonnettes',
      detailFr: 'Les faces raides à concrétions suintent 24–48 h après forte pluie ; viser les dalles compactes ventées.',
    };
  }

  if (p24 > 3) {
    return {
      status: 'caution_amber',
      readyToClimb: false,
      headlineFr: 'Rocher mouillé (pluie < 24 h)',
      detailFr: params.lithology === 'granite'
        ? 'Le granit sèche vite (1 à 3 h au soleil/vent) : surveiller les fissures herbeuses.'
        : 'Attendre une fenêtre d’ensoleillement avant d’engager.',
    };
  }

  return {
    status: 'optimal_green',
    readyToClimb: true,
    headlineFr: 'Collante optimale · Rocher sec',
    detailFr: rh < 55 ? 'Hygrométrie basse : adhérence maximale des gommes et de la magnésie.' : 'Conditions saines de grimpe.',
  };
}

export interface ScubaNitroxResult {
  modMeters: number;
  rmvLitersPerMin: number;
  noFlyHoursRequired: 18 | 24;
  maxSafeRoadPassAltitudeM: number;
}

/** Calcul MOD Nitrox (pO2 max 1,4 bar par défaut), consommation RMV/SAC et délai DAN No-Fly / Cols > 1000 m. */
export function computeScubaNitroxAndNoFly(params: {
  fo2Fraction: number; // ex. 0.32 pour EAN32, 0.21 pour Air
  maxPo2Bar?: number;
  tankVolumeLiters?: number;
  pressureUsedBar?: number;
  diveMinutes?: number;
  avgDepthM?: number;
  repetitiveDive?: boolean;
}): ScubaNitroxResult {
  const fo2 = Math.max(0.21, Math.min(1.0, params.fo2Fraction));
  const po2 = Math.max(1.1, Math.min(1.6, params.maxPo2Bar ?? 1.4));
  const modMeters = Number((10 * (po2 / fo2 - 1)).toFixed(1));

  const tankL = params.tankVolumeLiters ?? 12;
  const usedBar = params.pressureUsedBar ?? 130;
  const mins = Math.max(5, params.diveMinutes ?? 45);
  const avgDepth = Math.max(1, params.avgDepthM ?? 15);
  const ambientAtm = 1 + avgDepth / 10;
  const rmvLitersPerMin = Number(((tankL * usedBar) / (mins * ambientAtm)).toFixed(1));

  return {
    modMeters,
    rmvLitersPerMin,
    noFlyHoursRequired: params.repetitiveDive === false ? 18 : 24,
    maxSafeRoadPassAltitudeM: 1000,
  };
}

export interface ColdWaterSafetyResult {
  status: SafetySignalStatus;
  maxUnacclimatizedMinutes: number;
  afterdropWatchMinutes: number;
  headlineFr: string;
}

/** Règle IISA eau froide / glacée (< 15 °C) et compte à rebours Afterdrop post-sortie (30 min). */
export function evaluateColdWaterImmersion(waterTempC: number): ColdWaterSafetyResult {
  const w = waterTempC;
  if (w < 5) {
    return {
      status: 'veto_red',
      maxUnacclimatizedMinutes: Math.max(2, Math.round(Math.max(1, w))),
      afterdropWatchMinutes: 35,
      headlineFr: `Eau glacée (${w.toFixed(1)} °C) : règle 1 min/°C stricte, binôme rivage + veille Afterdrop 35 min`,
    };
  }
  if (w < 12) {
    return {
      status: 'caution_amber',
      maxUnacclimatizedMinutes: Math.round(w * 1.5),
      afterdropWatchMinutes: 30,
      headlineFr: `Eau froide (${w.toFixed(1)} °C) : choc thermique initial 90 s + veille réchauffement progressif 30 min`,
    };
  }
  return {
    status: 'optimal_green',
    maxUnacclimatizedMinutes: 60,
    afterdropWatchMinutes: 0,
    headlineFr: `Eau tempérée (${w.toFixed(1)} °C) : nage eau libre avec bouée haute visibilité`,
  };
}

export interface AvalancheMunterResult {
  status: SafetySignalStatus;
  maxRecommendedSlopeDeg: number;
  refreezeQualityFr: string;
  headlineFr: string;
}

/** Méthode de réduction élémentaire Munter (BERA 1..5 vs pente) + regel nocturne radiatif printanier. */
export function evaluateAvalancheAndRadiativeRefreeze(params: {
  beraLevel: 1 | 2 | 3 | 4 | 5;
  plannedMaxSlopeDeg: number;
  nightTempC?: number;
  nightCloudCoverPct?: number;
}): AvalancheMunterResult {
  const maxSlopeByBera: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 45,
    2: 39,
    3: 34,
    4: 29,
    5: 0,
  };
  const limit = maxSlopeByBera[params.beraLevel];
  const clearSky = (params.nightCloudCoverPct ?? 40) <= 30;
  const coldNight = (params.nightTempC ?? -2) <= 0;
  const refreezeQualityFr =
    clearSky && coldNight
      ? 'Bon regel radiatif nocturne (moquette 08h30–11h00)'
      : 'Regel médiocre (couverture nuageuse / isotherme haut — attention coulées humides dès 10h)';

  if (params.beraLevel >= 4 || params.plannedMaxSlopeDeg > limit) {
    return {
      status: 'veto_red',
      maxRecommendedSlopeDeg: limit,
      refreezeQualityFr,
      headlineFr: `BERA ${params.beraLevel}/5 : pente prévue (${params.plannedMaxSlopeDeg}°) au-delà du plafond Munter (${limit}°)`,
    };
  }
  if (params.beraLevel === 3) {
    return {
      status: 'caution_amber',
      maxRecommendedSlopeDeg: limit,
      refreezeQualityFr,
      headlineFr: 'BERA 3/5 Marqué : éviter strictement les pentes ≥ 35° et les plaques à vent sous les crêtes',
    };
  }
  return {
    status: 'optimal_green',
    maxRecommendedSlopeDeg: limit,
    refreezeQualityFr,
    headlineFr: `BERA ${params.beraLevel}/5 : conditions favorables avec trilogie DVA/Pelle/Sonde active`,
  };
}

export interface AstroNpfResult {
  maxShutterSeconds: number;
  dewRisk: boolean;
  darkSkyWindowQuality: SafetySignalStatus;
  headlineFr: string;
}

/** Règle NPF astrophoto (étoiles ponctuelles sans filé) + détection buée sur lentille frontale. */
export function computeAstroNpfAndDarkSky(params: {
  focalLengthMm: number;
  apertureF: number;
  pixelPitchUm?: number;
  cloudCoverPct?: number;
  moonIlluminationPct?: number;
  tempC?: number;
  dewPointC?: number;
}): AstroNpfResult {
  const f = Math.max(8, params.focalLengthMm);
  const n = Math.max(1.2, params.apertureF);
  const p = Math.max(2.4, params.pixelPitchUm ?? 5.9); // 5.9 µm = capteur 24 MP plein format
  const maxShutterSeconds = Number(((35 * n + 30 * p) / f).toFixed(1));

  const dewSpread = (params.tempC ?? 8) - (params.dewPointC ?? 4);
  const dewRisk = dewSpread <= 2.5;
  const clouds = params.cloudCoverPct ?? 15;
  const moon = params.moonIlluminationPct ?? 12;

  let darkSkyWindowQuality: SafetySignalStatus = 'optimal_green';
  let headlineFr = `Pose NPF max ${maxShutterSeconds} s · Ciel noir optimal`;

  if (clouds > 60) {
    darkSkyWindowQuality = 'veto_red';
    headlineFr = `Couverture nuageuse ${Math.round(clouds)} % — session Voie Lactée compromise`;
  } else if (moon > 45 || clouds > 25) {
    darkSkyWindowQuality = 'caution_amber';
    headlineFr = `Pose NPF ${maxShutterSeconds} s · Lune ${Math.round(moon)} % / Nuages ${Math.round(clouds)} %`;
  }

  return { maxShutterSeconds, dewRisk, darkSkyWindowQuality, headlineFr };
}

export interface MushroomFruitingResult {
  score100: number;
  status: SafetySignalStatus;
  headlineFr: string;
}

/** Indice de poussée mycologique par choc hydro-thermique (pluie J-6 à J-11 + douceur sans gel). */
export function computeMushroomFruitingScore(params: {
  rain6to11DaysAgoMm: number;
  minTempLast3DaysC: number;
  currentHumidityPct?: number;
}): MushroomFruitingResult {
  if (params.minTempLast3DaysC <= 1) {
    return {
      score100: 12,
      status: 'veto_red',
      headlineFr: 'Gel nocturne récent : poussée bloquée (hors espèces hivernales tardives)',
    };
  }
  const rainScore = Math.min(60, Math.round(params.rain6to11DaysAgoMm * 2.2));
  const tempBonus = params.minTempLast3DaysC >= 8 && params.minTempLast3DaysC <= 16 ? 25 : 12;
  const rhBonus = (params.currentHumidityPct ?? 75) >= 70 ? 15 : 5;
  const score100 = Math.max(5, Math.min(100, rainScore + tempBonus + rhBonus));

  return {
    score100,
    status: score100 >= 70 ? 'optimal_green' : score100 >= 40 ? 'caution_amber' : 'veto_red',
    headlineFr:
      score100 >= 70
        ? `Poussée probable élevée (${score100}/100) — fenêtre J+6..11 après pluie`
        : `Indice mycologique modéré (${score100}/100) — viser les versants nord humides`,
  };
}

export interface VanLevelingResult {
  isLevelEnough: boolean;
  frontLeftCm: number;
  frontRightCm: number;
  rearLeftCm: number;
  rearRightCm: number;
  instructionFr: string;
}

/**
 * Calculateur trigonométrique de cales de mise à niveau 4-roues pour Van / Fourgon / Camping-Car.
 * @param pitchDeg Tangage en degrés (+ = nez trop haut, - = nez trop bas)
 * @param rollDeg Roulis en degrés (+ = côté droit trop bas, - = côté gauche trop bas)
 */
export function computeVanFourWheelLeveling(params: {
  pitchDeg: number;
  rollDeg: number;
  wheelbaseCm?: number;
  trackWidthCm?: number;
}): VanLevelingResult {
  const wb = params.wheelbaseCm ?? 345; // Fourgon L2 standard (3,45 m)
  const tw = params.trackWidthCm ?? 172; // Voie moyenne (1,72 m)
  const pitchRad = (params.pitchDeg * Math.PI) / 180;
  const rollRad = (params.rollDeg * Math.PI) / 180;

  // Hauteur relative actuelle de chaque roue par rapport au centre
  const dzFront = (wb / 2) * Math.sin(pitchRad);
  const dzRear = -dzFront;
  const dzLeft = (tw / 2) * Math.sin(rollRad);
  const dzRight = -dzLeft;

  const currentHeights = {
    fl: dzFront + dzLeft,
    fr: dzFront + dzRight,
    rl: dzRear + dzLeft,
    rr: dzRear + dzRight,
  };

  const maxH = Math.max(currentHeights.fl, currentHeights.fr, currentHeights.rl, currentHeights.rr);
  const frontLeftCm = Math.round(Math.max(0, maxH - currentHeights.fl) * 10) / 10;
  const frontRightCm = Math.round(Math.max(0, maxH - currentHeights.fr) * 10) / 10;
  const rearLeftCm = Math.round(Math.max(0, maxH - currentHeights.rl) * 10) / 10;
  const rearRightCm = Math.round(Math.max(0, maxH - currentHeights.rr) * 10) / 10;

  const isLevelEnough = Math.abs(params.pitchDeg) <= 1.2 && Math.abs(params.rollDeg) <= 1.2;

  return {
    isLevelEnough,
    frontLeftCm,
    frontRightCm,
    rearLeftCm,
    rearRightCm,
    instructionFr: isLevelEnough
      ? 'Véhicule à plat (< 1,2°) — sommeil & frigo trimixte optimaux sans cales'
      : `Cales requises : AVG +${frontLeftCm} cm · AVD +${frontRightCm} cm · ARG +${rearLeftCm} cm · ARD +${rearRightCm} cm`,
  };
}

export interface RunningThermalReadinessResult {
  wbgtC: number;
  dewPointC: number;
  score100: number;
  solidStars: number;
  pacePenaltyPct: number;
  adjustedPaceSecPerKm: number;
  hydrationMlPerHour: number;
  carbsGPerHour: number;
  gripLabelFr: 'Sec & roulant' | 'Humide glissant' | 'Boue · Crampons 5 mm';
  status: SafetySignalStatus;
  headlineFr: string;
}

/**
 * Moteur thermophysiologique Course, Trail, Ultra, Skyrunning & Orientation (0 €, offline).
 * Combine WBGT (Stull/BOM), point de rosée, pénalité d'allure Daniels/Ely, hydratation et grip sol.
 */
export function computeRunningThermalAndPaceReadiness(params: {
  tempC: number;
  humidityPct?: number;
  windKmh?: number;
  aqiEu?: number;
  precipLast24hMm?: number;
  precipLast72hMm?: number;
  targetPaceSecPerKm?: number;
  discipline?: 'road' | 'trail' | 'ultra' | 'skyrunning' | 'orientation';
}): RunningThermalReadinessResult {
  const t = params.tempC;
  const rh = Math.max(10, Math.min(100, params.humidityPct ?? 58));
  const wind = Math.max(0, params.windKmh ?? 10);
  const aqi = Math.max(0, params.aqiEu ?? 22);
  const rain24 = Math.max(0, params.precipLast24hMm ?? 0);
  const rain72 = Math.max(0, params.precipLast72hMm ?? rain24);
  const basePace = Math.max(165, Math.min(600, params.targetPaceSecPerKm ?? 300)); // 5:00/km défaut

  // Pression de vapeur (hPa) et WBGT simplifié BOM
  const vaporPressureHpa = (rh / 100) * 6.105 * Math.exp((17.27 * t) / (237.7 + t));
  const wbgtC = Number((0.567 * t + 0.393 * vaporPressureHpa + 3.94).toFixed(1));

  // Point de rosée Magnus
  const gamma = Math.log(rh / 100) + (17.27 * t) / (237.7 + t);
  const dewPointC = Number(((237.7 * gamma) / (17.27 - gamma)).toFixed(1));

  // Pénalité d'allure Daniels/Ely (%) liée au stress thermique + vent de face
  let pacePenaltyPct = 0;
  if (wbgtC > 15) {
    pacePenaltyPct += (wbgtC - 15) * 0.55;
  }
  if (dewPointC > 16) {
    pacePenaltyPct += (dewPointC - 16) * 0.35;
  }
  if (wind > 20) {
    pacePenaltyPct += (wind - 20) * 0.08;
  }
  pacePenaltyPct = Number(Math.max(0, Math.min(14, pacePenaltyPct)).toFixed(1));
  const adjustedPaceSecPerKm = Math.round(basePace * (1 + pacePenaltyPct / 100));

  // Score RP / Conditions 0..100
  let score = 100;
  if (wbgtC > 23) score -= 35 + (wbgtC - 23) * 6;
  else if (wbgtC > 18) score -= (wbgtC - 18) * 5;
  else if (t < 3) score -= (3 - t) * 3;
  if (aqi > 60) score -= Math.min(40, (aqi - 60) * 0.8);
  if (wind > 22) score -= Math.min(20, (wind - 22) * 0.6);
  const score100 = Math.max(8, Math.min(100, Math.round(score)));
  const solidStars = Math.max(1, Math.min(5, Math.round(score100 / 20)));

  // Hydratation & glucides selon discipline + WBGT
  const baseHydration =
    params.discipline === 'ultra'
      ? 650
      : params.discipline === 'trail' || params.discipline === 'skyrunning'
        ? 580
        : 500;
  const hydrationMlPerHour = Math.min(
    1050,
    Math.round((baseHydration + Math.max(0, wbgtC - 14) * 28) / 25) * 25,
  );
  const carbsGPerHour =
    params.discipline === 'ultra'
      ? 75
      : params.discipline === 'trail'
        ? 60
        : params.discipline === 'skyrunning'
          ? 55
          : params.discipline === 'orientation'
            ? 45
            : 40;

  const gripLabelFr: RunningThermalReadinessResult['gripLabelFr'] =
    rain72 >= 18 || rain24 >= 8
      ? 'Boue · Crampons 5 mm'
      : rain72 >= 4 || rain24 >= 1.5
        ? 'Humide glissant'
        : 'Sec & roulant';

  const status: SafetySignalStatus =
    wbgtC >= 28 || aqi >= 100
      ? 'veto_red'
      : wbgtC >= 22 || aqi >= 65 || wind >= 40
        ? 'caution_amber'
        : 'optimal_green';

  const headlineFr =
    status === 'veto_red'
      ? `Drapeau Noir · WBGT ${wbgtC} °C — risque coup de chaleur`
      : status === 'caution_amber'
        ? `WBGT ${wbgtC} °C · Allure +${pacePenaltyPct}% · ${hydrationMlPerHour} mL/h`
        : `Fenêtre optimale · WBGT ${wbgtC} °C · Rosée ${dewPointC} °C`;

  return {
    wbgtC,
    dewPointC,
    score100,
    solidStars,
    pacePenaltyPct,
    adjustedPaceSecPerKm,
    hydrationMlPerHour,
    carbsGPerHour,
    gripLabelFr,
    status,
    headlineFr,
  };
}

export interface CyclingAeroPressureResult {
  frontBar: number;
  rearBar: number;
  frontPsi: number;
  rearPsi: number;
  hooklessCapped: boolean;
  aeroPenaltyWatts: number;
  windRelativeLabelFr: 'Vent favorable' | 'Bordure latérale' | 'Vent de face';
  crosswindRimAlert: boolean;
  mudClogAlert: boolean;
  ebikeRangeFactorPct: number;
  status: SafetySignalStatus;
  headlineFr: string;
}

/**
 * Moteur physique Cyclisme, Gravel, VTT, Bikepacking, VAE & Mobilité (0 €, offline).
 * Calcule les pressions Tubeless/Chambre AV/AR (modèle impédance + plafond Hookless 5,0 bar),
 * la pénalité aéro du vent en Watts, l'alerte jantes hautes et la perte batterie grand froid.
 */
export function computeCyclingAeroAndTirePressure(params: {
  discipline:
    | 'road'
    | 'gravel'
    | 'mtb_xc'
    | 'mtb_enduro'
    | 'bikepacking'
    | 'commute'
    | 'ebike'
    | 'emtb'
    | 'handbike'
    | 'skate';
  systemWeightKg?: number;
  tireWidthMm?: number;
  windKmh?: number;
  windGustKmh?: number;
  windAngleDeg?: number; // 0 = face, 90 = travers (bordure), 180 = dos
  tempC?: number;
  precipLast24hMm?: number;
  hooklessRim?: boolean;
}): CyclingAeroPressureResult {
  const defaultWidthByDiscipline: Record<typeof params.discipline, number> = {
    road: 28,
    gravel: 42,
    mtb_xc: 58,
    mtb_enduro: 62,
    bikepacking: 40,
    commute: 35,
    ebike: 45,
    emtb: 64,
    handbike: 25,
    skate: 70,
  };
  const defaultWeightByDiscipline: Record<typeof params.discipline, number> = {
    road: 80,
    gravel: 84,
    mtb_xc: 85,
    mtb_enduro: 89,
    bikepacking: 98,
    commute: 86,
    ebike: 96,
    emtb: 102,
    handbike: 88,
    skate: 76,
  };

  const weightKg = Math.max(45, Math.min(150, params.systemWeightKg ?? defaultWeightByDiscipline[params.discipline]));
  const widthMm = Math.max(23, Math.min(76, params.tireWidthMm ?? defaultWidthByDiscipline[params.discipline]));
  const windKmh = Math.max(0, params.windKmh ?? 12);
  const gustKmh = Math.max(windKmh, params.windGustKmh ?? windKmh * 1.35);
  const windAngle = Math.max(0, Math.min(180, params.windAngleDeg ?? 45));
  const tempC = params.tempC ?? 15;
  const rain24 = Math.max(0, params.precipLast24hMm ?? 0);

  // Impédance SILCA/SRAM calibrée : P_base(bar) ~ k * (weight / 80) * (28 / width)^1.42
  const wetReduction = rain24 >= 2 ? 0.25 : 0;
  const rawRear = 5.15 * (weightKg / 80) * Math.pow(28 / widthMm, 1.42) - wetReduction;
  const rawFront = rawRear * 0.92;

  const isHookless = params.hooklessRim ?? (params.discipline === 'road' || params.discipline === 'gravel');
  const maxAllowed = isHookless ? 5.0 : 7.5;
  const minAllowed = params.discipline === 'mtb_enduro' || params.discipline === 'emtb' ? 1.3 : 1.5;

  const rearBar = Number(Math.max(minAllowed, Math.min(maxAllowed, rawRear)).toFixed(2));
  const frontBar = Number(Math.max(minAllowed - 0.1, Math.min(maxAllowed, rawFront)).toFixed(2));
  const hooklessCapped = isHookless && rawRear > 5.0;

  const frontPsi = Math.round(frontBar * 14.5038);
  const rearPsi = Math.round(rearBar * 14.5038);

  // Puissance aéro supplémentaire due au vent relatif à vitesse de croisière (28 km/h route, 22 gravel, 18 VTT)
  const cruiseMs =
    params.discipline === 'road' ? 8.3 : params.discipline === 'gravel' || params.discipline === 'ebike' ? 6.4 : 5.3;
  const headwindMs = (windKmh / 3.6) * Math.cos((windAngle * Math.PI) / 180);
  const cda = params.discipline === 'road' ? 0.31 : params.discipline === 'handbike' ? 0.27 : 0.42;
  const vAir = Math.max(0, cruiseMs + headwindMs);
  const aeroPenaltyWatts = Math.round(0.5 * 1.225 * cda * (vAir * vAir * cruiseMs - cruiseMs * cruiseMs * cruiseMs));

  const windRelativeLabelFr: CyclingAeroPressureResult['windRelativeLabelFr'] =
    windAngle >= 130 ? 'Vent favorable' : windAngle >= 55 ? 'Bordure latérale' : 'Vent de face';

  const crosswindRimAlert = gustKmh >= 42 && (params.discipline === 'road' || params.discipline === 'bikepacking');
  const mudClogAlert = rain24 >= 12 && (params.discipline === 'gravel' || params.discipline === 'mtb_xc' || params.discipline === 'mtb_enduro');

  // Dégradation batterie Li-Ion par froid (VAE / VTTAE)
  const ebikeRangeFactorPct = tempC <= 0 ? 74 : tempC <= 6 ? 84 : tempC <= 12 ? 93 : 100;

  const status: SafetySignalStatus =
    gustKmh >= 58 || (params.discipline === 'skate' && rain24 >= 2)
      ? 'veto_red'
      : crosswindRimAlert || mudClogAlert || gustKmh >= 40
        ? 'caution_amber'
        : 'optimal_green';

  const headlineFr =
    params.discipline === 'skate'
      ? rain24 >= 2
        ? 'Bitume mouillé · Risque glissade uréthane & roulements'
        : `Bitume sec · Vent ${Math.round(windKmh)} km/h`
      : `${frontBar.toFixed(1)}/${rearBar.toFixed(1)} bar · ${windRelativeLabelFr} (${aeroPenaltyWatts >= 0 ? `+${aeroPenaltyWatts}` : aeroPenaltyWatts} W)`;

  return {
    frontBar,
    rearBar,
    frontPsi,
    rearPsi,
    hooklessCapped,
    aeroPenaltyWatts,
    windRelativeLabelFr,
    crosswindRimAlert,
    mudClogAlert,
    ebikeRangeFactorPct,
    status,
    headlineFr,
  };
}

export interface SnowWinterReadinessResult {
  windChillC: number;
  isotherm0m: number;
  waxNameFr: string;
  waxRangeFr: string;
  waxColorHex: string;
  goggleCategoryFr: string;
  springCornWindowFr: string;
  frostbiteAlert: boolean;
  status: SafetySignalStatus;
}

/**
 * Moteur nivologique & grand froid pour les 8 disciplines Neige (0 €, offline).
 * Calcule Wind Chill réel, isotherme 0 °C, fartage selon °C neige, écran masque et fenêtre Moquette.
 */
export function computeSnowpackAndWinterReadiness(params: {
  tempC: number;
  windKmh?: number;
  cloudCoverPct?: number;
  baseAltitudeM?: number;
  beraLevel?: 1 | 2 | 3 | 4 | 5;
}): SnowWinterReadinessResult {
  const t = params.tempC;
  const v = Math.max(0, params.windKmh ?? 14);
  const clouds = Math.max(0, Math.min(100, params.cloudCoverPct ?? 35));
  const baseAlt = params.baseAltitudeM ?? 1650;

  // Formule Environnement Canada Wind Chill
  const windChillC =
    t <= 10 && v >= 4.8
      ? Number((13.12 + 0.6215 * t - 11.37 * Math.pow(v, 0.16) + 0.3965 * t * Math.pow(v, 0.16)).toFixed(1))
      : Number(t.toFixed(1));

  // Isotherme 0 °C (gradient adiabatique humide moyen 0.65 °C / 100 m)
  const isotherm0m = Math.max(0, Math.round((baseAlt + t / 0.0065) / 50) * 50);

  // Fartage précis selon température neige estimée (légèrement plus froide que l'air)
  const snowTemp = t - 1.5;
  let waxNameFr = 'Fart Violet';
  let waxRangeFr = '-6 à -1 °C';
  let waxColorHex = '#3B5263';
  if (snowTemp < -11) {
    waxNameFr = 'Fart Vert Polaire';
    waxRangeFr = '< -11 °C';
    waxColorHex = '#17402C';
  } else if (snowTemp < -5) {
    waxNameFr = 'Fart Bleu Froid';
    waxRangeFr = '-11 à -5 °C';
    waxColorHex = '#2C4C5E';
  } else if (snowTemp <= -1) {
    waxNameFr = 'Fart Violet Standard';
    waxRangeFr = '-5 à -1 °C';
    waxColorHex = '#3B5263';
  } else if (snowTemp <= 1.5) {
    waxNameFr = 'Fart Rouge Doux';
    waxRangeFr = '-1 à +1,5 °C';
    waxColorHex = '#85261E';
  } else {
    waxNameFr = 'Fart Jaune / Klister';
    waxRangeFr = '> +1,5 °C (humide)';
    waxColorHex = '#8F671E';
  }

  const goggleCategoryFr =
    clouds >= 75
      ? 'Écran Cat. 1 Jaune/Rose (Jour blanc)'
      : clouds >= 35
        ? 'Écran Cat. 2 Photochromique'
        : 'Écran Cat. 3–4 Soleil Glacier';

  const springCornWindowFr =
    t <= -3
      ? 'Poudre / Neige froide toute la journée'
      : t <= 2 && clouds <= 45
        ? 'Moquette SE idéale 10h30 – 12h15'
        : 'Neige humide dès 11h · Rentrer tôt';

  const frostbiteAlert = windChillC <= -22;
  const bera = params.beraLevel ?? 2;
  const status: SafetySignalStatus =
    bera >= 4 || frostbiteAlert ? 'veto_red' : bera === 3 || windChillC <= -14 || clouds >= 85 ? 'caution_amber' : 'optimal_green';

  return {
    windChillC,
    isotherm0m,
    waxNameFr,
    waxRangeFr,
    waxColorHex,
    goggleCategoryFr,
    springCornWindowFr,
    frostbiteAlert,
    status,
  };
}
