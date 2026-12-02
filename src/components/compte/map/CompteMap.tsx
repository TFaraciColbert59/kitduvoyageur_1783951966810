'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Map as MapLibreMap,
  Marker,
  setWorkerUrl,
  type GeoJSONSource,
  type MapLayerMouseEvent,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  SMOOTH_MAPLIBRE_OPTIONS,
  applySmoothMapPhysics,
  createMapStyle,
} from '@/components/map/engine/createMapStyle';
import { OPENFREEMAP_STYLE_URL } from '@/components/map/engine/standardBase';
import {
  applyExplorerBaseCartography,
  applyExplorerSky,
  asCartoMap,
  findHillshadeBeforeId,
  hillshadePaintForTheme,
} from '@/features/explorer-v2/map/explorerCartography';
import { prefersReducedMotion } from '@/components/map/engine/camera';
import { getIncidentMeta } from '@/features/carnet/detail/momentTypes';
import {
  cameraForScale,
  fitIntentForMode,
  paddingForViewport,
  type MapScale,
} from '@/features/compte/map/camera';
import { filterTracksForMode, mapModeConfig } from '@/features/compte/map/modes';
import { resolveMapZoomConfig, type MapZoomBand } from '@/features/compte/map/zoomHierarchy';
import {
  boundsOf as boundsOfPoints,
  parseTraceSegments,
  simplifyTrack,
} from '@/features/compte/map/geometry';
import type {
  CompteMapMode,
  CompteMapPayload,
  MapMassif,
  MapTrack,
  TrackPoint,
} from '@/features/compte/map/types';
import { carnetMapSummary } from '@/features/compte/map/a11y';
import {
  CompteMapAttribution,
  CompteMapHud,
  type CompteMapBaseStyle,
  type CompteMapLayerToggles,
} from './CompteMapHud';
import { CompteMapCallout } from './CompteMapCallout';
import { CompteMapFallback } from './CompteMapFallback';
import { CompteMapState } from './CompteMapState';
import './compte-map.css';

const DEFAULT_CENTER: [number, number] = [2.35, 46.6];

export type CompteMapAuthState = 'loading' | 'guest' | 'owner' | 'error';

export interface CompteMapContext {
  mode: CompteMapMode;
  outingId?: string | null;
}

/** Cible de recentrage externe (fiche carnet) : coordonnées réelles uniquement. */
export interface CompteMapFocus {
  lat: number;
  lng: number;
  zoom?: number;
}

export interface CompteMapProps {
  authState: CompteMapAuthState;
  context: CompteMapContext;
  /** Quand la valeur change, la caméra vole vers ce point. */
  focus?: CompteMapFocus | null;
  /**
   * `carnet` : la carte d'une fiche carnet ne peint QUE le tracé du carnet.
   * Aucune donnée du compte n'est demandée ni affichée (le visiteur n'est pas
   * le propriétaire), et l'état « connecte-toi » n'a pas de sens ici.
   */
  variant?: 'compte' | 'carnet';
  /** Trace GeoJSON du carnet (LineString, Feature, ou liste de points). */
  trace?: unknown | null;
  /** État vide honnête, affiché seulement si le carnet n'a réellement aucune trace. */
  emptyTitle?: string;
  emptyHint?: string;
  /** Coordonnée de repli quand le carnet n'a pas de trace (départ réel). */
  homeFocus?: { lat: number; lng: number } | null;
  /** Jour actif sur la fiche carnet (filtrage visuel optionnel de la trace). */
  activeDay?: number | null;
  /** Position GPS live (participant en partage direct). */
  livePosition?: { lat: number; lng: number } | null;
  /** Zone approximative floue (visiteur). */
  publicZone?: { centerLat: number; centerLng: number; radiusMeters?: number } | null;
  /** Marqueurs d'étapes, nuits ou moments du carnet. */
  markers?: Array<{
    id: string;
    lat: number;
    lng: number;
    title: string;
    type?: string;
    badge?: string;
    incidentType?: string;
  }>;
  /** Morceaux indépendants par jour, avec le jour actif en avant. */
  dayTraces?: Array<{ day: number; coordinates: Array<[number, number]> }>;
  /** Toucher la trace d'un jour change de jour (fiche carnet). */
  onDayPick?: (day: number) => void;
  /** Toucher un marqueur cliquable (moment) : identifiant du marqueur. */
  onMarkerPick?: (id: string) => void;
  /**
   * Tiroir ouvert : carte en « mode contexte » (`saturate(.6) brightness(.97)`),
   * contrôles masqués (maquette `.mapzone[data-map-context]`, `.sheet-open .mctl`).
   */
  contextMode?: boolean;
}

type Selected =
  | { kind: 'outing'; id: string }
  | { kind: 'massif'; id: string }
  | { kind: 'carnet'; id: string }
  | { kind: 'poi'; id: string };

type Resolved =
  | { kind: 'outing'; data: MapTrack; position: TrackPoint }
  | { kind: 'massif'; data: MapMassif; position: TrackPoint }
  | {
      kind: 'carnet';
      data: CompteMapPayload['carnets'][number];
      position: TrackPoint;
    }
  | { kind: 'poi'; data: CompteMapPayload['pois'][number]; position: TrackPoint };

function tracksCollection(tracks: MapTrack[]) {
  return {
    type: 'FeatureCollection' as const,
    features: tracks.map((track) => ({
      type: 'Feature' as const,
      properties: {
        id: track.id,
        year: track.year ?? 0,
        kitId: track.kitId ?? '',
        participants: track.participantsCount,
        visibility: track.visibility,
      },
      geometry: {
        type: 'LineString' as const,
        coordinates: track.coordinates.map((point) => [point.lng, point.lat]),
      },
    })),
  };
}

function pointsCollection(rows: Array<{ id: string; position: TrackPoint; importance?: number }>) {
  return {
    type: 'FeatureCollection' as const,
    features: rows.map((row) => ({
      type: 'Feature' as const,
      properties: {
        id: row.id,
        importance: row.importance ?? 1,
      },
      geometry: {
        type: 'Point' as const,
        coordinates: [row.position.lng, row.position.lat],
      },
    })),
  };
}

/** Tracé d'un carnet public : un Feature par morceau, jamais recollé. */
function carnetTraceCollection(segments: TrackPoint[][]) {
  return {
    type: 'FeatureCollection' as const,
    features: segments
      .filter((segment) => segment.length >= 2)
      .map((segment, index) => ({
        type: 'Feature' as const,
        properties: { id: `carnet-trace-${index}` },
        geometry: {
          type: 'LineString' as const,
          coordinates: segment.map((point) => [point.lng, point.lat]),
        },
      })),
  };
}

function resolveSelected(data: CompteMapPayload, selected: Selected): Resolved | null {
  if (selected.kind === 'outing') {
    const track = data.tracks.find((entry) => entry.id === selected.id);
    return track ? { kind: 'outing', data: track, position: track.start } : null;
  }
  if (selected.kind === 'massif') {
    const massif = data.massifs.find((entry) => entry.id === selected.id);
    return massif ? { kind: 'massif', data: massif, position: massif.center } : null;
  }
  if (selected.kind === 'carnet') {
    const carnet = data.carnets.find((entry) => entry.id === selected.id);
    return carnet ? { kind: 'carnet', data: carnet, position: carnet.position } : null;
  }
  const poi = data.pois.find((entry) => entry.id === selected.id);
  return poi ? { kind: 'poi', data: poi, position: poi.position } : null;
}

async function fetchCompteMap(): Promise<CompteMapPayload> {
  const response = await fetch('/api/compte/map');
  if (response.status === 401) throw new Error('unauthorized');
  if (!response.ok) throw new Error(`map_http_${response.status}`);
  return (await response.json()) as CompteMapPayload;
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function ensureSource(
  map: MapLibreMap,
  id: string,
  data: ReturnType<typeof tracksCollection> | ReturnType<typeof pointsCollection>
) {
  if (!map.isStyleLoaded()) return;
  const source = map.getSource(id) as GeoJSONSource | undefined;
  if (source) {
    source.setData(data);
    return;
  }
  map.addSource(id, { type: 'geojson', data });
}

function ensureLayer(map: MapLibreMap, id: string, create: () => void) {
  if (!map.isStyleLoaded()) return;
  if (!map.getLayer(id)) create();
}

/**
 * Hauteur de carte recouverte par la barre du bas (barre web flottante ou
 * barre native iOS), mesurée à l'écran : le cadrage, les fiches et les
 * mentions de la carte se placent au-dessus d'elle.
 */
function bottomBarOverlap(container: HTMLElement): number {
  if (typeof document === 'undefined') return 0;
  const mapBottom = container.getBoundingClientRect().bottom;
  const webBar = document.querySelector<HTMLElement>('.lkdv-floating-tabbar-surface');
  let barTop = Number.POSITIVE_INFINITY;
  if (webBar && webBar.offsetParent !== null) barTop = webBar.getBoundingClientRect().top;
  const nativeHeight = parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue('--lkv-native-bar-height') || ''
  );
  if (
    document.documentElement.hasAttribute('data-native-glass-nav') &&
    Number.isFinite(nativeHeight)
  ) {
    barTop = Math.min(barTop, window.innerHeight - nativeHeight);
  }
  if (!Number.isFinite(barTop)) return 0;
  /* À ≥ 768 la barre flottante n'est pas stylée (dette D-01) : elle est rendue
     en flux en haut de page et ne recouvre pas la carte. Sans ce garde, son
     `top` proche de 0 ajoutait toute la hauteur de l'écran au padding de
     cadrage, et `fitBounds` levait une erreur maplibre sur la fiche carnet. */
  if (barTop < 80) return 0;
  return Math.max(0, Math.round(mapBottom - barTop) + 8);
}

/** Ajoute la hauteur recouverte par la barre du bas au bas du cadrage. */
function withBarInset<T extends { bottom: number }>(padding: T, container: HTMLElement): T {
  return { ...padding, bottom: padding.bottom + bottomBarOverlap(container) };
}

/**
 * `fitBounds` tolérant : maplibre lève dans `cameraForBoxAndBearing` quand le
 * conteneur n'est pas encore mesuré ou quand le padding mange sa taille.
 * On saute alors le cadrage au lieu de faire tomber l'écran.
 */
function fitBoundsSafely(
  map: MapLibreMap,
  bounds: [[number, number], [number, number]],
  options: Parameters<MapLibreMap['fitBounds']>[1]
) {
  const rect = map.getContainer().getBoundingClientRect();
  if (rect.width < 8 || rect.height < 8) return;
  if (!bounds.every(([lng, lat]) => Number.isFinite(lng) && Number.isFinite(lat))) return;
  const padding = options?.padding;
  if (padding && typeof padding === 'object') {
    const horizontal = (padding.left ?? 0) + (padding.right ?? 0);
    const vertical = (padding.top ?? 0) + (padding.bottom ?? 0);
    if (rect.width - horizontal < 8 || rect.height - vertical < 8) return;
  }
  try {
    map.fitBounds(bounds, options);
  } catch {
    /* Carte non mesurable à cet instant : le prochain rendu recadrera. */
  }
}

export function CompteMap({
  authState,
  context,
  focus = null,
  variant = 'compte',
  trace = null,
  emptyTitle,
  emptyHint,
  homeFocus = null,
  activeDay = null,
  livePosition = null,
  publicZone = null,
  markers = [],
  dayTraces,
  onDayPick,
  onMarkerPick,
  contextMode = false,
}: CompteMapProps) {
  const onDayPickRef = useRef(onDayPick);
  const onMarkerPickRef = useRef(onMarkerPick);
  useEffect(() => {
    onDayPickRef.current = onDayPick;
    onMarkerPickRef.current = onMarkerPick;
  }, [onDayPick, onMarkerPick]);
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRefs = useRef<Marker[]>([]);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [ready, setReady] = useState(false);
  const [styleFailed, setStyleFailed] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const [scale, setScale] = useState<MapScale>('globe');
  const [baseStyle, setBaseStyle] = useState<CompteMapBaseStyle>('relief');
  const [terrain3d, setTerrain3d] = useState<boolean>(true);
  const [layersOpen, setLayersOpen] = useState<boolean>(false);
  const [layerToggles, setLayerToggles] = useState<CompteMapLayerToggles>({
    tracks: true,
    carnets: true,
    massifs: true,
    pois: true,
  });
  const [online, setOnline] = useState(true);
  const [year, setYear] = useState<number | null>(null);
  const [zoomBand, setZoomBand] = useState<MapZoomBand>('world');

  useEffect(() => {
    if (contextMode) setLayersOpen(false);
  }, [contextMode]);

  useEffect(() => {
    if (!map) return;
    const onZoom = () => {
      const currentZoom = map.getZoom();
      const nextBand = resolveMapZoomConfig(currentZoom).band;
      setZoomBand(nextBand);
    };
    onZoom();
    map.on('zoom', onZoom);
    return () => {
      map.off('zoom', onZoom);
    };
  }, [map]);

  /* Synchronise le fond de carte Explorer (Relief / Satellite / Plan) et le relief 3D DEM. */
  useEffect(() => {
    if (!map || !ready) return;
    try {
      const showRelief = baseStyle === 'relief' || baseStyle === 'satellite';
      if (showRelief) {
        if (!map.getSource('xp-terrain')) {
          map.addSource('xp-terrain', {
            type: 'raster-dem',
            tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
            encoding: 'terrarium',
            tileSize: 256,
            maxzoom: 14,
          } as never);
        }
        if (!map.getLayer('xp-hillshade')) {
          const cartoMap = asCartoMap(map);
          const beforeId = cartoMap ? findHillshadeBeforeId(cartoMap) : undefined;
          map.addLayer(
            {
              id: 'xp-hillshade',
              type: 'hillshade',
              source: 'xp-terrain',
              paint: hillshadePaintForTheme('light', 0.45, baseStyle === 'satellite'),
            } as never,
            beforeId
          );
        } else {
          map.setLayoutProperty('xp-hillshade', 'visibility', 'visible');
        }
        if (terrain3d && map.getZoom() >= 6.5) {
          map.setTerrain({ source: 'xp-terrain', exaggeration: 1.25 });
        } else {
          map.setTerrain(null);
        }
      } else {
        if (map.getLayer('xp-hillshade')) {
          map.setLayoutProperty('xp-hillshade', 'visibility', 'none');
        }
        map.setTerrain(null);
      }
    } catch {
      /* relief DEM indisponible */
    }
    try {
      if (baseStyle === 'satellite') {
        const satSpec = createMapStyle('satellite');
        const satSrc = satSpec.sources?.atlas as { tiles?: string[]; tileSize?: number } | undefined;
        if (!map.getSource('xp-sat-world') && satSrc?.tiles?.length) {
          map.addSource('xp-sat-world', {
            type: 'raster',
            tiles: satSrc.tiles,
            tileSize: satSrc.tileSize ?? 256,
            maxzoom: 18,
          } as never);
        }
        if (!map.getLayer('xp-sat-world-layer') && map.getSource('xp-sat-world')) {
          const beforeId = map.getLayer('xp-hillshade') ? 'xp-hillshade' : undefined;
          map.addLayer(
            {
              id: 'xp-sat-world-layer',
              type: 'raster',
              source: 'xp-sat-world',
              paint: { 'raster-opacity': 0.92 },
            } as never,
            beforeId
          );
        } else if (map.getLayer('xp-sat-world-layer')) {
          map.setLayoutProperty('xp-sat-world-layer', 'visibility', 'visible');
        }
      } else if (map.getLayer('xp-sat-world-layer')) {
        map.setLayoutProperty('xp-sat-world-layer', 'visibility', 'none');
      }
    } catch {
      /* satellite optionnel */
    }
  }, [map, ready, baseStyle, terrain3d]);

  /* Active/désactive le relief 3D dynamiquement selon le zoom. */
  useEffect(() => {
    if (!map || !ready) return;
    const syncTerrain = () => {
      try {
        const wantTerrain =
          terrain3d &&
          (baseStyle === 'relief' || baseStyle === 'satellite') &&
          Boolean(map.getSource('xp-terrain')) &&
          map.getZoom() >= 6.5;
        map.setTerrain(wantTerrain ? { source: 'xp-terrain', exaggeration: 1.25 } : null);
      } catch {
        /* ignore */
      }
    };
    map.on('zoomend', syncTerrain);
    return () => {
      map.off('zoomend', syncTerrain);
    };
  }, [map, ready, baseStyle, terrain3d]);

  /* Fiche carnet : la carte ne montre que le tracé du carnet. Un
     MultiLineString reste une liste de morceaux ; on ne l'aplatit jamais en
     une seule ligne, sinon une zone masquée serait recollée à l'écran. */
  const isCarnet = variant === 'carnet';
  /* Garder les lacets lisibles sans relier les sections masquées. */
  const traceSegments = useMemo(
    () =>
      isCarnet
        ? parseTraceSegments(trace)
            .map((segment) => simplifyTrack(segment, 4000))
            .filter((segment) => segment.length >= 2)
        : [],
    [isCarnet, trace]
  );
  const tracePoints = useMemo(() => traceSegments.flat(), [traceSegments]);
  const traceBounds = useMemo(
    () => (tracePoints.length >= 2 ? boundsOfPoints(tracePoints) : null),
    [tracePoints]
  );

  const config = mapModeConfig(context.mode);
  const query = useQuery<CompteMapPayload, Error>({
    queryKey: ['compte-map'],
    queryFn: fetchCompteMap,
    enabled: authState === 'owner' && online && !isCarnet,
    staleTime: 60_000,
    retry: 1,
  });
  const data = query.data;
  const unauthorized = query.error?.message === 'unauthorized';
  const yearTracks = useMemo(
    () => (data ? (year ? data.tracks.filter((track) => track.year === year) : data.tracks) : []),
    [data, year]
  );
  const visibleTracks = useMemo(
    () => (data ? filterTracksForMode(yearTracks, context.mode, context.outingId) : []),
    [data, yearTracks, context.mode, context.outingId]
  );
  const resolved = useMemo(
    () => (data && selected ? resolveSelected(data, selected) : null),
    [data, selected]
  );

  useEffect(() => {
    const onYear = (event: Event) => {
      const value = (event as CustomEvent<number | null>).detail;
      setYear(typeof value === 'number' ? value : null);
    };
    window.addEventListener('lkdv:compte-map-year', onYear);
    return () => window.removeEventListener('lkdv:compte-map-year', onYear);
  }, []);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    if (!hasWebGL()) {
      setFallback(true);
      setReady(true);
      return;
    }

    setWorkerUrl('/maplibre/maplibre-gl-worker.mjs');
    const isMobileViewport = typeof window !== 'undefined' && window.innerWidth <= 768;
    const instance = new MapLibreMap({
      container: containerRef.current,
      style: OPENFREEMAP_STYLE_URL,
      center: DEFAULT_CENTER,
      zoom: 5.2,
      minZoom: 1.2,
      maxZoom: 18,
      maxPitch: 70,
      attributionControl: false,
      renderWorldCopies: false,
      locale: { 'Map.Title': 'Carte du compte' },
      ...SMOOTH_MAPLIBRE_OPTIONS,
      ...(isMobileViewport
        ? {
            pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
            maxTileCacheSize: 32,
          }
        : {}),
    });
    applySmoothMapPhysics(instance);
    mapRef.current = instance;
    setMap(instance);
    (window as unknown as { __lkdvCompteMapInstance?: MapLibreMap }).__lkdvCompteMapInstance =
      instance;
    (window as unknown as { __lkdvCompteMap3D?: MapLibreMap }).__lkdvCompteMap3D = instance;

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => instance.resize()) : null;
    observer?.observe(containerRef.current);

    const timeout = window.setTimeout(() => setStyleFailed(true), 7000);
    instance.on('style.load', () => {
      window.clearTimeout(timeout);
      try {
        instance.setProjection({ type: 'globe' });
      } catch {
        /* globe indisponible */
      }
      try {
        const cartoMap = asCartoMap(instance);
        if (cartoMap) {
          applyExplorerBaseCartography(cartoMap, 'light');
          applyExplorerSky(cartoMap, 'light');
        }
      } catch {
        /* cartographie par défaut */
      }
      setStyleFailed(false);
      setReady(true);
    });
    instance.on('zoomend', () => {
      const zoom = instance.getZoom();
      setScale(zoom < 4 ? 'globe' : zoom < 11 ? 'massif' : 'sentier');
    });

    return () => {
      window.clearTimeout(timeout);
      observer?.disconnect();
      mapRef.current = null;
      instance.remove();
    };
  }, []);

  useEffect(() => {
    if (!map || !ready || !data) return;

    ensureSource(map, 'compte-tracks', tracksCollection(visibleTracks));
    ensureLayer(map, 'compte-tracks-casing', () => {
      map.addLayer({
        id: 'compte-tracks-casing',
        type: 'line',
        source: 'compte-tracks',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#FFFFFF',
          'line-width': 6,
          'line-opacity': 0.68,
        },
      });
    });
    ensureLayer(map, 'compte-tracks-glow', () => {
      map.addLayer({
        id: 'compte-tracks-glow',
        type: 'line',
        source: 'compte-tracks',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#5B7F55',
          'line-width': 7,
          'line-opacity': 0.35,
          'line-blur': 4,
        },
      });
    });
    ensureLayer(map, 'compte-tracks-line', () => {
      map.addLayer({
        id: 'compte-tracks-line',
        type: 'line',
        source: 'compte-tracks',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#17402C',
          'line-width': 3,
          'line-opacity': 0.9,
        },
      });
    });

    ensureSource(
      map,
      'compte-track-starts',
      pointsCollection(
        visibleTracks.map((track) => ({
          id: track.id,
          position: track.start,
          importance: track.km >= 25 ? 3 : track.km >= 12 ? 2 : 1,
        }))
      )
    );
    ensureLayer(map, 'compte-track-starts-dot', () => {
      map.addLayer({
        id: 'compte-track-starts-dot',
        type: 'circle',
        source: 'compte-track-starts',
        paint: {
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            3,
            ['match', ['get', 'importance'], 3, 2.4, 2, 1.9, 1.5],
            7,
            ['match', ['get', 'importance'], 3, 3.6, 2, 2.9, 2.3],
            11,
            ['match', ['get', 'importance'], 3, 5.2, 2, 4.2, 3.4],
            15,
            ['match', ['get', 'importance'], 3, 7.2, 2, 5.8, 4.6],
          ] as any,
          'circle-color': '#17402C',
          'circle-stroke-color': 'rgba(255, 255, 255, 0.95)',
          'circle-stroke-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            3,
            0.8,
            9,
            1.2,
            15,
            1.8,
          ] as any,
          'circle-opacity': 0.95,
        },
      });
      map.on('click', 'compte-track-starts-dot', (event: MapLayerMouseEvent) => {
        const id = event.features?.[0]?.properties?.id;
        if (id) setSelected({ kind: 'outing', id: String(id) });
      });
    });

    ensureSource(
      map,
      'compte-track-ends',
      pointsCollection(
        visibleTracks.map((track) => ({
          id: track.id,
          position: track.end,
          importance: 1,
        }))
      )
    );
    ensureLayer(map, 'compte-track-ends-dot', () => {
      map.addLayer({
        id: 'compte-track-ends-dot',
        type: 'circle',
        source: 'compte-track-ends',
        paint: {
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            3,
            1.2,
            7,
            1.8,
            11,
            2.6,
            15,
            3.5,
          ] as any,
          'circle-color': '#FFFFFF',
          'circle-stroke-color': '#17402C',
          'circle-stroke-width': 1,
          'circle-opacity': 0.85,
        },
      });
    });

    ensureSource(
      map,
      'compte-carnets',
      pointsCollection(
        data.carnets.map((carnet) => ({
          id: carnet.id,
          position: carnet.position,
          importance: 2,
        }))
      )
    );
    ensureLayer(map, 'compte-carnets-dot', () => {
      map.addLayer({
        id: 'compte-carnets-dot',
        type: 'circle',
        source: 'compte-carnets',
        paint: {
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            3,
            1.8,
            7,
            2.7,
            11,
            4.0,
            15,
            5.5,
          ] as any,
          'circle-color': '#C89A3B',
          'circle-stroke-color': '#FFFFFF',
          'circle-stroke-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            3,
            0.8,
            9,
            1.2,
            15,
            1.6,
          ] as any,
          'circle-opacity': 0.95,
        },
      });
      map.on('click', 'compte-carnets-dot', (event: MapLayerMouseEvent) => {
        const id = event.features?.[0]?.properties?.id;
        if (id) setSelected({ kind: 'carnet', id: String(id) });
      });
    });

    ensureSource(
      map,
      'compte-pois',
      pointsCollection(
        data.pois.map((poi) => ({
          id: poi.id,
          position: poi.position,
          importance: poi.day ? 2 : 1,
        }))
      )
    );
    ensureLayer(map, 'compte-pois-dot', () => {
      map.addLayer({
        id: 'compte-pois-dot',
        type: 'circle',
        source: 'compte-pois',
        paint: {
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            3,
            1.2,
            7,
            1.8,
            11,
            2.6,
            15,
            3.8,
          ] as any,
          'circle-color': '#4B6B7C',
          'circle-stroke-color': 'rgba(255, 255, 255, 0.85)',
          'circle-stroke-width': 0.8,
          'circle-opacity': 0.85,
        },
      });
      map.on('click', 'compte-pois-dot', (event: MapLayerMouseEvent) => {
        const id = event.features?.[0]?.properties?.id;
        if (id) setSelected({ kind: 'poi', id: String(id) });
      });
    });

    const layers = mapModeConfig(context.mode).layers;
    const showTracks = layers.tracks !== 'none' && layerToggles.tracks;
    const visibility: Array<[string, boolean]> = [
      ['compte-carnets-dot', layers.carnets && layerToggles.carnets],
      ['compte-pois-dot', layers.pois && layerToggles.pois],
      ['compte-track-starts-dot', layers.outingPins && layerToggles.tracks],
      ['compte-track-ends-dot', showTracks],
      ['compte-tracks-casing', showTracks],
      ['compte-tracks-glow', showTracks],
      ['compte-tracks-line', showTracks],
    ];
    for (const [layer, visible] of visibility) {
      if (map.getLayer(layer)) {
        map.setLayoutProperty(layer, 'visibility', visible ? 'visible' : 'none');
      }
    }
  }, [map, ready, data, visibleTracks, context.mode, layerToggles]);

  /* Tracé du carnet : même peinture que les traces du Compte (liseré blanc,
     halo vert, ligne encre), mais la donnée vient de la fiche, pas du compte. */
  useEffect(() => {
    if (!map || !ready || !isCarnet) return;
    if (!map.isStyleLoaded()) {
      const onStyle = () => {
        ensureSource(
          map,
          'compte-carnet-trace',
          carnetTraceCollection(traceSegments) as ReturnType<typeof tracksCollection>
        );
      };
      map.once('styledata', onStyle);
      return () => {
        map.off('styledata', onStyle);
      };
    }
    ensureSource(
      map,
      'compte-carnet-trace',
      carnetTraceCollection(traceSegments) as ReturnType<typeof tracksCollection>
    );
    ensureLayer(map, 'compte-carnet-trace-casing', () => {
      map.addLayer({
        id: 'compte-carnet-trace-casing',
        type: 'line',
        source: 'compte-carnet-trace',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#FFFFFF', 'line-width': 6, 'line-opacity': 0.68 },
      });
    });
    ensureLayer(map, 'compte-carnet-trace-glow', () => {
      map.addLayer({
        id: 'compte-carnet-trace-glow',
        type: 'line',
        source: 'compte-carnet-trace',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#5B7F55',
          'line-width': 7,
          'line-opacity': 0.35,
          'line-blur': 4,
        },
      });
    });
    ensureLayer(map, 'compte-carnet-trace-line', () => {
      map.addLayer({
        id: 'compte-carnet-trace-line',
        type: 'line',
        source: 'compte-carnet-trace',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#17402C', 'line-width': 3, 'line-opacity': 0.9 },
      });
    });
    const visible = tracePoints.length >= 2 && !(dayTraces && dayTraces.length > 0) ? 'visible' : 'none';
    for (const layer of [
      'compte-carnet-trace-casing',
      'compte-carnet-trace-glow',
      'compte-carnet-trace-line',
    ]) {
      if (map.getLayer(layer)) map.setLayoutProperty(layer, 'visibility', visible);
    }
  }, [map, ready, isCarnet, traceSegments, tracePoints.length, dayTraces]);

  /* Traces des jours (spec 01 § 1.3) : blanc 6 / sauge 7 / forêt 3, le jour affiché
     en avant et les autres atténuées. Une couche de capture large (22 px) rend la
     trace touchable : toucher la trace d'un jour change de jour. */
  useEffect(() => {
    if (!map || !ready || !isCarnet) return;
    if (!map.isStyleLoaded()) {
      const onStyle = () => {
        ensureSource(
          map,
          'compte-carnet-trace',
          carnetTraceCollection(traceSegments) as ReturnType<typeof tracksCollection>
        );
      };
      map.once('styledata', onStyle);
      return () => {
        map.off('styledata', onStyle);
      };
    }
    const collection = {
      type: 'FeatureCollection' as const,
      features: (dayTraces ?? []).map((trace) => ({
        type: 'Feature' as const,
        properties: { day: trace.day },
        geometry: { type: 'LineString' as const, coordinates: trace.coordinates },
      })),
    };
    ensureSource(map, 'compte-carnet-days', collection as unknown as ReturnType<typeof tracksCollection>);
    const layout = { 'line-cap': 'round', 'line-join': 'round' } as const;
    ensureLayer(map, 'compte-carnet-days-casing', () => {
      map.addLayer({
        id: 'compte-carnet-days-casing',
        type: 'line',
        source: 'compte-carnet-days',
        layout,
        paint: { 'line-color': '#FFFFFF', 'line-width': 6, 'line-opacity': 0.68 },
      });
    });
    ensureLayer(map, 'compte-carnet-days-glow', () => {
      map.addLayer({
        id: 'compte-carnet-days-glow',
        type: 'line',
        source: 'compte-carnet-days',
        layout,
        paint: { 'line-color': '#5B7F55', 'line-width': 7, 'line-opacity': 0.35, 'line-blur': 4 },
      });
    });
    ensureLayer(map, 'compte-carnet-days-line', () => {
      map.addLayer({
        id: 'compte-carnet-days-line',
        type: 'line',
        source: 'compte-carnet-days',
        layout,
        paint: { 'line-color': '#17402C', 'line-width': 3, 'line-opacity': 0.9 },
      });
    });
    ensureLayer(map, 'compte-carnet-days-hit', () => {
      map.addLayer({
        id: 'compte-carnet-days-hit',
        type: 'line',
        source: 'compte-carnet-days',
        layout,
        paint: { 'line-color': '#FFFFFF', 'line-width': 22, 'line-opacity': 0.01 },
      });
    });
    const wanted = dayTraces && dayTraces.length > 0 ? 'visible' : 'none';
    for (const layer of [
      'compte-carnet-days-casing',
      'compte-carnet-days-glow',
      'compte-carnet-days-line',
      'compte-carnet-days-hit',
    ]) {
      if (map.getLayer(layer)) map.setLayoutProperty(layer, 'visibility', wanted);
    }
    /* Le jour affiché en avant : opacité pleine, les autres atténuées. */
    const emphasise = (base: number, dim: number) =>
      activeDay && activeDay > 0
        ? ['case', ['==', ['get', 'day'], activeDay], base, dim]
        : base;
    const setOpacity = (layer: string, base: number, dim: number) => {
      if (map.getLayer(layer)) {
        map.setPaintProperty(layer, 'line-opacity', emphasise(base, dim) as never);
      }
    };
    setOpacity('compte-carnet-days-casing', 0.68, 0.25);
    setOpacity('compte-carnet-days-glow', 0.35, 0.1);
    setOpacity('compte-carnet-days-line', 0.9, 0.3);
    if (activeDay && activeDay > 0 && map.getLayer('compte-carnet-days-line')) {
      /* Ordre de rendu : le jour affiché ne passe jamais sous un autre. */
      map.setPaintProperty('compte-carnet-days-line', 'line-width', ['case', ['==', ['get', 'day'], activeDay], 3.4, 2.4] as never);
    } else if (map.getLayer('compte-carnet-days-line')) {
      map.setPaintProperty('compte-carnet-days-line', 'line-width', 3);
    }
  }, [map, ready, isCarnet, dayTraces, activeDay]);

  useEffect(() => {
    if (!map || !ready || !isCarnet) return;
    if (!map.isStyleLoaded()) {
      const onStyle = () => {
        ensureSource(
          map,
          'compte-carnet-trace',
          carnetTraceCollection(traceSegments) as ReturnType<typeof tracksCollection>
        );
      };
      map.once('styledata', onStyle);
      return () => {
        map.off('styledata', onStyle);
      };
    }
    const layer = 'compte-carnet-days-hit';
    if (!map.getLayer(layer)) return;
    const onClick = (event: MapLayerMouseEvent) => {
      const day = Number(event.features?.[0]?.properties?.day);
      if (Number.isFinite(day) && day > 0) onDayPickRef.current?.(day);
    };
    const enter = () => {
      map.getCanvas().style.cursor = 'pointer';
    };
    const leave = () => {
      map.getCanvas().style.cursor = '';
    };
    map.on('click', layer, onClick);
    map.on('mouseenter', layer, enter);
    map.on('mouseleave', layer, leave);
    return () => {
      map.off('click', layer, onClick);
      map.off('mouseenter', layer, enter);
      map.off('mouseleave', layer, leave);
    };
  }, [map, ready, isCarnet, dayTraces]);

  /* Carnet sans trace : la carte se cale sur le départ réel du carnet plutôt
     que sur le centre de la France (constat recette : carte perdue à Limoges). */
  useEffect(() => {
    if (!map || !ready || !isCarnet || traceBounds || !homeFocus) return;
    if (!Number.isFinite(homeFocus.lat) || !Number.isFinite(homeFocus.lng)) return;
    map.flyTo({
      center: [homeFocus.lng, homeFocus.lat],
      zoom: 11,
      pitch: 0,
      bearing: 0,
      duration: prefersReducedMotion() ? 0 : 700,
      essential: true,
    });
  }, [map, ready, isCarnet, traceBounds, homeFocus]);

  /* Cadrage du tracé du carnet : le parcours remplit la bande carte, en 3D
     (même inclinaison que la carte d'une sortie du Compte). */
  useEffect(() => {
    if (!map || !ready || !traceBounds) return;
    const reduced = prefersReducedMotion();
    fitBoundsSafely(
      map,
      [
        [traceBounds[0], traceBounds[1]],
        [traceBounds[2], traceBounds[3]],
      ],
      {
        padding: withBarInset(
          paddingForViewport(map.getContainer().getBoundingClientRect(), {
            sheetOpen: false,
            mapbig: map.getContainer().clientHeight > 500,
          }),
          map.getContainer()
        ),
        maxZoom: 14,
        pitch: 45,
        bearing: -18,
        duration: reduced ? 0 : 1100,
        essential: true,
      }
    );
  }, [map, ready, traceBounds]);

  useEffect(() => {
    if (!map) return;
    const close = (event: { point: { x: number; y: number } }) => {
      setLayersOpen(false);
      const hits = map.queryRenderedFeatures(event.point as never, {
        layers: ['compte-track-starts-dot', 'compte-carnets-dot', 'compte-pois-dot'].filter(
          (layer) => Boolean(map.getLayer(layer))
        ),
      });
      if (hits.length === 0) setSelected(null);
    };
    map.on('click', close);
    return () => {
      map.off('click', close);
    };
  }, [map]);

  useEffect(() => {
    if (!map || !ready || !data) return;
    for (const marker of markerRefs.current) marker.remove();
    markerRefs.current = [];
    if (!config.layers.massifs || !layerToggles.massifs) return;

    for (const massif of data.massifs) {
      const element = document.createElement('button');
      element.type = 'button';
      element.className = 'lkdv-map-massif';
      element.dataset.massifId = massif.id;
      const importance = massif.outings >= 5 ? 'high' : massif.outings >= 2 ? 'medium' : 'low';
      element.dataset.importance = importance;
      element.dataset.outings = String(massif.outings);
      const outingsWord = massif.outings > 1 ? 'sorties' : 'sortie';
      element.setAttribute('aria-label', `${massif.name}, ${massif.outings} ${outingsWord}`);
      const count = document.createElement('b');
      count.textContent = String(massif.outings);
      element.append(count);
      const name = document.createElement('span');
      name.className = 'lkdv-map-massif-name';
      name.textContent = massif.name;
      element.append(name);
      element.title = `${massif.name} · ${massif.outings} ${outingsWord}`;
      element.addEventListener('click', (event) => {
        event.stopPropagation();
        setSelected({ kind: 'massif', id: massif.id });
      });
      markerRefs.current.push(
        new Marker({ element, anchor: 'center' })
          .setLngLat([massif.center.lng, massif.center.lat])
          .addTo(map)
      );
    }
  }, [map, ready, data, config.layers.massifs, layerToggles.massifs]);

  useEffect(() => {
    if (!map || !data || !ready) return;
    const intent = fitIntentForMode(context.mode, data, context.outingId);
    if (!intent) return;
    const reduced = prefersReducedMotion();
    fitBoundsSafely(
      map,
      [
        [intent.bounds[0], intent.bounds[1]],
        [intent.bounds[2], intent.bounds[3]],
      ],
      {
        padding: withBarInset(
          paddingForViewport(map.getContainer().getBoundingClientRect(), {
            sheetOpen: context.mode !== 'overview',
            mapbig: map.getContainer().clientHeight > 500,
          }),
          map.getContainer()
        ),
        maxZoom: intent.maxZoom,
        pitch: context.mode === 'sortie' ? 45 : 0,
        duration: reduced ? 0 : context.mode === 'sortie' ? 1200 : 800,
        essential: true,
      }
    );
  }, [map, data, ready, context.mode, context.outingId]);

  useEffect(() => {
    if (!map || !resolved) {
      setAnchor(null);
      return;
    }
    const update = () => {
      const point = map.project([resolved.position.lng, resolved.position.lat]);
      setAnchor({ x: point.x, y: point.y });
    };
    update();
    map.on('move', update);
    map.on('zoom', update);
    return () => {
      map.off('move', update);
      map.off('zoom', update);
    };
  }, [map, resolved]);

  /* Recentrage demandé de l'extérieur (ligne de lieu de la fiche carnet).
     Une coordonnée absente ou non finie ne déplace rien. */
  useEffect(() => {
    if (!map || !focus) return;
    if (!Number.isFinite(focus.lat) || !Number.isFinite(focus.lng)) return;
    map.flyTo({
      center: [focus.lng, focus.lat],
      zoom: focus.zoom ?? 10,
      duration: prefersReducedMotion() ? 0 : 900,
      essential: true,
    });
  }, [map, focus]);

  const handleScale = useCallback(
    (next: MapScale) => {
      if (!map) return;
      setScale(next);
      const carnetFocus =
        isCarnet && traceBounds
          ? {
              lng: (traceBounds[0] + traceBounds[2]) / 2,
              lat: (traceBounds[1] + traceBounds[3]) / 2,
            }
          : null;
      const focus = carnetFocus ??
        resolved?.position ??
        data?.tracks[0]?.start ??
        data?.massifs[0]?.center ?? { lng: DEFAULT_CENTER[0], lat: DEFAULT_CENTER[1] };
      const pose = cameraForScale(next, focus);
      map.flyTo({
        center: pose.center,
        zoom: pose.zoom,
        pitch: pose.pitch,
        bearing: pose.bearing,
        duration: prefersReducedMotion() ? 0 : next === 'globe' ? 1800 : 1200,
        essential: true,
      });
    },
    [map, resolved, data, isCarnet, traceBounds]
  );

  const handleRecenter = useCallback(() => {
    if (!map) return;
    if (isCarnet && traceBounds) {
      fitBoundsSafely(
        map,
        [
          [traceBounds[0], traceBounds[1]],
          [traceBounds[2], traceBounds[3]],
        ],
        {
          padding: paddingForViewport(map.getContainer().getBoundingClientRect(), {
            sheetOpen: false,
            mapbig: map.getContainer().clientHeight > 500,
          }),
          maxZoom: 14,
          duration: prefersReducedMotion() ? 0 : 900,
          essential: true,
        }
      );
      return;
    }
    if (!data?.bounds) return;
    const bounds = data.bounds;
    fitBoundsSafely(
      map,
      [
        [bounds[0], bounds[1]],
        [bounds[2], bounds[3]],
      ],
      {
        padding: withBarInset(
          paddingForViewport(map.getContainer().getBoundingClientRect(), {
            sheetOpen: context.mode !== 'overview',
            mapbig: map.getContainer().clientHeight > 500,
          }),
          map.getContainer()
        ),
        maxZoom: 11,
        duration: prefersReducedMotion() ? 0 : 900,
        essential: true,
      }
    );
  }, [map, data, context.mode, isCarnet, traceBounds]);

  const handleLayers = useCallback(() => {
    setLayersOpen((prev) => !prev);
  }, []);

  const handleToggleTerrain3d = useCallback(() => {
    setTerrain3d((prev) => {
      const next = !prev;
      if (map && map.getZoom() >= 6.5) {
        map.easeTo({
          pitch: next ? 46 : 0,
          duration: prefersReducedMotion() ? 0 : 450,
        });
      }
      return next;
    });
  }, [map]);

  const handleToggleLayer = useCallback((key: keyof CompteMapLayerToggles) => {
    setLayerToggles((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const carnetMarkerRefs = useRef<Marker[]>([]);

  useEffect(() => {
    if (!map || !ready || !isCarnet) return;
    for (const m of carnetMarkerRefs.current) m.remove();
    carnetMarkerRefs.current = [];

    for (const marker of markers) {
      const clickable = Boolean(marker.id.startsWith('moment-') && onMarkerPickRef.current);
      const el = document.createElement(clickable ? 'button' : 'div');
      if (clickable) (el as HTMLButtonElement).type = 'button';
      el.className = 'lkdv-carnet-map-marker';
      el.dataset.markerType = marker.type ?? 'poi';
      el.dataset.markerId = marker.id;
      el.title = marker.title;
      if (clickable) {
        el.setAttribute('aria-label', marker.title);
        el.addEventListener('click', (event) => {
          event.stopPropagation();
          onMarkerPickRef.current?.(marker.id);
        });
      }
      if (marker.type === 'inc') {
        const incMeta = getIncidentMeta(marker.incidentType);
        el.classList.add('is-incident');
        el.style.color = incMeta.color;
        el.style.borderColor = incMeta.color;
        el.style.background = '#ffffff';
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', '13');
        svg.setAttribute('height', '13');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2.2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', incMeta.svgPath);
        svg.appendChild(path);
        el.appendChild(svg);
        el.setAttribute('aria-label', `Incident · ${incMeta.label} · ${marker.title}`);
      } else if (marker.badge) {
        el.classList.add('has-badge');
        const badge = document.createElement('span');
        badge.className = 'lkdv-map-night-badge';
        badge.textContent = marker.badge;
        el.appendChild(badge);
        el.setAttribute('aria-label', `${marker.badge} · ${marker.title}`);
      }

      const m = new Marker({ element: el, anchor: 'center' })
        .setLngLat([marker.lng, marker.lat])
        .addTo(map);
      carnetMarkerRefs.current.push(m);
    }

    if (livePosition) {
      const el = document.createElement('div');
      el.className = 'lkdv-carnet-live-marker';

      const m = new Marker({ element: el, anchor: 'center' })
        .setLngLat([livePosition.lng, livePosition.lat])
        .addTo(map);
      carnetMarkerRefs.current.push(m);
    }

    if (publicZone) {
      const el = document.createElement('div');
      el.className = 'lkdv-carnet-public-zone';

      const m = new Marker({ element: el, anchor: 'center' })
        .setLngLat([publicZone.centerLng, publicZone.centerLat])
        .addTo(map);
      carnetMarkerRefs.current.push(m);
    }

    return () => {
      for (const m of carnetMarkerRefs.current) m.remove();
      carnetMarkerRefs.current = [];
    };
  }, [map, ready, isCarnet, markers, livePosition, publicZone]);

  const handleZoomIn = useCallback(() => {
    if (!map) return;
    map.zoomIn({ duration: prefersReducedMotion() ? 0 : 300 });
  }, [map]);

  const handleZoomOut = useCallback(() => {
    if (!map) return;
    map.zoomOut({ duration: prefersReducedMotion() ? 0 : 300 });
  }, [map]);

  const handleOpen = useCallback(
    (kind: Resolved['kind'], id: string) => {
      if (kind === 'carnet') {
        router.push(`/carnets/${encodeURIComponent(id)}`);
        return;
      }
      if (kind === 'massif') {
        window.__lkdvOpenSlot?.('souvenirs');
        return;
      }
      window.__lkdvCompteMapOpenOuting?.(id);
    },
    [router]
  );

  const showGuest = !isCarnet && (authState === 'guest' || unauthorized);
  const showError =
    !isCarnet &&
    !fallback &&
    !styleFailed &&
    (authState === 'error' || (query.isError && !unauthorized));
  const showEmpty =
    !isCarnet &&
    !fallback &&
    !styleFailed &&
    ready &&
    authState === 'owner' &&
    Boolean(data) &&
    (data?.tracks.length ?? 0) === 0;
  const showNeutral =
    !isCarnet &&
    !fallback &&
    !styleFailed &&
    ready &&
    authState === 'owner' &&
    config.dimmed &&
    Boolean(config.emptyTitle);
  /* Fiche carnet : état vide seulement quand la base ne porte réellement
     aucune trace — jamais un « connecte-toi » qui n'a pas de sens ici. */
  const showCarnetEmpty = isCarnet && !fallback && !styleFailed && ready && tracePoints.length < 2;
  const carnetEmptyTitle = emptyTitle ?? 'Aucun tracé enregistré pour ce carnet.';
  const carnetEmptyHint = emptyHint ?? 'L’auteur n’a pas joint de trace GPS à ce carnet.';
  /* Le libellé de la région ne doit pas dire « tes sorties » à un visiteur. */
  const regionLabel = isCarnet ? 'Carte du carnet' : 'Carte de tes sorties';

  return (
    <div
      className="lkdv-map-root"
      role="region"
      aria-label={regionLabel}
      data-zoom-band={zoomBand}
      data-map-mode={context.mode}
      data-map-outing={context.outingId ?? ''}
      data-map-ready={ready ? 'true' : 'false'}
      data-map-style-failed={styleFailed ? 'true' : 'false'}
      data-map-empty={data && data.tracks.length === 0 ? 'true' : 'false'}
      data-map-dimmed={config.dimmed ? 'true' : 'false'}
      data-map-fallback={fallback ? 'true' : 'false'}
      data-map-variant={variant}
      data-map-context={contextMode ? 'true' : 'false'}
      data-map-trace={isCarnet ? (tracePoints.length >= 2 ? 'true' : 'false') : 'account'}
      data-offline={!online ? 'true' : 'false'}
    >
      <div ref={containerRef} className="lkdv-map-canvas" />
      <p className="sr-only" aria-live="polite">
        {isCarnet
          ? carnetMapSummary(tracePoints.length, carnetEmptyTitle, carnetEmptyHint)
          : data
            ? `Carte de tes sorties : ${data.stats.outings} sorties, ${data.stats.km} kilomètres, ${data.stats.massifs} massifs.`
            : 'Carte en chargement.'}
      </p>

      {!ready && !styleFailed && !fallback ? (
        <div className="lkdv-map-loading" aria-hidden="true" />
      ) : null}

      {(fallback || styleFailed) && !isCarnet ? (
        <CompteMapFallback tracks={data?.tracks ?? []} massifs={data?.massifs ?? []} />
      ) : null}

      {(fallback || styleFailed) && isCarnet ? (
        <CompteMapState
          kind="neutral"
          title="Carte indisponible."
          hint={
            online
              ? 'Le fond de carte ne répond pas. Le tracé reste lisible dans les tiroirs.'
              : 'Tu es hors ligne : le fond de carte reviendra avec la connexion.'
          }
        />
      ) : null}

      {showGuest ? <CompteMapState kind="guest" /> : null}
      {showError ? <CompteMapState kind="error" onRetry={() => query.refetch()} /> : null}

      {showEmpty && data ? (
        data.stats.outings > 0 ? (
          <CompteMapState
            kind="no-tracks"
            count={data.stats.outings}
            onOpenOutings={() => window.__lkdvOpenSlot?.('souvenirs')}
          />
        ) : (
          <CompteMapState kind="empty" />
        )
      ) : null}

      {showNeutral ? (
        <CompteMapState kind="neutral" title={config.emptyTitle} hint={config.emptyHint} />
      ) : null}

      {showCarnetEmpty ? (
        <CompteMapState kind="neutral" title={carnetEmptyTitle} hint={carnetEmptyHint} />
      ) : null}

      {ready &&
      ((isCarnet && tracePoints.length >= 2) ||
        (!isCarnet &&
          authState === 'owner' &&
          data &&
          data.tracks.length > 0 &&
          !query.isError &&
          !fallback)) ? (
        <CompteMapHud
          hidden={contextMode}
          config={config}
          scale={scale}
          onScale={handleScale}
          onRecenter={handleRecenter}
          onLayers={handleLayers}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          baseStyle={baseStyle}
          onBaseStyleChange={setBaseStyle}
          terrain3d={terrain3d}
          onToggleTerrain3d={handleToggleTerrain3d}
          layerToggles={layerToggles}
          onToggleLayer={handleToggleLayer}
          layersOpen={layersOpen}
          showLayers={!isCarnet}
        />
      ) : null}

      {anchor && resolved && !fallback ? (
        <div className="lkdv-map-callout-anchor" style={{ left: anchor.x, top: anchor.y }}>
          {resolved.kind === 'outing' ? (
            <CompteMapCallout
              kind="outing"
              data={resolved.data}
              onClose={() => setSelected(null)}
              onOpen={(id) => handleOpen('outing', id)}
            />
          ) : resolved.kind === 'massif' ? (
            <CompteMapCallout
              kind="massif"
              data={resolved.data}
              onClose={() => setSelected(null)}
              onOpen={(id) => handleOpen('massif', id)}
            />
          ) : resolved.kind === 'carnet' ? (
            <CompteMapCallout
              kind="carnet"
              data={resolved.data}
              onClose={() => setSelected(null)}
              onOpen={(id) => handleOpen('carnet', id)}
            />
          ) : (
            <CompteMapCallout
              kind="poi"
              data={resolved.data}
              onClose={() => setSelected(null)}
              onOpen={(id) => handleOpen('poi', id)}
            />
          )}
        </div>
      ) : null}

      {ready ? <CompteMapAttribution baseStyle={baseStyle} /> : null}
      {!online ? <div className="lkdv-map-offline">Hors ligne</div> : null}
    </div>
  );
}

export default CompteMap;
