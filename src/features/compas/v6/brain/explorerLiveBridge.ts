import { loadOfflineFieldPack } from './offlineFieldPack';
import { evaluateRealtimeFieldTrigger } from './realtimeReoptimizer';
import type {
  GeoCoord,
  OfflineFieldPack,
  RealtimeReplanResult,
} from './types';

export interface LiveExplorerTelemetryTick {
  readonly tripId: string;
  readonly currentDayIndex: number;
  readonly coord: GeoCoord;
  readonly currentTimeMin: number;
  readonly observedPaceRatio?: number;
  readonly ridgeWindKmh?: number;
  readonly precipMmH?: number;
  readonly painReported?: boolean;
  readonly waterOrRefugeIssue?: string | null;
  readonly remainingBudgetEur?: number;
}

/**
 * Pont live Explorer v2 <-> Compas Brain V6 (100 % offline-first, 0 €, < 5 ms).
 * Évalue en priorité sécurité > météo > physiologie > eau/refuge > budget
 * à partir du Pack Terrain Offline stocké dans IndexedDB (ou passé en mémoire).
 */
export async function evaluateLiveExplorerTick(
  tick: LiveExplorerTelemetryTick,
  inMemoryPack?: OfflineFieldPack | null
): Promise<RealtimeReplanResult | null> {
  const pack = inMemoryPack ?? (await loadOfflineFieldPack(tick.tripId));
  if (!pack) return null;

  // 1. Priorité absolue : douleur / alerte physiologique terrain
  if (tick.painReported || (tick.observedPaceRatio != null && tick.observedPaceRatio < 0.72)) {
    const res = evaluateRealtimeFieldTrigger(pack, {
      kind: 'physiological_drift',
      currentDayIndex: tick.currentDayIndex,
      currentCoord: tick.coord,
      currentTimeMin: tick.currentTimeMin,
      observedPaceRatio: tick.observedPaceRatio,
      painReported: tick.painReported,
    });
    if (res.triggered) return res;
  }

  // 2. Dégradation météo / orage / vent crête
  if ((tick.ridgeWindKmh ?? 0) >= 65 || (tick.precipMmH ?? 0) >= 8) {
    const res = evaluateRealtimeFieldTrigger(pack, {
      kind: 'weather_storm_alert',
      currentDayIndex: tick.currentDayIndex,
      currentCoord: tick.coord,
      currentTimeMin: tick.currentTimeMin,
      ridgeWindKmh: tick.ridgeWindKmh,
      precipMmH: tick.precipMmH,
    });
    if (res.triggered) return res;
  }

  // 3. Incident eau ou refuge
  if (tick.waterOrRefugeIssue) {
    return evaluateRealtimeFieldTrigger(pack, {
      kind: 'water_or_refuge_incident',
      currentDayIndex: tick.currentDayIndex,
      currentCoord: tick.coord,
      currentTimeMin: tick.currentTimeMin,
      note: tick.waterOrRefugeIssue,
    });
  }

  // 4. Dérive horaire / nuit tombante
  const sunsetCheck = evaluateRealtimeFieldTrigger(pack, {
    kind: 'eta_sunset_drift',
    currentDayIndex: tick.currentDayIndex,
    currentCoord: tick.coord,
    currentTimeMin: tick.currentTimeMin,
    observedPaceRatio: tick.observedPaceRatio,
  });
  if (sunsetCheck.triggered) return sunsetCheck;

  // 5. Alerte budget restant
  if (tick.remainingBudgetEur != null) {
    const budgetCheck = evaluateRealtimeFieldTrigger(pack, {
      kind: 'group_or_budget_shift',
      currentDayIndex: tick.currentDayIndex,
      currentCoord: tick.coord,
      currentTimeMin: tick.currentTimeMin,
      remainingBudgetEur: tick.remainingBudgetEur,
    });
    if (budgetCheck.triggered) return budgetCheck;
  }

  return sunsetCheck;
}
