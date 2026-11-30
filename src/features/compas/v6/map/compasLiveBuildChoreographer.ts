import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import { computeDirectionalBearing, easeRealisticGimbal } from './compasCameraDirector';
import type { CompasV6Day } from '../types';

export type LiveBuildPhase = 'idle' | 'orbital' | 'diving' | 'drawing_pov' | 'landing';

export interface LiveBuildPhaseEvent {
  readonly phase: LiveBuildPhase;
  readonly badge: string;
  readonly title: string;
  readonly detail?: string;
  readonly progress?: number; // 0..1
}

const EMPTY_FC = { type: 'FeatureCollection' as const, features: [] as never[] };

/** Interpolation angulaire courte (-180..180) pour éviter tout demi-tour brusque en caméra POV. */
export function lerpAngleDeg(from: number, to: number, t: number): number {
  let diff = ((to - from + 540) % 360) - 180;
  if (diff < -180) diff += 360;
  return from + diff * Math.max(0, Math.min(1, t));
}

/** Courbe vitesse constante avec démarrage et atterrissage très doux (16 % / 68 % / 16 %) pour un suivi majestueux. */
export function smoothLinearEnds(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  const edge = 0.16;
  if (x < edge) {
    const u = x / edge;
    return (edge * u * u) / (2 - edge);
  }
  if (x > 1 - edge) {
    const u = (1 - x) / edge;
    return 1 - (edge * u * u) / (2 - edge);
  }
  return (x - edge / 2) / (1 - edge);
}

/** Calcule la durée du suivi tracé (lent, posé et cinématique : 6.2 s à 8.8 s selon le nombre de jours). */
export function computeLiveBuildDurationMs(daysCount: number): number {
  const safeDays = Math.max(1, Math.min(21, Math.round(daysCount)));
  return Math.round(Math.min(8800, Math.max(6200, 5800 + safeDays * 220)));
}

/** Rééchantillonne une polyline à pas géodésique régulier pour une vitesse caméra constante à 60 FPS. */
export function resamplePolyline(
  coords: readonly [number, number][],
  targetSamples = 128
): [number, number][] {
  const valid = coords.filter(
    (c): c is [number, number] =>
      Array.isArray(c) && c.length >= 2 && Number.isFinite(c[0]) && Number.isFinite(c[1])
  );
  if (valid.length <= 2) return valid.slice();

  const cumDist: number[] = [0];
  let total = 0;
  for (let i = 1; i < valid.length; i += 1) {
    const dx = valid[i][0] - valid[i - 1][0];
    const dy = valid[i][1] - valid[i - 1][1];
    total += Math.hypot(dx, dy);
    cumDist.push(total);
  }
  if (total <= 1e-9) return [valid[0], valid[valid.length - 1]];

  const count = Math.max(24, Math.min(220, targetSamples));
  const out: [number, number][] = [];
  let seg = 0;
  for (let i = 0; i < count; i += 1) {
    const targetD = (i / (count - 1)) * total;
    while (seg < cumDist.length - 2 && cumDist[seg + 1] < targetD) {
      seg += 1;
    }
    const segLen = Math.max(1e-9, cumDist[seg + 1] - cumDist[seg]);
    const localT = Math.max(0, Math.min(1, (targetD - cumDist[seg]) / segLen));
    const p0 = valid[seg];
    const p1 = valid[seg + 1];
    out.push([p0[0] + (p1[0] - p0[0]) * localT, p0[1] + (p1[1] - p0[1]) * localT]);
  }
  return out;
}

const COMPAS_OVERLAY_LAYER_IDS = [
  'compas-v6-air-arcs-line',
  'compas-v6-route-casing',
  'compas-v6-route-line',
  'compas-v6-route-dash',
  'compas-v6-stops-halo',
  'compas-v6-stops-dot',
  'compas-v6-live-head-glow',
  'compas-v6-live-head-core',
] as const;

const ROUTE_LINE_COLOR_EXPR = [
  'match',
  ['get', 'mode'],
  'bike',
  '#0F766E',
  'car',
  '#B45309',
  'train',
  '#1D4ED8',
  'ferry',
  '#0284C7',
  '#17402C',
] as const;

const ROUTE_DASH_COLOR_EXPR = ['match', ['get', 'mode'], 'train', '#DBEAFE', '#D3EBD9'] as const;
const ROUTE_DASH_OPACITY_EXPR = [
  'match',
  ['get', 'mode'],
  'trail',
  0.96,
  'train',
  0.92,
  0,
] as const;

/** Assure que les couches Compas (tracé + tête comète live) existent et sont AU-DESSUS de tout Explorer. */
export function ensureCompasOverlayLayers(map: MapLibreMap): boolean {
  try {
    if (!map.getStyle()) return false;
  } catch {
    return false;
  }

  const ensureSource = (id: string) => {
    try {
      if (!map.getSource(id)) {
        map.addSource(id, { type: 'geojson', data: EMPTY_FC as never });
      }
    } catch (err) {
      console.warn(`[CompasOverlay] addSource(${id}) deferred:`, err);
    }
  };

  const ensureLayer = (spec: Parameters<MapLibreMap['addLayer']>[0]) => {
    try {
      if (!map.getLayer(spec.id)) {
        map.addLayer(spec);
      }
    } catch (err) {
      console.warn(`[CompasOverlay] addLayer(${spec.id}) deferred:`, err);
    }
  };

  ensureSource('compas-v6-air-arcs');
  ensureLayer({
    id: 'compas-v6-air-arcs-line',
    type: 'line',
    source: 'compas-v6-air-arcs',
    layout: { 'line-cap': 'round', 'line-join': 'round', visibility: 'visible' },
    paint: {
      'line-color': ['match', ['get', 'mode'], 'ferry', '#0284C7', '#475569'],
      'line-width': ['interpolate', ['linear'], ['zoom'], 1, 2.4, 6, 2.8, 12, 3.2],
      'line-dasharray': [3, 3],
      'line-opacity': 0.78,
    },
  });

  ensureSource('compas-v6-route');
  ensureLayer({
    id: 'compas-v6-route-casing',
    type: 'line',
    source: 'compas-v6-route',
    layout: { 'line-cap': 'round', 'line-join': 'round', visibility: 'visible' },
    paint: {
      'line-color': '#FFFFFF',
      'line-width': ['interpolate', ['linear'], ['zoom'], 4, 7.5, 10, 9.5, 15, 11.5],
      'line-opacity': 0.96,
    },
  });
  ensureLayer({
    id: 'compas-v6-route-line',
    type: 'line',
    source: 'compas-v6-route',
    layout: { 'line-cap': 'round', 'line-join': 'round', visibility: 'visible' },
    paint: {
      'line-color': ROUTE_LINE_COLOR_EXPR as never,
      'line-width': ['interpolate', ['linear'], ['zoom'], 4, 4.5, 10, 5.5, 15, 6.5],
      'line-opacity': 1,
    },
  });
  ensureLayer({
    id: 'compas-v6-route-dash',
    type: 'line',
    source: 'compas-v6-route',
    layout: { 'line-cap': 'round', 'line-join': 'round', visibility: 'visible' },
    paint: {
      'line-color': ROUTE_DASH_COLOR_EXPR as never,
      'line-width': ['interpolate', ['linear'], ['zoom'], 4, 1.8, 10, 2.4, 15, 2.8],
      'line-dasharray': [2, 3],
      'line-opacity': ROUTE_DASH_OPACITY_EXPR as never,
    },
  });

  // Synchronise aussi le style par mode si les couches existaient déjà d'un montage précédent
  try {
    if (map.getLayer('compas-v6-route-line')) {
      map.setPaintProperty('compas-v6-route-line', 'line-color', ROUTE_LINE_COLOR_EXPR as never);
    }
    if (map.getLayer('compas-v6-route-dash')) {
      map.setFilter('compas-v6-route-dash', null);
      map.setPaintProperty('compas-v6-route-dash', 'line-color', ROUTE_DASH_COLOR_EXPR as never);
      map.setPaintProperty('compas-v6-route-dash', 'line-opacity', ROUTE_DASH_OPACITY_EXPR as never);
    }
  } catch {
    /* ignore */
  }

  ensureSource('compas-v6-stops');
  ensureLayer({
    id: 'compas-v6-stops-halo',
    type: 'circle',
    source: 'compas-v6-stops',
    paint: {
      'circle-radius': ['case', ['==', ['get', 'selected'], true], 16, 11],
      'circle-color': '#226148',
      'circle-opacity': ['case', ['==', ['get', 'selected'], true], 0.34, 0.18],
    },
  });
  ensureLayer({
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

  ensureSource('compas-v6-live-head');
  ensureLayer({
    id: 'compas-v6-live-head-glow',
    type: 'circle',
    source: 'compas-v6-live-head',
    paint: {
      'circle-radius': 18,
      'circle-color': '#34D399',
      'circle-blur': 0.75,
      'circle-opacity': 0.65,
    },
  });
  ensureLayer({
    id: 'compas-v6-live-head-core',
    type: 'circle',
    source: 'compas-v6-live-head',
    paint: {
      'circle-radius': 6.5,
      'circle-color': '#FFFFFF',
      'circle-stroke-color': '#17402C',
      'circle-stroke-width': 2.5,
    },
  });

  for (const lid of COMPAS_OVERLAY_LAYER_IDS) {
    try {
      if (map.getLayer(lid)) {
        map.setLayoutProperty(lid, 'visibility', 'visible');
        map.moveLayer(lid);
      }
    } catch {
      /* ignore */
    }
  }

  return Boolean(map.getSource('compas-v6-route') && map.getLayer('compas-v6-route-line'));
}

/** Nettoie les couches Compas quand on quitte le mode COMPAS vers Explorer normal. */
export function clearCompasOverlayData(map: MapLibreMap) {
  try {
    (map.getSource('compas-v6-air-arcs') as GeoJSONSource | undefined)?.setData(EMPTY_FC as never);
    (map.getSource('compas-v6-route') as GeoJSONSource | undefined)?.setData(EMPTY_FC as never);
    (map.getSource('compas-v6-stops') as GeoJSONSource | undefined)?.setData(EMPTY_FC as never);
    (map.getSource('compas-v6-live-head') as GeoJSONSource | undefined)?.setData(EMPTY_FC as never);
  } catch {
    /* ignore */
  }
}

type SkyCapableMap = MapLibreMap & {
  getProjection?: () => { type?: string } | undefined;
  setProjection?: (p: { type: 'globe' | 'mercator' }) => unknown;
  setSky?: (sky: Record<string, unknown>) => unknown;
};

function safeSwitchProjection(map: SkyCapableMap, type: 'globe' | 'mercator') {
  try {
    if (map.getProjection?.()?.type === type) return;
    if (map.isZooming?.() || map.isRotating?.()) {
      map.once('moveend', () => {
        window.setTimeout(() => {
          try {
            if (!map.isZooming?.() && !map.isRotating?.() && map.getProjection?.()?.type !== type) {
              map.setProjection?.({ type });
            }
          } catch {
            /* ignore */
          }
        }, 0);
      });
      return;
    }
    map.setProjection?.({ type });
  } catch {
    /* ignore */
  }
}

function applyOrbitalSky(map: MapLibreMap) {
  try {
    const m = map as SkyCapableMap;
    safeSwitchProjection(m, 'globe');
    m.setSky?.({
      'sky-color': '#091628',
      'horizon-color': '#38BDF8',
      'sky-horizon-blend': 0.55,
      'atmosphere-blend': 0.92,
    });
  } catch {
    /* ignore */
  }
}

function applyDaylightSky(map: MapLibreMap) {
  try {
    const m = map as SkyCapableMap;
    safeSwitchProjection(m, 'mercator');
    m.setSky?.({
      'sky-color': '#7AA8D2',
      'horizon-color': '#E8EFEA',
      'sky-horizon-blend': 0.58,
      'atmosphere-blend': 0.85,
    });
  } catch {
    /* ignore */
  }
}

/**
 * Chorégraphe cinématique live Compas × Explorer :
 * Acte 1 (Dézoom Globe entier) → Acte 2 (Plongée atmosphérique) → Acte 3 (Tracé point par point en caméra quasi-POV).
 */
export class CompasLiveBuildChoreographer {
  private seq = 0;
  private rafId: number | null = null;
  private diveTimerId: number | null = null;
  private activeMap: MapLibreMap | null = null;
  private prefersReducedMotion: boolean;

  constructor() {
    this.prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  public abort(map?: MapLibreMap | null) {
    this.seq += 1;
    if (this.rafId != null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.diveTimerId != null) {
      window.clearTimeout(this.diveTimerId);
      this.diveTimerId = null;
    }
    const targetMap = map ?? this.activeMap;
    if (targetMap) {
      try {
        targetMap.stop();
        (targetMap.getSource('compas-v6-live-head') as GeoJSONSource | undefined)?.setData(
          EMPTY_FC as never
        );
      } catch {
        /* ignore */
      }
    }
  }

  /** Acte 1 : Dézoom immédiat sur le globe terrestre entier avec atmosphère orbitale. */
  public startOrbitalPullback(
    map: MapLibreMap,
    onPhase?: (ev: LiveBuildPhaseEvent) => void
  ) {
    this.abort(map);
    this.activeMap = map;
    const seq = this.seq;

    clearCompasOverlayData(map);
    applyOrbitalSky(map);

    onPhase?.({
      phase: 'orbital',
      badge: 'Orbite terrestre',
      title: 'Localisation de ta destination…',
      progress: 0.08,
    });

    if (this.prefersReducedMotion) return;

    const currentCenter = map.getCenter();
    map.flyTo({
      center: [currentCenter.lng, Math.max(-22, Math.min(46, currentCenter.lat))],
      zoom: 2.2,
      pitch: 0,
      bearing: 0,
      padding: { top: 44, bottom: 44, left: 16, right: 16 },
      curve: 1.08,
      duration: 1900,
      easing: easeRealisticGimbal,
      essential: true,
    });

    // Rotation planétaire très lente et apaisée pendant l'attente du géocodage
    const startSpin = () => {
      if (seq !== this.seq) return;
      const t0 = performance.now();
      const baseLng = map.getCenter().lng;
      const baseLat = map.getCenter().lat;
      const spin = (now: number) => {
        if (seq !== this.seq) {
          this.rafId = null;
          return;
        }
        const dtSec = (now - t0) / 1000;
        if (dtSec > 18) {
          this.rafId = null;
          return;
        }
        try {
          map.jumpTo({
            center: [baseLng + dtSec * 0.9, baseLat],
            zoom: 2.2,
            pitch: 0,
            bearing: 0,
          });
        } catch {
          this.rafId = null;
          return;
        }
        this.rafId = requestAnimationFrame(spin);
      };
      this.rafId = requestAnimationFrame(spin);
    };

    map.once('moveend', startSpin);
  }

  /** Acte 2 : Descente atmosphérique fluide et progressive depuis le globe jusqu'à la terre ferme. */
  public playAtmosphericDive(
    map: MapLibreMap,
    target: { destination: string; lat: number; lon: number },
    onPhase?: (ev: LiveBuildPhaseEvent) => void
  ): Promise<void> {
    this.abort(map);
    this.activeMap = map;
    const seq = this.seq;

    onPhase?.({
      phase: 'diving',
      badge: 'Entrée atmosphérique',
      title: target.destination,
      detail: `${target.lat.toFixed(2)}°N · ${target.lon.toFixed(2)}°E`,
      progress: 0.35,
    });

    if (this.prefersReducedMotion) {
      applyDaylightSky(map);
      map.jumpTo({
        center: [target.lon, target.lat],
        zoom: 10.6,
        pitch: 46,
        bearing: -8,
      });
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      let switchedToMercator = false;
      const onZoom = () => {
        if (seq !== this.seq) return;
        if (!switchedToMercator && map.getZoom() >= 4.8) {
          switchedToMercator = true;
          applyDaylightSky(map);
        }
      };
      map.on('zoom', onZoom);

      const finish = () => {
        map.off('zoom', onZoom);
        if (!switchedToMercator && seq === this.seq) {
          applyDaylightSky(map);
        }
        if (this.diveTimerId != null) {
          window.clearTimeout(this.diveTimerId);
          this.diveTimerId = null;
        }
        resolve();
      };

      const durationMs = 2800;
      map.flyTo({
        center: [target.lon, target.lat],
        zoom: 10.2,
        pitch: 42,
        bearing: -6,
        padding: { top: 72, bottom: 90, left: 20, right: 20 },
        curve: 1.12,
        duration: durationMs,
        easing: easeRealisticGimbal,
        essential: true,
      });

      this.diveTimerId = window.setTimeout(finish, durationMs + 80);
    });
  }

  /**
   * Acte 3 : Timeline propre en 2 temps :
   * 3a. Approche douce sur le départ exact `J1` (`480 ms`) pour verrouiller la caméra sur le début du tracé.
   * 3b. Dessin synchronisé point par point à vitesse constante lisible (`3.4–4.6 s`) avec caméra qui suit exactement la tête lumineuse.
   */
  public playLivePovTraceBuild(
    map: MapLibreMap,
    opts: {
      destination: string;
      routeCoords: readonly [number, number][];
      days: readonly CompasV6Day[];
      onPhase?: (ev: LiveBuildPhaseEvent) => void;
      onWaypointReached?: (dayNumber: number) => void;
    }
  ): Promise<void> {
    this.abort(map);
    this.activeMap = map;
    const seq = this.seq;

    applyDaylightSky(map);
    ensureCompasOverlayLayers(map);

    const sampled = resamplePolyline(opts.routeCoords, 180);
    const routeSource = map.getSource('compas-v6-route') as GeoJSONSource | undefined;
    const headSource = map.getSource('compas-v6-live-head') as GeoJSONSource | undefined;
    const stopsSource = map.getSource('compas-v6-stops') as GeoJSONSource | undefined;

    if (sampled.length < 2 || this.prefersReducedMotion) {
      if (routeSource && sampled.length >= 2) {
        routeSource.setData({
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: sampled },
        } as never);
      }
      for (const d of opts.days) {
        opts.onWaypointReached?.(d.day);
      }
      return Promise.resolve();
    }

    const validDays = opts.days.filter(
      (d) => typeof d.lat === 'number' && typeof d.lon === 'number' && Number.isFinite(d.lat) && Number.isFinite(d.lon)
    );
    const dayThresholds = validDays.map((d, idx) => {
      if (validDays.length === 1) return 0.5;
      let bestIdx = Math.round((idx / (validDays.length - 1)) * (sampled.length - 1));
      let bestDist = Infinity;
      for (let i = 0; i < sampled.length; i += 1) {
        const dist = Math.hypot(sampled[i][0] - (d.lon as number), sampled[i][1] - (d.lat as number));
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      return bestIdx / (sampled.length - 1);
    });

    // Zoom de suivi calibré à la taille réelle du trajet (lisible, jamais collé ni trop loin)
    const spanDeg = Math.hypot(
      sampled[sampled.length - 1][0] - sampled[0][0],
      sampled[sampled.length - 1][1] - sampled[0][1]
    );
    const followZoom = spanDeg < 0.25 ? 11.9 : spanDeg < 0.9 ? 10.9 : spanDeg < 3.5 ? 9.2 : 7.5;
    const followPitch = 46;
    const initialLookIdx = Math.min(sampled.length - 1, Math.max(12, Math.round(sampled.length * 0.16)));
    const openingBearingRaw = computeDirectionalBearing(
      { lat: sampled[0][1], lon: sampled[0][0] },
      { lat: sampled[initialLookIdx][1], lon: sampled[initialLookIdx][0] }
    );
    const openingBearing = Math.max(-24, Math.min(24, openingBearingRaw * 0.25));

    // Efface le tracé avant de commencer le dessin depuis le départ exact
    routeSource?.setData(EMPTY_FC as never);
    stopsSource?.setData(EMPTY_FC as never);
    headSource?.setData({
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: sampled[0] } }],
    } as never);

    return new Promise<void>((resolve) => {
      // Phase 3a : approche très douce sur le départ exact `J1` (1100 ms)
      opts.onPhase?.({
        phase: 'drawing_pov',
        badge: 'Départ J1',
        title: validDays[0]?.title ?? opts.destination,
        progress: 0.4,
      });

      map.flyTo({
        center: sampled[0],
        zoom: followZoom,
        pitch: followPitch,
        bearing: openingBearing,
        padding: { top: 80, bottom: 96, left: 20, right: 20 },
        curve: 1.08,
        duration: 1100,
        easing: easeRealisticGimbal,
        essential: true,
      });

      this.diveTimerId = window.setTimeout(() => {
        this.diveTimerId = null;
        if (seq !== this.seq) {
          resolve();
          return;
        }

        // Phase 3b : dessin synchronisé point par point à vitesse constante lisible
        const revealedDays = new Set<number>();
        const durationMs = computeLiveBuildDurationMs(opts.days.length);
        const startTime = performance.now();

        let camLng = sampled[0][0];
        let camLat = sampled[0][1];
        let camBearing = openingBearing;

        const step = (now: number) => {
          if (seq !== this.seq) {
            this.rafId = null;
            resolve();
            return;
          }

          const rawT = Math.max(0, Math.min(1, (now - startTime) / durationMs));
          const progress = smoothLinearEnds(rawT);
          const exactIdx = progress * (sampled.length - 1);
          const headIdx = Math.max(1, Math.min(sampled.length - 1, Math.floor(exactIdx)));
          const frac = exactIdx - Math.floor(exactIdx);

          const pCurr = sampled[headIdx];
          const pNext = sampled[Math.min(sampled.length - 1, headIdx + 1)];
          const headCoord: [number, number] = [
            pCurr[0] + (pNext[0] - pCurr[0]) * frac,
            pCurr[1] + (pNext[1] - pCurr[1]) * frac,
          ];

          // 1. Tracé progressif exactement jusqu'à la tête lumineuse
          const slice = sampled.slice(0, headIdx + 1);
          slice.push(headCoord);
          routeSource?.setData({
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: slice },
          } as never);

          // 2. Tête comète lumineuse
          headSource?.setData({
            type: 'FeatureCollection',
            features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: headCoord } }],
          } as never);

          // 3. Révélation live de chaque étape franchie
          let latestDayLabel = validDays[0]?.title ?? opts.destination;
          for (let i = 0; i < validDays.length; i += 1) {
            const d = validDays[i];
            if (progress >= dayThresholds[i] - 0.015) {
              latestDayLabel = `J${d.day} · ${d.title}`;
              if (!revealedDays.has(d.day)) {
                revealedDays.add(d.day);
                opts.onWaypointReached?.(d.day);
                if (stopsSource) {
                  const shownFeatures = validDays
                    .filter((vd) => revealedDays.has(vd.day))
                    .map((vd) => ({
                      type: 'Feature',
                      properties: { day: vd.day, selected: vd.day === d.day },
                      geometry: { type: 'Point', coordinates: [vd.lon as number, vd.lat as number] },
                    }));
                  stopsSource.setData({ type: 'FeatureCollection', features: shownFeatures } as never);
                }
              }
            }
          }

          // 4. Caméra ultra-douce synchronisée sur `headCoord` (ressort velouté 0.14, cap très lent 0.018)
          const lookIdx = Math.min(sampled.length - 1, headIdx + Math.max(16, Math.round(sampled.length * 0.18)));
          const aheadBearingRaw = computeDirectionalBearing(
            { lat: headCoord[1], lon: headCoord[0] },
            { lat: sampled[lookIdx][1], lon: sampled[lookIdx][0] }
          );
          const clampedGoalBearing = Math.max(-24, Math.min(24, aheadBearingRaw * 0.25));

          camLng += (headCoord[0] - camLng) * 0.14;
          camLat += (headCoord[1] - camLat) * 0.14;
          camBearing = lerpAngleDeg(camBearing, clampedGoalBearing, 0.018);

          try {
            map.jumpTo({
              center: [camLng, camLat],
              zoom: followZoom,
              pitch: followPitch,
              bearing: camBearing,
              padding: { top: 80, bottom: 96, left: 20, right: 20 },
            });
          } catch {
            /* ignore */
          }

          opts.onPhase?.({
            phase: 'drawing_pov',
            badge: `Tracé live · ${Math.round(rawT * 100)} %`,
            title: latestDayLabel,
            progress: 0.4 + rawT * 0.58,
          });

          if (rawT < 1) {
            this.rafId = requestAnimationFrame(step);
          } else {
            this.rafId = null;
            for (const d of validDays) {
              if (!revealedDays.has(d.day)) {
                revealedDays.add(d.day);
                opts.onWaypointReached?.(d.day);
              }
            }
            headSource?.setData(EMPTY_FC as never);
            // Respiration douce (450 ms) sur le tracé terminé avant le recul en Vue globale
            this.diveTimerId = window.setTimeout(() => {
              this.diveTimerId = null;
              resolve();
            }, 450);
          }
        };

        this.rafId = requestAnimationFrame(step);
      }, 1120);
    });
  }
}
