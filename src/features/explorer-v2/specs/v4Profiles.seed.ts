import type { ActivityProfileSpec } from './activityProfileSpec.types';
import { V1_ACTIVITY_PROFILES } from './v1Profiles.seed';

type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends readonly unknown[]
    ? T[K]
    : T[K] extends object
      ? DeepPartial<T[K]>
      : T[K];
};

function mergeV4(base: ActivityProfileSpec, patch: DeepPartial<ActivityProfileSpec>): ActivityProfileSpec {
  return {
    ...base,
    ...patch,
    rolloutWave: 'V4_CHAMELEON_88',
    identity: {
      ...base.identity,
      ...patch.identity,
      mappings: { ...base.identity.mappings, ...(patch.identity?.mappings ?? {}) },
    },
    acquisition: {
      ...base.acquisition,
      ...patch.acquisition,
      barometer: { ...base.acquisition.barometer, ...(patch.acquisition?.barometer ?? {}) },
      bleServices: { ...base.acquisition.bleServices, ...(patch.acquisition?.bleServices ?? {}) },
    },
    algorithms: {
      ...base.algorithms,
      ...patch.algorithms,
      gapMinetti: { ...base.algorithms.gapMinetti, ...(patch.algorithms?.gapMinetti ?? {}) },
      autoPause: { ...base.algorithms.autoPause, ...(patch.algorithms?.autoPause ?? {}) },
      antiCheat: { ...base.algorithms.antiCheat, ...(patch.algorithms?.antiCheat ?? {}) },
    },
    ui: {
      ...base.ui,
      ...patch.ui,
      dynamicIsland: { ...base.ui.dynamicIsland, ...(patch.ui?.dynamicIsland ?? {}) },
      voiceAnnouncementIntervalKmOrMin: {
        ...base.ui.voiceAnnouncementIntervalKmOrMin,
        ...(patch.ui?.voiceAnnouncementIntervalKmOrMin ?? {}),
      },
    },
    environment: { ...base.environment, ...patch.environment },
    gearAndEpi: { ...base.gearAndEpi, ...patch.gearAndEpi },
    privacyAndCompliance: { ...base.privacyAndCompliance, ...patch.privacyAndCompliance },
  };
}

const bySlug = (slug: string): ActivityProfileSpec => {
  const found = V1_ACTIVITY_PROFILES.find((p) => p.identity.slugId === slug);
  if (!found) throw new Error(`Missing V1 base profile: ${slug}`);
  return found;
};

const BASE_RUN = bySlug('running');
const BASE_TRAIL = bySlug('trail_running');
const BASE_HIKE = bySlug('hiking');
const BASE_TREK = bySlug('trekking_bivouac');
const BASE_WALK = bySlug('walking');
const BASE_ALPI = bySlug('mountaineering');
const BASE_SKI = bySlug('ski_touring');
const BASE_ROAD_BIKE = bySlug('road_cycling');
const BASE_GRAVEL = bySlug('gravel_cycling');
const BASE_COMMUTE = bySlug('bike_commute');
const BASE_MANUAL = bySlug('manual_generic_import');

/**
 * Vague V4 — Opération Caméléon (39 profils spécialisés portant le catalogue canonique à 88 activités).
 * Alignement bijectif 1:1 avec `docs/05-modules-produit/activities/activity-intelligence.schema.json`.
 */
export const V4_ACTIVITY_PROFILES: readonly ActivityProfileSpec[] = [
  // ── ESCOUADE 01 : COURSE, TRAIL & ATHLÉTISME (+3) ──────────────────────────
  mergeV4(BASE_RUN, {
    identity: {
      slugId: 'track_athletics',
      legacyVariantId: 'course-piste',
      legacySlugAliases: ['course-piste', 'piste-400m', 'athletisme', 'track', 'cross-country'],
      familyId: 'running_trail',
      labelFr: 'Athlétisme Piste 400 m & Cross',
      shortLabelFr: 'Piste 400 m',
      accentHex: '#D95D24',
      mappings: { stravaSportType: 'Run', garminFitSport: 1, garminFitSubSport: 4 },
    },
    algorithms: { elevationGainAlgorithm: 'none', metFallback: 11.5 },
    ui: { voiceAnnouncementIntervalKmOrMin: { unit: 'lap', step: 1 } },
    gearAndEpi: { gearCategoryCodes: ['chaussures_pointes_piste'] },
  }),

  mergeV4(BASE_TRAIL, {
    identity: {
      slugId: 'skyrunning_kv',
      legacyVariantId: 'skyrunning-kv',
      legacySlugAliases: ['skyrunning', 'kilometre-vertical', 'kv', 'vertical-race'],
      familyId: 'running_trail',
      labelFr: 'Skyrunning & Kilomètre Vertical (KV)',
      shortLabelFr: 'Skyrunning & KV',
      accentHex: '#D95D24',
      mappings: { stravaSportType: 'TrailRun', garminFitSport: 1, garminFitSubSport: 3 },
    },
    acquisition: { pipeline: 'gps_baro_alpine' },
    algorithms: {
      primarySpeedUnit: 'm_per_h_vam',
      secondarySpeedUnit: 'min_per_km',
      gapMinetti: { enabled: true, gradeClampMinPct: -45, gradeClampMaxPct: 45, smoothingWindowM: 35 },
      autoPause: { defaultEnabled: false, lockDisabledBySafety: true, speedThresholdMs: 0.4, triggerDelayS: 10, resumeDelayS: 2 },
      metFallback: 12.5,
    },
    environment: { defaultMapStyle: 'ign_scan25_alpine', emergencyProtocol: 'mountain_pghm_112_sat' },
  }),

  mergeV4(BASE_TRAIL, {
    identity: {
      slugId: 'cani_trail_run',
      legacyVariantId: 'canicross-canitrail',
      legacySlugAliases: ['canicross', 'canitrail', 'cani-cross', 'cani-trail'],
      familyId: 'running_trail',
      labelFr: 'Canicross & Cani-trail (Binôme Chien)',
      shortLabelFr: 'Cani-trail',
      accentHex: '#226148',
    },
    algorithms: {
      antiCheat: {
        leaderboardEligible: false,
        maxSustainedSpeedKmh: 28,
        maxInstantSpeedKmh: 38,
        maxVamMH: 2400,
        vehicleAutoCropEnabled: true,
        motorAssistIsolatedCategory: true,
        liftDetectionEnabled: false,
      },
      metFallback: 10.2,
    },
    gearAndEpi: { gearCategoryCodes: ['kit_chien_aventure_canirando'], epiControlMandatory: true },
  }),

  // ── ESCOUADE 02 : RANDO, TREK, PÈLERINAGE & MARCHE (+4) ────────────────────
  mergeV4(BASE_TREK, {
    identity: {
      slugId: 'fastpacking',
      legacyVariantId: 'fastpacking-ultralight',
      legacySlugAliases: ['fastpacking', 'fast-hiking', 'thru-hike-ul'],
      familyId: 'hiking_trekking',
      labelFr: 'Fastpacking & Trekking Ultraléger',
      shortLabelFr: 'Fastpacking',
      accentHex: '#17402C',
    },
    algorithms: { primarySpeedUnit: 'min_per_km', secondarySpeedUnit: 'm_per_h_vam', metFallback: 7.8 },
    gearAndEpi: { gearCategoryCodes: ['tente_ultralight_batons', 'quilt_bivouac_ultralight'] },
  }),

  mergeV4(BASE_TREK, {
    identity: {
      slugId: 'pilgrimage',
      legacyVariantId: 'pelerinage-compostelle',
      legacySlugAliases: ['compostelle', 'camino', 'via-francigena', 'pelerinage', 'st-jacques'],
      familyId: 'hiking_trekking',
      labelFr: 'Pèlerinage (Compostelle & Via Francigena)',
      shortLabelFr: 'Pèlerinage',
      accentHex: '#8F671E',
    },
    gearAndEpi: { gearCategoryCodes: ['credenciale_pelerin', 'pansements_ampoules_compeed'] },
  }),

  mergeV4(BASE_HIKE, {
    identity: {
      slugId: 'cani_rando',
      legacyVariantId: 'cani-rando',
      legacySlugAliases: ['canirando', 'cani-rando', 'rando-chien'],
      familyId: 'hiking_trekking',
      labelFr: 'Cani-rando & Trek avec Chien',
      shortLabelFr: 'Cani-rando',
      accentHex: '#226148',
    },
    gearAndEpi: { gearCategoryCodes: ['kit_chien_aventure_canirando'] },
  }),

  mergeV4(BASE_WALK, {
    identity: {
      slugId: 'family_stroller_hike',
      legacySport: 'famille',
      legacyVariantId: 'famille-poussette',
      legacySlugAliases: ['famille-poussette', 'famille-balade', 'poussette', 'porte-bebe'],
      familyId: 'hiking_trekking',
      labelFr: 'Balade Famille, Porte-Bébé & Poussette',
      shortLabelFr: 'Rando Famille',
      accentHex: '#3D6038',
    },
    algorithms: { metFallback: 4.2 },
    gearAndEpi: { gearCategoryCodes: ['porte_bebe_rando_equipement_enfant'] },
  }),

  // ── ESCOUADE 03 : VÉLO, GRAVEL, VTT & GLISSE URBAINE (+2) ──────────────────
  mergeV4(BASE_GRAVEL, {
    identity: {
      slugId: 'bikepacking_touring',
      legacyVariantId: 'velo-bikepacking',
      legacySlugAliases: ['velo-bikepacking', 'bikepacking', 'cyclotourisme', 'eurovelo'],
      familyId: 'cycling_mobility',
      labelFr: 'Bikepacking & Cyclotourisme au Long Cours',
      shortLabelFr: 'Bikepacking',
      accentHex: '#226148',
    },
    acquisition: { offlineTilePreloadRadiusKm: 40 },
    gearAndEpi: { gearCategoryCodes: ['sacoches_bikepacking_completes', 'kit_reparation_crevaison_velo'] },
  }),

  mergeV4(BASE_COMMUTE, {
    identity: {
      slugId: 'skate_roller_longboard',
      legacyVariantId: 'trottinette-skate-roller',
      legacySlugAliases: ['trottinette-skate-roller', 'roller', 'skateboard', 'longboard-skate', 'ski-roues'],
      familyId: 'cycling_mobility',
      labelFr: 'Roller, Longboard, Skate & Ski-roues',
      shortLabelFr: 'Skate & Roller',
      accentHex: '#2C4C5E',
      mappings: { healthKitActivityType: 'skatingSports', stravaSportType: 'InlineSkate', garminFitSport: 30 },
    },
    algorithms: { metFallback: 7.5 },
    privacyAndCompliance: { defaultVisibility: 'followers', epzMode: 'single_home' },
  }),

  // ── ESCOUADE 04 : SURF, VAGUES, VENT & FOIL OCÉANIQUE (+5) ─────────────────
  mergeV4(BASE_MANUAL, {
    identity: {
      slugId: 'bodyboard_bodysurf',
      legacySport: 'kayak',
      legacyVariantId: 'bodyboard-bodysurf',
      legacySlugAliases: ['bodyboard', 'bodysurf', 'dropknee', 'handplane'],
      familyId: 'nautical_wind_glide',
      labelFr: 'Bodyboard & Bodysurf (Slab & Shorebreak)',
      shortLabelFr: 'Bodyboard',
      accentHex: '#2C4C5E',
      environment: 'water',
      mappings: { healthKitActivityType: 'surfingSports', healthKitLocationType: 'outdoor', stravaSportType: 'Surfing', garminFitSport: 38 },
    },
    acquisition: { pipeline: 'manual_import', gpsRequired: false },
    algorithms: { primarySpeedUnit: 'knots', secondarySpeedUnit: 'km_per_h', elevationGainAlgorithm: 'none', metFallback: 5.0 },
    ui: { preflightChecks: ['tides_marine', 'weather_wind'] },
    environment: { defaultMapStyle: 'marine_nautical', weatherEndpoints: ['open_meteo_marine', 'shom_refmar'], emergencyProtocol: 'maritime_cross_196' },
    gearAndEpi: { gearCategoryCodes: ['planche_bodyboard_pe_pp', 'combinaison_neoprene'] },
  }),

  mergeV4(BASE_HIKE, {
    identity: {
      slugId: 'surf_foil_downwind',
      legacySport: 'kayak',
      legacyVariantId: 'surf-foil-downwind',
      legacySlugAliases: ['surf-foil', 'sup-foil', 'downwind-foil', 'pump-foil'],
      familyId: 'nautical_wind_glide',
      labelFr: 'Surf Foil, SUP Foil & Downwind Océanique',
      shortLabelFr: 'Surf Foil',
      accentHex: '#2C4C5E',
      environment: 'water',
      mappings: { healthKitActivityType: 'surfingSports', stravaSportType: 'Surfing', garminFitSport: 38 },
    },
    acquisition: { pipeline: 'gps_water', barometer: { enabled: false, hysteresisM: 0, demRecalibrationIntervalS: 0, demMaxDriftDeltaM: 0 } },
    algorithms: {
      primarySpeedUnit: 'knots',
      secondarySpeedUnit: 'km_per_h',
      elevationGainAlgorithm: 'none',
      antiCheat: { leaderboardEligible: true, maxSustainedSpeedKmh: 55, maxInstantSpeedKmh: 75, maxVamMH: 300, vehicleAutoCropEnabled: false, motorAssistIsolatedCategory: false, liftDetectionEnabled: false },
      metFallback: 6.8,
    },
    ui: { preflightChecks: ['gps_lock', 'tides_marine', 'weather_wind', 'beacon_prompt'] },
    environment: { defaultMapStyle: 'marine_nautical', weatherEndpoints: ['open_meteo_marine', 'shom_refmar'], emergencyProtocol: 'maritime_cross_196' },
    gearAndEpi: { gearCategoryCodes: ['foil_complet_mat_aile', 'gilet_flottaison_securite_eau'], epiControlMandatory: true },
  }),

  mergeV4(BASE_HIKE, {
    identity: {
      slugId: 'wingfoil',
      legacySport: 'kayak',
      legacyVariantId: 'wingfoil',
      legacySlugAliases: ['wingfoil', 'wing-foil', 'wing'],
      familyId: 'nautical_wind_glide',
      labelFr: 'Wingfoil (Freeride, Wave & Race)',
      shortLabelFr: 'Wingfoil',
      accentHex: '#3E6B7A',
      environment: 'water',
      mappings: { healthKitActivityType: 'surfingSports', stravaSportType: 'Windsurf', garminFitSport: 43 },
    },
    acquisition: { pipeline: 'gps_water', barometer: { enabled: false, hysteresisM: 0, demRecalibrationIntervalS: 0, demMaxDriftDeltaM: 0 } },
    algorithms: {
      primarySpeedUnit: 'knots',
      secondarySpeedUnit: 'km_per_h',
      elevationGainAlgorithm: 'none',
      antiCheat: { leaderboardEligible: true, maxSustainedSpeedKmh: 65, maxInstantSpeedKmh: 85, maxVamMH: 400, vehicleAutoCropEnabled: false, motorAssistIsolatedCategory: false, liftDetectionEnabled: false },
      metFallback: 6.5,
    },
    ui: { preflightChecks: ['gps_lock', 'tides_marine', 'weather_wind', 'beacon_prompt'] },
    environment: { defaultMapStyle: 'marine_nautical', weatherEndpoints: ['open_meteo_marine', 'shom_refmar'], emergencyProtocol: 'maritime_cross_196' },
    gearAndEpi: { gearCategoryCodes: ['wing_gonflable_foil', 'foil_complet_mat_aile'] },
  }),

  mergeV4(BASE_HIKE, {
    identity: {
      slugId: 'windsurf',
      legacySport: 'kayak',
      legacyVariantId: 'planche-a-voile',
      legacySlugAliases: ['windsurf', 'planche-a-voile', 'funboard', 'windfoil'],
      familyId: 'nautical_wind_glide',
      labelFr: 'Windsurf, Funboard & Windfoil',
      shortLabelFr: 'Windsurf',
      accentHex: '#3E6B7A',
      environment: 'water',
      mappings: { healthKitActivityType: 'surfingSports', stravaSportType: 'Windsurf', garminFitSport: 43 },
    },
    acquisition: { pipeline: 'gps_water', barometer: { enabled: false, hysteresisM: 0, demRecalibrationIntervalS: 0, demMaxDriftDeltaM: 0 } },
    algorithms: {
      primarySpeedUnit: 'knots',
      secondarySpeedUnit: 'km_per_h',
      elevationGainAlgorithm: 'none',
      antiCheat: { leaderboardEligible: true, maxSustainedSpeedKmh: 80, maxInstantSpeedKmh: 105, maxVamMH: 400, vehicleAutoCropEnabled: false, motorAssistIsolatedCategory: false, liftDetectionEnabled: false },
      metFallback: 6.5,
    },
    ui: { preflightChecks: ['gps_lock', 'tides_marine', 'weather_wind', 'beacon_prompt'] },
    environment: { defaultMapStyle: 'marine_nautical', weatherEndpoints: ['open_meteo_marine', 'shom_refmar'], emergencyProtocol: 'maritime_cross_196' },
  }),

  mergeV4(BASE_ROAD_BIKE, {
    identity: {
      slugId: 'land_sand_yachting',
      legacySport: 'kayak',
      legacyVariantId: 'char-a-voile',
      legacySlugAliases: ['char-a-voile', 'land-yachting', 'kitebuggy', 'mountainboard-kite'],
      familyId: 'nautical_wind_glide',
      labelFr: 'Char à Voile, Kite-Buggy & Glisse Éolienne',
      shortLabelFr: 'Char à voile',
      accentHex: '#8F671E',
      environment: 'outdoor',
      mappings: { healthKitActivityType: 'sailing', stravaSportType: 'Sail', garminFitSport: 32 },
    },
    algorithms: { primarySpeedUnit: 'km_per_h', secondarySpeedUnit: 'knots', elevationGainAlgorithm: 'none', metFallback: 4.0 },
    ui: { preflightChecks: ['gps_lock', 'tides_marine', 'weather_wind'] },
    environment: { defaultMapStyle: 'marine_nautical', weatherEndpoints: ['open_meteo_marine', 'shom_refmar'], emergencyProtocol: 'standard_112_114' },
  }),

  // ── ESCOUADE 05 : EAU CALME, EAU VIVE & SOUS-MARIN (+4) ────────────────────
  mergeV4(BASE_TREK, {
    identity: {
      slugId: 'packraft',
      legacySport: 'kayak',
      legacyVariantId: 'packraft-amphibie',
      legacySlugAliases: ['packraft', 'rando-packraft', 'bikerafting'],
      familyId: 'swimming_aquatic',
      labelFr: 'Packraft & Expédition Amphibie (Terre + Rivière)',
      shortLabelFr: 'Packraft',
      accentHex: '#226148',
      environment: 'hybrid',
      mappings: { healthKitActivityType: 'paddleSports', stravaSportType: 'Kayaking', garminFitSport: 41 },
    },
    gearAndEpi: { gearCategoryCodes: ['packraft_tpu_ultraleger', 'gilet_flottaison_securite_eau'], epiControlMandatory: true },
  }),

  mergeV4(BASE_HIKE, {
    identity: {
      slugId: 'canoe_bivouac',
      legacySport: 'kayak',
      legacyVariantId: 'canoe-bivouac',
      legacySlugAliases: ['canoe', 'canoe-bivouac', 'rafting', 'descente-riviere'],
      familyId: 'swimming_aquatic',
      labelFr: 'Canoë-Bivouac & Descente de Rivière',
      shortLabelFr: 'Canoë Bivouac',
      accentHex: '#1F4251',
      environment: 'water',
      mappings: { healthKitActivityType: 'paddleSports', stravaSportType: 'Canoeing', garminFitSport: 41 },
    },
    acquisition: { pipeline: 'gps_water', barometer: { enabled: false, hysteresisM: 0, demRecalibrationIntervalS: 0, demMaxDriftDeltaM: 0 } },
    algorithms: { primarySpeedUnit: 'km_per_h', elevationGainAlgorithm: 'none', metFallback: 5.0 },
    gearAndEpi: { gearCategoryCodes: ['gilet_flottaison_securite_eau', 'sac_etanche_drybag'] },
  }),

  mergeV4(BASE_MANUAL, {
    identity: {
      slugId: 'ice_cold_swimming',
      legacySport: 'kayak',
      legacyVariantId: 'nage-eau-froide-glacee',
      legacySlugAliases: ['ice-swimming', 'nage-hivernale', 'eau-glacee', 'bain-froid'],
      familyId: 'swimming_aquatic',
      labelFr: 'Nage en Eau Froide & Ice Swimming (< 10 °C)',
      shortLabelFr: 'Eau Froide',
      accentHex: '#2A5A6E',
      environment: 'water',
      mappings: { healthKitActivityType: 'swimming', healthKitLocationType: 'outdoor', stravaSportType: 'Swim', garminFitSport: 5, garminFitSubSport: 18 },
    },
    acquisition: { pipeline: 'manual_import', gpsRequired: false },
    algorithms: { primarySpeedUnit: 'min_per_100m', secondarySpeedUnit: 'duration_only', elevationGainAlgorithm: 'none', metFallback: 6.8 },
    environment: { defaultMapStyle: 'marine_nautical', weatherEndpoints: ['open_meteo_hourly', 'open_meteo_marine'], emergencyProtocol: 'maritime_cross_196' },
    gearAndEpi: { gearCategoryCodes: ['bouee_nage_eau_libre', 'gourde_isotherme_thermos'], epiControlMandatory: true },
  }),

  mergeV4(BASE_MANUAL, {
    identity: {
      slugId: 'freediving_snorkeling_spear',
      legacySport: 'kayak',
      legacyVariantId: 'apnee-snorkeling',
      legacySlugAliases: ['apnee', 'freediving', 'snorkeling', 'randonnee-palmee', 'chasse-sous-marine'],
      familyId: 'swimming_aquatic',
      labelFr: 'Apnée, Randonnée Palmée (PMT) & Exploration',
      shortLabelFr: 'Apnée & PMT',
      accentHex: '#1F4251',
      environment: 'water',
      mappings: { healthKitActivityType: 'underwaterDiving', healthKitLocationType: 'outdoor', stravaSportType: 'Swim', garminFitSport: 53 },
    },
    acquisition: { pipeline: 'manual_import', gpsRequired: false },
    algorithms: { primarySpeedUnit: 'duration_only', elevationGainAlgorithm: 'none', metFallback: 5.2 },
    environment: { defaultMapStyle: 'marine_nautical', weatherEndpoints: ['open_meteo_marine', 'shom_refmar'], emergencyProtocol: 'maritime_cross_196', pokedexPromptEnabled: true },
    gearAndEpi: { gearCategoryCodes: ['kit_pmt_plongee_ordinateur'], epiControlMandatory: true },
  }),

  // ── ESCOUADE 06 : MONTAGNE, ESCALADE, GLACE & SALLE (+2) ───────────────────
  mergeV4(BASE_ALPI, {
    identity: {
      slugId: 'ice_climbing',
      legacySport: 'escalade',
      legacyVariantId: 'cascade-de-glace',
      legacySlugAliases: ['cascade-glace', 'ice-climbing', 'dry-tooling', 'goulotte'],
      familyId: 'alpinism_vertical',
      labelFr: 'Cascade de Glace, Goulotte & Dry-Tooling',
      shortLabelFr: 'Cascade Glace',
      accentHex: '#2A5A6E',
      mappings: { healthKitActivityType: 'climbing', stravaSportType: 'RockClimbing', garminFitSport: 31 },
    },
    ui: { preflightChecks: ['gps_lock', 'baro_cal', 'bera_avalanche', 'weather_wind', 'beacon_prompt'] },
    environment: { defaultMapStyle: 'winter_slope_30deg', weatherEndpoints: ['open_meteo_hourly', 'meteo_france_bra'], emergencyProtocol: 'mountain_pghm_112_sat' },
    gearAndEpi: { gearCategoryCodes: ['piolets_traction_cascade_glace', 'crampons_alpinisme', 'dva_3_antennes'], epiControlMandatory: true },
  }),

  mergeV4(BASE_MANUAL, {
    identity: {
      slugId: 'indoor_climbing',
      legacySport: 'escalade',
      legacyVariantId: 'escalade-salle',
      legacySlugAliases: ['escalade-salle', 'bloc-salle', 'sae', 'kilterboard', 'moonboard'],
      familyId: 'alpinism_vertical',
      labelFr: 'Escalade en Salle (Bloc, Voie & Vitesse)',
      shortLabelFr: 'Escalade Salle',
      accentHex: '#4B6B7C',
      environment: 'indoor',
      mappings: { healthKitActivityType: 'climbing', healthKitLocationType: 'indoor', stravaSportType: 'RockClimbing', garminFitSport: 31 },
    },
    acquisition: { pipeline: 'indoor_no_gps', gpsRequired: false },
    algorithms: { primarySpeedUnit: 'duration_only', loadModelPrimary: 'foster_srpe', elevationGainAlgorithm: 'none', metFallback: 6.5 },
    environment: { defaultMapStyle: 'none_indoor', weatherEndpoints: [], emergencyProtocol: 'indoor_basic' },
    gearAndEpi: { gearCategoryCodes: ['chaussons_escalade', 'baudrier_casque_escalade'] },
  }),

  // ── ESCOUADE 07 : NEIGE, BACKCOUNTRY & POLAIRE (+2) ────────────────────────
  mergeV4(BASE_SKI, {
    identity: {
      slugId: 'snowkite_speedriding',
      legacySport: 'ski',
      legacyVariantId: 'snowkite-speedriding',
      legacySlugAliases: ['snowkite', 'speedriding', 'speedflying', 'kite-neige'],
      familyId: 'snow_winter',
      labelFr: 'Snowkite & Speedriding Hivernal',
      shortLabelFr: 'Snowkite',
      accentHex: '#2A5A6E',
      environment: 'snow',
    },
    algorithms: {
      primarySpeedUnit: 'km_per_h',
      secondarySpeedUnit: 'knots',
      antiCheat: { leaderboardEligible: false, maxSustainedSpeedKmh: 95, maxInstantSpeedKmh: 135, maxVamMH: 2500, vehicleAutoCropEnabled: false, motorAssistIsolatedCategory: false, liftDetectionEnabled: false },
      metFallback: 7.5,
    },
    ui: { preflightChecks: ['gps_lock', 'bera_avalanche', 'weather_wind', 'airspace_notam', 'beacon_prompt'] },
    gearAndEpi: { gearCategoryCodes: ['dva_3_antennes', 'pelle_sonde_avalanche', 'aile_kitesurf_gonflable'], epiControlMandatory: true },
  }),

  mergeV4(BASE_SKI, {
    identity: {
      slugId: 'polar_pulka_mushing',
      legacySport: 'ski',
      legacyVariantId: 'raid-polaire-pulka',
      legacySlugAliases: ['pulka', 'raid-nordique', 'ski-pulka', 'mushing', 'chiens-traineau'],
      familyId: 'snow_winter',
      labelFr: 'Raid Nordique à Pulka & Expédition Polaire',
      shortLabelFr: 'Pulka Polaire',
      accentHex: '#2A5A6E',
      environment: 'snow',
    },
    acquisition: { offlineTilePreloadRadiusKm: 60 },
    algorithms: { primarySpeedUnit: 'km_per_h', secondarySpeedUnit: 'min_per_km', metFallback: 8.2 },
    gearAndEpi: { gearCategoryCodes: ['pulka_expedition_brancards', 'tente_4_saisons_expedition', 'rechaud_multicombustible_expedition'], epiControlMandatory: true },
  }),

  // ── ESCOUADE 08 : AIR, VOL LIBRE & DRONE (+3) ──────────────────────────────
  mergeV4(BASE_ALPI, {
    identity: {
      slugId: 'hang_gliding_sailplane',
      legacySport: 'escalade',
      legacyVariantId: 'deltaplane-planeur',
      legacySlugAliases: ['deltaplane', 'planeur', 'vol-a-voile', 'glider'],
      familyId: 'nautical_wind_glide',
      labelFr: 'Deltaplane & Vol à Voile (Thermiques & Finesse)',
      shortLabelFr: 'Delta & Planeur',
      accentHex: '#3E6B7A',
      environment: 'air',
    },
    acquisition: { pipeline: 'gps_baro_alpine', clActivityType: 'airborne' },
    algorithms: {
      primarySpeedUnit: 'km_per_h',
      secondarySpeedUnit: 'm_per_h_vam',
      autoPause: { defaultEnabled: false, lockDisabledBySafety: true, speedThresholdMs: 0, triggerDelayS: 0, resumeDelayS: 0 },
      antiCheat: { leaderboardEligible: false, maxSustainedSpeedKmh: 180, maxInstantSpeedKmh: 260, maxVamMH: 4500, vehicleAutoCropEnabled: false, motorAssistIsolatedCategory: false, liftDetectionEnabled: false },
      metFallback: 3.2,
    },
    ui: { preflightChecks: ['gps_lock', 'baro_cal', 'airspace_notam', 'weather_wind', 'beacon_prompt'] },
    gearAndEpi: { gearCategoryCodes: ['parachute_secours_vol_libre'], epiControlMandatory: true },
  }),

  mergeV4(BASE_ALPI, {
    identity: {
      slugId: 'skydiving_wingsuit',
      legacySport: 'escalade',
      legacyVariantId: 'parachutisme-wingsuit',
      legacySlugAliases: ['parachutisme', 'skydiving', 'wingsuit', 'chute-libre'],
      familyId: 'nautical_wind_glide',
      labelFr: 'Parachutisme & Wingsuit (Log Alti-Baro)',
      shortLabelFr: 'Chute & Wingsuit',
      accentHex: '#3E6B7A',
      environment: 'air',
    },
    acquisition: { pipeline: 'gps_baro_alpine', clActivityType: 'airborne' },
    algorithms: {
      primarySpeedUnit: 'km_per_h',
      secondarySpeedUnit: 'duration_only',
      autoPause: { defaultEnabled: false, lockDisabledBySafety: true, speedThresholdMs: 0, triggerDelayS: 0, resumeDelayS: 0 },
      antiCheat: { leaderboardEligible: false, maxSustainedSpeedKmh: 200, maxInstantSpeedKmh: 300, maxVamMH: 5000, vehicleAutoCropEnabled: false, motorAssistIsolatedCategory: false, liftDetectionEnabled: false },
      metFallback: 3.8,
    },
    ui: { preflightChecks: ['baro_cal', 'airspace_notam', 'weather_wind'] },
    gearAndEpi: { gearCategoryCodes: ['parachute_secours_vol_libre'], epiControlMandatory: true },
  }),

  mergeV4(BASE_MANUAL, {
    identity: {
      slugId: 'fpv_drone_outdoor',
      legacySport: 'rando',
      legacyVariantId: 'drone-fpv-outdoor',
      legacySlugAliases: ['drone-fpv', 'fpv', 'drone-cinema', 'long-range-fpv'],
      familyId: 'nature_science_photo',
      labelFr: 'Drone FPV & Prise de Vue Aérienne Outdoor',
      shortLabelFr: 'Drone FPV',
      accentHex: '#3D6038',
      environment: 'air',
    },
    acquisition: { pipeline: 'manual_import', gpsRequired: false },
    algorithms: { primarySpeedUnit: 'duration_only', loadModelPrimary: 'none_excluded', elevationGainAlgorithm: 'none', metFallback: 2.0 },
    ui: { preflightChecks: ['airspace_notam', 'weather_wind'] },
    gearAndEpi: { gearCategoryCodes: ['sac_lipo_ignifuge_drone', 'camera_action_drone'], epiControlMandatory: true },
  }),

  // ── ESCOUADE 09 : CHEVAL, VANLIFE, OVERLAND & ROUTE (+5) ───────────────────
  mergeV4(BASE_HIKE, {
    identity: {
      slugId: 'equestrian_trail',
      legacySport: 'rando',
      legacyVariantId: 'equitation',
      legacySlugAliases: ['equitation', 'rando-equestre', 'cheval', 'endurance-equestre'],
      familyId: 'overland_vanlife_equestrian',
      labelFr: 'Randonnée Équestre & Voyage à Cheval',
      shortLabelFr: 'Rando Équestre',
      accentHex: '#8F671E',
      mappings: { healthKitActivityType: 'equestrianSports', stravaSportType: 'Workout', garminFitSport: 28 },
    },
    algorithms: {
      primarySpeedUnit: 'km_per_h',
      secondarySpeedUnit: 'min_per_km',
      antiCheat: { leaderboardEligible: false, maxSustainedSpeedKmh: 35, maxInstantSpeedKmh: 55, maxVamMH: 1800, vehicleAutoCropEnabled: true, motorAssistIsolatedCategory: true, liftDetectionEnabled: false },
      metFallback: 5.5,
    },
  }),

  mergeV4(BASE_TREK, {
    identity: {
      slugId: 'vanlife_camper',
      legacySport: 'bivouac',
      legacyVariantId: 'vanlife-camping-car',
      legacySlugAliases: ['vanlife', 'van-amenage', 'camping-car', 'fourgon', 'park4night'],
      familyId: 'overland_vanlife_equestrian',
      labelFr: 'Vanlife, Fourgon Aménagé & Spot Bivouac',
      shortLabelFr: 'Vanlife & Camp',
      accentHex: '#226148',
    },
    acquisition: { motionVehicleDetection: false, offlineTilePreloadRadiusKm: 50 },
    algorithms: {
      primarySpeedUnit: 'km_per_h',
      loadModelPrimary: 'none_excluded',
      antiCheat: { leaderboardEligible: false, maxSustainedSpeedKmh: 130, maxInstantSpeedKmh: 150, maxVamMH: 3000, vehicleAutoCropEnabled: false, motorAssistIsolatedCategory: true, liftDetectionEnabled: false },
      metFallback: 2.0,
    },
    gearAndEpi: { gearCategoryCodes: ['cales_mise_a_niveau_van', 'station_energie_glaciere_van'] },
    privacyAndCompliance: { defaultVisibility: 'private', heatmapEligibleDefault: false },
  }),

  mergeV4(BASE_TREK, {
    identity: {
      slugId: 'overlanding_4x4',
      legacySport: 'bivouac',
      legacyVariantId: 'overlanding-4x4',
      legacySlugAliases: ['overlanding', '4x4', 'piste-4x4', 'raid-4x4', 'tente-de-toit'],
      familyId: 'overland_vanlife_equestrian',
      labelFr: 'Overlanding 4×4 & Pistes d’Expédition',
      shortLabelFr: 'Overland 4×4',
      accentHex: '#8F671E',
    },
    acquisition: { motionVehicleDetection: false, offlineTilePreloadRadiusKm: 80 },
    algorithms: {
      primarySpeedUnit: 'km_per_h',
      loadModelPrimary: 'none_excluded',
      antiCheat: { leaderboardEligible: false, maxSustainedSpeedKmh: 110, maxInstantSpeedKmh: 140, maxVamMH: 3000, vehicleAutoCropEnabled: false, motorAssistIsolatedCategory: true, liftDetectionEnabled: false },
      metFallback: 2.5,
    },
    gearAndEpi: { gearCategoryCodes: ['plaques_desensablage_4x4', 'kit_depannage_overland_vehicule', 'tente_de_toit_vehicule'] },
    privacyAndCompliance: { defaultVisibility: 'private', heatmapEligibleDefault: false },
  }),

  mergeV4(BASE_ROAD_BIKE, {
    identity: {
      slugId: 'moto_trail_adv',
      legacySport: 'velo',
      legacyVariantId: 'moto-trail-adv',
      legacySlugAliases: ['moto-trail', 'adv-moto', 'tet', 'trans-euro-trail', 'enduro-moto'],
      familyId: 'overland_vanlife_equestrian',
      labelFr: 'Moto Trail Adventure (ADV & Pistes TET)',
      shortLabelFr: 'Moto Trail ADV',
      accentHex: '#2C4C5E',
    },
    acquisition: { motionVehicleDetection: false, offlineTilePreloadRadiusKm: 60 },
    algorithms: {
      primarySpeedUnit: 'km_per_h',
      loadModelPrimary: 'none_excluded',
      antiCheat: { leaderboardEligible: false, maxSustainedSpeedKmh: 130, maxInstantSpeedKmh: 160, maxVamMH: 3500, vehicleAutoCropEnabled: false, motorAssistIsolatedCategory: true, liftDetectionEnabled: false },
      metFallback: 3.5,
    },
    privacyAndCompliance: { defaultVisibility: 'followers', heatmapEligibleDefault: false },
  }),

  mergeV4(BASE_ROAD_BIKE, {
    identity: {
      slugId: 'roadtrip_scenic',
      legacySport: 'bivouac',
      legacyVariantId: 'roadtrip-panoramique',
      legacySlugAliases: ['roadtrip', 'route-des-grandes-alpes', 'cols-mythiques', 'scenic-drive'],
      familyId: 'overland_vanlife_equestrian',
      labelFr: 'Roadtrip Panoramique & Cols Mythiques',
      shortLabelFr: 'Roadtrip Route',
      accentHex: '#226148',
    },
    acquisition: { motionVehicleDetection: false, offlineTilePreloadRadiusKm: 50 },
    algorithms: {
      primarySpeedUnit: 'km_per_h',
      loadModelPrimary: 'none_excluded',
      antiCheat: { leaderboardEligible: false, maxSustainedSpeedKmh: 130, maxInstantSpeedKmh: 150, maxVamMH: 3500, vehicleAutoCropEnabled: false, motorAssistIsolatedCategory: true, liftDetectionEnabled: false },
      metFallback: 1.8,
    },
    privacyAndCompliance: { heatmapEligibleDefault: false },
  }),

  // ── ESCOUADE 10 : NATURE, CIEL ÉTOILÉ, FAUNE, PÊCHE & CUEILLETTE (+7) ──────
  mergeV4(BASE_MANUAL, {
    identity: {
      slugId: 'astrophotography_stargazing',
      legacySport: 'bivouac',
      legacyVariantId: 'astrophoto-ciel-etoile',
      legacySlugAliases: ['astrophoto', 'astronomie', 'voie-lactee', 'aurores-boreales', 'stargazing'],
      familyId: 'nature_science_photo',
      labelFr: 'Astrophotographie, Voie Lactée & Aurores',
      shortLabelFr: 'Astrophoto',
      accentHex: '#2C4C5E',
      environment: 'outdoor',
    },
    acquisition: { pipeline: 'gps_outdoor', gpsRequired: false },
    algorithms: { primarySpeedUnit: 'duration_only', loadModelPrimary: 'none_excluded', metFallback: 2.0 },
    environment: { pokedexPromptEnabled: false },
    gearAndEpi: { gearCategoryCodes: ['bague_chauffante_anti_buee', 'appareil_photo_objectifs_filtres', 'lampe_frontale_rechargeable'] },
  }),

  mergeV4(BASE_WALK, {
    identity: {
      slugId: 'landscape_golden_photo',
      legacySport: 'rando',
      legacyVariantId: 'photo-paysage-golden',
      legacySlugAliases: ['photo-paysage', 'golden-hour', 'blue-hour', 'photopills'],
      familyId: 'nature_science_photo',
      labelFr: 'Photographie de Paysage & Golden Hour',
      shortLabelFr: 'Photo Paysage',
      accentHex: '#8F671E',
    },
    algorithms: { primarySpeedUnit: 'duration_only', metFallback: 3.0 },
    gearAndEpi: { gearCategoryCodes: ['appareil_photo_objectifs_filtres'] },
  }),

  mergeV4(BASE_WALK, {
    identity: {
      slugId: 'wildlife_birdwatching',
      legacySport: 'rando',
      legacyVariantId: 'observation-nature',
      legacySlugAliases: ['observation-nature', 'nature_observation', 'ornithologie', 'affut-faune', 'birdwatching', 'pokedex'],
      familyId: 'nature_science_photo',
      labelFr: 'Observation Faune, Ornithologie & Affût',
      shortLabelFr: 'Faune & Oiseaux',
      accentHex: '#3D6038',
    },
    algorithms: { metFallback: 2.8 },
    environment: { pokedexPromptEnabled: true },
    gearAndEpi: { gearCategoryCodes: ['jumelles_observation_faune'] },
    privacyAndCompliance: { defaultVisibility: 'private', epzRadiusMinM: 1000, epzRadiusDefaultM: 2000, heatmapEligibleDefault: false },
  }),

  mergeV4(BASE_WALK, {
    identity: {
      slugId: 'foraging_mycology',
      legacySport: 'rando',
      legacyVariantId: 'cueillette-champignons',
      legacySlugAliases: ['champignons', 'mycologie', 'cepes', 'girolles', 'cueillette-sauvage'],
      familyId: 'nature_science_photo',
      labelFr: 'Cueillette Sauvage & Mycologie (Coins Secrets)',
      shortLabelFr: 'Champignons',
      accentHex: '#3D6038',
    },
    algorithms: { metFallback: 3.2 },
    environment: { pokedexPromptEnabled: true },
    gearAndEpi: { gearCategoryCodes: ['panier_osier_champignons', 'couteau_suisse_multitool'] },
    privacyAndCompliance: { defaultVisibility: 'private', epzRadiusMinM: 1000, epzRadiusDefaultM: 2000, heatmapEligibleDefault: false },
  }),

  mergeV4(BASE_WALK, {
    identity: {
      slugId: 'angling_fishing',
      legacySport: 'kayak',
      legacyVariantId: 'tir-a-larc-chasse-peche',
      legacySlugAliases: ['tir-a-larc-chasse-peche', 'peche', 'peche-mouche', 'tenkara', 'surfcasting'],
      familyId: 'nature_science_photo',
      labelFr: 'Pêche Sportive, Mouche, Lacs Alpins & Bord de Mer',
      shortLabelFr: 'Pêche Sportive',
      accentHex: '#2C4C5E',
      mappings: { healthKitActivityType: 'fishing', stravaSportType: 'Workout' },
    },
    algorithms: { primarySpeedUnit: 'duration_only', metFallback: 3.0 },
    environment: { pokedexPromptEnabled: true },
    gearAndEpi: { gearCategoryCodes: ['kit_peche_nomade_tenkara'] },
    privacyAndCompliance: { defaultVisibility: 'private', heatmapEligibleDefault: false },
  }),

  mergeV4(BASE_TREK, {
    identity: {
      slugId: 'bushcraft_survival',
      legacySport: 'bivouac',
      legacyVariantId: 'bushcraft-survie-douce',
      legacySlugAliases: ['bushcraft', 'survie-douce', 'bivouac-forestier', 'tarpcraft'],
      familyId: 'nature_science_photo',
      labelFr: 'Bushcraft, Vie dans les Bois & Autonomie LNT',
      shortLabelFr: 'Bushcraft',
      accentHex: '#17402C',
    },
    algorithms: { primarySpeedUnit: 'duration_only', metFallback: 3.8 },
    gearAndEpi: { gearCategoryCodes: ['tarp_ultraleger', 'scie_pliante_bushcraft', 'briquet_firesteel_allumettes'] },
    privacyAndCompliance: { defaultVisibility: 'private', heatmapEligibleDefault: false },
  }),

  mergeV4(BASE_HIKE, {
    identity: {
      slugId: 'wild_swimming_hot_springs',
      legacySport: 'rando',
      legacyVariantId: 'baignade-sauvage-sources',
      legacySlugAliases: ['baignade-sauvage', 'wild-swimming', 'sources-chaudes', 'vasques', 'lacs-alpins'],
      familyId: 'swimming_aquatic',
      labelFr: 'Baignade Sauvage, Vasques & Sources Chaudes',
      shortLabelFr: 'Sources & Lacs',
      accentHex: '#226148',
    },
    algorithms: { metFallback: 4.0 },
    gearAndEpi: { gearCategoryCodes: ['maillot_de_bain', 'sandales_bivouac_refuge'] },
  }),

  // ── ESCOUADE 12 : ACCESSIBILITÉ UNIVERSELLE & SANTÉ (+2) ───────────────────
  mergeV4(BASE_TRAIL, {
    identity: {
      slugId: 'visually_impaired_guiding',
      legacySport: 'course',
      legacyVariantId: 'guidage-deficient-visuel',
      legacySlugAliases: ['guidage-aveugle', 'malvoyant', 'binome-guide', 'handisport-visuel'],
      familyId: 'rehab_wellness',
      labelFr: 'Course & Rando Guidée Déficient Visuel (Binôme)',
      shortLabelFr: 'Guidage Binôme',
      accentHex: '#5B7F55',
    },
    algorithms: {
      antiCheat: { leaderboardEligible: false, maxSustainedSpeedKmh: 24, maxInstantSpeedKmh: 34, maxVamMH: 2000, vehicleAutoCropEnabled: true, motorAssistIsolatedCategory: false, liftDetectionEnabled: false },
    },
    ui: { voiceAnnouncementIntervalKmOrMin: { unit: 'km', step: 0.5 } },
    gearAndEpi: { gearCategoryCodes: ['cordelette_guidage_binome'], epiControlMandatory: true },
    privacyAndCompliance: {
      defaultVisibility: 'private',
      rgpdArt9SensitiveHealth: true,
      aiInsightAllowedDefault: false,
      heatmapEligibleDefault: false,
    },
  }),

  mergeV4(BASE_WALK, {
    identity: {
      slugId: 'senior_gentle_longevity',
      legacySport: 'rando',
      legacyVariantId: 'marche-douce-longevite',
      legacySlugAliases: ['marche-douce', 'senior', 'longevite', 'balade-sante', 'bancs-ombre'],
      familyId: 'rehab_wellness',
      labelFr: 'Marche Douce, Longévité & Parcours Ombragés',
      shortLabelFr: 'Marche Douce',
      accentHex: '#5B7F55',
    },
    algorithms: {
      metFallback: 3.0,
      antiCheat: { leaderboardEligible: false, maxSustainedSpeedKmh: 12, maxInstantSpeedKmh: 18, maxVamMH: 900, vehicleAutoCropEnabled: true, motorAssistIsolatedCategory: false, liftDetectionEnabled: false },
    },
    privacyAndCompliance: {
      defaultVisibility: 'private',
      rgpdArt9SensitiveHealth: true,
      aiInsightAllowedDefault: false,
      heatmapEligibleDefault: false,
    },
  }),
];
