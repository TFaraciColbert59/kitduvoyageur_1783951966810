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

describe('snapNodesToRoute — exact on-route placement & essential filtering', () => {
  const routeCoords: [number, number][] = [
    [1.8, 46.6],
    [1.9, 46.65],
    [2.0, 46.6],
    [1.95, 46.5],
    [1.8, 46.6], // loop back to J1
  ];

  const days = [
    { day: 1, lat: 46.6, lon: 1.8, to: 'Départ' },
    { day: 2, lat: 46.65, lon: 1.9, to: 'Étape 2' },
    { day: 3, lat: 46.6, lon: 2.0, to: 'Étape 3' },
    { day: 4, lat: 46.5, lon: 1.95, to: 'Étape 4' },
  ] as CompasV6Day[];

  const offRouteNodes = [
    { id: 'n1', day: 2, kind: 'activity_gem', title: 'Activité', lon: 2.3, lat: 46.9 },
    { id: 'n2', day: 2, kind: 'social_story', title: 'Story', lon: 2.4, lat: 46.8 },
    { id: 'n3', day: 2, kind: 'petit_plaisir', title: 'Café', lon: 2.5, lat: 46.7 },
    { id: 'n4', day: 3, kind: 'pokedex_spotted', title: 'Faune', lon: 1.4, lat: 46.2 },
    { id: 'n5', day: 4, kind: 'grocery_resupply', title: 'Courses', lon: 1.2, lat: 46.1 },
  ] as RouteDecisionNode[];

  it('snaps every single node to 0.000 distance on the route polyline', () => {
    const snapped = snapDecisionNodesToRoute({
      nodes: offRouteNodes,
      days,
      routeCoords,
      showAllPois: true,
    });

    expect(snapped).toHaveLength(5);
    for (const s of snapped) {
      const dist = distToPolyline([s.snappedLon, s.snappedLat], routeCoords);
      expect(dist).toBeLessThan(1e-6);
    }
  });

  it('shows only 1 essential highest-priority node per day leg when showAllPois=false', () => {
    const essential = snapDecisionNodesToRoute({
      nodes: offRouteNodes,
      days,
      routeCoords,
      showAllPois: false,
    });

    // Day 2 had 3 nodes -> only highest priority (social_story) kept
    const day2 = essential.filter((s) => s.node.day === 2);
    expect(day2).toHaveLength(1);
    expect(day2[0].node.id).toBe('n2');
    expect(essential).toHaveLength(3);
  });

  it('filters overlapping on-route screen pins without shifting them off the line', () => {
    const raw = [
      { node: offRouteNodes[1], x: 100, y: 100, priority: 100 },
      { node: offRouteNodes[0], x: 106, y: 104, priority: 58 }, // collides with n2
      { node: offRouteNodes[3], x: 220, y: 180, priority: 92 }, // clean
      { node: offRouteNodes[4], x: 50, y: 50, priority: 76 }, // collides with stage pin at (55, 52)
    ];

    const kept = filterNonOverlappingOnRoutePins(raw, [{ x: 55, y: 52 }]);
    expect(kept.map((k) => k.node.id)).toEqual(['n2', 'n4']);
    // Coordinates are NEVER drifted off the route!
    expect(kept[0].x).toBe(100);
    expect(kept[0].y).toBe(100);
  });
});
