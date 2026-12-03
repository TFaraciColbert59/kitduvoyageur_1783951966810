import { NextRequest, NextResponse } from 'next/server';
import { resolveActivityProfile } from '@/features/explorer-v2/specs/resolveActivityProfile';
import {
  resolvePolymorphicActivitySlots,
  type ActivityEnvironmentSnapshot,
} from '@/lib/activity-intelligence';

const FETCH_TIMEOUT_MS = 2600;

async function fetchJsonSafe<T>(url: string): Promise<T | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'LKDV-ActivityIntelligence/1.0' },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface OpenMeteoForecastJson {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    dew_point_2m?: number;
    precipitation?: number;
    cloud_cover?: number;
    wind_speed_10m?: number;
    wind_gusts_10m?: number;
  };
  daily?: {
    precipitation_sum?: number[];
    uv_index_max?: number[];
  };
}

interface OpenMeteoMarineJson {
  current?: {
    wave_height?: number;
    wave_period?: number;
    swell_wave_height?: number;
    swell_wave_period?: number;
    sea_surface_temperature?: number;
  };
}

interface OpenMeteoFloodJson {
  daily?: {
    river_discharge?: number[];
  };
}

interface OpenMeteoAirJson {
  current?: {
    european_aqi?: number;
  };
}

interface OverpassWebcamJson {
  elements?: Array<{
    tags?: Record<string, string | undefined>;
  }>;
}

/**
 * GET /api/explorer/v2/activity-conditions?slug=surf_shortboard_longboard&lat=43.68&lng=-1.44
 *
 * Agrégateur 100 % gratuit (0 €, sans clé API) :
 * - Open-Meteo Forecast (vent, rafales, pluie J-7..J0, point de rosée, nébulosité, UV)
 * - Open-Meteo Marine (houle Hs/Tp, température surface mer) si activité marine/aquatique
 * - Open-Meteo GloFAS Flood (débit rivière m³/s) si eau vive / canyon / packraft / pêche
 * - Open-Meteo Air Quality (AQI européen)
 * - Overpass OSM (webcams publiques côtières / montagne dans un rayon de 12 km)
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const slugParam = searchParams.get('slug') ?? 'hiking';
  const lat = Number(searchParams.get('lat'));
  const lng = Number(searchParams.get('lng'));

  const profile = resolveActivityProfile(slugParam);
  const slug = profile.identity.slugId;

  const hasValidCoords =
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;

  if (!hasValidCoords) {
    const briefing = resolvePolymorphicActivitySlots(slug, {});
    return NextResponse.json(
      { ok: true, source: 'offline_deterministic', snapshot: {}, briefing },
      { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900' } },
    );
  }

  const needsMarine =
    profile.identity.environment === 'water' ||
    profile.identity.familyId === 'nautical_wind_glide' ||
    profile.identity.familyId === 'swimming_aquatic';

  const needsRiverFlood =
    slug === 'canyoning' ||
    slug === 'kayak_whitewater' ||
    slug === 'packraft' ||
    slug === 'canoe_bivouac' ||
    slug === 'angling_fishing';

  const needsWebcams =
    needsMarine ||
    profile.identity.familyId === 'snow_winter' ||
    profile.identity.familyId === 'alpinism_vertical';

  const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=temperature_2m,relative_humidity_2m,dew_point_2m,precipitation,cloud_cover,wind_speed_10m,wind_gusts_10m&daily=precipitation_sum,uv_index_max&past_days=10&forecast_days=1&timezone=auto`;
  const marineUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=wave_height,wave_period,swell_wave_height,swell_wave_period,sea_surface_temperature`;
  const floodUrl = `https://flood-api.open-meteo.com/v1/flood?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&daily=river_discharge&forecast_days=1`;
  const airUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=european_aqi`;

  const overpassQuery = `[out:json][timeout:2];node["contact:webcam"](around:12000,${lat.toFixed(3)},${lng.toFixed(3)});out tags 5;`;
  const webcamUrl = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`;

  const [forecast, marine, flood, air, webcams] = await Promise.all([
    fetchJsonSafe<OpenMeteoForecastJson>(forecastUrl),
    needsMarine ? fetchJsonSafe<OpenMeteoMarineJson>(marineUrl) : Promise.resolve(null),
    needsRiverFlood ? fetchJsonSafe<OpenMeteoFloodJson>(floodUrl) : Promise.resolve(null),
    fetchJsonSafe<OpenMeteoAirJson>(airUrl),
    needsWebcams ? fetchJsonSafe<OverpassWebcamJson>(webcamUrl) : Promise.resolve(null),
  ]);

  const dailyPrecip = forecast?.daily?.precipitation_sum ?? [];
  const len = dailyPrecip.length;
  const precipLast24hMm = len >= 1 ? (dailyPrecip[len - 1] ?? 0) : 0;
  const precipLast72hMm =
    len >= 3
      ? (dailyPrecip[len - 1] ?? 0) + (dailyPrecip[len - 2] ?? 0) + (dailyPrecip[len - 3] ?? 0)
      : precipLast24hMm;
  const rain6to11DaysAgoMm = dailyPrecip
    .slice(0, Math.max(0, len - 5))
    .reduce((sum, v) => sum + (v ?? 0), 0);

  const camElements = webcams?.elements ?? [];
  const firstCamUrl =
    camElements
      .map((e) => e.tags?.['contact:webcam'] ?? e.tags?.url ?? null)
      .find((u): u is string => Boolean(u && u.startsWith('http'))) ?? null;

  const snapshot: ActivityEnvironmentSnapshot = {
    tempC: forecast?.current?.temperature_2m,
    humidityPct: forecast?.current?.relative_humidity_2m,
    dewPointC: forecast?.current?.dew_point_2m,
    cloudCoverPct: forecast?.current?.cloud_cover,
    windKmh: forecast?.current?.wind_speed_10m,
    windGustKmh: forecast?.current?.wind_gusts_10m,
    precipLast24hMm,
    precipLast72hMm,
    rain6to11DaysAgoMm,
    uvIndex: forecast?.daily?.uv_index_max?.[len - 1],
    aqiEu: air?.current?.european_aqi,
    swellHeightM: marine?.current?.swell_wave_height ?? marine?.current?.wave_height,
    swellPeriodS: marine?.current?.swell_wave_period ?? marine?.current?.wave_period,
    waterTempC: marine?.current?.sea_surface_temperature,
    riverDischargeM3s: flood?.daily?.river_discharge?.[0],
    publicWebcamsCount: camElements.length,
    publicWebcamUrl: firstCamUrl,
  };

  const briefing = resolvePolymorphicActivitySlots(slug, snapshot);

  return NextResponse.json(
    {
      ok: true,
      source: forecast ? 'open_meteo_zero_euro' : 'offline_fallback',
      snapshot,
      briefing,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1800',
      },
    },
  );
}
