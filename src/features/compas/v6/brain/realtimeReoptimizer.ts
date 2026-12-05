import { straightLineKm } from '../engine/realPlanAssembler';
import type {
  DayCoupledState,
  OfflineFieldPack,
  RealtimeReplanResult,
  RealtimeTriggerEvent,
} from './types';

/**
 * Ré-optimiseur temps réel 100 % offline-first (0 €, < 150 ms local).
 * Exécute la logique de rolling-horizon replanning sur les 5 déclencheurs terrain
 * à partir du Pack Terrain Offline sans aucune requête réseau.
 */
export function evaluateRealtimeFieldTrigger(
  pack: OfflineFieldPack,
  trigger: RealtimeTriggerEvent
): RealtimeReplanResult {
  const t0 = performance.now();
  const day = pack.days.find((d) => d.dayIndex === trigger.currentDayIndex) ?? null;

  const manualReview = (reason: string): RealtimeReplanResult => ({
    triggered: true,
    latencyMs: Number((performance.now() - t0).toFixed(2)),
    offlineSafe: false,
    action: 'manual_route_review',
    reason,
    updatedDay: null,
    advisory: 'Aucun itinéraire de repli vérifié hors ligne. Le tracé n’a pas été modifié.',
  });

  if (!day) {
    return {
      triggered: false,
      latencyMs: Number((performance.now() - t0).toFixed(2)),
      offlineSafe: true,
      action: 'continue_nominal',
      reason: 'Journée introuvable dans le pack offline.',
      updatedDay: null,
      advisory: 'Aucune modification nécessaire.',
    };
  }

  // 1. Dérive horaire / Nuit tombante : ETA > coucher du soleil - 30 min
  if (trigger.kind === 'eta_sunset_drift') {
    const remainingKm = Math.max(
      0.5,
      straightLineKm(
        trigger.currentCoord.lat,
        trigger.currentCoord.lon,
        day.endCoord.lat,
        day.endCoord.lon
      ) * 1.25
    );
    const paceRatio = Math.max(0.45, trigger.observedPaceRatio ?? 0.85);
    const effectiveSpeedKmh = (3.8 / pack.learningState.paceUpFactor) * paceRatio;
    const projectedEtaMin = trigger.currentTimeMin + Math.round((remainingKm / effectiveSpeedKmh) * 60);

    if (projectedEtaMin > day.sunsetTimeMin - 30) {
      return manualReview('ETA projetée au-delà de la marge de jour.');
    }
  }

  // 2. Dégradation météo / Orage / Vent crête > 65 km/h ou pluie > 8 mm/h
  if (trigger.kind === 'weather_storm_alert') {
    const severeWind = (trigger.ridgeWindKmh ?? 0) >= 65;
    const severeRain = (trigger.precipMmH ?? 0) >= 8;
    if (severeWind || severeRain) {
      return manualReview('Alerte météo : aucun passage alternatif vérifié.');
    }
  }

  // 3. Alerte physiologique terrain (allure < 0.72 x nominal ou douleur signalée)
  if (trigger.kind === 'physiological_drift') {
    const slowPace = (trigger.observedPaceRatio ?? 1) < 0.72;
    if (trigger.painReported) return manualReview('Douleur signalée sur le terrain.');
    if (slowPace) {
      const updatedDay: DayCoupledState = {
        ...day,
        distanceKm: Number((day.distanceKm * 0.7).toFixed(1)),
        elevationGainM: Math.round(day.elevationGainM * 0.65),
        fitScore: Math.max(35, day.fitScore - 20),
      };
      return {
        triggered: true,
        latencyMs: Number((performance.now() - t0).toFixed(2)),
        offlineSafe: true,
        action: 'switch_gentler_mode',
        reason: `Allure observée (${Math.round((trigger.observedPaceRatio ?? 0.7) * 100)} %) sous le seuil de 72 %.`,
        updatedDay,
        advisory: 'Charge indicative réduite ; aucun nouveau tracé vérifié.',
      };
    }
  }

  // 4. Point d'eau à sec / Refuge complet
  if (trigger.kind === 'water_or_refuge_incident') {
    return manualReview(trigger.note ?? 'Incident eau ou refuge signalé.');
  }

  // 5. Contrainte groupe ou budget dépassé > 15 %
  if (
    trigger.kind === 'group_or_budget_shift' &&
    trigger.remainingBudgetEur != null &&
    trigger.remainingBudgetEur < day.dayCostEur * 0.85
  ) {
    return {
      triggered: true,
      latencyMs: Number((performance.now() - t0).toFixed(2)),
      offlineSafe: true,
      action: 'rebalance_remaining_budget',
      reason: `Budget restant (${trigger.remainingBudgetEur} €) inférieur au coût prévu du jour (${day.dayCostEur} €).`,
      updatedDay: {
        ...day,
        dayCostEur: Math.max(25, Math.round(trigger.remainingBudgetEur)),
        remainingBudgetEur: 0,
      },
      advisory: 'Ré-allocation des nuitées restantes vers refuge/gîte économique.',
    };
  }

  return {
    triggered: false,
    latencyMs: Number((performance.now() - t0).toFixed(2)),
    offlineSafe: true,
    action: 'continue_nominal',
    reason: 'Aucun seuil critique franchi.',
    updatedDay: day,
    advisory: 'Itinéraire nominal maintenu.',
  };
}
