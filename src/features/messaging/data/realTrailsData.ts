// src/features/messaging/data/realTrailsData.ts
//
// Tracés GPX & randonnées réels (Explorer Studio + Supabase saved_trails +
// activities + catalogue PostGIS /api/hikes & /api/hikes/[id]) pour le partage
// d'itinéraires dans la messagerie.

import { createClient } from '@/lib/supabase/client';
import {
  loadSavedRoutes,
  type SavedRouteItem,
} from '@/features/routes/library/routeLibrary';
import {
  lineStringFromPoints,
  routeGeometryDistanceKm,
} from '@/features/adventure-prep/routeRevision';
import type { TraceGeometry, TraceLineString } from '../components/TraceMap';

export interface SharedTrailItem {
  id: string;
  /** Identifiant numérique PostGIS `hiking_routes.id` pour charger la géométrie complète via /api/hikes/[id]. */
  routeId?: number | null;
  name: string;
  distance_km: number | null;
  elevation_gain_m: number | null;
  region: string | null;
  geojson: TraceGeometry | null;
  isSaved?: boolean;
}

const geometryCache = new Map<number, TraceGeometry>();

function isCoordPair(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === 'number' &&
    typeof value[1] === 'number' &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1]) &&
    Math.abs(value[0]) <= 180 &&
    Math.abs(value[1]) <= 90
  );
}

/** Normalise tout objet GeoJSON (LineString, MultiLineString, Feature, FeatureCollection) en TraceGeometry. */
export function normalizeTraceGeometry(raw: unknown): TraceGeometry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (obj.type === 'Feature' && obj.geometry) {
    return normalizeTraceGeometry(obj.geometry);
  }
  if (obj.type === 'FeatureCollection' && Array.isArray(obj.features)) {
    const lines: [number, number][][] = [];
    for (const feat of obj.features) {
      const g = normalizeTraceGeometry(feat);
      if (!g) continue;
      if (g.type === 'LineString') lines.push(g.coordinates);
      else lines.push(...g.coordinates);
    }
    if (lines.length === 0) return null;
    return lines.length === 1
      ? { type: 'LineString', coordinates: lines[0] }
      : { type: 'MultiLineString', coordinates: lines };
  }
  if (obj.type === 'LineString' && Array.isArray(obj.coordinates)) {
    const coords: [number, number][] = [];
    for (const c of obj.coordinates) {
      if (isCoordPair(c)) coords.push([c[0], c[1]]);
    }
    return coords.length >= 2 ? { type: 'LineString', coordinates: coords } : null;
  }
  if (obj.type === 'MultiLineString' && Array.isArray(obj.coordinates)) {
    const lines: [number, number][][] = [];
    for (const seg of obj.coordinates) {
      if (!Array.isArray(seg)) continue;
      const coords: [number, number][] = [];
      for (const c of seg) {
        if (isCoordPair(c)) coords.push([c[0], c[1]]);
      }
      if (coords.length >= 2) lines.push(coords);
    }
    if (lines.length === 0) return null;
    return lines.length === 1
      ? { type: 'LineString', coordinates: lines[0] }
      : { type: 'MultiLineString', coordinates: lines };
  }
  if (Array.isArray(raw)) {
    const coords: [number, number][] = [];
    for (const c of raw) {
      if (isCoordPair(c)) coords.push([c[0], c[1]]);
    }
    return coords.length >= 2 ? { type: 'LineString', coordinates: coords } : null;
  }
  return null;
}

export function flattenTraceToLineString(geo: TraceGeometry | null): TraceLineString | null {
  if (!geo) return null;
  if (geo.type === 'LineString') {
    return geo.coordinates.length >= 2 ? geo : null;
  }
  const flat: [number, number][] = [];
  for (const seg of geo.coordinates) {
    for (const c of seg) flat.push(c);
  }
  return flat.length >= 2 ? { type: 'LineString', coordinates: flat } : null;
}

export function countGeometryPoints(geo: TraceGeometry | null): number {
  if (!geo) return 0;
  if (geo.type === 'LineString') return geo.coordinates.length;
  return geo.coordinates.reduce((sum, seg) => sum + seg.length, 0);
}

/** Convertit une géométrie en vrai fichier GPX 1.1 XML valide. */
export function toGpxXml(name: string, geo: TraceGeometry | null): string {
  const safeName = name.replace(/[<>&"]/g, '');
  const segments: [number, number][][] = !geo
    ? []
    : geo.type === 'LineString'
      ? [geo.coordinates]
      : geo.coordinates;
  const trksegs = segments
    .filter((seg) => seg.length >= 2)
    .map(
      (seg) =>
        `    <trkseg>\n${seg
          .map(([lng, lat]) => `      <trkpt lat="${lat.toFixed(6)}" lon="${lng.toFixed(6)}"></trkpt>`)
          .join('\n')}\n    </trkseg>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Le Kit du Voyageur" xmlns="http://www.topografix.com/GPX/1/1">\n  <trk>\n    <name>${safeName}</name>\n${trksegs}\n  </trk>\n</gpx>`;
}

function savedRouteToSharedTrail(item: SavedRouteItem): SharedTrailItem | null {
  const rawGeo =
    item.draft.geometry ??
    (item.draft.points.length >= 2 ? lineStringFromPoints(item.draft.points) : null);
  const geojson = normalizeTraceGeometry(rawGeo);
  if (!geojson) return null;
  const dist =
    item.draft.geometry && item.draft.geometry.coordinates.length >= 2
      ? Math.round(routeGeometryDistanceKm(item.draft.geometry) * 10) / 10
      : null;
  const numericSource = item.sourceId && /^\d+$/.test(item.sourceId) ? Number(item.sourceId) : null;
  return {
    id: `studio-${item.id}`,
    routeId: numericSource,
    name: item.name || 'Parcours enregistré',
    distance_km: dist,
    elevation_gain_m: null,
    region: item.description?.trim() || 'Parcours Explorer Studio',
    isSaved: true,
    geojson,
  };
}

/** Catalogue de secours léger si l'API /api/hikes est injoignable (ne remplace jamais les vrais tracés PostGIS). */
export const REAL_CATALOG_TRAILS: SharedTrailItem[] = [];

/**
 * Récupère les vrais parcours enregistrés de l'utilisateur :
 * 1) Bibliothèque Explorer Studio (`loadSavedRoutes()`),
 * 2) Table Supabase `saved_trails`,
 * 3) Activités GPS enregistrées (`activities.route_geojson`).
 */
export async function fetchUserSavedTrails(userId: string): Promise<SharedTrailItem[]> {
  const results: SharedTrailItem[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: SharedTrailItem | null) => {
    if (!item || seen.has(item.id)) return;
    seen.add(item.id);
    results.push(item);
  };

  // 1. Parcours enregistrés dans Explorer Studio (localStorage)
  try {
    for (const saved of loadSavedRoutes()) {
      pushUnique(savedRouteToSharedTrail(saved));
    }
  } catch {
    /* SSR ou stockage indisponible */
  }

  if (!userId) return results;

  try {
    const supabase = createClient();

    // 2. Parcours sauvegardés dans `saved_trails`
    const [savedRes, actsRes] = await Promise.all([
      supabase
        .from('saved_trails')
        .select('id, trail_id, trail_name, trail_data, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('activities')
        .select('id, title, distance_km, elevation_gain_m, location_name, route_geojson, started_at')
        .eq('user_id', userId)
        .not('route_geojson', 'is', null)
        .order('started_at', { ascending: false })
        .limit(20),
    ]);

    if (!savedRes.error && Array.isArray(savedRes.data)) {
      for (const row of savedRes.data as Array<Record<string, unknown>>) {
        const d = (row.trail_data && typeof row.trail_data === 'object'
          ? (row.trail_data as Record<string, unknown>)
          : {}) as Record<string, unknown>;
        const geojson = normalizeTraceGeometry(d.geojson ?? d.coordinates ?? null);
        const rawTrailId = row.trail_id != null ? String(row.trail_id) : '';
        const routeId = /^\d+$/.test(rawTrailId) ? Number(rawTrailId) : null;
        if (!geojson && !routeId) continue;
        pushUnique({
          id: String(row.id),
          routeId,
          name: String(row.trail_name || d.name || 'Randonnée enregistrée'),
          distance_km: typeof d.distance_km === 'number' ? d.distance_km : null,
          elevation_gain_m: typeof d.elevation_gain_m === 'number' ? d.elevation_gain_m : null,
          region: typeof d.region === 'string' && d.region ? d.region : 'Enregistré dans Explorer',
          isSaved: true,
          geojson,
        });
      }
    }

    if (!actsRes.error && Array.isArray(actsRes.data)) {
      for (const act of actsRes.data as Array<Record<string, unknown>>) {
        const geojson = normalizeTraceGeometry(act.route_geojson);
        if (!geojson) continue;
        pushUnique({
          id: `act-${String(act.id)}`,
          routeId: null,
          name: String(act.title || 'Sortie enregistrée'),
          distance_km:
            typeof act.distance_km === 'number' ? Math.round(act.distance_km * 10) / 10 : null,
          elevation_gain_m:
            typeof act.elevation_gain_m === 'number' ? Math.round(act.elevation_gain_m) : null,
          region:
            typeof act.location_name === 'string' && act.location_name
              ? act.location_name
              : 'Trace GPS enregistrée',
          isSaved: true,
          geojson,
        });
      }
    }
  } catch {
    /* hors-ligne / erreur BDD */
  }

  return results;
}

/**
 * Récupère les vrais sentiers du catalogue PostGIS (`GET /api/hikes`).
 */
export async function fetchCatalogTrails(search?: string): Promise<SharedTrailItem[]> {
  try {
    const params = new URLSearchParams({ limit: '30', min_dist: '2' });
    if (search && search.trim()) params.set('search', search.trim());
    const res = await fetch(`/api/hikes?${params.toString()}`);
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows)) return [];
    return rows
      .filter((r) => r && r.id != null && r.name)
      .map((r) => {
        const numericId = Number(r.id);
        const dist =
          typeof r.distance_km === 'number'
            ? Math.round(r.distance_km * 10) / 10
            : typeof r.distance_km === 'string' && Number.isFinite(Number(r.distance_km))
              ? Math.round(Number(r.distance_km) * 10) / 10
              : null;
        const elev =
          typeof r.elevation_gain === 'number'
            ? Math.round(r.elevation_gain)
            : typeof r.elevation_gain_m === 'number'
              ? Math.round(r.elevation_gain_m)
              : null;
        const regionParts = [
          typeof r.region === 'string' ? r.region : null,
          typeof r.ref === 'string' ? r.ref : null,
          typeof r.difficulty === 'string' ? r.difficulty : null,
        ].filter(Boolean);
        return {
          id: String(r.id),
          routeId: Number.isFinite(numericId) ? numericId : null,
          name: String(r.name),
          distance_km: dist,
          elevation_gain_m: elev,
          region: regionParts.length > 0 ? regionParts.join(' · ') : 'Sentier vérifié Explorer',
          isSaved: false,
          geojson: normalizeTraceGeometry(r.geojson ?? null),
        };
      });
  } catch {
    return [];
  }
}

/**
 * Hydrate la vraie géométrie GPS complète depuis `GET /api/hikes/[id]` (`hiking_routes.geom`).
 */
export async function fetchTrailRealGeometry(
  trail: SharedTrailItem,
): Promise<{ geojson: TraceGeometry | null; distance_km?: number | null; elevation_gain_m?: number | null }> {
  // Si on a déjà une vraie trace détaillée (>= 15 points), inutile de rappeler le serveur.
  if (trail.geojson && countGeometryPoints(trail.geojson) >= 15) {
    return {
      geojson: trail.geojson,
      distance_km: trail.distance_km,
      elevation_gain_m: trail.elevation_gain_m,
    };
  }

  const routeId = trail.routeId ?? (/^\d+$/.test(trail.id) ? Number(trail.id) : null);
  if (routeId && Number.isFinite(routeId)) {
    const cached = geometryCache.get(routeId);
    if (cached) {
      return {
        geojson: cached,
        distance_km: trail.distance_km,
        elevation_gain_m: trail.elevation_gain_m,
      };
    }
    try {
      const res = await fetch(`/api/hikes/${encodeURIComponent(String(routeId))}`);
      if (res.ok) {
        const detail = (await res.json()) as Record<string, unknown>;
        const geo = normalizeTraceGeometry(detail.geojson);
        if (geo) {
          geometryCache.set(routeId, geo);
          return {
            geojson: geo,
            distance_km:
              typeof detail.distance_km === 'number'
                ? Math.round(detail.distance_km * 10) / 10
                : trail.distance_km,
            elevation_gain_m:
              typeof detail.elevation_gain === 'number'
                ? Math.round(detail.elevation_gain)
                : trail.elevation_gain_m,
          };
        }
      }
    } catch {
      /* fallback sur la géométrie déjà présente */
    }
  }

  return {
    geojson: trail.geojson,
    distance_km: trail.distance_km,
    elevation_gain_m: trail.elevation_gain_m,
  };
}

/** Résout une géométrie GPS existante si disponible (ne renvoie plus de faux polygone inventé). */
export function resolveTrailCoordinates(identifier: string): TraceLineString | null {
  if (!identifier) return null;
  const numeric = /^\d+$/.test(identifier) ? Number(identifier) : null;
  if (numeric && geometryCache.has(numeric)) {
    return flattenTraceToLineString(geometryCache.get(numeric) ?? null);
  }
  return null;
}
