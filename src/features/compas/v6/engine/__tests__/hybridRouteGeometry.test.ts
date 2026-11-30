import { describe, expect, it } from 'vitest';
import {
  buildHybridRouteGeometry,
  resolveLegTransportMode,
} from '../hybridRouteGeometry';
import { resolveCuratedRealStages } from '../realStagesFallback';
import type { CompasV6Day } from '../../types';

describe('hybridRouteGeometry — per-leg transport mode routing & segments', () => {
  it('resolves exact routingMode & visualMode for walk, bike, car, train, ferry and flight', () => {
    expect(resolveLegTransportMode('marche', 12, 'pieton')).toEqual({
      routingMode: 'pieton',
      visualMode: 'trail',
      isGeodesic: false,
    });
    expect(resolveLegTransportMode('vélo gravel', 48, 'pieton')).toEqual({
      routingMode: 'velo',
      visualMode: 'bike',
      isGeodesic: false,
    });
    expect(resolveLegTransportMode('voiture', 120, 'pieton')).toEqual({
      routingMode: 'voiture',
      visualMode: 'car',
      isGeodesic: false,
    });
    expect(resolveLegTransportMode('train TER', 180, 'pieton')).toEqual({
      routingMode: 'voiture',
      visualMode: 'train',
      isGeodesic: false,
    });
    expect(resolveLegTransportMode('ferry', 220, 'pieton')).toEqual({
      routingMode: 'voiture',
      visualMode: 'ferry',
      isGeodesic: true,
    });
    expect(resolveLegTransportMode('vol', 3200, 'pieton')).toEqual({
      routingMode: 'voiture',
      visualMode: 'flight',
      isGeodesic: true,
    });
  });

  it('builds typed routeSegments matching each leg mode in a multi-modal World Tour', async () => {
    const days = [
      { day: 1, lat: 64.14, lon: -21.94, move: 'marche', to: 'Reykjavik' },
      { day: 2, lat: 64.25, lon: -21.12, move: 'vélo', to: 'Thingvellir' },
      { day: 3, lat: 31.63, lon: -7.98, move: 'vol', to: 'Marrakech' },
      { day: 4, lat: 31.13, lon: -7.91, move: 'marche', to: 'Imlil' },
    ] as CompasV6Day[];

    const calledModes: string[] = [];
    const geo = await buildHybridRouteGeometry({
      days,
      routeMode: 'pieton',
      routeLegFn: async (pts, mode) => {
        calledModes.push(mode);
        return pts.map((p) => [p.lon, p.lat] as [number, number]);
      },
    });

    expect(geo).not.toBeNull();
    expect(calledModes).toContain('velo');
    expect(calledModes).toContain('pieton');
    expect(geo!.segments.map((s) => s.mode)).toEqual(['bike', 'flight', 'trail']);
  });

  it('upgrades >65km walking legs to car routing and retries road routing when foot/bike returns null', async () => {
    expect(resolveLegTransportMode('marche', 320, 'pieton')).toEqual({
      routingMode: 'voiture',
      visualMode: 'car',
      isGeodesic: false,
    });

    const days = [
      { day: 1, lat: 64.1466, lon: -21.9426, move: 'marche', to: 'Reykjavik' },
      { day: 2, lat: 64.25, lon: -21.2, move: 'marche', to: 'Thingvellir' },
    ] as CompasV6Day[];

    const attempts: string[] = [];
    const geo = await buildHybridRouteGeometry({
      days,
      routeMode: 'pieton',
      routeLegFn: async (pts, mode) => {
        attempts.push(mode);
        if (mode === 'pieton') return null; // Simule refus Valhalla distance max
        return [
          [pts[0].lon, pts[0].lat],
          [-21.2, 64.22],
          [pts[1].lon, pts[1].lat],
        ];
      },
    });

    expect(attempts).toEqual(['pieton', 'voiture']);
    expect(geo!.coordinates.length).toBe(3);
  });

  it('keeps short curated circuits like 3-day Iceland regionally coherent instead of island-wide teleports', () => {
    const iceland3d = resolveCuratedRealStages('Islande', 'IS', 3);
    expect(iceland3d).not.toBeNull();
    expect(iceland3d!.map((s) => s.place)).toEqual([
      'Reykjavik',
      'Cercle d’Or (Þingvellir & Geysir)',
      'Landmannalaugar',
    ]);
  });
});
