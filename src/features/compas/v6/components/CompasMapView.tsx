'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  applySmoothMapPhysics,
  createMapStyle,
  type AtlasTileMode,
} from '@/components/map/engine/createMapStyle';
import type { CompasV6Day } from '../types';

/**
 * Carte interactive MapLibre GL pour Compas V6 :
 * utilise le style officiel LKDV (`createMapStyle`, 100 % compatible CSP & 0 €),
 * la physique fluide 120Hz (`applySmoothMapPhysics`), trace l'itinéraire jour par jour
 * et place les marqueurs numérotés J1..Jn.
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
  const [tileMode, setTileMode] = useState<AtlasTileMode>('topo');

  const coords = useMemo(
    () =>
      days
        .filter((d) => typeof d.lat === 'number' && typeof d.lon === 'number' && Number.isFinite(d.lat) && Number.isFinite(d.lon))
        .map((d) => ({ day: d.day, title: d.to, lat: d.lat as number, lon: d.lon as number })),
    [days]
  );

  const coordsSignature = useMemo(
    () => coords.map((c) => `${c.day}:${c.lat.toFixed(4)},${c.lon.toFixed(4)}`).join('|'),
    [coords]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || coords.length === 0) return;

    let cancelled = false;
    let instance: { remove: () => void; resize: () => void } | null = null;
    let ro: ResizeObserver | null = null;

    void import('maplibre-gl')
      .then((ml) => {
        if (cancelled || !containerRef.current) return;
        const maplibregl = ml.default ?? ml;
        const center: [number, number] = [coords[0].lon, coords[0].lat];
        const map = new maplibregl.Map({
          container: containerRef.current,
          style: createMapStyle(tileMode),
          center,
          zoom: coords.length > 1 ? 9 : 11,
          attributionControl: false,
        });

        applySmoothMapPhysics(map);
        instance = map;
        mapRef.current = map;

        const paintOverlay = () => {
          if (cancelled) return;
          const lineCoords = coords.map((c) => [c.lon, c.lat]);
          if (lineCoords.length >= 2 && !map.getSource('compas-v6-route')) {
            map.addSource('compas-v6-route', {
              type: 'geojson',
              data: {
                type: 'Feature',
                properties: {},
                geometry: { type: 'LineString', coordinates: lineCoords },
              },
            });
            map.addLayer({
              id: 'compas-v6-route-casing',
              type: 'line',
              source: 'compas-v6-route',
              paint: {
                'line-color': '#ffffff',
                'line-width': 6,
                'line-opacity': 0.85,
              },
            });
            map.addLayer({
              id: 'compas-v6-route-line',
              type: 'line',
              source: 'compas-v6-route',
              paint: {
                'line-color': '#17402C',
                'line-width': 3.5,
                'line-opacity': 0.95,
              },
            });

            const bounds = new maplibregl.LngLatBounds();
            for (const c of lineCoords) bounds.extend(c as [number, number]);
            map.fitBounds(bounds, { padding: 52, maxZoom: 12, duration: 450 });
          }

          for (const c of coords) {
            const pin = document.createElement('div');
            pin.textContent = `J${c.day}`;
            pin.title = c.title;
            pin.style.cssText =
              'width:28px;height:28px;border-radius:9999px;background:#17402C;color:#ffffff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(23,64,44,0.35);border:2px solid #ffffff;cursor:pointer;';
            new maplibregl.Marker({ element: pin }).setLngLat([c.lon, c.lat]).addTo(map);
          }
        };

        if (map.isStyleLoaded()) {
          paintOverlay();
        } else {
          map.on('load', paintOverlay);
        }

        if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
          ro = new ResizeObserver(() => {
            try {
              map.resize();
            } catch {
              /* ignore */
            }
          });
          ro.observe(containerRef.current);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      ro?.disconnect();
      instance?.remove();
      mapRef.current = null;
    };
  }, [coords, coordsSignature, tileMode]);

  useEffect(() => {
    const m = mapRef.current as { resize?: () => void } | null;
    if (m?.resize) {
      const id = window.setTimeout(() => m.resize?.(), 340);
      return () => window.clearTimeout(id);
    }
  }, [expanded]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100%',
          background: 'linear-gradient(135deg, #ebf2ec 0%, #d3ebd9 100%)',
        }}
        aria-label="Carte interactive de l'itinéraire"
      />
      <button
        type="button"
        className="cp6-glass-capsule"
        onClick={() => setTileMode((m) => (m === 'topo' ? 'satellite' : 'topo'))}
        style={{
          position: 'absolute',
          right: 12,
          bottom: 30,
          zIndex: 12,
          border: 0,
          padding: '6px 12px',
          fontSize: 12,
          fontWeight: 600,
          color: '#17402C',
          cursor: 'pointer',
        }}
        aria-label="Changer le fond de carte"
      >
        {tileMode === 'topo' ? 'Satellite' : 'Relief'}
      </button>
    </div>
  );
}
