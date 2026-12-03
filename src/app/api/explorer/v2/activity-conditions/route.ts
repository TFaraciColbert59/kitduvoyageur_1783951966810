import { NextRequest, NextResponse } from 'next/server';
import { resolveActivityProfile } from '@/features/explorer-v2/specs/resolveActivityProfile';
import {
  resolvePolymorphicActivitySlots,
  type ActivityEnvironmentSnapshot,
  type HourlyTerrainForecastPoint,
} from '@/lib/activity-intelligence';

const FETCH_TIMEOUT_MS = 3000;

async function fetchJsonSafe<T>(url: string): Promise<T | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'LKDV-ActivityIntelligence/2.0' },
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
  elevation?: number;
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    dew_point_2m?: number;
    precipitation?: number;
    cloud_cover?: number;
    surface_pressure?: number;
    wind_speed_10m?: number;
    wind_gusts_10m?: number;
    wind_direction_10m?: number;
    snowfall?: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: number[];
    precipitation_probability?: number[];
    wind_speed_10m?: number[];
    wind_gusts_10m?: number[];
    freezing_level_height?: number[];
    snow_depth?: number[];
    snowfall?: number[];
    visibility?: number[];
    soil_moisture_0_to_7cm?: number[];
  };
  daily?: {
    precipitation_sum?: number[];
    snowfall_sum?: number[];
    uv_index_max?: number[];
    sunrise?: string[];
    sunset?: string[];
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
    pm2_5?: number;
    ozone?: number;
  };
}

interface OverpassWebcamJson {
  elements?: Array<{
    tags?: Record<string, string | undefined>;
  }>;
}

function extractHm(iso?: string): string | undefined {
  if (!iso) return undefined;
  const idx = iso.indexOf('T');
  if (idx === -1) return undefined;
  return iso.slice(idx + 1, idx + 6);
}

/**
 * GET /api/explorer/v2/activity-conditions?slug=ski_touring&lat=45.92&lng=6.87
 *
 * Agrégateur terrain haute précision 100 % gratuit (0 €, sans clé API) :
 * - Open-Meteo Forecast (altitude réelle, vent & direction °, pression baro hPa, isotherme 0 °C officiel,
 *   neige au sol cm, visibilité m, humidité sol 0-7 cm, prévision horaire 6h, lever/coucher soleil)
 * - Open-Meteo Marine (houle Hs/Tp, température surface mer)
 * - Open-Meteo GloFAS Flood (débit rivière m³/s)
 * - Open-Meteo Air Quality (AQI européen, PM2.5, Ozone)
 * - Overpass OSM (webcams publiques dans un rayon de 15 km)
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
    profile.identity.familyId === 'alpinism_vertical' ||
    slug === 'road_cycling';

  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,precipitation,cloud_cover,surface_pressure,wind_speed_10m,wind_gusts_10m,wind_direction_10m,snowfall` +
    `&hourly=temperature_2m,precipitation_probability,wind_speed_10m,wind_gusts_10m,freezing_level_height,snow_depth,snowfall,visibility,soil_moisture_0_to_7cm` +
    `&daily=precipitation_sum,snowfall_sum,uv_index_max,sunrise,sunset&past_days=3&forecast_days=2&timezone=auto`;
  const marineUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=wave_height,wave_period,swell_wave_height,swell_wave_period,sea_surface_temperature`;
  const floodUrl = `https://flood-api.open-meteo.com/v1/flood?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&daily=river_discharge&forecast_days=1`;
  const airUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=european_aqi,pm2_5,ozone`;

  const overpassQuery = `[out:json][timeout:2];node["contact:webcam"](around:15000,${lat.toFixed(3)},${lng.toFixed(3)});out tags 5;`;
  const webcamUrl = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`;

  const [forecast, marine, flood, air, webcams] = await Promise.all([
    fetchJsonSafe<OpenMeteoForecastJson>(forecastUrl),
    needsMarine ? fetchJsonSafe<OpenMeteoMarineJson>(marineUrl) : Promise.resolve(null),
    needsRiverFlood ? fetchJsonSafe<OpenMeteoFloodJson>(floodUrl) : Promise.resolve(null),
    fetchJsonSafe<OpenMeteoAirJson>(airUrl),
    needsWebcams ? fetchJsonSafe<OverpassWebcamJson>(webcamUrl) : Promise.resolve(null),
  ]);

  const dailyPrecip = forecast?.daily?.precipitation_sum ?? [];
  // Avec past_days=3 & forecast_days=2, index 3 = aujourd'hui
  const todayIdx = Math.min(3, Math.max(0, dailyPrecip.length - 1));
  const precipLast24hMm = dailyPrecip[todayIdx] ?? 0;
  const precipLast72hMm =
    (dailyPrecip[todayIdx] ?? 0) +
    (dailyPrecip[Math.max(0, todayIdx - 1)] ?? 0) +
    (dailyPrecip[Math.max(0, todayIdx - 2)] ?? 0);
  const snowfall24hCm = forecast?.daily?.snowfall_sum?.[todayIdx] ?? 0;

  // Localisation de l'heure courante dans la série horaire Open-Meteo
  const hourlyTimes = forecast?.hourly?.time ?? [];
  const currentIsoHour = forecast?.current?.time?.slice(0, 13) ?? '';
  let nowHourIdx = hourlyTimes.findIndex((t) => t.startsWith(currentIsoHour));
  if (nowHourIdx < 0) nowHourIdx = Math.min(hourlyTimes.length - 1, 72);

  const freezingLevelM =
    nowHourIdx >= 0 ? forecast?.hourly?.freezing_level_height?.[nowHourIdx] : undefined;
  const snowDepthM = nowHourIdx >= 0 ? forecast?.hourly?.snow_depth?.[nowHourIdx] : undefined;
  const snowDepthCm =
    typeof snowDepthM === 'number' && Number.isFinite(snowDepthM)
      ? Math.round(snowDepthM * 100)
      : undefined;
  const visibilityM = nowHourIdx >= 0 ? forecast?.hourly?.visibility?.[nowHourIdx] : undefined;
  const soilMoistureM3 =
    nowHourIdx >= 0 ? forecast?.hourly?.soil_moisture_0_to_7cm?.[nowHourIdx] : undefined;

  const hourly6h: HourlyTerrainForecastPoint[] = [];
  if (nowHourIdx >= 0 && forecast?.hourly) {
    for (let offset = 0; offset < 6; offset++) {
      const idx = nowHourIdx + offset;
      const rawTime = hourlyTimes[idx];
      if (!rawTime) break;
      const hh = rawTime.slice(11, 13);
      hourly6h.push({
        hourLabel: `${hh}h`,
        tempC: Number((forecast.hourly.temperature_2m?.[idx] ?? 0).toFixed(1)),
        windKmh: Math.round(forecast.hourly.wind_speed_10m?.[idx] ?? 0),
        gustKmh: Math.round(forecast.hourly.wind_gusts_10m?.[idx] ?? 0),
        precipProbPct: Math.round(forecast.hourly.precipitation_probability?.[idx] ?? 0),
        freezingLevelM:
          typeof forecast.hourly.freezing_level_height?.[idx] === 'number'
            ? Math.round(forecast.hourly.freezing_level_height[idx])
            : undefined,
        snowfallCm:
          typeof forecast.hourly.snowfall?.[idx] === 'number'
            ? Number(forecast.hourly.snowfall[idx].toFixed(1))
            : undefined,
      });
    }
  }

  const camElements = webcams?.elements ?? [];
  const firstCamUrl =
    camElements
      .map((e) => e.tags?.['contact:webcam'] ?? e.tags?.url ?? null)
      .find((u): u is string => Boolean(u && u.startsWith('http'))) ?? null;

  const snapshot: ActivityEnvironmentSnapshot = {
    elevationM: typeof forecast?.elevation === 'number' ? Math.round(forecast.elevation) : undefined,
    tempC: forecast?.current?.temperature_2m,
    apparentTempC: forecast?.current?.apparent_temperature,
    humidityPct: forecast?.current?.relative_humidity_2m,
    dewPointC: forecast?.current?.dew_point_2m,
    cloudCoverPct: forecast?.current?.cloud_cover,
    surfacePressureHpa:
      typeof forecast?.current?.surface_pressure === 'number'
        ? Math.round(forecast.current.surface_pressure)
        : undefined,
    windKmh: forecast?.current?.wind_speed_10m,
    windGustKmh: forecast?.current?.wind_gusts_10m,
    windDirectionDeg:
      typeof forecast?.current?.wind_direction_10m === 'number'
        ? Math.round(forecast.current.wind_direction_10m)
        : undefined,
    visibilityM: typeof visibilityM === 'number' ? Math.round(visibilityM) : undefined,
    freezingLevelM: typeof freezingLevelM === 'number' ? Math.round(freezingLevelM) : undefined,
    snowDepthCm,
    snowfall24hCm: Number(snowfall24hCm.toFixed(1)),
    soilMoistureM3:
      typeof soilMoistureM3 === 'number' ? Number(soilMoistureM3.toFixed(2)) : undefined,
    precipLast24hMm: Number(precipLast24hMm.toFixed(1)),
    precipLast72hMm: Number(precipLast72hMm.toFixed(1)),
    uvIndex: forecast?.daily?.uv_index_max?.[todayIdx],
    sunriseHm: extractHm(forecast?.daily?.sunrise?.[todayIdx]),
    sunsetHm: extractHm(forecast?.daily?.sunset?.[todayIdx]),
    hourly6h: hourly6h.length > 0 ? hourly6h : undefined,
    aqiEu: air?.current?.european_aqi,
    pm25UgM3:
      typeof air?.current?.pm2_5 === 'number' ? Number(air.current.pm2_5.toFixed(1)) : undefined,
    ozoneUgM3:
      typeof air?.current?.ozone === 'number' ? Math.round(air.current.ozone) : undefined,
    swellHeightM: marine?.current?.swell_wave_height ?? marine?.current?.wave_height,
    swellPeriodS: marine?.current?.swell_wave_period ?? marine?.current?.wave_period,
    waterTempC: marine?.current?.sea_surface_temperature,
    riverDischargeM3s: flood?.daily?.river_discharge?.[0],
    publicWebcamsCount: camElements.length,
    publicWebcamUrl: firstCamUrl,
    dataSourceLabel: forecast ? 'Open-Meteo live' : 'Estimation hors-ligne',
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
