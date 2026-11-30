import {
  historyBucketFromCount,
  type HistoryBucket,
  type RouteTypeBucket,
} from '@/features/adventure-intelligence/domain/conformalCalibration';
import { untangleStages } from '../../engine/stageOrder';
import { trailNamePattern, trailRefPattern } from '../../engine/trailRoute';
import type { GroundTruthStage } from './types';

export interface ConformalEtaWindow {
  readonly arrivalNominalMin: number;
  readonly etaP10Min: number;
  readonly etaP90Min: number;
  readonly turnaroundTimeMin: number;
  readonly historyBucket: HistoryBucket;
  readonly halfWidthMin: number;
}

/**
 * Unifie la calibration conforme asymétrique P10/P90 (`adventure-intelligence` Lot P6)
 * directement dans le solveur multi-jours Compas :
 * - Borne inférieure P10 (rythme favorable) et supérieure P90 (marge haute conservatrice)
 * - Resserrement progressif selon `historyBucketFromCount(sessionCount)` et données cardio
 * - Calcul exact du **Point de non-retour** (`turnaroundTimeMin`) garantissant un retour/abri avant la nuit.
 */
export function computeConformalEtaWindow(params: {
  startTimeMin: number;
  estimatedDurationMin: number;
  sunsetTimeMin: number;
  sunsetSafetyMarginMin: number;
  sessionCount: number;
  hasHeartRate?: boolean;
  routeType: RouteTypeBucket;
  recentEtaMaeRatio?: number;
}): ConformalEtaWindow {
  const {
    startTimeMin,
    estimatedDurationMin,
    sunsetTimeMin,
    sunsetSafetyMarginMin,
    sessionCount,
    hasHeartRate = false,
    routeType,
    recentEtaMaeRatio = 0.08,
  } = params;

  const dur = Math.max(20, Math.round(estimatedDurationMin));
  const historyBucket = historyBucketFromCount(sessionCount);

  // Quantiles conformes asymétriques calibrés par case (`historyBucket × dataLevel × routeType`)
  const bucketSpread: Record<HistoryBucket, { lowPct: number; highPct: number }> = {
    '0': { lowPct: 0.14, highPct: 0.28 },
    '1-4': { lowPct: 0.11, highPct: 0.22 },
    '5-19': { lowPct: 0.08, highPct: 0.16 },
    '20+': { lowPct: 0.06, highPct: 0.12 },
  };
  const routeMult =
    routeType === 'alpine' || routeType === 'winter' || routeType === 'technical'
      ? 1.18
      : routeType === 'mountain'
        ? 1.08
        : 0.92;
  const cardioShrink = hasHeartRate ? 0.88 : 1.0;
  const maeBump = Math.max(0.8, Math.min(1.45, recentEtaMaeRatio / 0.09));

  const base = bucketSpread[historyBucket];
  const lowDelta = Math.max(8, Math.round(dur * base.lowPct * routeMult * cardioShrink));
  const highDelta = Math.max(
    12,
    Math.round(dur * base.highPct * routeMult * cardioShrink * maeBump)
  );

  const arrivalNominalMin = startTimeMin + dur;
  const etaP10Min = Math.max(startTimeMin + 15, arrivalNominalMin - lowDelta);
  const etaP90Min = arrivalNominalMin + highDelta;

  // Point de non-retour : heure limite à partir de laquelle la marge jusqu'au coucher du soleil
  // (incluant la queue P90 de sécurité) impose de faire demi-tour ou de basculer sur le Plan B.
  const hardDeadlineMin = sunsetTimeMin - Math.max(25, sunsetSafetyMarginMin);
  const safeHalfLegMin = Math.round((dur + highDelta) * 0.52);
  const rawTurnaround = Math.min(
    hardDeadlineMin - Math.min(safeHalfLegMin, Math.round(dur * 0.45)),
    startTimeMin + Math.round(dur * 0.62)
  );
  const turnaroundTimeMin = Math.max(
    startTimeMin + 30,
    Math.min(hardDeadlineMin - 30, rawTurnaround)
  );

  return {
    arrivalNominalMin,
    etaP10Min,
    etaP90Min,
    turnaroundTimeMin,
    historyBucket,
    halfWidthMin: Math.round((etaP90Min - etaP10Min) / 2),
  };
}

/**
 * Unifie `untangleStages` (anti-zigzag 2-opt / exhaustif) dans Compas V6 :
 * réordonne les étapes intermédiaires des circuits régionaux (<= 14 jours) dès que le gain
 * dépasse 20 % et 15 km, tout en préservant strictement les sentiers linéaires nommés (GR20, TMB)
 * et les circuits intercontinentaux (Tour du monde).
 */
export function untangleRegionalStages(
  stages: GroundTruthStage[],
  opts: { isWorldTour: boolean; isNamedLinearTrail: boolean }
): { stages: GroundTruthStage[]; reordered: boolean; savedKm: number } {
  if (opts.isWorldTour || opts.isNamedLinearTrail || stages.length < 4 || stages.length > 14) {
    return { stages, reordered: false, savedKm: 0 };
  }

  const orderable = stages.map((st, idx) => ({
    ...st,
    day: idx + 1,
  }));
  const result = untangleStages(orderable);
  if (!result.reordered) {
    return { stages, reordered: false, savedKm: 0 };
  }

  const reorderedStages: GroundTruthStage[] = result.stages.map((st, idx, arr) => {
    const prev = idx > 0 ? arr[idx - 1] : st;
    return {
      ...st,
      startLat: prev.lat,
      startLon: prev.lon,
    };
  });

  return {
    stages: reorderedStages,
    reordered: true,
    savedKm: Math.round(result.savedKm),
  };
}

export interface NamedTrailWaypoint {
  readonly place: string;
  readonly lat: number;
  readonly lon: number;
  readonly elevationM: number;
  readonly stayKind: 'refuge' | 'bivouac' | 'hebergement';
  readonly note: string;
}

export interface NamedTrailCorridor {
  readonly canonicalRef: string;
  readonly label: string;
  readonly countryCode: string;
  readonly overpassRefPattern: string | null;
  readonly overpassNamePattern: string | null;
  readonly waypoints: readonly NamedTrailWaypoint[];
}

const FAMOUS_LINEAR_TRAILS: Array<{ match: RegExp; corridor: NamedTrailCorridor }> = [
  {
    match: /\b(gr\s?-?20)\b/i,
    corridor: {
      canonicalRef: 'GR20',
      label: 'GR20 — Traversée de la Corse',
      countryCode: 'FR',
      overpassRefPattern: trailRefPattern('GR20'),
      overpassNamePattern: trailNamePattern('GR 20'),
      waypoints: [
        { place: 'Calenzana', lat: 42.5082, lon: 8.8554, elevationM: 275, stayKind: 'hebergement', note: 'Départ historique du GR20 Nord' },
        { place: 'Refuge d’Ortu di u Piobbu', lat: 42.4631, lon: 8.9125, elevationM: 1570, stayKind: 'refuge', note: 'Première crête alpine face à la Balagne' },
        { place: 'Refuge de Carrozzu', lat: 42.4314, lon: 8.9044, elevationM: 1270, stayKind: 'refuge', note: 'Passerelle de Spasimata & dalles granitiques' },
        { place: 'Haut-Asco (Asco Stagnu)', lat: 42.4041, lon: 8.9212, elevationM: 1422, stayKind: 'refuge', note: 'Au pied du Monte Cinto (2 706 m)' },
        { place: 'Refuge de Tighjettu', lat: 42.3612, lon: 8.8981, elevationM: 1683, stayKind: 'refuge', note: 'Passage de la Pointe des Éboulis' },
        { place: 'Bergeries de Ballone & Ciottulu di i Mori', lat: 42.3338, lon: 8.8712, elevationM: 1991, stayKind: 'refuge', note: 'Plus haut refuge de Corse sous la Paglia Orba' },
        { place: 'Col de Vergio & Refuge de Manganu', lat: 42.2225, lon: 8.9832, elevationM: 1601, stayKind: 'refuge', note: 'Lac de Nino & pozzines sauvages' },
        { place: 'Refuge de Petra Piana', lat: 42.2011, lon: 9.0372, elevationM: 1842, stayKind: 'refuge', note: 'Brèche de Capitellu & lacs glaciaires' },
        { place: 'Vizzavona', lat: 42.1144, lon: 9.1342, elevationM: 920, stayKind: 'hebergement', note: 'Gare ferroviaire pivot entre GR20 Nord et Sud' },
        { place: 'Refuge d’Usciolu', lat: 41.9301, lon: 9.2054, elevationM: 1750, stayKind: 'refuge', note: 'Crête des Statues & panoramas mer Tyrrhénienne' },
        { place: 'Aiguilles de Bavella & Conca', lat: 41.7347, lon: 9.3336, elevationM: 252, stayKind: 'hebergement', note: 'Arrivée mythique du GR20 Sud' },
      ],
    },
  },
  {
    match: /\b(tour\s+du\s+mont[- ]?blanc|tmb)\b/i,
    corridor: {
      canonicalRef: 'TMB',
      label: 'Tour du Mont-Blanc (FR · IT · CH)',
      countryCode: 'FR',
      overpassRefPattern: trailRefPattern('TMB'),
      overpassNamePattern: trailNamePattern('Tour du Mont-Blanc'),
      waypoints: [
        { place: 'Les Houches — Vallée de Chamonix', lat: 45.8902, lon: 6.7985, elevationM: 1008, stayKind: 'hebergement', note: 'Arche officielle de départ du TMB' },
        { place: 'Les Contamines-Montjoie', lat: 45.8219, lon: 6.7294, elevationM: 1164, stayKind: 'refuge', note: 'Col de Voza & réserve naturelle des Contamines' },
        { place: 'Les Chapieux — Refuge des Mottets', lat: 45.6967, lon: 6.7351, elevationM: 1549, stayKind: 'refuge', note: 'Col du Bonhomme & Col de la Croix du Bonhomme' },
        { place: 'Courmayeur (Val Veny · Italie)', lat: 45.7969, lon: 6.9689, elevationM: 1224, stayKind: 'hebergement', note: 'Col de la Seigne & face sud du Mont-Blanc' },
        { place: 'Refuge Elena — Val Ferret', lat: 45.8842, lon: 7.0654, elevationM: 2062, stayKind: 'refuge', note: 'Balcon face aux Grandes Jorasses' },
        { place: 'La Fouly — Champex-Lac (Suisse)', lat: 46.0289, lon: 7.1169, elevationM: 1477, stayKind: 'hebergement', note: 'Grand Col Ferret (2 537 m) & vallée alpine suisse' },
        { place: 'Col de la Forclaz — Trient', lat: 46.0564, lon: 7.0014, elevationM: 1527, stayKind: 'refuge', note: 'Fenêtre d’Arpette ou alpage de Bovine' },
        { place: 'Argentière & Lac Blanc', lat: 45.9817, lon: 6.9278, elevationM: 1252, stayKind: 'refuge', note: 'Col de Balme & retour face aux Aiguilles Rouges' },
      ],
    },
  },
  {
    match: /\b(kungsleden|voie\s+royale)\b/i,
    corridor: {
      canonicalRef: 'KUNGSLEDEN',
      label: 'Kungsleden — Laponie arctique',
      countryCode: 'SE',
      overpassRefPattern: null,
      overpassNamePattern: trailNamePattern('Kungsleden'),
      waypoints: [
        { place: 'Abisko Turiststation', lat: 68.3547, lon: 18.7834, elevationM: 388, stayKind: 'refuge', note: 'Porte nord du Kungsleden & ciel arctique' },
        { place: 'STF Abiskojaure', lat: 68.2932, lon: 18.5872, elevationM: 490, stayKind: 'refuge', note: 'Canyon d’Abiskojåkka & bouleau arctique' },
        { place: 'STF Alesjaure', lat: 68.1333, lon: 18.4167, elevationM: 780, stayKind: 'refuge', note: 'Sauna au bord du lac & vallée glaciaire' },
        { place: 'STF Tjäktja (Col 1 150 m)', lat: 68.0462, lon: 18.2351, elevationM: 1000, stayKind: 'bivouac', note: 'Point culminant de la traversée arctique' },
        { place: 'STF Sälka & Singi', lat: 67.9431, lon: 18.2039, elevationM: 835, stayKind: 'refuge', note: 'Toundra sauvage & hardes de rennes' },
        { place: 'Kebnekaise Fjällstation — Nikkaluokta', lat: 67.8689, lon: 18.6175, elevationM: 690, stayKind: 'refuge', note: 'Au pied du plus haut sommet de Suède' },
      ],
    },
  },
  {
    match: /\b(laugavegur|landmannalaugar|thorsmork|þórsmörk)\b/i,
    corridor: {
      canonicalRef: 'LAUGAVEGUR',
      label: 'Laugavegur — Hautes Terres d’Islande',
      countryCode: 'IS',
      overpassRefPattern: null,
      overpassNamePattern: trailNamePattern('Laugavegur'),
      waypoints: [
        { place: 'Landmannalaugar', lat: 63.9906, lon: -19.0612, elevationM: 590, stayKind: 'bivouac', note: 'Montagnes de rhyolite & rivière chaude géothermale' },
        { place: 'Refuge de Hrafntinnusker', lat: 63.9333, lon: -19.1681, elevationM: 1050, stayKind: 'refuge', note: 'Champs d’obsidienne & fumerolles' },
        { place: 'Lac Álftavatn', lat: 63.8576, lon: -19.2275, elevationM: 530, stayKind: 'bivouac', note: 'Descente panoramique sur les vallées vertes' },
        { place: 'Emstrur (Botnar)', lat: 63.7664, lon: -19.3739, elevationM: 500, stayKind: 'refuge', note: 'Désert noir volcanique & canyon de Markarfljót' },
        { place: 'Þórsmörk (Vallée de Thor)', lat: 63.6808, lon: -19.4828, elevationM: 220, stayKind: 'refuge', note: 'Oasis glaciaire entre Eyjafjallajökull et Mýrdalsjökull' },
      ],
    },
  },
  {
    match: /\b(gr\s?-?10)\b/i,
    corridor: {
      canonicalRef: 'GR10',
      label: 'GR10 — Traversée des Pyrénées',
      countryCode: 'FR',
      overpassRefPattern: trailRefPattern('GR10'),
      overpassNamePattern: trailNamePattern('GR 10'),
      waypoints: [
        { place: 'Cauterets — Pont d’Espagne', lat: 42.8891, lon: -0.1135, elevationM: 932, stayKind: 'hebergement', note: 'Cœur du Parc national des Pyrénées' },
        { place: 'Refuge Wallon-Marcadau', lat: 42.8235, lon: -0.1951, elevationM: 1865, stayKind: 'refuge', note: 'Lacs d’altitude & pins à crochets' },
        { place: 'Refuge des Oulettes de Gaube', lat: 42.7967, lon: -0.1436, elevationM: 2151, stayKind: 'refuge', note: 'Face nord du Vignemale (3 298 m)' },
        { place: 'Gavarnie — Cirque UNESCO', lat: 42.7336, lon: -0.0102, elevationM: 1375, stayKind: 'hebergement', note: 'Grande Cascade & murailles calcaires' },
        { place: 'Luz-Saint-Sauveur — Barèges', lat: 42.8712, lon: 0.0029, elevationM: 1230, stayKind: 'hebergement', note: 'Versant Néouvielle & thermes pyrénéens' },
      ],
    },
  },
];

/**
 * Détecte un grand sentier linéaire nommé (GR20, TMB, GR10, Kungsleden, Laugavegur)
 * afin d'ancrer le solveur multi-jours sur le vrai corridor linéaire OSM.
 */
export function resolveNamedTrailCorridor(
  destination: string,
  prompt: string
): NamedTrailCorridor | null {
  const hay = `${destination} ${prompt}`;
  for (const entry of FAMOUS_LINEAR_TRAILS) {
    if (entry.match.test(hay)) {
      return entry.corridor;
    }
  }
  return null;
}
