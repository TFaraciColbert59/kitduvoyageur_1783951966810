import type { RouteSport } from '@/features/adventure-prep/routeProfiles';
import type { MapPin as ExplorerMapPin } from '../../map/MapStage';

export interface ElevationSamplePoint {
  lon: number;
  lat: number;
  distKm: number;
}

export interface ElevationProfilePoint {
  lon: number;
  lat: number;
  distKm: number;
  elevationM: number;
  gradePct: number;
}

export type RouteDifficultyLevel = 'Facile' | 'Modéré' | 'Soutenu' | 'Exigeant';

export interface ElevationExtremum {
  lon: number;
  lat: number;
  distKm: number;
  elevationM: number;
}

export interface ElevationProfileStats {
  points: ElevationProfilePoint[];
  totalDistKm: number;
  gainM: number;
  lossM: number;
  minM: number;
  maxM: number;
  avgM: number;
  highestPoint: ElevationExtremum;
  lowestPoint: ElevationExtremum;
  maxGradePct: number;
  avgClimbGradePct: number;
  climbDistKm: number;
  flatDistKm: number;
  descentDistKm: number;
  effortKm: number;
  difficulty: RouteDifficultyLevel;
}

export interface RoutePhysioMetrics {
  effortKm: number;
  ibpIndex: number;
  estimatedKcal: number;
  estimatedWaterL: number;
  naismithMin: number;
  etaLabel: string;
  packPenaltyPct: number;
}

export interface RouteNearbyPoi {
  id: string;
  name: string;
  kind: string;
  lat: number;
  lon: number;
  distAlongKm: number;
  offsetM: number;
}

const EARTH_RADIUS_KM = 6371;

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return EARTH_RADIUS_KM * c;
}

/**
 * Evenly samples up to `maxSamples` coordinates along a GeoJSON LineString
 * (`[lon, lat][]`), preserving first and last vertices plus cumulative distance.
 */
export function sampleRouteCoordinates(
  coords: ReadonlyArray<[number, number]>,
  maxSamples = 56,
): ElevationSamplePoint[] {
  const valid = coords.filter(
    (c): c is [number, number] =>
      Array.isArray(c) &&
      c.length >= 2 &&
      Number.isFinite(c[0]) &&
      Number.isFinite(c[1]) &&
      Math.abs(c[1]) <= 90 &&
      Math.abs(c[0]) <= 180,
  );
  if (valid.length < 2) return [];

  const cumDist: number[] = [0];
  for (let i = 1; i < valid.length; i += 1) {
    const prev = valid[i - 1];
    const curr = valid[i];
    cumDist.push(cumDist[i - 1] + haversineKm(prev[1], prev[0], curr[1], curr[0]));
  }

  const limit = Math.max(2, Math.min(100, maxSamples));
  if (valid.length <= limit) {
    return valid.map((c, idx) => ({
      lon: c[0],
      lat: c[1],
      distKm: Number(cumDist[idx].toFixed(3)),
    }));
  }

  const sampled: ElevationSamplePoint[] = [];
  const lastIdx = valid.length - 1;
  for (let i = 0; i < limit; i += 1) {
    const rawIdx = Math.round((i * lastIdx) / (limit - 1));
    const c = valid[rawIdx];
    sampled.push({
      lon: c[0],
      lat: c[1],
      distKm: Number(cumDist[rawIdx].toFixed(3)),
    });
  }
  return sampled;
}

export function classifyRouteDifficulty(totalDistKm: number, gainM: number): RouteDifficultyLevel {
  const effortScore = totalDistKm + gainM / 100;
  if (effortScore >= 32 || gainM >= 1300) return 'Exigeant';
  if (effortScore >= 18 || gainM >= 650) return 'Soutenu';
  if (effortScore >= 9 || gainM >= 250) return 'Modéré';
  return 'Facile';
}

/**
 * Builds rich elevation statistics (D+, D-, min/max/avg, highest/lowest coords,
 * climb/flat/descent split, max & avg climb grade, effort-km, difficulty) from
 * sampled coordinates and `/api/elevation` altitudes.
 */
export function computeElevationStats(
  samples: ReadonlyArray<ElevationSamplePoint>,
  elevations: ReadonlyArray<number>,
): ElevationProfileStats | null {
  if (samples.length < 2 || elevations.length < samples.length) return null;

  let gainM = 0;
  let lossM = 0;
  let minM = Infinity;
  let maxM = -Infinity;
  let sumM = 0;
  let maxGradePct = 0;
  let climbDistKm = 0;
  let flatDistKm = 0;
  let descentDistKm = 0;
  let climbGradeWeighted = 0;
  let highestIdx = 0;
  let lowestIdx = 0;

  const points: ElevationProfilePoint[] = [];

  for (let i = 0; i < samples.length; i += 1) {
    const ele = elevations[i];
    if (!Number.isFinite(ele)) return null;
    sumM += ele;
    if (ele < minM) {
      minM = ele;
      lowestIdx = i;
    }
    if (ele > maxM) {
      maxM = ele;
      highestIdx = i;
    }

    let gradePct = 0;
    if (i > 0) {
      const prevEle = elevations[i - 1];
      const deltaM = ele - prevEle;
      const segDistKm = Math.max(0, samples[i].distKm - samples[i - 1].distKm);
      const segDistM = Math.max(15, segDistKm * 1000);

      // Small 1.5m deadband avoids DEM micro-jitter inflating D+ on flat segments.
      if (deltaM > 1.5) gainM += deltaM;
      else if (deltaM < -1.5) lossM += Math.abs(deltaM);

      gradePct = Math.max(-45, Math.min(45, (deltaM / segDistM) * 100));
      if (Math.abs(gradePct) > maxGradePct) {
        maxGradePct = Math.abs(gradePct);
      }

      if (gradePct >= 2) {
        climbDistKm += segDistKm;
        climbGradeWeighted += gradePct * segDistKm;
      } else if (gradePct <= -2) {
        descentDistKm += segDistKm;
      } else {
        flatDistKm += segDistKm;
      }
    }

    points.push({
      lon: samples[i].lon,
      lat: samples[i].lat,
      distKm: samples[i].distKm,
      elevationM: Math.round(ele),
      gradePct: Number(gradePct.toFixed(1)),
    });
  }

  const totalDistKm = samples[samples.length - 1].distKm;
  const roundedGain = Math.round(gainM);
  const effortKm = Number((totalDistKm + roundedGain / 100).toFixed(1));

  return {
    points,
    totalDistKm: Number(totalDistKm.toFixed(2)),
    gainM: roundedGain,
    lossM: Math.round(lossM),
    minM: Math.round(minM),
    maxM: Math.round(maxM),
    avgM: Math.round(sumM / samples.length),
    highestPoint: {
      lon: samples[highestIdx].lon,
      lat: samples[highestIdx].lat,
      distKm: Number(samples[highestIdx].distKm.toFixed(1)),
      elevationM: Math.round(elevations[highestIdx]),
    },
    lowestPoint: {
      lon: samples[lowestIdx].lon,
      lat: samples[lowestIdx].lat,
      distKm: Number(samples[lowestIdx].distKm.toFixed(1)),
      elevationM: Math.round(elevations[lowestIdx]),
    },
    maxGradePct: Math.round(maxGradePct),
    avgClimbGradePct: climbDistKm > 0.05 ? Number((climbGradeWeighted / climbDistKm).toFixed(1)) : 0,
    climbDistKm: Number(climbDistKm.toFixed(1)),
    flatDistKm: Number(flatDistKm.toFixed(1)),
    descentDistKm: Number(descentDistKm.toFixed(1)),
    effortKm,
    difficulty: classifyRouteDifficulty(totalDistKm, roundedGain),
  };
}

/**
 * Computes real physiological & field metrics (calories, hydration, Naismith ETA,
 * IBP-style effort index, pack load penalty) from route geometry, sport & pack weight.
 */
export function computeRoutePhysioMetrics(params: {
  distanceKm: number;
  gainM: number;
  sport: RouteSport;
  speedKmH: number;
  packWeightKg: number;
  ebike?: boolean;
  now?: Date;
}): RoutePhysioMetrics {
  const { distanceKm, gainM, sport, speedKmH, packWeightKg, ebike = false, now = new Date() } = params;
  const safeDist = Math.max(0, distanceKm);
  const safeGain = Math.max(0, gainM);
  const safePack = Math.max(0, Math.min(35, packWeightKg));

  // Pack load penalty (~1.4% slower per kg above 4 kg for foot, ~0.6% for bike)
  const excessKg = Math.max(0, safePack - 4);
  const packPenaltyPct = Math.round(excessKg * (sport === 'marche' ? 1.4 : 0.6));
  const effectiveSpeed = Math.max(1.5, speedKmH * (1 - packPenaltyPct / 100));

  // Naismith / Munter combined time estimate
  const flatMin = (safeDist / effectiveSpeed) * 60;
  const climbRateMPerMin = sport === 'marche' ? 10 : ebike ? 24 : 14;
  const naismithMin = Math.round(flatMin + safeGain / climbRateMPerMin);

  // Caloric expenditure (72 kg reference + pack weight)
  const totalMassKg = 72 + safePack;
  const kcalPerKmKg = sport === 'marche' ? 0.85 : ebike ? 0.32 : 0.55;
  const climbKcal = (totalMassKg * safeGain * 9.81) / (4184 * 0.24);
  const estimatedKcal = Math.round(safeDist * totalMassKg * kcalPerKmKg + (ebike ? climbKcal * 0.5 : climbKcal));

  // Hydration estimate (~0.55 L/h base + extra for elevation & pack load)
  const hours = naismithMin / 60;
  const waterRateLPerH = sport === 'marche' ? 0.55 : 0.65;
  const estimatedWaterL = Number(
    Math.max(0.5, hours * waterRateLPerH * (1 + packPenaltyPct / 200)).toFixed(1),
  );

  const effortKm = Number((safeDist + safeGain / 100).toFixed(1));
  const ibpIndex = Math.round(safeDist * 1.4 + safeGain * 0.055);

  const etaDate = new Date(now.getTime() + naismithMin * 60_000);
  const etaLabel = `${String(etaDate.getHours()).padStart(2, '0')}h${String(etaDate.getMinutes()).padStart(2, '0')}`;

  return {
    effortKm,
    ibpIndex,
    estimatedKcal,
    estimatedWaterL,
    naismithMin,
    etaLabel,
    packPenaltyPct,
  };
}

const USEFUL_POI_KINDS = new Set([
  'water',
  'refuge',
  'bivouac',
  'summit',
  'viewpoint',
  'access',
  'shelter',
  'spring',
]);

/**
 * Finds useful Explorer POIs located within `maxDistanceM` of the drafted polyline
 * and returns them sorted by distance along the route.
 */
export function findPoisAlongRoute(
  coords: ReadonlyArray<[number, number]>,
  pois: ReadonlyArray<ExplorerMapPin>,
  maxDistanceM = 350,
  maxResults = 8,
): RouteNearbyPoi[] {
  if (coords.length < 2 || pois.length === 0) return [];
  const samples = sampleRouteCoordinates(coords, 64);
  if (samples.length < 2) return [];

  const maxKm = maxDistanceM / 1000;
  const matched: RouteNearbyPoi[] = [];

  for (const poi of pois) {
    if (!Number.isFinite(poi.lat) || !Number.isFinite(poi.lon)) continue;
    const kind = String(poi.kind ?? 'waypoint').toLowerCase();
    if (!USEFUL_POI_KINDS.has(kind)) continue;

    let bestOffsetKm = Infinity;
    let bestAlongKm = 0;

    for (const s of samples) {
      const d = haversineKm(poi.lat, poi.lon, s.lat, s.lon);
      if (d < bestOffsetKm) {
        bestOffsetKm = d;
        bestAlongKm = s.distKm;
      }
    }

    if (bestOffsetKm <= maxKm) {
      matched.push({
        id: String(poi.id),
        name: poi.name,
        kind,
        lat: poi.lat,
        lon: poi.lon,
        distAlongKm: Number(bestAlongKm.toFixed(1)),
        offsetM: Math.round(bestOffsetKm * 1000),
      });
    }
  }

  return matched.sort((a, b) => a.distAlongKm - b.distAlongKm).slice(0, maxResults);
}

/**
 * Computes a lightweight deterministic signature for a polyline to cache elevation requests.
 */
export function routeGeometrySignature(coords: ReadonlyArray<[number, number]>): string {
  if (coords.length < 2) return '';
  const first = coords[0];
  const mid = coords[Math.floor(coords.length / 2)];
  const last = coords[coords.length - 1];
  return [
    coords.length,
    first[0].toFixed(4),
    first[1].toFixed(4),
    mid[0].toFixed(4),
    mid[1].toFixed(4),
    last[0].toFixed(4),
    last[1].toFixed(4),
  ].join(':');
}
