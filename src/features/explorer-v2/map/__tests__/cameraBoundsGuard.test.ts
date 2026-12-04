import { describe, expect, it, vi } from 'vitest';
import type { LngLatBoundsLike, Map as MapLibreMap } from 'maplibre-gl';
import { boundsOfTrack, overviewOf } from '../camera';

describe('camera bounds guards — zéro crash MapLibre sur traces vides ou NaN', () => {
  it('boundsOfTrack renvoie null pour géométrie vide, null, NaN ou hors WGS84', () => {
    expect(boundsOfTrack(null)).toBeNull();
    expect(boundsOfTrack(undefined)).toBeNull();
    expect(boundsOfTrack({ coordinates: [] })).toBeNull();
    expect(boundsOfTrack({ coordinates: [[]] })).toBeNull();
    expect(boundsOfTrack({ coordinates: [[NaN, NaN]] })).toBeNull();
    expect(boundsOfTrack({ coordinates: [[Number.POSITIVE_INFINITY, 48.85]] })).toBeNull();
    expect(boundsOfTrack({ coordinates: [null] })).toBeNull();
    expect(boundsOfTrack({ coordinates: [[null, null], [200, 95]] })).toBeNull();
  });

  it('boundsOfTrack filtre les points invalides et calcule une emprise finie sur les points valides', () => {
    const bounds = boundsOfTrack({
      coordinates: [
        [NaN, NaN],
        null,
        [2.35, 48.85],
        [2.42, 48.89],
        [999, -999],
      ],
    });
    expect(bounds).toEqual([
      [2.35, 48.85],
      [2.42, 48.89],
    ]);
  });

  it('overviewOf ignore les emprises nulles, NaN ou corrompues sans appeler fitBounds', () => {
    const fitBounds = vi.fn();
    const fakeMap = { fitBounds } as unknown as MapLibreMap;
    const pad = { top: 40, bottom: 200, left: 20, right: 20 };

    overviewOf(fakeMap, null, pad, true);
    overviewOf(fakeMap, [[NaN, NaN], [NaN, NaN]], pad, true);
    overviewOf(fakeMap, [null, null] as unknown as LngLatBoundsLike, pad, true);
    overviewOf(fakeMap, [NaN, 48, 2, 49] as unknown as LngLatBoundsLike, pad, true);
    overviewOf(fakeMap, [[200, 48], [201, 49]], pad, true);

    expect(fitBounds).not.toHaveBeenCalled();

    overviewOf(fakeMap, [[2.35, 48.85], [2.42, 48.89]], pad, true);
    expect(fitBounds).toHaveBeenCalledTimes(1);
  });

  it('overviewOf capture silencieusement une exception fitBounds si MapLibre rejette les bornes', () => {
    const fakeMap = {
      fitBounds: vi.fn(() => {
        throw new Error('Invalid LngLat object: (NaN, NaN)');
      }),
    } as unknown as MapLibreMap;

    expect(() =>
      overviewOf(
        fakeMap,
        [[2.35, 48.85], [2.42, 48.89]],
        { top: 40, bottom: 200, left: 20, right: 20 },
        true,
      ),
    ).not.toThrow();
  });
});
