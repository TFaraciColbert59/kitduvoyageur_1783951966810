/**
 * Projection & placement exact sur le tracé Compas (`routeLineCoords`).
 *
 * Garantit deux invariants visuels stricts en mode Compas :
 * 1. Chaque POI / nœud de décision affiché est ancré À 0 m DU TRACÉ (interpolé
 *    directement sur la polyligne `routeLineCoords`, jamais flottant dans les champs).
 * 2. Les éléments d'une même étape sont espacés régulièrement le long du tronçon
 *    du jour (jamais empilés sur le même pixel ni éjectés hors du tracé).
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
  pokedex_spotted: 92,
  bivouac_spot: 88,
  scenic_detour: 84,
  water_point: 80,
  grocery_resupply: 76,
  club_outing: 72,
  social_post: 68,
  plan_b: 62,
  activity_gem: 58,
  petit_plaisir: 48,
};

function segDistApprox(a: [number, number], b: [number, number]): number {
  const midLatRad = (((a[1] + b[1]) / 2) * Math.PI) / 180;
  const dx = (b[0] - a[0]) * Math.max(0.15, Math.cos(midLatRad));
  const dy = b[1] - a[1];
  return Math.hypot(dx, dy);
}

/**
 * Construit les longueurs cumulées normalisées le long de `routeCoords`.
 */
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
  // Recherche binaire du segment contenant `clamped`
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

/**
 * Projete un point `[lon, lat]` orthogonalement sur la portion `[minIdx..maxIdx]`
 * de la polyligne et renvoie sa distance cumulée `s`.
 */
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

/**
 * Associe chaque jour `J1..Jn` à sa position monotone le long du tracé `routeCoords`
 * (fonctionne aussi pour les boucles où J1 et Jn partagent les mêmes coordonnées).
 */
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
    // Fenêtre progressive le long de la polyligne pour ne jamais sauter en arrière sur une boucle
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
 * Projette et espace proprement les nœuds Compas STRICTEMENT SUR le tracé `routeCoords`.
 *
 * - En mode par défaut (`showAllPois = false`) : conserve uniquement l'essentiel
 *   (1 à 2 éléments prioritaires par tronçon d'étape, tous ancrés exactement sur le tracé).
 * - En mode complet (`showAllPois = true`) ou sur l'étape sélectionnée (`activeDay`) :
 *   affiche tous les nœuds de l'étape, espacés harmonieusement sur le tronçon.
 */
export function snapDecisionNodesToRoute(params: {
  nodes: readonly RouteDecisionNode[];
  days: readonly CompasV6Day[];
  routeCoords: readonly [number, number][];
  showAllPois: boolean;
  activeDay?: number | null;
  activeDecisionId?: string | null;
}): SnappedDecisionNode[] {
  const { nodes, days, routeCoords, showAllPois, activeDay = null, activeDecisionId = null } = params;
  if (nodes.length === 0) return [];

  // Fallback si pas encore de tracé multi-points
  if (routeCoords.length < 2) {
    return nodes.map((node) => ({
      node,
      snappedLon: node.lon,
      snappedLat: node.lat,
      routeFraction: 0.5,
      priority: NODE_PRIORITY[node.kind] ?? 50,
    }));
  }

  const cum = buildCumulativeLengths(routeCoords);
  const total = cum[cum.length - 1] ?? 0;
  if (total <= 1e-12) {
    return nodes.map((node) => ({
      node,
      snappedLon: routeCoords[0][0],
      snappedLat: routeCoords[0][1],
      routeFraction: 0,
      priority: NODE_PRIORITY[node.kind] ?? 50,
    }));
  }

  const stageDistances = resolveMonotonicStageDistances(days, routeCoords, cum);
  const sortedDayNums = Array.from(stageDistances.keys()).sort((a, b) => a - b);

  // Regrouper par jour pour un placement propre sur chaque tronçon J(k-1) -> J(k)
  const byDay = new Map<number, RouteDecisionNode[]>();
  for (const node of nodes) {
    const arr = byDay.get(node.day) ?? [];
    arr.push(node);
    byDay.set(node.day, arr);
  }

  const snapped: SnappedDecisionNode[] = [];

  for (const [dayNum, dayNodes] of byDay.entries()) {
    // Trier par priorité descendante (en gardant toujours le nœud actif en tête)
    const ranked = [...dayNodes].sort((a, b) => {
      if (a.id === activeDecisionId) return -1;
      if (b.id === activeDecisionId) return 1;
      return (NODE_PRIORITY[b.kind] ?? 50) - (NODE_PRIORITY[a.kind] ?? 50);
    });

    // Mode "Essentiel sur le tracé" : max 1 POI par tronçon (ou 3 sur le jour sélectionné)
    const maxForThisDay = showAllPois
      ? ranked.length
      : activeDay != null && activeDay === dayNum
        ? Math.min(4, ranked.length)
        : 1;

    const selected = ranked.slice(0, maxForThisDay);
    if (activeDecisionId) {
      const activeMissing = ranked.find(
        (n) => n.id === activeDecisionId && !selected.some((s) => s.id === n.id)
      );
      if (activeMissing) selected.push(activeMissing);
    }

    // Calculer la borne [sStart, sEnd] du tronçon appartenant à `dayNum`
    const idxInDays = sortedDayNums.indexOf(dayNum);
    let sStart: number;
    let sEnd: number;

    if (sortedDayNums.length <= 1) {
      sStart = total * 0.14;
      sEnd = total * 0.86;
    } else if (idxInDays <= 0) {
      const s0 = stageDistances.get(sortedDayNums[0]) ?? 0;
      const s1 = stageDistances.get(sortedDayNums[1]) ?? total;
      sStart = s0 + (s1 - s0) * 0.18;
      sEnd = s0 + (s1 - s0) * 0.82;
    } else {
      const sPrev = stageDistances.get(sortedDayNums[idxInDays - 1]) ?? 0;
      const sCurr = stageDistances.get(sortedDayNums[idxInDays]) ?? total;
      if (sCurr - sPrev > total * 0.015) {
        sStart = sPrev + (sCurr - sPrev) * 0.18;
        sEnd = sPrev + (sCurr - sPrev) * 0.82;
      } else {
        // Jour sur la même coordonnée que le précédent : répartir sur le segment suivant si dispo
        const sNext =
          idxInDays + 1 < sortedDayNums.length
            ? (stageDistances.get(sortedDayNums[idxInDays + 1]) ?? total)
            : total;
        sStart = sCurr + (sNext - sCurr) * 0.22;
        sEnd = sCurr + (sNext - sCurr) * 0.78;
      }
    }

    const legSpan = Math.max(0, sEnd - sStart);
    selected.forEach((node, idx) => {
      const frac = selected.length === 1 ? 0.5 : (idx + 0.5) / selected.length;
      const targetS =
        legSpan > 1e-12
          ? sStart + legSpan * frac
          : projectOntoPolylineRange(
              [node.lon, node.lat],
              routeCoords,
              cum,
              0,
              routeCoords.length - 1
            ).s;
      const [snappedLon, snappedLat] = pointAtRouteDistance(routeCoords, cum, targetS);
      snapped.push({
        node,
        snappedLon,
        snappedLat,
        routeFraction: Math.max(0, Math.min(1, targetS / total)),
        priority: node.id === activeDecisionId ? 999 : (NODE_PRIORITY[node.kind] ?? 50),
      });
    });
  }

  return snapped.sort((a, b) => b.priority - a.priority);
}

/**
 * Filtre écran SANS DÉCALAGE HORS-TRACÉ :
 * Chaque pastille reste PILE sur son pixel projeté `(x, y)` du tracé.
 * Si une pastille secondaire chevauche une pastille prioritaire ou un marqueur J1..Jn
 * au zoom courant, elle est masquée proprement jusqu'au zoom suivant (0 % de dérive hors-piste).
 */
export function filterNonOverlappingOnRoutePins<
  T extends { node: RouteDecisionNode; x: number; y: number; priority: number },
>(
  raw: readonly T[],
  stagePins: ReadonlyArray<{ x: number; y: number }>,
  options?: { minStageDistPx?: number; minPinDistPx?: number; activeDecisionId?: string | null }
): T[] {
  const minStageDist = options?.minStageDistPx ?? 28;
  const minPinDist = options?.minPinDistPx ?? 32;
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
