'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  addProtocol,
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
import { applyExplorerSilkyPhysics } from '@/features/explorer-v2/map/camera';
import {
  COMPAS_ZOOM_TIER_META,
  COMPAS_ZOOM_TIER_ORDER,
  CompasCameraDirector,
  type CameraHudCue,
  type CompasSheetDetent,
  type CompasZoomTier,
} from '../map/compasCameraDirector';
import {
  clearCompasOverlayData,
  ensureCompasOverlayLayers,
} from '../map/compasLiveBuildChoreographer';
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
import type { CompasRouteSegment, CompasV6Day, CompasV6MapPoi } from '../types';
import type { RouteDecisionNode } from '../brain/types';
import { resolveDiscoveryPoiVisual } from '@/features/discovery-activities/poiVisuals';
import {
  filterNonOverlappingOnRoutePins,
  snapDecisionNodesToRoute,
  type SnappedDecisionNode,
} from '../map/snapNodesToRoute';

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
  social_story: { emoji: '🎬', bg: 'linear-gradient(135deg, #226148, #3D9A72)', ring: 'rgba(61, 154, 114, 0.42)', label: 'Story' },
  social_post: { emoji: '📸', bg: 'rgba(23, 64, 44, 0.94)', ring: 'rgba(34, 97, 72, 0.36)', label: 'Post' },
  pokedex_spotted: { emoji: '🦌', bg: 'rgba(21, 128, 61, 0.94)', ring: 'rgba(34, 197, 94, 0.36)', label: 'Pokédex' },
  bivouac_spot: { emoji: '⛺', bg: 'rgba(30, 86, 58, 0.94)', ring: 'rgba(46, 134, 92, 0.36)', label: 'Bivouac' },
  petit_plaisir: { emoji: '☕', bg: 'rgba(166, 94, 34, 0.94)', ring: 'rgba(212, 132, 62, 0.36)', label: 'Plaisir' },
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
  routeSegments = null,
  mapPois = [],
  decisionNodes = [],
  expanded,
  sheetDetent = 'peek',
  sheetHeightRatio,
  activeTab = 'synthese',
  activeDay = null,
  activeDecisionId: controlledDecisionId,
  focusChapterCoords = null,
  focusChapterLabel = null,
  showAllPois = false,
  externalMap,
  onSelectDay,
  onSelectDecisionNode,
  onApplyDecisionAlternative,
}: {
  days: CompasV6Day[];
  routeGeojson?: { type: 'LineString'; coordinates: [number, number][] } | null;
  routeSegments?: CompasRouteSegment[] | null;
  mapPois?: CompasV6MapPoi[];
  decisionNodes?: RouteDecisionNode[];
  expanded: boolean;
  sheetDetent?: CompasSheetDetent;
  sheetHeightRatio?: number;
  activeTab?: 'synthese' | 'jours' | 'groupe' | 'sac' | 'budget' | 'logistique' | 'securite';
  activeDay?: number | null;
  activeDecisionId?: string | null;
  /** Coordonnées du chapitre actif (Chantier 3B : focus région par chapitre sur voyages multi-continents). */
  focusChapterCoords?: [number, number][] | null;
  focusChapterLabel?: string | null;
  /** Si false (défaut), affiche uniquement l'essentiel ancré sur le tracé ; si true, affiche aussi les POIs secondaires. */
  showAllPois?: boolean;
  /** Instance MapLibreMap partagée d'Explorer v2 (zéro double WebGL quand fusionné dans Explorer). */
  externalMap?: MapLibreMap | null;
  onSelectDay?: (day: number) => void;
  onSelectDecisionNode?: (node: RouteDecisionNode) => void;
  onApplyDecisionAlternative?: (node: RouteDecisionNode) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const threeCanvasRef = useRef<HTMLCanvasElement>(null);
  const vfxCanvasRef = useRef<HTMLCanvasElement>(null);

  const mapRef = useRef<MapLibreMap | null>(null);
  const directorRef = useRef<CompasCameraDirector | null>(null);
  const prevActiveDayRef = useRef<number | null>(null);
  const threeCtrlRef = useRef<ExplorerThree3DController | null>(null);
  const vfxCtrlRef = useRef<MapVfxController | null>(null);
  const onSelectDayRef = useRef(onSelectDay);
  onSelectDayRef.current = onSelectDay;
  const onSelectDecisionNodeRef = useRef(onSelectDecisionNode);
  onSelectDecisionNodeRef.current = onSelectDecisionNode;
  const decisionNodesRef = useRef<RouteDecisionNode[]>(decisionNodes);
  decisionNodesRef.current = decisionNodes;
  const snappedNodesRef = useRef<SnappedDecisionNode[]>([]);
  const activeDecisionIdRef = useRef<string | null>(null);

  const [ready, setReady] = useState(false);
  const [baseStyle, setBaseStyle] = useState<BaseStyleMode>('relief');
  const [show3D, setShow3D] = useState(true);
  // Démarre au palier central (« Tracé complet » : multiplicateur 1.05× du tracé)
  const [zoomTier, setZoomTier] = useState<CompasZoomTier>('close');
  const [tierTriggerNonce, setTierTriggerNonce] = useState(0);
  const [cameraCue, setCameraCue] = useState<CameraHudCue | null>(null);
  const userPannedRef = useRef(false);
  const lastCameraIntentSigRef = useRef<string | null>(null);
  const wheelAccumRef = useRef(0);
  const wheelCooldownUntilRef = useRef(0);
  const pinchStartDistRef = useRef<number | null>(null);
  const [screenPins, setScreenPins] = useState<
    Array<{ day: number; label: string; title: string; x: number; y: number; days: number[] }>
  >([]);
  const [screenDecisionPins, setScreenDecisionPins] = useState<
    Array<{ node: RouteDecisionNode; x: number; y: number }>
  >([]);
  const [internalDecisionId, setInternalDecisionId] = useState<string | null>(null);
  const activeDecisionId =
    controlledDecisionId !== undefined ? controlledDecisionId : internalDecisionId;
  activeDecisionIdRef.current = activeDecisionId;
  const setActiveDecisionId = (next: string | null | ((prev: string | null) => string | null)) => {
    setInternalDecisionId((prev) => {
      const base = controlledDecisionId !== undefined ? controlledDecisionId : prev;
      return typeof next === 'function' ? next(base) : next;
    });
  };

  const activeDecisionNode = useMemo(
    () => decisionNodes.find((n) => n.id === activeDecisionId) ?? null,
    [decisionNodes, activeDecisionId]
  );

  // Coordonnées écran du point focus actif pour l'animation radar Motion Design
  const activeFocusScreen = useMemo(() => {
    if (activeDecisionId) {
      const hit = screenDecisionPins.find((p) => p.node.id === activeDecisionId);
      if (hit) return { x: hit.x, y: hit.y, color: '#D99224' };
    }
    if (activeDay != null) {
      const hit = screenPins.find((p) => p.days.includes(activeDay));
      if (hit) return { x: hit.x, y: hit.y, color: '#226148' };
    }
    return null;
  }, [activeDecisionId, activeDay, screenDecisionPins, screenPins]);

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
    const raw: [number, number][] =
      routeGeojson?.coordinates && routeGeojson.coordinates.length >= 2
        ? routeGeojson.coordinates
        : coords.map((c) => [c.lon, c.lat]);
    return raw.filter(
      (c): c is [number, number] =>
        Array.isArray(c) &&
        c.length >= 2 &&
        typeof c[0] === 'number' &&
        typeof c[1] === 'number' &&
        Number.isFinite(c[0]) &&
        Number.isFinite(c[1])
    );
  }, [routeGeojson, coords]);

  // Ancre chaque étape (J1..Jn) sur le point le plus proche du tracé réel (<= 18 km)
  // afin que pastilles, points au sol et éléments 3D restent collés au tracé sans dérive au pan/zoom.
  const snappedStageCoords = useMemo<StageCoord[]>(() => {
    if (routeLineCoords.length < 2) return coords;
    const step = Math.max(1, Math.floor(routeLineCoords.length / 1200));
    return coords.map((c) => {
      const cosLat = Math.max(0.15, Math.cos((c.lat * Math.PI) / 180));
      let bestLon = c.lon;
      let bestLat = c.lat;
      let bestDegSq = Number.POSITIVE_INFINITY;
      for (let i = 0; i < routeLineCoords.length; i += step) {
        const pt = routeLineCoords[i];
        const dx = (pt[0] - c.lon) * cosLat;
        const dy = pt[1] - c.lat;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDegSq) {
          bestDegSq = d2;
          bestLon = pt[0];
          bestLat = pt[1];
        }
      }
      if (Math.sqrt(bestDegSq) <= 0.16) {
        return { ...c, lon: bestLon, lat: bestLat };
      }
      return c;
    });
  }, [coords, routeLineCoords]);

  const coordsRef = useRef(snappedStageCoords);
  coordsRef.current = snappedStageCoords;

  // Projette & espace chaque POI / nœud STRICTEMENT SUR la polyligne du tracé (0 m hors-piste)
  const snappedNodes = useMemo<SnappedDecisionNode[]>(
    () =>
      snapDecisionNodesToRoute({
        nodes: decisionNodes,
        days,
        routeCoords: routeLineCoords,
        showAllPois,
        activeDay,
        activeDecisionId,
      }),
    [decisionNodes, days, routeLineCoords, showAllPois, activeDay, activeDecisionId]
  );
  snappedNodesRef.current = snappedNodes;

  const activeSnappedNode = useMemo(
    () => (activeDecisionId ? snappedNodes.find((s) => s.node.id === activeDecisionId) ?? null : null),
    [snappedNodes, activeDecisionId]
  );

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

    // En mode tracé uniquement (défaut), masquer les POIs 3D secondaires hors tracé
    if (showAllPois) {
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
    }
    for (const s of snappedNodes) {
      const { node } = s;
      const kind: Floating3DEntityKind =
        node.kind === 'activity_gem'
          ? resolveDiscoveryPoiVisual(node.activityType, node.title, node.badge).kind3D
          : node.kind === 'scenic_detour'
            ? 'viewpoint'
            : node.kind === 'grocery_resupply'
              ? 'village'
              : node.kind === 'club_outing'
                ? 'club_event'
                : node.kind === 'water_point'
                  ? 'water'
                  : node.kind === 'plan_b'
                    ? 'shelter'
                    : node.kind === 'social_story'
                      ? 'story'
                      : node.kind === 'social_post'
                        ? 'carnet'
                        : node.kind === 'pokedex_spotted'
                          ? 'pokedex_mammal'
                          : node.kind === 'bivouac_spot'
                            ? 'bivouac'
                            : node.kind === 'petit_plaisir'
                              ? 'village'
                              : 'saved_place';
      items.push({
        id: `compas-dec-${node.id}`,
        kind,
        lng: s.snappedLon,
        lat: s.snappedLat,
        label: node.title,
        selected: activeDecisionId === node.id,
        sourceCategory: 'pin',
      });
    }
    return items;
  }, [coords, mapPois, snappedNodes, showAllPois, activeDay, activeDecisionId]);

  const initialCenter = useMemo<[number, number]>(
    () => (coords.length > 0 ? [coords[0].lon, coords[0].lat] : [2.35, 48.85]),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- centre initial au premier montage uniquement
    []
  );

  // ── 1. Création UNIQUE de la carte (ou branchement direct sur la carte partagée d'Explorer v2) ──
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // En mode fusionné Explorer (`externalMap === null` pendant l'init de MapStage),
    // on attend la carte partagée au lieu de créer une 2e instance WebGL jetable.
    if (externalMap === null) {
      mapRef.current = null;
      setReady(false);
      return;
    }

    const ownsMap = externalMap === undefined;
    if (ownsMap && mapRef.current) return;

    let map: MapLibreMap;
    if (externalMap) {
      map = externalMap;
      mapRef.current = externalMap;
    } else {
      setReady(false);
      setWorkerUrl('/maplibre/maplibre-gl-worker.mjs');
      // Évite les erreurs CORS console `lkdv-contour://` quand le protocole contour Explorer n'est pas enregistré
      try {
        addProtocol('lkdv-contour', async () => ({ data: new ArrayBuffer(0) }));
      } catch {
        /* protocole déjà enregistré */
      }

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
        map.on('error', (ev: { error?: { status?: number; name?: string; message?: string } }) => {
          const err = ev?.error;
          const status = err?.status;
          if (
            status === 0 ||
            status === 404 ||
            status === 429 ||
            (typeof status === 'number' && status >= 500) ||
            err?.name === 'AbortError' ||
            /AJAXError|Failed to fetch|terrarium|elevation-tiles/i.test(err?.message ?? '')
          ) {
            return;
          }
          if (err) console.warn('[CompasMapView] map error:', err.message ?? err);
        });
        mapRef.current = map;
      } catch (err) {
        console.error('[CompasMapView] MapLibre creation failed:', err);
        return;
      }
    }

    let pinSyncRafId: number | null = null;
    const runSyncPinPositions = () => {
      pinSyncRafId = null;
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

      const sList = snappedNodesRef.current;
      if (!sList.length) {
        setScreenDecisionPins([]);
      } else {
        const rawDecisions: Array<{ node: RouteDecisionNode; x: number; y: number; priority: number }> = [];
        for (const item of sList) {
          try {
            const pt = map.project([item.snappedLon, item.snappedLat]);
            if (Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
              rawDecisions.push({ node: item.node, x: pt.x, y: pt.y, priority: item.priority });
            }
          } catch {
            /* ignore */
          }
        }
        setScreenDecisionPins(
          filterNonOverlappingOnRoutePins(rawDecisions, next, {
            activeDecisionId: activeDecisionIdRef.current,
          })
        );
      }
    };
    const syncPinPositions = () => {
      if (pinSyncRafId != null) return;
      pinSyncRafId = requestAnimationFrame(runSyncPinPositions);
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

      // C. Sources & couches tracé itinéraire Compas V6 (source de vérité unique : air-arcs + route par mode + stops)
      ensureCompasOverlayLayers(map);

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

    // En mode carte partagée Explorer : attachement immédiat sans recréer le style
    if (!ownsMap) {
      ensureCompasOverlayLayers(map);
      try {
        if (!threeCtrlRef.current && threeCanvasRef.current) {
          const ctrl = createExplorerThree3DLayer();
          ctrl.setSafeBounds(54, 34);
          ctrl.attach(map, threeCanvasRef.current);
          threeCtrlRef.current = ctrl;
        }
      } catch {
        /* optionnel */
      }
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
    }

    const onMapClick = (ev: { point: { x: number; y: number } }) => {
      const picked = threeCtrlRef.current?.pickAtPoint(ev.point.x, ev.point.y, 32);
      if (!picked) return;
      if (picked.id.startsWith('compas-dec-')) {
        const decId = picked.id.slice('compas-dec-'.length);
        const node = decisionNodesRef.current.find((n) => n.id === decId);
        if (node) {
          threeCtrlRef.current?.triggerSelectionJuice(picked.id);
          vfxCtrlRef.current?.spawnTapRipple(ev.point.x, ev.point.y, accentHexFor3DKind(picked.kind));
          setActiveDecisionId(node.id);
          onSelectDecisionNodeRef.current?.(node);
          return;
        }
      }
      const dayNum = picked.properties?.day;
      if (typeof dayNum === 'number') {
        threeCtrlRef.current?.triggerSelectionJuice(picked.id);
        vfxCtrlRef.current?.spawnTapRipple(ev.point.x, ev.point.y, accentHexFor3DKind(picked.kind));
        onSelectDayRef.current?.(dayNum);
      }
    };

    map.on('move', syncPinPositions);
    map.on('zoom', syncPinPositions);
    map.on('pitch', syncPinPositions);
    map.on('rotate', syncPinPositions);
    map.on('resize', syncPinPositions);
    map.on('click', onMapClick);

    const ro =
      ownsMap && typeof ResizeObserver !== 'undefined'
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
      if (pinSyncRafId != null) {
        cancelAnimationFrame(pinSyncRafId);
        pinSyncRafId = null;
      }
      ro?.disconnect();
      map.off('move', syncPinPositions);
      map.off('zoom', syncPinPositions);
      map.off('pitch', syncPinPositions);
      map.off('rotate', syncPinPositions);
      map.off('resize', syncPinPositions);
      map.off('click', onMapClick);
      vfxCtrlRef.current?.dispose();
      vfxCtrlRef.current = null;
      threeCtrlRef.current?.dispose();
      threeCtrlRef.current = null;
      if (ownsMap) {
        map.remove();
      } else {
        // Restaure les interactions natives d'Explorer et nettoie le tracé Compas
        clearCompasOverlayData(map);
        try {
          map.dragPan.enable();
          map.scrollZoom.enable();
          map.dragRotate.enable();
          map.doubleClickZoom.enable();
          map.touchZoomRotate.enable();
          map.boxZoom.enable();
          map.keyboard.enable();
        } catch {
          /* ignore */
        }
      }
      mapRef.current = null;
      setReady(false);
    };
  }, [initialCenter, externalMap]);

  // ── 2. Bascule Relief 3D ↔ Satellite hybride (uniquement en mode autonome, Explorer gère son propre fond) ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || externalMap) return;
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

    // Garantit que le tracé Compas V6 reste TOUJOURS au-dessus des couches carto/satellite/presets
    for (const lid of [
      'compas-v6-air-arcs-line',
      'compas-v6-route-casing',
      'compas-v6-route-line',
      'compas-v6-route-dash',
      'compas-v6-stops-halo',
      'compas-v6-stops-dot',
    ]) {
      try {
        if (map.getLayer(lid)) {
          map.setLayoutProperty(lid, 'visibility', 'visible');
          map.moveLayer(lid);
        }
      } catch {
        /* ignore */
      }
    }
  }, [baseStyle, ready, externalMap]);

  // ── 3. Mise à jour temps réel du tracé GeoJSON & des points d'étapes ──
  // Scinde les tronçons par type de déplacement réel (terrestres vs vols/ferries intercontinentaux)
  const resolvedSegments = useMemo<CompasRouteSegment[]>(() => {
    if (routeSegments && routeSegments.length > 0) {
      return routeSegments.filter((s) => Array.isArray(s.coordinates) && s.coordinates.length >= 2);
    }
    if (routeLineCoords.length < 2) return [];

    // Fallback rétrocompatible : détecter les grands sauts (> 3.2° ~ 350 km) comme arcs aériens
    const inferred: CompasRouteSegment[] = [];
    let currentLand: [number, number][] = [routeLineCoords[0]];
    for (let i = 1; i < routeLineCoords.length; i += 1) {
      const prev = routeLineCoords[i - 1];
      const curr = routeLineCoords[i];
      const degJump = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
      if (degJump > 3.2) {
        if (currentLand.length >= 2) {
          inferred.push({ mode: 'trail', coordinates: currentLand });
        }
        inferred.push({ mode: 'flight', coordinates: [prev, curr] });
        currentLand = [curr];
      } else {
        currentLand.push(curr);
      }
    }
    if (currentLand.length >= 2) {
      inferred.push({ mode: 'trail', coordinates: currentLand });
    }
    return inferred;
  }, [routeSegments, routeLineCoords]);

  const routeSig = useMemo(
    () => routeLineCoords.map((c) => `${c[0].toFixed(4)},${c[1].toFixed(4)}`).join('|'),
    [routeLineCoords]
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    const airFeatures = resolvedSegments
      .filter((s) => s.mode === 'flight' || s.mode === 'ferry')
      .map((s) => ({
        type: 'Feature' as const,
        properties: { mode: s.mode },
        geometry: { type: 'LineString' as const, coordinates: s.coordinates },
      }));
    const landFeatures = resolvedSegments
      .filter((s) => s.mode !== 'flight' && s.mode !== 'ferry')
      .map((s) => ({
        type: 'Feature' as const,
        properties: { mode: s.mode },
        geometry: { type: 'LineString' as const, coordinates: s.coordinates },
      }));

    const stopFeatures = snappedStageCoords.map((c) => ({
      type: 'Feature' as const,
      properties: { day: c.day, title: c.title, selected: activeDay === c.day },
      geometry: { type: 'Point' as const, coordinates: [c.lon, c.lat] },
    }));

    const pushAllOverlayData = () => {
      const attached = ensureCompasOverlayLayers(map);
      if (!attached) return false;

      const airSource = map.getSource('compas-v6-air-arcs') as GeoJSONSource | undefined;
      if (airSource) {
        airSource.setData(
          airFeatures.length > 0
            ? ({ type: 'FeatureCollection', features: airFeatures } as never)
            : (EMPTY_FC as never)
        );
      }

      const routeSource = map.getSource('compas-v6-route') as GeoJSONSource | undefined;
      if (routeSource) {
        if (landFeatures.length > 0) {
          routeSource.setData({ type: 'FeatureCollection', features: landFeatures } as never);
        } else if (routeLineCoords.length >= 2 && airFeatures.length === 0) {
          routeSource.setData({
            type: 'Feature',
            properties: { mode: 'trail' },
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
          features: stopFeatures,
        } as never);
      }

      for (const lid of [
        'compas-v6-air-arcs-line',
        'compas-v6-route-casing',
        'compas-v6-route-line',
        'compas-v6-route-dash',
        'compas-v6-stops-halo',
        'compas-v6-stops-dot',
      ]) {
        try {
          if (map.getLayer(lid)) {
            map.setLayoutProperty(lid, 'visibility', 'visible');
            map.moveLayer(lid);
          }
        } catch {
          /* ignore */
        }
      }
      return true;
    };

    const ok = pushAllOverlayData();
    // Si le style Explorer recharge ou ajoute des couches, ré-assure automatiquement le tracé au sommet
    let styleSyncRaf: number | null = null;
    const onStyleSync = () => {
      if (styleSyncRaf != null) return;
      styleSyncRaf = requestAnimationFrame(() => {
        styleSyncRaf = null;
        if (!map.getSource('compas-v6-route') || !map.getLayer('compas-v6-route-line')) {
          pushAllOverlayData();
          return;
        }
        try {
          const layers = map.getStyle()?.layers ?? [];
          const topId = layers[layers.length - 1]?.id;
          if (topId && !topId.startsWith('compas-v6-')) {
            pushAllOverlayData();
          }
        } catch {
          /* ignore */
        }
      });
    };
    map.on('styledata', onStyleSync);
    map.on('style.load', pushAllOverlayData);
    if (!ok) {
      map.once('idle', pushAllOverlayData);
    }

    // Rafraîchir les positions écran des pastilles J1..Jn + nœuds de décision explicables
    const rawStagePins: Array<{ day: number; title: string; x: number; y: number }> = [];
    for (const c of snappedStageCoords) {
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

    const rawDecisionPins: Array<{ node: RouteDecisionNode; x: number; y: number; priority: number }> = [];
    for (const item of snappedNodes) {
      try {
        const pt = map.project([item.snappedLon, item.snappedLat]);
        if (Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
          rawDecisionPins.push({ node: item.node, x: pt.x, y: pt.y, priority: item.priority });
        }
      } catch {
        /* ignore */
      }
    }
    setScreenDecisionPins(
      filterNonOverlappingOnRoutePins(rawDecisionPins, nextPins, {
        activeDecisionId,
      })
    );

    return () => {
      if (styleSyncRaf != null) cancelAnimationFrame(styleSyncRaf);
      map.off('styledata', onStyleSync);
      map.off('style.load', pushAllOverlayData);
      map.off('idle', pushAllOverlayData);
    };
  }, [ready, routeLineCoords, resolvedSegments, snappedStageCoords, activeDay, snappedNodes, activeDecisionId]);

  // ── 4. Synchronisation Three.js 3D (éléments GLB Compas + activation) ──
  useEffect(() => {
    const ctrl = threeCtrlRef.current;
    if (!ctrl || !ready) return;
    ctrl.setEnabled(show3D);
    ctrl.setItems(floating3DItems);
  }, [floating3DItems, show3D, ready]);

  // Quand l'utilisateur clique activement sur un jour ou un moment 3D (changement post-montage),
  // passe en niveau Rapproché (`very_close`) ; au montage initial on reste sur `close` (« Tracé complet »).
  const prevSelectionForTierRef = useRef<{ day: number | null; decId: string | null }>({
    day: activeDay,
    decId: activeDecisionId,
  });
  useEffect(() => {
    const prev = prevSelectionForTierRef.current;
    prevSelectionForTierRef.current = { day: activeDay, decId: activeDecisionId };
    const changed = prev.day !== activeDay || prev.decId !== activeDecisionId;
    if (changed && (activeDay != null || activeDecisionId != null)) {
      userPannedRef.current = false;
      setZoomTier('very_close');
    }
  }, [activeDay, activeDecisionId]);

  // Suivi du déplacement manuel sur la carte (pan/drag autorisé dans les 3 niveaux de zoom)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const onDragStart = () => {
      userPannedRef.current = true;
      // Ne JAMAIS passer `map` à `stopOrbit(map)` ici : appeler `map.stop()` dans `dragstart`
      // interrompt immédiatement le geste `dragPan` natif de MapLibre dès la 1re frame !
      directorRef.current?.stopOrbit();
    };
    map.on('dragstart', onDragStart);
    return () => {
      map.off('dragstart', onDragStart);
    };
  }, [ready]);

  // ── 5. Chorégraphie cinématique CompasCameraDirector adaptée à chaque taille de drawer & onglet ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    if (!directorRef.current) {
      directorRef.current = new CompasCameraDirector();
    }
    const director = directorRef.current;

    // Le déplacement sur la carte (`dragPan`, `dragRotate`, clavier) reste TOUJOURS actif dans les 3 positions !
    // En mode Compas standard, seuls `scrollZoom` / `touchZoomRotate` / `doubleClickZoom` sont gérés par
    // nos 3 paliers calculés par multiplicateur du tracé (`Alentours` / `Tracé` / `Détail`).
    try {
      const freeExplore = expanded && sheetDetent === 'closed';
      map.dragPan.enable();
      map.dragRotate.enable();
      map.keyboard.enable();
      if (!freeExplore) {
        map.scrollZoom.disable();
        map.doubleClickZoom.disable();
        map.touchZoomRotate.disable();
        map.boxZoom.disable();
      } else {
        map.scrollZoom.enable();
        map.doubleClickZoom.enable();
        map.touchZoomRotate.enable();
        map.boxZoom.enable();
      }
    } catch {
      /* ignore */
    }

    const intentSig = [
      routeSig,
      activeDay ?? 'all',
      activeDecisionNode?.id ?? 'none',
      activeTab === 'securite' ? 'sec' : 'std',
      sheetDetent,
      zoomTier,
      focusChapterLabel ?? '',
      tierTriggerNonce,
    ].join('|');

    // Si l'utilisateur vient de déplacer librement la carte et que seule une micro-prop annexe a changé,
    // on ne rappelle pas `flyTo` pour ne jamais combattre son déplacement.
    if (lastCameraIntentSigRef.current === intentSig && userPannedRef.current) {
      return;
    }
    lastCameraIntentSigRef.current = intentSig;

    const ctrl = threeCtrlRef.current;
    let cue: CameraHudCue | null = null;

    if (zoomTier === 'far' || zoomTier === 'close') {
      userPannedRef.current = false;
    }

    if (activeDecisionNode) {
      if (ctrl) {
        const decId = `compas-dec-${activeDecisionNode.id}`;
        ctrl.setSelectedId(decId);
        ctrl.triggerSelectionJuice(decId);
      }
      const diveTarget = activeSnappedNode
        ? { ...activeDecisionNode, lon: activeSnappedNode.snappedLon, lat: activeSnappedNode.snappedLat }
        : activeDecisionNode;
      cue = director.playMomentDive(map, diveTarget, sheetDetent, sheetHeightRatio, zoomTier, routeLineCoords);
    } else if (activeDay != null) {
      if (ctrl) {
        const selId = `compas-day-${activeDay}`;
        ctrl.setSelectedId(selId);
        ctrl.triggerSelectionJuice(selId);
      }
      const targetIdx = coords.findIndex((c) => c.day === activeDay);
      const target = targetIdx >= 0 ? coords[targetIdx] : null;
      const prevDay = prevActiveDayRef.current;
      const prevStage = prevDay != null && prevDay !== activeDay ? coords.find((c) => c.day === prevDay) ?? null : null;
      const nextStage = targetIdx >= 0 && targetIdx + 1 < coords.length ? coords[targetIdx + 1] : null;

      if (target && prevStage) {
        cue = director.playCorridorGlide(map, prevStage, target, sheetDetent, sheetHeightRatio, zoomTier, routeLineCoords);
      } else if (target) {
        cue = director.playStageFocus(map, target, nextStage, sheetDetent, sheetHeightRatio, zoomTier, routeLineCoords);
      }
    } else if (zoomTier === 'very_close' && userPannedRef.current && routeLineCoords.length >= 2) {
      const centerNow = map.getCenter();
      cue = director.playZoomAroundPoint(
        map,
        [centerNow.lng, centerNow.lat],
        routeLineCoords,
        sheetDetent,
        sheetHeightRatio,
        'very_close'
      );
    } else if (activeTab === 'securite' && routeLineCoords.length >= 2) {
      ctrl?.setSelectedId(null);
      const tacticalCoords =
        focusChapterCoords && focusChapterCoords.length >= 2 ? focusChapterCoords : routeLineCoords;
      cue = director.playTacticalTopdown(map, tacticalCoords, sheetDetent, sheetHeightRatio, zoomTier);
    } else if (focusChapterCoords && focusChapterCoords.length >= 2) {
      ctrl?.setSelectedId(null);
      cue = director.playOverviewSweep(
        map,
        focusChapterCoords,
        sheetDetent,
        sheetHeightRatio,
        zoomTier,
        focusChapterLabel ?? undefined
      );
    } else if (routeLineCoords.length >= 2) {
      ctrl?.setSelectedId(null);
      cue = director.playOverviewSweep(map, routeLineCoords, sheetDetent, sheetHeightRatio, zoomTier);
    } else if (coords.length === 1) {
      cue = director.playStageFocus(map, coords[0], null, sheetDetent, sheetHeightRatio, zoomTier, routeLineCoords);
    }

    prevActiveDayRef.current = activeDay;
    if (cue) {
      setCameraCue(cue);
    }
  }, [ready, activeDay, activeDecisionNode, activeSnappedNode, activeTab, expanded, sheetDetent, sheetHeightRatio, zoomTier, tierTriggerNonce, routeSig, coords, routeLineCoords, focusChapterCoords, focusChapterLabel]);

  // ── 5a. Contrôle fluide au scroll & pinch des 3 niveaux uniformes (Vue globale / Rapproché / Très rapproché) ──
  useEffect(() => {
    const map = externalMap ?? mapRef.current;
    const el = map ? map.getCanvasContainer() ?? map.getContainer() : containerRef.current;
    if (!el || !ready) return;
    const freeExplore = expanded && sheetDetent === 'closed';
    if (freeExplore) return;

    const stepTier = (direction: 1 | -1) => {
      setZoomTier((curr) => {
        const idx = COMPAS_ZOOM_TIER_ORDER.indexOf(curr);
        const nextIdx = Math.max(0, Math.min(COMPAS_ZOOM_TIER_ORDER.length - 1, idx + direction));
        return COMPAS_ZOOM_TIER_ORDER[nextIdx];
      });
    };

    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[role="dialog"], .cp6-sheet, .cp6-drawer-scroll')) return;
      e.preventDefault();
      e.stopPropagation();

      const now = performance.now();
      if (now < wheelCooldownUntilRef.current) return;

      const delta = e.deltaMode === 1 ? e.deltaY * 28 : e.deltaY;
      wheelAccumRef.current += delta;

      if (Math.abs(wheelAccumRef.current) >= 34) {
        // Scroll bas (> 0) = dézoomer (very_close -> close -> far), Scroll haut (< 0) = rapprocher
        const dir: 1 | -1 = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        wheelCooldownUntilRef.current = now + 260;
        stepTier(dir);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        pinchStartDistRef.current = Math.hypot(dx, dy);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || pinchStartDistRef.current == null) return;
      e.preventDefault();
      const now = performance.now();
      if (now < wheelCooldownUntilRef.current) return;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const diff = dist - pinchStartDistRef.current;
      if (Math.abs(diff) >= 26) {
        // Pinch-in (diff < 0) = dézoomer (+1), Pinch-out (diff > 0) = rapprocher (-1)
        const dir: 1 | -1 = diff < 0 ? 1 : -1;
        pinchStartDistRef.current = dist;
        wheelCooldownUntilRef.current = now + 280;
        stepTier(dir);
      }
    };

    const onTouchEnd = () => {
      pinchStartDistRef.current = null;
    };

    el.addEventListener('wheel', onWheel, { passive: false, capture: true });
    el.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true, capture: true });

    return () => {
      el.removeEventListener('wheel', onWheel, { capture: true });
      el.removeEventListener('touchstart', onTouchStart, { capture: true });
      el.removeEventListener('touchmove', onTouchMove, { capture: true });
      el.removeEventListener('touchend', onTouchEnd, { capture: true });
    };
  }, [ready, expanded, sheetDetent, externalMap]);

  // Auto-fade discret de la pilule HUD cinématique après 2.4 s
  useEffect(() => {
    if (!cameraCue) return;
    const t = window.setTimeout(() => setCameraCue(null), 2400);
    return () => window.clearTimeout(t);
  }, [cameraCue]);

  // Nettoyage de l'orbite au démontage
  useEffect(() => {
    return () => {
      directorRef.current?.dispose();
    };
  }, []);

  // ── 5b. Comète lumineuse Motion Design qui glisse le long du tracé exact à 60 FPS ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || routeLineCoords.length < 2) return;
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const cometSourceId = 'compas-v6-comet-src';
    const cometHaloId = 'compas-v6-comet-halo';
    const cometCoreId = 'compas-v6-comet-core';

    if (!map.getSource(cometSourceId)) {
      map.addSource(cometSourceId, {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: routeLineCoords[0] } }],
        },
      });
      map.addLayer({
        id: cometHaloId,
        type: 'circle',
        source: cometSourceId,
        paint: {
          'circle-radius': 13,
          'circle-color': '#34D399',
          'circle-opacity': 0.42,
          'circle-blur': 0.75,
        },
      });
      map.addLayer({
        id: cometCoreId,
        type: 'circle',
        source: cometSourceId,
        paint: {
          'circle-radius': 4.5,
          'circle-color': '#ffffff',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#17402C',
        },
      });
    }

    let rafId = 0;
    const cycleMs = 8500;
    const t0 = performance.now();
    let lastDraw = 0;
    const totalPts = routeLineCoords.length - 1;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      // Cadence 20 FPS (48 ms) pour éviter de saturer le worker MapLibre / GPU sur Mac 8 Go
      if (now - lastDraw < 48) return;
      lastDraw = now;

      const progress = ((now - t0) % cycleMs) / cycleMs;
      const exactIdx = progress * totalPts;
      const i0 = Math.min(totalPts - 1, Math.floor(exactIdx));
      const frac = exactIdx - i0;
      const p0 = routeLineCoords[i0];
      const p1 = routeLineCoords[i0 + 1];
      if (!p0 || !p1) return;
      const [x0, y0] = p0;
      const [x1, y1] = p1;
      const lon = x0 + (x1 - x0) * frac;
      const lat = y0 + (y1 - y0) * frac;

      const src = map.getSource(cometSourceId) as GeoJSONSource | undefined;
      if (src) {
        src.setData({
          type: 'FeatureCollection',
          features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [lon, lat] } }],
        } as never);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [ready, routeLineCoords]);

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
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        pointerEvents: externalMap ? 'none' : 'auto',
      }}
    >
      <div
        ref={containerRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          background: externalMap
            ? 'transparent'
            : 'linear-gradient(135deg, #ebf2ec 0%, #d3ebd9 100%)',
          pointerEvents: externalMap ? 'none' : 'auto',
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
      {/* Anneaux radar Motion Design autour du point focus actif (60 FPS) */}
      <style>{`
        @keyframes cp6RadarRing {
          0% { transform: translate(-50%, -50%) scale(0.55); opacity: 0.78; }
          100% { transform: translate(-50%, -50%) scale(2.4); opacity: 0; }
        }
        @keyframes cp6HudSlideIn {
          0% { opacity: 0; transform: translate(-50%, -8px) scale(0.96); }
          100% { opacity: 1; transform: translate(-50%, 0) scale(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .cp6-radar-ring, .cp6-cam-hud { animation: none !important; }
        }
      `}</style>
      {activeFocusScreen && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            transform: `translate3d(${activeFocusScreen.x}px, ${activeFocusScreen.y}px, 0)`,
            pointerEvents: 'none',
            zIndex: 7,
          }}
        >
          <span
            className="cp6-radar-ring"
            style={{
              position: 'absolute',
              width: 34,
              height: 34,
              borderRadius: 9999,
              border: `2px solid ${activeFocusScreen.color}`,
              animation: 'cp6RadarRing 2.1s cubic-bezier(0.22, 1, 0.36, 1) infinite',
            }}
          />
          <span
            className="cp6-radar-ring"
            style={{
              position: 'absolute',
              width: 34,
              height: 34,
              borderRadius: 9999,
              border: `2px solid ${activeFocusScreen.color}`,
              animation: 'cp6RadarRing 2.1s cubic-bezier(0.22, 1, 0.36, 1) 0.9s infinite',
            }}
          />
        </div>
      )}

      {/* Pilule HUD cinématique Motion Design (indique le mouvement caméra actif puis disparaît) */}
      {cameraCue && (
        <div
          role="status"
          aria-live="polite"
          className="cp6-cam-hud"
          style={{
            position: 'absolute',
            left: '50%',
            top: 62,
            zIndex: 18,
            pointerEvents: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            padding: '5px 12px',
            borderRadius: 9999,
            background: 'rgba(255, 255, 255, 0.9)',
            backdropFilter: 'blur(18px) saturate(180%)',
            WebkitBackdropFilter: 'blur(18px) saturate(180%)',
            border: '1px solid rgba(23, 64, 44, 0.14)',
            boxShadow: '0 8px 24px rgba(17, 41, 29, 0.16)',
            color: '#172920',
            fontSize: 11.5,
            fontWeight: 700,
            whiteSpace: 'nowrap',
            maxWidth: 'calc(100% - 28px)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            animation: 'cp6HudSlideIn 340ms cubic-bezier(0.22, 1, 0.36, 1) both',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 7,
              height: 7,
              borderRadius: 9999,
              background: '#226148',
              boxShadow: '0 0 0 3px rgba(34, 97, 72, 0.22)',
              flexShrink: 0,
            }}
          />
          <span style={{ color: '#226148' }}>{cameraCue.badge}</span>
          <span style={{ opacity: 0.4 }}>·</span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{cameraCue.title}</span>
        </div>
      )}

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

        {/* Pastilles explicables du tracé (Posts, Stories, Pokédex, Activités spécialisées, Bivouac, Plaisirs — 60 FPS, zéro tooltip flottant) */}
        {screenDecisionPins.slice(0, 28).map(({ node, x, y }) => {
          const visual =
            node.kind === 'activity_gem'
              ? resolveDiscoveryPoiVisual(node.activityType, node.title, node.badge)
              : (DECISION_VISUAL[node.kind] ?? DECISION_VISUAL.activity_gem);
          const isWikiSpot = Boolean(node.discoveryActivityId || node.id.startsWith('discovery-wiki-'));
          const isActive = activeDecisionId === node.id;
          const isStory = node.kind === 'social_story';
          const thumbSrc =
            node.author?.avatarUrl ||
            node.mediaUrl ||
            node.pokedex?.photoUrl ||
            node.storyUser?.avatarUrl ||
            null;
          const isRichThumb =
            Boolean(thumbSrc) &&
            (node.kind === 'social_story' ||
              node.kind === 'social_post' ||
              node.kind === 'pokedex_spotted');
          return (
            <button
              key={node.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                vfxCtrlRef.current?.spawnTapRipple(x, y, '#226148');
                threeCtrlRef.current?.triggerSelectionJuice(`compas-dec-${node.id}`);
                setActiveDecisionId(node.id);
                onSelectDecisionNodeRef.current?.(node);
              }}
              aria-label={`${visual.label} · ${node.title}`}
              title={`${node.badge} — ${node.title}`}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${isActive ? 1.14 : 1})`,
                pointerEvents: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: isActive ? 5 : 0,
                minWidth: isStory ? 34 : 30,
                height: isStory ? 34 : 30,
                padding: isActive ? '0 10px 0 4px' : isRichThumb ? 2 : '0 6px',
                borderRadius: 9999,
                border: isStory
                  ? '2.5px solid #3D9A72'
                  : '2px solid rgba(255, 255, 255, 0.96)',
                background: visual.bg,
                color: '#ffffff',
                fontSize: isActive ? 11 : 13,
                fontWeight: 700,
                whiteSpace: 'nowrap',
                zIndex: isActive ? 14 : isStory ? 11 : 9,
                boxShadow: isActive
                  ? `0 0 0 5px ${visual.ring}, 0 6px 16px rgba(23, 64, 44, 0.34)`
                  : isStory
                    ? '0 0 0 3px rgba(61, 154, 114, 0.28), 0 3px 10px rgba(23, 64, 44, 0.28)'
                    : '0 3px 10px rgba(23, 64, 44, 0.26)',
                cursor: 'pointer',
                transition: 'transform 180ms cubic-bezier(0.32, 0.72, 0, 1), padding 160ms ease',
              }}
            >
              {isRichThumb && thumbSrc ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={thumbSrc}
                  alt=""
                  aria-hidden="true"
                  style={{
                    width: isStory ? 26 : 24,
                    height: isStory ? 26 : 24,
                    borderRadius: 9999,
                    objectFit: 'cover',
                    border: '1.5px solid #ffffff',
                    flexShrink: 0,
                  }}
                />
              ) : (
                <span aria-hidden="true">{visual.emoji}</span>
              )}
              {isActive && <span>{visual.label}</span>}
              {isWikiSpot && !isActive && (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    right: -2,
                    bottom: -2,
                    width: 10,
                    height: 10,
                    borderRadius: 9999,
                    background: '#226148',
                    border: '1.5px solid #fbfaf6',
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Contrôles bas Liquid Glass : 3 paliers de zoom (Alentours · Tracé · Détail) + 3D — toujours au-dessus du tiroir */}
      {sheetDetent !== 'full' && (
        <div
          style={{
            position: 'absolute',
            left: 12,
            right: 12,
            bottom:
              externalMap
                ? sheetDetent === 'closed'
                  ? 24
                  : `calc(${Math.round(Math.min(0.62, Math.max(0.28, sheetHeightRatio ?? 0.44)) * 100)}dvh + 12px)`
                : 30,
            zIndex: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            pointerEvents: 'none',
          }}
        >
          <div
            className="cp6-glass-capsule"
            role="group"
            aria-label="Niveaux de zoom du tracé"
            data-testid="cp6-zoom-tiers"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: 3,
              gap: 2,
              pointerEvents: 'auto',
            }}
          >
            {(['far', 'close', 'very_close'] as const).map((tier) => {
              const active = zoomTier === tier;
              const meta = COMPAS_ZOOM_TIER_META[tier];
              return (
                <button
                  key={tier}
                  type="button"
                  data-testid={`cp6-zoom-tier-${tier}`}
                  aria-pressed={active}
                  onClick={() => {
                    if (tier === 'far' || tier === 'close') {
                      userPannedRef.current = false;
                    }
                    setZoomTier(tier);
                    setTierTriggerNonce((n) => n + 1);
                  }}
                  style={{
                    border: 0,
                    borderRadius: 9999,
                    padding: '5px 10px',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: active ? '#17402C' : 'transparent',
                    color: active ? '#FBFAF6' : '#172B24',
                    transition: 'background 160ms ease, color 160ms ease',
                  }}
                >
                  {meta.shortLabel}
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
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
            {!externalMap && (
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
            )}
          </div>
        </div>
      )}
    </div>
  );
}
