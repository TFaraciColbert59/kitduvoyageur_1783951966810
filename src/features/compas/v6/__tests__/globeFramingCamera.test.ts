import { describe, expect, it } from 'vitest';
import { computeAdaptiveOverviewCamera } from '../map/compasCameraDirector';

describe('computeAdaptiveOverviewCamera — Uniform 3-tier Compas zoom relative to full route fitBounds', () => {
  it('keeps the exact same +0 / +1.6 / +3.2 zoom steps across any route scale', () => {
    for (const [spanKm, fitZoom] of [
      [12, 12.1],
      [108, 9.4],
      [2_100, 3.8],
      [18_500, 1.5],
    ] as const) {
      const far = computeAdaptiveOverviewCamera({
        spanKm,
        boundsCamZoom: fitZoom,
        zoomTier: 'far',
        detent: 'peek',
      });
      const close = computeAdaptiveOverviewCamera({
        spanKm,
        boundsCamZoom: fitZoom,
        zoomTier: 'close',
        detent: 'peek',
      });
      const veryClose = computeAdaptiveOverviewCamera({
        spanKm,
        boundsCamZoom: fitZoom,
        zoomTier: 'very_close',
        detent: 'peek',
      });

      expect(far.zoom).toBeCloseTo(fitZoom, 2);
      expect(close.zoom - far.zoom).toBeCloseTo(1.6, 2);
      expect(veryClose.zoom - far.zoom).toBeCloseTo(3.2, 2);
    }
  });

  it('frames multi-continent World Tours at Globe scale (never clamped to 4.6)', () => {
    const res = computeAdaptiveOverviewCamera({
      spanKm: 18_500,
      boundsCamZoom: 1.52,
      zoomTier: 'far',
      detent: 'peek',
    });

    expect(res.isGlobeScale).toBe(true);
    expect(res.zoom).toBe(1.52);
    expect(res.pitch).toBe(0);
    expect(res.bearing).toBe(0);
    expect(res.scaleBadge).toBe('Globe Monde');
  });

  it('keeps identical zoom in tactical Security tab vs normal overview', () => {
    const normal = computeAdaptiveOverviewCamera({
      spanKm: 108,
      boundsCamZoom: 9.2,
      zoomTier: 'far',
      detent: 'half',
    });
    const tactical = computeAdaptiveOverviewCamera({
      spanKm: 108,
      boundsCamZoom: 9.2,
      zoomTier: 'far',
      detent: 'half',
      tacticalTopdown: true,
    });

    expect(tactical.zoom).toBe(normal.zoom);
  });
});
