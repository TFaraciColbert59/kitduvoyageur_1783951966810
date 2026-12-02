'use client';

import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  setWorkerUrl,
  type GeoJSONSource,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  SMOOTH_MAPLIBRE_OPTIONS,
  applySmoothMapPhysics,
} from '@/components/map/engine/createMapStyle';
import { OPENFREEMAP_STYLE_URL } from '@/components/map/engine/standardBase';
import {
  applyExplorerBaseCartography,
  applyExplorerSky,
  asCartoMap,
  findHillshadeBeforeId,
  hillshadePaintForTheme,
} from '@/features/explorer-v2/map/explorerCartography';
import type { HubRoutePoint } from '../components/mobile/HubRouteMap';
import { maplibreTokens } from '@/design/tokens.generated';
import type { CockpitData, CockpitStep } from './model';
import { hubSectionHref } from '../registry/hubSectionRegistry';
import styles from './cockpit.module.css';

const MAP_LOAD_TIMEOUT_MS = 5_000;

class HubMapErrorBoundary extends Component<
  { children: ReactNode; onError: () => void; resetKey: number },
  { hasError: boolean; lastResetKey: number }
> {
  state = { hasError: false, lastResetKey: 0 };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  static getDerivedStateFromProps(
    props: { resetKey: number },
    state: { hasError: boolean; lastResetKey: number },
  ) {
    if (props.resetKey !== state.lastResetKey) {
      return { hasError: false, lastResetKey: props.resetKey };
    }
    return null;
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function StaticRoutePreview({
  segments,
  points,
}: {
  segments: [number, number][][];
  points: HubRoutePoint[];
}) {
  const allCoords = useMemo(() => {
    const coords: Array<[number, number]> = [];
    for (const seg of segments) {
      for (const [lat, lon] of seg) coords.push([lat, lon]);
    }
    for (const pt of points) coords.push([pt.lat, pt.lon]);
    return coords;
  }, [segments, points]);

  if (allCoords.length === 0) return null;

  const lats = allCoords.map((c) => c[0]);
  const lons = allCoords.map((c) => c[1]);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const spanLat = Math.max(0.01, maxLat - minLat);
  const spanLon = Math.max(0.01, maxLon - minLon);

  const project = ([lat, lon]: [number, number]): [number, number] => [
    16 + ((lon - minLon) / spanLon) * 208,
    96 - ((lat - minLat) / spanLat) * 76,
  ];

  return (
    <svg
      viewBox="0 0 240 112"
      aria-label="Aperçu statique du tracé"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        background: 'linear-gradient(180deg, #F0F5EE 0%, #EBF2EC 100%)',
      }}
    >
      {segments.map((seg, i) => {
        if (seg.length < 2) return null;
        const pts = seg.map(project).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
        return (
          <polyline
            key={i}
            points={pts}
            fill="none"
            stroke="#17402C"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
      {points.map((pt, i) => {
        const [cx, cy] = project([pt.lat, pt.lon]);
        return (
          <circle
            key={pt.id ?? i}
            cx={cx}
            cy={cy}
            r="4.5"
            fill="#226148"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        );
      })}
    </svg>
  );
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

function InteractiveExplorerHubMap({
  routeSegmentsLngLat,
  points,
  interactive,
  onBasemapState,
  onPointSelect,
}: {
  routeSegmentsLngLat: Array<Array<[number, number]>>;
  points: HubRoutePoint[];
  interactive: boolean;
  onBasemapState: (state: 'loading' | 'ready' | 'unavailable') => void;
  onPointSelect?: (point: HubRoutePoint) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const onPointSelectRef = useRef(onPointSelect);
  const onBasemapStateRef = useRef(onBasemapState);

  useEffect(() => {
    onPointSelectRef.current = onPointSelect;
    onBasemapStateRef.current = onBasemapState;
  }, [onPointSelect, onBasemapState]);

  const geoSignature = useMemo(
    () =>
      JSON.stringify([
        routeSegmentsLngLat.map((s) => s.length),
        points.map((p) => [p.id, p.lat, p.lon, p.label]),
      ]),
    [routeSegmentsLngLat, points],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    if (!hasWebGL()) {
      const timer = window.setTimeout(() => onBasemapStateRef.current('unavailable'), 50);
      return () => window.clearTimeout(timer);
    }

    onBasemapStateRef.current('loading');
    try {
      setWorkerUrl('/maplibre/maplibre-gl-worker.mjs');
    } catch {
      /* ignore */
    }

    const firstCoord: [number, number] =
      points[0]
        ? [points[0].lon, points[0].lat]
        : routeSegmentsLngLat[0]?.[0] ?? [2.6, 46.5];

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: OPENFREEMAP_STYLE_URL,
        center: firstCoord,
        zoom: 11,
        minZoom: 2,
        maxZoom: 17.5,
        maxPitch: 65,
        interactive,
        attributionControl: false,
        ...SMOOTH_MAPLIBRE_OPTIONS,
      });
    } catch {
      onBasemapStateRef.current('unavailable');
      return undefined;
    }

    mapRef.current = map;
    applySmoothMapPhysics(map);

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => map.resize()) : null;
    observer?.observe(container);

    const paintData = () => {
      try {
        const cartoMap = asCartoMap(map);
        if (cartoMap) {
          applyExplorerBaseCartography(cartoMap, 'light');
          applyExplorerSky(cartoMap, 'light');
        }
      } catch {
        /* ignore */
      }
      try {
        if (!map.getSource('hub-xp-terrain')) {
          map.addSource('hub-xp-terrain', {
            type: 'raster-dem',
            tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
            encoding: 'terrarium',
            tileSize: 256,
            maxzoom: 14,
          } as never);
        }
        if (!map.getLayer('hub-xp-hillshade')) {
          const cartoMap = asCartoMap(map);
          const beforeId = cartoMap ? findHillshadeBeforeId(cartoMap) : undefined;
          map.addLayer(
            {
              id: 'hub-xp-hillshade',
              type: 'hillshade',
              source: 'hub-xp-terrain',
              paint: hillshadePaintForTheme('light', 0.42, false),
            } as never,
            beforeId,
          );
        }
        if (map.getZoom() >= 8) {
          map.setTerrain({ source: 'hub-xp-terrain', exaggeration: 1.2 });
        }
      } catch {
        /* DEM optional */
      }

      const routeGeo = {
        type: 'FeatureCollection' as const,
        features: routeSegmentsLngLat
          .filter((seg) => seg.length >= 2)
          .map((seg, idx) => ({
            type: 'Feature' as const,
            properties: { id: `seg-${idx}` },
            geometry: { type: 'LineString' as const, coordinates: seg },
          })),
      };

      try {
        const existing = map.getSource('hub-route') as GeoJSONSource | undefined;
        if (existing) {
          existing.setData(routeGeo);
        } else {
          map.addSource('hub-route', { type: 'geojson', data: routeGeo });
        }
        if (!map.getLayer('hub-route-casing')) {
          map.addLayer({
            id: 'hub-route-casing',
            type: 'line',
            source: 'hub-route',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': '#FFFFFF', 'line-width': 6.5, 'line-opacity': 0.92 },
          });
        }
        if (!map.getLayer('hub-route-line')) {
          map.addLayer({
            id: 'hub-route-line',
            type: 'line',
            source: 'hub-route',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': '#17402C', 'line-width': 3.5, 'line-opacity': 1 },
          });
        }
      } catch {
        /* ignore */
      }

      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      const bounds = new LngLatBounds();
      let boundsCount = 0;
      for (const seg of routeSegmentsLngLat) {
        for (const pt of seg) {
          bounds.extend(pt);
          boundsCount += 1;
        }
      }

      points.forEach((pt, idx) => {
        bounds.extend([pt.lon, pt.lat]);
        boundsCount += 1;

        const el = document.createElement('button');
        el.type = 'button';
        el.className = styles.mapStepPin;
        el.setAttribute('aria-label', pt.label || `Étape ${idx + 1}`);
        el.title = pt.label || `Étape ${idx + 1}`;
        el.textContent = String(idx + 1);
        el.addEventListener('click', (event) => {
          event.stopPropagation();
          map.easeTo({ center: [pt.lon, pt.lat], zoom: Math.max(map.getZoom(), 12.5), duration: 350 });
          onPointSelectRef.current?.(pt);
        });
        const marker = new Marker({ element: el, anchor: 'center' })
          .setLngLat([pt.lon, pt.lat])
          .addTo(map);
        markersRef.current.push(marker);
      });

      if (boundsCount >= 2) {
        try {
          map.fitBounds(bounds, { padding: 36, maxZoom: 13.5, duration: 0 });
        } catch {
          /* ignore */
        }
      } else if (boundsCount === 1) {
        map.jumpTo({ center: firstCoord, zoom: 12.2 });
      }
    };

    map.on('load', () => {
      map.resize();
      paintData();
      onBasemapStateRef.current('ready');
    });

    map.on('error', () => {
      /* ignore transient tile errors */
    });

    return () => {
      observer?.disconnect();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      try {
        map.remove();
      } catch {
        /* ignore */
      }
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geoSignature, interactive]);

  return (
    <div
      ref={containerRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      aria-label="Carte interactive du parcours"
    />
  );
}

export function HubCockpitMap({
  data,
  onStep,
  fixture,
  interactive = true,
  large = false,
}: {
  data: CockpitData;
  onStep?: (step: CockpitStep) => void;
  fixture?: boolean;
  interactive?: boolean;
  large?: boolean;
}) {
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [attempt, setAttempt] = useState(0);
  const segmentsLatLng = useMemo(
    () =>
      data.route.map((line) =>
        line.map(([lng, lat]): [number, number] => [lat, lng]),
      ),
    [data.route],
  );
  const segmentsLngLat = useMemo(
    () =>
      data.route.map((line) =>
        line.map(([lng, lat]): [number, number] => [lng, lat]),
      ),
    [data.route],
  );
  const points = useMemo(
    () =>
      data.steps.flatMap((step): HubRoutePoint[] =>
        step.coordinate
          ? [
              {
                id: step.id,
                stepId: step.id,
                label: step.title,
                lat: step.coordinate[1],
                lon: step.coordinate[0],
                color: maplibreTokens.routeTrackActive,
              },
            ]
          : [],
      ),
    [data.steps],
  );
  const hasGeometry = points.length > 0 || segmentsLatLng.some((segment) => segment.length >= 2);

  useEffect(() => {
    if (!hasGeometry || state !== 'loading') return;
    const watchdog = setTimeout(() => {
      setState((prev) => (prev === 'loading' ? 'unavailable' : prev));
    }, MAP_LOAD_TIMEOUT_MS);
    return () => clearTimeout(watchdog);
  }, [hasGeometry, state, attempt]);

  return (
    <div
      className={large ? styles.largeMap : styles.map}
      data-cv2-nodrag={interactive ? true : undefined}
      data-no-swipe={interactive ? 'true' : undefined}
    >
      {hasGeometry ? (
        <>
          {state === 'unavailable' && (
            <StaticRoutePreview segments={segmentsLatLng} points={points} />
          )}
          <HubMapErrorBoundary resetKey={attempt} onError={() => setState('unavailable')}>
            <InteractiveExplorerHubMap
              key={attempt}
              routeSegmentsLngLat={segmentsLngLat}
              points={points}
              interactive={interactive}
              onBasemapState={setState}
              onPointSelect={(point) => {
                const step = data.steps.find((item) => item.id === point.stepId);
                if (step) onStep?.(step);
              }}
            />
          </HubMapErrorBoundary>
          {state !== 'ready' && (
            <div className={styles.mapStatus} role="status">
              {state === 'loading' ? 'Chargement de la carte' : 'Fond cartographique indisponible'}
              {state === 'unavailable' && onStep && (
                <button
                  type="button"
                  className="lkdv-cv2-chip"
                  onClick={(event) => {
                    event.stopPropagation();
                    setState('loading');
                    setAttempt((value) => value + 1);
                  }}
                >
                  Réessayer
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <div className={styles.mapStatus}>
          Aucun repère géolocalisé
          {onStep && !fixture && (
            <Link
              className="lkdv-cv2-chip"
              href={hubSectionHref({ nature: 'sortie', slug: data.key || 'voyage' }, 'itinerary')}
            >
              Ouvrir l’itinéraire
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
