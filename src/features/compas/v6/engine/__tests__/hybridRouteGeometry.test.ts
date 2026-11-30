import { describe, expect, it } from 'vitest';
import {
  buildHybridRouteGeometry,
  resolveLegTransportMode,
} from '../hybridRouteGeometry';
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
});
