import { z } from 'zod';
import { straightLineKm } from './realPlanAssembler';
import { buildSmoothTransferPolyline } from './realStagesFallback';
import type {
  CompasRouteSegment,
  CompasRouteSegmentMode,
  CompasV6Day,
} from '../types';

export const compasGenerateRequestSchema = z.object({
  prompt: z.string().trim().min(2).max(600),
  tripId: z.string().uuid().optional().nullable(),
  hardSettings: z
    .object({
      origin: z.string().max(100).optional().nullable(),
      destination: z.string().max(120).optional().nullable(),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
      durationDays: z.number().int().min(1).max(365).optional().nullable(),
      partySize: z.number().int().min(1).max(20).optional().nullable(),
      activity: z.string().optional().nullable(),
      pace: z.enum(['tranquille', 'normal', 'soutenu']).optional().nullable(),
      nights: z.enum(['bivouac', 'refuge', 'hebergement', 'mixte']).optional().nullable(),
      budgetEur: z.number().min(0).max(250_000).optional().nullable(),
      level: z.enum(['debut', 'regulier', 'aguerri']).optional().nullable(),
      carFree: z.boolean().optional().nullable(),
      maxPackKg: z.number().min(2).max(30).optional().nullable(),
      wishes: z.array(z.string().max(60)).max(12).optional(),
      avoid: z.array(z.string().max(60)).max(12).optional(),
    })
    .optional(),
});

/**
 * Échantillonne uniformément au plus `maxSamples` indices sur [0..totalDays-1],
 * en incluant toujours le premier et le dernier jour.
 */
export function sampleStageIndices(totalDays: number, maxSamples: number): number[] {
  const n = Math.max(0, Math.floor(totalDays));
  const cap = Math.max(1, Math.floor(maxSamples));
  if (n === 0) return [];
  if (n <= cap) return Array.from({ length: n }, (_, i) => i);
  if (cap === 1) return [0];

  const out: number[] = [];
  for (let i = 0; i < cap; i += 1) {
    const idx = Math.round((i * (n - 1)) / (cap - 1));
    if (out.length === 0 || out[out.length - 1] !== idx) {
      out.push(idx);
    }
  }
  return out;
}

/**
 * Interpolation sphérique grand-cercle (SLERP) entre deux coordonnées [lon, lat],
 * idéale pour tracer des vols intercontinentaux et traversées maritimes sur le globe 3D.
 */
export function buildGeodesicArc(
  from: [number, number],
  to: [number, number],
  steps = 20
): [number, number][] {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;

  const lon1 = toRad(from[0]);
  const lat1 = toRad(from[1]);
  const lon2 = toRad(to[0]);
  const lat2 = toRad(to[1]);

  const x1 = Math.cos(lat1) * Math.cos(lon1);
  const y1 = Math.cos(lat1) * Math.sin(lon1);
  const z1 = Math.sin(lat1);

  const x2 = Math.cos(lat2) * Math.cos(lon2);
  const y2 = Math.cos(lat2) * Math.sin(lon2);
  const z2 = Math.sin(lat2);

  const dot = Math.max(-1, Math.min(1, x1 * x2 + y1 * y2 + z1 * z2));
  const omega = Math.acos(dot);

  if (!Number.isFinite(omega) || omega < 1e-4) {
    return [from, to];
  }

  const count = Math.max(4, Math.min(48, Math.round(steps)));
  const sinOmega = Math.sin(omega);
  const coords: [number, number][] = [];

  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    const a = Math.sin((1 - t) * omega) / sinOmega;
    const b = Math.sin(t * omega) / sinOmega;
    const x = a * x1 + b * x2;
    const y = a * y1 + b * y2;
    const z = a * z1 + b * z2;

    const lat = toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)));
    const lon = toDeg(Math.atan2(y, x));
    if (Number.isFinite(lon) && Number.isFinite(lat)) {
      coords.push([Number(lon.toFixed(5)), Number(lat.toFixed(5))]);
    }
  }

  return coords.length >= 2 ? coords : [from, to];
}

const AIR_OR_SEA_MOVE_RE = /\b(vol|avion|flight|bateau|ferry|croisi[eè]re|navire)\b/i;

/**
 * Déduit le mode de routage réseau ET le style cartographique d'un tronçon
 * directement depuis `day.move` + la distance du saut.
 */
export function resolveLegTransportMode(
  moveStr: string | null | undefined,
  km: number,
  fallbackRouteMode: 'pieton' | 'velo' | 'voiture'
): {
  routingMode: 'pieton' | 'velo' | 'voiture';
  visualMode: CompasRouteSegmentMode;
  isGeodesic: boolean;
} {
  const m = (moveStr ?? '').toLowerCase();
  if (km > 900 || /\b(vol|avion|flight)\b/i.test(m)) {
    return { routingMode: 'voiture', visualMode: 'flight', isGeodesic: true };
  }
  if (/\b(bateau|ferry|croisi[eè]re|navire)\b/i.test(m)) {
    return { routingMode: 'voiture', visualMode: 'ferry', isGeodesic: true };
  }
  if (/\b(train|ter|tgv|rail|bus|car|métro|metro)\b/i.test(m)) {
    return { routingMode: 'voiture', visualMode: 'train', isGeodesic: false };
  }
  if (/\b(v[eé]lo|bike|gravel|vtt|cycl)/i.test(m)) {
    return {
      routingMode: km > 300 ? 'voiture' : 'velo',
      visualMode: 'bike',
      isGeodesic: false,
    };
  }
  if (/\b(marche|rando|pied|trail|trek|alpin|raquette|ski)\b/i.test(m)) {
    // Valhalla refuse pedestrian > 100 km réels (~65 km vol d'oiseau) ; au-delà c'est un transfert routier
    if (km > 65) {
      return { routingMode: 'voiture', visualMode: 'car', isGeodesic: false };
    }
    return { routingMode: 'pieton', visualMode: 'trail', isGeodesic: false };
  }
  if (/\b(voiture|van|route|4x4|moto|roadtrip)\b/i.test(m) || km > 35) {
    return { routingMode: 'voiture', visualMode: 'car', isGeodesic: false };
  }
  return {
    routingMode: fallbackRouteMode,
    visualMode:
      fallbackRouteMode === 'velo'
        ? 'bike'
        : fallbackRouteMode === 'voiture'
          ? 'car'
          : 'trail',
    isGeodesic: false,
  };
}

export type RouteLegFn = (
  pts: Array<{ lat: number; lon: number }>,
  mode: 'pieton' | 'velo' | 'voiture'
) => Promise<[number, number][] | null>;

/**
 * Construit la géométrie hybride d'un voyage de 1 à 365 jours :
 * - Chaque tronçon suit STRICTEMENT son type de déplacement (`trail`, `bike`, `car`, `train`, `ferry`, `flight`)
 * - Tronçons intercontinentaux (> 900 km) ou vol/bateau -> arc grand-cercle géodésique (0 appel réseau)
 * - Tronçons terrestres -> vrai routage réseau borné (max 12 appels en parallèle)
 * - Déduplication des hubs multi-nuits consécutifs au même point (< 0.15 km)
 */
export async function buildHybridRouteGeometry(params: {
  days: CompasV6Day[];
  routeMode: 'pieton' | 'velo' | 'voiture';
  routeLegFn: RouteLegFn;
  maxRoutedLegs?: number;
}): Promise<{
  type: 'LineString';
  coordinates: [number, number][];
  segments: CompasRouteSegment[];
} | null> {
  const { days, routeMode, routeLegFn, maxRoutedLegs = 12 } = params;

  const rawPoints = days
    .filter((d) => d.lat != null && d.lon != null && Number.isFinite(d.lat) && Number.isFinite(d.lon))
    .map((d) => ({
      lat: d.lat as number,
      lon: d.lon as number,
      move: d.move ?? '',
    }));

  // Déduplique les étapes consécutives partageant exactement la même base/ville
  const points: typeof rawPoints = [];
  for (const pt of rawPoints) {
    const prev = points[points.length - 1];
    if (!prev || straightLineKm(prev.lat, prev.lon, pt.lat, pt.lon) >= 0.15) {
      points.push(pt);
    }
  }

  if (points.length < 2) return null;

  interface LegJob {
    index: number;
    from: { lat: number; lon: number };
    to: { lat: number; lon: number };
    km: number;
    isGeodesic: boolean;
    mode: 'pieton' | 'velo' | 'voiture';
    visualMode: CompasRouteSegmentMode;
  }

  const jobs: LegJob[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const from = points[i];
    const to = points[i + 1];
    const km = straightLineKm(from.lat, from.lon, to.lat, to.lon);
    const resolved = resolveLegTransportMode(to.move, km, routeMode);
    jobs.push({
      index: i,
      from,
      to,
      km,
      isGeodesic: resolved.isGeodesic,
      mode: resolved.routingMode,
      visualMode: resolved.visualMode,
    });
  }

  // Sélectionne au plus `maxRoutedLegs` tronçons terrestres représentatifs pour rester rapide (< 3s)
  const terrestrialJobs = jobs.filter((j) => !j.isGeodesic && j.km >= 0.2);
  const selectedTerrestrialIdx = new Set(
    sampleStageIndices(terrestrialJobs.length, maxRoutedLegs).map((i) => terrestrialJobs[i].index)
  );

  const legResults = await Promise.all(
    jobs.map(async (job): Promise<CompasRouteSegment> => {
      const fromCoord: [number, number] = [job.from.lon, job.from.lat];
      const toCoord: [number, number] = [job.to.lon, job.to.lat];

      if (job.isGeodesic) {
        const steps = job.km > 3500 ? 24 : 14;
        return {
          mode: job.visualMode,
          coordinates: buildGeodesicArc(fromCoord, toCoord, steps),
        };
      }

      if (selectedTerrestrialIdx.has(job.index)) {
        try {
          const routed = await routeLegFn([job.from, job.to], job.mode);
          if (Array.isArray(routed) && routed.length >= 2) {
            return { mode: job.visualMode, coordinates: routed };
          }
          // Repli routier automatique si le graphe piéton/vélo refuse la distance (ex: Valhalla > 100 km)
          if (job.mode !== 'voiture') {
            const roadFallback = await routeLegFn([job.from, job.to], 'voiture');
            if (Array.isArray(roadFallback) && roadFallback.length >= 2) {
              return { mode: job.visualMode, coordinates: roadFallback };
            }
          }
        } catch {
          // Fallback lisse ci-dessous
        }
      }

      return {
        mode: job.visualMode,
        coordinates: buildSmoothTransferPolyline([fromCoord, toCoord]),
      };
    })
  );

  const merged: [number, number][] = [];
  const segments: CompasRouteSegment[] = [];
  for (const segment of legResults) {
    if (segment.coordinates.length >= 2) {
      const lastSeg = segments[segments.length - 1];
      if (lastSeg && lastSeg.mode === segment.mode) {
        lastSeg.coordinates.push(...segment.coordinates.slice(1));
      } else {
        segments.push({ mode: segment.mode, coordinates: [...segment.coordinates] });
      }
    }
    for (const pt of segment.coordinates) {
      const prev = merged[merged.length - 1];
      if (!prev || Math.abs(prev[0] - pt[0]) > 1e-6 || Math.abs(prev[1] - pt[1]) > 1e-6) {
        merged.push(pt);
      }
    }
  }

  return merged.length >= 2 ? { type: 'LineString', coordinates: merged, segments } : null;
}

export interface DispatchedDayMeta {
  day: number;
  countryCode?: string | null;
  dnaReason?: string | null;
  dnaSourceTag?: string | null;
  petitPlaisir?: string | null;
  move?: string | null;
}

/**
 * Ré-attache sur les jours certifiés par le solveur physique les métadonnées ADN Voyageur
 * (`countryCode`, `dnaReason`, `dnaSourceTag`, `petitPlaisir`) et les modes air/mer intercontinentaux.
 */
export function mergeDispatchedMetadataIntoDays(
  verifiedDays: CompasV6Day[],
  dispatchedMeta: DispatchedDayMeta[]
): CompasV6Day[] {
  if (dispatchedMeta.length === 0) return verifiedDays;
  const byDay = new Map<number, DispatchedDayMeta>();
  for (const m of dispatchedMeta) {
    byDay.set(m.day, m);
  }
  return verifiedDays.map((day) => {
    const meta = byDay.get(day.day);
    if (!meta) return day;
    const preserveMove =
      meta.move && AIR_OR_SEA_MOVE_RE.test(meta.move) ? meta.move : day.move;
    return {
      ...day,
      countryCode: meta.countryCode ?? day.countryCode ?? null,
      dnaReason: meta.dnaReason ?? day.dnaReason ?? null,
      dnaSourceTag: meta.dnaSourceTag ?? day.dnaSourceTag ?? null,
      petitPlaisir: meta.petitPlaisir ?? day.petitPlaisir ?? null,
      move: preserveMove,
    };
  });
}
