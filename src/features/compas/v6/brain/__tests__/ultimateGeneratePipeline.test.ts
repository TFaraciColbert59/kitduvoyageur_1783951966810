import { describe, expect, it, vi } from 'vitest';
import {
  buildGeodesicArc,
  buildHybridRouteGeometry,
  compasGenerateRequestSchema,
  mergeDispatchedMetadataIntoDays,
  sampleStageIndices,
} from '../../engine/hybridRouteGeometry';
import type { CompasV6Day } from '../../types';

describe('Task 6 — Unified SSE Generation Pipeline Helpers & 1..365d Geodesic Routing', () => {
  it('compasGenerateRequestSchema accepte 180 et 365 jours (et budget long voyage) mais rejette 366 jours', () => {
    expect(
      compasGenerateRequestSchema.safeParse({
        prompt: 'Tour du monde 6 mois',
        hardSettings: { durationDays: 180, budgetEur: 18000 },
      }).success
    ).toBe(true);

    expect(
      compasGenerateRequestSchema.safeParse({
        prompt: 'Voyage d’un an autour du monde',
        hardSettings: { durationDays: 365, budgetEur: 45000 },
      }).success
    ).toBe(true);

    expect(
      compasGenerateRequestSchema.safeParse({
        prompt: 'Trop long',
        hardSettings: { durationDays: 366 },
      }).success
    ).toBe(false);
  });

  it('buildGeodesicArc génère une courbe grand-cercle fluide entre deux continents', () => {
    const arc = buildGeodesicArc([2.3522, 48.8566], [139.6917, 35.6895], 16);
    expect(arc.length).toBeGreaterThanOrEqual(10);
    expect(arc[0][0]).toBeCloseTo(2.3522, 2);
    expect(arc[0][1]).toBeCloseTo(48.8566, 2);
    expect(arc[arc.length - 1][0]).toBeCloseTo(139.6917, 2);
    expect(arc[arc.length - 1][1]).toBeCloseTo(35.6895, 2);
    // Un grand cercle Paris -> Tokyo monte nettement plus au nord (Sibérie ~65°N) qu'une ligne droite plate (~42°N)
    const maxLat = Math.max(...arc.map((p) => p[1]));
    expect(maxLat).toBeGreaterThan(56);
    for (const [lon, lat] of arc) {
      expect(Number.isFinite(lon) && Math.abs(lon) <= 180).toBe(true);
      expect(Number.isFinite(lat) && Math.abs(lat) <= 90).toBe(true);
    }
  });

  it('sampleStageIndices couvre du premier au dernier jour sans jamais dépasser la limite', () => {
    const indices = sampleStageIndices(365, 14);
    expect(indices.length).toBeLessThanOrEqual(14);
    expect(indices[0]).toBe(0);
    expect(indices[indices.length - 1]).toBe(364);
    // Strictement croissants et uniques
    for (let i = 1; i < indices.length; i += 1) {
      expect(indices[i]).toBeGreaterThan(indices[i - 1]);
    }
  });

  it('buildHybridRouteGeometry route uniquement les tronçons terrestres (<= 900 km) et trace des arcs géodésiques sur les vols/océans', async () => {
    const days: CompasV6Day[] = [
      {
        day: 1,
        date: '2026-12-01',
        title: 'Paris',
        from: 'Paris',
        to: 'Paris',
        lat: 48.8566,
        lon: 2.3522,
        distanceKm: 10,
        elevationGainM: 50,
        move: 'marche',
        stayName: 'Paris',
        stayKind: 'hebergement',
        stayPriceEur: 90,
        notes: null,
      },
      {
        day: 2,
        date: '2026-12-02',
        title: 'Reykjavik',
        from: 'Paris',
        to: 'Reykjavik',
        lat: 64.1466,
        lon: -21.9426,
        distanceKm: 12,
        elevationGainM: 120,
        move: 'vol',
        stayName: 'Reykjavik',
        stayKind: 'hebergement',
        stayPriceEur: 120,
        notes: null,
      },
      {
        day: 3,
        date: '2026-12-03',
        title: 'Vík í Mýrdal',
        from: 'Reykjavik',
        to: 'Vík í Mýrdal',
        lat: 63.4186,
        lon: -19.006,
        distanceKm: 185,
        elevationGainM: 420,
        move: 'voiture',
        stayName: 'Vík',
        stayKind: 'hebergement',
        stayPriceEur: 110,
        notes: null,
      },
      {
        day: 4,
        date: '2026-12-04',
        title: 'Tokyo',
        from: 'Vík í Mýrdal',
        to: 'Tokyo',
        lat: 35.6895,
        lon: 139.6917,
        distanceKm: 14,
        elevationGainM: 90,
        move: 'vol',
        stayName: 'Tokyo',
        stayKind: 'hebergement',
        stayPriceEur: 100,
        notes: null,
      },
    ];

    const routeLegFn = vi.fn(async (pts: Array<{ lat: number; lon: number }>) => [
      [pts[0].lon, pts[0].lat] as [number, number],
      [(pts[0].lon + pts[1].lon) / 2, (pts[0].lat + pts[1].lat) / 2 + 0.05] as [number, number],
      [pts[1].lon, pts[1].lat] as [number, number],
    ]);

    const geo = await buildHybridRouteGeometry({
      days,
      routeMode: 'voiture',
      routeLegFn,
    });

    expect(geo).not.toBeNull();
    expect(geo?.type).toBe('LineString');
    expect(geo?.coordinates.length).toBeGreaterThan(20);
    // Seul le tronçon terrestre Reykjavik -> Vík (~165 km) doit appeler le routeur routier
    expect(routeLegFn).toHaveBeenCalledTimes(1);
  });

  it('buildHybridRouteGeometry plafonne les appels de routage réseau sur un long périple (<= 12 appels)', async () => {
    const days: CompasV6Day[] = Array.from({ length: 40 }, (_, i) => ({
      day: i + 1,
      date: `2026-06-${String((i % 28) + 1).padStart(2, '0')}`,
      title: `Étape ${i + 1}`,
      from: i === 0 ? 'Départ' : `Étape ${i}`,
      to: `Étape ${i + 1}`,
      lat: 45 + i * 0.12,
      lon: 5 + i * 0.14,
      distanceKm: 18,
      elevationGainM: 400,
      move: 'voiture',
      stayName: `Gîte ${i + 1}`,
      stayKind: 'hebergement',
      stayPriceEur: 65,
      notes: null,
    }));

    const routeLegFn = vi.fn(async (pts: Array<{ lat: number; lon: number }>) => [
      [pts[0].lon, pts[0].lat] as [number, number],
      [pts[1].lon, pts[1].lat] as [number, number],
    ]);

    const geo = await buildHybridRouteGeometry({
      days,
      routeMode: 'voiture',
      routeLegFn,
    });

    expect(geo).not.toBeNull();
    expect(routeLegFn.mock.calls.length).toBeLessThanOrEqual(12);
  });

  it('mergeDispatchedMetadataIntoDays préserve countryCode, dnaSourceTag, petitPlaisir et le mode de transport intercontinental', () => {
    const verifiedDays: CompasV6Day[] = [
      {
        day: 1,
        date: '2026-12-10',
        title: 'Inari',
        from: 'Rovaniemi',
        to: 'Inari',
        lat: 68.906,
        lon: 27.0275,
        distanceKm: 12,
        elevationGainM: 220,
        move: 'Marche',
        stayName: 'Cabane Inari',
        stayKind: 'bivouac',
        stayPriceEur: 0,
        notes: 'Étape nordique',
      },
    ];
    const enriched = mergeDispatchedMetadataIntoDays(verifiedDays, [
      {
        day: 1,
        countryCode: 'FI',
        dnaReason: 'Belvédère sombre hors pollution lumineuse',
        dnaSourceTag: "D'après ton post communauté",
        petitPlaisir: 'Sauna finlandais au feu de bois',
        move: 'vol',
      },
    ]);
    expect(enriched[0].countryCode).toBe('FI');
    expect(enriched[0].dnaSourceTag).toBe("D'après ton post communauté");
    expect(enriched[0].petitPlaisir).toBe('Sauna finlandais au feu de bois');
    expect(enriched[0].move).toBe('vol');
  });
});
