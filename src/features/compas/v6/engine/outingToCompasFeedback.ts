/**
 * Chantier 2B — Fermeture de la Boucle Retour :
 * Sortie GPS Explorer → Calibration Kalman & LinUCB Compas + Usure Kit + Carnet.
 *
 * Module pur (client + serveur, zéro dépendance Node).
 */

import { LINUCB_DIM } from '../brain/onlineLearner';
import type { CompasV6Plan } from '../types';

export interface OutingTelemetryInput {
  sessionId?: string | null;
  title?: string;
  sport?: string;
  distanceKm: number;
  movingS: number;
  elevGainM: number;
  elevLossM?: number;
  maxAltitudeM?: number | null;
  rpe?: number;
  locationLabel?: string;
  weatherLabel?: string | null;
}

export interface GearWearDelta {
  /** Points d'usure normalisés (0..100) générés par cette sortie */
  wearPoints: number;
  /** Kilomètres équivalents terrain pondérés par le dénivelé */
  equivalentKm: number;
  /** Vrai si la sortie impose un contrôle matériel (semelles, étanchéité, fixations) */
  heavyTerrain: boolean;
  /** Conseil d'entretien synthétique pour Kit Studio */
  maintenanceHint: string | null;
}

export interface OutingCompasFeedbackPayload {
  tripId: string | null;
  hikeSessionId: string | null;
  dayNumber: number;
  eventType: 'telemetry_calibrated';
  contextVector: number[];
  reward: number;
  predictedDurationSec: number;
  observedDurationSec: number;
  slopeBucket: 'up' | 'down' | 'mixed';
  packKg: number;
  gpsNoiseFiltered: boolean;
  outingMetrics: {
    distanceKm: number;
    elevGainM: number;
    movingS: number;
    rpe: number;
    sport: string;
    gearWearPoints: number;
    equivalentKm: number;
  };
  metadata: {
    source: 'explorer_gps_handoff';
    title: string;
    locationLabel: string;
    maintenanceHint: string | null;
    kitItemCount: number;
  };
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0.5;
  return Math.max(0, Math.min(1, v));
}

function isUuid(v: string | null | undefined): v is string {
  return Boolean(
    v &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v)
  );
}

/**
 * Calcule l'usure matérielle (points + km équivalents) d'une sortie GPS
 * pour alimenter Kit Studio et l'état d'entretien du sac.
 */
export function computeGearWearDeltaFromOuting(input: {
  distanceKm: number;
  elevGainM: number;
  sport?: string;
}): GearWearDelta {
  const dist = Math.max(0, Number.isFinite(input.distanceKm) ? input.distanceKm : 0);
  const elev = Math.max(0, Number.isFinite(input.elevGainM) ? input.elevGainM : 0);
  const sport = (input.sport ?? 'rando').toLowerCase();

  const terrainFactor =
    sport === 'trail' || sport === 'escalade'
      ? 1.25
      : sport === 'ski'
        ? 1.15
        : sport === 'velo'
          ? 0.55
          : 1.0;

  const equivalentKm = Number(((dist + elev / 100) * terrainFactor).toFixed(1));
  const wearPoints = Math.min(100, Math.max(1, Math.round(equivalentKm * 0.9)));
  const heavyTerrain = equivalentKm >= 22 || elev >= 1100;

  let maintenanceHint: string | null = null;
  if (heavyTerrain) {
    maintenanceHint =
      sport === 'velo'
        ? 'Sortie engagée : vérifie la transmission, les plaquettes et la pression des pneus.'
        : 'Sortie engagée : contrôle les semelles, les coutures du sac et sèche bien les membranes.';
  } else if (equivalentKm >= 12) {
    maintenanceHint = 'Pense à aérer ton équipement et rincer la poche à eau après cette sortie.';
  }

  return {
    wearPoints,
    equivalentKm,
    heavyTerrain,
    maintenanceHint,
  };
}

/**
 * Transforme une sortie GPS terminée dans Explorer en payload de rétroaction
 * prêt pour `POST /api/compas/feedback` (Kalman 1D + LinUCB + usure Kit).
 */
export function buildOutingFeedbackPayload(
  outing: OutingTelemetryInput,
  activePlan?: CompasV6Plan | null
): OutingCompasFeedbackPayload | null {
  const distanceKm = Math.max(0, Number.isFinite(outing.distanceKm) ? outing.distanceKm : 0);
  const movingS = Math.max(0, Math.round(Number.isFinite(outing.movingS) ? outing.movingS : 0));
  const elevGainM = Math.max(0, Math.round(Number.isFinite(outing.elevGainM) ? outing.elevGainM : 0));
  const elevLossM = Math.max(0, Math.round(Number.isFinite(outing.elevLossM ?? 0) ? (outing.elevLossM ?? 0) : 0));

  // Ignore les micro-sorties non représentatives (< 200 m ou < 60 s)
  if (distanceKm < 0.2 || movingS < 60) return null;

  const sport = (outing.sport ?? 'rando').toLowerCase();
  const rpe = Math.max(1, Math.min(10, Math.round(outing.rpe ?? 5)));

  // Baseline Naismith cohérente avec le moteur biomécanique Compas
  const baseFlatKmh = sport === 'velo' ? 18 : sport === 'trail' || sport === 'course' ? 7.5 : 4.2;
  const baseClimbMh = sport === 'velo' ? 650 : sport === 'trail' ? 550 : 350;
  const predictedDurationSec = Math.max(
    60,
    Math.round((distanceKm / baseFlatKmh) * 3600 + (elevGainM / baseClimbMh) * 3600)
  );

  const climbDensity = elevGainM / Math.max(0.5, distanceKm);
  const slopeBucket: 'up' | 'down' | 'mixed' =
    climbDensity >= 45 ? 'up' : elevLossM > elevGainM * 1.45 ? 'down' : 'mixed';

  // Estimation du poids du sac depuis le kit actif Compas (ou 6.5 kg par défaut rando)
  const kitWeightKg =
    activePlan && activePlan.totalKitWeightG > 0
      ? Math.max(1, Math.min(30, Number((activePlan.totalKitWeightG / 1000).toFixed(1))))
      : sport === 'bivouac'
        ? 11
        : sport === 'trail'
          ? 2.5
          : 6.5;

  // Reward doux basé sur le ressenti (effort maîtrisé = reward positif élevé)
  const reward = Number(
    Math.max(-0.5, Math.min(0.9, rpe <= 7 ? 0.65 - (rpe - 4) * 0.05 : 0.35 - (rpe - 7) * 0.2)).toFixed(2)
  );

  // Vecteur contextuel 8D aligné sur LINUCB_DIM
  const rawContext = [
    clamp01(distanceKm / 30),
    clamp01(elevGainM / 1500),
    clamp01((outing.maxAltitudeM ?? 800) / 3000),
    clamp01(rpe / 10),
    clamp01(kitWeightKg / 18),
    sport === 'bivouac' ? 0.9 : sport === 'trail' ? 0.75 : 0.55,
    outing.weatherLabel && /pluie|orage|neige|vent/i.test(outing.weatherLabel) ? 0.85 : 0.3,
    clamp01(movingS / (6 * 3600)),
  ];
  const contextVector = Array.from({ length: LINUCB_DIM }, (_, idx) =>
    Number((rawContext[idx] ?? 0.5).toFixed(3))
  );

  const wear = computeGearWearDeltaFromOuting({ distanceKm, elevGainM, sport });

  return {
    tripId: isUuid(activePlan?.tripId) ? activePlan.tripId : null,
    hikeSessionId: isUuid(outing.sessionId) ? outing.sessionId : null,
    dayNumber: 1,
    eventType: 'telemetry_calibrated',
    contextVector,
    reward,
    predictedDurationSec,
    observedDurationSec: movingS,
    slopeBucket,
    packKg: kitWeightKg,
    gpsNoiseFiltered: true,
    outingMetrics: {
      distanceKm: Number(distanceKm.toFixed(2)),
      elevGainM,
      movingS,
      rpe,
      sport,
      gearWearPoints: wear.wearPoints,
      equivalentKm: wear.equivalentKm,
    },
    metadata: {
      source: 'explorer_gps_handoff',
      title: (outing.title ?? 'Sortie Explorer').slice(0, 120),
      locationLabel: (outing.locationLabel ?? '').slice(0, 120),
      maintenanceHint: wear.maintenanceHint,
      kitItemCount: activePlan?.kit?.length ?? 0,
    },
  };
}

/**
 * Enrichit le brouillon de Carnet généré après une sortie Explorer avec le
 * contexte du voyage Compas actif (titre, lien tripId, comparaison prévu vs réel).
 */
export function enrichCarnetPrefillWithCompasTrip(
  carnetPrefill: Record<string, unknown>,
  activePlan?: CompasV6Plan | null
): Record<string, unknown> {
  if (!activePlan) return carnetPrefill;
  const existingDesc =
    typeof carnetPrefill.description === 'string' ? carnetPrefill.description : '';
  const compasNote = `Voyage préparé avec Compas · ${activePlan.title} (${activePlan.destination}, ${activePlan.durationDays} j)`;
  const nextDescription = existingDesc.includes('Compas')
    ? existingDesc
    : [existingDesc, compasNote].filter(Boolean).join('\n\n').slice(0, 1000);

  return {
    ...carnetPrefill,
    ...(activePlan.tripId ? { compasTripId: activePlan.tripId } : {}),
    description: nextDescription,
  };
}
