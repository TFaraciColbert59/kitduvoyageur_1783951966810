import { straightLineKm } from '../engine/realPlanAssembler';
import type {
  DailyWeatherWindow,
  DayPlanB,
  GeoCoord,
  GroundTruthRefuge,
} from './types';

/**
 * Génère un Plan B / échappatoire géolocalisée déterministe (0 €) pour chaque journée.
 * Cherche dans l'ordre : ancre vallée/gare la plus proche -> refuge gardé -> repli routier.
 */
export function buildDayPlanB(params: {
  dayIndex: number;
  stageTitle: string;
  stageCoord: GeoCoord;
  weather: DailyWeatherWindow;
  escapeAnchors: GeoCoord[];
  refuges: GroundTruthRefuge[];
  isOutdoor: boolean;
  rehabPainHigh: boolean;
}): DayPlanB {
  const { stageCoord, weather, escapeAnchors, refuges, isOutdoor, rehabPainHigh } = params;

  const triggerCondition = rehabPainHigh
    ? 'Douleur articulaire ou fatigue inhabituelle'
    : weather.stormAfterHour != null
      ? `Orage ou rafales > 65 km/h annoncés après ${weather.stormAfterHour}h`
      : isOutdoor
        ? 'Dérive horaire (ETA > coucher du soleil - 45 min) ou dégradation météo'
        : 'Retard transport ou fatigue groupe';

  let bestAnchor: { coord: GeoCoord; distKm: number; kind: DayPlanB['shelterKind'] } | null = null;

  for (const anchor of escapeAnchors) {
    const distKm = straightLineKm(stageCoord.lat, stageCoord.lon, anchor.lat, anchor.lon);
    if (distKm <= 18 && (!bestAnchor || distKm < bestAnchor.distKm)) {
      bestAnchor = {
        coord: anchor,
        distKm,
        kind: isOutdoor ? 'valley_station' : 'hotel_center',
      };
    }
  }

  if (!bestAnchor && refuges.length > 0) {
    for (const ref of refuges) {
      const distKm = straightLineKm(stageCoord.lat, stageCoord.lon, ref.lat, ref.lon);
      if (distKm <= 12 && (!bestAnchor || distKm < bestAnchor.distKm)) {
        bestAnchor = {
          coord: { lat: ref.lat, lon: ref.lon, label: ref.name },
          distKm,
          kind: 'refuge',
        };
      }
    }
  }

  if (bestAnchor) {
    const distanceKm = Number(Math.max(1.2, bestAnchor.distKm).toFixed(1));
    const speedKmh = isOutdoor ? 3.8 : 12;
    return {
      label: `Échappatoire vers ${bestAnchor.coord.label ?? 'vallée / gare proche'}`,
      bailoutCoord: bestAnchor.coord,
      distanceKm,
      durationMin: Math.max(15, Math.round((distanceKm / speedKmh) * 60)),
      triggerCondition,
      shelterKind: bestAnchor.kind,
      source: 'verified_anchor',
    };
  }

  // Aucune ancre réelle trouvée -> marqué explicitement `unverified_fallback` (ne passe PAS l'invariant dur outdoor)
  const fallbackCoord: GeoCoord = {
    lat: stageCoord.lat,
    lon: stageCoord.lon,
    label: `Échappatoire à confirmer — ${params.stageTitle}`,
  };
  return {
    label: isOutdoor
      ? `Échappatoire non vérifiée depuis ${params.stageTitle} (à confirmer avant départ)`
      : `Alternative centre — ${params.stageTitle}`,
    bailoutCoord: fallbackCoord,
    distanceKm: isOutdoor ? 0 : 2.0,
    durationMin: isOutdoor ? 0 : 20,
    triggerCondition,
    shelterKind: isOutdoor ? 'road_access' : 'hotel_center',
    source: 'unverified_fallback',
  };
}
