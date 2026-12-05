import type {
  DailyWeatherWindow,
  DayPlanB,
  GeoCoord,
  GroundTruthRefuge,
} from './types';

/**
 * Ne transforme pas les ancres de proximité en chemins praticables.
 * Aucun graphe de repli ni état de fermeture vérifié n'est fourni à ce stade.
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
  const { weather, isOutdoor, rehabPainHigh } = params;

  const triggerCondition = rehabPainHigh
    ? 'Douleur articulaire ou fatigue inhabituelle'
    : weather.stormAfterHour != null
      ? `Orage ou rafales > 65 km/h annoncés après ${weather.stormAfterHour}h`
      : isOutdoor
        ? 'Dérive horaire (ETA > coucher du soleil - 45 min) ou dégradation météo'
        : 'Retard transport ou fatigue groupe';

  return {
    label: 'Aucun itinéraire de repli vérifié',
    bailoutCoord: null,
    distanceKm: null,
    durationMin: null,
    triggerCondition,
    shelterKind: null,
    source: 'unverified_fallback',
  };
}
