import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCachedAuthUser, invalidateAuthUserCache } from '../authCache';

describe('authCache (getCachedAuthUser)', () => {
  afterEach(() => {
    invalidateAuthUserCache();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('coalesces 8 concurrent calls within 10ms into a single supabase.auth.getUser() invocation and invalidates cleanly', async () => {
    const user1 = { id: 'user-1', email: 'alice@lkdv.test' };
    const user2 = { id: 'user-2', email: 'bob@lkdv.test' };

    const getUser = vi
      .fn()
      .mockImplementationOnce(async () => {
        await new Promise((r) => setTimeout(r, 15));
        return { data: { user: user1 }, error: null };
      })
      .mockImplementationOnce(async () => {
        return { data: { user: user2 }, error: null };
      });

    const mockSupabase = { auth: { getUser } };

    // Fire 8 concurrent calls (spread within < 10ms)
    const promises = Array.from({ length: 8 }, (_, idx) =>
      idx === 0
        ? getCachedAuthUser(mockSupabase)
        : new Promise<typeof user1 | null>((resolve) =>
            setTimeout(() => resolve(getCachedAuthUser(mockSupabase)), idx)
          )
    );

    const results = await Promise.all(promises);
    expect(getUser).toHaveBeenCalledTimes(1);
    for (const res of results) {
      expect(res).toBe(user1);
    }

    // Subsequent call within 30s TTL hits cache
    const cachedAgain = await getCachedAuthUser(mockSupabase);
    expect(cachedAgain).toBe(user1);
    expect(getUser).toHaveBeenCalledTimes(1);

    // After invalidateAuthUserCache(), next call fetches fresh data
    invalidateAuthUserCache();
    const fresh = await getCachedAuthUser(mockSupabase);
    expect(fresh).toBe(user2);
    expect(getUser).toHaveBeenCalledTimes(2);
  });

  it('expires cached user after 30s TTL and invalidates onAuthStateChange', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));

    let authCallback: ((event: string) => void) | null = null;
    const userA = { id: 'user-a' };
    const userB = { id: 'user-b' };
    const userC = { id: 'user-c' };

    const getUser = vi
      .fn()
      .mockResolvedValueOnce({ data: { user: userA }, error: null })
      .mockResolvedValueOnce({ data: { user: userB }, error: null })
      .mockResolvedValueOnce({ data: { user: userC }, error: null });

    const mockSupabase = {
      auth: {
        getUser,
        onAuthStateChange: vi.fn((cb: (event: string) => void) => {
          authCallback = cb;
          return { data: { subscription: { unsubscribe: vi.fn() } } };
        }),
      },
    };

    expect(await getCachedAuthUser(mockSupabase)).toBe(userA);
    expect(getUser).toHaveBeenCalledTimes(1);

    // 29s later -> still cached
    vi.advanceTimersByTime(29_000);
    expect(await getCachedAuthUser(mockSupabase)).toBe(userA);
    expect(getUser).toHaveBeenCalledTimes(1);

    // Past 30s TTL -> fetches fresh
    vi.advanceTimersByTime(2_000);
    expect(await getCachedAuthUser(mockSupabase)).toBe(userB);
    expect(getUser).toHaveBeenCalledTimes(2);

    // onAuthStateChange invalidates immediately
    expect(authCallback).not.toBeNull();
    authCallback?.('SIGNED_OUT');
    expect(await getCachedAuthUser(mockSupabase)).toBe(userC);
    expect(getUser).toHaveBeenCalledTimes(3);
  });
});
