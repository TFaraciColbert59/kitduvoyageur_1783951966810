import type { CortexBlackboard, LkdvBrainAgent } from '../../cortex/types';
import {
  evaluateSystem0ActivitySafetyVeto,
  type ActivityEnvironmentSnapshot,
} from '@/lib/activity-intelligence';

export interface WeatherContextInput {
  valleyTempC: number;
  valleyElevationM?: number;
  targetElevationM: number;
  windKmh: number;
  precipMmPerHour?: number;
  stormExpectedAfterHour?: number | null;
  slopeDegrees?: number;
  beraAvalancheRisk?: number; // 1..5
  cloudCoverPct?: number;
  bortleClass?: number; // 1..9
  auroraKpIndex?: number; // 0..9
}

export interface WeatherAssessmentFact {
  altitudeTempC: number;
  effectiveRidgeWindKmh: number;
  windchillC: number;
  avalancheTerrainAlert: boolean;
  nightSkyOpportunity: boolean;
}

/**
 * Gradient thermique adiabatique (-6.5 °C / 1000 m) + accélération Venturi sur crête + Windchill.
 */
export function evaluateMountainWeather(input: WeatherContextInput): WeatherAssessmentFact {
  const deltaAltKm = Math.max(0, (input.targetElevationM - (input.valleyElevationM ?? 500)) / 1000);
  const altitudeTempC = Math.round((input.valleyTempC - 6.5 * deltaAltKm) * 10) / 10;
  const ridgeBoost = input.targetElevationM >= 1800 ? 1.35 : 1.1;
  const effectiveRidgeWindKmh = Math.round(input.windKmh * ridgeBoost);

  const windchillC =
    altitudeTempC <= 10 && effectiveRidgeWindKmh >= 5
      ? Math.round(
          (13.12 +
            0.6215 * altitudeTempC -
            11.37 * Math.pow(effectiveRidgeWindKmh, 0.16) +
            0.3965 * altitudeTempC * Math.pow(effectiveRidgeWindKmh, 0.16)) *
            10
        ) / 10
      : altitudeTempC;

  const avalancheTerrainAlert = (input.slopeDegrees ?? 0) > 30 && (input.beraAvalancheRisk ?? 0) >= 3;
  const nightSkyOpportunity =
    (input.cloudCoverPct ?? 50) <= 25 &&
    ((input.bortleClass ?? 5) <= 3 || (input.auroraKpIndex ?? 0) >= 4);

  return {
    altitudeTempC,
    effectiveRidgeWindKmh,
    windchillC,
    avalancheTerrainAlert,
    nightSkyOpportunity,
  };
}

/**
 * Agent 02 — Météo, Atmosphère & Risques Naturels (Agent Pilote Chantier 1).
 */
export const weatherHazardsAgent: LkdvBrainAgent = {
  id: 'agent-02-weather-hazards',
  version: '1.0.0',
  triggers: ['trip_plan', 'trip_check', 'live_gps', 'gear_check', 'fuzzy_intent'],
  solve(bb: CortexBlackboard): void {
    const activitySlug = typeof bb.context.activitySlug === 'string' ? bb.context.activitySlug : undefined;
    const activityEnv = bb.context.activityEnv as ActivityEnvironmentSnapshot | undefined;
    const weather = bb.context.weather as WeatherContextInput | undefined;

    if (activitySlug) {
      const mergedEnv: ActivityEnvironmentSnapshot = {
        tempC: activityEnv?.tempC ?? weather?.valleyTempC,
        windKmh: activityEnv?.windKmh ?? weather?.windKmh,
        cloudCoverPct: activityEnv?.cloudCoverPct ?? weather?.cloudCoverPct,
        beraLevel:
          activityEnv?.beraLevel ??
          (weather?.beraAvalancheRisk && weather.beraAvalancheRisk >= 1 && weather.beraAvalancheRisk <= 5
            ? (weather.beraAvalancheRisk as 1 | 2 | 3 | 4 | 5)
            : undefined),
        plannedMaxSlopeDeg: activityEnv?.plannedMaxSlopeDeg ?? weather?.slopeDegrees,
        ...activityEnv,
      };
      const sys0 = evaluateSystem0ActivitySafetyVeto(activitySlug, mergedEnv);
      bb.addFact({
        key: 'activity.polymorphic_briefing',
        agentId: this.id,
        value: sys0.briefing,
        confidence: 0.95,
        provenance: 'estimated',
      });
      if (sys0.vetoed && sys0.reasonFr) {
        bb.addVeto({
          code: `activity_system0_${sys0.briefing.slugId}`,
          agentId: this.id,
          tier: 'safety',
          reason: sys0.reasonFr,
        });
        bb.addAction({
          id: `activity-reschedule-${sys0.briefing.slugId}`,
          agentId: this.id,
          resolvesVetoCode: `activity_system0_${sys0.briefing.slugId}`,
          priority: 'safety',
          headline: `Adapter ou reporter la séance (${sys0.briefing.spotConditionBadge.labelFr})`,
          impactSummary: sys0.briefing.safetyRedFlagBanner.titleFr,
          score: 0.99,
          surface: bb.surface,
          patch: { rescheduleSafeWindow: true, activitySlug: sys0.briefing.slugId },
        });
      }
    }

    if (!weather || !Number.isFinite(weather.valleyTempC)) return;

    const assessment = evaluateMountainWeather(weather);

    bb.addFact({
      key: 'weather.assessment',
      agentId: this.id,
      value: assessment,
      confidence: 0.88,
      provenance: 'estimated',
    });
    bb.addFact({
      key: 'weather.night_min_c',
      agentId: this.id,
      value: assessment.altitudeTempC,
      confidence: 0.88,
      provenance: 'estimated',
    });

    if (assessment.avalancheTerrainAlert) {
      bb.addVeto({
        code: 'weather_avalanche_slope_30',
        agentId: this.id,
        tier: 'safety',
        reason: `Pente > 30° (${weather.slopeDegrees}°) avec risque avalanche BERA ${weather.beraAvalancheRisk}/5.`,
      });
      bb.addAction({
        id: 'weather-switch-low-angle',
        agentId: this.id,
        resolvesVetoCode: 'weather_avalanche_slope_30',
        priority: 'safety',
        headline: 'Basculer sur la variante pentes < 28° en forêt',
        impactSummary: `Évite le secteur exposé (pente ${weather.slopeDegrees}°, BERA ${weather.beraAvalancheRisk}/5).`,
        score: 0.99,
        surface: bb.surface,
        patch: { routeRole: 'sheltered', maxSlopeDegrees: 28 },
      });
    }

    if (
      assessment.effectiveRidgeWindKmh >= 65 ||
      (weather.precipMmPerHour ?? 0) >= 8 ||
      (typeof weather.stormExpectedAfterHour === 'number' && weather.stormExpectedAfterHour <= 15)
    ) {
      bb.addVeto({
        code: 'weather_ridge_storm',
        agentId: this.id,
        tier: 'safety',
        reason: `Conditions crête exposées (vent ${assessment.effectiveRidgeWindKmh} km/h, orage prévu ${weather.stormExpectedAfterHour ?? 'imminent'}h).`,
      });
      const safeStart = Math.max(6, Math.floor((weather.stormExpectedAfterHour ?? 14) - 6));
      bb.addAction({
        id: 'weather-shift-before-storm',
        agentId: this.id,
        resolvesVetoCode: 'weather_ridge_storm',
        priority: 'safety',
        headline: `Avancer le départ à ${safeStart}h00 ou basculer en vallée abritée`,
        impactSummary: `Évite rafales ${assessment.effectiveRidgeWindKmh} km/h et orage prévu dès ${weather.stormExpectedAfterHour ?? 14}h.`,
        score: 0.96,
        surface: bb.surface,
        patch: { departHour: safeStart, routeRole: 'sheltered' },
      });
    } else if (assessment.nightSkyOpportunity) {
      bb.addAction({
        id: 'weather-sky-window',
        agentId: this.id,
        priority: 'tip',
        headline:
          (weather.auroraKpIndex ?? 0) >= 4
            ? `Fenêtre aurores boréales active (Kp ${weather.auroraKpIndex}, ciel clair)`
            : `Ciel nocturne exceptionnel (Bortle ${weather.bortleClass ?? 2})`,
        impactSummary: 'Ajouter un point d’observation crépusculaire hors pollution lumineuse.',
        score: 0.84,
        surface: bb.surface,
        patch: { addSkyWindow: true },
      });
    }
  },
};
