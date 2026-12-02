'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import {
  Activity,
  Backpack,
  Bike,
  Bookmark,
  Compass,
  Filter,
  Footprints,
  ListChecks,
  ListTree,
  Loader2,
  MapPin,
  Mountain,
  Play,
  Plus,
  Redo2,
  Route,
  Save,
  Share2,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { CapsuleTabs, type CapsuleTabItem } from '@/components/ui/CapsuleTabs';
import {
  ebikeSupportedForSport,
  ROUTE_SPORTS,
  type RouteRoutingOptions,
  type RouteSport,
  type SurfacePreference,
} from '@/features/adventure-prep/routeProfiles';
import {
  appendRoutePoint,
  applyRouteShapeMode,
  createRouteDraft,
  defaultSpeedKmHForSport,
  estimateDurationMinutesForSpeed,
  gpxFromRouteDraft,
  insertRoutePointOptimal,
  lineStringFromLegs,
  lineStringFromPoints,
  lineStringFromSections,
  manualRouteSection,
  normalizeRoutePoints,
  removePointFromSections,
  removeRoutePoint,
  reorderRoutePoint,
  reverseRouteState,
  routeSectionsCoverPoints,
  routeTotals,
  syncManualSectionsToPoints,
  updateRoutePointMeta,
  type RouteDraft,
  type RouteGeometry,
  type RouteRevisionPoint,
  type RouteSection,
  type RouteShapeMode,
  type WaypointInsertMode,
} from '@/features/adventure-prep/routeRevision';
import type { RouteLeg } from '@/features/adventure-prep/engine/routing';
import {
  deleteSavedRoute,
  loadSavedRoutes,
  saveRouteToLibrary,
  type SavedRouteItem,
} from '@/features/routes/library/routeLibrary';
import { createClient } from '@/lib/supabase/client';
import '@/styles/explorer-planner-v2.css';
import { useExplorerStore } from '../state/store';
import { haptic } from '../state/haptics';
import type { MapPin as ExplorerMapPin } from '../map/MapStage';
import { parseGpxXml } from './routing/gpxExport';
import {
  computeElevationStats,
  computeRoutePhysioMetrics,
  findPoisAlongRoute,
  routeGeometrySignature,
  sampleRouteCoordinates,
  type ElevationProfileStats,
  type RouteNearbyPoi,
} from './planner/plannerGeometry';
import {
  PlannerTraceTab,
  SPORT_META,
  type GeocodeSuggestion,
} from './planner/PlannerTraceTab';
import { PlannerLoopTab, type LoopAnchorMode } from './planner/PlannerLoopTab';
import { PlannerProfileTab } from './planner/PlannerProfileTab';
import { PlannerGearTab } from './planner/PlannerGearTab';
import {
  defaultPermissionsForRole,
  MEMBER_COLORS,
  PlannerGroupTab,
  type PlannerClubContext,
  type PlannerClubPermissions,
  type PlannerFollowerCandidate,
  type PlannerGroupMember,
} from './planner/PlannerGroupTab';
import { PlannerLibraryTab } from './planner/PlannerLibraryTab';
import type { PlannerSocialAction } from './planner/PlannerSocialBridge';

const PlannerSocialBridge = dynamic(
  () => import('./planner/PlannerSocialBridge').then((m) => ({ default: m.PlannerSocialBridge })),
  { ssr: false },
);

type PlannerDetent = 'peek' | 'mid' | 'full';
type PlannerTabId = 'trace' | 'loop' | 'profile' | 'gear' | 'group' | 'library';

interface EditorSnapshot {
  sport: RouteSport;
  points: RouteRevisionPoint[];
  sections: RouteSection[];
  options: RouteRoutingOptions;
  shapeMode: RouteShapeMode;
}

export interface ExplorerRoutePlannerHudProps {
  /** Nearby POIs currently loaded in Explorer for 1-tap waypoint insertion. */
  nearbyPois?: ExplorerMapPin[];
  /** Current map center `[lng, lat]` used as default anchor for auto-loop generation. */
  mapCenter: [number, number];
  /** User's GPS coords `[lng, lat]` if known. */
  userCoords?: [number, number] | null;
  /** Called when the user closes the planner HUD to return to Explore mode. */
  onClose: () => void;
  /** Called when the user launches the drafted route into Pre-Flight / GPS guidance. */
  onLaunchGuidance: (draft: RouteDraft, title: string) => void;
  /** Called to fly camera to a newly selected/generated point. */
  onFocusCoords?: (coords: [number, number], zoom?: number) => void;
}

const PLANNER_TABS: ReadonlyArray<{ id: PlannerTabId; label: string; icon: React.ReactNode }> = [
  { id: 'trace', label: 'Tracer', icon: <Route size={18} aria-hidden="true" /> },
  { id: 'loop', label: 'Boucle', icon: <Sparkles size={18} aria-hidden="true" /> },
  { id: 'profile', label: 'Profil', icon: <Mountain size={18} aria-hidden="true" /> },
  { id: 'gear', label: 'Matériel', icon: <Backpack size={18} aria-hidden="true" /> },
  { id: 'group', label: 'Groupe', icon: <Users size={18} aria-hidden="true" /> },
  { id: 'library', label: 'Parcours', icon: <Bookmark size={18} aria-hidden="true" /> },
];

const SUB_LENSES: Record<
  PlannerTabId,
  ReadonlyArray<{ id: string; label: string; icon: React.ReactNode }>
> = {
  trace: [
    { id: 'quick', label: 'Vue rapide', icon: <MapPin size={14} aria-hidden="true" /> },
    { id: 'details', label: 'Étapes & tronçons détaillés', icon: <ListTree size={14} aria-hidden="true" /> },
  ],
  loop: [
    { id: 'compass', label: 'Compas & distance', icon: <Compass size={14} aria-hidden="true" /> },
    { id: 'options', label: 'Paramètres de boucle', icon: <SlidersHorizontal size={14} aria-hidden="true" /> },
  ],
  profile: [
    { id: 'relief', label: 'Relief interactif', icon: <Mountain size={14} aria-hidden="true" /> },
    { id: 'metrics', label: 'Métriques réelles', icon: <Activity size={14} aria-hidden="true" /> },
    { id: 'routing', label: 'Routage & allure', icon: <SlidersHorizontal size={14} aria-hidden="true" /> },
  ],
  gear: [
    { id: 'kit', label: 'Mes kits & génération', icon: <Backpack size={14} aria-hidden="true" /> },
    { id: 'inventory', label: 'Lignée & sauvegardes', icon: <ListChecks size={14} aria-hidden="true" /> },
  ],
  group: [
    { id: 'members', label: 'Membres & temps réel', icon: <Users size={14} aria-hidden="true" /> },
    { id: 'club', label: 'Sortie & rôles Club', icon: <Shield size={14} aria-hidden="true" /> },
  ],
  library: [
    { id: 'saved', label: 'Mes parcours', icon: <Bookmark size={14} aria-hidden="true" /> },
    { id: 'share', label: 'Partager & exporter', icon: <Share2 size={14} aria-hidden="true" /> },
  ],
};

function nextPlannerDetent(current: PlannerDetent): PlannerDetent {
  if (current === 'peek') return 'mid';
  if (current === 'mid') return 'full';
  return 'peek';
}

function resolvePlannerDragDetent(
  current: PlannerDetent,
  deltaY: number,
  velocityY: number,
): PlannerDetent {
  const pulledUp = deltaY < -36 || velocityY < -0.4;
  const pulledDown = deltaY > 36 || velocityY > 0.4;
  if (pulledUp) {
    if (current === 'peek') return deltaY < -190 ? 'full' : 'mid';
    return 'full';
  }
  if (pulledDown) {
    if (current === 'full') return deltaY > 210 ? 'peek' : 'mid';
    return 'peek';
  }
  return current;
}

function formatDuration(minutes: number | null): string {
  if (minutes == null || !Number.isFinite(minutes) || minutes <= 0) return '0 min';
  const rounded = Math.round(minutes);
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h === 0) return `${m} min`;
  return `${h}h${String(m).padStart(2, '0')}`;
}

/**
 * Studio Itinéraire v2 — Apple Liquid Glass (Bible Design LKDV).
 * 6 volets CapsuleTabs en haut (Tracer · Boucle · Profil · Matériel · Groupe · Parcours) +
 * sous-volets icônes + bouton Filtres (Activité & Repères proches) ancrés en bas à droite.
 */
export function ExplorerRoutePlannerHud({
  nearbyPois = [],
  mapCenter,
  userCoords = null,
  onLaunchGuidance,
  onFocusCoords,
}: ExplorerRoutePlannerHudProps) {
  const storeDraft = useExplorerStore((s) => s.plannerDraft ?? null);
  const storeTitle = useExplorerStore((s) => s.plannerTitle ?? '');
  const storeLibraryId = useExplorerStore((s) => s.plannerLibraryId ?? null);
  const storeMapPick = useExplorerStore((s) => s.plannerMapPick ?? true);
  const storeLineHidden = useExplorerStore((s) => s.plannerLineHidden ?? false);
  const storeRoutingOptions = useExplorerStore((s) => s.plannerRoutingOptions);
  const storeSavedPlaces = useExplorerStore((s) => s.savedPlaces);

  // Masque strictement la barre de navigation du bas tant que l'éditeur d'itinéraire est actif
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.classList.add('lkdv-dialog-open');
    document.documentElement.dataset.explorerSheetOpen = 'true';
    window.dispatchEvent(new CustomEvent('lkdv-toggle-bottom-bar', { detail: { hide: true } }));
    return () => {
      document.body.classList.remove('lkdv-dialog-open');
      delete document.documentElement.dataset.explorerSheetOpen;
      window.dispatchEvent(new CustomEvent('lkdv-toggle-bottom-bar', { detail: { hide: false } }));
    };
  }, []);

  const [detent, setDetent] = useState<PlannerDetent>(() =>
    storeLibraryId === '__open__' ? 'mid' : 'peek',
  );
  const [activeTab, setActiveTab] = useState<PlannerTabId>(() =>
    storeLibraryId === '__open__' ? 'library' : 'trace',
  );
  const [subLensByTab, setSubLensByTab] = useState<Record<PlannerTabId, number>>({
    trace: 0,
    loop: 0,
    profile: 0,
    gear: 0,
    group: 0,
    library: 0,
  });
  const [filterOpen, setFilterOpen] = useState(false);

  const [title, setTitle] = useState<string>(() => storeTitle.trim() || 'Nouvel itinéraire');
  const [libraryId, setLibraryId] = useState<string | null>(() =>
    storeLibraryId === '__open__' ? null : storeLibraryId,
  );
  const [sport, setSport] = useState<RouteSport>(() => storeDraft?.sport ?? 'marche');
  const [points, setPoints] = useState<RouteRevisionPoint[]>(() =>
    storeDraft?.points?.length ? storeDraft.points : [],
  );
  const [sections, setSections] = useState<RouteSection[]>(() => storeDraft?.sections ?? []);
  const [geometry, setGeometry] = useState<RouteGeometry | null>(
    () => storeDraft?.geometry ?? null,
  );
  const [distanceKm, setDistanceKm] = useState<number | null>(() => storeDraft?.distanceKm ?? null);
  const [durationMin, setDurationMin] = useState<number | null>(
    () => storeDraft?.durationMin ?? null,
  );
  const [provider, setProvider] = useState<string | null>(() => storeDraft?.provider ?? null);
  const [options, setOptions] = useState<RouteRoutingOptions>(() => storeRoutingOptions ?? {});
  const [shapeMode, setShapeMode] = useState<RouteShapeMode>('one_way');
  const [insertMode, setInsertMode] = useState<WaypointInsertMode>('append');
  const [speedKmH, setSpeedKmH] = useState<number>(() =>
    defaultSpeedKmHForSport(storeDraft?.sport ?? 'marche', false),
  );
  const [history, setHistory] = useState<EditorSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<EditorSnapshot[]>([]);
  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState<GeocodeSuggestion[]>([]);
  const [searchingPlace, setSearchingPlace] = useState(false);
  const [routingBusy, setRoutingBusy] = useState(false);
  const [routingError, setRoutingError] = useState<string | null>(null);
  const [libraryItems, setLibraryItems] = useState<SavedRouteItem[]>(() => loadSavedRoutes());

  // Fusionne les parcours sauvegardés du Studio (localStorage) + les parcours enregistrés d'Explorer (savedPlaces kind='route')
  const mergedLibraryItems = useMemo<SavedRouteItem[]>(() => {
    const seenIds = new Set(libraryItems.map((it) => it.id));
    const seenNames = new Set(libraryItems.map((it) => it.name.trim().toLowerCase()));
    const fromExplorer: SavedRouteItem[] = [];
    for (const sp of storeSavedPlaces ?? []) {
      if (sp.kind !== 'route') continue;
      const cleanName = sp.name.trim();
      if (!cleanName || seenIds.has(sp.id) || seenNames.has(cleanName.toLowerCase())) continue;
      seenIds.add(sp.id);
      seenNames.add(cleanName.toLowerCase());
      const sub = (sp.subtype ?? '').toLowerCase();
      const inferredSport: RouteSport =
        sub.includes('vtt') || sub.includes('mtb')
          ? 'vtt'
          : sub.includes('velo') || sub.includes('cycl') || sub.includes('bike')
            ? 'velo'
            : sub.includes('trail') || sub.includes('run')
              ? 'trail'
              : sub.includes('ski')
                ? 'ski_rando'
                : sub.includes('kayak') || sub.includes('cano')
                  ? 'kayak'
                  : 'marche';
      const startPt: RouteRevisionPoint = {
        id: `${sp.id}-start`,
        lat: sp.lat,
        lon: sp.lng,
        name: sp.areaLabel?.trim() || cleanName,
      };
      fromExplorer.push({
        id: sp.id,
        name: cleanName,
        description: sp.areaLabel ?? null,
        sourceType: 'copied',
        sourceId: sp.id,
        draft: createRouteDraft({
          sport: inferredSport,
          points: [startPt],
          geometry: null,
          distanceKm: null,
          durationMin: null,
          provider: 'manual',
        }),
        createdAt: sp.savedAt,
        updatedAt: sp.savedAt,
      });
    }
    return [...libraryItems, ...fromExplorer];
  }, [libraryItems, storeSavedPlaces]);
  const [loopKm, setLoopKm] = useState<number>(10);
  const [loopBearing, setLoopBearing] = useState<number>(45);
  const [loopAnchor, setLoopAnchor] = useState<LoopAnchorMode>('auto');
  const [loopBusy, setLoopBusy] = useState(false);
  const [elevationStats, setElevationStats] = useState<ElevationProfileStats | null>(null);
  const [elevationLoading, setElevationLoading] = useState(false);
  const [socialAction, setSocialAction] = useState<PlannerSocialAction | null>(null);

  // Matériel (sac & poids réels)
  const [activeKitId, setActiveKitId] = useState<string | null>(null);
  const [packWeightKg, setPackWeightKg] = useState<number>(6.0);

  // Groupe collaboratif temps réel & contexte Club
  const [groupMembers, setGroupMembers] = useState<PlannerGroupMember[]>([]);
  const [selectedClub, setSelectedClub] = useState<PlannerClubContext | null>(null);
  const [clubPermissions, setClubPermissions] = useState<PlannerClubPermissions>(() =>
    defaultPermissionsForRole(null),
  );
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [recentEdits, setRecentEdits] = useState<
    Array<{ id: string; actorName: string; color: string; summary: string; at: string }>
  >([]);
  const [lastEditorByPointId, setLastEditorByPointId] = useState<
    Record<string, { name: string; color: string }>
  >({});

  const collabChannelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null);
  const eleCacheRef = useRef<Map<string, ElevationProfileStats>>(new Map());
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);

  // Sync mobile bottom nav visibility (visible in peek, hidden in mid & full)
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const hideBar = detent !== 'peek';
    if (hideBar) {
      document.documentElement.dataset.explorerSheetOpen = 'true';
      document.documentElement.setAttribute('data-explorer-hide-bottom-bar', '1');
      window.dispatchEvent(new CustomEvent('lkdv-toggle-bottom-bar', { detail: { hide: true } }));
    } else {
      delete document.documentElement.dataset.explorerSheetOpen;
      document.documentElement.removeAttribute('data-explorer-hide-bottom-bar');
      window.dispatchEvent(new CustomEvent('lkdv-toggle-bottom-bar', { detail: { hide: false } }));
    }
    return () => {
      delete document.documentElement.dataset.explorerSheetOpen;
      document.documentElement.removeAttribute('data-explorer-hide-bottom-bar');
      window.dispatchEvent(new CustomEvent('lkdv-toggle-bottom-bar', { detail: { hide: false } }));
    };
  }, [detent]);

  // Reset scroll to top & close filter popover on tab/sub-lens switch
  useEffect(() => {
    if (bodyScrollRef.current) bodyScrollRef.current.scrollTop = 0;
    setFilterOpen(false);
  }, [activeTab, subLensByTab]);

  // Supabase Realtime Broadcast + Presence channel when group members are invited
  useEffect(() => {
    if (groupMembers.length === 0 || !clubPermissions.allowRealtimeEdit) {
      setRealtimeConnected(false);
      return;
    }
    const supabase = createClient();
    const channelName = `lkdv:planner-collab:${libraryId ?? 'draft'}`;
    const channel = supabase.channel(channelName, {
      config: { broadcast: { self: false }, presence: { key: 'host' } },
    });

    channel
      .on('broadcast', { event: 'route_patch' }, ({ payload }) => {
        const data = payload as {
          actorName?: string;
          color?: string;
          summary?: string;
          points?: RouteRevisionPoint[];
          changedPointId?: string;
        };
        if (Array.isArray(data.points)) {
          setPoints(data.points);
        }
        if (data.actorName) {
          const color = data.color || MEMBER_COLORS[0];
          const nowLabel = new Date().toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
          });
          setRecentEdits((prev) => [
            {
              id: `${Date.now()}-${Math.random()}`,
              actorName: data.actorName!,
              color,
              summary: data.summary || 'Tracé mis à jour',
              at: nowLabel,
            },
            ...prev.slice(0, 7),
          ]);
          if (data.changedPointId) {
            setLastEditorByPointId((prev) => ({
              ...prev,
              [data.changedPointId!]: { name: data.actorName!, color },
            }));
          }
          useExplorerStore.getState().showToast({
            title: `${data.actorName} a modifié l’itinéraire`,
            sub: data.summary,
            tone: 'good',
          });
        }
      })
      .on('presence', { event: 'sync' }, () => {
        const presenceState = channel.presenceState();
        const onlineIds = new Set(Object.keys(presenceState));
        setGroupMembers((prev) =>
          prev.map((m) => ({ ...m, online: onlineIds.has(m.id) })),
        );
      })
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED');
      });

    collabChannelRef.current = channel;
    return () => {
      collabChannelRef.current = null;
      setRealtimeConnected(false);
      void supabase.removeChannel(channel);
    };
  }, [clubPermissions.allowRealtimeEdit, groupMembers.length, libraryId]);

  const broadcastCollabEdit = useCallback(
    (nextPoints: RouteRevisionPoint[], summary: string, changedPointId?: string) => {
      if (!collabChannelRef.current || !clubPermissions.allowRealtimeEdit) return;
      void collabChannelRef.current.send({
        type: 'broadcast',
        event: 'route_patch',
        payload: {
          actorName: 'Vous',
          color: MEMBER_COLORS[0],
          summary,
          points: nextPoints,
          changedPointId,
        },
      });
    },
    [clubPermissions.allowRealtimeEdit],
  );

  // Grabber pointer drag state
  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    lastY: number;
    lastT: number;
    velocityY: number;
    moved: boolean;
  } | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  const handleGrabberPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      lastY: e.clientY,
      lastT: performance.now(),
      velocityY: 0,
      moved: false,
    };
  }, []);

  const handleGrabberPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const now = performance.now();
    const dt = Math.max(1, now - drag.lastT);
    const dy = e.clientY - drag.lastY;
    drag.velocityY = dy / dt;
    drag.lastY = e.clientY;
    drag.lastT = now;
    const totalDelta = e.clientY - drag.startY;
    if (Math.abs(totalDelta) > 6) drag.moved = true;
    setDragOffsetY(Math.max(-90, Math.min(90, totalDelta * 0.45)));
  }, []);

  const handleGrabberPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      dragRef.current = null;
      setDragOffsetY(0);
      if (!drag.moved) {
        haptic('tab');
        setDetent((cur) => nextPlannerDetent(cur));
        return;
      }
      const totalDelta = e.clientY - drag.startY;
      const next = resolvePlannerDragDetent(detent, totalDelta, drag.velocityY);
      if (next !== detent) haptic('tab');
      setDetent(next);
    },
    [detent],
  );

  const pushHistory = useCallback(() => {
    setHistory((prev) => [
      ...prev.slice(-19),
      { sport, points, sections, options, shapeMode },
    ]);
    setRedoStack([]);
  }, [options, points, sections, shapeMode, sport]);

  const computeRoute = useCallback(
    async (
      nextPoints: RouteRevisionPoint[],
      nextSport: RouteSport,
      nextOptions: RouteRoutingOptions,
      nextSections: RouteSection[] = sections,
    ) => {
      if (nextPoints.length < 2) {
        setGeometry(nextPoints.length === 1 ? lineStringFromPoints(nextPoints) : null);
        setDistanceKm(null);
        setDurationMin(null);
        setRoutingError(null);
        return;
      }
      setRoutingBusy(true);
      setRoutingError(null);
      try {
        const manualIndexes = new Set(
          nextSections.filter((s) => s.mode === 'manual').map((s) => s.fromIndex),
        );
        const computedSections: RouteSection[] = [];
        let lastProvider: string | null = null;

        let i = 0;
        while (i < nextPoints.length - 1) {
          if (manualIndexes.has(i)) {
            const existing = nextSections.find(
              (s) => s.mode === 'manual' && s.fromIndex === i,
            );
            computedSections.push(
              existing
                ? syncManualSectionsToPoints([existing], nextPoints)[0]
                : manualRouteSection(i, nextPoints[i], nextPoints[i + 1]),
            );
            i += 1;
            continue;
          }
          let end = i + 1;
          while (end < nextPoints.length - 1 && !manualIndexes.has(end)) {
            end += 1;
          }
          const slice = nextPoints.slice(i, end + 1);
          const params = new URLSearchParams({
            points: slice.map((p) => `${p.lon},${p.lat}`).join(';'),
            sport: nextSport,
          });
          if (nextOptions.ebike && ebikeSupportedForSport(nextSport)) params.set('ebike', '1');
          if (nextOptions.surfacePref && nextOptions.surfacePref !== 'balanced') {
            params.set('surfacePref', nextOptions.surfacePref);
          }
          if (nextOptions.avoidSteps) params.set('avoidSteps', '1');
          if (nextOptions.avoidFerries) params.set('avoidFerries', '1');

          const res = await fetch(`/api/route?${params.toString()}`);
          const payload = (await res.json().catch(() => null)) as {
            legs?: RouteLeg[];
            provider?: string;
            reason?: string;
          } | null;

          if (!res.ok || !payload?.legs?.length) {
            setRoutingError(
              payload?.reason === 'off_network'
                ? 'Zone hors sentier — passez ce tronçon en mode manuel dans les détails.'
                : 'Calcul indisponible sur ce tronçon (ligne directe affichée).',
            );
            setGeometry(lineStringFromPoints(nextPoints));
            return;
          }
          lastProvider = payload.provider ?? null;
          payload.legs.forEach((leg, legIdx) => {
            const fromIdx = i + legIdx;
            computedSections.push({
              id: `leg-${fromIdx + 1}`,
              mode: 'routed',
              fromIndex: fromIdx,
              toIndex: fromIdx + 1,
              geometry: lineStringFromLegs([leg]),
              distanceKm: leg.distanceKm,
              durationMin: leg.durationMin,
              provider: lastProvider,
            });
          });
          i = end;
        }

        const mergedGeom = routeSectionsCoverPoints(computedSections, nextPoints.length)
          ? lineStringFromSections(computedSections)
          : lineStringFromPoints(nextPoints);
        const totalDist = computedSections.reduce((sum, sec) => sum + sec.distanceKm, 0);
        const hasManual = computedSections.some((sec) => sec.mode === 'manual');
        const totals = hasManual
          ? null
          : routeTotals(
              computedSections.map((sec) => ({
                distanceKm: sec.distanceKm,
                durationMin: sec.durationMin ?? 0,
                geometry: sec.geometry.coordinates,
              })),
            );
        setSections(computedSections);
        setGeometry(mergedGeom);
        setDistanceKm(Number(totalDist.toFixed(2)));
        setDurationMin(totals ? Math.round(totals.durationMin) : null);
        setProvider(lastProvider);
      } catch {
        setRoutingError('Réseau indisponible pour le calcul d’itinéraire.');
      } finally {
        setRoutingBusy(false);
      }
    },
    [sections],
  );

  // Sync live draft back to ExplorerStore so MapStage renders line + numbered markers
  useEffect(() => {
    const geom =
      geometry ??
      (points.length >= 2
        ? lineStringFromPoints(points)
        : { type: 'LineString' as const, coordinates: [] });
    const draft: RouteDraft =
      points.length >= 2
        ? createRouteDraft({
            tripId: libraryId ?? 'explorer-planner',
            sport,
            points,
            geometry: geom,
            sections: routeSectionsCoverPoints(sections, points.length) ? sections : undefined,
            distanceKm,
            durationMin,
            provider,
            previous: useExplorerStore.getState().plannerDraft ?? null,
          })
        : {
            id: libraryId ?? 'explorer-planner',
            version: 1,
            sport,
            engine: 'lkdv-route-editor/2',
            savedAt: '',
            points,
            geometry: geom,
            sections: [],
            distanceKm: null,
            durationMin: null,
            provider: null,
            warnings: [],
          };
    useExplorerStore.getState().patch({ plannerDraft: draft, plannerTitle: title });
  }, [points, sections, geometry, sport, distanceKm, durationMin, provider, title, libraryId]);

  const activeCoords = useMemo<[number, number][]>(() => {
    if (geometry?.coordinates?.length && geometry.coordinates.length >= 2) {
      return geometry.coordinates;
    }
    if (points.length >= 2) {
      return points.map((p) => [p.lon, p.lat]);
    }
    return [];
  }, [geometry, points]);

  useEffect(() => {
    if (activeCoords.length < 2) {
      setElevationStats(null);
      setElevationLoading(false);
      return;
    }
    const sig = routeGeometrySignature(activeCoords);
    const cached = eleCacheRef.current.get(sig);
    if (cached) {
      setElevationStats(cached);
      setElevationLoading(false);
      return;
    }

    const controller = new AbortController();
    setElevationLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const samples = sampleRouteCoordinates(activeCoords, 48);
        if (samples.length < 2) {
          setElevationLoading(false);
          return;
        }
        const query = samples.map((s) => `${s.lon.toFixed(5)},${s.lat.toFixed(5)}`).join(';');
        const res = await fetch(`/api/elevation?points=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          setElevationLoading(false);
          return;
        }
        const payload = (await res.json()) as { status?: string; elevations?: number[] };
        if (payload.status === 'ok' && Array.isArray(payload.elevations)) {
          const stats = computeElevationStats(samples, payload.elevations);
          if (stats) {
            eleCacheRef.current.set(sig, stats);
            setElevationStats(stats);
          }
        }
      } catch {
        /* aborted or offline */
      } finally {
        setElevationLoading(false);
      }
    }, 380);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeCoords]);

  const poisAlongRoute = useMemo<RouteNearbyPoi[]>(
    () => findPoisAlongRoute(activeCoords, nearbyPois, 350, 8),
    [activeCoords, nearbyPois],
  );

  const physioMetrics = useMemo(() => {
    const dist = distanceKm ?? elevationStats?.totalDistKm ?? 0;
    if (dist <= 0) return null;
    return computeRoutePhysioMetrics({
      distanceKm: dist,
      gainM: elevationStats?.gainM ?? 0,
      sport,
      speedKmH,
      packWeightKg,
      ebike: Boolean(options.ebike),
    });
  }, [distanceKm, elevationStats, options.ebike, packWeightKg, speedKmH, sport]);

  const addWaypoint = useCallback(
    (lat: number, lon: number, meta?: Partial<RouteRevisionPoint>) => {
      if (points.length >= 12) {
        useExplorerStore.getState().showToast({
          title: 'Maximum 12 étapes atteintes',
          sub: 'Supprimez un point pour en ajouter un autre.',
          tone: 'warn',
        });
        return;
      }
      pushHistory();
      const nextPoints =
        insertMode === 'optimal' && points.length >= 2
          ? insertRoutePointOptimal(points, lat, lon, meta)
          : appendRoutePoint(points, lat, lon, meta);
      setPoints(nextPoints);
      const added = nextPoints[nextPoints.length - 1];
      broadcastCollabEdit(nextPoints, `Étape ajoutée (${meta?.name || nextPoints.length})`, added?.id);
      if (nextPoints.length >= 2) {
        void computeRoute(nextPoints, sport, options, []);
      }
    },
    [broadcastCollabEdit, computeRoute, insertMode, options, points, pushHistory, sport],
  );

  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<{ lat?: number; lon?: number }>).detail;
      if (detail && Number.isFinite(detail.lat) && Number.isFinite(detail.lon)) {
        haptic('pin');
        setDetent((cur) => (cur !== 'peek' ? 'peek' : cur));
        addWaypoint(detail.lat!, detail.lon!);
      }
    };
    window.addEventListener('lkdv:planner-map-pick', handler);
    return () => window.removeEventListener('lkdv:planner-map-pick', handler);
  }, [addWaypoint]);

  const searchAbortRef = useRef<AbortController | null>(null);

  const runGeocodeSearch = useCallback(async (rawQuery: string) => {
    const q = rawQuery.trim();
    searchAbortRef.current?.abort();
    if (q.length < 2) {
      setPlaceResults([]);
      setSearchingPlace(false);
      return;
    }
    const ctrl = new AbortController();
    searchAbortRef.current = ctrl;
    setSearchingPlace(true);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`, {
        signal: ctrl.signal,
      });
      if (ctrl.signal.aborted) return;
      if (!res.ok) {
        setPlaceResults([]);
        return;
      }
      const json = (await res.json()) as {
        matches?: Array<{
          id?: string;
          label?: string;
          name?: string;
          context?: string | null;
          country?: string | null;
          lat: number;
          lon: number;
        }>;
      };
      if (ctrl.signal.aborted) return;
      const seen = new Set<string>();
      const deduped: GeocodeSuggestion[] = [];
      for (const m of json.matches ?? []) {
        if (!Number.isFinite(m.lat) || !Number.isFinite(m.lon)) continue;
        const key = `${(m.name ?? m.label ?? '').toLowerCase()}|${m.lat.toFixed(3)},${m.lon.toFixed(3)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const subtitleParts = [m.context, m.country].filter(
          (part): part is string => Boolean(part && part.trim()),
        );
        deduped.push({
          label: m.name ?? m.label ?? `${m.lat.toFixed(3)}, ${m.lon.toFixed(3)}`,
          subtitle: subtitleParts.length > 0 ? subtitleParts.join(', ') : undefined,
          lat: m.lat,
          lon: m.lon,
        });
        if (deduped.length >= 6) break;
      }
      setPlaceResults(deduped);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setPlaceResults([]);
    } finally {
      if (!ctrl.signal.aborted) {
        setSearchingPlace(false);
      }
    }
  }, []);

  // Autocomplétion temps réel dès 2 caractères saisis
  useEffect(() => {
    const q = placeQuery.trim();
    if (q.length < 2) {
      searchAbortRef.current?.abort();
      setPlaceResults([]);
      setSearchingPlace(false);
      return;
    }
    const timer = window.setTimeout(() => {
      void runGeocodeSearch(q);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [placeQuery, runGeocodeSearch]);

  const handleSearchPlace = useCallback(async () => {
    await runGeocodeSearch(placeQuery);
  }, [placeQuery, runGeocodeSearch]);

  const handleGenerateLoop = useCallback(async () => {
    haptic('activity-start');
    const anchor =
      loopAnchor === 'start' && points[0]
        ? { lat: points[0].lat, lon: points[0].lon }
        : loopAnchor === 'gps' && userCoords
          ? { lat: userCoords[1], lon: userCoords[0] }
          : loopAnchor === 'map'
            ? { lat: mapCenter[1], lon: mapCenter[0] }
            : points[0]
              ? { lat: points[0].lat, lon: points[0].lon }
              : userCoords
                ? { lat: userCoords[1], lon: userCoords[0] }
                : { lat: mapCenter[1], lon: mapCenter[0] };

    setLoopBusy(true);
    setRoutingError(null);
    try {
      const res = await fetch('/api/explorer/v2/routes/loop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: anchor.lat,
          lng: anchor.lon,
          sport,
          targetDistanceKm: loopKm,
          bearingDeg: loopBearing,
          ebike: options.ebike,
          surfacePref: options.surfacePref,
          avoidSteps: options.avoidSteps,
          avoidFerries: options.avoidFerries,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        status?: string;
        geometry?: RouteGeometry;
        waypoints?: Array<{ lat: number; lon: number; name?: string }>;
        actualDistanceKm?: number;
        durationMin?: number;
        provider?: string;
      } | null;
      if (!res.ok || !json || json.status !== 'ready' || !json.geometry) {
        setRoutingError('Aucune boucle routable trouvée ici — déplacez la carte ou réduisez la distance.');
        return;
      }
      pushHistory();
      const nextPoints = normalizeRoutePoints(json.waypoints ?? []);
      setPoints(nextPoints);
      setGeometry(json.geometry);
      setShapeMode('loop');
      setDistanceKm(json.actualDistanceKm ?? null);
      setDurationMin(json.durationMin ?? null);
      setProvider(json.provider ?? null);
      setSections([]);
      broadcastCollabEdit(nextPoints, `Boucle ${loopKm} km générée`);
      onFocusCoords?.([anchor.lon, anchor.lat], 12.5);
      useExplorerStore.getState().showToast({
        title: `Boucle ${json.actualDistanceKm ? json.actualDistanceKm.toFixed(1) : loopKm} km générée`,
        sub: SPORT_META[sport].label,
        tone: 'good',
      });
    } catch {
      setRoutingError('Impossible de générer la boucle pour le moment.');
    } finally {
      setLoopBusy(false);
    }
  }, [broadcastCollabEdit, loopAnchor, loopBearing, loopKm, mapCenter, onFocusCoords, options, points, pushHistory, sport, userCoords]);

  const handleUndo = useCallback(() => {
    const prev = history[history.length - 1];
    if (!prev) return;
    haptic('tab');
    setRedoStack((r) => [...r, { sport, points, sections, options, shapeMode }]);
    setHistory((h) => h.slice(0, -1));
    setSport(prev.sport);
    setPoints(prev.points);
    setSections(prev.sections);
    setOptions(prev.options);
    setShapeMode(prev.shapeMode);
    if (prev.points.length >= 2) {
      void computeRoute(prev.points, prev.sport, prev.options, prev.sections);
    } else {
      setGeometry(prev.points.length === 1 ? lineStringFromPoints(prev.points) : null);
      setDistanceKm(null);
      setDurationMin(null);
    }
  }, [computeRoute, history, options, points, sections, shapeMode, sport]);

  const handleRedo = useCallback(() => {
    const next = redoStack[redoStack.length - 1];
    if (!next) return;
    haptic('tab');
    setHistory((h) => [...h, { sport, points, sections, options, shapeMode }]);
    setRedoStack((r) => r.slice(0, -1));
    setSport(next.sport);
    setPoints(next.points);
    setSections(next.sections);
    setOptions(next.options);
    setShapeMode(next.shapeMode);
    if (next.points.length >= 2) {
      void computeRoute(next.points, next.sport, next.options, next.sections);
    } else {
      setGeometry(next.points.length === 1 ? lineStringFromPoints(next.points) : null);
      setDistanceKm(null);
      setDurationMin(null);
    }
  }, [computeRoute, options, points, redoStack, sections, shapeMode, sport]);

  const handleClear = useCallback(() => {
    if (points.length === 0) return;
    haptic('tab');
    pushHistory();
    setPoints([]);
    setSections([]);
    setGeometry(null);
    setDistanceKm(null);
    setDurationMin(null);
    setElevationStats(null);
    setRoutingError(null);
    broadcastCollabEdit([], 'Tracé effacé');
  }, [broadcastCollabEdit, points.length, pushHistory]);

  const displayedDurationMin = physioMetrics?.naismithMin ?? durationMin;

  const loopEstimatedMin = useMemo(
    () => estimateDurationMinutesForSpeed(loopKm, speedKmH, 0, sport, Boolean(options.ebike)),
    [loopKm, options.ebike, speedKmH, sport],
  );

  const buildCurrentDraft = useCallback((): RouteDraft => {
    return createRouteDraft({
      tripId: libraryId ?? 'explorer-planner',
      sport,
      points,
      geometry: geometry ?? lineStringFromPoints(points),
      sections: routeSectionsCoverPoints(sections, points.length) ? sections : undefined,
      distanceKm,
      durationMin: displayedDurationMin,
      provider,
      previous: useExplorerStore.getState().plannerDraft ?? null,
    });
  }, [displayedDurationMin, distanceKm, geometry, libraryId, points, provider, sections, sport]);

  const handleSaveCurrent = useCallback(() => {
    if (points.length < 2) {
      useExplorerStore.getState().showToast({
        title: 'Ajoutez au moins 2 étapes',
        sub: 'Touchez la carte pour poser un départ et une arrivée.',
        tone: 'warn',
      });
      return;
    }
    haptic('activity-start');
    const draft = buildCurrentDraft();
    const nextList = saveRouteToLibrary({
      id: libraryId ?? undefined,
      name: title.trim() || 'Itinéraire personnel',
      sourceType: 'created',
      draft,
      routingOptions: options,
      shapeMode,
      speedKmH,
      lineHidden: storeLineHidden,
    });
    setLibraryItems(nextList);
    if (!libraryId && nextList[0]) setLibraryId(nextList[0].id);
    useExplorerStore.getState().showToast({
      title: 'Itinéraire enregistré',
      sub: 'Retrouvez-le dans Mes parcours.',
      tone: 'good',
    });
  }, [buildCurrentDraft, libraryId, options, points.length, shapeMode, speedKmH, storeLineHidden, title]);

  const handleExportGpx = useCallback(() => {
    if (points.length < 2) return;
    haptic('tab');
    const gpx = gpxFromRouteDraft(title, points, geometry ?? lineStringFromPoints(points));
    const blob = new Blob([gpx], { type: 'application/gpx+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'itineraire').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.gpx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    useExplorerStore.getState().showToast({ title: 'Fichier GPX téléchargé', tone: 'good' });
  }, [geometry, points, title]);

  const handleImportGpxFile = useCallback(
    async (file: File) => {
      try {
        const xmlText = await file.text();
        const parsed = parseGpxXml(xmlText);
        if (parsed.coordinates.length < 2) {
          useExplorerStore.getState().showToast({
            title: 'Fichier GPX invalide',
            sub: 'Aucune trace exploitable trouvée.',
            tone: 'warn',
          });
          return;
        }
        pushHistory();
        const sampled = sampleRouteCoordinates(parsed.coordinates, 10);
        const importedPoints = normalizeRoutePoints(
          sampled.map((s, idx) => ({
            lat: s.lat,
            lon: s.lon,
            name:
              idx === 0
                ? 'Départ GPX'
                : idx === sampled.length - 1
                  ? 'Arrivée GPX'
                  : `Point ${idx + 1}`,
          })),
        );
        const importedGeom: RouteGeometry = {
          type: 'LineString',
          coordinates: parsed.coordinates,
        };
        const totalKm = sampled[sampled.length - 1]?.distKm ?? null;
        setTitle(parsed.name || file.name.replace(/\.gpx$/i, ''));
        setPoints(importedPoints);
        setGeometry(importedGeom);
        setSections([]);
        setDistanceKm(totalKm != null ? Number(totalKm.toFixed(2)) : null);
        setDurationMin(null);
        setProvider('gpx');
        setActiveTab('profile');
        setSubLensByTab((prev) => ({ ...prev, profile: 0 }));
        const first = parsed.coordinates[0];
        if (first) onFocusCoords?.([first[0], first[1]], 12.5);
        useExplorerStore.getState().showToast({
          title: `GPX « ${parsed.name || file.name} » importé`,
          tone: 'good',
        });
      } catch {
        useExplorerStore.getState().showToast({ title: 'Lecture GPX impossible', tone: 'warn' });
      }
    },
    [onFocusCoords, pushHistory],
  );

  const handleLaunch = useCallback(() => {
    if (points.length < 2) return;
    haptic('activity-start');
    if (groupMembers.length > 0 && clubPermissions.syncToSortieMembers) {
      useExplorerStore.getState().showToast({
        title: `Départ en groupe (${groupMembers.length + 1} membres)`,
        sub: selectedClub ? `Club : ${selectedClub.name}` : 'Membres inclus dans la sortie',
        tone: 'good',
      });
    }
    onLaunchGuidance(buildCurrentDraft(), title.trim() || 'Mon itinéraire');
  }, [buildCurrentDraft, clubPermissions.syncToSortieMembers, groupMembers.length, onLaunchGuidance, points.length, selectedClub, title]);

  const handleLoadLibraryItem = useCallback(
    (item: SavedRouteItem) => {
      haptic('tab');
      pushHistory();
      setLibraryId(item.id);
      setTitle(item.name);
      setSport(item.draft.sport);
      setPoints(item.draft.points);
      setSections(item.draft.sections ?? []);
      setGeometry(item.draft.geometry);
      setDistanceKm(item.draft.distanceKm);
      setDurationMin(item.draft.durationMin);
      setProvider(item.draft.provider);
      setOptions(item.routingOptions ?? {});
      setShapeMode(item.shapeMode ?? 'one_way');
      setSpeedKmH(item.speedKmH ?? defaultSpeedKmHForSport(item.draft.sport, false));
      const firstPt = item.draft.points[0];
      if (firstPt) onFocusCoords?.([firstPt.lon, firstPt.lat], 12.5);
      useExplorerStore.getState().showToast({ title: `Parcours « ${item.name} » chargé`, tone: 'good' });
    },
    [onFocusCoords, pushHistory],
  );

  const routeShareSummary = useMemo(() => {
    const parts = [
      SPORT_META[sport].label,
      distanceKm != null ? `${distanceKm.toFixed(1)} km` : null,
      elevationStats ? `+${elevationStats.gainM} m D+` : null,
      displayedDurationMin ? formatDuration(displayedDurationMin) : null,
      groupMembers.length > 0 ? `${groupMembers.length + 1} participants` : null,
    ].filter(Boolean);
    return parts.join(' · ');
  }, [displayedDurationMin, distanceKm, elevationStats, groupMembers.length, sport]);

  const openSocialBridge = useCallback(
    (kind: 'post' | 'sortie' | 'share') => {
      if (points.length < 2) return;
      haptic('tab');
      const startPt = points[0];
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const permalink = `${origin}/explorer?lat=${startPt.lat.toFixed(4)}&lng=${startPt.lon.toFixed(4)}`;

      if (kind === 'share') {
        setSocialAction({
          kind: 'share',
          entityId: libraryId ?? 'explorer-planner',
          title: title.trim() || 'Mon itinéraire LKDV',
          subtitle: routeShareSummary,
          permalink,
        });
        return;
      }

      const prefill: Record<string, unknown> = {
        title: title.trim() || 'Mon itinéraire',
        caption: `${title.trim() || 'Itinéraire'} — ${routeShareSummary}`,
        description: `Itinéraire préparé dans le Studio Explorer : ${routeShareSummary}.`,
        locationName: startPt.name || undefined,
        lat: startPt.lat,
        lng: startPt.lon,
        distanceKm: distanceKm ?? undefined,
        elevationGainM: elevationStats?.gainM ?? undefined,
        packWeightKg,
        kitId: activeKitId ?? undefined,
        clubId: selectedClub?.id ?? undefined,
        invitedMemberIds: clubPermissions.syncToSortieMembers
          ? groupMembers.map((m) => m.id)
          : undefined,
      };
      setSocialAction({ kind, prefill });
    },
    [
      activeKitId,
      clubPermissions.syncToSortieMembers,
      distanceKm,
      elevationStats?.gainM,
      groupMembers,
      libraryId,
      packWeightKg,
      points,
      routeShareSummary,
      selectedClub?.id,
      title,
    ],
  );

  const handleSelectSport = useCallback(
    (s: RouteSport) => {
      haptic('tab');
      pushHistory();
      const nextOpts: RouteRoutingOptions = {
        ...options,
        ebike: ebikeSupportedForSport(s) ? options.ebike : false,
      };
      setSport(s);
      setOptions(nextOpts);
      setSpeedKmH(defaultSpeedKmHForSport(s, Boolean(nextOpts.ebike)));
      if (points.length >= 2) void computeRoute(points, s, nextOpts, sections);
    },
    [computeRoute, options, points, pushHistory, sections],
  );

  const handleToggleEbike = useCallback(() => {
    haptic('tab');
    pushHistory();
    const nextOpts = { ...options, ebike: !options.ebike };
    setOptions(nextOpts);
    setSpeedKmH(defaultSpeedKmHForSport(sport, Boolean(nextOpts.ebike)));
    if (points.length >= 2) void computeRoute(points, sport, nextOpts, sections);
  }, [computeRoute, options, points, pushHistory, sections, sport]);

  const capsuleItems = useMemo<CapsuleTabItem[]>(
    () =>
      PLANNER_TABS.map((t) => ({
        id: t.id,
        label: t.label,
        icon: t.icon,
        badge:
          t.id === 'library' && mergedLibraryItems.length > 0
            ? mergedLibraryItems.length
            : t.id === 'group' && groupMembers.length > 0
              ? groupMembers.length
              : undefined,
      })),
    [groupMembers.length, mergedLibraryItems.length],
  );

  const activeTabIndex = PLANNER_TABS.findIndex((t) => t.id === activeTab);
  const currentSubLenses = SUB_LENSES[activeTab];
  const activeSubIndex = subLensByTab[activeTab] ?? 0;
  const canLaunch = points.length >= 2 && !routingBusy;

  return (
    <>
      <motion.section
        className="xp20-planner-hud"
        data-testid="xp20-planner-hud"
        data-detent={detent}
        aria-label="Studio itinéraire sur la carte"
        initial={{ y: 96, opacity: 0 }}
        animate={{ y: dragOffsetY, opacity: 1 }}
        exit={{ y: 120, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.9 }}
      >
        {/* Encoche tactile centrale */}
        <div
          className="xp20-planner-grab"
          role="button"
          tabIndex={0}
          aria-label={
            detent === 'peek'
              ? 'Déployer le studio itinéraire'
              : detent === 'mid'
                ? 'Ouvrir en plein écran'
                : 'Réduire sur la carte'
          }
          onPointerDown={handleGrabberPointerDown}
          onPointerMove={handleGrabberPointerMove}
          onPointerUp={handleGrabberPointerUp}
          onPointerCancel={handleGrabberPointerUp}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setDetent((cur) => nextPlannerDetent(cur));
            }
          }}
        >
          <span aria-hidden="true" />
        </div>

        {/* Cockpit KPI épinglé */}
        <div className="xp20-rp-cockpit">
          <div className="xp20-rp-kpis">
            <div className="xp20-rp-kpi">
              <span className="xp20-rp-kpi-val">
                {routingBusy ? (
                  <Loader2 size={14} className="xp20-route-spin" aria-hidden="true" />
                ) : distanceKm != null ? (
                  `${distanceKm.toFixed(1)} km`
                ) : (
                  '0,0 km'
                )}
              </span>
              <span className="xp20-rp-kpi-lbl">Distance</span>
            </div>
            <span className="xp20-rp-kpi-sep" aria-hidden="true" />
            <div className="xp20-rp-kpi">
              <span className="xp20-rp-kpi-val">
                {elevationStats ? `+${elevationStats.gainM} m` : '—'}
              </span>
              <span className="xp20-rp-kpi-lbl">D+</span>
            </div>
            <span className="xp20-rp-kpi-sep" aria-hidden="true" />
            <div className="xp20-rp-kpi">
              <span className="xp20-rp-kpi-val">{formatDuration(displayedDurationMin)}</span>
              <span className="xp20-rp-kpi-lbl">Durée</span>
            </div>
          </div>

          <button
            type="button"
            className="xp20-rp-launch-btn xp20-tactile"
            data-testid="xp20-planner-launch-btn"
            disabled={!canLaunch}
            onClick={handleLaunch}
            aria-label="Lancer le guidage sur cet itinéraire"
          >
            <Play size={13} fill="currentColor" aria-hidden="true" />
            <span>{groupMembers.length > 0 ? `Lancer (${groupMembers.length + 1})` : 'Lancer'}</span>
          </button>
        </div>

        {/* Mode PEEK : mini-barre ultra-fine */}
        {detent === 'peek' ? (
          <div className="xp20-rp-peek-bar" role="toolbar" aria-label="Outils de tracé rapides">
            <button
              type="button"
              className={`xp20-rp-pill${storeMapPick ? ' is-active' : ''}`}
              aria-pressed={storeMapPick}
              onClick={() => {
                haptic('tab');
                useExplorerStore.getState().patch({ plannerMapPick: !storeMapPick });
              }}
            >
              <MapPin size={13} aria-hidden="true" />
              <span>{storeMapPick ? 'Toucher carte : ON' : 'Toucher carte'}</span>
            </button>

            <div className="xp20-rp-peek-icons">
              <button
                type="button"
                className="xp20-rp-ico-btn"
                disabled={history.length === 0}
                onClick={handleUndo}
                aria-label="Annuler le dernier point"
                title="Annuler"
              >
                <Undo2 size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="xp20-rp-ico-btn"
                disabled={redoStack.length === 0}
                onClick={handleRedo}
                aria-label="Rétablir"
                title="Rétablir"
              >
                <Redo2 size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="xp20-rp-ico-btn"
                disabled={points.length < 2}
                onClick={handleSaveCurrent}
                aria-label="Enregistrer cet itinéraire"
                title="Enregistrer"
              >
                <Save size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Mode MID / FULL : CapsuleTabs 6 volets en HAUT */}
            <div className="xp20-rp-topnav">
              <CapsuleTabs
                items={capsuleItems}
                value={activeTab}
                activeIndex={activeTabIndex >= 0 ? activeTabIndex : 0}
                onChange={(id) => {
                  if (
                    id === 'trace' ||
                    id === 'loop' ||
                    id === 'profile' ||
                    id === 'gear' ||
                    id === 'group' ||
                    id === 'library'
                  ) {
                    haptic('tab');
                    setActiveTab(id);
                  }
                }}
                onIndexChange={(idx) => {
                  const next = PLANNER_TABS[idx];
                  if (next) {
                    haptic('tab');
                    setActiveTab(next.id);
                  }
                }}
                ariaLabel="Volets du Studio itinéraire"
                className="xp20-rp-capsule lkdv-slot-selector lkdv-capsule"
              />
            </div>

            {routingError ? (
              <div className="xp20-rp-alert" role="alert">
                {routingError}
              </div>
            ) : null}

            {/* Contenu scrollable du volet actif */}
            <div ref={bodyScrollRef} className="xp20-rp-stage">
              {activeTab === 'trace' ? (
                <PlannerTraceTab
                  subLens={activeSubIndex === 1 ? 'details' : 'quick'}
                  title={title}
                  onTitleChange={setTitle}
                  sport={sport}
                  ebikeEnabled={Boolean(options.ebike)}
                  shapeMode={shapeMode}
                  onSelectShapeMode={(modeId) => {
                    haptic('tab');
                    pushHistory();
                    setShapeMode(modeId);
                    const nextPoints = applyRouteShapeMode(points, modeId);
                    setPoints(nextPoints);
                    broadcastCollabEdit(nextPoints, `Forme : ${modeId}`);
                    if (nextPoints.length >= 2) void computeRoute(nextPoints, sport, options, []);
                  }}
                  onReverse={() => {
                    haptic('tab');
                    pushHistory();
                    const rev = reverseRouteState(points, sections);
                    setPoints(rev.points);
                    setSections(rev.sections);
                    broadcastCollabEdit(rev.points, 'Sens inversé');
                    void computeRoute(rev.points, sport, options, rev.sections);
                  }}
                  insertMode={insertMode}
                  onToggleInsertMode={() => {
                    haptic('tab');
                    setInsertMode((m) => (m === 'append' ? 'optimal' : 'append'));
                  }}
                  points={points}
                  sections={sections}
                  placeQuery={placeQuery}
                  onPlaceQueryChange={setPlaceQuery}
                  placeResults={placeResults}
                  searchingPlace={searchingPlace}
                  onSearchPlace={() => void handleSearchPlace()}
                  onPickPlaceResult={(res) => {
                    haptic('pin');
                    addWaypoint(res.lat, res.lon, { name: res.label });
                    onFocusCoords?.([res.lon, res.lat], 13);
                    setPlaceResults([]);
                    setPlaceQuery('');
                  }}
                  onFocusPoint={(coords) => onFocusCoords?.(coords, 14)}
                  onReorderPoint={(fromIdx, toIdx) => {
                    haptic('tab');
                    pushHistory();
                    const next = reorderRoutePoint(points, fromIdx, toIdx);
                    setPoints(next);
                    broadcastCollabEdit(next, 'Ordre des étapes ajusté');
                    void computeRoute(next, sport, options, []);
                  }}
                  onRemovePoint={(idx) => {
                    haptic('tab');
                    pushHistory();
                    const nextPoints = removeRoutePoint(points, idx);
                    const nextSections = removePointFromSections(sections, idx);
                    setPoints(nextPoints);
                    setSections(nextSections);
                    broadcastCollabEdit(nextPoints, `Étape ${idx + 1} supprimée`);
                    void computeRoute(nextPoints, sport, options, nextSections);
                  }}
                  onUpdatePointMeta={(idx, patch) => {
                    setPoints((prev) => updateRoutePointMeta(prev, idx, patch));
                  }}
                  onToggleManualSection={(fromIdx) => {
                    haptic('tab');
                    pushHistory();
                    const nextSections = sections.slice();
                    const existingIdx = nextSections.findIndex((s) => s.fromIndex === fromIdx);
                    const isManual = existingIdx >= 0 && nextSections[existingIdx].mode === 'manual';
                    if (isManual) {
                      nextSections.splice(existingIdx, 1);
                    } else {
                      const manual = manualRouteSection(fromIdx, points[fromIdx], points[fromIdx + 1]);
                      if (existingIdx >= 0) nextSections[existingIdx] = manual;
                      else nextSections.push(manual);
                    }
                    setSections(nextSections);
                    void computeRoute(points, sport, options, nextSections);
                  }}
                  onRecalculate={() => void computeRoute(points, sport, options, sections)}
                  onClearAll={handleClear}
                  onOpenLoopTab={() => {
                    haptic('tab');
                    setActiveTab('loop');
                  }}
                  lastEditorByPointId={lastEditorByPointId}
                />
              ) : null}

              {activeTab === 'loop' ? (
                <PlannerLoopTab
                  subLens={activeSubIndex === 1 ? 'options' : 'compass'}
                  sport={sport}
                  loopKm={loopKm}
                  onLoopKmChange={setLoopKm}
                  loopBearing={loopBearing}
                  onLoopBearingChange={setLoopBearing}
                  loopBusy={loopBusy}
                  estimatedDurationLabel={formatDuration(loopEstimatedMin)}
                  anchorMode={loopAnchor}
                  onAnchorModeChange={setLoopAnchor}
                  hasUserCoords={Boolean(userCoords)}
                  hasStartPoint={points.length > 0}
                  options={options}
                  onSurfaceChange={(pref: SurfacePreference) => {
                    pushHistory();
                    const nextOpts = { ...options, surfacePref: pref };
                    setOptions(nextOpts);
                    if (points.length >= 2) void computeRoute(points, sport, nextOpts, sections);
                  }}
                  onToggleEbike={handleToggleEbike}
                  onGenerateLoop={() => void handleGenerateLoop()}
                />
              ) : null}

              {activeTab === 'profile' ? (
                <PlannerProfileTab
                  subLens={
                    activeSubIndex === 1 ? 'metrics' : activeSubIndex === 2 ? 'routing' : 'relief'
                  }
                  sport={sport}
                  hasRoute={points.length >= 2}
                  elevationStats={elevationStats}
                  physioMetrics={physioMetrics}
                  packWeightKg={packWeightKg}
                  elevationLoading={elevationLoading}
                  poisAlongRoute={poisAlongRoute}
                  onInsertRoutePoi={(poi) => {
                    haptic('pin');
                    addWaypoint(poi.lat, poi.lon, { name: poi.name, poiId: poi.id });
                    onFocusCoords?.([poi.lon, poi.lat], 13.5);
                  }}
                  onFocusCoords={onFocusCoords}
                  options={options}
                  onSurfaceChange={(pref) => {
                    pushHistory();
                    const nextOpts = { ...options, surfacePref: pref };
                    setOptions(nextOpts);
                    if (points.length >= 2) void computeRoute(points, sport, nextOpts, sections);
                  }}
                  onToggleAvoidSteps={() => {
                    haptic('tab');
                    pushHistory();
                    const nextOpts = { ...options, avoidSteps: !options.avoidSteps };
                    setOptions(nextOpts);
                    if (points.length >= 2) void computeRoute(points, sport, nextOpts, sections);
                  }}
                  onToggleAvoidFerries={() => {
                    haptic('tab');
                    pushHistory();
                    const nextOpts = { ...options, avoidFerries: !options.avoidFerries };
                    setOptions(nextOpts);
                    if (points.length >= 2) void computeRoute(points, sport, nextOpts, sections);
                  }}
                  onToggleEbike={handleToggleEbike}
                  speedKmH={speedKmH}
                  onSpeedChange={setSpeedKmH}
                  provider={provider}
                />
              ) : null}

              {activeTab === 'gear' ? (
                <PlannerGearTab
                  subLens={activeSubIndex === 1 ? 'inventory' : 'kit'}
                  activeKitId={activeKitId}
                  packWeightKg={packWeightKg}
                  physioMetrics={physioMetrics}
                  routeTitle={title}
                  sport={sport}
                  distanceKm={distanceKm}
                  elevationGainM={elevationStats?.gainM ?? null}
                  durationMin={displayedDurationMin}
                  onSelectKit={(kitId, weightKg) => {
                    setActiveKitId(kitId);
                    setPackWeightKg(weightKg);
                  }}
                  onPackWeightChange={setPackWeightKg}
                />
              ) : null}

              {activeTab === 'group' ? (
                <PlannerGroupTab
                  subLens={activeSubIndex === 1 ? 'club' : 'members'}
                  members={groupMembers}
                  onInviteMember={(candidate: PlannerFollowerCandidate) => {
                    setGroupMembers((prev) => {
                      if (prev.some((m) => m.id === candidate.id)) return prev;
                      const color = MEMBER_COLORS[prev.length % MEMBER_COLORS.length];
                      return [
                        ...prev,
                        {
                          ...candidate,
                          color,
                          online: false,
                          canEdit: clubPermissions.allowRealtimeEdit,
                        },
                      ];
                    });
                    useExplorerStore.getState().showToast({
                      title: `${candidate.name} ajouté au groupe`,
                      sub: 'Édition temps réel distincte activée.',
                      tone: 'good',
                    });
                  }}
                  onRemoveMember={(id) => {
                    haptic('tab');
                    setGroupMembers((prev) => prev.filter((m) => m.id !== id));
                  }}
                  onToggleMemberEdit={(id) => {
                    haptic('tab');
                    setGroupMembers((prev) =>
                      prev.map((m) => (m.id === id ? { ...m, canEdit: !m.canEdit } : m)),
                    );
                  }}
                  realtimeConnected={realtimeConnected}
                  recentEdits={recentEdits}
                  selectedClub={selectedClub}
                  onSelectClub={(club) => {
                    setSelectedClub(club);
                    setClubPermissions(defaultPermissionsForRole(club?.role ?? null));
                  }}
                  clubPermissions={clubPermissions}
                  onChangeClubPermissions={setClubPermissions}
                />
              ) : null}

              {activeTab === 'library' ? (
                <PlannerLibraryTab
                  subLens={activeSubIndex === 1 ? 'share' : 'saved'}
                  libraryItems={mergedLibraryItems}
                  activeLibraryId={libraryId}
                  hasValidRoute={points.length >= 2}
                  lineHidden={storeLineHidden}
                  onLoadItem={handleLoadLibraryItem}
                  onDeleteItem={(id) => {
                    haptic('tab');
                    setLibraryItems(deleteSavedRoute(id));
                    const savedMatch = (storeSavedPlaces ?? []).find((sp) => sp.id === id);
                    if (savedMatch) {
                      useExplorerStore.getState().toggleSavedPlace(savedMatch);
                    }
                    if (libraryId === id) setLibraryId(null);
                  }}
                  onSaveCurrent={handleSaveCurrent}
                  onExportGpx={handleExportGpx}
                  onImportGpxFile={(file) => void handleImportGpxFile(file)}
                  onToggleLineHidden={() => {
                    haptic('tab');
                    useExplorerStore.getState().patch({ plannerLineHidden: !storeLineHidden });
                  }}
                  onOpenPublishPost={() => openSocialBridge('post')}
                  onOpenPlanSortie={() => openSocialBridge('sortie')}
                  onOpenShareDiscussion={() => openSocialBridge('share')}
                />
              ) : null}
            </div>

            {/* Popover Filtres (Activité de routage + Repères proches) ancré au-dessus du bas-droite */}
            {filterOpen ? (
              <div
                className="xp20-rp-filter-popover"
                role="dialog"
                aria-label="Filtres activité et repères proches"
              >
                <div className="xp20-rp-card-head">
                  <span className="xp20-rp-eyebrow">Activité de routage</span>
                  <button
                    type="button"
                    className="xp20-rp-mini-ico"
                    onClick={() => setFilterOpen(false)}
                    aria-label="Fermer les filtres"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </div>
                <div className="xp20-rp-chip-row" role="radiogroup" aria-label="Activité de routage">
                  {ROUTE_SPORTS.map((s) => {
                    const active = sport === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`xp20-rp-pill is-sm${active ? ' is-active' : ''}`}
                        onClick={() => handleSelectSport(s)}
                      >
                        {s === 'marche' ? (
                          <Footprints size={13} aria-hidden="true" />
                        ) : s === 'enduro' ? (
                          <Mountain size={13} aria-hidden="true" />
                        ) : (
                          <Bike size={13} aria-hidden="true" />
                        )}
                        <span>{SPORT_META[s].short}</span>
                      </button>
                    );
                  })}
                  {ebikeSupportedForSport(sport) ? (
                    <button
                      type="button"
                      className={`xp20-rp-pill is-sm${options.ebike ? ' is-active' : ''}`}
                      aria-pressed={Boolean(options.ebike)}
                      onClick={handleToggleEbike}
                    >
                      <Zap size={13} aria-hidden="true" />
                      <span>VAE</span>
                    </button>
                  ) : null}
                </div>

                {nearbyPois.length > 0 ? (
                  <>
                    <span className="xp20-rp-eyebrow">Repères proches à insérer</span>
                    <div className="xp20-rp-chip-row" aria-label="Repères proches à insérer">
                      {nearbyPois.slice(0, 8).map((poi) => (
                        <button
                          key={`rp-flt-poi-${poi.id}`}
                          type="button"
                          className="xp20-rp-pill is-sm is-soft"
                          onClick={() => {
                            haptic('pin');
                            addWaypoint(poi.lat, poi.lon, {
                              name: poi.name,
                              semanticKind:
                                poi.kind === 'water' ||
                                poi.kind === 'refuge' ||
                                poi.kind === 'bivouac' ||
                                poi.kind === 'summit' ||
                                poi.kind === 'viewpoint' ||
                                poi.kind === 'access'
                                  ? poi.kind
                                  : 'waypoint',
                              poiId: String(poi.id),
                            });
                            setFilterOpen(false);
                          }}
                        >
                          <Plus size={11} aria-hidden="true" />
                          <span>{poi.name}</span>
                        </button>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
            ) : null}

            {/* Sous-volets icônes pures + Bouton Filtre ancrés en BAS À DROITE (SlotShell grammar) */}
            <div className="xp20-rp-sublenses-wrap">
              <div
                className="xp20-rp-sublenses"
                role="tablist"
                aria-label="Sous-volets du Studio"
              >
                {currentSubLenses.map((lens, idx) => {
                  const selected = activeSubIndex === idx;
                  return (
                    <button
                      key={lens.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={lens.label}
                      title={lens.label}
                      className={`xp20-rp-sublens-btn${selected ? ' is-active' : ''}`}
                      onClick={() => {
                        haptic('tab');
                        setSubLensByTab((prev) => ({ ...prev, [activeTab]: idx }));
                      }}
                    >
                      {lens.icon}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className={`xp20-rp-filter-btn${filterOpen ? ' is-active' : ''}`}
                aria-expanded={filterOpen}
                aria-label="Filtres activité et repères proches"
                title="Activité & repères proches"
                onClick={() => {
                  haptic('tab');
                  setFilterOpen((v) => !v);
                }}
              >
                <Filter size={14} aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </motion.section>

      {socialAction ? (
        <PlannerSocialBridge action={socialAction} onClose={() => setSocialAction(null)} />
      ) : null}
    </>
  );
}

export default ExplorerRoutePlannerHud;
