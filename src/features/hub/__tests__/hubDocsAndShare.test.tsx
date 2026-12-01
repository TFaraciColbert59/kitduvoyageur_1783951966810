// @vitest-environment jsdom

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HubDocsDrawer } from '../components/drawers/HubDocsDrawer';
import { PostSharePanel } from '@/features/community/feed/PostSharePanel';
import { FreedomShareDrawer } from '@/features/community/reels/FreedomShareDrawer';
import { buildCockpitReservations } from '../cockpit/booking';
import { HubCockpitMap } from '../cockpit/HubCockpitMap';
import type { CockpitData } from '../cockpit/model';
import type { FeedPost } from '@/features/community/feed/useCommunityFeed';
import type { FreedomReelItem } from '@/features/community/reels/freedom-types';

const toastMock = vi.fn();

vi.mock('@/contexts/ToastContext', () => ({
  useToast: () => ({ toast: toastMock }),
}));

vi.mock('@/hooks/useHapticFeedback', () => ({
  useHapticFeedback: () => ({ haptic: vi.fn() }),
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    from: () => ({
      select: () => ({
        not: () => ({
          neq: () => ({
            limit: async () => ({ data: [] }),
          }),
        }),
      }),
    }),
  }),
}));

const SAMPLE_POST: FeedPost = {
  id: 'post-123',
  author_id: 'user-1',
  content: 'Sortie alpine au lever du jour',
  created_at: '2026-07-01T08:00:00.000Z',
} as FeedPost;

const SAMPLE_REEL: FreedomReelItem = {
  id: 'post-123',
  caption: 'Crêtes sauvages',
  videoUrl: 'https://example.com/v.mp4',
  author: {
    id: 'user-1',
    name: 'Camille',
    avatarUrl: null,
  },
  likesCount: 12,
  commentsCount: 2,
  sharesCount: 1,
  liked: false,
} as unknown as FreedomReelItem;

describe('HubDocsDrawer & Share panels (dead buttons, close, Escape, bounded fetch)', () => {
  const originalFetch = global.fetch;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    toastMock.mockReset();
    URL.createObjectURL = vi.fn(() => 'blob:lkdv-test-doc');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
    global.fetch = originalFetch;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  it('wires working onClick download/export handlers for all 3 primary tabs in HubDocsDrawer', () => {
    render(<HubDocsDrawer />);

    // Tab 1: Réservations -> Télécharger le justificatif PDF
    const pdfBtn = screen.getByRole('button', { name: /Télécharger le justificatif PDF/i });
    fireEvent.click(pdfBtn);
    expect(screen.getByRole('status').textContent).toMatch(/justificatif|téléchargé|exporté/i);

    // Tab 2: Secours & GPX -> Ouvrir ou exporter le document
    fireEvent.click(screen.getByRole('tab', { name: /Secours & GPX/i }));
    const gpxBtn = screen.getByRole('button', { name: /Ouvrir ou exporter le document/i });
    fireEvent.click(gpxBtn);
    expect(screen.getByRole('status').textContent).toMatch(/document|gpx|exporté|téléchargé/i);

    // Tab 3: Assurances -> action button
    fireEvent.click(screen.getByRole('tab', { name: /Assurances/i }));
    const insBtn = screen.getByRole('button', { name: /attestation|assurance|exporter|télécharger/i });
    fireEvent.click(insBtn);
    expect(screen.getByRole('status').textContent).toMatch(/assurance|attestation|téléchargé|exporté/i);
  });

  it('PostSharePanel exposes aria-label="Fermer", closes on Escape, and handles 401 without hanging on loading', async () => {
    global.fetch = vi.fn(async () => ({
      ok: false,
      status: 401,
      json: async () => ({ error: 'unauthenticated', conversations: [] }),
    })) as unknown as typeof fetch;

    const onClose = vi.fn();
    render(
      <PostSharePanel
        post={SAMPLE_POST}
        user={{ id: 'user-1' }}
        onClose={onClose}
      />
    );

    const closeBtn = screen.getByRole('button', { name: 'Fermer' });
    expect(closeBtn).toBeTruthy();

    await waitFor(() => {
      expect(screen.queryByText(/Chargement des conversations/i)).toBeNull();
    });

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('PostSharePanel aborts hanging /api/compte/share-post fetch after 4_000 ms timeout and resolves gracefully', async () => {
    vi.useFakeTimers();
    try {
      global.fetch = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
        return new Promise<Response>((_resolve, reject) => {
          const signal = init?.signal;
          if (signal) {
            signal.addEventListener('abort', () => {
              reject(new DOMException('Aborted', 'AbortError'));
            });
          }
        });
      }) as typeof fetch;

      render(
        <PostSharePanel
          post={SAMPLE_POST}
          user={{ id: 'user-1' }}
          onClose={vi.fn()}
        />
      );

      expect(screen.getByText(/Chargement des conversations/i)).toBeTruthy();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(4_100);
      });

      expect(screen.queryByText(/Chargement des conversations/i)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('FreedomShareDrawer exposes aria-label="Fermer" and closes on Escape', () => {
    global.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ conversations: [] }),
    })) as unknown as typeof fetch;

    const onClose = vi.fn();
    render(
      <FreedomShareDrawer
        isOpen
        reel={SAMPLE_REEL}
        currentUser={{ id: 'user-1' }}
        onClose={onClose}
      />
    );

    const closeBtn = screen.getByRole('button', { name: 'Fermer' });
    expect(closeBtn).toBeTruthy();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('deduplicates repeated accommodation reservation suggestions in buildCockpitReservations', () => {
    const items = buildCockpitReservations(
      {
        bookingByStepId: {},
        trip: {
          destination_name: 'Paris',
          steps: [
            { id: 's1', title: 'Jour 1', day_number: 1, accommodation_name: 'Hébergement à réserver', location_name: 'Paris' },
            { id: 's2', title: 'Jour 2', day_number: 2, accommodation_name: 'Hébergement à réserver', location_name: 'Paris' },
            { id: 's3', title: 'Jour 3', day_number: 3, accommodation_name: 'Hébergement à réserver', location_name: 'Paris' },
          ],
        },
      },
      []
    );

    expect(items).toHaveLength(1);
    expect(items[0].title).toContain('Hébergement à réserver');
    expect(items[0].vertical).toBe('hotel');
  });

  it('enriches CockpitReservation vertical, provider, amountEur and confirmationRef from PublicBooking rows', () => {
    const items = buildCockpitReservations(
      {
        bookingByStepId: {},
        trip: { destination_name: 'Chamonix', steps: [] },
      },
      [
        {
          id: 'bk-1',
          vertical: 'flight',
          status: 'confirmed',
          provider: 'routestack',
          amount_eur: 185,
          currency: 'EUR',
          external_ref: 'PNR-7788',
          metadata: {
            title: 'Vol Paris → Genève',
            origin: 'Paris',
            destination: 'Genève',
            start_date: '2026-07-12',
          },
        },
      ]
    );

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: 'bk-1',
      vertical: 'flight',
      status: 'Confirmée',
      provider: 'routestack',
      amountEur: 185,
      confirmationRef: 'PNR-7788',
      origin: 'Paris',
      destination: 'Genève',
    });
  });

  it('HubCockpitMap recovers from hanging load via 5_000 ms timeout with static trace preview & Réessayer button when interactive, and renders zero nested buttons in tile mode', async () => {
    vi.useFakeTimers();
    try {
      const mockCockpit = {
        key: 'trip-map-1',
        route: [[[2.35, 48.85], [2.36, 48.86]]],
        steps: [
          { id: 'st-1', title: 'Départ Paris', day: 1, coordinate: [2.35, 48.85] as [number, number] },
        ],
      } as unknown as CockpitData;

      // 1. Interactive drawer mode (onStep provided): exposes Réessayer button with stopPropagation
      const onParentClick = vi.fn();
      render(
        <div onClick={onParentClick}>
          <HubCockpitMap data={mockCockpit} onStep={vi.fn()} />
        </div>
      );
      expect(screen.getByText(/Chargement de la carte/i)).toBeTruthy();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_100);
      });

      expect(screen.getByText(/Fond cartographique indisponible/i)).toBeTruthy();
      expect(screen.getByLabelText(/Aperçu statique du tracé/i)).toBeTruthy();
      const retryBtn = screen.getByRole('button', { name: 'Réessayer' });
      expect(retryBtn).toBeTruthy();

      fireEvent.click(retryBtn);
      expect(onParentClick).not.toHaveBeenCalled();
      expect(screen.getByText(/Chargement de la carte/i)).toBeTruthy();

      cleanup();

      // 2. Tile preview mode (no onStep, embedded inside HubCockpitTiles <button>): ZERO nested <button>
      const { container } = render(<HubCockpitMap data={mockCockpit} />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_100);
      });
      expect(screen.getByText(/Fond cartographique indisponible/i)).toBeTruthy();
      expect(container.querySelectorAll('button')).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
