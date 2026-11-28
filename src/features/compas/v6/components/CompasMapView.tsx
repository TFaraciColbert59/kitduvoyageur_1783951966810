'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { applySmoothMapPhysics } from '@/components/map/engine/createMapStyle';
import {
  attachClubDemFallback,
  clubSkyForMode,
  createClub3DStyle,
  syncClubProjectionAndTerrain,
  type Club3DBaseStyle,
} from '@/components/clubs/map/createClub3DStyle';
import {
  createExplorerThree3DLayer,
  type ExplorerThree3DController,
  type Floating3DEntityKind,
  type Floating3DItem,
} from '@/features/explorer-v2/map/explorerThree3DLayer';
import type { CompasV6Day, CompasV6MapPoi } from '../types';

/**
 * Carte 3D Alpine LKDV pour Compas V6 — identique à Clubs / Carnets / Explorer :
 * - Relief 3D DEM réel (Mapterhorn + repli AWS Terrarium) + ciel atmosphérique (`createClub3DStyle`)
 * - Tracé itinéraire garanti au-dessus des couches (casing blanc + vert forêt LKDV + flèches pointillées)
 * - Éléments 3D flottants Three.js r186 (`createExplorerThree3DLayer`) utilisant les modèles GLB
 *   de `/models/explorer/` : Départ (`trailhead`), Refuges (`refuge`), Bivouacs (`bivouac`),
 *   Villages/Étapes (`village`), Arrivée (`summit`) et POIs terrain (`water`, `train_station`).
 * - Interconnexion bidirectionnelle complète avec les tiroirs Compas V6 (`flyTo` + highlight 3D + VFX).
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
  const threeCanvasRef = useRef<HTMLCanvasElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const threeCtrlRef = useRef<ExplorerThree3DController | null>(null);
  const boundsRef = useRef<unknown>(null);
  const pinsRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const onSelectDayRef = useRef(onSelectDay);
  onSelectDayRef.current = onSelectDay;

  const [baseMode, setBaseMode] = useState<Club3DBaseStyle>('topo3d');
  const [show3D, setShow3D] = useState(true);

  const coords = useMemo(
    () =>
      days
        .filter(
          (d) =>
            typeof d.lat === 'number' &&
            typeof d.lon === 'number' &&
            Number.isFinite(d.lat) &&
            Number.isFinite(d.lon)
        )
        .map((d, idx, arr) => ({
          day: d.day,
          title: d.to,
          lat: d.lat as number,
          lon: d.lon as number,
          stayKind: d.stayKind,
          isFirst: idx === 0,
          isLast: idx === arr.length - 1,
        })),
    [days]
  );

  // Construire les entités 3D Compas (modèles GLB stylisés) pour chaque étape + POIs terrain
  const floating3DItems = useMemo<Floating3DItem[]>(() => {
    const items: Floating3DItem[] = coords.map((c) => {
      let kind: Floating3DEntityKind = 'village';
      if (c.isFirst) kind = 'trailhead';
      else if (c.isLast && coords.length > 1) kind = 'summit';
      else if (c.stayKind === 'bivouac') kind = 'bivouac';
      else if (c.stayKind === 'refuge') kind = 'refuge';

      return {
        id: `compas-day-${c.day}`,
        kind,
        lng: c.lon,
        lat: c.lat,
        label: `J${c.day} · ${c.title}`,
        selected: activeDay === c.day,
        sourceCategory: 'pin',
        properties: { day: c.day, title: c.title },
      };
    });

    for (const poi of mapPois.slice(0, 12)) {
      const kind: Floating3DEntityKind =
        poi.category === 'water'
          ? 'water'
          : poi.category === 'shelter'
            ? 'refuge'
            : poi.category === 'transit'
              ? 'train_station'
              : 'village';
      items.push({
        id: `compas-poi-${poi.id}`,
        kind,
        lng: poi.lon,
        lat: poi.lat,
        label: poi.name,
        sourceCategory: 'pin',
      });
    }
    return items;
  }, [coords, mapPois, activeDay]);

  const routeLineCoords = useMemo<[number, number][]>(() => {
    if (routeGeojson?.coordinates && routeGeojson.coordinates.length >= 2) {
      return routeGeojson.coordinates;
    }
    return coords.map((c) => [c.lon, c.lat]);
  }, [routeGeojson, coords]);

  const coordsSignature = useMemo(
    () => routeLineCoords.map((c) => `${c[0].toFixed(4)},${c[1].toFixed(4)}`).join('|'),
    [routeLineCoords]
  );

  // Initialisation de la carte 3D Alpine LKDV + Three.js 3D Diorama Layer
  useEffect(() => {
    const el = containerRef.current;
    if (!el || coords.length === 0) return;

    let cancelled = false;
    let mapInstance: MapLibreMap | null = null;
    let detachDemFallback: (() => void) | null = null;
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
          style: createClub3DStyle(baseMode, { projection: 'mercator', isOutdoor: false }),
          center,
          zoom: coords.length > 1 ? 10 : 11.5,
          pitch: 48,
          bearing: -12,
          maxPitch: 70,
          attributionControl: false,
        });

        applySmoothMapPhysics(map);
        mapInstance = map;
        mapRef.current = map;

        const ensureRouteAndTerrain = () => {
          if (cancelled) return;

          // 1. Ciel atmosphérique & relief 3D DEM (identique Clubs / Explorer)
          try {
            map.setSky(clubSkyForMode(baseMode));
            syncClubProjectionAndTerrain(map, baseMode, 'aws', true);
          } catch {
            /* ignore */
          }

          // 2. Tracé itinéraire garanti au-dessus de toutes les couches (casing + core + tirets directionnels)
          const geojsonData = {
            type: 'Feature' as const,
            properties: {},
            geometry: {
              type: 'LineString' as const,
              coordinates: routeLineCoords,
            },
          };

          try {
            const existingSrc = map.getSource('compas-v6-route') as
              | { setData?: (d: unknown) => void }
              | undefined;
            if (existingSrc?.setData) {
              existingSrc.setData(geojsonData);
            } else if (routeLineCoords.length >= 2) {
              map.addSource('compas-v6-route', {
                type: 'geojson',
                data: geojsonData,
              });
              map.addLayer({
                id: 'compas-v6-route-casing',
                type: 'line',
                source: 'compas-v6-route',
                layout: { 'line-cap': 'round', 'line-join': 'round' },
                paint: {
                  'line-color': '#ffffff',
                  'line-width': 8,
                  'line-opacity': 0.92,
                },
              });
              map.addLayer({
                id: 'compas-v6-route-line',
                type: 'line',
                source: 'compas-v6-route',
                layout: { 'line-cap': 'round', 'line-join': 'round' },
                paint: {
                  'line-color': '#17402C',
                  'line-width': 4.5,
                  'line-opacity': 0.98,
                },
              });
              map.addLayer({
                id: 'compas-v6-route-dash',
                type: 'line',
                source: 'compas-v6-route',
                layout: { 'line-cap': 'round', 'line-join': 'round' },
                paint: {
                  'line-color': '#D3EBD9',
                  'line-width': 2,
                  'line-dasharray': [2, 3],
                  'line-opacity': 0.95,
                },
              });
            }
          } catch {
            /* style en cours de chargement */
          }
        };

        map.on('style.load', ensureRouteAndTerrain);
        map.on('load', () => {
          ensureRouteAndTerrain();
          detachDemFallback = attachClubDemFallback(map, () => undefined);

          // Cadrage initial fluide en 3D sur tout l'itinéraire
          if (routeLineCoords.length >= 2) {
            const bounds = new maplibregl.LngLatBounds();
            for (const c of routeLineCoords) bounds.extend(c);
            boundsRef.current = bounds;
            map.fitBounds(bounds, { padding: 56, maxZoom: 12.5, pitch: 48, duration: 550 });
          }

          // Attacher le moteur 3D Three.js r186 (éléments 3D GLB flottants Compas)
          if (threeCanvasRef.current) {
            const ctrl = createExplorerThree3DLayer();
            ctrl.attach(map, threeCanvasRef.current);
            ctrl.setEnabled(show3D);
            ctrl.setItems(floating3DItems);
            threeCtrlRef.current = ctrl;
          }
        });

        // Marqueurs compacts J1..Jn cliquables (complémentaires aux modèles 3D)
        for (const c of coords) {
          const pin = document.createElement('div');
          pin.textContent = `J${c.day}`;
          pin.title = c.title;
          pin.style.cssText =
            'width:28px;height:28px;border-radius:9999px;background:#17402C;color:#ffffff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(23,64,44,0.38);border:2px solid #ffffff;cursor:pointer;transition:transform 220ms cubic-bezier(0.32,0.72,0,1),box-shadow 220ms ease,background 220ms ease;';
          pin.addEventListener('click', (e) => {
            e.stopPropagation();
            onSelectDayRef.current?.(c.day);
          });
          pinMap.set(c.day, pin);
          new maplibregl.Marker({ element: pin, anchor: 'bottom' })
            .setLngLat([c.lon, c.lat])
            .addTo(map);
        }

        // Interaction clic sur un modèle 3D flottant → ouvre le jour correspondant
        map.on('click', (ev) => {
          const picked = threeCtrlRef.current?.pickAtPoint(ev.point.x, ev.point.y, 28);
          const dayNum = picked?.properties?.day;
          if (typeof dayNum === 'number') {
            threeCtrlRef.current?.triggerSelectionJuice(picked!.id);
            onSelectDayRef.current?.(dayNum);
          }
        });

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
      detachDemFallback?.();
      threeCtrlRef.current?.dispose();
      threeCtrlRef.current = null;
      mapInstance?.remove();
      mapRef.current = null;
      pinMap.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- réinitialise uniquement au changement de fond ou de tracé
  }, [coordsSignature, baseMode]);

  // Synchronisation des éléments 3D Three.js (sans recréer la carte)
  useEffect(() => {
    const ctrl = threeCtrlRef.current;
    if (!ctrl) return;
    ctrl.setEnabled(show3D);
    ctrl.setItems(floating3DItems);
  }, [floating3DItems, show3D]);

  // Synchronisation animée Drawer → Carte 3D (flyTo + pitch 54° + VFX 3D + highlight pin)
  useEffect(() => {
    const map = mapRef.current;
    const ctrl = threeCtrlRef.current;

    pinsRef.current.forEach((pin, dayNum) => {
      const isSelected = activeDay === dayNum;
      pin.style.transform = isSelected ? 'scale(1.26)' : 'scale(1)';
      pin.style.background = isSelected ? '#226148' : '#17402C';
      pin.style.boxShadow = isSelected
        ? '0 0 0 6px rgba(34, 97, 72, 0.3), 0 6px 16px rgba(23, 64, 44, 0.45)'
        : '0 3px 10px rgba(23, 64, 44, 0.38)';
      pin.style.zIndex = isSelected ? '10' : '1';
    });

    if (ctrl) {
      const selId = activeDay != null ? `compas-day-${activeDay}` : null;
      ctrl.setSelectedId(selId);
      if (selId) ctrl.triggerSelectionJuice(selId);
    }

    if (!map) return;
    if (activeDay != null) {
      const target = coords.find((c) => c.day === activeDay);
      if (target) {
        try {
          map.flyTo({ center: [target.lon, target.lat], zoom: 12.6, pitch: 54, duration: 680 });
        } catch {
          /* ignore */
        }
      }
    } else if (boundsRef.current) {
      try {
        map.fitBounds(boundsRef.current as Parameters<MapLibreMap['fitBounds']>[0], {
          padding: 56,
          maxZoom: 12.5,
          pitch: 48,
          duration: 550,
        });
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
        aria-label="Carte 3D interactive de l'itinéraire"
      />
      {/* Canvas WebGL Three.js isolé pour les éléments 3D GLB flottants Compas */}
      <canvas
        ref={threeCanvasRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 5,
        }}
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
        <button
          type="button"
          className="cp6-glass-capsule"
          onClick={() => setShow3D((v) => !v)}
          style={{
            border: 0,
            padding: '6px 12px',
            fontSize: 12,
            fontWeight: 600,
            color: show3D ? '#17402C' : '#56665D',
            cursor: 'pointer',
          }}
          aria-label="Activer ou masquer les éléments 3D"
        >
          {show3D ? '3D actif' : '3D off'}
        </button>
        <button
          type="button"
          className="cp6-glass-capsule"
          onClick={() => setBaseMode((m) => (m === 'topo3d' ? 'ign-ortho' : 'topo3d'))}
          style={{
            border: 0,
            padding: '6px 12px',
            fontSize: 12,
            fontWeight: 600,
            color: '#17402C',
            cursor: 'pointer',
          }}
          aria-label="Changer le fond de carte 3D"
        >
          {baseMode === 'topo3d' ? 'Satellite' : 'Relief 3D'}
        </button>
      </div>
    </div>
  );
}
