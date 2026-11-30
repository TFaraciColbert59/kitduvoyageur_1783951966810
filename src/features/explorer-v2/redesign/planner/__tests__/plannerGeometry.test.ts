import { describe, expect, it } from 'vitest';
import {
  classifyRouteDifficulty,
  computeElevationStats,
  computeRoutePhysioMetrics,
  findPoisAlongRoute,
  routeGeometrySignature,
  sampleRouteCoordinates,
} from '../plannerGeometry';
import type { MapPin } from '../../../map/MapStage';

describe('plannerGeometry', () => {
  it('samples long polylines evenly within the requested limit while preserving endpoints', () => {
    const coords: [number, number][] = Array.from({ length: 120 }, (_, i) => [
      2.3 + i * 0.001,
      48.85 + i * 0.0005,
    ]);
    const sampled = sampleRouteCoordinates(coords, 40);
    expect(sampled).toHaveLength(40);
    expect(sampled[0].lon).toBeCloseTo(coords[0][0], 5);
    expect(sampled[sampled.length - 1].lon).toBeCloseTo(coords[119][0], 5);
    expect(sampled[sampled.length - 1].distKm).toBeGreaterThan(5);
  });

  it('computes D+, D-, min/max/avg, extremum coords, split distances and difficulty accurately', () => {
    const samples = [
      { lon: 6.86, lat: 45.92, distKm: 0 },
      { lon: 6.87, lat: 45.925, distKm: 1.0 },
      { lon: 6.88, lat: 45.93, distKm: 2.0 },
      { lon: 6.89, lat: 45.935, distKm: 3.0 },
    ];
    const elevations = [1000, 1180, 1320, 1240];
    const stats = computeElevationStats(samples, elevations);

    expect(stats).not.toBeNull();
    expect(stats?.gainM).toBe(320);
    expect(stats?.lossM).toBe(80);
    expect(stats?.minM).toBe(1000);
    expect(stats?.maxM).toBe(1320);
    expect(stats?.avgM).toBe(1185);
    expect(stats?.highestPoint.elevationM).toBe(1320);
    expect(stats?.highestPoint.lon).toBeCloseTo(6.88, 3);
    expect(stats?.lowestPoint.elevationM).toBe(1000);
    expect(stats?.maxGradePct).toBe(18);
    expect(stats?.climbDistKm).toBe(2);
    expect(stats?.descentDistKm).toBe(1);
    expect(stats?.effortKm).toBe(6.2);
    expect(stats?.difficulty).toBe('Modéré');
  });

  it('computes physiological metrics factoring sport and pack weight', () => {
    const light = computeRoutePhysioMetrics({
      distanceKm: 15,
      gainM: 600,
      sport: 'marche',
      speedKmH: 4.2,
      packWeightKg: 4,
      now: new Date('2026-11-28T10:00:00Z'),
    });
    const heavy = computeRoutePhysioMetrics({
      distanceKm: 15,
      gainM: 600,
      sport: 'marche',
      speedKmH: 4.2,
      packWeightKg: 14,
      now: new Date('2026-11-28T10:00:00Z'),
    });

    expect(light.effortKm).toBe(21);
    expect(light.estimatedKcal).toBeGreaterThan(800);
    expect(light.estimatedWaterL).toBeGreaterThanOrEqual(1.5);
    expect(heavy.packPenaltyPct).toBeGreaterThan(light.packPenaltyPct);
    expect(heavy.naismithMin).toBeGreaterThan(light.naismithMin);
    expect(heavy.estimatedKcal).toBeGreaterThan(light.estimatedKcal);
  });

  it('classifies difficulty across all 4 tiers', () => {
    expect(classifyRouteDifficulty(4, 50)).toBe('Facile');
    expect(classifyRouteDifficulty(10, 300)).toBe('Modéré');
    expect(classifyRouteDifficulty(16, 700)).toBe('Soutenu');
    expect(classifyRouteDifficulty(28, 1500)).toBe('Exigeant');
  });

  it('finds useful POIs within maxDistanceM and sorts them along the route', () => {
    const coords: [number, number][] = [
      [2.3, 48.85],
      [2.32, 48.85],
      [2.34, 48.85],
    ];
    const pois: MapPin[] = [
      { id: 'far', name: 'Loin', kind: 'water', lat: 48.9, lon: 2.32 } as MapPin,
      { id: 'end-refuge', name: 'Refuge Est', kind: 'refuge', lat: 48.8505, lon: 2.339 } as MapPin,
      { id: 'start-water', name: 'Fontaine Ouest', kind: 'water', lat: 48.8502, lon: 2.301 } as MapPin,
      { id: 'ignored', name: 'Café', kind: 'poi', lat: 48.85, lon: 2.31 } as MapPin,
    ];

    const found = findPoisAlongRoute(coords, pois, 350);
    expect(found.map((p) => p.id)).toEqual(['start-water', 'end-refuge']);
    expect(found[0].distAlongKm).toBeLessThan(found[1].distAlongKm);
  });

  it('produces stable geometry signatures', () => {
    const coords: [number, number][] = [
      [2.3, 48.85],
      [2.31, 48.86],
      [2.32, 48.87],
    ];
    expect(routeGeometrySignature(coords)).toBe('3:2.3000:48.8500:2.3100:48.8600:2.3200:48.8700');
  });
});
