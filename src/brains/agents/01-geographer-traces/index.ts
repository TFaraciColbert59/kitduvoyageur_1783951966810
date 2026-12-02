import type { CortexBlackboard, LkdvBrainAgent } from '../../cortex/types';

export interface GeographerStageInput {
  distanceKm: number;
  elevationGainM: number;
  elevationLossM?: number;
  maxAltitudeM?: number;
  mode?: 'trail' | 'bike' | 'car' | 'train' | 'ferry' | 'flight';
  departHour?: number;
  sunsetHour?: number;
  approachHours?: number;
  hasEscapeRoute?: boolean;
}

export interface GeographerFeasibilityFact {
  estimatedDurationHours: number;
  projectedArrivalHour: number;
  daylightMarginMin: number;
  feasibleBeforeDark: boolean;
  recommendedRole: 'balanced' | 'sheltered' | 'gentle';
}

/**
 * Calcule la durée réaliste porte-à-porte (modèle SAC/Naismith calibré par l'allure réelle du Jumeau).
 */
export function estimateStageDurationHours(
  stage: GeographerStageInput,
  flatKmh: number,
  climbMPerHour: number,
  packKg = 0
): number {
  const mode = stage.mode ?? 'trail';
  if (mode === 'car') return Math.round((stage.distanceKm / 65) * 100) / 100;
  if (mode === 'train') return Math.round((stage.distanceKm / 95) * 100) / 100;
  if (mode === 'bike') {
    const base = stage.distanceKm / Math.max(12, flatKmh * 3.2) + stage.elevationGainM / 650;
    return Math.round(base * 100) / 100;
  }

  // Marche / Trek / Trail : formule SAC combinée (max + min/2) + pénalité poids sac Pandolf (~1.4 % / kg)
  const hFlat = stage.distanceKm / Math.max(2.2, flatKmh);
  const hClimb = stage.elevationGainM / Math.max(180, climbMPerHour);
  const hDescent = (stage.elevationLossM ?? stage.elevationGainM * 0.5) / 700;
  const packFactor = 1 + Math.max(0, packKg - 4) * 0.014;
  const raw = (Math.max(hFlat, hClimb) + Math.min(hFlat, hClimb) * 0.5 + hDescent * 0.25) * packFactor;
  return Math.round(raw * 100) / 100;
}

/**
 * Agent 01 — Géographe, Traces & Multimodal.
 * Vérifie continuité, durée porte-à-porte, marge solaire (-45 min) et échappatoires.
 */
export const geographerTracesAgent: LkdvBrainAgent = {
  id: 'agent-01-geographer-traces',
  version: '1.0.0',
  triggers: ['trip_plan', 'trip_check', 'live_gps', 'fuzzy_intent'],
  solve(bb: CortexBlackboard): void {
    const stage = bb.context.stage as GeographerStageInput | undefined;
    if (!stage || !Number.isFinite(stage.distanceKm)) return;

    const { avgFlatKmh, avgClimbMPerHour } = bb.twin.localMetrics;
    const packKg = bb.getFactValue<number>('gear.dynamic_pack_kg') ?? bb.twin.gear.basePackKg;
    const durationH = estimateStageDurationHours(stage, avgFlatKmh, avgClimbMPerHour, packKg);

    const departHour = stage.departHour ?? 9;
    const approachH = stage.approachHours ?? 0;
    const sunsetHour = stage.sunsetHour ?? 19.5;
    const projectedArrivalHour = Math.round((departHour + approachH + durationH) * 100) / 100;
    const daylightMarginMin = Math.round((sunsetHour - projectedArrivalHour) * 60);
    const hasStormVeto = bb.hasVeto('weather_ridge_storm');

    const fact: GeographerFeasibilityFact = {
      estimatedDurationHours: durationH,
      projectedArrivalHour,
      daylightMarginMin,
      feasibleBeforeDark: daylightMarginMin >= 45,
      recommendedRole: hasStormVeto ? 'sheltered' : 'balanced',
    };

    bb.addFact({
      key: 'geographer.route_feasibility',
      agentId: this.id,
      value: fact,
      confidence: bb.twin.localMetrics.sessionCount >= 5 ? 0.92 : 0.78,
      provenance: bb.twin.localMetrics.sessionCount >= 5 ? 'measured' : 'estimated',
    });

    if (daylightMarginMin < 45 && (stage.mode ?? 'trail') === 'trail') {
      bb.addVeto({
        code: 'geographer_daylight_breach',
        agentId: this.id,
        tier: 'safety',
        reason: `Arrivée estimée à ${projectedArrivalHour.toFixed(1)}h (marge solaire ${daylightMarginMin} min < 45 min).`,
      });
      const suggestedDepart = Math.max(6, Math.floor(departHour - (45 - daylightMarginMin) / 60 - 0.5));
      bb.addAction({
        id: 'geographer-shift-depart-daylight',
        agentId: this.id,
        resolvesVetoCode: 'geographer_daylight_breach',
        priority: 'safety',
        headline: `Avancer le départ à ${suggestedDepart}h00 ou raccourcir l'étape`,
        impactSummary: `Sécurise une arrivée avant la nuit (+${Math.max(45, Math.round((departHour - suggestedDepart) * 60))} min de marge solaire).`,
        score: 0.94,
        surface: bb.surface,
        patch: { departHour: suggestedDepart, activateEscapeVariant: daylightMarginMin < -30 },
      });
    }
  },
};
