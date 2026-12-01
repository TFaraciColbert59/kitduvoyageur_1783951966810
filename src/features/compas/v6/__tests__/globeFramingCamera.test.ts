import { describe, expect, it } from 'vitest';
import {
  COMPAS_ZOOM_TIER_META,
  computeAdaptiveOverviewCamera,
  computeMercatorFitZoom,
  zoomDeltaForSpanMultiplier,
} from '../map/compasCameraDirector';

describe('computeAdaptiveOverviewCamera — 3-tier Compas zoom via total route span multipliers', () => {
  it('computes far (2.1× surroundings), close (1.05× full route), and very_close (0.35× detail) from exact route fitZoom', () => {
    for (const [spanKm, fitZoom] of [
      [12, 12.1],
      [108, 9.4],
      [674, 6.4],
      [2_100, 3.8],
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

      // Au plus loin (far) = tracé complet + alentours (~2.1× l'emprise) -> nettement plus dézoomé que close
      expect(far.zoom).toBeCloseTo(fitZoom + zoomDeltaForSpanMultiplier(COMPAS_ZOOM_TIER_META.far.spanMultiplier), 2);
      // Au milieu (close) = tracé complet bien cadré (~1.05× l'emprise)
      expect(close.zoom).toBeCloseTo(fitZoom + zoomDeltaForSpanMultiplier(COMPAS_ZOOM_TIER_META.close.spanMultiplier), 2);
      // Rapproché (very_close) = détail terrain (~0.35× l'emprise)
      expect(veryClose.zoom).toBeCloseTo(fitZoom + zoomDeltaForSpanMultiplier(COMPAS_ZOOM_TIER_META.very_close.spanMultiplier), 2);

      expect(far.zoom).toBeLessThan(close.zoom);
      expect(close.zoom).toBeLessThan(veryClose.zoom);
    }
  });

  it('computes tight Mercator fit zoom for a ~25km regional loop on 390x844 mobile (around zoom 9.3..10.2)', () => {
    const z = computeMercatorFitZoom({
      minLon: 1.78,
      maxLon: 2.08,
      minLat: 46.48,
      maxLat: 46.68,
      viewportWidthPx: 326,
      viewportHeightPx: 310,
    });
    expect(z).toBeGreaterThanOrEqual(9.2);
    expect(z).toBeLessThanOrEqual(10.5);
  });

  it('frames multi-continent World Tours at Globe scale with distinct far / close / very_close tiers', () => {
    const far = computeAdaptiveOverviewCamera({
      spanKm: 18_500,
      boundsCamZoom: 1.65,
      zoomTier: 'far',
      detent: 'peek',
    });
    const close = computeAdaptiveOverviewCamera({
      spanKm: 18_500,
      boundsCamZoom: 1.65,
      zoomTier: 'close',
      detent: 'peek',
    });
    const veryClose = computeAdaptiveOverviewCamera({
      spanKm: 18_500,
      boundsCamZoom: 1.65,
      zoomTier: 'very_close',
      detent: 'peek',
    });

    expect(far.isGlobeScale).toBe(true);
    expect(far.pitch).toBe(0);
    expect(far.bearing).toBe(0);
    expect(far.zoom).toBeLessThan(close.zoom);
    expect(close.zoom).toBeCloseTo(1.65, 2);
    expect(veryClose.zoom).toBeGreaterThan(close.zoom + 1.2);
  });

  it('keeps identical zoom in tactical Security tab vs normal overview for each tier', () => {
    for (const zoomTier of ['far', 'close', 'very_close'] as const) {
      const normal = computeAdaptiveOverviewCamera({
        spanKm: 108,
        boundsCamZoom: 9.2,
        zoomTier,
        detent: 'half',
      });
      const tactical = computeAdaptiveOverviewCamera({
        spanKm: 108,
        boundsCamZoom: 9.2,
        zoomTier,
        detent: 'half',
        tacticalTopdown: true,
      });

      expect(tactical.zoom).toBe(normal.zoom);
    }
  });
});
