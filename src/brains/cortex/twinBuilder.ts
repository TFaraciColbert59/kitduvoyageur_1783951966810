import type { ExplorerTwinV1, TwinGearSummary, TwinKinematicAggregate } from './types';

export const TWIN_MAX_BYTES = 8192;

export interface TwinSessionSample {
  sourceOrigin: 'lkdv_native' | 'garmin_fit' | 'coros_fit' | 'suunto_fit' | 'healthkit' | 'gpx_import' | 'manual' | 'strava_api';
  distanceKm: number;
  elevationGainM: number;
  durationMin: number;
  paceFlatKmh?: number | null;
  climbMPerHour?: number | null;
}

export interface BuildExplorerTwinInput {
  userId: string;
  level: ExplorerTwinV1['level'];
  archetype: ExplorerTwinV1['archetype'];
  sessions: readonly TwinSessionSample[];
  gearSummary: TwinGearSummary;
  wishes: readonly string[];
  clubs: readonly string[];
  pokedexKingdoms: readonly string[];
  typicalDailyBudgetEur: number;
  nowIso?: string;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function aggregateSessions(
  sessions: readonly TwinSessionSample[],
  level: ExplorerTwinV1['level']
): TwinKinematicAggregate {
  const defaultFlat = level === 'aguerri' ? 5.1 : level === 'debut' ? 3.5 : 4.2;
  const defaultClimb = level === 'aguerri' ? 450 : level === 'debut' ? 260 : 340;

  if (sessions.length === 0) {
    return {
      sessionCount: 0,
      totalDistanceKm: 0,
      totalElevationGainM: 0,
      avgFlatKmh: defaultFlat,
      avgClimbMPerHour: defaultClimb,
    };
  }

  let totalDistanceKm = 0;
  let totalElevationGainM = 0;
  let flatSum = 0;
  let flatCount = 0;
  let climbSum = 0;
  let climbCount = 0;

  for (const s of sessions) {
    const dist = Number.isFinite(s.distanceKm) && s.distanceKm > 0 ? s.distanceKm : 0;
    const elev = Number.isFinite(s.elevationGainM) && s.elevationGainM > 0 ? s.elevationGainM : 0;
    const durH = Number.isFinite(s.durationMin) && s.durationMin > 0 ? s.durationMin / 60 : 0;
    totalDistanceKm += dist;
    totalElevationGainM += elev;

    const flat =
      typeof s.paceFlatKmh === 'number' && Number.isFinite(s.paceFlatKmh) && s.paceFlatKmh > 0
        ? s.paceFlatKmh
        : durH > 0 && dist > 0
          ? dist / durH
          : null;
    if (flat !== null) {
      flatSum += Math.max(1.5, Math.min(18, flat));
      flatCount += 1;
    }

    const climb =
      typeof s.climbMPerHour === 'number' && Number.isFinite(s.climbMPerHour) && s.climbMPerHour > 0
        ? s.climbMPerHour
        : durH > 0 && elev > 0
          ? elev / durH
          : null;
    if (climb !== null) {
      climbSum += Math.max(120, Math.min(1400, climb));
      climbCount += 1;
    }
  }

  return {
    sessionCount: sessions.length,
    totalDistanceKm: round2(totalDistanceKm),
    totalElevationGainM: Math.round(totalElevationGainM),
    avgFlatKmh: round2(flatCount > 0 ? flatSum / flatCount : defaultFlat),
    avgClimbMPerHour: Math.round(climbCount > 0 ? climbSum / climbCount : defaultClimb),
  };
}

/**
 * Construit le Jumeau Numérique unifié (< 8 Ko), 100 % exempt de données de santé Art. 9,
 * avec double-vue étanche `localMetrics` (toutes sources) / `aiCleanMetrics` (strictement hors Strava).
 */
export function buildExplorerTwinV1(input: BuildExplorerTwinInput): ExplorerTwinV1 {
  const hasStravaData = input.sessions.some((s) => s.sourceOrigin === 'strava_api');
  const nonStravaSessions = input.sessions.filter((s) => s.sourceOrigin !== 'strava_api');

  const twin: ExplorerTwinV1 = {
    schemaVersion: 1,
    userId: input.userId,
    level: input.level,
    archetype: input.archetype,
    hasStravaData,
    localMetrics: aggregateSessions(input.sessions, input.level),
    aiCleanMetrics: aggregateSessions(nonStravaSessions, input.level),
    gear: {
      basePackKg: round2(Math.max(0, input.gearSummary.basePackKg)),
      sleepingBagComfortC:
        typeof input.gearSummary.sleepingBagComfortC === 'number' &&
        Number.isFinite(input.gearSummary.sleepingBagComfortC)
          ? Math.round(input.gearSummary.sleepingBagComfortC)
          : null,
      criticalWearAlerts: Math.max(0, Math.round(input.gearSummary.criticalWearAlerts)),
      ownedCanonicalIds: input.gearSummary.ownedCanonicalIds?.slice(0, 48),
    },
    wishes: [...new Set(input.wishes.map((w) => w.trim()).filter(Boolean))].slice(0, 16),
    clubs: [...new Set(input.clubs.map((c) => c.trim()).filter(Boolean))].slice(0, 12),
    pokedexKingdoms: [...new Set(input.pokedexKingdoms.map((k) => k.trim()).filter(Boolean))].slice(0, 8),
    typicalDailyBudgetEur: Math.max(0, Math.round(input.typicalDailyBudgetEur)),
    updatedAtIso: input.nowIso ?? new Date().toISOString(),
  };

  // Garde stricte de budget mémoire (< 8 Ko) : tronque les listes secondaires si nécessaire
  const encoder = new TextEncoder();
  if (encoder.encode(JSON.stringify(twin)).byteLength > TWIN_MAX_BYTES) {
    twin.gear.ownedCanonicalIds = twin.gear.ownedCanonicalIds?.slice(0, 16);
    twin.wishes = twin.wishes.slice(0, 8);
    twin.clubs = twin.clubs.slice(0, 6);
  }

  return twin;
}
