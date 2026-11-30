/**
 * Projection & distribution harmonieuse des POIs Compas STRICTEMENT SUR le tracé (`routeLineCoords`).
 *
 * Garantit trois invariants visuels stricts en mode Compas :
 * 1. Chaque POI / nœud de décision affiché est ancré À 0 m DU TRACÉ (interpolé
 *    directement sur la polyligne `routeLineCoords`, jamais flottant dans les champs).
 * 2. Tous les POIs du tracé (Stories, Posts, Pokédex, Activités, Panoramas, Bivouac,
 *    Ravitaillement, Eau, Petits plaisirs) sont répartis sur TOUTE la boucle/traversée
 *    dans l'ordre chronologique des étapes, sans jamais laisser la moitié du tracé vide.
 * 3. Aucun chevauchement écran (ni entre POIs, ni sur les pastilles `J1..Jn`), sans jamais
 *    dériver hors du tracé.
 */

import type { CompasV6Day } from '../types';
import type { RouteDecisionNode } from '../brain/types';

export interface SnappedDecisionNode {
  node: RouteDecisionNode;
  /** Longitude exacte projetée sur `routeLineCoords` */
  snappedLon: number;
  /** Latitude exacte projetée sur `routeLineCoords` */
  snappedLat: number;
  /** Position normalisée `0..1` le long du tracé */
  routeFraction: number;
  /** Priorité d'affichage (plus grand = plus essentiel) */
  priority: number;
}

const NODE_PRIORITY: Record<RouteDecisionNode['kind'], number> = {
  social_story: 100,
  pokedex_spotted: 94,
  bivouac_spot: 90,
  scenic_detour: 86,
  water_point: 82,
  grocery_resupply: 78,
  club_outing: 74,
  social_post: 70,
  activity_gem: 66,
  plan_b: 62,
  petit_plaisir: 58,
};

function haversineKmApprox(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

function buildLandClusters(routeCoords: readonly [number, number][]): [number, number][][] {
  if (routeCoords.length === 0) return [];
  const clusters: [number, number][][] = [[routeCoords[0]]];
  for (let i = 1; i < routeCoords.length; i += 1) {
    const prev = routeCoords[i - 1];
    const curr = routeCoords[i];
    if (haversineKmApprox(prev, curr) > 120) {
      clusters.push([curr]);
    } else {
      clusters[clusters.length - 1].push(curr);
    }
  }
  return clusters;
}

function segDistApprox(a: [number, number], b: [number, number]): number {
  const midLatRad = (((a[1] + b[1]) / 2) * Math.PI) / 180;
  const dx = (b[0] - a[0]) * Math.max(0.15, Math.cos(midLatRad));
  const dy = b[1] - a[1];
  return Math.hypot(dx, dy);
}

function buildCumulativeLengths(routeCoords: readonly [number, number][]): number[] {
  const cum: number[] = [0];
  for (let i = 1; i < routeCoords.length; i += 1) {
    cum.push(cum[i - 1] + segDistApprox(routeCoords[i - 1], routeCoords[i]));
  }
  return cum;
}

/**
 * Évalue un point `[lon, lat]` exactement sur la polyligne à la distance cumulée `targetS`.
 */
export function pointAtRouteDistance(
  routeCoords: readonly [number, number][],
  cum: readonly number[],
  targetS: number
): [number, number] {
  const total = cum[cum.length - 1] ?? 0;
  if (routeCoords.length === 0) return [0, 0];
  if (routeCoords.length === 1 || total <= 1e-12) return routeCoords[0];

  const clamped = Math.max(0, Math.min(total, targetS));
  let lo = 0;
  let hi = cum.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= clamped) lo = mid;
    else hi = mid;
  }
  const s0 = cum[lo];
  const s1 = cum[hi];
  const span = s1 - s0;
  const t = span > 1e-12 ? Math.max(0, Math.min(1, (clamped - s0) / span)) : 0;
  const p0 = routeCoords[lo];
  const p1 = routeCoords[hi];
  return [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t];
}

function projectOntoPolylineRange(
  point: [number, number],
  routeCoords: readonly [number, number][],
  cum: readonly number[],
  minIdx: number,
  maxIdx: number
): { s: number; dist: number; idx: number } {
  const start = Math.max(0, Math.min(routeCoords.length - 2, minIdx));
  const end = Math.max(start + 1, Math.min(routeCoords.length - 1, maxIdx));
  const cosLat = Math.max(0.15, Math.cos((point[1] * Math.PI) / 180));

  let bestS = cum[start];
  let bestDist = Number.POSITIVE_INFINITY;
  let bestIdx = start;

  for (let i = start; i < end; i += 1) {
    const a = routeCoords[i];
    const b = routeCoords[i + 1];
    const ax = a[0] * cosLat;
    const ay = a[1];
    const bx = b[0] * cosLat;
    const by = b[1];
    const px = point[0] * cosLat;
    const py = point[1];

    const vx = bx - ax;
    const vy = by - ay;
    const lenSq = vx * vx + vy * vy;
    const t = lenSq > 1e-16 ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq)) : 0;

    const projX = ax + vx * t;
    const projY = ay + vy * t;
    const dist = Math.hypot(px - projX, py - projY);

    if (dist < bestDist) {
      bestDist = dist;
      bestS = cum[i] + (cum[i + 1] - cum[i]) * t;
      bestIdx = i;
    }
  }

  return { s: bestS, dist: bestDist, idx: bestIdx };
}

function resolveMonotonicStageDistances(
  days: readonly CompasV6Day[],
  routeCoords: readonly [number, number][],
  cum: readonly number[]
): Map<number, number> {
  const result = new Map<number, number>();
  const validDays = days.filter(
    (d) => typeof d.lat === 'number' && typeof d.lon === 'number' && Number.isFinite(d.lat) && Number.isFinite(d.lon)
  );
  const total = cum[cum.length - 1] ?? 0;
  if (validDays.length === 0 || routeCoords.length < 2 || total <= 1e-12) return result;

  let cursorIdx = 0;
  validDays.forEach((day, idx) => {
    if (idx === 0) {
      result.set(day.day, 0);
      cursorIdx = 0;
      return;
    }
    if (idx === validDays.length - 1) {
      result.set(day.day, total);
      return;
    }
    const maxLookIdx = Math.min(
      routeCoords.length - 1,
      Math.max(cursorIdx + 2, Math.ceil(((idx + 1.5) / validDays.length) * (routeCoords.length - 1)))
    );
    const proj = projectOntoPolylineRange(
      [day.lon as number, day.lat as number],
      routeCoords,
      cum,
      cursorIdx,
      maxLookIdx
    );
    result.set(day.day, proj.s);
    cursorIdx = Math.max(cursorIdx, proj.idx);
  });

  return result;
}

/**
 * Éloigne doucement une position normalisée `frac` (`0..1`) de toute pastille d'étape `J1..Jn`
 * afin que le POI reste visible sur le tracé entre deux étapes et non caché sous un badge `Jk`.
 */
function nudgeAwayFromStages(frac: number, stageFracs: readonly number[], margin: number): number {
  let f = Math.max(0.03, Math.min(0.97, frac));
  for (const sf of stageFracs) {
    const diff = f - sf;
    if (Math.abs(diff) < margin) {
      f = diff >= 0 ? Math.min(0.97, sf + margin) : Math.max(0.03, sf - margin);
    }
  }
  return f;
}

/**
 * Projette et répartit TOUS les POIs du tracé Compas STRICTEMENT SUR `routeCoords` :
 * - Ordre chronologique respecté (`J1 -> Jn`),
 * - Répartition harmonieuse sur 100 % du parcours (aucune grande portion vide),
 * - Aucun point hors-tracé (`distance === 0 m`),
 * - Évitement automatique des pastilles `J1..Jn`.
 */
export function snapDecisionNodesToRoute(params: {
  nodes: readonly RouteDecisionNode[];
  days: readonly CompasV6Day[];
  routeCoords: readonly [number, number][];
  showAllPois: boolean;
  activeDay?: number | null;
  activeDecisionId?: string | null;
}): SnappedDecisionNode[] {
  const { nodes, days, routeCoords, activeDay = null, activeDecisionId = null } = params;
  if (nodes.length === 0) return [];

  if (routeCoords.length < 2) {
    return nodes.map((node) => ({
      node,
      snappedLon: node.lon,
      snappedLat: node.lat,
      routeFraction: 0.5,
      priority: node.id === activeDecisionId ? 999 : (NODE_PRIORITY[node.kind] ?? 50),
    }));
  }

  // Si le tracé contient des sauts intercontinentaux / maritimes (> 120 km),
  // ne JAMAIS poser un POI terrain sur un arc aérien/océanique : ancrer sur la boucle terrestre du chapitre !
  const landClusters = buildLandClusters(routeCoords);
  if (landClusters.length > 1) {
    const dayByNum = new Map<number, CompasV6Day>();
    for (const d of days) dayByNum.set(d.day, d);

    return nodes
      .map((node, idx) => {
        const dayObj = dayByNum.get(node.day);
        const anchorLon = dayObj?.lon ?? node.lon;
        const anchorLat = dayObj?.lat ?? node.lat;

        // Trouver le cluster terrestre le plus proche de cette étape
        let bestCluster = landClusters[0];
        let bestDistKm = Number.POSITIVE_INFINITY;
        for (const cluster of landClusters) {
          for (const pt of cluster) {
            const dk = haversineKmApprox([anchorLon, anchorLat], pt);
            if (dk < bestDistKm) {
              bestDistKm = dk;
              bestCluster = cluster;
            }
          }
        }

        let snappedLon = anchorLon;
        let snappedLat = anchorLat;
        if (bestCluster.length >= 2) {
          const cCum = buildCumulativeLengths(bestCluster);
          const cTotal = cCum[cCum.length - 1] ?? 0;
          if (cTotal > 1e-12) {
            const frac = 0.12 + (((idx * 37) % 100) / 100) * 0.76;
            [snappedLon, snappedLat] = pointAtRouteDistance(bestCluster, cCum, frac * cTotal);
          }
        } else if (bestCluster.length === 1) {
          [snappedLon, snappedLat] = bestCluster[0];
        }

        const isActiveDay = activeDay != null && node.day === activeDay;
        const basePriority = NODE_PRIORITY[node.kind] ?? 50;
        return {
          node,
          snappedLon,
          snappedLat,
          routeFraction: 0.5,
          priority:
            node.id === activeDecisionId
              ? 999
              : isActiveDay
                ? basePriority + 30
                : basePriority,
        };
      })
      .sort((a, b) => b.priority - a.priority);
  }

  const cum = buildCumulativeLengths(routeCoords);
  const total = cum[cum.length - 1] ?? 0;
  if (total <= 1e-12) {
    return nodes.map((node) => ({
      node,
      snappedLon: routeCoords[0][0],
      snappedLat: routeCoords[0][1],
      routeFraction: 0,
      priority: node.id === activeDecisionId ? 999 : (NODE_PRIORITY[node.kind] ?? 50),
    }));
  }

  const stageDistances = resolveMonotonicStageDistances(days, routeCoords, cum);
  const stageFracs = Array.from(stageDistances.values()).map((s) => s / total);
  const maxDayNum = Math.max(1, days.length, ...nodes.map((n) => n.day));

  // Tri chronologique (par jour, puis diversité de type pour alterner Stories / Pokédex / Activités / Bivouac)
  const ordered = [...nodes].sort((a, b) => {
    if (a.day !== b.day) return a.day - b.day;
    return (NODE_PRIORITY[b.kind] ?? 50) - (NODE_PRIORITY[a.kind] ?? 50);
  });

  // Calcul d'une fraction souhaitée qui marie l'ancrage au jour réel + la répartition équilibrée
  // sur TOUTE la longueur du parcours (évite 6 pins entassés sur J1 et 0 pin sur J4..J7).
  const count = ordered.length;
  const stageMargin = Math.min(0.032, 0.35 / Math.max(4, count * 1.4));
  const minSpacing = Math.min(0.085, 0.86 / Math.max(1, count));

  const dayByNum = new Map<number, CompasV6Day>();
  for (const d of days) dayByNum.set(d.day, d);

  const targetFracs: number[] = ordered.map((node, idx) => {
    const evenFrac = count === 1 ? 0.5 : 0.05 + ((idx + 0.5) / count) * 0.9;
    const stageS = stageDistances.get(node.day);
    const dayFrac =
      typeof stageS === 'number'
        ? stageS / total
        : Math.max(0.05, Math.min(0.95, (node.day - 0.5) / maxDayNum));

    // Si le POI a ses propres coordonnées géographiques distinctes du point d'étape
    // et situées à <= 25 km du tracé réel, on le projette à sa VRAIE position sur la route/sentier.
    const dayObj = dayByNum.get(node.day);
    const hasDistinctCoords =
      Number.isFinite(node.lon) &&
      Number.isFinite(node.lat) &&
      (!dayObj ||
        dayObj.lon == null ||
        dayObj.lat == null ||
        haversineKmApprox([node.lon, node.lat], [dayObj.lon, dayObj.lat]) > 1.2);
    if (hasDistinctCoords) {
      const proj = projectOntoPolylineRange(
        [node.lon, node.lat],
        routeCoords,
        cum,
        0,
        routeCoords.length - 1
      );
      if (proj.dist <= 0.22) {
        return Math.max(0.03, Math.min(0.97, proj.s / total));
      }
    }

    // Sinon (POI synthétique rattaché au jour) : 65 % répartition fluide sur tout le tracé + 35 % ancrage à l'étape du jour
    return 0.65 * evenFrac + 0.35 * dayFrac;
  });

  // Relaxation 1D monotone pour garantir un espacement propre entre chaque POI le long du tracé
  for (let pass = 0; pass < 4; pass += 1) {
    for (let i = 1; i < targetFracs.length; i += 1) {
      if (targetFracs[i] - targetFracs[i - 1] < minSpacing) {
        const mid = (targetFracs[i] + targetFracs[i - 1]) / 2;
        targetFracs[i - 1] = Math.max(0.03, mid - minSpacing / 2);
        targetFracs[i] = Math.min(0.97, mid + minSpacing / 2);
      }
    }
  }

  const snapped: SnappedDecisionNode[] = ordered.map((node, idx) => {
    const frac = nudgeAwayFromStages(targetFracs[idx], stageFracs, stageMargin);
    const [snappedLon, snappedLat] = pointAtRouteDistance(routeCoords, cum, frac * total);
    const isActiveDay = activeDay != null && node.day === activeDay;
    const basePriority = NODE_PRIORITY[node.kind] ?? 50;
    return {
      node,
      snappedLon,
      snappedLat,
      routeFraction: frac,
      priority:
        node.id === activeDecisionId
          ? 999
          : isActiveDay
            ? basePriority + 30
            : basePriority,
    };
  });

  return snapped.sort((a, b) => b.priority - a.priority);
}

/**
 * Filtre écran SANS DÉCALAGE HORS-TRACÉ :
 * Chaque pastille reste PILE sur son pixel projeté `(x, y)` du tracé.
 * Seuils compacts (`20px` étape / `24px` entre POIs) pour garder le tracé riche et vivant
 * sans jamais superposer deux pastilles ni dériver hors-piste.
 */
export function filterNonOverlappingOnRoutePins<
  T extends { node: RouteDecisionNode; x: number; y: number; priority: number },
>(
  raw: readonly T[],
  stagePins: ReadonlyArray<{ x: number; y: number }>,
  options?: { minStageDistPx?: number; minPinDistPx?: number; activeDecisionId?: string | null }
): T[] {
  const minStageDist = options?.minStageDistPx ?? 20;
  const minPinDist = options?.minPinDistPx ?? 24;
  const activeId = options?.activeDecisionId ?? null;

  const sorted = [...raw].sort((a, b) => {
    if (a.node.id === activeId) return -1;
    if (b.node.id === activeId) return 1;
    return b.priority - a.priority;
  });

  const placed: T[] = [];
  for (const item of sorted) {
    const isActive = item.node.id === activeId;
    if (!isActive) {
      const hitsStage = stagePins.some((st) => Math.hypot(st.x - item.x, st.y - item.y) < minStageDist);
      if (hitsStage) continue;
      const hitsPin = placed.some((p) => Math.hypot(p.x - item.x, p.y - item.y) < minPinDist);
      if (hitsPin) continue;
    }
    placed.push(item);
  }
  return placed;
}
