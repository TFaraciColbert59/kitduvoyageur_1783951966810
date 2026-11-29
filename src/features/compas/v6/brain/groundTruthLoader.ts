import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { computeOfflineDaylight } from '@/features/explorer-v2/adaptive/environment';
import { straightLineKm } from '../engine/realPlanAssembler';
import type { ResolvedTripIntent } from '../engine/deductionEngine';
import type { CompasV6BookingOffer } from '../types';
import type {
  DailyWeatherWindow,
  GeoCoord,
  GroundTruthBundle,
  GroundTruthRefuge,
  GroundTruthStage,
} from './types';

function addDaysIso(startIso: string, delta: number): string {
  const d = new Date(`${startIso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return startIso;
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function estimateApproachWindow(
  approachKm: number,
  carFree: boolean
): { mode: 'flight' | 'train' | 'car' | 'foot'; durationMin: number } {
  if (approachKm <= 15) return { mode: 'foot', durationMin: Math.round(approachKm * 12) };
  if (approachKm > 850) {
    return { mode: 'flight', durationMin: Math.round(180 + (approachKm / 780) * 60) };
  }
  if (carFree || approachKm > 320) {
    return { mode: 'train', durationMin: Math.round(45 + (approachKm / 145) * 60) };
  }
  return { mode: 'car', durationMin: Math.round(25 + (approachKm / 85) * 60) };
}

/** Calcule le décalage solaire approximatif en minutes selon la longitude (sans UTC+1 figé). */
function approxSolarOffsetMin(lon: number): number {
  return Math.round(lon / 15) * 60;
}

/** Parse une date solaire NOAA offline en minutes locales solaires depuis minuit. */
function daylightForDate(lat: number, lon: number, dateIso: string): {
  sunriseMin: number;
  sunsetMin: number;
  daylightMin: number;
} {
  const date = new Date(`${dateIso}T12:00:00Z`);
  const dl = computeOfflineDaylight(lat, lon, date);
  const tzOffset = approxSolarOffsetMin(lon);
  const sunriseMin = dl.sunrise
    ? Math.max(240, Math.min(600, dl.sunrise.getUTCHours() * 60 + dl.sunrise.getUTCMinutes() + tzOffset))
    : 420;
  const sunsetMin = dl.sunset
    ? Math.max(960, Math.min(1380, dl.sunset.getUTCHours() * 60 + dl.sunset.getUTCMinutes() + tzOffset))
    : 1140;
  const daylightMin = Math.max(360, sunsetMin - sunriseMin);
  return { sunriseMin, sunsetMin, daylightMin };
}

const MONTH_NAME_TO_NUM: Record<string, number> = {
  jan: 1, janvier: 1, january: 1,
  fev: 2, fév: 2, fevrier: 2, février: 2, feb: 2, february: 2,
  mar: 3, mars: 3, march: 3,
  avr: 4, avril: 4, apr: 4, april: 4,
  mai: 5, may: 5,
  juin: 6, jun: 6, june: 6,
  juil: 7, juillet: 7, jul: 7, july: 7,
  aou: 8, aoû: 8, aout: 8, août: 8, aug: 8, august: 8,
  sep: 9, sept: 9, septembre: 9, september: 9,
  oct: 10, octobre: 10, october: 10,
  nov: 11, novembre: 11, november: 11,
  dec: 12, déc: 12, decembre: 12, décembre: 12, december: 12,
};

/** Parse `map_refuges.open_months` (TEXT[] SQL) en liste de mois 1..12. */
export function parseOpenMonths(raw: unknown): number[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const months = new Set<number>();
  for (const item of raw) {
    if (typeof item === 'number' && item >= 1 && item <= 12) {
      months.add(Math.round(item));
      continue;
    }
    const s = String(item ?? '').trim().toLowerCase();
    const asNum = Number(s);
    if (Number.isInteger(asNum) && asNum >= 1 && asNum <= 12) {
      months.add(asNum);
    } else if (MONTH_NAME_TO_NUM[s]) {
      months.add(MONTH_NAME_TO_NUM[s]);
    }
  }
  return months.size > 0 ? Array.from(months).sort((a, b) => a - b) : null;
}

/**
 * Charge les prévisions MET Norway (`api.met.no`, CC BY 4.0, usage commercial autorisé à 0 €).
 * Remplace Open-Meteo gratuit (qui est réservé au non-commercial).
 * Repli saisonnier + éphémérides NOAA 100 % offline si indisponible.
 */
async function fetchMetNorwayDaily(
  lat: number,
  lon: number,
  startIso: string,
  daysCount: number
): Promise<DailyWeatherWindow[]> {
  const fallbackMonth = Number(startIso.slice(5, 7)) || 6;
  const isWinter = fallbackMonth <= 2 || fallbackMonth === 12;
  const isSummer = fallbackMonth >= 6 && fallbackMonth <= 8;
  const baseMin = isWinter ? -2 : isSummer ? 11 : 5;
  const baseMax = isWinter ? 7 : isSummer ? 23 : 15;

  const targetDates = Array.from({ length: daysCount }, (_, i) => addDaysIso(startIso, i));

  try {
    const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'LeKitDuVoyageur/1.0 (+https://lekitduvoyageur.fr)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(3_500),
    });

    if (res.ok) {
      const json = (await res.json()) as {
        properties?: {
          timeseries?: Array<{
            time?: string;
            data?: {
              instant?: { details?: { air_temperature?: number; wind_speed?: number } };
              next_6_hours?: { details?: { precipitation_amount?: number } };
              next_1_hours?: { details?: { precipitation_amount?: number } };
            };
          }>;
        };
      };

      const series = json.properties?.timeseries ?? [];
      if (series.length > 0) {
        const byDate = new Map<
          string,
          { minT: number; maxT: number; maxWindKmh: number; precipMm: number; stormHour: number | null }
        >();
        for (const entry of series) {
          const iso = entry.time?.slice(0, 10);
          const hour = Number(entry.time?.slice(11, 13) ?? 12);
          if (!iso) continue;
          const temp = entry.data?.instant?.details?.air_temperature;
          const windMs = entry.data?.instant?.details?.wind_speed ?? 0;
          const windKmh = windMs * 3.6;
          const precip =
            entry.data?.next_1_hours?.details?.precipitation_amount ??
            entry.data?.next_6_hours?.details?.precipitation_amount ??
            0;

          const cur = byDate.get(iso) ?? {
            minT: Infinity,
            maxT: -Infinity,
            maxWindKmh: 0,
            precipMm: 0,
            stormHour: null,
          };
          if (typeof temp === 'number') {
            cur.minT = Math.min(cur.minT, temp);
            cur.maxT = Math.max(cur.maxT, temp);
          }
          cur.maxWindKmh = Math.max(cur.maxWindKmh, windKmh);
          cur.precipMm += precip;
          if ((windKmh >= 60 || precip >= 8) && (cur.stormHour == null || hour < cur.stormHour)) {
            cur.stormHour = hour;
          }
          byDate.set(iso, cur);
        }

        return targetDates.map((dateIso) => {
          const dl = daylightForDate(lat, lon, dateIso);
          const agg = byDate.get(dateIso);
          if (!agg || !Number.isFinite(agg.minT)) {
            return {
              dateIso,
              minTempC: baseMin,
              maxTempC: baseMax,
              precipitationMm: 0,
              maxWindKmh: 20,
              stormAfterHour: null,
              ...dl,
              isForecastLive: false,
            };
          }
          return {
            dateIso,
            minTempC: Number(agg.minT.toFixed(1)),
            maxTempC: Number(agg.maxT.toFixed(1)),
            precipitationMm: Number(agg.precipMm.toFixed(1)),
            maxWindKmh: Math.round(agg.maxWindKmh),
            stormAfterHour: agg.stormHour,
            ...dl,
            isForecastLive: true,
          };
        });
      }
    }
  } catch {
    // Repli saisonnier + éphémérides NOAA 100 % offline
  }

  return targetDates.map((dateIso) => {
    const dl = daylightForDate(lat, lon, dateIso);
    return {
      dateIso,
      minTempC: baseMin,
      maxTempC: baseMax,
      precipitationMm: 0,
      maxWindKmh: 20,
      stormAfterHour: null,
      ...dl,
      isForecastLive: false,
    };
  });
}

/**
 * Charge la vérité terrain PostGIS (contrats SQL exacts vérifiés) + MET Norway (CC BY 4.0, 0 € commercial).
 * Contrats SQL vérifiés :
 * - `compas_search_routes` -> `route_id` (bigint)
 * - `compas_route_stages(p_route_id, p_days)` -> `day, start_lat, start_lng, end_lat, end_lng, distance_km, elevation_gain_m, elevation_loss_m`
 * - `map_refuges` -> `id, name, lat, lng, altitude_m, is_staffed, open_months, capacity, price_per_night`
 * - `map_water_points` -> `id, name, lat, lng, is_potable, is_seasonal`
 * - `geo_pois_around` -> `{ covered: boolean, rows: [...] }` (rayon plafonné à 5 000 m)
 */
export async function loadGroundTruthBundle(params: {
  supabase: SupabaseClient;
  intent: ResolvedTripIntent;
  originCoord: GeoCoord;
  destCoord: GeoCoord;
  seedStages?: GroundTruthStage[];
  morOffers?: CompasV6BookingOffer[];
}): Promise<GroundTruthBundle> {
  const { supabase, intent, originCoord, destCoord } = params;
  const approachKm = Math.round(
    straightLineKm(originCoord.lat, originCoord.lon, destCoord.lat, destCoord.lon)
  );
  const approach = estimateApproachWindow(approachKm, intent.carFree);

  const [routesRes, refugesRes, waterRes, poisRaw, bivouacLegalRes, weatherByDay] = await Promise.all([
    supabase
      .rpc('compas_search_routes', {
        p_lat: destCoord.lat,
        p_lng: destCoord.lon,
        p_radius_km: 80,
        p_query: intent.destination,
        p_limit: 5,
      })
      .then((r) => (Array.isArray(r.data) ? (r.data as Array<Record<string, unknown>>) : []), () => []),
    supabase
      .from('map_refuges')
      .select('id, name, lat, lng, altitude_m, is_staffed, open_months, capacity, price_per_night')
      .gte('lat', destCoord.lat - 0.35)
      .lte('lat', destCoord.lat + 0.35)
      .gte('lng', destCoord.lon - 0.45)
      .lte('lng', destCoord.lon + 0.45)
      .limit(30)
      .then((r) => (Array.isArray(r.data) ? (r.data as Array<Record<string, unknown>>) : []), () => []),
    supabase
      .from('map_water_points')
      .select('id, name, lat, lng, is_potable, is_seasonal')
      .gte('lat', destCoord.lat - 0.35)
      .lte('lat', destCoord.lat + 0.35)
      .gte('lng', destCoord.lon - 0.45)
      .lte('lng', destCoord.lon + 0.45)
      .limit(40)
      .then((r) => (Array.isArray(r.data) ? (r.data as Array<Record<string, unknown>>) : []), () => []),
    supabase
      .rpc('geo_pois_around', {
        p_lat: destCoord.lat,
        p_lon: destCoord.lon,
        p_radius_m: 5_000,
        p_limit: 60,
      })
      .then((r) => r.data as unknown, () => null),
    supabase
      .rpc('compas_check_bivouac_legal', {
        p_lat: destCoord.lat,
        p_lon: destCoord.lon,
      })
      .then((r) => (Array.isArray(r.data) && r.data[0] ? (r.data[0] as Record<string, unknown>) : null), () => null),
    fetchMetNorwayDaily(destCoord.lat, destCoord.lon, intent.startDate, intent.durationDays),
  ]);

  const bivouacStatus = bivouacLegalRes ? String(bivouacLegalRes.status ?? 'unknown') : 'unknown';
  const bivouacAllowedByLaw = bivouacStatus === 'allowed' || bivouacStatus === 'restricted';

  // Lecture correcte de `route_id` (bigint SQL) et appel de `compas_route_stages(p_route_id, p_days)`
  let postgisStages: GroundTruthStage[] = [];
  const rawRouteId = routesRes[0]?.route_id ?? routesRes[0]?.id;
  const topRouteId = rawRouteId != null ? Number(rawRouteId) : null;
  if (topRouteId != null && Number.isFinite(topRouteId)) {
    const stageRows = await supabase
      .rpc('compas_route_stages', {
        p_route_id: topRouteId,
        p_days: intent.durationDays,
      })
      .then((r) => (Array.isArray(r.data) ? (r.data as Array<Record<string, unknown>>) : []), () => []);

    postgisStages = stageRows.map((row, i): GroundTruthStage => {
      const dist = Number(row.distance_km ?? 14);
      const gain = Number(row.elevation_gain_m ?? 600);
      const loss = Number(row.elevation_loss_m ?? Math.round(gain * 0.92));
      const startLat = Number(row.start_lat ?? row.lat ?? destCoord.lat);
      const startLon = Number(row.start_lng ?? row.lon ?? destCoord.lon);
      const endLat = Number(row.end_lat ?? row.lat ?? destCoord.lat);
      const endLon = Number(row.end_lng ?? row.lon ?? destCoord.lon);
      return {
        id: `pg-route-${topRouteId}-day-${Number(row.day ?? i + 1)}`,
        name: `${String(routesRes[0]?.name ?? intent.destination)} — Étape ${Number(row.day ?? i + 1)}`,
        startLat,
        startLon,
        lat: endLat,
        lon: endLon,
        distanceKm: Number.isFinite(dist) && dist > 0 ? dist : 14,
        elevationGainM: Number.isFinite(gain) && gain >= 0 ? gain : 500,
        elevationLossM: Number.isFinite(loss) && loss >= 0 ? loss : 450,
        maxAltitudeM: 1800,
        sacGrade: 2,
        surface: 'trail',
        waterPointsCount: 0, // sera enrichi par les vrais points d'eau PostGIS ci-dessous
        maxDryStretchKm: dist,
        shelterAvailable: false,
        bivouacAllowed: bivouacAllowedByLaw,
        resupplyAvailable: i % 2 === 1,
        stayName: null,
        stayKind:
          intent.nights === 'bivouac'
            ? 'bivouac'
            : intent.nights === 'refuge'
              ? 'refuge'
              : 'hebergement',
        stayPriceEur: null,
        source: 'postgis',
      };
    });
  }

  const refuges: GroundTruthRefuge[] = refugesRes
    .filter((r) => Number.isFinite(Number(r.lat)) && Number.isFinite(Number(r.lng ?? r.lon)))
    .map((r) => ({
      id: String(r.id),
      name: String(r.name ?? 'Refuge'),
      lat: Number(r.lat),
      lon: Number(r.lng ?? r.lon),
      altitudeM: r.altitude_m != null ? Number(r.altitude_m) : null,
      isGuarded: r.is_staffed === true,
      openMonths: parseOpenMonths(r.open_months),
      capacity: r.capacity != null ? Number(r.capacity) : null,
    }));

  const waterPoints: GeoCoord[] = waterRes
    .filter(
      (w) =>
        Number.isFinite(Number(w.lat)) &&
        Number.isFinite(Number(w.lng ?? w.lon)) &&
        w.is_potable !== false
    )
    .map((w) => ({
      lat: Number(w.lat),
      lon: Number(w.lng ?? w.lon),
      label: String(w.name ?? 'Point d’eau potable'),
    }));

  const escapeAnchors: GeoCoord[] = [];
  // Parsing exact du contrat SQL `geo_pois_around` -> `{ covered: boolean, rows: [...] }`
  const poiRows: Array<Record<string, unknown>> = Array.isArray(poisRaw)
    ? (poisRaw as Array<Record<string, unknown>>)
    : poisRaw && typeof poisRaw === 'object' && Array.isArray((poisRaw as { rows?: unknown }).rows)
      ? ((poisRaw as { rows: Array<Record<string, unknown>> }).rows)
      : [];

  for (const poi of poiRows) {
    const lat = Number(poi.lat);
    const lon = Number(poi.lon ?? poi.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const cat = String(poi.subtype ?? poi.category ?? poi.kind ?? '').toLowerCase();
    const label = String(poi.name ?? 'Point terrain');
    if (cat.includes('water') || cat.includes('spring') || cat.includes('fountain') || cat.includes('source')) {
      waterPoints.push({ lat, lon, label });
    } else if (
      cat.includes('station') ||
      cat.includes('village') ||
      cat.includes('parking') ||
      cat.includes('hut') ||
      cat.includes('refuge') ||
      cat.includes('camp')
    ) {
      escapeAnchors.push({ lat, lon, label });
    }
  }

  // Enrichir les étapes PostGIS avec les vrais points d'eau / refuges proches (<= 3 km)
  const enrichedPostgisStages = postgisStages.map((stage) => {
    const nearbyWater = waterPoints.filter(
      (w) => straightLineKm(stage.lat, stage.lon, w.lat, w.lon) <= 3.5
    ).length;
    const nearbyRefuge = refuges.find(
      (r) => straightLineKm(stage.lat, stage.lon, r.lat, r.lon) <= 3.5
    );
    return {
      ...stage,
      waterPointsCount: nearbyWater,
      maxDryStretchKm: nearbyWater > 0 ? Number((stage.distanceKm / (nearbyWater + 1)).toFixed(1)) : stage.distanceKm,
      shelterAvailable: Boolean(nearbyRefuge),
      stayName: nearbyRefuge ? nearbyRefuge.name : stage.stayName,
    };
  });

  const candidateStages =
    enrichedPostgisStages.length > 0 ? enrichedPostgisStages : (params.seedStages ?? []);

  return {
    originCoord,
    destCoord,
    approachKm,
    approachDurationMin: approach.durationMin,
    egressDurationMin: approach.durationMin,
    approachMode: approach.mode,
    candidateStages,
    refuges,
    waterPoints,
    escapeAnchors,
    morOffers: params.morOffers ?? [],
    weatherByDay,
  };
}
