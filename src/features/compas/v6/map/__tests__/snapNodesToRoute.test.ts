import { describe, expect, it } from 'vitest';
import {
  filterNonOverlappingOnRoutePins,
  snapDecisionNodesToRoute,
} from '../snapNodesToRoute';
import type { CompasV6Day } from '../../types';
import type { RouteDecisionNode } from '../../brain/types';

function distToPolyline(pt: [number, number], line: [number, number][]): number {
  let min = Number.POSITIVE_INFINITY;
  for (let i = 0; i < line.length - 1; i += 1) {
    const [ax, ay] = line[i];
    const [bx, by] = line[i + 1];
    const vx = bx - ax;
    const vy = by - ay;
    const lenSq = vx * vx + vy * vy;
    const t = lenSq > 0 ? Math.max(0, Math.min(1, ((pt[0] - ax) * vx + (pt[1] - ay) * vy) / lenSq)) : 0;
    const d = Math.hypot(pt[0] - (ax + vx * t), pt[1] - (ay + vy * t));
    if (d < min) min = d;
  }
  return min;
}

describe('snapNodesToRoute — rich full-route placement at 0m off-trail', () => {
  const routeCoords: [number, number][] = [
    [1.8, 46.6],
    [1.9, 46.65],
    [2.0, 46.6],
    [1.95, 46.5],
    [1.8, 46.6],
  ];

  const days = [
    { day: 1, lat: 46.6, lon: 1.8, to: 'Départ' },
    { day: 2, lat: 46.65, lon: 1.9, to: 'Étape 2' },
    { day: 3, lat: 46.6, lon: 2.0, to: 'Étape 3' },
    { day: 4, lat: 46.5, lon: 1.95, to: 'Étape 4' },
  ] as CompasV6Day[];

  const offRouteNodes = [
    { id: 'n1', day: 1, kind: 'activity_gem', title: 'Activité', lon: 2.3, lat: 46.9 },
    { id: 'n2', day: 2, kind: 'social_story', title: 'Story', lon: 2.4, lat: 46.8 },
    { id: 'n3', day: 2, kind: 'petit_plaisir', title: 'Café', lon: 2.5, lat: 46.7 },
    { id: 'n4', day: 3, kind: 'pokedex_spotted', title: 'Faune', lon: 1.4, lat: 46.2 },
    { id: 'n5', day: 4, kind: 'grocery_resupply', title: 'Courses', lon: 1.2, lat: 46.1 },
    { id: 'n6', day: 4, kind: 'bivouac_spot', title: 'Bivouac', lon: 1.1, lat: 46.0 },
  ] as RouteDecisionNode[];

  it('snaps ALL route POIs to 0.000 distance on the polyline and spreads them across the full loop', () => {
    const snapped = snapDecisionNodesToRoute({
      nodes: offRouteNodes,
      days,
      routeCoords,
      showAllPois: false,
    });

    // Keeps all 6 rich route POIs instead of leaving the map empty
    expect(snapped).toHaveLength(6);
    for (const s of snapped) {
      const dist = distToPolyline([s.snappedLon, s.snappedLat], routeCoords);
      expect(dist).toBeLessThan(1e-6);
    }

    // Covers both first half and second half of the loop cleanly
    const fracs = snapped.map((s) => s.routeFraction);
    expect(Math.min(...fracs)).toBeLessThan(0.3);
    expect(Math.max(...fracs)).toBeGreaterThan(0.7);
  });

  it('filters overlapping on-route screen pins without shifting them off the line', () => {
    const raw = [
      { node: offRouteNodes[1], x: 100, y: 100, priority: 100 },
      { node: offRouteNodes[0], x: 106, y: 104, priority: 66 }, // collides with n2 (< 24px)
      { node: offRouteNodes[3], x: 220, y: 180, priority: 94 }, // clean
      { node: offRouteNodes[4], x: 50, y: 50, priority: 78 }, // collides with stage pin at (55, 52) (< 20px)
    ];

    const kept = filterNonOverlappingOnRoutePins(raw, [{ x: 55, y: 52 }]);
    expect(kept.map((k) => k.node.id)).toEqual(['n2', 'n4']);
    expect(kept[0].x).toBe(100);
    expect(kept[0].y).toBe(100);
  });

  it('NEVER places a POI mid-ocean on intercontinental jumps (> 120 km)', () => {
    // Iceland land loop -> 3000km ocean jump -> Morocco land loop
    const worldRoute: [number, number][] = [
      [-21.9, 64.1],
      [-21.6, 64.25],
      [-7.98, 31.62],
      [-7.65, 31.45],
    ];
    const worldDays = [
      { day: 1, lat: 64.1, lon: -21.9, to: 'Reykjavik' },
      { day: 2, lat: 31.62, lon: -7.98, to: 'Marrakech' },
    ] as CompasV6Day[];
    const worldNodes = [
      { id: 'biv-1', day: 1, kind: 'bivouac_spot', title: 'Bivouac Islande', lon: -21.8, lat: 64.15 },
      { id: 'biv-2', day: 2, kind: 'bivouac_spot', title: 'Bivouac Atlas', lon: -7.8, lat: 31.5 },
    ] as RouteDecisionNode[];

    const snapped = snapDecisionNodesToRoute({
      nodes: worldNodes,
      days: worldDays,
      routeCoords: worldRoute,
      showAllPois: true,
    });

    // Day 1 stays in Iceland (> 60°N), Day 2 stays in Morocco (< 35°N) — ZERO mid-Atlantic POIs!
    const s1 = snapped.find((s) => s.node.id === 'biv-1')!;
    const s2 = snapped.find((s) => s.node.id === 'biv-2')!;
    expect(s1.snappedLat).toBeGreaterThan(60);
    expect(s2.snappedLat).toBeLessThan(35);
    expect(s2.snappedLat).toBeGreaterThan(28);
  });
});
