'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  addProtocol,
  LngLatBounds,
  Map as MapLibreMap,
  setWorkerUrl,
  type GeoJSONSource,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { OPENFREEMAP_STYLE_URL } from '@/components/map/engine/standardBase';
import {
  SMOOTH_MAPLIBRE_OPTIONS,
  applySmoothMapPhysics,
} from '@/components/map/engine/createMapStyle';
import { applyExplorerSilkyPhysics, easeCinematicOut } from '@/features/explorer-v2/map/camera';
import {
  asCartoMap,
  applyExplorerBaseCartography,
  applyExplorerSky,
  applyZoomResponsiveCartography,
  findFirstSymbolAnchor,
  findHillshadeBeforeId,
  hillshadePaintForTheme,
  syncPresetVectorCartography,
} from '@/features/explorer-v2/map/explorerCartography';
import {
  accentHexFor3DKind,
  createExplorerThree3DLayer,
  type ExplorerThree3DController,
  type Floating3DEntityKind,
  type Floating3DItem,
} from '@/features/explorer-v2/map/explorerThree3DLayer';
import { createMapVfxEngine, type MapVfxController } from '@/features/explorer-v2/map/mapVfxEngine';
import type { CompasV6Day, CompasV6MapPoi } from '../types';
import type { RouteDecisionNode } from '../brain/types';

const TERRAIN_SOURCE = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const SATELLITE_SOURCE =
  'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

const EMPTY_FC = { type: 'FeatureCollection' as const, features: [] };

type BaseStyleMode = 'relief' | 'satellite';

interface StageCoord {
  day: number;
  title: string;
  lat: number;
  lon: number;
  stayKind?: string;
  kind3D: Floating3DEntityKind;
}

const DECISION_VISUAL: Record<
  RouteDecisionNode['kind'],
  { emoji: string; bg: string; ring: string; label: string }
> = {
  scenic_detour: { emoji: '⛰️', bg: 'rgba(180, 114, 18, 0.94)', ring: 'rgba(217, 146, 36, 0.34)', label: 'Panorama' },
  grocery_resupply: { emoji: '🛒', bg: 'rgba(22, 118, 78, 0.94)', ring: 'rgba(34, 158, 106, 0.34)', label: 'Ravitaillement' },
  club_outing: { emoji: '👥', bg: 'rgba(29, 98, 176, 0.94)', ring: 'rgba(56, 134, 224, 0.34)', label: 'Sortie Club' },
  activity_gem: { emoji: '✨', bg: 'rgba(116, 58, 178, 0.94)', ring: 'rgba(148, 88, 212, 0.34)', label: 'Activité' },
  water_point: { emoji: '💧', bg: 'rgba(14, 116, 144, 0.94)', ring: 'rgba(34, 162, 196, 0.34)', label: 'Eau' },
  plan_b: { emoji: '🛡️', bg: 'rgba(185, 76, 32, 0.94)', ring: 'rgba(224, 102, 54, 0.34)', label: 'Plan B' },
};

/** Regroupe les jours partageant la même ville/coordonnée (ex. J1–J2) pour éviter l'empilement sur la carte. */
function groupProjectedStagePins(
  raw: Array<{ day: number; title: string; x: number; y: number }>
): Array<{ day: number; label: string; title: string; x: number; y: number; days: number[] }> {
  const groups: Array<{ day: number; title: string; x: number; y: number; days: number[] }> = [];
  for (const item of raw) {
    const existing = groups.find((g) => Math.hypot(g.x - item.x, g.y - item.y) < 18);
    if (existing) {
      existing.days.push(item.day);
    } else {
      groups.push({ day: item.day, title: item.title, x: item.x, y: item.y, days: [item.day] });
    }
  }
  return groups.map((g) => {
    const first = g.days[0];
    const last = g.days[g.days.length - 1];
    const label = g.days.length > 1 ? `J${first}–J${last}` : `J${first}`;
    return { ...g, label };
  });
}

/** Évite tout chevauchement écran entre les pastilles de décision et les marqueurs J1..Jn. */
function declutterDecisionPins(
  raw: Array<{ node: RouteDecisionNode; x: number; y: number }>,
  stagePins: Array<{ x: number; y: number }>
): Array<{ node: RouteDecisionNode; x: number; y: number }> {
  const occupied: Array<{ x: number; y: number }> = stagePins.map((p) => ({ x: p.x, y: p.y + 12 }));
  const placed: Array<{ node: RouteDecisionNode; x: number; y: number }> = [];
  const offsets: Array<[number, number]> = [
    [0, -24],
    [38, -18],
    [-38, -18],
    [42, 16],
    [-42, 16],
    [0, -56],
    [68, -32],
    [-68, -32],
    [0, 40],
  ];

  for (const item of raw) {
    let bestX = item.x;
    let bestY = item.y - 24;
    for (const [dx, dy] of offsets) {
      const cx = item.x + dx;
      const cy = item.y + dy;
      const collides = occupied.some((o) => Math.hypot(o.x - cx, o.y - cy) < 36);
      if (!collides) {
        bestX = cx;
        bestY = cy;
        break;
      }
    }
    occupied.push({ x: bestX, y: bestY });
    placed.push({ node: item.node, x: bestX, y: bestY });
  }
  return placed;
}

/**
 * Carte 3D Compas V6 — reconstruite sur la base exacte d'Explorer v2 (`MapStage.tsx`) :
 * - Bootstrap MapLibre identique (`setWorkerUrl('/maplibre/maplibre-gl-worker.mjs')`, `OPENFREEMAP_STYLE_URL`)
 * - Cartographie Alpine LKDV (`applyExplorerBaseCartography`, `applyExplorerSky`, `syncPresetVectorCartography`)
 * - Relief 3D DEM réel (AWS Terrarium + `xp-hillshade` + `setTerrain`) et bascule Satellite hybride sans recréer la carte
 * - Tracé itinéraire garanti au-dessus des couches (`compas-v6-route` casing blanc + vert forêt + tirets directionnels)
 * - Couche 3D flottante Three.js r186 (`createExplorerThree3DLayer`) + VFX cinétiques (`createMapVfxEngine`)
 * - Interconnexion bidirectionnelle complète avec les tiroirs Compas V6.
 */
export function CompasMapView({
  days,
  routeGeojson = null,
  mapPois = [],
  decisionNodes = [],
  expanded,
  activeDay = null,
  onSelectDay,
  onApplyDecisionAlternative,
}: {
  days: CompasV6Day[];
  routeGeojson?: { type: 'LineString'; coordinates: [number, number][] } | null;
  mapPois?: CompasV6MapPoi[];
  decisionNodes?: RouteDecisionNode[];
  expanded: boolean;
  activeDay?: number | null;
  onSelectDay?: (day: number) => void;
  onApplyDecisionAlternative?: (node: RouteDecisionNode) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const threeCanvasRef = useRef<HTMLCanvasElement>(null);
  const vfxCanvasRef = useRef<HTMLCanvasElement>(null);

  const mapRef = useRef<MapLibreMap | null>(null);
  const threeCtrlRef = useRef<ExplorerThree3DController | null>(null);
  const vfxCtrlRef = useRef<MapVfxController | null>(null);
  const onSelectDayRef = useRef(onSelectDay);
  onSelectDayRef.current = onSelectDay;
  const decisionNodesRef = useRef<RouteDecisionNode[]>(decisionNodes);
  decisionNodesRef.current = decisionNodes;

  const [ready, setReady] = useState(false);
  const [baseStyle, setBaseStyle] = useState<BaseStyleMode>('relief');
  const [show3D, setShow3D] = useState(true);
  const [screenPins, setScreenPins] = useState<
    Array<{ day: number; label: string; title: string; x: number; y: number; days: number[] }>
  >([]);
  const [screenDecisionPins, setScreenDecisionPins] = useState<
    Array<{ node: RouteDecisionNode; x: number; y: number }>
  >([]);
  const [activeDecisionId, setActiveDecisionId] = useState<string | null>(null);

  const activeDecisionNode = useMemo(
    () => decisionNodes.find((n) => n.id === activeDecisionId) ?? null,
    [decisionNodes, activeDecisionId]
  );

  const coords = useMemo<StageCoord[]>(
    () =>
      days
        .filter(
          (d) =>
            typeof d.lat === 'number' &&
            typeof d.lon === 'number' &&
            Number.isFinite(d.lat) &&
            Number.isFinite(d.lon)
        )
        .map((d, idx, arr) => {
          let kind3D: Floating3DEntityKind = 'village';
          if (idx === 0) kind3D = 'trailhead';
          else if (idx === arr.length - 1 && arr.length > 1) kind3D = 'summit';
          else if (d.stayKind === 'bivouac') kind3D = 'bivouac';
          else if (d.stayKind === 'refuge') kind3D = 'refuge';

          return {
            day: d.day,
            title: d.to,
            lat: d.lat as number,
            lon: d.lon as number,
            stayKind: d.stayKind,
            kind3D,
          };
        }),
    [days]
  );

  const routeLineCoords = useMemo<[number, number][]>(() => {
    if (routeGeojson?.coordinates && routeGeojson.coordinates.length >= 2) {
      return routeGeojson.coordinates;
    }
    return coords.map((c) => [c.lon, c.lat]);
  }, [routeGeojson, coords]);

  const coordsRef = useRef(coords);
  coordsRef.current = coords;

  const floating3DItems = useMemo<Floating3DItem[]>(() => {
    const items: Floating3DItem[] = coords.map((c) => ({
      id: `compas-day-${c.day}`,
      kind: c.kind3D,
      lng: c.lon,
      lat: c.lat,
      label: `J${c.day} · ${c.title}`,
      selected: activeDay === c.day,
      sourceCategory: 'pin',
      properties: { day: c.day, title: c.title },
    }));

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
    for (const node of decisionNodes) {
      const kind: Floating3DEntityKind =
        node.kind === 'scenic_detour'
          ? 'viewpoint'
          : node.kind === 'grocery_resupply'
            ? 'village'
            : node.kind === 'club_outing'
              ? 'saved_place'
              : node.kind === 'water_point'
                ? 'water'
                : node.kind === 'plan_b'
                  ? 'shelter'
                  : 'summit';
      items.push({
        id: `compas-dec-${node.id}`,
        kind,
        lng: node.lon,
        lat: node.lat,
        label: node.title,
        selected: activeDecisionId === node.id,
        sourceCategory: 'pin',
      });
    }
    return items;
  }, [coords, mapPois, decisionNodes, activeDay, activeDecisionId]);

  const initialCenter = useMemo<[number, number]>(
    () => (coords.length > 0 ? [coords[0].lon, coords[0].lat] : [2.35, 48.85]),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- centre initial au premier montage uniquement
    []
  );

  // ── 1. Création UNIQUE de la carte (identique à Explorer v2 MapStage.tsx) ──
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    setReady(false);
    setWorkerUrl('/maplibre/maplibre-gl-worker.mjs');
    // Évite les erreurs CORS console `lkdv-contour://` quand le protocole contour Explorer n'est pas enregistré
    try {
      addProtocol('lkdv-contour', async () => ({ data: new ArrayBuffer(0) }));
    } catch {
      /* protocole déjà enregistré */
    }

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container: el,
        style: OPENFREEMAP_STYLE_URL,
        center: initialCenter,
        zoom: 10.5,
        pitch: 48,
        bearing: -10,
        attributionControl: false,
        dragRotate: true,
        pitchWithRotate: true,
        maxPitch: 70,
        ...SMOOTH_MAPLIBRE_OPTIONS,
      });
      applySmoothMapPhysics(map);
      applyExplorerSilkyPhysics(map);
      mapRef.current = map;
    } catch (err) {
      console.error('[CompasMapView] MapLibre creation failed:', err);
      return;
    }

    const syncPinPositions = () => {
      const list = coordsRef.current;
      const rawStage: Array<{ day: number; title: string; x: number; y: number }> = [];
      for (const c of list) {
        try {
          const pt = map.project([c.lon, c.lat]);
          if (Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
            rawStage.push({ day: c.day, title: c.title, x: pt.x, y: pt.y });
          }
        } catch {
          /* ignore */
        }
      }
      const next = groupProjectedStagePins(rawStage);
      setScreenPins(next);

      const dList = decisionNodesRef.current;
      if (!dList.length) {
        setScreenDecisionPins([]);
      } else {
        const rawDecisions: Array<{ node: RouteDecisionNode; x: number; y: number }> = [];
        for (const node of dList) {
          try {
            const pt = map.project([node.lon, node.lat]);
            if (Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
              rawDecisions.push({ node, x: pt.x, y: pt.y });
            }
          } catch {
            /* ignore */
          }
        }
        setScreenDecisionPins(declutterDecisionPins(rawDecisions, next));
      }
    };

    map.on('load', () => {
      // A. Cartographie Alpine LKDV + ciel atmosphérique + couches vectorielles plein air
      const cartoMap = asCartoMap(map);
      if (cartoMap) {
        applyExplorerBaseCartography(cartoMap, {
          theme: 'light',
          mapBaseStyle: 'relief',
          isSatelliteActive: false,
        });
        applyExplorerSky(cartoMap, 'light', false);
        const profile = syncPresetVectorCartography(cartoMap, {
          activePreset: 'trail',
          theme: 'light',
          isSatelliteActive: false,
          isNationalActive: false,
          isGpsLive: false,
        });
        applyZoomResponsiveCartography(cartoMap, map.getZoom(), {
          showAlpinePeaks: profile.showAlpinePeaks,
        });

        // B. Relief 3D DEM (AWS Terrarium) + ombrage relief (identique Explorer v2)
        try {
          if (!map.getSource('compas-terrain-hillshade')) {
            map.addSource('compas-terrain-hillshade', {
              type: 'raster-dem',
              tiles: [TERRAIN_SOURCE],
              encoding: 'terrarium',
              tileSize: 256,
              maxzoom: 13,
            });
          }
          const hillshadeAnchor = findHillshadeBeforeId(cartoMap);
          if (!map.getLayer('compas-hillshade')) {
            map.addLayer(
              {
                id: 'compas-hillshade',
                type: 'hillshade',
                source: 'compas-terrain-hillshade',
                layout: { visibility: 'visible' },
                paint: hillshadePaintForTheme('light', profile.hillshadeExaggeration, false) as never,
              },
              hillshadeAnchor
            );
          }
          if (!map.getSource('compas-terrain')) {
            map.addSource('compas-terrain', {
              type: 'raster-dem',
              tiles: [TERRAIN_SOURCE],
              encoding: 'terrarium',
              tileSize: 256,
              maxzoom: 13,
            });
          }
          map.setTerrain({ source: 'compas-terrain', exaggeration: 1.45 });
        } catch (err) {
          console.warn('[CompasMapView] 3D terrain setup warning:', err);
        }
      }

      // C. Sources & couches tracé itinéraire Compas V6 (toujours AU-DESSUS du fond & relief)
      if (!map.getSource('compas-v6-route')) {
        map.addSource('compas-v6-route', { type: 'geojson', data: EMPTY_FC as never });
      }
      if (!map.getLayer('compas-v6-route-casing')) {
        map.addLayer({
          id: 'compas-v6-route-casing',
          type: 'line',
          source: 'compas-v6-route',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#FFFFFF',
            'line-width': 9,
            'line-opacity': 0.94,
          },
        });
      }
      if (!map.getLayer('compas-v6-route-line')) {
        map.addLayer({
          id: 'compas-v6-route-line',
          type: 'line',
          source: 'compas-v6-route',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#17402C',
            'line-width': 5,
            'line-opacity': 0.98,
          },
        });
      }
      if (!map.getLayer('compas-v6-route-dash')) {
        map.addLayer({
          id: 'compas-v6-route-dash',
          type: 'line',
          source: 'compas-v6-route',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#D3EBD9',
            'line-width': 2.2,
            'line-dasharray': [2, 3],
            'line-opacity': 0.95,
          },
        });
      }

      // Points d'ancrage au sol sous chaque étape
      if (!map.getSource('compas-v6-stops')) {
        map.addSource('compas-v6-stops', { type: 'geojson', data: EMPTY_FC as never });
      }
      if (!map.getLayer('compas-v6-stops-halo')) {
        map.addLayer({
          id: 'compas-v6-stops-halo',
          type: 'circle',
          source: 'compas-v6-stops',
          paint: {
            'circle-radius': ['case', ['==', ['get', 'selected'], true], 16, 11],
            'circle-color': '#226148',
            'circle-opacity': ['case', ['==', ['get', 'selected'], true], 0.34, 0.18],
          },
        });
      }
      if (!map.getLayer('compas-v6-stops-dot')) {
        map.addLayer({
          id: 'compas-v6-stops-dot',
          type: 'circle',
          source: 'compas-v6-stops',
          paint: {
            'circle-radius': ['case', ['==', ['get', 'selected'], true], 7, 5],
            'circle-color': ['case', ['==', ['get', 'selected'], true], '#226148', '#17402C'],
            'circle-stroke-color': '#FFFFFF',
            'circle-stroke-width': 2.2,
          },
        });
      }

      // D. Moteur Three.js r186 3D flottant (identique Explorer v2)
      try {
        if (!threeCtrlRef.current && threeCanvasRef.current) {
          const ctrl = createExplorerThree3DLayer();
          ctrl.setSafeBounds(54, 34);
          ctrl.attach(map, threeCanvasRef.current);
          threeCtrlRef.current = ctrl;
        }
      } catch (err) {
        console.warn('[CompasMapView] Three.js 3D layer unavailable:', err);
      }

      // E. Moteur VFX cinétique (ondes au clic)
      try {
        if (!vfxCtrlRef.current && vfxCanvasRef.current) {
          const vfx = createMapVfxEngine();
          vfx.attach(map, vfxCanvasRef.current);
          vfxCtrlRef.current = vfx;
        }
      } catch {
        /* optionnel */
      }

      setReady(true);
      syncPinPositions();
    });

    map.on('move', syncPinPositions);
    map.on('zoom', syncPinPositions);
    map.on('pitch', syncPinPositions);
    map.on('rotate', syncPinPositions);
    map.on('resize', syncPinPositions);

    // Clic sur un élément 3D flottant → VFX + sélection du jour correspondant
    map.on('click', (ev) => {
      const picked = threeCtrlRef.current?.pickAtPoint(ev.point.x, ev.point.y, 32);
      const dayNum = picked?.properties?.day;
      if (typeof dayNum === 'number') {
        threeCtrlRef.current?.triggerSelectionJuice(picked!.id);
        vfxCtrlRef.current?.spawnTapRipple(ev.point.x, ev.point.y, accentHexFor3DKind(picked!.kind));
        onSelectDayRef.current?.(dayNum);
      }
    });

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            try {
              map.resize();
            } catch {
              /* ignore */
            }
          })
        : null;
    ro?.observe(el);

    return () => {
      ro?.disconnect();
      vfxCtrlRef.current?.dispose();
      vfxCtrlRef.current = null;
      threeCtrlRef.current?.dispose();
      threeCtrlRef.current = null;
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, [initialCenter]);

  // ── 2. Bascule Relief 3D ↔ Satellite hybride (sans jamais recréer la carte) ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const isSat = baseStyle === 'satellite';
    const cartoMap = asCartoMap(map);

    if (cartoMap) {
      applyExplorerBaseCartography(cartoMap, {
        theme: 'light',
        mapBaseStyle: isSat ? 'satellite' : 'relief',
        isSatelliteActive: isSat,
      });
      applyExplorerSky(cartoMap, 'light', isSat);
      syncPresetVectorCartography(cartoMap, {
        activePreset: 'trail',
        theme: 'light',
        isSatelliteActive: isSat,
        isNationalActive: false,
        isGpsLive: false,
      });
    }

    const symbolAnchor = cartoMap ? findFirstSymbolAnchor(cartoMap) : undefined;
    if (isSat && !map.getSource('compas-satellite')) {
      map.addSource('compas-satellite', {
        type: 'raster',
        tiles: [SATELLITE_SOURCE],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© Esri · Earthstar Geographics',
      });
    }
    if (isSat && !map.getLayer('compas-satellite-layer') && map.getSource('compas-satellite')) {
      map.addLayer(
        {
          id: 'compas-satellite-layer',
          type: 'raster',
          source: 'compas-satellite',
          layout: { visibility: 'visible' },
          paint: { 'raster-opacity': 1, 'raster-contrast': 0.06, 'raster-saturation': 0.08 },
        },
        symbolAnchor
      );
    } else if (map.getLayer('compas-satellite-layer')) {
      map.setLayoutProperty('compas-satellite-layer', 'visibility', isSat ? 'visible' : 'none');
    }
  }, [baseStyle, ready]);

  // ── 3. Mise à jour temps réel du tracé GeoJSON & des points d'étapes ──
  const routeSig = useMemo(
    () => routeLineCoords.map((c) => `${c[0].toFixed(4)},${c[1].toFixed(4)}`).join('|'),
    [routeLineCoords]
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    const routeSource = map.getSource('compas-v6-route') as GeoJSONSource | undefined;
    if (routeSource) {
      if (routeLineCoords.length >= 2) {
        routeSource.setData({
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: routeLineCoords },
        } as never);
      } else {
        routeSource.setData(EMPTY_FC as never);
      }
    }

    const stopsSource = map.getSource('compas-v6-stops') as GeoJSONSource | undefined;
    if (stopsSource) {
      stopsSource.setData({
        type: 'FeatureCollection',
        features: coords.map((c) => ({
          type: 'Feature',
          properties: { day: c.day, title: c.title, selected: activeDay === c.day },
          geometry: { type: 'Point', coordinates: [c.lon, c.lat] },
        })),
      } as never);
    }

    // Rafraîchir les positions écran des pastilles J1..Jn + nœuds de décision explicables
    const rawStagePins: Array<{ day: number; title: string; x: number; y: number }> = [];
    for (const c of coords) {
      try {
        const pt = map.project([c.lon, c.lat]);
        if (Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
          rawStagePins.push({ day: c.day, title: c.title, x: pt.x, y: pt.y });
        }
      } catch {
        /* ignore */
      }
    }
    const nextPins = groupProjectedStagePins(rawStagePins);
    setScreenPins(nextPins);

    const rawDecisionPins: Array<{ node: RouteDecisionNode; x: number; y: number }> = [];
    for (const node of decisionNodes) {
      try {
        const pt = map.project([node.lon, node.lat]);
        if (Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
          rawDecisionPins.push({ node, x: pt.x, y: pt.y });
        }
      } catch {
        /* ignore */
      }
    }
    setScreenDecisionPins(declutterDecisionPins(rawDecisionPins, nextPins));
  }, [ready, routeLineCoords, coords, activeDay, decisionNodes]);

  // ── 4. Synchronisation Three.js 3D (éléments GLB Compas + activation) ──
  useEffect(() => {
    const ctrl = threeCtrlRef.current;
    if (!ctrl || !ready) return;
    ctrl.setEnabled(show3D);
    ctrl.setItems(floating3DItems);
  }, [floating3DItems, show3D, ready]);

  // ── 5. Caméra 100 % guidée en mode édition (verrouillage balade libre + transitions cinématiques) ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    // En mode édition (!expanded), on verrouille la navigation libre : uniquement des mouvements de caméra guidés
    try {
      if (!expanded) {
        map.dragPan.disable();
        map.scrollZoom.disable();
        map.dragRotate.disable();
        map.doubleClickZoom.disable();
        map.touchZoomRotate.disable();
        map.boxZoom.disable();
        map.keyboard.disable();
      } else {
        map.dragPan.enable();
        map.scrollZoom.enable();
        map.dragRotate.enable();
        map.doubleClickZoom.enable();
        map.touchZoomRotate.enable();
        map.boxZoom.enable();
        map.keyboard.enable();
      }
    } catch {
      /* ignore */
    }

    const ctrl = threeCtrlRef.current;
    if (activeDecisionNode) {
      if (ctrl) {
        const decId = `compas-dec-${activeDecisionNode.id}`;
        ctrl.setSelectedId(decId);
        ctrl.triggerSelectionJuice(decId);
      }
      map.flyTo({
        center: [activeDecisionNode.lon, activeDecisionNode.lat],
        zoom: 13.4,
        pitch: 58,
        duration: 720,
        easing: easeCinematicOut,
        essential: true,
      });
      return;
    }

    if (ctrl) {
      const selId = activeDay != null ? `compas-day-${activeDay}` : null;
      ctrl.setSelectedId(selId);
      if (selId) ctrl.triggerSelectionJuice(selId);
    }

    if (activeDay != null) {
      const target = coords.find((c) => c.day === activeDay);
      if (target) {
        map.flyTo({
          center: [target.lon, target.lat],
          zoom: 12.6,
          pitch: 54,
          duration: 680,
          easing: easeCinematicOut,
          essential: true,
        });
      }
      return;
    }

    if (routeLineCoords.length >= 2) {
      const bounds = new LngLatBounds();
      for (const c of routeLineCoords) bounds.extend(c);
      map.fitBounds(bounds, {
        padding: { top: 76, bottom: expanded ? 72 : 124, left: 36, right: 36 },
        maxZoom: 12.5,
        pitch: 48,
        duration: 620,
        essential: true,
      });
    } else if (coords.length === 1) {
      map.flyTo({
        center: [coords[0].lon, coords[0].lat],
        zoom: 11.8,
        pitch: 48,
        duration: 560,
        essential: true,
      });
    }
  }, [ready, activeDay, activeDecisionNode, expanded, routeSig, coords, routeLineCoords]);

  // ── 6. Redimensionnement fluide quand la carte s'agrandit / se réduit ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const id = window.setTimeout(() => {
      try {
        map.resize();
      } catch {
        /* ignore */
      }
    }, 340);
    return () => window.clearTimeout(id);
  }, [expanded]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <div
        ref={containerRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          background: 'linear-gradient(135deg, #ebf2ec 0%, #d3ebd9 100%)',
        }}
        aria-label="Carte 3D interactive de l'itinéraire"
      />
      {/* Canvas WebGL Three.js isolé (éléments 3D GLB flottants Compas) */}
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
      {/* Canvas 2D VFX cinétiques (ondes de toucher) */}
      <canvas
        ref={vfxCanvasRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 6,
        }}
      />
      {/* Pastilles compactes J1..Jn synchronisées à 60 FPS sous chaque diorama 3D */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 8,
        }}
      >
        {screenPins.map((pin) => {
          const isSelected = activeDay != null && pin.days.includes(activeDay);
          return (
            <button
              key={pin.label}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveDecisionId(null);
                threeCtrlRef.current?.triggerSelectionJuice(`compas-day-${pin.day}`);
                vfxCtrlRef.current?.spawnTapRipple(pin.x, pin.y, '#226148');
                onSelectDayRef.current?.(pin.day);
              }}
              aria-label={`${pin.label} — ${pin.title}`}
              title={`${pin.label} · ${pin.title}`}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transform: `translate3d(${pin.x}px, ${pin.y + 12}px, 0) translate(-50%, 0) scale(${isSelected ? 1.16 : 1})`,
                pointerEvents: 'auto',
                height: 22,
                padding: '0 8px',
                borderRadius: 9999,
                border: '1.5px solid #ffffff',
                background: isSelected ? '#226148' : 'rgba(23, 64, 44, 0.9)',
                color: '#ffffff',
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.01em',
                boxShadow: isSelected
                  ? '0 0 0 4px rgba(34, 97, 72, 0.28), 0 4px 12px rgba(23, 64, 44, 0.35)'
                  : '0 2px 8px rgba(23, 64, 44, 0.28)',
                cursor: 'pointer',
                transition: 'transform 200ms cubic-bezier(0.32, 0.72, 0, 1), background 180ms ease',
              }}
            >
              {pin.label}
            </button>
          );
        })}

        {/* Pastilles explicables du tracé (anti-collision 60 FPS : orbes compacts, label au clic) */}
        {screenDecisionPins.map(({ node, x, y }) => {
          const visual = DECISION_VISUAL[node.kind];
          const isActive = activeDecisionId === node.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                vfxCtrlRef.current?.spawnTapRipple(x, y, '#226148');
                threeCtrlRef.current?.triggerSelectionJuice(`compas-dec-${node.id}`);
                const nextActive = activeDecisionId === node.id ? null : node.id;
                setActiveDecisionId(nextActive);
                if (nextActive) {
                  onSelectDayRef.current?.(node.day);
                }
              }}
              aria-label={`${visual.label} · ${node.title}`}
              title={`${node.badge} — ${node.title}`}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${isActive ? 1.12 : 1})`,
                pointerEvents: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: isActive ? 5 : 0,
                minWidth: 30,
                height: 30,
                padding: isActive ? '0 10px' : '0 6px',
                borderRadius: 9999,
                border: '2px solid rgba(255, 255, 255, 0.96)',
                background: visual.bg,
                color: '#ffffff',
                fontSize: isActive ? 11 : 13,
                fontWeight: 700,
                whiteSpace: 'nowrap',
                zIndex: isActive ? 14 : 9,
                boxShadow: isActive
                  ? `0 0 0 5px ${visual.ring}, 0 6px 16px rgba(15, 23, 42, 0.38)`
                  : '0 3px 10px rgba(15, 23, 42, 0.3)',
                cursor: 'pointer',
                transition: 'transform 180ms cubic-bezier(0.32, 0.72, 0, 1), padding 160ms ease',
              }}
            >
              <span aria-hidden="true">{visual.emoji}</span>
              {isActive && <span>{visual.label}</span>}
            </button>
          );
        })}
      </div>

      {/* Tooltip explicatif Liquid Glass positionné en haut (toujours visible au-dessus du tiroir) */}
      {activeDecisionNode && (
        <div
          role="dialog"
          aria-label={`Décision Compas : ${activeDecisionNode.title}`}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            left: 12,
            right: 12,
            top: 64,
            maxWidth: 380,
            margin: '0 auto',
            zIndex: 30,
            padding: '12px 14px',
            borderRadius: 18,
            background: 'rgba(255, 255, 255, 0.96)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(23, 64, 44, 0.16)',
            boxShadow: '0 16px 40px rgba(17, 41, 29, 0.28)',
            color: '#172920',
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 9999,
                  background: DECISION_VISUAL[activeDecisionNode.kind].bg,
                  color: '#ffffff',
                }}
              >
                {DECISION_VISUAL[activeDecisionNode.kind].emoji} {activeDecisionNode.badge}
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#226148',
                  background: 'rgba(34, 97, 72, 0.1)',
                  padding: '2px 7px',
                  borderRadius: 9999,
                }}
              >
                J{activeDecisionNode.day} · {activeDecisionNode.impactLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveDecisionId(null)}
              aria-label="Fermer l'explication"
              style={{
                border: 0,
                background: 'rgba(23, 64, 44, 0.08)',
                color: '#17402C',
                width: 24,
                height: 24,
                borderRadius: 9999,
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              ×
            </button>
          </div>

          <strong style={{ fontSize: 13.5, lineHeight: 1.25 }}>{activeDecisionNode.title}</strong>
          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.45, color: '#394D43' }}>
            {activeDecisionNode.whyChosen}
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
            {onApplyDecisionAlternative && (
              <button
                type="button"
                onClick={() => {
                  onApplyDecisionAlternative(activeDecisionNode);
                  setActiveDecisionId(null);
                }}
                style={{
                  flex: '1 1 auto',
                  border: 0,
                  borderRadius: 12,
                  padding: '8px 11px',
                  background: '#17402C',
                  color: '#ffffff',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                ↪ {activeDecisionNode.alternative.label}
                {!/km|D\+/i.test(activeDecisionNode.alternative.label) &&
                  (activeDecisionNode.alternative.deltaKm !== 0 ||
                    activeDecisionNode.alternative.deltaDplusM !== 0) && (
                  <span style={{ opacity: 0.85, fontWeight: 500 }}>
                    {' '}
                    ({activeDecisionNode.alternative.deltaKm > 0 ? '+' : ''}
                    {activeDecisionNode.alternative.deltaKm} km
                    {activeDecisionNode.alternative.deltaDplusM !== 0
                      ? ` · ${activeDecisionNode.alternative.deltaDplusM > 0 ? '+' : ''}${activeDecisionNode.alternative.deltaDplusM} m D+`
                      : ''}
                    )
                  </span>
                )}
              </button>
            )}
            {activeDecisionNode.externalUrl && (
              <a
                href={activeDecisionNode.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: '8px 10px',
                  borderRadius: 12,
                  background: 'rgba(23, 64, 44, 0.09)',
                  color: '#17402C',
                  fontSize: 11.5,
                  fontWeight: 700,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                Ouvrir ↗
              </a>
            )}
          </div>
        </div>
      )}

      {/* Contrôles bas-droite Liquid Glass */}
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
          onClick={() => setBaseStyle((m) => (m === 'relief' ? 'satellite' : 'relief'))}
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
          {baseStyle === 'relief' ? 'Satellite' : 'Relief 3D'}
        </button>
      </div>
    </div>
  );
}
