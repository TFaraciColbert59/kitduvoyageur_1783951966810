import type { CompasActivity } from '../../engine/compasModel';
import type { ResolvedTripIntent } from '../engine/deductionEngine';
import type {
  CompasV6BookingOffer,
  CompasV6Day,
  UserFusionContext,
} from '../types';

/** Machine à états explicite d'un plan d'aventure Compas Brain V6. */
export type PlanLifecycleState =
  | 'DRAFT'
  | 'VERIFIED'
  | 'ABSTAINED'
  | 'LOCKED_PRE_TRIP'
  | 'ACTIVE_FIELD'
  | 'REPLANNING'
  | 'COMPLETED'
  | 'ABORTED';

/** Vetos de sécurité durs (non contournables par les préférences ou l'IA). */
export type HardSafetyVeto =
  | 'rehab_pain_high'
  | 'storm'
  | 'high_altitude_unacclimatized'
  | 'bivouac_thermal_unsafe'
  | 'unsupported_technical_domain'
  | 'impossible_door_to_door_window';

/** Rôle d'une variante d'itinéraire (aligné sur ObjectiveWeights::for_role de lkdv-route-core). */
export type RouteVariantRole = 'recommended' | 'safer_sheltered' | 'gentler_comfort';

/** Contrat d'activité longue durée : bornes physiques, ressources et exclusions. */
export interface ActivityContract {
  readonly family:
    | 'trekking_hiking'
    | 'bivouac_autonomy'
    | 'cycling_bikepacking'
    | 'city_multimodal'
    | 'roadtrip_vanlife';
  readonly maxDailyKmByLevel: Record<'debut' | 'regulier' | 'aguerri', number>;
  readonly maxDailyDplusByLevel: Record<'debut' | 'regulier' | 'aguerri', number>;
  readonly defaultPackBaseKg: number;
  readonly waterCapacityL: number;
  readonly sunsetSafetyMarginMin: number;
  readonly requiresPlanB: boolean;
  readonly allowsBivouac: boolean;
  readonly maxSacGradeByLevel: Record<'debut' | 'regulier' | 'aguerri', number>;
}

/** Instantané physiologique unifié issu d'Explorer v2 (hike_sessions + readiness + trainingLoad). */
export interface PhysiologySnapshot {
  readonly source: 'explorer_v2' | 'cold_start_prior';
  readonly sessionCount: number;
  readonly ctl: number;
  readonly atl: number;
  readonly tsb: number;
  readonly acwr: number;
  readonly readinessScore: number; // 0..100
  readonly acclimatizedAltitudeM: number;
  readonly bodyMassKg: number;
  readonly rehabPainHigh: boolean;
  readonly hardVetoes: HardSafetyVeto[];
}

/** Instantané matériel issu de Kit Studio (product_ownership + materiel_kits + historique). */
export interface GearReadinessSnapshot {
  readonly basePackKg: number;
  readonly bivouacCapable: boolean;
  readonly sleepingBagComfortC: number | null;
  readonly sleepingBagLimitC: number | null;
  readonly waterCarryCapacityL: number;
  readonly wornOutItems: Array<{
    readonly itemId: string;
    readonly label: string;
    readonly wearRatio: number;
    readonly critical: boolean;
  }>;
}

/** Capacité de groupe calibrée sur le maillon contraignant. */
export interface GroupCapacitySnapshot {
  readonly size: number;
  readonly weakestLevel: 'debut' | 'regulier' | 'aguerri';
  readonly maxDailyKm: number;
  readonly maxDailyDplusM: number;
  readonly maxSacGrade: number;
  readonly minBudgetPerPersonEur: number | null;
  readonly hasMixedLevels: boolean;
}

/** État d'apprentissage continu par utilisateur (Kalman 1D + LinUCB d=16). */
export interface UserLearningState {
  readonly solverVersion: string;
  readonly paceUpFactor: number; // [0.60, 1.65]
  readonly paceUpVar: number;
  readonly paceDownFactor: number; // [0.60, 1.65]
  readonly paceDownVar: number;
  readonly packSensitivity: number; // [0.70, 1.50]
  readonly calibrationSessionsCount: number;
  readonly linucbAInv: number[][]; // 16x16
  readonly linucbB: number[]; // 16
  readonly linucbUpdatesCount: number;
  readonly recentEtaMaeRatio: number;
}

export interface GeoCoord {
  readonly lat: number;
  readonly lon: number;
  readonly label?: string | null;
}

/** Étape ancrée dans la vérité terrain PostGIS / OSM. */
export interface GroundTruthStage {
  readonly id: string;
  readonly name: string;
  readonly startLat?: number;
  readonly startLon?: number;
  readonly lat: number;
  readonly lon: number;
  readonly distanceKm: number;
  readonly elevationGainM: number;
  readonly elevationLossM: number;
  readonly maxAltitudeM: number;
  readonly sacGrade: number; // 1..6 (T1..T6)
  readonly surface: 'paved' | 'trail' | 'gravel' | 'rock_scree' | 'snow_ice';
  readonly waterPointsCount: number;
  readonly maxDryStretchKm: number;
  readonly shelterAvailable: boolean;
  readonly bivouacAllowed: boolean;
  readonly resupplyAvailable: boolean;
  readonly stayName: string | null;
  readonly stayKind: 'bivouac' | 'refuge' | 'hebergement';
  readonly stayPriceEur: number | null;
  readonly description?: string | null;
  readonly source: 'postgis' | 'osm' | 'seed_verified';
}

/** Refuge vérifié issu de `map_refuges`. */
export interface GroundTruthRefuge {
  readonly id: string;
  readonly name: string;
  readonly lat: number;
  readonly lon: number;
  readonly altitudeM: number | null;
  readonly isGuarded: boolean;
  readonly openMonths: number[] | null;
  readonly capacity: number | null;
}

/** Fenêtre météo et solaire journalière (Open-Meteo + NOAA offline). */
export interface DailyWeatherWindow {
  readonly dateIso: string;
  readonly minTempC: number;
  readonly maxTempC: number;
  readonly precipitationMm: number;
  readonly maxWindKmh: number;
  readonly stormAfterHour: number | null;
  readonly sunriseMin: number; // minutes depuis minuit
  readonly sunsetMin: number; // minutes depuis minuit
  readonly daylightMin: number;
  readonly isForecastLive: boolean;
}

export interface GroundTruthBundle {
  readonly originCoord: GeoCoord;
  readonly destCoord: GeoCoord;
  readonly approachKm: number;
  readonly approachDurationMin: number;
  readonly egressDurationMin: number;
  readonly approachMode: 'flight' | 'train' | 'car' | 'foot';
  readonly candidateStages: GroundTruthStage[];
  readonly refuges: GroundTruthRefuge[];
  readonly waterPoints: GeoCoord[];
  readonly escapeAnchors: GeoCoord[];
  readonly morOffers: CompasV6BookingOffer[];
  readonly weatherByDay: DailyWeatherWindow[];
}

/** Entrée unifiée du cerveau Compas Brain V6 (7 domaines LKDV). */
export interface UnifiedBrainInput {
  readonly intent: ResolvedTripIntent;
  readonly fusion: UserFusionContext;
  readonly physiology: PhysiologySnapshot;
  readonly gear: GearReadinessSnapshot;
  readonly group: GroupCapacitySnapshot;
  readonly learningState: UserLearningState;
  readonly groundTruth: GroundTruthBundle;
  readonly lockedDays?: number[];
  readonly technicalDomainFlag?: 'glacier_alpinism' | 'standard';
}

/** Plan B / échappatoire géolocalisée pour une journée. */
export interface DayPlanB {
  readonly label: string;
  readonly bailoutCoord: GeoCoord | null;
  readonly distanceKm: number | null;
  readonly durationMin: number | null;
  readonly triggerCondition: string;
  readonly shelterKind: 'valley_station' | 'refuge' | 'road_access' | 'hotel_center' | null;
  /** verified_anchor est historique : une coordonnée n'est pas une preuve de chemin. */
  readonly source: 'verified_anchor' | 'unverified_fallback';
}

/** Vecteur d'état S_d propagé de J_1 à J_D. */
export interface DayCoupledState {
  readonly dayIndex: number; // 1..D
  readonly dateIso: string;
  readonly startCoord: GeoCoord;
  readonly endCoord: GeoCoord;
  readonly startTimeMin: number;
  readonly arrivalTimeMin: number;
  /** Intervalle conforme asymétrique [P10, P90] (minutes depuis minuit, Lot P6 unifié). */
  readonly etaP10Min?: number;
  readonly etaP90Min?: number;
  /** Heure limite de demi-tour / point de non-retour avant la nuit (minutes depuis minuit). */
  readonly turnaroundTimeMin?: number;
  readonly sunsetTimeMin: number;
  readonly availableWindowMin: number;
  readonly estimatedDurationMin: number;
  readonly distanceKm: number;
  readonly elevationGainM: number;
  readonly elevationLossM: number;
  readonly maxAltitudeM: number;
  readonly sleepAltitudeM: number;
  readonly fatigueMetabolic: number;
  readonly fatigueEccentric: number;
  readonly fatigueTotal: number;
  readonly acclimatizedAltM: number;
  readonly packWeightKg: number;
  readonly hydrationLiters: number;
  readonly waterResupplyOk: boolean;
  readonly sleepRecoveryFactor: number;
  readonly dayCostEur: number;
  readonly remainingBudgetEur: number;
  readonly fitScore: number; // 0..100
  readonly planB: DayPlanB;
}

export interface InvariantCheckResult {
  readonly id:
    | 'spatial_continuity'
    | 'daylight_window'
    | 'physiological_viability'
    | 'gear_thermal_coherence'
    | 'water_resupply_autonomy'
    | 'budget_envelope'
    | 'plan_b_availability';
  readonly passed: boolean;
  readonly severity: 'hard' | 'soft';
  readonly detail: string;
}

export interface CopilotBriefing {
  readonly mode: 'opencode_go' | 'deterministic_fallback';
  readonly model: string | null;
  readonly summary: string;
  readonly dailyNotes: string[];
  readonly localTraps?: string[];
  readonly curatedGems?: Array<{ readonly day: number; readonly name: string; readonly why: string }>;
  readonly gearTip?: string | null;
  readonly sanitizedForContributor: boolean;
}

/** Patch structuré de contraintes produit par le Copilote Replan (1 phrase -> solveur). */
export interface ReplanConstraintPatch {
  readonly targetDay?: number | null;
  readonly scaleEffortFactor?: number | null; // ex. 0.70 pour alléger de 30 %
  readonly budgetDeltaEur?: number | null;    // ex. -150 pour réduire le budget
  readonly nightsOverride?: 'bivouac' | 'refuge' | 'hebergement' | 'mixte' | null;
  readonly paceOverride?: 'tranquille' | 'normal' | 'soutenu' | null;
  readonly addNote?: string | null;
  readonly explanation: string;
}

export interface RouteVariantSummary {
  readonly role: RouteVariantRole;
  readonly label: string;
  readonly totalKm: number;
  readonly totalDplusM: number;
  readonly estimatedBudgetEur: number;
  readonly maxFatigue: number;
  readonly linucbScore: number;
  readonly contextVector: number[]; // dim 16
}

/** Plan multi-jours vérifié et certifié par Compas Brain V6. */
export interface VerifiedMultiDayPlan {
  readonly lifecycleState: PlanLifecycleState;
  readonly solverVersion: string;
  readonly solveTimeMs: number;
  readonly abstained: boolean;
  readonly abstentionReason: string | null;
  readonly activeVetoes: HardSafetyVeto[];
  readonly days: Array<CompasV6Day & { state: DayCoupledState; fitScore: number }>;
  readonly variants: RouteVariantSummary[];
  readonly invariants: {
    readonly allPassed: boolean;
    readonly hardPassed: boolean;
    readonly checks: InvariantCheckResult[];
  };
  readonly tradeoffs: string[];
  readonly copilotBriefing: CopilotBriefing;
  readonly contextVector: number[]; // dim 16
}

/** Événement de rétroaction pour la boucle d'auto-apprentissage. */
export interface BrainFeedbackEvent {
  readonly eventType:
    | 'step_completed'
    | 'step_edited'
    | 'step_skipped'
    | 'plan_b_triggered'
    | 'booking_confirmed'
    | 'carnet_rated'
    | 'telemetry_calibrated'
    | 'gear_incident'
    | 'variant_chosen';
  readonly contextVector: number[]; // dim 16
  readonly rejectedContextVector?: number[]; // pour mise à jour Bradley-Terry
  readonly reward: number; // [-1, 1]
  readonly predictedDurationSec?: number;
  readonly observedDurationSec?: number;
  readonly slopeBucket?: 'up' | 'down' | 'mixed';
  readonly packKg?: number;
  readonly gpsNoiseFiltered?: boolean;
  readonly metadata?: Record<string, unknown>;
}

/** Déclencheur temps réel terrain (offline-first). */
export interface RealtimeTriggerEvent {
  readonly kind:
    | 'eta_sunset_drift'
    | 'weather_storm_alert'
    | 'physiological_drift'
    | 'water_or_refuge_incident'
    | 'group_or_budget_shift';
  readonly currentDayIndex: number;
  readonly currentCoord: GeoCoord;
  readonly currentTimeMin: number;
  readonly observedPaceRatio?: number; // ex. 0.68 = 32 % plus lent
  readonly ridgeWindKmh?: number;
  readonly precipMmH?: number;
  readonly painReported?: boolean;
  readonly remainingBudgetEur?: number;
  readonly note?: string;
}

export interface RealtimeReplanResult {
  readonly triggered: boolean;
  readonly latencyMs: number;
  readonly offlineSafe: boolean;
  readonly action:
    | 'continue_nominal'
    | 'activate_plan_b'
    | 'shift_col_earlier'
    | 'switch_gentler_mode'
    | 'reroute_water_or_shelter'
    | 'manual_route_review'
    | 'rebalance_remaining_budget';
  readonly reason: string;
  readonly updatedDay: DayCoupledState | null;
  readonly advisory: string;
}

/** Pack offline sérialisé dans IndexedDB avant départ terrain. */
export interface OfflineFieldPack {
  readonly schemaVersion: 1;
  readonly tripId: string;
  readonly generatedAtIso: string;
  readonly destination: string;
  readonly activity: CompasActivity;
  readonly days: DayCoupledState[];
  readonly refuges: GroundTruthRefuge[];
  readonly waterPoints: GeoCoord[];
  readonly escapeAnchors: GeoCoord[];
  readonly weatherByDay: DailyWeatherWindow[];
  readonly learningState: Pick<
    UserLearningState,
    'paceUpFactor' | 'paceDownFactor' | 'packSensitivity'
  >;
}

/** Point de décision explicable affiché sur le tracé 3D et ouvert sur place dans Compas. */
export interface RouteDecisionNode {
  readonly id: string;
  readonly day: number;
  readonly lat: number;
  readonly lon: number;
  readonly kind:
    | 'scenic_detour'
    | 'grocery_resupply'
    | 'club_outing'
    | 'activity_gem'
    | 'water_point'
    | 'plan_b'
    | 'social_post'
    | 'social_story'
    | 'pokedex_spotted'
    | 'bivouac_spot'
    | 'petit_plaisir';
  readonly title: string;
  readonly badge: string;
  readonly whyChosen: string;
  readonly impactLabel: string;
  readonly alternative: {
    readonly label: string;
    readonly deltaKm: number;
    readonly deltaDplusM: number;
    readonly deltaMin: number;
  };
  readonly externalUrl?: string | null;
  readonly provenanceBadge?: string | null;
  readonly costDeltaEur?: number | null;
  readonly timeSlot?: string | null;
  readonly mediaUrl?: string | null;
  readonly postId?: string | null;
  readonly discoveryActivityId?: string | null;
  readonly activityType?: string | null;
  readonly author?: {
    id: string;
    name: string;
    avatarUrl: string | null;
    relation: 'ami' | 'club' | 'communaute';
  } | null;
  readonly storyUser?: {
    id: string;
    name: string;
    avatarUrl?: string;
    time?: string;
    slides: Array<{
      image: string;
      caption?: string;
      storyId?: string;
      mediaType?: 'image' | 'video';
    }>;
  } | null;
  readonly pokedex?: {
    taxonId: number;
    commonName: string;
    scientificName: string;
    kingdom: string;
    photoUrl: string | null;
    observedAt?: string | null;
  } | null;
}

/** Résumé compact attaché au payload SSE `CompasV6Plan` pour l'UI sans rupture de schéma. */
export interface CompasBrainPlanMetadata {
  readonly solverVersion: string;
  readonly lifecycleState: PlanLifecycleState;
  readonly solveTimeMs: number;
  readonly abstained: boolean;
  readonly abstentionReason: string | null;
  readonly activeVetoes: HardSafetyVeto[];
  readonly invariantsAllPassed: boolean;
  readonly invariants: InvariantCheckResult[];
  readonly dayStates: DayCoupledState[];
  readonly variants: RouteVariantSummary[];
  readonly tradeoffs: string[];
  readonly copilotBriefing: CopilotBriefing;
  readonly decisionNodes?: RouteDecisionNode[];
}
