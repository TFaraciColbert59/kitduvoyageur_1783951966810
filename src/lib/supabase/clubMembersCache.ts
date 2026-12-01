import { invalidateAuthUserCache } from './authCache';

export interface UserClubMembershipRow {
  club_id: string;
  role: string | null;
  status: string | null;
  can_manage_gear?: boolean | null;
  can_manage_stories?: boolean | null;
  club?: {
    id: string;
    name?: string | null;
    slug?: string | null;
    description?: string | null;
    category?: string | null;
    primary_sport?: string | null;
    location_label?: string | null;
    privacy?: string | null;
    members_count?: number | null;
    cover_image?: string | null;
    created_at?: string | null;
  } | null;
}

interface CacheEntry {
  generation: number;
  cachedAt: number;
  rows: UserClubMembershipRow[];
}

const TTL_MS = 60_000;
let cacheGeneration = 0;
const clientCaches = new WeakMap<object, Map<string, CacheEntry>>();
const clientInFlight = new WeakMap<
  object,
  Map<string, Promise<{ data: UserClubMembershipRow[]; error: unknown | null }>>
>();

function getCacheMap(client: object): Map<string, CacheEntry> {
  let map = clientCaches.get(client);
  if (!map) {
    map = new Map();
    clientCaches.set(client, map);
  }
  return map;
}

function getInFlightMap(
  client: object
): Map<string, Promise<{ data: UserClubMembershipRow[]; error: unknown | null }>> {
  let map = clientInFlight.get(client);
  if (!map) {
    map = new Map();
    clientInFlight.set(client, map);
  }
  return map;
}

export function invalidateClubMembershipsCache(_userId?: string | null): void {
  cacheGeneration += 1;
}

export function invalidateAllAuthCaches(): void {
  invalidateAuthUserCache();
  invalidateClubMembershipsCache();
}

/**
 * Fetches the active/pending `club_members` rows (plus lightweight club metadata)
 * for `userId` once per 60s window across concurrent hooks/components, preserving error info.
 */
export async function fetchUserClubMembershipsResult(
  supabase: {
    from: (table: string) => any;
  },
  userId: string,
  options?: { signal?: AbortSignal }
): Promise<{ data: UserClubMembershipRow[]; error: unknown | null }> {
  if (!userId) return { data: [], error: null };

  const userCache = getCacheMap(supabase);
  const inFlight = getInFlightMap(supabase);

  const cached = userCache.get(userId);
  if (cached && cached.generation === cacheGeneration && Date.now() - cached.cachedAt < TTL_MS) {
    return { data: cached.rows, error: null };
  }

  const existing = inFlight.get(userId);
  if (existing) {
    return existing;
  }

  const gen = cacheGeneration;
  const req = (async (): Promise<{ data: UserClubMembershipRow[]; error: unknown | null }> => {
    try {
      let query = supabase
        .from('club_members')
        .select(
          'club_id, role, status, can_manage_gear, can_manage_stories, clubs(id, name, slug, description, category, primary_sport, location_label, privacy, members_count, cover_image, created_at)'
        )
        .eq('user_id', userId)
        .limit(50);

      if (options?.signal && typeof query.abortSignal === 'function') {
        query = query.abortSignal(options.signal);
      }

      const { data, error } = await query;
      if (error) {
        return { data: [], error };
      }

      const rows: UserClubMembershipRow[] = (Array.isArray(data) ? data : []).map((raw: any) => {
        const clubRaw = Array.isArray(raw?.clubs) ? raw.clubs[0] : (raw?.clubs ?? raw?.club);
        return {
          club_id: String(raw?.club_id ?? clubRaw?.id ?? ''),
          role: typeof raw?.role === 'string' ? raw.role : null,
          status: typeof raw?.status === 'string' ? raw.status : null,
          can_manage_gear: Boolean(raw?.can_manage_gear),
          can_manage_stories: Boolean(raw?.can_manage_stories),
          club: clubRaw && typeof clubRaw === 'object' ? clubRaw : null,
        };
      });

      if (gen === cacheGeneration) {
        userCache.set(userId, { generation: gen, cachedAt: Date.now(), rows });
      }
      return { data: rows, error: null };
    } catch (err) {
      return { data: [], error: err };
    } finally {
      if (inFlight.get(userId) === req) {
        inFlight.delete(userId);
      }
    }
  })();

  inFlight.set(userId, req);
  return req;
}

export async function fetchUserClubMemberships(
  supabase: {
    from: (table: string) => any;
  },
  userId: string,
  options?: { signal?: AbortSignal }
): Promise<UserClubMembershipRow[]> {
  const res = await fetchUserClubMembershipsResult(supabase, userId, options);
  return res.data;
}
