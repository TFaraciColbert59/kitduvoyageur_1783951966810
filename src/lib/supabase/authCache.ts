import type { User } from '@supabase/supabase-js';

export const AUTH_USER_TTL_MS = 30_000;

export interface AuthUserLikeClient<TUser = User> {
  auth: {
    getUser: () => Promise<{
      data: { user: TUser | null };
      error?: unknown;
    }>;
    onAuthStateChange?: (
      callback: (event: string, session: unknown) => void
    ) => unknown;
  };
}

interface AuthCacheSlot<TUser = unknown> {
  generation: number;
  cachedAt: number;
  hasValue: boolean;
  user: TUser | null;
  inFlight: Promise<TUser | null> | null;
}

let globalGeneration = 0;

function createEmptySlot<TUser = unknown>(): AuthCacheSlot<TUser> {
  return {
    generation: globalGeneration,
    cachedAt: 0,
    hasValue: false,
    user: null,
    inFlight: null,
  };
}

// Browser tab shares a single slot across all `createClient()` instances so
// concurrent hooks/components never trigger duplicate `/auth/v1/user` calls.
let browserSlot: AuthCacheSlot<unknown> = createEmptySlot();

// Server/Node contexts isolate per-client instance via WeakMap to guarantee
// zero cross-request user leakage while still coalescing concurrent calls
// sharing the same request client (or test mock).
const clientSlots = new WeakMap<object, AuthCacheSlot<unknown>>();
const subscribedClients = new WeakSet<object>();

function isBrowserContext(): boolean {
  return typeof window !== 'undefined';
}

function getSlot<TUser>(client: object): AuthCacheSlot<TUser> {
  if (isBrowserContext()) {
    if (browserSlot.generation !== globalGeneration) {
      browserSlot = createEmptySlot();
    }
    return browserSlot as AuthCacheSlot<TUser>;
  }

  let slot = clientSlots.get(client);
  if (!slot || slot.generation !== globalGeneration) {
    slot = createEmptySlot();
    clientSlots.set(client, slot);
  }
  return slot as AuthCacheSlot<TUser>;
}

function ensureAuthStateSubscription(client: AuthUserLikeClient<unknown>): void {
  if (subscribedClients.has(client)) return;
  if (typeof client.auth?.onAuthStateChange !== 'function') return;
  subscribedClients.add(client);
  try {
    client.auth.onAuthStateChange((event) => {
      if (
        event === 'SIGNED_IN' ||
        event === 'SIGNED_OUT' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED'
      ) {
        invalidateAuthUserCache(client);
      }
    });
  } catch {
    // Non-fatal: manual invalidation & 30s TTL remain active.
  }
}

/**
 * Invalidate cached auth user state.
 * Call on sign-in, sign-out, token refresh, or between unit tests.
 */
export function invalidateAuthUserCache(client?: object): void {
  globalGeneration += 1;
  browserSlot = createEmptySlot();
  if (client && typeof client === 'object') {
    clientSlots.set(client, createEmptySlot());
  }
}

/**
 * Coalesces concurrent `supabase.auth.getUser()` calls and caches the resolved
 * user for `AUTH_USER_TTL_MS` (30s), invalidating automatically on
 * `onAuthStateChange`.
 */
export async function getCachedAuthUser<TUser = User>(
  supabase: AuthUserLikeClient<TUser>
): Promise<TUser | null> {
  ensureAuthStateSubscription(supabase as AuthUserLikeClient<unknown>);

  const slot = getSlot<TUser>(supabase);
  const now = Date.now();

  if (slot.hasValue && now - slot.cachedAt < AUTH_USER_TTL_MS) {
    return slot.user;
  }

  if (slot.inFlight) {
    return slot.inFlight;
  }

  const requestGeneration = globalGeneration;
  const request = (async (): Promise<TUser | null> => {
    try {
      const { data, error } = await supabase.auth.getUser();
      const user = data?.user ?? null;
      if (
        !error &&
        slot.generation === requestGeneration &&
        globalGeneration === requestGeneration
      ) {
        slot.user = user;
        slot.hasValue = true;
        slot.cachedAt = Date.now();
      }
      return user;
    } finally {
      if (slot.inFlight === request) {
        slot.inFlight = null;
      }
    }
  })();

  slot.inFlight = request;
  return request;
}
