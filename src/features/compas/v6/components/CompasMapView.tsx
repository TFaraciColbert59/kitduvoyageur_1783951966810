'use client';

import { useEffect, useMemo, useRef } from 'react';
import type { CompasV6Day } from '../types';

/**
 * Carte interactive MapLibre GL légère pour Compas V6 :
 * trace l'itinéraire jour par jour et place les marqueurs numérotés J1..Jn.
 */
export function CompasMapView({
  days,
  expanded,
}: {
  days: CompasV6Day[];
  expanded: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<unknown>(null);

  const coords = useMemo(
    () =>
      days
        .filter((d) => typeof d.lat === 'number' && typeof d.lon === 'number')
        .map((d) => ({ day: d.day, title: d.to, lat: d.lat as number, lon: d.lon as number })),
    [days]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || coords.length === 0) return;

    let cancelled = false;
    let instance: { remove: () => void; resize: () => void } | null = null;

    void import('maplibre-gl').then((ml) => {
      if (cancelled || !containerRef.current) return;
      const maplibregl = ml.default ?? ml;
      const center: [number, number] = [coords[0].lon, coords[0].lat];
      const map = new maplibregl.Map({
        container: containerRef.current,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center,
        zoom: 9,
        attributionControl: false,
      });

      instance = map;
      mapRef.current = map;

      map.on('load', () => {
        if (cancelled) return;
        const lineCoords = coords.map((c) => [c.lon, c.lat]);
        if (lineCoords.length >= 2) {
          map.addSource('compas-v6-route', {
            type: 'geojson',
            data: {
              type: 'Feature',
              properties: {},
              geometry: { type: 'LineString', coordinates: lineCoords },
            },
          });
          map.addLayer({
            id: 'compas-v6-route-line',
            type: 'line',
            source: 'compas-v6-route',
            paint: {
              'line-color': '#17402C',
              'line-width': 3.5,
              'line-opacity': 0.88,
            },
          });

          const bounds = new maplibregl.LngLatBounds();
          for (const c of lineCoords) bounds.extend(c as [number, number]);
          map.fitBounds(bounds, { padding: 48, maxZoom: 12, duration: 500 });
        }

        for (const c of coords) {
          const pin = document.createElement('div');
          pin.textContent = `J${c.day}`;
          pin.style.cssText =
            'width:28px;height:28px;border-radius:9999px;background:#17402C;color:#ffffff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(23,64,44,0.35);border:2px solid #ffffff;';
          new maplibregl.Marker({ element: pin }).setLngLat([c.lon, c.lat]).addTo(map);
        }
      });
    }).catch(() => undefined);

    return () => {
      cancelled = true;
      instance?.remove();
      mapRef.current = null;
    };
  }, [coords]);

  useEffect(() => {
    const m = mapRef.current as { resize?: () => void } | null;
    if (m?.resize) {
      const id = window.setTimeout(() => m.resize?.(), 340);
      return () => window.clearTimeout(id);
    }
  }, [expanded]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        background: 'linear-gradient(135deg, #ebf2ec 0%, #d3ebd9 100%)',
      }}
      aria-label="Carte interactive de l'itinéraire"
    />
  );
}
