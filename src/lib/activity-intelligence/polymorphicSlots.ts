import { resolveActivityProfile } from '@/features/explorer-v2/specs/resolveActivityProfile';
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
  type SafetySignalStatus,
} from './formulas';
import { resolvePilotThreeFamiliesBriefing } from './pilotThreeFamilies';
import { resolveOutdoorWaterMountainBriefing } from './outdoorWaterMountainFamilies';
import { resolveOverlandNatureIndoorRehabBriefing } from './overlandNatureIndoorRehabFamilies';

export type VisualInstrumentKind =
  | 'snow_bera_rose'
  | 'snow_isotherm_glide'
  | 'running_wbgt_pace'
  | 'running_track_oval'
  | 'running_canine_heat'
  | 'cycling_aero_tire'
  | 'hiking_altitude_daylight'
  | 'mountain_vertical_rock'
  | 'nautical_wind_sail'
  | 'water_thermal_depth'
  | 'overland_route_gauge'
  | 'nature_sky_window'
  | 'indoor_session_meter'
  | 'wellness_care_ring'
  | 'surf_swell_wave'
  | 'van_spirit_bubble'
  | 'generic_radial';

export type PreFlightTileIconKey =
  | 'snowflake'
  | 'mountain'
  | 'wind'
  | 'compass'
  | 'gauge'
  | 'flame'
  | 'droplets'
  | 'activity'
  | 'timer'
  | 'dog'
  | 'bike'
  | 'battery'
  | 'wrench'
  | 'shield'
  | 'radio'
  | 'watch'
  | 'backpack'
  | 'cloud'
  | 'eye'
  | 'zap'
  | 'waves'
  | 'sun'
  | 'moon'
  | 'camera'
  | 'leaf'
  | 'heart'
  | 'dumbbell'
  | 'car'
  | 'tent';

export interface PreFlightCustomTileSpec {
  id: 'conditions' | 'devices' | 'gear' | 'safety';
  titleFr: string;
  subtitleFr: string;
  badgeFr?: string;
  icon: PreFlightTileIconKey;
  tone?: 'green' | 'amber' | 'red' | 'sky';
}

export interface ActivitySpecialTelemetryHint {
  familyCockpitTitleFr: string;
  familyCockpitMetrics: readonly { label: string; value: string; unit?: string }[];
  deviceAdviceFr: string;
  safetyChecklistFr: readonly string[];
  wearRuleFr: string;
  emergencyNumber: { label: string; tel: string };
}

export type CaptureArchetype =
  | 'LIVE_PHONE_HUD'
  | 'POCKET_VOICE_LOCKSCREEN'
  | 'WATCH_FIRST_NO_PHONE'
  | 'STATIONARY_SPOT_LOGGER'
  | 'UNDERGROUND_NO_GPS'
  | 'ITINERANT_BASECAMP';

export interface HourlyTerrainForecastPoint {
  hourLabel: string;
  tempC: number;
  windKmh: number;
  gustKmh: number;
  precipProbPct: number;
  freezingLevelM?: number;
  snowfallCm?: number;
}

export interface ActivityEnvironmentSnapshot {
  elevationM?: number;
  tempC?: number;
  apparentTempC?: number;
  humidityPct?: number;
  windKmh?: number;
  windGustKmh?: number;
  windDirectionDeg?: number;
  windRelativeToShoreDeg?: number;
  isOffshoreWind?: boolean;
  surfacePressureHpa?: number;
  visibilityM?: number;
  freezingLevelM?: number;
  snowDepthCm?: number;
  snowfall24hCm?: number;
  soilMoistureM3?: number;
  precipLast24hMm?: number;
  precipLast72hMm?: number;
  rain6to11DaysAgoMm?: number;
  cloudCoverPct?: number;
  dewPointC?: number;
  uvIndex?: number;
  aqiEu?: number;
  pm25UgM3?: number;
  ozoneUgM3?: number;
  sunriseHm?: string;
  sunsetHm?: string;
  hourly6h?: readonly HourlyTerrainForecastPoint[];
  dataSourceLabel?: string;
  swellHeightM?: number;
  swellPeriodS?: number;
  waterTempC?: number;
  riverDischargeM3s?: number;
  beraLevel?: 1 | 2 | 3 | 4 | 5;
  plannedMaxSlopeDeg?: number;
  publicWebcamsCount?: number;
  publicWebcamUrl?: string | null;
  vanPitchDeg?: number;
  vanRollDeg?: number;
  trackLane?: number;
  nitroxFo2?: number;
}

export interface PolymorphicActivityBriefing {
  slugId: string;
  labelFr: string;
  captureArchetype: CaptureArchetype;
  captureArchetypeLabelFr: string;
  captureArchetypeHintFr: string;
  forbiddenMetrics: readonly string[];
  instrumentKind?: VisualInstrumentKind;
  instrumentData?: Record<string, unknown>;
  preflightTiles?: readonly [
    PreFlightCustomTileSpec,
    PreFlightCustomTileSpec,
    PreFlightCustomTileSpec,
    PreFlightCustomTileSpec,
  ];
  specialtyContext?: ActivitySpecialTelemetryHint;
  spotConditionBadge: {
    labelFr: string;
    status: SafetySignalStatus;
    solidStars?: number;
    fadedStars?: number;
    numericBadge?: string;
  };
  liveEyePreview: {
    titleFr: string;
    subtitleFr: string;
    metrics: readonly { label: string; value: string }[];
    publicWebcamLabelFr?: string;
    publicWebcamUrl?: string | null;
    specialMode?:
      | 'van_leveler_4w'
      | 'astro_scotopic_red'
      | 'track_lane_400m'
      | 'nitrox_mod'
      | 'snow_bera_munter'
      | 'snow_wax_temp'
      | 'running_pace_wbgt'
      | 'cycling_pressure_aero'
      | 'hiking_naismith_water'
      | 'wind_sail_sizing'
      | 'cold_water_timer'
      | 'indoor_zones_calc';
  };
  gearOfTheDayPill: {
    taxonomyItemId: string;
    labelFr: string;
    detailFr: string;
  };
  sessionPrimaryKpis: readonly [string, string, string];
  safetyRedFlagBanner: {
    status: SafetySignalStatus;
    titleFr: string;
    detailFr: string;
    system0Veto: boolean;
  };
  communitySpotPulse: readonly [string, string, string, string];
  shareTrophyCard: {
    badgeTitleFr: string;
    primaryStatLabelFr: string;
    secondaryStatLabelFr: string;
    privacyNoteFr?: string;
  };
}

const WATCH_FIRST_SLUGS = new Set<string>([
  'surf_shortboard_longboard',
  'bodyboard_bodysurf',
  'swim_pool',
  'swim_open_water',
  'ice_cold_swimming',
  'scuba_diving',
  'freediving_snorkeling_spear',
]);

const POCKET_LOCKSCREEN_SLUGS = new Set<string>([
  'running',
  'trail_running',
  'ultra_trail',
  'skyrunning_kv',
  'cani_trail_run',
  'course_orientation',
  'mountaineering',
  'ice_climbing',
  'via_ferrata',
  'canyoning',
  'ski_touring',
  'splitboard',
  'alpine_ski',
  'snowboard',
  'nordic_ski',
  'snowkite_speedriding',
  'surf_foil_downwind',
  'kitesurf',
  'wingfoil',
  'windsurf',
  'kayak_whitewater',
  'skydiving_wingsuit',
  'visually_impaired_guiding',
]);

const STATIONARY_LOGGER_SLUGS = new Set<string>([
  'track_athletics',
  'treadmill_running',
  'indoor_cycling',
  'indoor_rowing',
  'rock_climbing_outdoor',
  'bouldering',
  'indoor_climbing',
  'fpv_drone_outdoor',
  'astrophotography_stargazing',
  'landscape_golden_photo',
  'wildlife_birdwatching',
  'angling_fishing',
  'bushcraft_survival',
  'wild_swimming_hot_springs',
  'strength_weights',
  'hiit_cardio',
  'yoga_pilates',
  'rehab_physio_mobility',
  'manual_generic_import',
]);

const ITINERANT_BASECAMP_SLUGS = new Set<string>([
  'trekking_bivouac',
  'fastpacking',
  'pilgrimage',
  'bikepacking_touring',
  'packraft',
  'canoe_bivouac',
  'polar_pulka_mushing',
  'equestrian_trail',
  'vanlife_camper',
  'overlanding_4x4',
  'moto_trail_adv',
  'roadtrip_scenic',
]);

function resolveCaptureArchetype(slugId: string): {
  archetype: CaptureArchetype;
  labelFr: string;
  hintFr: string;
} {
  if (slugId === 'speleologie') {
    return {
      archetype: 'UNDERGROUND_NO_GPS',
      labelFr: 'Sous-terre · Sans GPS (Veille Surface SSF)',
      hintFr: 'GPS désactivé d’office sous terre : carnet topo, temps sous terre & alerte Heure Limite Sortie.',
    };
  }
  if (WATCH_FIRST_SLUGS.has(slugId)) {
    return {
      archetype: 'WATCH_FIRST_NO_PHONE',
      labelFr: 'Montre & Journal · Zéro téléphone dans l’eau',
      hintFr: 'Briefing spot avant mise à l’eau, synchro montre/ordi ou log rapide au retour sur la plage.',
    };
  }
  if (STATIONARY_LOGGER_SLUGS.has(slugId)) {
    return {
      archetype: 'STATIONARY_SPOT_LOGGER',
      labelFr: 'Camp / Spot & Compteur Métier',
      hintFr: 'Pas de trace GPS inutile : focus conditions du spot, séries/croix et journal spécialisé.',
    };
  }
  if (ITINERANT_BASECAMP.has(slugId)) {
    return {
      archetype: 'ITINERANT_BASECAMP',
      labelFr: 'Itinérance & Bivouac Multi-Étapes',
      hintFr: 'Trace éco-batterie longue durée, ravitaillements eau/énergie et check-in bivouac du soir.',
    };
  }
  if (POCKET_LOCKSCREEN_SLUGS.has(slugId)) {
    return {
      archetype: 'POCKET_VOICE_LOCKSCREEN',
      labelFr: 'Poche / Gilet · Audio & Dynamic Island',
      hintFr: 'Mains libres : annonces vocales métier, écran verrouillé lisible et zéro fausse touche.',
    };
  }
  return {
    archetype: 'LIVE_PHONE_HUD',
    labelFr: 'Cockpit Carte 3D Temps Réel',
    hintFr: 'Lecture directe cintre / main : carte fluide, profil de pente et métriques clés en un coup d’œil.',
  };
}

// Alias constant for readability above
const ITINERANT_BASECAMP = ITINERANT_BASECAMP_SLUGS;

function resolveGearPill(itemId: string, fallbackDetailFr: string): {
  taxonomyItemId: string;
  labelFr: string;
  detailFr: string;
} {
  const item = getGearItemById(itemId) ?? getGearItemById('sac_a_dos_journee')!;
  return {
    taxonomyItemId: item.id,
    labelFr: item.label.split('(')[0]!.trim(),
    detailFr: fallbackDetailFr,
  };
}

/**
 * Résout les 7 slots polymorphes pour n'importe laquelle des 88 activités canoniques
 * (ou tout alias historique), en combinant les formules physiques 0 € et le snapshot environnemental.
 */
export function resolvePolymorphicActivitySlots(
  slugOrAlias: string | null | undefined,
  env: ActivityEnvironmentSnapshot = {},
): PolymorphicActivityBriefing {
  const spec = resolveActivityProfile(slugOrAlias);
  const slug = spec.identity.slugId;
  const capture = resolveCaptureArchetype(slug);

  // ── 0. RÉSOLVEURS HAUTE PRÉCISION 88/88 ACTIVITÉS (12 FAMILLES COMPLÈTES) ──
  const pilotBriefing = resolvePilotThreeFamiliesBriefing({ slug, spec, env, capture });
  if (pilotBriefing) {
    return pilotBriefing;
  }
  const outdoorWaterMountain = resolveOutdoorWaterMountainBriefing({ slug, spec, env, capture });
  if (outdoorWaterMountain) {
    return outdoorWaterMountain;
  }
  const overlandNatureIndoorRehab = resolveOverlandNatureIndoorRehabBriefing({ slug, spec, env, capture });
  if (overlandNatureIndoorRehab) {
    return overlandNatureIndoorRehab;
  }

  const tempC = env.tempC ?? 15;
  const rh = env.humidityPct ?? 58;
  const windKmh = env.windKmh ?? 12;
  const gustKmh = env.windGustKmh ?? Math.round(windKmh * 1.35);
  const waterC = env.waterTempC ?? 16;

  // ── 1. SURF & BODYBOARD (Étoiles MSW pleines/grisées + kJ + Iribarren + Combi/Wax + Webcams) ──
  if (slug === 'surf_shortboard_longboard' || slug === 'bodyboard_bodysurf') {
    const isBody = slug === 'bodyboard_bodysurf';
    const surf = computeSurfEnergyAndStars({
      swellHeightM: env.swellHeightM ?? 1.4,
      swellPeriodS: env.swellPeriodS ?? 12,
      windKmh,
      windRelativeToShoreDeg: env.windRelativeToShoreDeg ?? 155,
      waterTempC: waterC,
      beachSlopeTan: isBody ? 0.085 : 0.05,
    });
    const status: SafetySignalStatus =
      surf.energyKj > 650 ? 'caution_amber' : surf.solidStars >= 3 ? 'optimal_green' : 'caution_amber';

    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['elev_gain_dplus', 'vam_mh', 'min_per_km'],
      spotConditionBadge: {
        labelFr: `${surf.energyKj} kJ · ${surf.windQualityLabel}`,
        status,
        solidStars: surf.solidStars,
        fadedStars: surf.fadedStars,
        numericBadge: `${(env.swellHeightM ?? 1.4).toFixed(1)} m @ ${Math.round(env.swellPeriodS ?? 12)} s`,
      },
      liveEyePreview: {
        titleFr: isBody ? 'Lecture Slab & Shorebreak' : 'Lecture Houle, Vent & Caméras',
        subtitleFr: `${surf.breakerType} (ξ₀=${surf.iribarrenXi})`,
        metrics: [
          { label: 'Houle', value: `${(env.swellHeightM ?? 1.4).toFixed(1)} m · ${Math.round(env.swellPeriodS ?? 12)} s` },
          { label: 'Énergie', value: `${surf.energyKj} kJ` },
          { label: 'Vent', value: `${Math.round(windKmh)} km/h (${surf.windQualityLabel})` },
          { label: 'Eau', value: `${waterC.toFixed(1)} °C` },
        ],
        publicWebcamLabelFr:
          (env.publicWebcamsCount ?? 0) > 0
            ? `${env.publicWebcamsCount} webcam(s) publique(s) sur la côte`
            : 'Check visuel spot & bouées temps réel (0 €)',
        publicWebcamUrl: env.publicWebcamUrl ?? null,
      },
      gearOfTheDayPill: resolveGearPill(
        isBody ? 'planche_bodyboard_pe_pp' : 'planche_surf_quiver',
        `${surf.wetsuitLabel} · ${surf.waxLabel}`,
      ),
      sessionPrimaryKpis: ['Vagues prises', 'Vitesse max (nds)', 'Durée à l’eau'],
      safetyRedFlagBanner: {
        status: surf.energyKj > 650 ? 'caution_amber' : 'optimal_green',
        titleFr:
          surf.energyKj > 650
            ? 'Houle puissante (> 650 kJ) : courants de baïne intenses'
            : 'Sécurité Line-up & Baïnes (CROSS 196)',
        detailFr:
          'Observer 10 min les séries avant mise à l’eau ; en baïne, ne jamais nager à contre-courant.',
        system0Veto: false,
      },
      communitySpotPulse: isBody
        ? ['Tube / Rampes propres', 'Shorebreak sec', 'Foule légère', 'Méduse / Courant']
        : ['Glassy propre', 'Pics creux', 'Line-up chargé', 'Courant de baïne'],
      shareTrophyCard: {
        badgeTitleFr: `${'★'.repeat(Math.max(1, surf.solidStars))}${'☆'.repeat(surf.fadedStars)} · ${surf.energyKj} kJ`,
        primaryStatLabelFr: 'Vagues surfées',
        secondaryStatLabelFr: `${surf.wetsuitLabel}`,
      },
    };
  }

  // ── 2. KITE / WINGFOIL / WINDSURF / SURF FOIL / CHAR À VOILE / SNOWKITE ──
  if (
    slug === 'kitesurf' ||
    slug === 'wingfoil' ||
    slug === 'windsurf' ||
    slug === 'surf_foil_downwind' ||
    slug === 'land_sand_yachting' ||
    slug === 'snowkite_speedriding'
  ) {
    const windKnots = Math.max(4, Math.round(windKmh / 1.852));
    const gustKnots = Math.max(windKnots, Math.round(gustKmh / 1.852));
    const sizing = computeWindFoilKiteSizing({
      windKnots,
      gustKnots,
      isOffshoreWind: env.isOffshoreWind ?? (env.windRelativeToShoreDeg !== undefined && env.windRelativeToShoreDeg >= 160 && slug !== 'surf_foil_downwind' && slug !== 'land_sand_yachting'),
    });

    const gearChoice =
      slug === 'wingfoil'
        ? { id: 'wing_gonflable_foil', detail: `Wing recommandée : ${sizing.wingSizeM2} m² (75 kg) · Eau ${waterC}°C` }
        : slug === 'surf_foil_downwind'
          ? { id: 'foil_complet_mat_aile', detail: `Aile High-Aspect · Houle ${(env.swellHeightM ?? 1.2).toFixed(1)} m + casque impact` }
          : slug === 'windsurf'
            ? { id: 'combinaison_neoprene', detail: `Voile recommandée : ${sizing.windsurfSailM2} m² · Rafales ${gustKnots} nds` }
            : { id: 'aile_kitesurf_gonflable', detail: `Aile recommandée : ${sizing.kiteSizeM2} m² (75 kg) · Écart rafales +${sizing.gustSpreadKnots} nds` };

    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['min_per_km'],
      spotConditionBadge: {
        labelFr: `${windKnots}–${gustKnots} nds`,
        status: sizing.status,
        numericBadge: slug === 'wingfoil' ? `Wing ${sizing.wingSizeM2} m²` : `Kite ${sizing.kiteSizeM2} m²`,
      },
      liveEyePreview: {
        titleFr: 'Anémométrie & Plan d’Eau Temps Réel',
        subtitleFr: `Vent établi ${windKnots} nds · Rafales ${gustKnots} nds`,
        metrics: [
          { label: 'Vent moyen', value: `${windKnots} nds` },
          { label: 'Rafales', value: `${gustKnots} nds (+${sizing.gustSpreadKnots})` },
          { label: 'Surface 75 kg', value: slug === 'wingfoil' ? `${sizing.wingSizeM2} m²` : slug === 'windsurf' ? `${sizing.windsurfSailM2} m²` : `${sizing.kiteSizeM2} m²` },
          { label: 'Eau / Air', value: `${waterC} °C / ${tempC} °C` },
        ],
        publicWebcamLabelFr: (env.publicWebcamsCount ?? 0) > 0 ? `${env.publicWebcamsCount} webcam(s) vent/plage` : undefined,
        publicWebcamUrl: env.publicWebcamUrl ?? null,
      },
      gearOfTheDayPill: resolveGearPill(gearChoice.id, gearChoice.detail),
      sessionPrimaryKpis: ['Vmax 2 s (nds)', 'Distance (MN)', 'Bords / Transitions'],
      safetyRedFlagBanner: {
        status: sizing.status,
        titleFr: sizing.warningFr ? 'Alerte Vent / Orientation' : 'Check Largueur & Priorités Tribord',
        detailFr:
          sizing.warningFr ??
          'Tester le largage rapide avant décollage ; garder 2 longueurs de lignes sous le vent des obstacles.',
        system0Veto: sizing.status === 'veto_red',
      },
      communitySpotPulse: ['Vent régulier', 'Clapot propre', 'Rafales fortes', 'Algues / Débris foil'],
      shareTrophyCard: {
        badgeTitleFr: `${windKnots}–${gustKnots} nds · Session Glisse`,
        primaryStatLabelFr: 'Vmax (nœuds)',
        secondaryStatLabelFr: 'Distance parcourue',
      },
    };
  }

  // ── 3. CANICROSS, CANI-TRAIL & CANI-RANDO (Thermique vétérinaire IFSS < 22 °C) ──
  if (slug === 'cani_trail_run' || slug === 'cani_rando') {
    const dog = evaluateCanineHeatSafety({ tempC, humidityPct: rh });
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['km_per_h_primary', 'watts'],
      spotConditionBadge: {
        labelFr: `${tempC.toFixed(0)} °C · ${rh} % HR`,
        status: dog.status,
        numericBadge: dog.status === 'veto_red' ? 'STOP ≥ 22 °C' : `Max ~${dog.maxRecommendedKm} km`,
      },
      liveEyePreview: {
        titleFr: 'Indice Thermo-Hygrométrique Canin (IFSS)',
        subtitleFr: dog.headlineFr,
        metrics: [
          { label: 'Air', value: `${tempC.toFixed(1)} °C` },
          { label: 'Humidité', value: `${Math.round(rh)} %` },
          { label: 'Plafond IFSS', value: '22 °C strict' },
          { label: 'Eau binôme', value: 'Points frais Priorité 1' },
        ],
      },
      gearOfTheDayPill: resolveGearPill(
        'kit_chien_aventure_canirando',
        'Harnais traction dégagé épaules + longe amortisseur + gamelle souple + bottines',
      ),
      sessionPrimaryKpis: ['Allure (min/km)', 'Distance (km)', 'Pauses Eau Chien'],
      safetyRedFlagBanner: {
        status: dog.status,
        titleFr: dog.headlineFr,
        detailFr: dog.detailFr,
        system0Veto: dog.status === 'veto_red',
      },
      communitySpotPulse: ['Ruisseau accessible', 'Sentier ombragé', 'Coussinets abrasifs', 'Troupeau / Chiens protection'],
      shareTrophyCard: {
        badgeTitleFr: 'Binôme Canin · Respect Thermique IFSS',
        primaryStatLabelFr: 'Distance binôme',
        secondaryStatLabelFr: `T° départ ${tempC.toFixed(0)} °C`,
      },
    };
  }

  // ── 4. PISTE ATHLÉTISME 400 M (Calculateur couloir World Athletics) ──
  if (slug === 'track_athletics') {
    const lane = env.trackLane ?? 1;
    const laneDist = computeTrackLaneDistanceM(lane);
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['elev_gain_dplus', 'km_per_h'],
      spotConditionBadge: {
        labelFr: `Couloir ${lane} · ${laneDist} m`,
        status: 'optimal_green',
        numericBadge: `Vent ${(windKmh / 3.6).toFixed(1)} m/s`,
      },
      liveEyePreview: {
        titleFr: 'Stade 400 m World Athletics',
        subtitleFr: `Couloir 1 = 400,0 m · Couloir 4 = ${computeTrackLaneDistanceM(4)} m · Couloir 8 = ${computeTrackLaneDistanceM(8)} m`,
        metrics: [
          { label: `Couloir ${lane}`, value: `${laneDist} m / tour` },
          { label: 'Vent ligne droite', value: `${(windKmh / 3.6).toFixed(1)} m/s` },
          { label: 'Température', value: `${tempC.toFixed(1)} °C` },
          { label: 'Homologation vent', value: windKmh / 3.6 <= 2.0 ? '≤ +2,0 m/s OK' : '> +2,0 m/s venté' },
        ],
        specialMode: 'track_lane_400m',
      },
      gearOfTheDayPill: resolveGearPill(
        'chaussures_pointes_piste',
        'Pointes 6 mm pyramide sur synthétique sec ; supershoes route pour tempo long',
      ),
      sessionPrimaryKpis: ['Temps / 400 m', 'Allure (min/km)', 'Tours validés'],
      safetyRedFlagBanner: {
        status: tempC >= 30 ? 'caution_amber' : 'optimal_green',
        titleFr: 'Échauffement tendineux & Couloirs',
        detailFr: 'Libérer les couloirs 1–2 lors des récupérations lentes ; pointes 6 mm max sur tartan.',
        system0Veto: false,
      },
      communitySpotPulse: ['Piste ouverte public', 'Tartan rapide', 'Ligne droite ventée', 'Créneau club en cours'],
      shareTrophyCard: {
        badgeTitleFr: 'Séance Piste 400 m Certifiée',
        primaryStatLabelFr: 'Moyenne / 400 m',
        secondaryStatLabelFr: 'Volume fractionné',
      },
    };
  }

  // ── 5. ESCALADE ROCHER & BLOC (Séchage grès -75% / collante) ──
  if (slug === 'rock_climbing_outdoor' || slug === 'bouldering') {
    const rock = evaluateRockDryingReadiness({
      lithology: slug === 'bouldering' ? 'sandstone_fontainebleau' : 'limestone',
      precipLast24hMm: env.precipLast24hMm ?? 0,
      precipLast72hMm: env.precipLast72hMm ?? 0,
      humidityPct: rh,
      windKmh,
    });
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['min_per_km', 'km_per_h'],
      spotConditionBadge: {
        labelFr: rock.readyToClimb ? `Collante · ${Math.round(rh)} % HR` : 'Rocher humide',
        status: rock.status,
        numericBadge: `${tempC.toFixed(0)} °C`,
      },
      liveEyePreview: {
        titleFr: slug === 'bouldering' ? 'État du Grès & Collante' : 'État de la Falaise & Orientation',
        subtitleFr: rock.headlineFr,
        metrics: [
          { label: 'Pluie 24 h', value: `${(env.precipLast24hMm ?? 0).toFixed(1)} mm` },
          { label: 'Humidité', value: `${Math.round(rh)} %` },
          { label: 'Température', value: `${tempC.toFixed(1)} °C` },
          { label: 'Vent séchant', value: `${Math.round(windKmh)} km/h` },
        ],
      },
      gearOfTheDayPill: resolveGearPill(
        slug === 'bouldering' ? 'crashpad_escalade_bloc' : 'quincaillerie_escalade',
        slug === 'bouldering'
          ? 'Crashpad haute densité + tapis essuie-pieds + brosse poils sanglier doux'
          : 'Corde dynamique + 14 dégaines + casque UIAA + nœud en bout de corde',
      ),
      sessionPrimaryKpis: ['Croix / Blocs', 'Cotation max', 'Durée session'],
      safetyRedFlagBanner: {
        status: rock.status,
        titleFr: rock.headlineFr,
        detailFr:
          slug === 'bouldering'
            ? rock.detailFr
            : `${rock.detailFr} · Partner-check systématique (huit + mousqueton + nœud de bout de corde).`,
        system0Veto: rock.status === 'veto_red',
      },
      communitySpotPulse: ['Collante parfaite', 'Prises sèches', 'Résurgence humide', 'Nidification rapaces'],
      shareTrophyCard: {
        badgeTitleFr: slug === 'bouldering' ? 'Carnet de Bloc' : 'Carnet de Falaise',
        primaryStatLabelFr: 'Plus belle croix',
        secondaryStatLabelFr: 'Voies / Blocs enchaînés',
      },
    };
  }

  // ── 6. PLONGÉE SCUBA & APNÉE (Nitrox MOD + No-Fly 24h DAN) ──
  if (slug === 'scuba_diving' || slug === 'freediving_snorkeling_spear') {
    const nitrox = computeScubaNitroxAndNoFly({ fo2Fraction: env.nitroxFo2 ?? 0.32 });
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['elev_gain_dplus', 'min_per_km', 'km_per_h'],
      spotConditionBadge: {
        labelFr: `Eau ${waterC.toFixed(1)} °C · Houle ${(env.swellHeightM ?? 0.5).toFixed(1)} m`,
        status: (env.swellHeightM ?? 0.5) > 1.8 ? 'caution_amber' : 'optimal_green',
        numericBadge: slug === 'scuba_diving' ? `MOD EAN32 ${nitrox.modMeters} m` : 'Règle Binôme 1-up/1-down',
      },
      liveEyePreview: {
        titleFr: slug === 'scuba_diving' ? 'Planification Gaz & Sécurité DAN' : 'État Mer, Visibilité & Binôme',
        subtitleFr:
          slug === 'scuba_diving'
            ? `EAN32 (pO₂ 1,4) → MOD ${nitrox.modMeters} m · No-Fly ${nitrox.noFlyHoursRequired} h`
            : 'Ne jamais pratiquer l’apnée seul ni après hyperventilation forcée',
        metrics: [
          { label: 'Eau surface', value: `${waterC.toFixed(1)} °C` },
          { label: 'Clapot / Houle', value: `${(env.swellHeightM ?? 0.5).toFixed(1)} m` },
          { label: slug === 'scuba_diving' ? 'MOD EAN32' : 'Règle d’or', value: slug === 'scuba_diving' ? `${nitrox.modMeters} m` : 'Surveillance surface' },
          { label: 'Avion / Col >1000m', value: slug === 'scuba_diving' ? `Attendre ${nitrox.noFlyHoursRequired} h` : 'Libre hors ADD' },
        ],
        specialMode: slug === 'scuba_diving' ? 'nitrox_mod' : undefined,
      },
      gearOfTheDayPill: resolveGearPill(
        'kit_pmt_plongee_ordinateur',
        slug === 'scuba_diving'
          ? 'Ordinateur EN 13319 obligatoire + parachute de palier SMB + contrôle pression bar'
          : 'Masque faible volume + bouée de signalisation pavillon Alpha + longe binôme',
      ),
      sessionPrimaryKpis: ['Profondeur max (m)', 'Temps immersion', 'Température fond'],
      safetyRedFlagBanner: {
        status: 'caution_amber',
        titleFr:
          slug === 'scuba_diving'
            ? `Garde-fou DAN : 24 h avant vol ou col routier > ${nitrox.maxSafeRoadPassAltitudeM} m`
            : 'Zéro apnée en solitaire (syncope hypoxique des 7 derniers mètres)',
        detailFr:
          slug === 'scuba_diving'
            ? 'Le smartphone reste au sec : LKDV importe votre ordinateur/montre de plongée et verrouille Compas contre tout col alpin immédiat.'
            : 'Un apnéiste au fond = un binôme en surface les yeux rivés sur lui.',
        system0Veto: false,
      },
      communitySpotPulse: ['Visibilité > 15 m', 'Courant faible', 'Thermocline marquée', 'Méduse / Trafic bateau'],
      shareTrophyCard: {
        badgeTitleFr: slug === 'scuba_diving' ? 'Logbook Plongée Scuba' : 'Session Apnée & Exploration',
        primaryStatLabelFr: 'Profondeur & Durée',
        secondaryStatLabelFr: `Eau ${waterC.toFixed(1)} °C`,
      },
    };
  }

  // ── 7. NAGE EN EAU FROIDE / ICE SWIMMING (1 min/°C + Afterdrop 30 min) ──
  if (slug === 'ice_cold_swimming') {
    const cold = evaluateColdWaterImmersion(env.waterTempC ?? 7.5);
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['elev_gain_dplus', 'km_per_h'],
      spotConditionBadge: {
        labelFr: `Eau ${(env.waterTempC ?? 7.5).toFixed(1)} °C`,
        status: cold.status,
        numericBadge: `Max ~${cold.maxUnacclimatizedMinutes} min`,
      },
      liveEyePreview: {
        titleFr: 'Protocole Eau Froide & Afterdrop IISA',
        subtitleFr: cold.headlineFr,
        metrics: [
          { label: 'Eau', value: `${(env.waterTempC ?? 7.5).toFixed(1)} °C` },
          { label: 'Plafond IISA', value: `${cold.maxUnacclimatizedMinutes} min` },
          { label: 'Veille Afterdrop', value: `${cold.afterdropWatchMinutes} min post-bain` },
          { label: 'Air / Vent', value: `${tempC.toFixed(0)} °C · ${Math.round(windKmh)} km/h` },
        ],
      },
      gearOfTheDayPill: resolveGearPill(
        'bouee_nage_eau_libre',
        'Bouée fluo + bonnet néoprène + thermos tiède + habits amples secs (zéro douche brûlante immédiate !)',
      ),
      sessionPrimaryKpis: ['Temps immersion', 'Température eau (°C)', 'Chrono Afterdrop'],
      safetyRedFlagBanner: {
        status: cold.status,
        titleFr: 'Alerte Afterdrop : la T° centrale continue de chuter 20–30 min après sortie',
        detailFr:
          'Se sécher immédiatement, enfiler couches chaudes au sec, boisson tiède sucrée — ne jamais prendre de douche chaude brutale (choc hypotensif).',
        system0Veto: false,
      },
      communitySpotPulse: ['Mise à l’eau abritée', 'Zéro courant', 'Brise glaciale', 'Surveillant rivage présent'],
      shareTrophyCard: {
        badgeTitleFr: `Ice & Cold Swim · ${(env.waterTempC ?? 7.5).toFixed(1)} °C`,
        primaryStatLabelFr: 'Durée d’immersion',
        secondaryStatLabelFr: 'Afterdrop validé au chaud',
      },
    };
  }

  // ── 8. SKI DE RANDO, SPLITBOARD, ALPINISME, CASCADE DE GLACE (BERA + Munter + Regel) ──
  if (
    slug === 'ski_touring' ||
    slug === 'splitboard' ||
    slug === 'mountaineering' ||
    slug === 'ice_climbing'
  ) {
    const avy = evaluateAvalancheAndRadiativeRefreeze({
      beraLevel: env.beraLevel ?? 2,
      plannedMaxSlopeDeg: env.plannedMaxSlopeDeg ?? 32,
      nightTempC: tempC - 5,
      nightCloudCoverPct: env.cloudCoverPct ?? 25,
    });
    const gearId =
      slug === 'splitboard'
        ? 'couteaux_larges_splitboard'
        : slug === 'ice_climbing'
          ? 'piolets_traction_cascade_glace'
          : 'dva_3_antennes';

    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['km_per_h_primary'],
      spotConditionBadge: {
        labelFr: `BERA ${env.beraLevel ?? 2}/5 · Max ${avy.maxRecommendedSlopeDeg}°`,
        status: avy.status,
        numericBadge: 'Pentes ≥ 30°',
      },
      liveEyePreview: {
        titleFr: 'Nivologie Munter 3×3 & Regel Radiatif',
        subtitleFr: avy.refreezeQualityFr,
        metrics: [
          { label: 'Indice BERA', value: `${env.beraLevel ?? 2} / 5` },
          { label: 'Plafond Munter', value: `${avy.maxRecommendedSlopeDeg}°` },
          { label: 'Vent crêtes', value: `${Math.round(gustKmh)} km/h` },
          { label: 'Nuages nuit', value: `${Math.round(env.cloudCoverPct ?? 25)} %` },
        ],
      },
      gearOfTheDayPill: resolveGearPill(
        gearId,
        'Trilogie DVA 3 antennes (émission testée au parking) + pelle métal + sonde ≥ 240 cm',
      ),
      sessionPrimaryKpis: ['VAM (m/h)', 'D+ cumulé (m)', 'Altitude (m)'],
      safetyRedFlagBanner: {
        status: avy.status,
        titleFr: avy.headlineFr,
        detailFr: 'Auto-pause verrouillé OFF par sécurité montagne (PGHM 112) ; double-check DVA de groupe avant départ.',
        system0Veto: avy.status === 'veto_red',
      },
      communitySpotPulse: ['Bon regel nocturne', 'Poudre froide nord', 'Plaques à vent crêtes', 'Purges versant sud'],
      shareTrophyCard: {
        badgeTitleFr: 'Course Alpine & Nivologie',
        primaryStatLabelFr: 'Dénivelé positif (D+)',
        secondaryStatLabelFr: 'Vitesse ascensionnelle (m/h)',
      },
    };
  }

  // ── 9. SPÉLÉOLOGIE (Zéro GPS sous terre + Veille Surface SSF) ──
  if (slug === 'speleologie') {
    const rainRisk = (env.precipLast24hMm ?? 0) > 8;
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: 'UNDERGROUND_NO_GPS',
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['gps_speed', 'min_per_km', 'km_per_h'],
      spotConditionBadge: {
        labelFr: rainRisk ? 'Vigilance Crue Karstique' : 'Hydrologie Karst Stable',
        status: rainRisk ? 'veto_red' : 'optimal_green',
        numericBadge: 'GPS Coupé Auto',
      },
      liveEyePreview: {
        titleFr: 'Météo Bassin Versant & Heure Limite d’Alerte (SSF)',
        subtitleFr: 'GPS désactivé pour préserver 100 % de la batterie pour la fiche topo et les secours',
        metrics: [
          { label: 'Pluie 24 h', value: `${(env.precipLast24hMm ?? 0).toFixed(1)} mm` },
          { label: 'Pluie 72 h', value: `${(env.precipLast72hMm ?? 0).toFixed(1)} mm` },
          { label: 'Secours Spéléo', value: 'SSF · 112' },
          { label: 'Mode batterie', value: 'Ultra-Éco Cavité' },
        ],
      },
      gearOfTheDayPill: resolveGearPill(
        'corde_statique_canyon_speleo',
        'Double éclairage étanche + couverture survie point chaud + corde semi-statique EN 1891',
      ),
      sessionPrimaryKpis: ['Temps sous terre', 'Profondeur topo (-m)', 'Marge Heure Alerte'],
      safetyRedFlagBanner: {
        status: rainRisk ? 'veto_red' : 'caution_amber',
        titleFr: rainRisk
          ? 'Pluie sur impluvium karstique : risque de mise en charge des siphons et étroitures'
          : 'Déposer obligatoirement votre Heure Limite de Sortie à un contact en surface',
        detailFr: 'Aucune onde GPS ni GSM ne traverse le calcaire : seul le pointage de sortie protège l’équipe.',
        system0Veto: rainRisk,
      },
      communitySpotPulse: ['Étiage sec', 'Amarrages sains', 'Actif en crue', 'Présence chauves-souris'],
      shareTrophyCard: {
        badgeTitleFr: 'Exploration Souterraine',
        primaryStatLabelFr: 'Temps sous terre',
        secondaryStatLabelFr: 'Cavité & Corde',
        privacyNoteFr: 'Coordonnées d’entrée sensibles masquées par défaut',
      },
    };
  }

  // ── 10. VANLIFE, OVERLAND 4x4, MOTO ADV & ROADTRIP (Nivellement 4-roues + Gabarit) ──
  if (
    slug === 'vanlife_camper' ||
    slug === 'overlanding_4x4' ||
    slug === 'moto_trail_adv' ||
    slug === 'roadtrip_scenic'
  ) {
    const level = computeVanFourWheelLeveling({
      pitchDeg: env.vanPitchDeg ?? -1.8,
      rollDeg: env.vanRollDeg ?? 1.4,
    });
    const isVan = slug === 'vanlife_camper';
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['min_per_km', 'trimp_cardio', 'strava_segments'],
      spotConditionBadge: {
        labelFr: isVan ? (level.isLevelEnough ? 'Spot à plat' : 'Cales conseillées') : `Vent ${Math.round(windKmh)} km/h`,
        status: gustKmh > 75 ? 'caution_amber' : 'optimal_green',
        numericBadge: isVan ? 'Gabarit & Eau OSM' : 'Pistes & Cols',
      },
      liveEyePreview: {
        titleFr: isVan ? 'Niveau 4-Roues Bivouac & Autonomie Solaire' : 'État Pistes, Cols & Traversées',
        subtitleFr: isVan ? level.instructionFr : `Pluie 24 h : ${(env.precipLast24hMm ?? 0).toFixed(1)} mm · Vent ${Math.round(windKmh)} km/h`,
        metrics: isVan
          ? [
              { label: 'Avant G / D', value: `+${level.frontLeftCm} / +${level.frontRightCm} cm` },
              { label: 'Arrière G / D', value: `+${level.rearLeftCm} / +${level.rearRightCm} cm` },
              { label: 'Solaire UV', value: `Indice ${env.uvIndex ?? 5}` },
              { label: 'Rafales nuit', value: `${Math.round(gustKmh)} km/h` },
            ]
          : [
              { label: 'Pluie 24 h', value: `${(env.precipLast24hMm ?? 0).toFixed(1)} mm` },
              { label: 'Température', value: `${tempC.toFixed(1)} °C` },
              { label: 'Rafales', value: `${Math.round(gustKmh)} km/h` },
              { label: 'Cartes Offline', value: 'Rayon 60 km prêt' },
            ],
        specialMode: isVan ? 'van_leveler_4w' : undefined,
      },
      gearOfTheDayPill: resolveGearPill(
        slug === 'overlanding_4x4' ? 'plaques_desensablage_4x4' : 'cales_mise_a_niveau_van',
        slug === 'overlanding_4x4'
          ? 'Plaques désensablage + compresseur 12 V (dégonflage sable/piste) + sangle cinétique'
          : 'Cales étagées + eau potable OSM + zéro trace au réveil (charte LNT)',
      ),
      sessionPrimaryKpis: ['Étape (km)', 'Altitude camp (m)', 'Autonomie Eau/Batt.'],
      safetyRedFlagBanner: {
        status: gustKmh > 80 ? 'caution_amber' : 'optimal_green',
        titleFr: gustKmh > 80 ? 'Rafales > 80 km/h : replier toit relevable & auvent' : 'Charte Bivouac Discret & Gabarit',
        detailFr: 'Vérifier les barres de hauteur OSM (maxheight) et laisser le spot plus propre qu’à l’arrivée.',
        system0Veto: false,
      },
      communitySpotPulse: ['Terrain plat calme', 'Point d’eau ouvert', 'Barre hauteur 2,1 m', 'Vent exposé'],
      shareTrophyCard: {
        badgeTitleFr: isVan ? 'Étape Vanlife & Bivouac' : 'étape Overland & Route',
        primaryStatLabelFr: 'Kilomètres d’étape',
        secondaryStatLabelFr: 'Cols & Panoramas',
        privacyNoteFr: 'Spot bivouac privé par défaut (anti-surfréquentation)',
      },
    };
  }

  // ── 11. ASTROPHOTOGRAPHIE & CIEL ÉTOILÉ (Règle NPF + Anti-buée + Vision Scotopique) ──
  if (slug === 'astrophotography_stargazing') {
    const astro = computeAstroNpfAndDarkSky({
      focalLengthMm: 20,
      apertureF: 1.8,
      cloudCoverPct: env.cloudCoverPct ?? 12,
      tempC,
      dewPointC: env.dewPointC ?? tempC - 2,
    });
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['min_per_km', 'km_per_h', 'watts'],
      spotConditionBadge: {
        labelFr: `NPF ${astro.maxShutterSeconds} s · Nuages ${Math.round(env.cloudCoverPct ?? 12)} %`,
        status: astro.darkSkyWindowQuality,
        numericBadge: astro.dewRisk ? 'Buée Active' : 'Optique Sèche',
      },
      liveEyePreview: {
        titleFr: 'Éphémérides Ciel Noir, NPF & Point de Rosée',
        subtitleFr: astro.headlineFr,
        metrics: [
          { label: 'Pose NPF (20mm f/1.8)', value: `${astro.maxShutterSeconds} s max` },
          { label: 'Couverture nuages', value: `${Math.round(env.cloudCoverPct ?? 12)} %` },
          { label: 'Écart rosée', value: `${(tempC - (env.dewPointC ?? tempC - 2)).toFixed(1)} °C` },
          { label: 'Vision nocturne', value: 'Filtre Rouge Scotopique' },
        ],
        specialMode: 'astro_scotopic_red',
      },
      gearOfTheDayPill: resolveGearPill(
        'bague_chauffante_anti_buee',
        astro.dewRisk
          ? 'Bague chauffante USB indispensable ce soir (écart point de rosée ≤ 2,5 °C) + trépied lesté'
          : 'Trépied carbone stable + frontale mode rouge strict + batterie supplémentaire au chaud',
      ),
      sessionPrimaryKpis: ['Temps de pose (NPF)', 'Nuages (%)', 'Température / Rosée'],
      safetyRedFlagBanner: {
        status: tempC <= 2 ? 'caution_amber' : 'optimal_green',
        titleFr: 'Immobilisme nocturne : refroidissement rapide ressenti -8 °C vs marche',
        detailFr: 'Prévoir doudoune statique, matelas isolant de sol et repérage de jour des bordures de falaise.',
        system0Veto: false,
      },
      communitySpotPulse: ['Horizon Sud dégagé', 'Zéro halo lumineux', 'Humidité / Buée forte', 'Vent sur trépied'],
      shareTrophyCard: {
        badgeTitleFr: 'Session Ciel Noir & Astrométrie',
        primaryStatLabelFr: 'Exposition cumulée',
        secondaryStatLabelFr: `Pose unitaire ≤ ${astro.maxShutterSeconds} s`,
      },
    };
  }

  // ── 12. CUEILLETTE & MYCOLOGIE (Choc hydro-thermique + Panier osier + Secret Coins) ──
  if (slug === 'foraging_mycology') {
    const mush = computeMushroomFruitingScore({
      rain6to11DaysAgoMm: env.rain6to11DaysAgoMm ?? 24,
      minTempLast3DaysC: Math.max(2, tempC - 5),
      currentHumidityPct: rh,
    });
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['km_per_h', 'strava_segments', 'public_heatmap'],
      spotConditionBadge: {
        labelFr: `Indice Poussée ${mush.score100}/100`,
        status: mush.status,
        numericBadge: 'Coin 100 % Privé',
      },
      liveEyePreview: {
        titleFr: 'Choc Hydro-Thermique Forestier & Biotope',
        subtitleFr: mush.headlineFr,
        metrics: [
          { label: 'Score poussée', value: `${mush.score100} / 100` },
          { label: 'Humidité sous-bois', value: `${Math.round(rh)} %` },
          { label: 'Confidentialité', value: 'Coffre-fort Privé (EPZ 2 km)' },
          { label: 'Contenant', value: 'Osier aéré obligatoire' },
        ],
      },
      gearOfTheDayPill: resolveGearPill(
        'panier_osier_champignons',
        'Panier osier aéré (jamais de sac plastique : fermentation toxique) + couteau brosse',
      ),
      sessionPrimaryKpis: ['Espèces identifiées', 'Distance sous-bois', 'Retour Bivouac/Auto'],
      safetyRedFlagBanner: {
        status: 'caution_amber',
        titleFr: 'Sécurité Toxicologique Absolue : l’IA ne valide JAMAIS la comestibilité',
        detailFr:
          'Séparer tout spécimen douteux ; contrôle systématique auprès d’un pharmacien ou d’une société mycologique (Centres Antipoison : 15 / 112).',
        system0Veto: false,
      },
      communitySpotPulse: ['Humidité mousse idéale', 'Poussée active', 'Sol trop sec', 'Chasse en cours (prudence)'],
      shareTrophyCard: {
        badgeTitleFr: 'Sortie Naturaliste & Sous-Bois',
        primaryStatLabelFr: 'Panier & Biotope',
        secondaryStatLabelFr: 'Trace GPS masquée d’office',
        privacyNoteFr: 'Vos coins à champignons ne sont jamais publiés sur la carte globale',
      },
    };
  }

  // ── 13. PÈLERINAGE (Crédenciale, 2 sellos/jour, prévention ampoules) ──
  if (slug === 'pilgrimage') {
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['watts', 'strava_kom'],
      spotConditionBadge: {
        labelFr: `${tempC.toFixed(0)} °C · Étape Chemin`,
        status: tempC >= 31 ? 'caution_amber' : 'optimal_green',
        numericBadge: '2 tampons / j (<100 km)',
      },
      liveEyePreview: {
        titleFr: 'Étape Pèlerin, Fontaines & Gîtes d’Étape',
        subtitleFr: 'Règle sac ≤ 10 % du poids du corps (hors eau) pour protéger genoux et voûte plantaire',
        metrics: [
          { label: 'Météo étape', value: `${tempC.toFixed(1)} °C · Vent ${Math.round(windKmh)} km/h` },
          { label: 'Pluie prévue', value: `${(env.precipLast24hMm ?? 0).toFixed(1)} mm` },
          { label: 'Crédenciale', value: 'Tamponner gîte + chapelle/mairie' },
          { label: 'Pieds', value: 'Aérer toutes les 2 h' },
        ],
      },
      gearOfTheDayPill: resolveGearPill(
        'credenciale_pelerin',
        'Crédenciale en pochette zip + chaussettes mérinos sèches + kit soin ampoules immédiat',
      ),
      sessionPrimaryKpis: ['Étape parcourue (km)', 'Reste jusqu’au gîte', 'Temps de marche'],
      safetyRedFlagBanner: {
        status: tempC >= 31 ? 'caution_amber' : 'optimal_green',
        titleFr: tempC >= 31 ? 'Forte chaleur sur portion goudronnée : départ 06h00 conseillé' : 'Soin préventif des pieds dès le premier échauffement',
        detailFr: 'Stopper immédiatement au moindre point chaud pour poser une protection avant la cloque.',
        system0Veto: false,
      },
      communitySpotPulse: ['Fontaine potable OK', 'Gîte accueillant', 'Portion boueuse', 'Tampon disponible'],
      shareTrophyCard: {
        badgeTitleFr: 'Carnet de Chemin & Crédenciale',
        primaryStatLabelFr: 'Étape du jour',
        secondaryStatLabelFr: 'Cumul pèlerinage',
      },
    };
  }

  // ── 14. EAU VIVE, CANYONING & PACKRAFT (Débit m³/s + Crues) ──
  if (slug === 'canyoning' || slug === 'kayak_whitewater' || slug === 'packraft' || slug === 'canoe_bivouac') {
    const flow = env.riverDischargeM3s;
    const rainAlert = (env.precipLast24hMm ?? 0) > 12;
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['watts'],
      spotConditionBadge: {
        labelFr: flow != null ? `Débit ${flow.toFixed(1)} m³/s` : rainAlert ? 'Crue Possible' : 'Hydrologie Stable',
        status: rainAlert ? 'veto_red' : 'optimal_green',
        numericBadge: `Eau ${waterC.toFixed(0)} °C`,
      },
      liveEyePreview: {
        titleFr: 'Hydrologie Bassin Versant & Niveaux d’Eau (0 €)',
        subtitleFr: 'Vérifier systématiquement les orages sur le bassin amont et les lâchers de barrage EDF',
        metrics: [
          { label: 'Débit GloFAS', value: flow != null ? `${flow.toFixed(1)} m³/s` : 'Stable' },
          { label: 'Pluie amont 24h', value: `${(env.precipLast24hMm ?? 0).toFixed(1)} mm` },
          { label: 'Eau', value: `${waterC.toFixed(1)} °C` },
          { label: 'Échappatoires', value: 'Repérer avant engagement' },
        ],
      },
      gearOfTheDayPill: resolveGearPill(
        slug === 'canyoning'
          ? 'corde_statique_canyon_speleo'
          : slug === 'packraft'
            ? 'packraft_tpu_ultraleger'
            : 'gilet_flottaison_securite_eau',
        slug === 'canyoning'
          ? 'Corde flottante débrayable du haut + couteau coupe-sangle accessible d’une main'
          : 'Gilet PFD 50N/70N ajusté + corde de lancer + casque eau vive + bidon/TiZip étanche',
      ),
      sessionPrimaryKpis:
        slug === 'canyoning'
          ? ['Temps dans l’actif', 'D- franchi (m)', 'Rappels']
          : ['Distance rivière (km)', 'Vitesse courant (km/h)', 'Durée navigation'],
      safetyRedFlagBanner: {
        status: rainAlert ? 'veto_red' : 'optimal_green',
        titleFr: rainAlert
          ? 'Alerte Crue Éclair : précipitations significatives sur l’impluvium amont'
          : 'Rappel Débrayable & Dangers de Rappel / Arbres Noyés (Passoires)',
        detailFr: 'Ne jamais fixer un pied ni utiliser de nœud bloqué non débrayable sous cascade.',
        system0Veto: rainAlert,
      },
      communitySpotPulse: ['Débit optimal', 'Vasques claires', 'Tronc coincé (danger)', 'Amarrage à doubler'],
      shareTrophyCard: {
        badgeTitleFr: slug === 'canyoning' ? 'Descente de Canyon' : 'Navigation Rivière & Eau Vive',
        primaryStatLabelFr: 'Parcours réalisé',
        secondaryStatLabelFr: `Eau ${waterC.toFixed(0)} °C`,
      },
    };
  }

  // ── 15. VOL LIBRE & DRONE FPV (Plafond, Vent, Espace Aérien & LiPo Safe) ──
  if (
    slug === 'paragliding_hike_fly' ||
    slug === 'hang_gliding_sailplane' ||
    slug === 'skydiving_wingsuit' ||
    slug === 'fpv_drone_outdoor'
  ) {
    const tooWindy = gustKmh >= 38 && slug !== 'skydiving_wingsuit';
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['min_per_km', 'pedometer_steps'],
      spotConditionBadge: {
        labelFr: `Vent ${Math.round(windKmh)} / ${Math.round(gustKmh)} km/h`,
        status: tooWindy ? 'veto_red' : gustKmh >= 26 ? 'caution_amber' : 'optimal_green',
        numericBadge: slug === 'fpv_drone_outdoor' ? 'Zones UAS / Parcs' : 'Vario & NOTAM',
      },
      liveEyePreview: {
        titleFr: slug === 'fpv_drone_outdoor' ? 'Aérologie Basse Couche & Sécurité LiPo' : 'Aérologie Déco, Gradient & Plafond',
        subtitleFr: `Vent moyen ${Math.round(windKmh)} km/h · Rafales ${Math.round(gustKmh)} km/h`,
        metrics: [
          { label: 'Vent déco', value: `${Math.round(windKmh)} km/h` },
          { label: 'Rafales', value: `${Math.round(gustKmh)} km/h` },
          { label: 'Nébulosité', value: `${Math.round(env.cloudCoverPct ?? 25)} %` },
          { label: 'Espace aérien', value: 'Contrôle CTR / Parcs Nationaux' },
        ],
      },
      gearOfTheDayPill: resolveGearPill(
        slug === 'fpv_drone_outdoor' ? 'sac_lipo_ignifuge_drone' : 'parachute_secours_vol_libre',
        slug === 'fpv_drone_outdoor'
          ? 'Sac ignifuge LiPo Safe + observateur vue directe (VLOS) + respect strict quiétude faune'
          : 'ParachecK FFVL (cuissardes, ventrale, secours, casque, radio, vitesse/vent)',
      ),
      sessionPrimaryKpis:
        slug === 'fpv_drone_outdoor'
          ? ['Packs volés', 'Durée session', 'Vent rafales']
          : ['Gain / Plafond (m)', 'Vario (m/s)', 'Finesse & Distance'],
      safetyRedFlagBanner: {
        status: tooWindy ? 'veto_red' : 'optimal_green',
        titleFr: tooWindy
          ? `Rafales ${Math.round(gustKmh)} km/h : risque de reculade et turbulences sous le vent`
          : slug === 'fpv_drone_outdoor'
            ? 'Survol interdit en cœur de Parc National et réserves ornithologiques'
            : 'Check pré-vol croisé : cuissardes bouclées & poignée secours libre',
        detailFr: 'Toujours vérifier les balises météo FFVL locales en complément du modèle maille fine.',
        system0Veto: tooWindy,
      },
      communitySpotPulse: ['Brise laminaire face', 'Thermiques généreux', 'Sous le vent turbulent', 'Zone rapaces active'],
      shareTrophyCard: {
        badgeTitleFr: slug === 'fpv_drone_outdoor' ? 'Session Cinématique FPV' : 'Carnet de Vol Libre',
        primaryStatLabelFr: slug === 'fpv_drone_outdoor' ? 'Spots & Packs' : 'Plafond & Distance XC',
        secondaryStatLabelFr: 'Aérologie du jour',
      },
    };
  }

  // ── 16. FALLBACK INTELLIGENT PAR FAMILLE POUR TOUTES LES AUTRES ACTIVITÉS DES 88 ──
  const primarySpeed = spec.algorithms.primarySpeedUnit;
  const noElev = spec.algorithms.elevationGainAlgorithm === 'none';

  const defaultGearByFamily: Record<string, { id: string; detail: string }> = {
    running_trail: {
      id: slug === 'running' ? 'chaussures_route_carbone' : slug === 'course_orientation' ? 'chaussures_co_picots' : 'chaussures_trail_running',
      detail: `Température ${tempC.toFixed(0)} °C · Hydratation & suivi d’usure semelle`,
    },
    hiking_trekking: {
      id: slug === 'nordic_walking' ? 'batons_marche_nordique_carbone' : slug === 'family_stroller_hike' ? 'porte_bebe_rando_equipement_enfant' : 'chaussures_rando_tige_haute',
      detail: `Météo ${tempC.toFixed(0)} °C · Fond de sac sécurité (coupe-vent, eau, frontale)`,
    },
    cycling_mobility: {
      id: 'casque_eclairage_antivol_velo',
      detail: `Vent ${Math.round(windKmh)} km/h · Casque MIPS + feux de jour + kit mèches/chambre`,
    },
    alpinism_vertical: {
      id: slug === 'via_ferrata' ? 'longe_via_ferrata_absorbeur' : 'baudrier_casque_escalade',
      detail: 'Contrôle EPI croisé obligatoire avant engagement vertical',
    },
    snow_winter: {
      id: slug === 'polar_pulka_mushing' ? 'pulka_expedition_brancards' : 'raquettes_a_neige_pulka',
      detail: `Ressenti froid · Système 3 couches respirant & lunettes glacier`,
    },
    swimming_aquatic: {
      id: slug === 'swim_open_water' ? 'combinaison_natation_eau_libre' : 'bouee_nage_eau_libre',
      detail: `Eau ${waterC.toFixed(1)} °C · Visibilité surface & hydratation`,
    },
    indoor_strength_cardio: {
      id: slug === 'strength_weights' ? 'anneaux_gym_bois_sangles' : 'gourde_classique_1l',
      detail: 'Suivi séries, charge progressive & récupération sans GPS',
    },
    rehab_wellness: {
      id: slug === 'visually_impaired_guiding' ? 'cordelette_guidage_binome' : 'orthese_genouillere_accessibilite',
      detail: spec.privacyAndCompliance.rgpdArt9SensitiveHealth
        ? 'Suivi confidentiel chiffré (RGPD Art. 9 · Privé par défaut)'
        : 'Progression douce à l’écoute des sensations articulaires',
    },
    nature_science_photo: {
      id: slug === 'angling_fishing' ? 'kit_peche_nomade_tenkara' : slug === 'bushcraft_survival' ? 'scie_pliante_bushcraft' : 'jumelles_observation_faune',
      detail: 'Approche silencieuse bon vent & respect absolu des biotopes',
    },
  };

  const chosenGear = defaultGearByFamily[spec.identity.familyId] ?? {
    id: 'sac_a_dos_journee',
    detail: `Conditions ${tempC.toFixed(0)} °C · Préparation adaptée à ${spec.identity.shortLabelFr}`,
  };

  const kpis: [string, string, string] =
    primarySpeed === 'min_per_km'
      ? ['Allure (min/km)', 'Distance (km)', noElev ? 'Cadence (spm)' : 'D+ (m)']
      : primarySpeed === 'min_per_100m'
        ? ['Allure (/100 m)', 'Distance (m)', 'SWOLF / Longueurs']
        : primarySpeed === 'min_per_500m'
          ? ['Split (/500 m)', 'Cadence (cpm)', 'Distance (m)']
          : primarySpeed === 'reps_tonnage'
            ? ['Tonnage (kg)', 'Séries validées', 'Repos chrono']
            : primarySpeed === 'knots'
              ? ['Vitesse (nds)', 'Cap & Vent', 'Distance (MN)']
              : ['Vitesse (km/h)', 'Distance (km)', noElev ? 'Durée active' : 'D+ (m)'];

  const heatCaution = tempC >= 30 || (env.aqiEu ?? 25) > 80;

  return {
    slugId: slug,
    labelFr: spec.identity.labelFr,
    captureArchetype: capture.archetype,
    captureArchetypeLabelFr: capture.labelFr,
    captureArchetypeHintFr: capture.hintFr,
    forbiddenMetrics:
      primarySpeed === 'min_per_km'
        ? ['km_per_h_primary']
        : noElev
          ? ['elev_gain_dplus']
          : [],
    spotConditionBadge: {
      labelFr: `${tempC.toFixed(0)} °C · Vent ${Math.round(windKmh)} km/h`,
      status: heatCaution ? 'caution_amber' : 'optimal_green',
      numericBadge: (env.precipLast24hMm ?? 0) > 2 ? 'Terrain humide' : 'Conditions saines',
    },
    liveEyePreview: {
      titleFr: `Conditions Terrain · ${spec.identity.shortLabelFr}`,
      subtitleFr: `${capture.labelFr}`,
      metrics: [
        { label: 'Température', value: `${tempC.toFixed(1)} °C` },
        { label: 'Vent / Rafales', value: `${Math.round(windKmh)} / ${Math.round(gustKmh)} km/h` },
        { label: 'Humidité', value: `${Math.round(rh)} %` },
        { label: 'Qualité Air', value: `AQI ${env.aqiEu ?? 24}` },
      ],
    },
    gearOfTheDayPill: resolveGearPill(chosenGear.id, chosenGear.detail),
    sessionPrimaryKpis: kpis,
    safetyRedFlagBanner: {
      status: heatCaution ? 'caution_amber' : 'optimal_green',
      titleFr: spec.privacyAndCompliance.rgpdArt9SensitiveHealth
        ? 'Confidentialité Santé RGPD Art. 9 Active'
        : heatCaution
          ? 'Vigilance Chaleur / Qualité de l’Air'
          : `Prêt pour ${spec.identity.shortLabelFr}`,
      detailFr: spec.privacyAndCompliance.rgpdArt9SensitiveHealth
        ? 'Session privée d’office, exclue des classements publics et de tout partage IA tiers.'
        : 'Cartographie, unités métier et protocole sécurité adaptés automatiquement.',
      system0Veto: false,
    },
    communitySpotPulse: ['Terrain sec', 'Fontaine active', 'Passage boueux', 'Vent de face'],
    shareTrophyCard: {
      badgeTitleFr: `Sortie ${spec.identity.shortLabelFr}`,
      primaryStatLabelFr: kpis[0],
      secondaryStatLabelFr: kpis[1],
      privacyNoteFr:
        spec.privacyAndCompliance.defaultVisibility === 'private'
          ? 'Visibilité privée activée par défaut'
          : undefined,
    },
  };
}

/**
 * Évaluateur déterministe System 0 pour LKDV Cortex (`src/brains/`) :
 * oppose un véto immédiat (sans appel LLM) lorsqu'une règle physique ou médicale
 * d'une des 88 activités est en zone rouge (chien >= 22°C, grès mouillé, crue canyon/spéléo, BERA >= 4, vent offshore kite).
 */
export function evaluateSystem0ActivitySafetyVeto(
  slugOrAlias: string,
  env: ActivityEnvironmentSnapshot,
): { vetoed: boolean; reasonFr: string | null; briefing: PolymorphicActivityBriefing } {
  const briefing = resolvePolymorphicActivitySlots(slugOrAlias, env);
  return {
    vetoed: briefing.safetyRedFlagBanner.system0Veto,
    reasonFr: briefing.safetyRedFlagBanner.system0Veto
      ? `${briefing.safetyRedFlagBanner.titleFr} — ${briefing.safetyRedFlagBanner.detailFr}`
      : null,
    briefing,
  };
}
