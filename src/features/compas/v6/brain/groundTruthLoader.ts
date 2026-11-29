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

/** Parse une date solaire NOAA offline en minutes depuis minuit (UTC+1 approx Europe). */
function daylightForDate(lat: number, lon: number, dateIso: string): {
  sunriseMin: number;
  sunsetMin: number;
  daylightMin: number;
} {
  const date = new Date(`${dateIso}T12:00:00Z`);
  const dl = computeOfflineDaylight(lat, lon, date);
  const sunriseMin = dl.sunrise ? dl.sunrise.getUTCHours() * 60 + dl.sunrise.getUTCMinutes() + 60 : 420;
  const sunsetMin = dl.sunset ? dl.sunset.getUTCHours() * 60 + dl.sunset.getUTCMinutes() + 60 : 1140;
  const daylightMin = Math.max(360, sunsetMin - sunriseMin);
  return { sunriseMin, sunsetMin, daylightMin };
}

/** Charge les prévisions Open-Meteo (gratuit, 0 €, CC-BY 4.0) avec repli saisonnier offline. */
async function fetchOpenMeteoDaily(
  lat: number,
  lon: number,
  startIso: string,
  daysCount: number
): Promise<DailyWeatherWindow[]> {
  const endIso = addDaysIso(startIso, Math.max(0, daysCount - 1));
  const fallbackMonth = Number(startIso.slice(5, 7)) || 6;
  const isWinter = fallbackMonth <= 2 || fallbackMonth === 12;
  const isSummer = fallbackMonth >= 6 && fallbackMonth <= 8;
  const baseMin = isWinter ? -2 : isSummer ? 11 : 5;
  const baseMax = isWinter ? 7 : isSummer ? 23 : 15;

  try {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', lat.toFixed(4));
    url.searchParams.set('longitude', lon.toFixed(4));
    url.searchParams.set(
      'daily',
      'temperature_2m_min,temperature_2m_max,precipitation_sum,windspeed_10m_max'
    );
    url.searchParams.set('start_date', startIso);
    url.searchParams.set('end_date', endIso);
    url.searchParams.set('timezone', 'auto');

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(3_500) });
    if (res.ok) {
      const json = (await res.json()) as {
        daily?: {
          time?: string[];
          temperature_2m_min?: number[];
          temperature_2m_max?: number[];
          precipitation_sum?: number[];
          windspeed_10m_max?: number[];
        };
      };
      const times = json.daily?.time ?? [];
      if (times.length > 0) {
        return times.slice(0, daysCount).map((dateIso, i) => {
          const dl = daylightForDate(lat, lon, dateIso);
          const precip = Number(json.daily?.precipitation_sum?.[i] ?? 0);
          const wind = Number(json.daily?.windspeed_10m_max?.[i] ?? 18);
          return {
            dateIso,
            minTempC: Number(json.daily?.temperature_2m_min?.[i] ?? baseMin),
            maxTempC: Number(json.daily?.temperature_2m_max?.[i] ?? baseMax),
            precipitationMm: precip,
            maxWindKmh: wind,
            stormAfterHour: precip >= 12 || wind >= 60 ? 13 : null,
            ...dl,
            isForecastLive: true,
          };
        });
      }
    }
  } catch {
    // Repli saisonnier silencieux + éphémérides NOAA 100 % offline
  }

  return Array.from({ length: daysCount }, (_, i) => {
    const dateIso = addDaysIso(startIso, i);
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
 * Charge la vérité terrain PostGIS + Open-Meteo + refuges `map_refuges` avant résolution.
 * Coût : 0 € strict (PostGIS local + Open-Meteo gratuit + NOAA offline).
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

  // Requêtes PostGIS en parallèle (tolérantes aux absences de RPC ou lignes)
  const [routesRes, refugesRes, poisRes, weatherByDay] = await Promise.all([
    supabase
      .rpc('compas_search_routes', {
        p_query: intent.destination,
        p_limit: 5,
      })
      .then((r) => (Array.isArray(r.data) ? (r.data as Array<Record<string, unknown>>) : []), () => []),
    supabase
      .from('map_refuges')
      .select('id, name, lat, lon, altitude_m, is_guarded, capacity')
      .gte('lat', destCoord.lat - 0.35)
      .lte('lat', destCoord.lat + 0.35)
      .gte('lon', destCoord.lon - 0.45)
      .lte('lon', destCoord.lon + 0.45)
      .limit(20)
      .then((r) => (Array.isArray(r.data) ? (r.data as Array<Record<string, unknown>>) : []), () => []),
    supabase
      .rpc('geo_pois_around', {
        p_lat: destCoord.lat,
        p_lon: destCoord.lon,
        p_radius_m: 25_000,
        p_limit: 30,
      })
      .then((r) => (Array.isArray(r.data) ? (r.data as Array<Record<string, unknown>>) : []), () => []),
    fetchOpenMeteoDaily(destCoord.lat, destCoord.lon, intent.startDate, intent.durationDays),
  ]);

  // Si un sentier PostGIS existe, on charge ses étapes officielles via `compas_route_stages`
  let postgisStages: GroundTruthStage[] = [];
  const topRouteId = routesRes[0]?.id ? String(routesRes[0].id) : null;
  if (topRouteId) {
    const stageRows = await supabase
      .rpc('compas_route_stages', { p_route_id: topRouteId })
      .then((r) => (Array.isArray(r.data) ? (r.data as Array<Record<string, unknown>>) : []), () => []);
    postgisStages = stageRows.map((row, i): GroundTruthStage => {
      const dist = Number(row.distance_km ?? 14);
      const gain = Number(row.elevation_gain_m ?? 600);
      const loss = Number(row.elevation_loss_m ?? Math.round(gain * 0.92));
      return {
        id: String(row.id ?? `pg-stage-${i + 1}`),
        name: String(row.title ?? row.name ?? `Étape ${i + 1}`),
        lat: Number(row.lat ?? destCoord.lat),
        lon: Number(row.lon ?? destCoord.lon),
        distanceKm: Number.isFinite(dist) && dist > 0 ? dist : 14,
        elevationGainM: Number.isFinite(gain) && gain >= 0 ? gain : 500,
        elevationLossM: Number.isFinite(loss) && loss >= 0 ? loss : 450,
        maxAltitudeM: Number(row.max_altitude_m ?? 1800),
        sacGrade: Number(row.sac_grade ?? 2),
        surface: 'trail',
        waterPointsCount: Number(row.water_points ?? 2),
        maxDryStretchKm: Number(row.max_dry_stretch_km ?? Math.min(dist, 8)),
        shelterAvailable: Boolean(row.stay_name ?? true),
        bivouacAllowed: intent.nights === 'bivouac' || intent.nights === 'mixte',
        resupplyAvailable: i % 2 === 1,
        stayName: row.stay_name ? String(row.stay_name) : null,
        stayKind: intent.nights === 'bivouac' ? 'bivouac' : intent.nights === 'refuge' ? 'refuge' : 'hebergement',
        stayPriceEur: null,
        source: 'postgis',
      };
    });
  }

  const refuges: GroundTruthRefuge[] = refugesRes
    .filter((r) => typeof r.lat === 'number' && typeof r.lon === 'number')
    .map((r) => ({
      id: String(r.id),
      name: String(r.name ?? 'Refuge'),
      lat: Number(r.lat),
      lon: Number(r.lon),
      altitudeM: typeof r.altitude_m === 'number' ? r.altitude_m : null,
      isGuarded: r.is_guarded !== false,
      openMonths: null,
      capacity: typeof r.capacity === 'number' ? r.capacity : null,
    }));

  const waterPoints: GeoCoord[] = [];
  const escapeAnchors: GeoCoord[] = [];
  for (const poi of poisRes) {
    const lat = Number(poi.lat);
    const lon = Number(poi.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const cat = String(poi.category ?? poi.kind ?? '').toLowerCase();
    const label = String(poi.name ?? 'Point terrain');
    if (cat.includes('water') || cat.includes('source') || cat.includes('fontaine')) {
      waterPoints.push({ lat, lon, label });
    } else if (cat.includes('station') || cat.includes('village') || cat.includes('parking') || cat.includes('refuge')) {
      escapeAnchors.push({ lat, lon, label });
    }
  }

  const candidateStages =
    postgisStages.length > 0 ? postgisStages : (params.seedStages ?? []);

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
