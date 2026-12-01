/** Short-lived trip requests belong to one authenticated session generation. */
export interface MyTripsPayload {
  trips?: unknown[];
  [key: string]: unknown;
}

const MY_TRIPS_TTL_MS = 60_000;
let authUserId: string | null = null;
let generation = 0;
let cachedAt = 0;
let cached: MyTripsPayload | null = null;
let inFlight: Promise<MyTripsPayload> | null = null;
let anonCachedAt = 0;
let anonCached: MyTripsPayload | null = null;
let anonInFlight: Promise<MyTripsPayload> | null = null;

export function invalidateMyTripsSession(): void {
  generation += 1;
  cachedAt = 0;
  cached = null;
  inFlight = null;
  anonCachedAt = 0;
  anonCached = null;
  anonInFlight = null;
}

/** Called synchronously by auth, before React publishes the new identity. */
export function setMyTripsAuthUser(userId: string | null, newSession = false): void {
  if (authUserId === userId && !newSession) return;
  authUserId = userId;
  invalidateMyTripsSession();
}

export function getMyTripsSessionGeneration(): number { return generation; }

export function isMyTripsSessionCurrent(userId: string, expectedGeneration: number): boolean {
  return Boolean(userId) && authUserId === userId && generation === expectedGeneration;
}

export async function fetchMyTripsCached(userId: string, signal?: AbortSignal): Promise<MyTripsPayload> {
  const requestGeneration = generation;
  if (!isMyTripsSessionCurrent(userId, requestGeneration)) throw new Error('Authenticated trip owner required');
  if (cached && Date.now() - cachedAt < MY_TRIPS_TTL_MS) return cached;
  if (inFlight) return inFlight;
  const request = fetch('/api/voyages/mine', { headers: { accept: 'application/json' }, cache: 'no-store', signal })
    .then(async (response) => {
      if (!response.ok) throw new Error('Trip list unavailable');
      const data = (await response.json()) as MyTripsPayload;
      if (!isMyTripsSessionCurrent(userId, requestGeneration)) throw new Error('Trip session changed');
      cached = data;
      cachedAt = Date.now();
      return data;
    })
    .finally(() => {
      if (inFlight === request) inFlight = null;
    });
  inFlight = request;
  return request;
}

/**
 * Coalesces `/api/voyages/mine` across concurrent callers (e.g. `ActiveTripContext`
 * and `ExplorerCompasHud`), delegating to `fetchMyTripsCached` when auth is resolved.
 */
export async function fetchMyTripsCoalesced(signal?: AbortSignal): Promise<MyTripsPayload | null> {
  if (authUserId) {
    return fetchMyTripsCached(authUserId, signal).catch(() => null);
  }
  const requestGeneration = generation;
  if (anonCached && Date.now() - anonCachedAt < MY_TRIPS_TTL_MS) return anonCached;
  if (anonInFlight) return anonInFlight;
  const request = fetch('/api/voyages/mine', { headers: { accept: 'application/json' }, cache: 'no-store', signal })
    .then(async (response) => {
      if (!response.ok) return null;
      const data = (await response.json()) as MyTripsPayload;
      if (generation === requestGeneration) {
        anonCached = data;
        anonCachedAt = Date.now();
      }
      return data;
    })
    .catch(() => null)
    .finally(() => {
      if (anonInFlight === request) anonInFlight = null;
    });
  anonInFlight = request;
  return request;
}
