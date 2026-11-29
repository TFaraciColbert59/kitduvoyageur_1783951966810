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
      const updatedDay: DayCoupledState = {
        ...day,
        endCoord: day.planB.bailoutCoord,
        distanceKm: day.planB.distanceKm,
        estimatedDurationMin: day.planB.durationMin,
        arrivalTimeMin: trigger.currentTimeMin + day.planB.durationMin,
      };
      return {
        triggered: true,
        latencyMs: Number((performance.now() - t0).toFixed(2)),
        offlineSafe: true,
        action: 'activate_plan_b',
        reason: `ETA projetée dépassant la marge solaire de 30 min avant la nuit.`,
        updatedDay,
        advisory: `Bascule immédiate recommandée : ${day.planB.label} (${day.planB.distanceKm} km, ~${day.planB.durationMin} min).`,
      };
    }
  }

  // 2. Dégradation météo / Orage / Vent crête > 65 km/h ou pluie > 8 mm/h
  if (trigger.kind === 'weather_storm_alert') {
    const severeWind = (trigger.ridgeWindKmh ?? 0) >= 65;
    const severeRain = (trigger.precipMmH ?? 0) >= 8;
    if (severeWind || severeRain) {
      const action = trigger.currentTimeMin < 660 ? 'shift_col_earlier' : 'activate_plan_b';
      const updatedDay: DayCoupledState =
        action === 'activate_plan_b'
          ? {
              ...day,
              endCoord: day.planB.bailoutCoord,
              distanceKm: day.planB.distanceKm,
              estimatedDurationMin: day.planB.durationMin,
              arrivalTimeMin: trigger.currentTimeMin + day.planB.durationMin,
            }
          : {
              ...day,
              startTimeMin: Math.max(360, day.startTimeMin - 60),
              arrivalTimeMin: Math.max(480, day.arrivalTimeMin - 60),
            };
      return {
        triggered: true,
        latencyMs: Number((performance.now() - t0).toFixed(2)),
        offlineSafe: true,
        action,
        reason: `Alerte météo terrain (vent ${trigger.ridgeWindKmh ?? 0} km/h, pluie ${trigger.precipMmH ?? 0} mm/h).`,
        updatedDay,
        advisory:
          action === 'activate_plan_b'
            ? `Évacuation abritée activée : ${day.planB.label}.`
            : `Passage de crête avancé de 60 min avant la dégradation.`,
      };
    }
  }

  // 3. Alerte physiologique terrain (allure < 0.72 x nominal ou douleur signalée)
  if (trigger.kind === 'physiological_drift') {
    const slowPace = (trigger.observedPaceRatio ?? 1) < 0.72;
    if (slowPace || trigger.painReported) {
      const updatedDay: DayCoupledState = {
        ...day,
        distanceKm: Number((day.distanceKm * 0.7).toFixed(1)),
        elevationGainM: Math.round(day.elevationGainM * 0.65),
        fitScore: trigger.painReported ? Math.min(day.fitScore, 25) : Math.max(35, day.fitScore - 20),
      };
      return {
        triggered: true,
        latencyMs: Number((performance.now() - t0).toFixed(2)),
        offlineSafe: true,
        action: trigger.painReported ? 'activate_plan_b' : 'switch_gentler_mode',
        reason: trigger.painReported
          ? 'Douleur signalée sur le terrain : priorité sécurité.'
          : `Allure observée (${Math.round((trigger.observedPaceRatio ?? 0.7) * 100)} %) sous le seuil de 72 %.`,
        updatedDay,
        advisory: trigger.painReported
          ? `Arrêt de l'effort recommandé — rejoindre ${day.planB.label}.`
          : `Mode Doux activé : réduction de 30 % de la distance et du D+ restants.`,
      };
    }
  }

  // 4. Point d'eau à sec / Refuge complet
  if (trigger.kind === 'water_or_refuge_incident') {
    const nearestWater = pack.waterPoints
      .map((pt) => ({
        pt,
        distKm: straightLineKm(trigger.currentCoord.lat, trigger.currentCoord.lon, pt.lat, pt.lon),
      }))
      .sort((a, b) => a.distKm - b.distKm)[0];

    const nearestRefuge = pack.refuges
      .map((r) => ({
        coord: { lat: r.lat, lon: r.lon, label: r.name },
        distKm: straightLineKm(trigger.currentCoord.lat, trigger.currentCoord.lon, r.lat, r.lon),
      }))
      .sort((a, b) => a.distKm - b.distKm)[0];

    const target = nearestWater && nearestWater.distKm <= 8 ? nearestWater.pt : nearestRefuge?.coord ?? day.planB.bailoutCoord;
    return {
      triggered: true,
      latencyMs: Number((performance.now() - t0).toFixed(2)),
      offlineSafe: true,
      action: 'reroute_water_or_shelter',
      reason: trigger.note ?? 'Incident eau ou refuge signalé.',
      updatedDay: { ...day, endCoord: target },
      advisory: `Détour local calculé hors-ligne vers ${target.label ?? 'point alternatif le plus proche'}.`,
    };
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
