'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  applySmoothMapPhysics,
  createMapStyle,
  type AtlasTileMode,
} from '@/components/map/engine/createMapStyle';
import type { CompasV6Day, CompasV6MapPoi } from '../types';

interface MapLike {
  remove: () => void;
  resize: () => void;
  flyTo: (opts: { center: [number, number]; zoom: number; duration: number }) => void;
  fitBounds: (bounds: unknown, opts: { padding: number; maxZoom: number; duration: number }) => void;
}

/**
 * Carte interactive MapLibre GL pour Compas V6 :
 * - Style officiel LKDV (`createMapStyle`, 100 % CSP-safe & 0 €)
 * - Physique 120Hz (`applySmoothMapPhysics`)
 * - Interconnexion bidirectionnelle : clic sur un marqueur J# → ouvre le jour dans le drawer ;
 *   sélection d'un jour dans le drawer → flyTo animé + mise en valeur du marqueur sur la carte.
 */
export function CompasMapView({
  days,
  routeGeojson = null,
  mapPois = [],
  expanded,
  activeDay = null,
  onSelectDay,
}: {
  days: CompasV6Day[];
  routeGeojson?: { type: 'LineString'; coordinates: [number, number][] } | null;
  mapPois?: CompasV6MapPoi[];
  expanded: boolean;
  activeDay?: number | null;
  onSelectDay?: (day: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLike | null>(null);
  const boundsRef = useRef<unknown>(null);
  const pinsRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const onSelectDayRef = useRef(onSelectDay);
  onSelectDayRef.current = onSelectDay;

  const [tileMode, setTileMode] = useState<AtlasTileMode>('topo');
  const [showPois, setShowPois] = useState(true);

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
    let instance: MapLike | null = null;
    let ro: ResizeObserver | null = null;
    const pinMap = new Map<number, HTMLDivElement>();
    pinsRef.current = pinMap;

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
        instance = map as unknown as MapLike;
        mapRef.current = instance;

        const paintOverlay = () => {
          if (cancelled) return;
          const routedCoords =
            routeGeojson?.coordinates && routeGeojson.coordinates.length >= 2
              ? routeGeojson.coordinates
              : coords.map((c) => [c.lon, c.lat] as [number, number]);
          if (routedCoords.length >= 2 && !map.getSource('compas-v6-route')) {
            map.addSource('compas-v6-route', {
              type: 'geojson',
              data: {
                type: 'Feature',
                properties: {},
                geometry: { type: 'LineString', coordinates: routedCoords },
              },
            });
            map.addLayer({
              id: 'compas-v6-route-casing',
              type: 'line',
              source: 'compas-v6-route',
              paint: {
                'line-color': '#ffffff',
                'line-width': 6,
                'line-opacity': 0.88,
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
            for (const c of routedCoords) bounds.extend(c as [number, number]);
            boundsRef.current = bounds;
            map.fitBounds(bounds, { padding: 52, maxZoom: 12, duration: 450 });
          }

          if (showPois && mapPois.length > 0) {
            for (const poi of mapPois.slice(0, 24)) {
              const dot = document.createElement('div');
              dot.title = poi.name;
              const bg =
                poi.category === 'water'
                  ? '#3F93B8'
                  : poi.category === 'shelter' || poi.category === 'lodging'
                    ? '#8F671E'
                    : '#5B7F55';
              dot.style.cssText = `width:12px;height:12px;border-radius:9999px;background:${bg};border:2px solid #ffffff;box-shadow:0 2px 6px rgba(23,43,36,0.3);`;
              new maplibregl.Marker({ element: dot }).setLngLat([poi.lon, poi.lat]).addTo(map);
            }
          }

          for (const c of coords) {
            const pin = document.createElement('div');
            pin.textContent = `J${c.day}`;
            pin.title = c.title;
            pin.style.cssText =
              'width:30px;height:30px;border-radius:9999px;background:#17402C;color:#ffffff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(23,64,44,0.35);border:2px solid #ffffff;cursor:pointer;transition:transform 220ms cubic-bezier(0.32,0.72,0,1),box-shadow 220ms ease,background 220ms ease;';
            pin.addEventListener('click', (e) => {
              e.stopPropagation();
              onSelectDayRef.current?.(c.day);
            });
            pinMap.set(c.day, pin);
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
      pinMap.clear();
    };
  }, [coords, coordsSignature, tileMode, showPois, mapPois, routeGeojson]);

  // Synchronisation animée Drawer → Carte (flyTo + mise en valeur du pin actif)
  useEffect(() => {
    const map = mapRef.current;
    pinsRef.current.forEach((pin, dayNum) => {
      const isSelected = activeDay === dayNum;
      pin.style.transform = isSelected ? 'scale(1.28)' : 'scale(1)';
      pin.style.background = isSelected ? '#226148' : '#17402C';
      pin.style.boxShadow = isSelected
        ? '0 0 0 6px rgba(34, 97, 72, 0.28), 0 6px 16px rgba(23, 64, 44, 0.45)'
        : '0 3px 10px rgba(23, 64, 44, 0.35)';
      pin.style.zIndex = isSelected ? '10' : '1';
    });

    if (!map) return;
    if (activeDay != null) {
      const target = coords.find((c) => c.day === activeDay);
      if (target) {
        try {
          map.flyTo({ center: [target.lon, target.lat], zoom: 12.2, duration: 650 });
        } catch {
          /* ignore */
        }
      }
    } else if (boundsRef.current) {
      try {
        map.fitBounds(boundsRef.current, { padding: 52, maxZoom: 12, duration: 550 });
      } catch {
        /* ignore */
      }
    }
  }, [activeDay, coords]);

  useEffect(() => {
    const m = mapRef.current;
    if (m?.resize) {
      const id = window.setTimeout(() => m.resize(), 340);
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
      <div
        style={{
          position: 'absolute',
          right: 12,
          bottom: 30,
          zIndex: 12,
          display: 'flex',
          gap: 6,
        }}
      >
        {mapPois.length > 0 && (
          <button
            type="button"
            className="cp6-glass-capsule"
            onClick={() => setShowPois((v) => !v)}
            style={{
              border: 0,
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 600,
              color: showPois ? '#17402C' : '#56665D',
              cursor: 'pointer',
            }}
            aria-label="Afficher ou masquer les points terrain"
          >
            {showPois ? `POIs (${mapPois.length})` : 'POIs masqués'}
          </button>
        )}
        <button
          type="button"
          className="cp6-glass-capsule"
          onClick={() => setTileMode((m) => (m === 'topo' ? 'satellite' : 'topo'))}
          style={{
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
    </div>
  );
}
