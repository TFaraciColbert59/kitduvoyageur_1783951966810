'use client';

// src/features/messaging/components/TraceMap.tsx
//
// Carte d'une trace GPX / randonnée partagée en conversation :
// reprend exactement la cartographie vectorielle OpenFreeMap + palette outdoor
// d'Explorer (`applyExplorerBaseCartography`) et le tracé forestier à halo blanc
// + marqueurs Départ/Arrivée de `MapStage.tsx`. Rendu client uniquement.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  createMapStyle,
  SMOOTH_MAPLIBRE_OPTIONS,
  applySmoothMapPhysics,
} from '@/components/map/engine/createMapStyle';
import { OPENFREEMAP_STYLE_URL } from '@/components/map/engine/standardBase';
import {
  applyExplorerBaseCartography,
  asCartoMap,
} from '@/features/explorer-v2/map/explorerCartography';

export type TraceLineString = { type: 'LineString'; coordinates: [number, number][] };
export type TraceMultiLineString = { type: 'MultiLineString'; coordinates: [number, number][][] };
export type TraceGeometry = TraceLineString | TraceMultiLineString;

export interface TraceMapProps {
  geojson: TraceGeometry | null;
  height?: number | string;
  interactive?: boolean;
  padding?: number | { top: number; right: number; bottom: number; left: number };
}

function collectAllCoords(geo: TraceGeometry | null): [number, number][] {
  if (!geo) return [];
  if (geo.type === 'LineString') {
    return geo.coordinates.filter(
      (c): c is [number, number] =>
        Array.isArray(c) &&
        c.length >= 2 &&
        Number.isFinite(c[0]) &&
        Number.isFinite(c[1]),
    );
  }
  const out: [number, number][] = [];
  for (const seg of geo.coordinates) {
    if (!Array.isArray(seg)) continue;
    for (const c of seg) {
      if (Array.isArray(c) && c.length >= 2 && Number.isFinite(c[0]) && Number.isFinite(c[1])) {
        out.push([c[0], c[1]]);
      }
    }
  }
  return out;
}

function areCoordsClose(a: [number, number], b: [number, number]): boolean {
  return Math.abs(a[0] - b[0]) < 0.0008 && Math.abs(a[1] - b[1]) < 0.0008;
}

export function TraceMap({
  geojson,
  height = 260,
  interactive = true,
  padding,
}: TraceMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const allCoords = useMemo(() => collectAllCoords(geojson), [geojson]);
  const geoKey = useMemo(() => {
    if (allCoords.length < 2) return '';
    const first = allCoords[0];
    const last = allCoords[allCoords.length - 1];
    return `${geojson?.type ?? ''}:${allCoords.length}:${first[0].toFixed(4)},${first[1].toFixed(4)}:${last[0].toFixed(4)},${last[1].toFixed(4)}`;
  }, [geojson?.type, allCoords]);

  useEffect(() => {
    if (!geojson || allCoords.length < 2 || !containerRef.current) return;
    let map: import('maplibre-gl').Map | null = null;
    let cancelled = false;
    let fellBackToTopo = false;
    setError(null);

    const mountTraceLayers = (
      instance: import('maplibre-gl').Map,
      maplibregl: typeof import('maplibre-gl'),
    ) => {
      if (cancelled || !geojson || allCoords.length < 2) return;

      // Applique la cartographie outdoor exacte d'Explorer sur le fond vectoriel OpenFreeMap.
      if (!fellBackToTopo) {
        try {
          applyExplorerBaseCartography(asCartoMap(instance), {
            theme: 'light',
            mapBaseStyle: 'relief',
            isSatelliteActive: false,
          });
        } catch {
          /* style raster de repli */
        }
      }

      if (!instance.getSource('trace')) {
        instance.addSource('trace', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: geojson,
          },
        });
      }

      const start = allCoords[0];
      const end = allCoords[allCoords.length - 1];
      const isLoop = areCoordsClose(start, end);
      const endpointFeatures = isLoop
        ? [
            {
              type: 'Feature' as const,
              properties: { role: 'start' },
              geometry: { type: 'Point' as const, coordinates: start },
            },
          ]
        : [
            {
              type: 'Feature' as const,
              properties: { role: 'start' },
              geometry: { type: 'Point' as const, coordinates: start },
            },
            {
              type: 'Feature' as const,
              properties: { role: 'end' },
              geometry: { type: 'Point' as const, coordinates: end },
            },
          ];

      if (!instance.getSource('trace-endpoints')) {
        instance.addSource('trace-endpoints', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: endpointFeatures,
          },
        });
      }

      // Halo blanc Explorer (`MapStage.tsx:776`)
      if (!instance.getLayer('trace-casing')) {
        instance.addLayer({
          id: 'trace-casing',
          type: 'line',
          source: 'trace',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#FFFFFF',
            'line-width': 7.5,
            'line-opacity': 0.94,
          },
        });
      }

      // Tracé vert forêt Explorer (`MapStage.tsx:785`)
      if (!instance.getLayer('trace-line')) {
        instance.addLayer({
          id: 'trace-line',
          type: 'line',
          source: 'trace',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#17402C',
            'line-width': 4.4,
            'line-opacity': 0.96,
          },
        });
      }

      // Points Départ (#15803D) et Arrivée (#DC2626) à bordure blanche (`MapStage.tsx:794`)
      if (!instance.getLayer('trace-endpoints')) {
        instance.addLayer({
          id: 'trace-endpoints',
          type: 'circle',
          source: 'trace-endpoints',
          paint: {
            'circle-radius': 7,
            'circle-color': [
              'case',
              ['==', ['get', 'role'], 'start'],
              '#15803D',
              '#DC2626',
            ],
            'circle-stroke-width': 2.5,
            'circle-stroke-color': '#FFFFFF',
          },
        });
      }

      const bounds = allCoords.reduce(
        (b, c) => b.extend(c),
        new maplibregl.LngLatBounds(allCoords[0], allCoords[0]),
      );
      const fitPad =
        padding ??
        (typeof height === 'number' && height <= 190
          ? { top: 22, right: 22, bottom: 32, left: 22 }
          : { top: 56, right: 32, bottom: 56, left: 32 });
      instance.fitBounds(bounds, { padding: fitPad, maxZoom: 15.2, duration: 0 });
      setTimeout(() => {
        if (!cancelled) instance.resize();
      }, 60);
    };

    (async () => {
      try {
        const maplibregl = await import('maplibre-gl');
        if (cancelled || !containerRef.current) return;

        const instance = new maplibregl.Map({
          container: containerRef.current,
          style: OPENFREEMAP_STYLE_URL,
          interactive,
          attributionControl: false,
          ...SMOOTH_MAPLIBRE_OPTIONS,
        });
        map = instance;

        if (interactive) {
          applySmoothMapPhysics(instance, { lockRotation: true });
        }

        instance.on('style.load', () => {
          mountTraceLayers(instance, maplibregl);
        });

        instance.on('error', () => {
          if (cancelled || fellBackToTopo) return;
          // Repli silencieux sur le fond topo si le style OpenFreeMap échoue.
          if (!instance.isStyleLoaded()) {
            fellBackToTopo = true;
            try {
              instance.setStyle(createMapStyle('topo', { projection: 'mercator' }));
            } catch {
              setError('Carte indisponible');
            }
          }
        });
      } catch {
        if (!cancelled) setError('Carte indisponible');
      }
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geoKey, interactive]);

  if (error) return <div className="mattach-map-error">{error}</div>;

  return (
    <div
      className="mattach-map"
      ref={containerRef}
      style={{
        width: '100%',
        height: typeof height === 'number' ? `${height}px` : height,
        position: 'relative',
        background: '#EEF3EC',
      }}
      aria-label="Carte du tracé"
    />
  );
}
