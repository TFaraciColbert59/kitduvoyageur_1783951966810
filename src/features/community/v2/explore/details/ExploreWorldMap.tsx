'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, Marker, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';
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
import { Loader2, SlidersHorizontal } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { ExploreTab } from '../../shared/types';
import { useRouter } from 'next/navigation';
import {
  fetchCarnetsPage,
  fetchClubsPage,
  fetchEventsPage,
} from '../../data/communityFeedRpc';
import { fetchCarnetExtras, routeTraceFromMapPoints } from '../../data/communityDetails';
import { toNumber } from '../../data/communityFeedMappers';

export type WorldMapCriterion = 'popular' | 'recent' | 'verified' | 'open_spots' | 'with_trace' | 'following';
export type WorldMapBaseMode = 'relief' | 'satellite' | 'plan';

export interface ExploreWorldMapProps {
  kind: ExploreTab;
  query?: string;
  day?: string | null;
  initialCenter?: [number, number] | null;
}

interface WorldMapFeature {
  id: string;
  itemKind: 'carnet' | 'club' | 'sortie' | 'kit';
  title: string;
  subtitle: string;
  coverImage?: string | null;
  lat: number;
  lng: number;
  href: string;
  score: number;
  trace?: Array<[number, number]>;
}

const DEFAULT_CENTER: [number, number] = [2.6, 46.5];
const DEFAULT_ZOOM = 5.1;

function parsePoint(entry: unknown): [number, number] | null {
  if (Array.isArray(entry) && entry.length >= 2) {
    const lng = toNumber(entry[0] as number | string | null);
    const lat = toNumber(entry[1] as number | string | null);
    if (lng != null && lat != null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      return [lng, lat];
    }
    return null;
  }
  if (entry && typeof entry === 'object') {
    const obj = entry as Record<string, unknown>;
    const lat = toNumber((obj.lat ?? obj.latitude) as number | string | null);
    const lng = toNumber((obj.lng ?? obj.lon ?? obj.longitude) as number | string | null);
    if (lat != null && lng != null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      return [lng, lat];
    }
  }
  return null;
}

function extractLngLatTrace(raw: unknown): Array<[number, number]> | undefined {
  if (!raw) return undefined;
  let arr: unknown = raw;
  if (!Array.isArray(arr) && typeof arr === 'object') {
    const obj = arr as Record<string, unknown>;
    if (obj.type === 'Feature' && obj.geometry && typeof obj.geometry === 'object') {
      arr = (obj.geometry as Record<string, unknown>).coordinates;
    } else if (obj.type === 'LineString' && Array.isArray(obj.coordinates)) {
      arr = obj.coordinates;
    } else if (Array.isArray(obj.trace)) {
      arr = obj.trace;
    } else if (Array.isArray(obj.points)) {
      arr = obj.points;
    } else if (Array.isArray(obj.coordinates)) {
      arr = obj.coordinates;
    } else if (Array.isArray(obj.days)) {
      const merged: unknown[] = [];
      for (const day of obj.days as Array<Record<string, unknown>>) {
        if (!day || typeof day !== 'object') continue;
        const dPts = day.trace ?? day.points ?? day.coordinates;
        if (Array.isArray(dPts)) merged.push(...dPts);
      }
      arr = merged;
    }
  }
  if (!Array.isArray(arr)) return undefined;
  const pts: Array<[number, number]> = [];
  for (const entry of arr) {
    const pt = parsePoint(entry);
    if (pt) pts.push(pt);
  }
  return pts.length >= 2 ? pts : undefined;
}

function inBounds(
  lat: number,
  lng: number,
  bounds: { west: number; east: number; south: number; north: number },
  trace?: Array<[number, number]>,
): boolean {
  if (lat >= bounds.south && lat <= bounds.north && lng >= bounds.west && lng <= bounds.east) {
    return true;
  }
  if (trace && trace.length > 0) {
    return trace.some(([tLng, tLat]) => tLat >= bounds.south && tLat <= bounds.north && tLng >= bounds.west && tLng <= bounds.east);
  }
  return false;
}

function ensureTraceLayers(map: MapLibreMap) {
  if (!map.getSource('cv2x-world-traces')) {
    map.addSource('cv2x-world-traces', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });
  }
  if (!map.getLayer('cv2x-world-traces-casing')) {
    map.addLayer({
      id: 'cv2x-world-traces-casing',
      type: 'line',
      source: 'cv2x-world-traces',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#ffffff', 'line-width': 6, 'line-opacity': 0.9 },
    });
  }
  if (!map.getLayer('cv2x-world-traces-line')) {
    map.addLayer({
      id: 'cv2x-world-traces-line',
      type: 'line',
      source: 'cv2x-world-traces',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#17402c', 'line-width': 3.5, 'line-opacity': 0.98 },
    });
  }
}

function ctaLabelFor(itemKind: WorldMapFeature['itemKind']): string {
  if (itemKind === 'carnet') return 'Voir ce carnet';
  if (itemKind === 'club') return 'Voir ce club';
  if (itemKind === 'sortie') return 'Voir cette sortie';
  return 'Voir ce kit';
}

export function ExploreWorldMap({
  kind,
  query = '',
  day = null,
  initialCenter = null,
}: ExploreWorldMapProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [criterion, setCriterion] = useState<WorldMapCriterion>('popular');
  const [baseMode, setBaseMode] = useState<WorldMapBaseMode>('relief');
  const [filterOpen, setFilterOpen] = useState(false);
  const [items, setItems] = useState<WorldMapFeature[]>([]);
  const [selected, setSelected] = useState<WorldMapFeature | null>(null);

  const loadForBounds = useCallback(async () => {
    const map = mapRef.current;
    if (!map) return;
    let b: ReturnType<MapLibreMap['getBounds']>;
    try {
      b = map.getBounds();
    } catch {
      return;
    }
    const bounds = {
      west: b.getWest(),
      east: b.getEast(),
      south: b.getSouth(),
      north: b.getNorth(),
    };
    const cleanQ = query.trim().toLowerCase();

    setLoading(true);
    try {
      const next: WorldMapFeature[] = [];

      if (kind === 'carnets' || kind === 'search') {
        const res = await fetchCarnetsPage({
          filter: 'discover',
          sort: criterion === 'recent' ? 'recent' : 'popular',
          limit: 40,
        });
        const rows = Array.isArray(res.data) ? res.data : [];
        const ids = rows.map((r) => r.id).filter(Boolean);
        const supabase = createClient();
        const [extras, rawMapPointsRes, sessionsRes] = await Promise.all([
          fetchCarnetExtras(ids),
          ids.length > 0
            ? supabase.from('carnets').select('id, map_points').in('id', ids)
            : Promise.resolve({ data: [] }),
          ids.length > 0
            ? supabase.from('hike_sessions_public').select('carnet_id, positions_geojson').in('carnet_id', ids)
            : Promise.resolve({ data: [] }),
        ]);
        const rawTraceById = new Map<string, Array<[number, number]>>();
        for (const r of (rawMapPointsRes.data ?? []) as Array<{ id?: string; map_points?: unknown }>) {
          if (!r?.id) continue;
          const pts =
            extractLngLatTrace(routeTraceFromMapPoints(r.map_points)) ??
            extractLngLatTrace(r.map_points);
          if (pts) rawTraceById.set(String(r.id), pts);
        }
        for (const s of (sessionsRes.data ?? []) as Array<Record<string, unknown>>) {
          const cid = s.carnet_id ? String(s.carnet_id) : '';
          if (!cid || rawTraceById.has(cid)) continue;
          const pts = extractLngLatTrace(s.positions_geojson);
          if (pts) rawTraceById.set(cid, pts);
        }
        for (const row of rows) {
          const extra = extras[row.id];
          if (criterion === 'verified' && !extra?.verifiedGps) continue;
          const trace = rawTraceById.get(row.id);
          let lat = toNumber(row.lat);
          let lng = toNumber(row.lng);
          if ((lat == null || lng == null) && trace && trace.length > 0) {
            lng = trace[0]![0];
            lat = trace[0]![1];
          }
          if (lat == null || lng == null || !inBounds(lat, lng, bounds, trace)) continue;
          const title = String(row.title ?? 'Carnet');
          const dest = row.destination ? String(row.destination) : '';
          if (cleanQ && !title.toLowerCase().includes(cleanQ) && !dest.toLowerCase().includes(cleanQ)) {
            continue;
          }
          const kmVal = toNumber(row.route_distance_km);
          const km = kmVal != null ? `${Math.round(kmVal)} km` : '';
          next.push({
            id: `carnet:${row.id}`,
            itemKind: 'carnet',
            title,
            subtitle: [dest, km].filter(Boolean).join(' · ') || 'Carnet',
            coverImage: row.cover_image ?? null,
            lat,
            lng,
            href: `/carnets/${row.id}`,
            score: toNumber(row.likes_count) ?? 0,
            trace,
          });
        }
      }

      if (kind === 'clubs' || kind === 'search') {
        const res = await fetchClubsPage({
          filter: 'discover',
          sort: criterion === 'recent' ? 'activity' : 'size',
          limit: 40,
        });
        const rows = Array.isArray(res.data) ? res.data : [];
        for (const row of rows) {
          if (criterion === 'open_spots' && String(row.privacy ?? 'open') === 'closed') continue;
          const lat = toNumber(row.lat);
          const lng = toNumber(row.lng);
          if (lat == null || lng == null || !inBounds(lat, lng, bounds)) continue;
          const title = String(row.name ?? 'Club');
          const loc = row.location_label ? String(row.location_label) : '';
          if (cleanQ && !title.toLowerCase().includes(cleanQ) && !loc.toLowerCase().includes(cleanQ)) {
            continue;
          }
          const m = toNumber(row.members_count) ?? 0;
          next.push({
            id: `club:${row.id}`,
            itemKind: 'club',
            title,
            subtitle: [loc, `${m} membre${m > 1 ? 's' : ''}`].filter(Boolean).join(' · '),
            coverImage: row.cover_image ?? null,
            lat,
            lng,
            href: `/clubs/${row.id}`,
            score: m,
          });
        }
      }

      if (kind === 'sorties' || kind === 'search') {
        const res = await fetchEventsPage({
          filter: 'discover',
          day: day ?? null,
          limit: 40,
        });
        const rows = Array.isArray(res.data) ? res.data : [];
        const eventIds = rows.map((r) => r.id).filter(Boolean);
        const traceByEvent = new Map<string, Array<[number, number]>>();
        if (eventIds.length > 0) {
          try {
            const supabase = createClient();
            const { data: postRows } = await supabase
              .from('community_posts')
              .select('post_type, creation_meta, snapshot_payload')
              .not('creation_meta', 'is', null)
              .order('created_at', { ascending: false })
              .limit(80);
            for (const pr of (postRows ?? []) as Array<Record<string, unknown>>) {
              const meta = (pr.creation_meta ?? pr.snapshot_payload ?? {}) as Record<string, unknown>;
              const evId = typeof meta.event_id === 'string' ? meta.event_id : null;
              if (!evId || traceByEvent.has(evId)) continue;
              const pts = extractLngLatTrace(meta.trace ?? meta.route ?? meta.map_points ?? meta.geojson);
              if (pts) traceByEvent.set(evId, pts);
            }
          } catch {
            /* repli sans tracé */
          }
        }
        for (const row of rows) {
          const trace = traceByEvent.get(row.id);
          if (criterion === 'with_trace' && (!trace || trace.length < 2)) continue;
          if (criterion === 'open_spots') {
            const maxP = toNumber(row.max_participants) ?? 0;
            const curP = toNumber(row.current_participants) ?? 0;
            if (maxP > 0 && curP >= maxP) continue;
          }
          let lat = toNumber(row.lat);
          let lng = toNumber(row.lng);
          if ((lat == null || lng == null) && trace && trace.length > 0) {
            lng = trace[0]![0];
            lat = trace[0]![1];
          }
          if (lat == null || lng == null || !inBounds(lat, lng, bounds, trace)) continue;
          const title = String(row.title ?? 'Sortie');
          const loc = row.location ? String(row.location) : '';
          if (cleanQ && !title.toLowerCase().includes(cleanQ) && !loc.toLowerCase().includes(cleanQ)) {
            continue;
          }
          next.push({
            id: `sortie:${row.id}`,
            itemKind: 'sortie',
            title,
            subtitle: loc || 'Sortie',
            coverImage: row.cover_image ?? null,
            lat,
            lng,
            href: `/sorties/${row.id}`,
            score: toNumber(row.current_participants) ?? 0,
            trace,
          });
        }
      }

      if (kind === 'kits') {
        try {
          const supabase = createClient();
          let followingAuthorIds: string[] | null = null;
          if (criterion === 'following') {
            const { data: authData } = await supabase.auth.getUser();
            const uid = authData?.user?.id ?? null;
            if (uid) {
              const [followingRes, followersRes] = await Promise.all([
                supabase.from('user_follows').select('following_id').eq('follower_id', uid).limit(200),
                supabase.from('user_follows').select('follower_id').eq('following_id', uid).limit(200),
              ]);
              const idSet = new Set<string>();
              for (const r of (followingRes.data ?? []) as Array<{ following_id?: string }>) {
                if (r.following_id) idSet.add(String(r.following_id));
              }
              for (const r of (followersRes.data ?? []) as Array<{ follower_id?: string }>) {
                if (r.follower_id) idSet.add(String(r.follower_id));
              }
              idSet.delete(uid);
              followingAuthorIds = Array.from(idSet);
            } else {
              followingAuthorIds = [];
            }
          }

          let postsQuery = supabase
            .from('community_posts')
            .select('id, user_id, linked_kit_id, likes_count, image_url, creation_meta, snapshot_payload, created_at')
            .not('linked_kit_id', 'is', null)
            .order(criterion === 'recent' ? 'created_at' : 'likes_count', { ascending: false })
            .limit(40);
          if (followingAuthorIds !== null) {
            if (followingAuthorIds.length === 0) {
              setItems([]);
              return;
            }
            postsQuery = postsQuery.in('user_id', followingAuthorIds);
          }
          const { data: postRows } = await postsQuery;
          const carnetIds = new Set<string>();
          const metaList: Array<{
            postId: string;
            kitId: string;
            title: string;
            coverImage: string | null;
            likes: number;
            lat: number | null;
            lng: number | null;
            carnetId: string | null;
            trace?: Array<[number, number]>;
          }> = [];
          for (const row of (postRows ?? []) as Array<Record<string, unknown>>) {
            const meta = (row.creation_meta ?? row.snapshot_payload ?? {}) as Record<string, unknown>;
            const lat = toNumber(meta.lat as number | null);
            const lng = toNumber(meta.lng as number | null);
            const trace = extractLngLatTrace(meta.trace ?? meta.map_points);
            const carnetId = typeof meta.carnet_id === 'string' ? meta.carnet_id : null;
            if (carnetId) carnetIds.add(carnetId);
            metaList.push({
              postId: String(row.id),
              kitId: String(row.linked_kit_id ?? row.id),
              title: typeof meta.kit_name === 'string' ? meta.kit_name : 'Kit partagé',
              coverImage: typeof row.image_url === 'string' ? row.image_url : null,
              likes: toNumber(row.likes_count as number | null) ?? 0,
              lat,
              lng,
              carnetId,
              trace,
            });
          }
          const carnetMap = new Map<string, { lat: number; lng: number; coverImage: string | null; trace?: Array<[number, number]>; label: string }>();
          if (carnetIds.size > 0) {
            const { data: carnets } = await supabase
              .from('carnets')
              .select('id, title, destination, cover_image, map_points')
              .in('id', Array.from(carnetIds));
            for (const c of (carnets ?? []) as Array<Record<string, unknown>>) {
              const pts =
                extractLngLatTrace(routeTraceFromMapPoints(c.map_points)) ??
                extractLngLatTrace(c.map_points);
              if (pts && pts.length > 0) {
                carnetMap.set(String(c.id), {
                  lng: pts[0]![0],
                  lat: pts[0]![1],
                  coverImage: typeof c.cover_image === 'string' ? c.cover_image : null,
                  trace: pts,
                  label: String(c.title ?? c.destination ?? 'Carnet'),
                });
              }
            }
          }
          for (const entry of metaList) {
            const cInfo = entry.carnetId ? carnetMap.get(entry.carnetId) : undefined;
            const trace = entry.trace ?? cInfo?.trace;
            if (criterion === 'with_trace' && (!trace || trace.length < 2)) continue;
            const lat = entry.lat ?? cInfo?.lat ?? (trace?.[0]?.[1] ?? null);
            const lng = entry.lng ?? cInfo?.lng ?? (trace?.[0]?.[0] ?? null);
            if (lat == null || lng == null || !inBounds(lat, lng, bounds, trace)) continue;
            next.push({
              id: `kit:${entry.kitId}`,
              itemKind: 'kit',
              title: entry.title,
              subtitle: cInfo?.label ?? 'Kit matériel',
              coverImage: entry.coverImage ?? cInfo?.coverImage ?? null,
              lat,
              lng,
              href: `/communaute?post=${entry.postId}`,
              score: entry.likes,
              trace,
            });
          }
        } catch {
          /* ignore */
        }
      }

      if (criterion === 'popular') {
        next.sort((a, b) => b.score - a.score);
      }
      setItems(next.slice(0, 30));
    } catch {
      /* garde les repères existants */
    } finally {
      setLoading(false);
    }
  }, [criterion, day, kind, query]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    try {
      setWorkerUrl('/maplibre/maplibre-gl-worker.mjs');
    } catch {
      /* ignore */
    }
    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: OPENFREEMAP_STYLE_URL,
        center: initialCenter ?? DEFAULT_CENTER,
        zoom: initialCenter ? 9.5 : DEFAULT_ZOOM,
        pitch: initialCenter ? 36 : 0,
        maxPitch: 70,
        ...SMOOTH_MAPLIBRE_OPTIONS,
        attributionControl: false,
      });
    } catch {
      return undefined;
    }
    mapRef.current = map;
    applySmoothMapPhysics(map);

    const applyExplorerLook = (mode: WorldMapBaseMode) => {
      try {
        map.setProjection({ type: 'globe' });
      } catch {
        /* globe indisponible */
      }
      try {
        const cartoMap = asCartoMap(map);
        if (cartoMap) {
          applyExplorerBaseCartography(cartoMap, 'light');
          applyExplorerSky(cartoMap, 'light');
        }
      } catch {
        /* cartographie par défaut */
      }
      try {
        if (mode === 'relief' || mode === 'satellite') {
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
                paint: hillshadePaintForTheme('light', 0.45, mode === 'satellite'),
              } as never,
              beforeId,
            );
          } else {
            map.setLayoutProperty('xp-hillshade', 'visibility', 'visible');
          }
          if (map.getZoom() >= 7) {
            map.setTerrain({ source: 'xp-terrain', exaggeration: 1.25 });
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
        if (mode === 'satellite') {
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
              beforeId,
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
    };

    map.on('load', () => {
      try {
        map.resize();
        applyExplorerLook('relief');
        ensureTraceLayers(map);
      } catch {
        /* ignore */
      }
      setReady(true);
      void loadForBounds();
    });

    const onMoveEnd = () => {
      void loadForBounds();
    };
    map.on('moveend', onMoveEnd);

    return () => {
      map.off('moveend', onMoveEnd);
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      try {
        map.remove();
      } catch {
        /* ignore */
      }
      mapRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    try {
      if (baseMode === 'relief' || baseMode === 'satellite') {
        if (!map.getSource('xp-terrain')) {
          map.addSource('xp-terrain', {
            type: 'raster-dem',
            tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
            encoding: 'terrarium',
            tileSize: 256,
            maxzoom: 14,
          } as never);
        }
        if (map.getLayer('xp-hillshade')) {
          map.setLayoutProperty('xp-hillshade', 'visibility', 'visible');
        }
      } else if (map.getLayer('xp-hillshade')) {
        map.setLayoutProperty('xp-hillshade', 'visibility', 'none');
      }
      if (baseMode === 'satellite') {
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
            beforeId,
          );
        } else if (map.getLayer('xp-sat-world-layer')) {
          map.setLayoutProperty('xp-sat-world-layer', 'visibility', 'visible');
        }
      } else if (map.getLayer('xp-sat-world-layer')) {
        map.setLayoutProperty('xp-sat-world-layer', 'visibility', 'none');
      }
    } catch {
      /* basemap switch best-effort */
    }
  }, [baseMode, ready]);

  useEffect(() => {
    if (!ready) return;
    void loadForBounds();
  }, [criterion, day, kind, loadForBounds, query, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const traceFeatures = items
      .filter((item) => item.trace && item.trace.length >= 2)
      .map((item) => ({
        type: 'Feature' as const,
        properties: { id: item.id },
        geometry: {
          type: 'LineString' as const,
          coordinates: item.trace!,
        },
      }));

    try {
      ensureTraceLayers(map);
      (map.getSource('cv2x-world-traces') as GeoJSONSource | undefined)?.setData({
        type: 'FeatureCollection',
        features: traceFeatures,
      } as never);
    } catch {
      /* ignore */
    }

    for (const item of items) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'lkdv-cv2x-world-pin';
      el.setAttribute('aria-label', `${item.title} · ${item.subtitle}`);
      if (item.coverImage) {
        const img = document.createElement('img');
        img.src = item.coverImage;
        img.alt = '';
        img.loading = 'lazy';
        el.appendChild(img);
      } else {
        el.textContent = item.title.slice(0, 1).toUpperCase() || '•';
      }
      el.onclick = (e) => {
        e.stopPropagation();
        setSelected(item);
        map.easeTo({ center: [item.lng, item.lat], duration: 300 });
      };
      const marker = new Marker({ element: el }).setLngLat([item.lng, item.lat]).addTo(map);
      markersRef.current.push(marker);
    }
  }, [items, ready]);

  const criterionOptions: Array<{ value: WorldMapCriterion; label: string }> =
    kind === 'sorties'
      ? [
          { value: 'popular', label: 'Plus populaires' },
          { value: 'recent', label: 'Prochaines sorties' },
          { value: 'open_spots', label: 'Places disponibles' },
          { value: 'with_trace', label: 'Avec tracé GPX' },
        ]
      : kind === 'kits'
        ? [
            { value: 'popular', label: 'Plus populaires' },
            { value: 'recent', label: 'Récents' },
            { value: 'following', label: 'Kits abonnés' },
            { value: 'with_trace', label: 'Avec tracé GPX' },
          ]
        : kind === 'clubs'
          ? [
              { value: 'popular', label: 'Plus actifs' },
              { value: 'recent', label: 'Récents' },
              { value: 'open_spots', label: 'Accès ouvert' },
            ]
          : [
              { value: 'popular', label: 'Plus populaires' },
              { value: 'recent', label: 'Récents' },
              ...(kind === 'carnets' ? [{ value: 'verified' as const, label: 'Tracés GPS vérifiés' }] : []),
            ];

  const criterionLabel =
    criterionOptions.find((opt) => opt.value === criterion)?.label ?? 'Plus populaires';

  return (
    <div className="lkdv-cv2x-world-map" data-testid={`cv2-world-map-${kind}`}>
      <div
        ref={containerRef}
        className="lkdv-cv2x-world-map-canvas"
        data-no-swipe=""
        data-vaul-no-drag=""
      />

      {loading ? (
        <span className="lkdv-cv2x-world-status">
          <Loader2 size={12} className="lkdv-cv2c-spin" aria-hidden="true" /> Recherche dans la zone…
        </span>
      ) : null}

      {selected ? (
        <button
          type="button"
          className="lkdv-cv2x-world-cta"
          onClick={() => router.push(selected.href)}
        >
          {ctaLabelFor(selected.itemKind)}
        </button>
      ) : null}

      <div className="lkdv-cv2x-world-filter-wrap">
        {filterOpen ? (
          <div className="lkdv-cv2x-world-filter-menu" role="menu" aria-label="Filtres de la carte Explorer">
            {(
              [
                { value: 'relief', label: 'Fond · Relief 3D' },
                { value: 'satellite', label: 'Fond · Satellite' },
                { value: 'plan', label: 'Fond · Plan' },
              ] as Array<{ value: WorldMapBaseMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="menuitemradio"
                aria-checked={baseMode === opt.value}
                className={baseMode === opt.value ? 'is-active' : undefined}
                onClick={() => {
                  setBaseMode(opt.value);
                  setFilterOpen(false);
                }}
              >
                {opt.label}
              </button>
            ))}
            {criterionOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="menuitemradio"
                aria-checked={criterion === opt.value}
                className={criterion === opt.value ? 'is-active' : undefined}
                onClick={() => {
                  setCriterion(opt.value);
                  setFilterOpen(false);
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        ) : null}
        <button
          type="button"
          className="lkdv-cv2x-world-filter-btn"
          aria-expanded={filterOpen}
          onClick={() => setFilterOpen((prev) => !prev)}
        >
          <SlidersHorizontal size={13} aria-hidden="true" />
          <span>{criterionLabel}</span>
        </button>
      </div>
    </div>
  );
}

export default ExploreWorldMap;
