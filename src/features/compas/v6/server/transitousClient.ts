import 'server-only';

/**
 * Chantier 3A — Client Open-Data Transitous / MOTIS (GTFS mondial, 0 €, sans clé API).
 * Retourne les itinéraires train + bus + car réels pour les trajets sans voiture (`carFree`)
 * ou l'approche ferroviaire européenne/mondiale.
 */

export interface TransitousItinerary {
  durationMin: number;
  transfers: number;
  departureIso: string | null;
  arrivalIso: string | null;
  modes: string[];
  summary: string;
}

const MODE_LABELS_FR: Record<string, string> = {
  RAIL: 'Train',
  HIGHSPEED_RAIL: 'TGV / Grande vitesse',
  LONG_DISTANCE: 'Train longue distance',
  REGIONAL_RAIL: 'TER / Régional',
  REGIONAL_FAST_RAIL: 'Intercités',
  SUBURBAN: 'RER / Banlieue',
  BUS: 'Bus / Car',
  COACH: 'Car longue distance',
  TRAM: 'Tram',
  SUBWAY: 'Métro',
  FERRY: 'Ferry',
};

function formatDurationFr(minutes: number): string {
  const safe = Math.max(1, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
}

/**
 * Parseur pur des itinéraires MOTIS v1 (`api.transitous.org/api/v1/plan`).
 */
export function parseTransitousItineraries(raw: unknown): TransitousItinerary[] {
  if (!raw || typeof raw !== 'object') return [];
  const obj = raw as Record<string, unknown>;
  const list = Array.isArray(obj.itineraries)
    ? obj.itineraries
    : Array.isArray(obj.direct)
      ? obj.direct
      : [];

  const out: TransitousItinerary[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue;
    const it = entry as Record<string, unknown>;
    const durationSec = Number(it.duration);
    if (!Number.isFinite(durationSec) || durationSec <= 0) continue;
    const durationMin = Math.max(1, Math.round(durationSec / 60));
    const transfers = Number.isFinite(Number(it.transfers))
      ? Math.max(0, Math.round(Number(it.transfers)))
      : 0;
    const legs = Array.isArray(it.legs) ? (it.legs as Array<Record<string, unknown>>) : [];
    const modes: string[] = [];
    for (const leg of legs) {
      const m = typeof leg.mode === 'string' ? leg.mode.toUpperCase() : '';
      if (!m || m === 'WALK' || m === 'FOOT') continue;
      const label = MODE_LABELS_FR[m] ?? m;
      if (!modes.includes(label)) modes.push(label);
    }
    const modeChain = modes.length > 0 ? modes.join(' + ') : 'Transports collectifs';
    const transferLabel =
      transfers === 0 ? 'direct' : transfers === 1 ? '1 correspondance' : `${transfers} correspondances`;

    out.push({
      durationMin,
      transfers,
      departureIso: typeof it.startTime === 'string' ? it.startTime : null,
      arrivalIso: typeof it.endTime === 'string' ? it.endTime : null,
      modes,
      summary: `${modeChain} · ${formatDurationFr(durationMin)} (${transferLabel}, horaires GTFS Transitous)`,
    });
  }

  return out.sort((a, b) => a.durationMin - b.durationMin);
}

/**
 * Interroge Transitous (`api.transitous.org/api/v1/plan`) avec timeout strict `3.5s`.
 * Retourne le meilleur itinéraire GTFS ou `null` en cas d'indisponibilité.
 */
export async function fetchTransitousPlan(params: {
  fromLat: number;
  fromLon: number;
  toLat: number;
  toLon: number;
  dateIso?: string | null;
  signal?: AbortSignal;
}): Promise<TransitousItinerary | null> {
  const { fromLat, fromLon, toLat, toLon, dateIso, signal } = params;
  if (
    !Number.isFinite(fromLat) ||
    !Number.isFinite(fromLon) ||
    !Number.isFinite(toLat) ||
    !Number.isFinite(toLon)
  ) {
    return null;
  }

  const timeIso =
    dateIso && /^\d{4}-\d{2}-\d{2}$/.test(dateIso)
      ? `${dateIso}T08:00:00Z`
      : new Date().toISOString();

  const url = new URL('https://api.transitous.org/api/v1/plan');
  url.searchParams.set('fromPlace', `${fromLat.toFixed(5)},${fromLon.toFixed(5)}`);
  url.searchParams.set('toPlace', `${toLat.toFixed(5)},${toLon.toFixed(5)}`);
  url.searchParams.set('time', timeIso);
  url.searchParams.set('numItineraries', '3');

  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'LeKitDuVoyageur/1.0 (+https://lekitduvoyageur.fr)',
      },
      signal: signal ?? AbortSignal.timeout(3_500),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as unknown;
    const parsed = parseTransitousItineraries(json);
    return parsed[0] ?? null;
  } catch {
    return null;
  }
}
