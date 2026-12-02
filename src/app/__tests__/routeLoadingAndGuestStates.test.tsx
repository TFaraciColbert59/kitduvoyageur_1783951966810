// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const authState = vi.hoisted(() => ({
  user: null as { id: string; email?: string } | null,
  profile: null as {
    id: string;
    full_name: string | null;
    avatar_url: string | null;
    username: string | null;
  } | null,
  loading: false,
  signOut: vi.fn(),
}));

const routerState = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  prefetch: vi.fn(),
}));

vi.mock('next/link', () => ({
  __esModule: true,
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => routerState,
  useParams: () => ({ id: '22222222-2222-4222-8222-222222222222' }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => authState,
}));

vi.mock('@/contexts/ToastContext', () => ({
  useToast: () => ({ toast: vi.fn(), dismiss: vi.fn(), toasts: [] }),
}));

vi.mock('@/features/messaging/hooks/useKeyboardInset', () => ({
  useKeyboardInset: () => 0,
}));

vi.mock('@/components/messaging/MessagesScreen', () => ({
  MessagesScreen: () => <div data-testid="messages-screen">MessagesScreen</div>,
}));

vi.mock('@/components/compte/MobileCompteV2', () => ({
  MobileCompteV2: () => <div data-testid="mobile-compte-v2">MobileCompteV2</div>,
}));

vi.mock('@/components/profile/Profile6040Shell', () => ({
  Profile6040Shell: () => <div data-testid="profile-shell">ProfileShell</div>,
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: async () => {
        throw new Error('Network offline');
      },
    },
    from: () => {
      throw new Error('Network offline');
    },
  }),
}));

import SortieLoading from '@/app/sorties/[id]/loading';
import SortieError from '@/app/sorties/[id]/error';
import ClubLoading from '@/app/clubs/[id]/loading';
import ClubError from '@/app/clubs/[id]/error';
import ProfilLoading from '@/app/profil/[id]/loading';
import ProfilError from '@/app/profil/[id]/error';
import ReelsLoading from '@/app/communaute/reels/loading';
import ReelsError from '@/app/communaute/reels/error';
import MessagerieError from '@/app/messagerie/error';
import LiveLoading from '@/app/live/[token]/loading';
import LiveError from '@/app/live/[token]/error';
import ApercuLoading from '@/app/apercu/[token]/loading';
import ApercuError from '@/app/apercu/[token]/error';
import SheetChunkFallback from '@/components/shell/SheetChunkFallback';
import MessageriePage from '@/app/messagerie/page';
import ComptePage from '@/app/compte/page';
import PublicProfilePage from '@/app/profil/[id]/page';

afterEach(() => {
  cleanup();
  authState.user = null;
  authState.profile = null;
  authState.loading = false;
  vi.clearAllMocks();
});

describe('Route loading.tsx and error.tsx boundaries', () => {
  const loadingCases: Array<[string, React.ComponentType]> = [
    ['/sorties/[id]/loading', SortieLoading],
    ['/clubs/[id]/loading', ClubLoading],
    ['/profil/[id]/loading', ProfilLoading],
    ['/communaute/reels/loading', ReelsLoading],
    ['/live/[token]/loading', LiveLoading],
    ['/apercu/[token]/loading', ApercuLoading],
  ];

  it.each(loadingCases)('%s renders an accessible busy skeleton', (_name, Component) => {
    const { container } = render(<Component />);
    const busyEl = container.querySelector('[aria-busy="true"]');
    expect(busyEl).not.toBeNull();
    expect(container.firstElementChild).not.toBeNull();
  });

  const errorCases: Array<[string, React.ComponentType<{ error: Error; reset: () => void }>]> = [
    ['/sorties/[id]/error', SortieError],
    ['/clubs/[id]/error', ClubError],
    ['/profil/[id]/error', ProfilError],
    ['/communaute/reels/error', ReelsError],
    ['/messagerie/error', MessagerieError],
    ['/live/[token]/error', LiveError],
    ['/apercu/[token]/error', ApercuError],
  ];

  it.each(errorCases)('%s renders error UI and invokes reset on retry', (_name, Component) => {
    const reset = vi.fn();
    render(<Component error={new Error('Boom')} reset={reset} />);
    const retryBtn = screen.getByRole('button', { name: /réessayer/i });
    fireEvent.click(retryBtn);
    expect(reset).toHaveBeenCalledTimes(1);
  });
});

describe('SheetChunkFallback', () => {
  it('renders a non-empty role="status" container with aria-busy="true"', () => {
    render(<SheetChunkFallback label="Chargement du tiroir…" />);
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(status.children.length).toBeGreaterThan(0);
  });
});

describe('Unauthenticated guest states on /messagerie and /compte', () => {
  it('/messagerie shows a Liquid Glass guest CTA link to /connexion?next=/messagerie instead of an infinite skeleton', () => {
    authState.loading = false;
    authState.user = null;

    const { container } = render(<MessageriePage />);

    const link = screen.getByRole('link', { name: /se connecter/i });
    expect(link.getAttribute('href')).toContain('/connexion?next=');
    expect(link.getAttribute('href')).toContain('messagerie');
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  });

  it('/compte shows a Liquid Glass guest CTA link to /connexion?next=/compte instead of an infinite skeleton', () => {
    authState.loading = false;
    authState.user = null;

    const { container } = render(<ComptePage />);

    const link = screen.getByRole('link', { name: /se connecter/i });
    expect(link.getAttribute('href')).toContain('/connexion?next=');
    expect(link.getAttribute('href')).toContain('compte');
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  });

  it('/compte renders MobileCompteV2 when authenticated', () => {
    authState.loading = false;
    authState.user = { id: 'user-1', email: 'voyageur@lkdv.fr' };

    render(<ComptePage />);
    expect(screen.getByTestId('mobile-compte-v2')).toBeTruthy();
  });

  it('/messagerie renders MessagesScreen when authenticated', () => {
    authState.loading = false;
    authState.user = { id: 'user-1', email: 'voyageur@lkdv.fr' };

    render(<MessageriePage />);
    expect(screen.getByTestId('messages-screen')).toBeTruthy();
  });
});

describe('/profil/[id] network error handling', () => {
  it('displays a retryable error state instead of redirecting to /communaute on network failure', async () => {
    authState.loading = false;
    authState.user = null;

    render(<PublicProfilePage />);

    const retryBtn = await screen.findByRole('button', { name: /réessayer/i });
    expect(retryBtn).toBeTruthy();
    await waitFor(() => {
      expect(routerState.replace).not.toHaveBeenCalled();
    });
  });
});
