import type { PoiItem } from '../data/hooks';
import { haversineKm } from './planner/plannerGeometry';

export type ProximityOpportunityKind = 'resupply_water' | 'resupply_shop' | 'landmark';

export interface ProximityOpportunity {
  id: string;
  poiId: string;
  kind: ProximityOpportunityKind;
  title: string;
  reason: string;
  distanceM: number;
  coordinates: [number, number];
  poiKind: string;
  poiSubtype?: string | null;
  elevationM?: number | null;
  priority: number;
}

export interface PredictiveResupplyInput {
  anchor: [number, number];
  pois: readonly PoiItem[];
  isOutingActive: boolean;
  /** Minutes elapsed in the active outing (0 if planning / exploring). */
  elapsedMin?: number;
  /** Distance already covered in km. */
  distanceDoneKm?: number;
  /** Total planned route distance in km (if a route is loaded/active). */
  plannedDistanceKm?: number | null;
  /** Total planned elevation gain in m. */
  plannedGainM?: number | null;
  /** Water carried in pack in liters (defaults to 1.5 L). */
  carriedWaterL?: number;
  /** Optional missing kit essentials detected (e.g. ['Eau', 'Ravitaillement']). */
  missingResources?: readonly string[];
}

const WATER_KINDS = new Set(['water', 'spring', 'fountain', 'drinking_water']);
const SHOP_KINDS = new Set([
  'shop',
  'supermarket',
  'bakery',
  'grocery',
  'convenience',
  'supply',
  'refuge',
  'shelter',
  'hut',
  'food',
  'cafe',
  'restaurant',
]);
const LANDMARK_KINDS = new Set([
  'viewpoint',
  'summit',
  'peak',
  'saddle',
  'pass',
  'waterfall',
  'lake',
  'glacier',
  'castle',
  'monument',
  'cave',
]);

function normalizeKind(kind?: string | null, subtype?: string | null): string {
  return `${kind ?? ''} ${subtype ?? ''}`.toLowerCase();
}

function isWaterPoi(poi: PoiItem): boolean {
  const k = normalizeKind(poi.kind, poi.subtype);
  for (const token of WATER_KINDS) {
    if (k.includes(token)) return true;
  }
  return false;
}

function isShopOrSupplyPoi(poi: PoiItem): boolean {
  const k = normalizeKind(poi.kind, poi.subtype);
  for (const token of SHOP_KINDS) {
    if (k.includes(token)) return true;
  }
  return false;
}

function isRemarkableLandmarkPoi(poi: PoiItem): boolean {
  const k = normalizeKind(poi.kind, poi.subtype);
  for (const token of LANDMARK_KINDS) {
    if (k.includes(token)) return true;
  }
  return false;
}

/**
 * Evaluates predictive water/supply needs + proximity to remarkable landmarks
 * (viewpoints, summits, shops, water sources, refuges) around `anchor`.
 */
export function evaluateProximityOpportunities(
  input: PredictiveResupplyInput,
): ProximityOpportunity[] {
  const {
    anchor,
    pois,
    isOutingActive,
    elapsedMin = 0,
    distanceDoneKm = 0,
    plannedDistanceKm = null,
    plannedGainM = null,
    carriedWaterL = 1.5,
    missingResources = [],
  } = input;

  if (!pois.length || !Number.isFinite(anchor[0]) || !Number.isFinite(anchor[1])) {
    return [];
  }

  // Predictive hydration consumption (~0.55 L/h + elevation penalty)
  const consumedL = (Math.max(0, elapsedMin) / 60) * 0.55;
  const remainingWaterL = Math.max(0, carriedWaterL - consumedL);
  const remainingDistKm =
    plannedDistanceKm != null ? Math.max(0, plannedDistanceKm - distanceDoneKm) : 0;
  const predictedRemainingHours =
    remainingDistKm > 0 ? remainingDistKm / 4.2 + (plannedGainM ?? 0) / 600 : 0;
  const predictedNeededWaterL = predictedRemainingHours * 0.55;

  const waterDeficitL = Number(Math.max(0, predictedNeededWaterL - remainingWaterL).toFixed(1));
  const lowWaterNow = isOutingActive && remainingWaterL <= 0.45;
  const hasMissingPackResources = missingResources.length > 0;
  const needsSupply = lowWaterNow || waterDeficitL >= 0.3 || hasMissingPackResources;

  const candidates: ProximityOpportunity[] = [];

  for (const poi of pois) {
    if (!Number.isFinite(poi.lat) || !Number.isFinite(poi.lon)) continue;
    const distM = Math.round(haversineKm(anchor[1], anchor[0], poi.lat, poi.lon) * 1000);

    // 1. Water resupply within 900 m when low/deficit or active outing > 45 min
    if (isWaterPoi(poi) && distM <= 900 && (needsSupply || (isOutingActive && elapsedMin >= 45))) {
      const reason = lowWaterNow
        ? `Réserve eau estimée ${remainingWaterL.toFixed(1)} L · Point d’eau à ${distM} m`
        : waterDeficitL >= 0.3
          ? `Prévisionnel : +${waterDeficitL.toFixed(1)} L nécessaires · Eau à ${distM} m`
          : `Ravitaillement eau disponible à ${distM} m`;
      candidates.push({
        id: `opp-water-${poi.id}`,
        poiId: poi.id,
        kind: 'resupply_water',
        title: poi.name,
        reason,
        distanceM: distM,
        coordinates: [poi.lon, poi.lat],
        poiKind: poi.kind,
        poiSubtype: poi.subtype,
        elevationM: poi.ele_m,
        priority: lowWaterNow ? 100 - distM / 100 : 85 - distM / 100,
      });
      continue;
    }

    // 2. Shop / Refuge resupply within 1200 m when pack is missing resources or predictive deficit
    if (isShopOrSupplyPoi(poi) && distM <= 1200 && needsSupply) {
      const reason = hasMissingPackResources
        ? `Manque au sac (${missingResources.slice(0, 2).join(', ')}) · À ${distM} m`
        : `Ravitaillement conseillé (+${Math.max(0.3, waterDeficitL).toFixed(1)} L prévus) · À ${distM} m`;
      candidates.push({
        id: `opp-shop-${poi.id}`,
        poiId: poi.id,
        kind: 'resupply_shop',
        title: poi.name,
        reason,
        distanceM: distM,
        coordinates: [poi.lon, poi.lat],
        poiKind: poi.kind,
        poiSubtype: poi.subtype,
        elevationM: poi.ele_m,
        priority: hasMissingPackResources ? 95 - distM / 100 : 80 - distM / 100,
      });
      continue;
    }

    // 3. Remarkable landmark (viewpoint, summit, pass, waterfall, lake) within 700 m
    if (isRemarkableLandmarkPoi(poi) && distM <= 700) {
      const eleSuffix = poi.ele_m != null ? ` (${Math.round(poi.ele_m)} m)` : '';
      candidates.push({
        id: `opp-landmark-${poi.id}`,
        poiId: poi.id,
        kind: 'landmark',
        title: `${poi.name}${eleSuffix}`,
        reason: `Lieu remarquable juste à côté · ${distM} m`,
        distanceM: distM,
        coordinates: [poi.lon, poi.lat],
        poiKind: poi.kind,
        poiSubtype: poi.subtype,
        elevationM: poi.ele_m,
        priority: 65 - distM / 100,
      });
    }
  }

  return candidates.sort((a, b) => b.priority - a.priority).slice(0, 4);
}
