// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session, User } from '@supabase/supabase-js';

const mocks = vi.hoisted(() => ({
  callback: null as null | ((event: string, session: Session | null) => void),
  getSession: vi.fn(),
  signOut: vi.fn(),
  refreshSession: vi.fn(),
  query: vi.fn(),
  invalidateAllAuthCaches: vi.fn(),
  purge: vi.fn(),
  purgeClubRoutes: vi.fn(),
  pathname: '/explorer',
  getNetworkState: vi.fn(),
  onNetworkChange: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => mocks.pathname,
}));
vi.mock('@/lib/supabase/clubMembersCache', () => ({
  invalidateAllAuthCaches: mocks.invalidateAllAuthCaches,
}));
vi.mock('@/lib/offlineStorage', () => ({
  purgeCompasSnapshots: mocks.purge,
}));
vi.mock('@/features/adventure-intelligence/offline/clubRouteCopies', () => ({
  purgeClubRouteCopies: mocks.purgeClubRoutes,
}));
vi.mock('@/lib/native/network', () => ({
  getNetworkState: (...args: unknown[]) => mocks.getNetworkState(...args),
  onNetworkChange: (...args: unknown[]) => mocks.onNetworkChange(...args),
}));
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getSession: mocks.getSession,
      signOut: mocks.signOut,
      refreshSession: mocks.refreshSession,
      onAuthStateChange: (callback: typeof mocks.callback) => {
        mocks.callback = callback;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
    },
    from: () => ({
      select: () => ({
        eq: (_: string, id: string) => ({
          maybeSingle: () => mocks.query(id),
          single: () => mocks.query(id),
        }),
      }),
      upsert: () => {
        throw new Error('Unexpected profile upsert');
      },
    }),
  }),
}));

import { AuthProvider, useAuth } from '../AuthContext';
import ErrorBoundaryWrapper from '@/components/ErrorBoundaryWrapper';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import {
  progressionCityRankQuery,
  progressionProfileQuery,
} from '@/features/progression/client/progressionQuery';

function makeSession(
  id: string,
  overrides: Partial<User> = {},
): Session {
  return {
    access_token: `token-${id}-${Math.random()}`,
    refresh_token: `refresh-${id}`,
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id,
      email: `${id}@example.test`,
      updated_at: '2026-01-01T00:00:00.000Z',
      email_confirmed_at: '2026-01-01T00:00:00.000Z',
      user_metadata: {},
      app_metadata: {},
      aud: 'authenticated',
      created_at: '2026-01-01T00:00:00.000Z',
      ...overrides,
    },
  } as Session;
}

function makeProfile(id: string) {
  return {
    id,
    email: `${id}@example.test`,
    full_name: `User ${id}`,
    avatar_url: '',
    trust_score: 100,
    loyalty_points: 0,
    loyalty_level: 'bronze',
    bio: '',
    location: '',
    xp: 0,
    level: 1,
  };
}

describe('AuthContextSessionGuard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    mocks.pathname = '/explorer';
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    mocks.getSession.mockResolvedValue({ data: { session: null } });
    mocks.signOut.mockResolvedValue({ error: null });
    mocks.refreshSession.mockResolvedValue({ data: { session: null }, error: null });
    mocks.query.mockImplementation((id: string) =>
      Promise.resolve({ data: makeProfile(id), error: null }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('preserves profile, caches, and user reference on same-user SIGNED_IN and TOKEN_REFRESHED', async () => {
    const profileHistory: Array<string | null> = [];
    let latestUser: User | null = null;
    let recording = false;

    function Observer() {
      const { user, profile } = useAuth();
      latestUser = user;
      if (recording) {
        profileHistory.push(profile?.id ?? null);
      }
      return (
        <div data-testid="state">
          {user?.id ?? '-'}:{profile?.id ?? '-'}
        </div>
      );
    }

    render(
      <AuthProvider>
        <Observer />
      </AuthProvider>,
    );

    // Initial login for userA
    await act(async () => {
      mocks.callback?.('SIGNED_IN', makeSession('userA'));
    });

    await waitFor(() => {
      expect(screen.getByTestId('state').textContent).toBe('userA:userA');
    });

    const userRefAfterInitialSignIn = latestUser;
    expect(userRefAfterInitialSignIn).not.toBeNull();

    // Clear sessionStorage to prove profile is preserved in state (not re-hydrated after a null flash)
    sessionStorage.clear();
    // Reset spy counts and start tracking every profile transition
    mocks.invalidateAllAuthCaches.mockClear();
    recording = true;

    // Supabase re-emits SIGNED_IN (e.g. on tab focus) for the SAME userA
    await act(async () => {
      mocks.callback?.('SIGNED_IN', makeSession('userA'));
    });

    // Followed by TOKEN_REFRESHED for the SAME userA
    await act(async () => {
      mocks.callback?.('TOKEN_REFRESHED', makeSession('userA'));
    });

    expect(screen.getByTestId('state').textContent).toBe('userA:userA');
    expect(profileHistory).not.toContain(null);
    expect(mocks.invalidateAllAuthCaches).not.toHaveBeenCalled();
    expect(latestUser).toBe(userRefAfterInitialSignIn);
  });

  it('invalidates caches and resets profile on account switch (userA -> userB) and SIGNED_OUT', async () => {
    const profileHistory: Array<string | null> = [];
    let latestUser: User | null = null;
    let recording = false;

    function Observer() {
      const { user, profile } = useAuth();
      latestUser = user;
      if (recording) {
        profileHistory.push(profile?.id ?? null);
      }
      return (
        <div data-testid="state">
          {user?.id ?? '-'}:{profile?.id ?? '-'}
        </div>
      );
    }

    render(
      <AuthProvider>
        <Observer />
      </AuthProvider>,
    );

    await act(async () => {
      mocks.callback?.('SIGNED_IN', makeSession('userA'));
    });
    await waitFor(() => {
      expect(screen.getByTestId('state').textContent).toBe('userA:userA');
    });

    const userARef = latestUser;
    mocks.invalidateAllAuthCaches.mockClear();
    recording = true;

    let resolveUserBProfile!: (value: { data: ReturnType<typeof makeProfile>; error: null }) => void;
    const userBProfilePromise = new Promise<{ data: ReturnType<typeof makeProfile>; error: null }>(
      (resolve) => {
        resolveUserBProfile = resolve;
      },
    );
    mocks.query.mockImplementation((id: string) =>
      id === 'userB'
        ? userBProfilePromise
        : Promise.resolve({ data: makeProfile(id), error: null }),
    );

    // Account switch: userA -> userB
    await act(async () => {
      mocks.callback?.('SIGNED_IN', makeSession('userB'));
    });

    expect(mocks.invalidateAllAuthCaches).toHaveBeenCalledTimes(1);
    expect(profileHistory).toContain(null);
    expect(screen.getByTestId('state').textContent).toBe('userB:-');

    await act(async () => {
      resolveUserBProfile({ data: makeProfile('userB'), error: null });
      await userBProfilePromise;
    });

    await waitFor(() => {
      expect(screen.getByTestId('state').textContent).toBe('userB:userB');
    });
    expect(latestUser).not.toBe(userARef);
    expect(latestUser?.id).toBe('userB');

    // Sign out: userB -> null
    mocks.invalidateAllAuthCaches.mockClear();
    await act(async () => {
      mocks.callback?.('SIGNED_OUT', null);
    });

    expect(mocks.invalidateAllAuthCaches).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('state').textContent).toBe('-:-');
    expect(latestUser).toBeNull();
  });
});

describe('Offline & error boundary hygiene', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.pathname = '/explorer';
  });

  afterEach(() => {
    cleanup();
  });

  it('configures progression queries with online networkMode and no window-focus refetch', () => {
    const profileOpts = progressionProfileQuery('userA');
    const rankOpts = progressionCityRankQuery('userA');

    expect(profileOpts.networkMode).toBe('online');
    expect(profileOpts.refetchOnWindowFocus).toBe(false);
    expect(rankOpts.networkMode).toBe('online');
    expect(rankOpts.refetchOnWindowFocus).toBe(false);
  });

  it('resets ErrorBoundaryWrapper error state when pathname changes', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));

    let shouldThrow = true;
    function FlakyChild() {
      if (shouldThrow) throw new Error('boom');
      return <div data-testid="recovered">OK</div>;
    }

    const { rerender } = render(
      <ErrorBoundaryWrapper>
        <FlakyChild />
      </ErrorBoundaryWrapper>,
    );

    expect(screen.getByRole('alert')).toBeTruthy();

    // Navigate to a new pathname where the child no longer throws
    shouldThrow = false;
    mocks.pathname = '/carnets';
    rerender(
      <ErrorBoundaryWrapper>
        <FlakyChild />
      </ErrorBoundaryWrapper>,
    );

    expect(screen.getByTestId('recovered').textContent).toBe('OK');
    consoleErrorSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it('cleans up useOnlineStatus subscription if unmounted before onNetworkChange resolves', async () => {
    let resolveUnsub!: (fn: () => void) => void;
    const unsubPromise = new Promise<() => void>((resolve) => {
      resolveUnsub = resolve;
    });
    const unsub = vi.fn();

    mocks.getNetworkState.mockResolvedValue({ connected: true });
    mocks.onNetworkChange.mockReturnValue(unsubPromise);

    function Probe() {
      const { isOnline } = useOnlineStatus();
      return <span>{String(isOnline)}</span>;
    }

    const { unmount } = render(<Probe />);
    unmount();

    await act(async () => {
      resolveUnsub(unsub);
      await unsubPromise;
    });

    expect(unsub).toHaveBeenCalledTimes(1);
  });
});
