export type GeoGridLevel = 'macro_region' | 'meso_valley' | 'micro_spot';

export const MIN_COLLECTIVE_DISTINCT_USERS = 5;
export const MIN_BIVOUAC_BLUR_RADIUS_M = 250;

const GRID_STEP_DEG: Record<GeoGridLevel, number> = {
  macro_region: 1.0, // ~110 km
  meso_valley: 0.15, // ~16 km
  micro_spot: 0.015, // ~1.6 km
};

export function buildGeoCellKey(params: {
  lat: number;
  lon: number;
  gridLevel: GeoGridLevel;
  layerKind: string;
  windowBucket: string;
}): string {
  const step = GRID_STEP_DEG[params.gridLevel];
  const latBucket = Math.floor(params.lat / step) * step;
  const lonBucket = Math.floor(params.lon / step) * step;
  return `${params.layerKind}:${params.gridLevel}:${latBucket.toFixed(3)},${lonBucket.toFixed(3)}:${params.windowBucket}`;
}

/**
 * Floutage éthique déterministe (>= 250 m) pour empêcher la géolocalisation exacte
 * d'un bivouac sauvage fragile dans les cellules partagées.
 */
export function blurSensitiveCoordinate250m(
  lat: number,
  lon: number
): { lat: number; lon: number; blurRadiusM: number } {
  const stepLat = 0.004;
  const stepLon = 0.005;
  const snappedLat = Math.round(lat / stepLat) * stepLat + 0.0023;
  const snappedLon = Math.round(lon / stepLon) * stepLon + 0.0023;
  return {
    lat: Number(snappedLat.toFixed(4)),
    lon: Number(snappedLon.toFixed(4)),
    blurRadiusM: 320,
  };
}

interface CacheEntry<T> {
  payload: T;
  expiresAtMs: number;
  fetchedAtMs: number;
}

/**
 * Maillage spatial mutualisé : 1 appel API externe hydrate toute la cellule géographique
 * (Vercors, massif, vallée) pour tous les membres qui la consultent dans la fenêtre TTL.
 */
export class GeoCellCache {
  private readonly entries = new Map<string, CacheEntry<unknown>>();
  private apiCallsSaved = 0;

  async getOrFetch<T>(params: {
    lat: number;
    lon: number;
    gridLevel: GeoGridLevel;
    layerKind: string;
    windowBucket: string;
    ttlMs: number;
    nowMs?: number;
    fetcher: () => Promise<T>;
  }): Promise<{ cellKey: string; payload: T; fromCache: boolean }> {
    const now = params.nowMs ?? Date.now();
    const cellKey = buildGeoCellKey(params);
    const existing = this.entries.get(cellKey);

    if (existing && existing.expiresAtMs > now) {
      this.apiCallsSaved += 1;
      return { cellKey, payload: existing.payload as T, fromCache: true };
    }

    const payload = await params.fetcher();
    this.entries.set(cellKey, {
      payload,
      fetchedAtMs: now,
      expiresAtMs: now + Math.max(1000, params.ttlMs),
    });

    return { cellKey, payload, fromCache: false };
  }

  /** Règle D-13 : aucun agrégat citoyen n'est publié sous 5 utilisateurs distincts. */
  canPublishCollectiveAggregate(distinctUsers: number): boolean {
    return distinctUsers >= MIN_COLLECTIVE_DISTINCT_USERS;
  }

  getStats(): { cachedCells: number; apiCallsSaved: number } {
    return {
      cachedCells: this.entries.size,
      apiCallsSaved: this.apiCallsSaved,
    };
  }
}

export const sharedGeoCellCache = new GeoCellCache();
