import { describe, expect, it } from 'vitest';
import { computeAdaptiveOverviewCamera } from '../map/compasCameraDirector';

describe('computeAdaptiveOverviewCamera — Chantier 3B Globe Monde & Cadrage Multi-Échelles', () => {
  it('frames multi-continent World Tours at Globe scale (never clamped to 4.6)', () => {
    const res = computeAdaptiveOverviewCamera({
      spanKm: 18_500,
      boundsCamZoom: 1.52,
      zoomTier: 'far',
      detent: 'peek',
    });

    expect(res.isGlobeScale).toBe(true);
    expect(res.zoom).toBeLessThanOrEqual(2.35);
    expect(res.zoom).toBeGreaterThanOrEqual(1.1);
    expect(res.pitch).toBe(0);
    expect(res.bearing).toBe(0);
    expect(res.scaleBadge).toBe('Globe Monde');
  });

  it('frames continental journeys (Lapland / cross-Europe) cleanly without clipping', () => {
    const res = computeAdaptiveOverviewCamera({
      spanKm: 2_100,
      boundsCamZoom: 3.4,
      zoomTier: 'far',
      detent: 'peek',
    });

    expect(res.isGlobeScale).toBe(false);
    expect(res.zoom).toBeGreaterThanOrEqual(2.5);
    expect(res.zoom).toBeLessThanOrEqual(6.4);
    expect(res.pitch).toBe(14);
    expect(res.scaleBadge).toBe('Vue continentale');
  });

  it('preserves crisp regional framing for local alpine/GR itineraries', () => {
    const res = computeAdaptiveOverviewCamera({
      spanKm: 68,
      boundsCamZoom: 9.8,
      zoomTier: 'far',
      detent: 'peek',
      axisBearing: 45,
    });

    expect(res.isGlobeScale).toBe(false);
    expect(res.zoom).toBeGreaterThanOrEqual(9.8);
    expect(res.pitch).toBe(26);
    expect(res.scaleBadge).toBe('Vue globale');
  });

  it('keeps Globe scale even in tactical top-down Security tab on a World Tour', () => {
    const res = computeAdaptiveOverviewCamera({
      spanKm: 16_000,
      boundsCamZoom: 1.4,
      zoomTier: 'far',
      detent: 'half',
      tacticalTopdown: true,
    });

    expect(res.isGlobeScale).toBe(true);
    expect(res.zoom).toBeLessThanOrEqual(2.0);
    expect(res.pitch).toBe(0);
  });
});
