// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const routerPush = vi.fn();
const routerPrefetch = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: routerPush,
    prefetch: routerPrefetch,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const clubsSelectSpy = vi.fn();
let mockMembershipRows: Array<Record<string, unknown>> = [];
let mockClubRows: Array<Record<string, unknown>> = [];

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    from: (table: string) => {
      if (table === 'club_members') {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                limit: async () => ({ data: mockMembershipRows, error: null }),
              }),
            }),
          }),
        };
      }
      if (table === 'clubs') {
        return {
          select: (columns: string) => {
            clubsSelectSpy(columns);
            return {
              in: () => ({
                order: async () => ({ data: mockClubRows, error: null }),
              }),
            };
          },
        };
      }
      if (table === 'public_profiles') {
        return {
          select: () => ({
            neq: () => ({
              limit: async () => ({ data: [], error: null }),
            }),
          }),
        };
      }
      if (table === 'user_blocks') {
        return {
          select: () => ({
            eq: async () => ({ data: [], error: null }),
          }),
        };
      }
      return {
        select: () => ({
          eq: async () => ({ data: [], error: null }),
        }),
      };
    },
    channel: () => {
      const ch = {
        on: () => ch,
        subscribe: () => ch,
      };
      return ch;
    },
    removeChannel: vi.fn(async () => {}),
  }),
}));

const getConversationsMock = vi.fn(async () => []);

vi.mock('@/features/messaging/services/messagingService', () => ({
  messagingService: {
    getConversations: (...args: unknown[]) => getConversationsMock(...args),
    searchMessages: vi.fn(async () => []),
    searchPeople: vi.fn(async () => []),
    getGroupMembers: vi.fn(async () => []),
    getOrCreateDirectConversation: vi.fn(async () => 'conv-new'),
    deleteConversationForMe: vi.fn(async () => true),
    updateMemberPreferences: vi.fn(async () => {}),
    sendMessage: vi.fn(async () => null),
    uploadAttachment: vi.fn(async () => null),
  },
}));

vi.mock('@/components/ui/NotificationBell', () => ({
  NotificationBell: () => <button type="button" aria-label="Notifications" />,
}));

vi.mock('@/design/account/liquid-lens', () => ({
  initLiquidLenses: () => () => {},
  refreshLiquidLenses: () => {},
}));

vi.mock('@/hooks/useHapticFeedback', () => ({
  useHapticFeedback: () => ({ haptic: vi.fn() }),
}));

vi.mock('@/features/messaging/hooks/useKeyboardInset', () => ({
  useKeyboardInset: () => 0,
}));

import { MessagesScreen } from '../MessagesScreen';
import { useConversations } from '@/features/messaging/hooks/useConversations';

function renderScreen() {
  return render(
    <MessagesScreen
      currentUserId="user-1"
      currentUserProfile={{
        id: 'user-1',
        full_name: 'Jean Explorateur',
        avatar_url: null,
        username: 'jean',
      }}
    />
  );
}

beforeEach(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }
  if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
  mockMembershipRows = [];
  mockClubRows = [];
  clubsSelectSpy.mockClear();
  getConversationsMock.mockClear();
  routerPush.mockClear();
  routerPrefetch.mockClear();
  if (typeof window !== 'undefined' && window.sessionStorage) {
    window.sessionStorage.clear();
  }
});

afterEach(() => {
  cleanup();
});

describe('MessagesScreen — Clubs HTTP 400, Contrast & Controls', () => {
  it('1. clubs query does NOT request nonexistent lat or lng columns and displays joined clubs', async () => {
    mockMembershipRows = [
      { club_id: 'club-1', role: 'member', can_manage_gear: false, can_manage_stories: false },
    ];
    mockClubRows = [
      {
        id: 'club-1',
        slug: 'cordee-des-alpes',
        name: 'Cordée des Alpes',
        description: 'Club alpin',
        primary_sport: 'Alpinisme',
        location_label: 'Chamonix',
        privacy: 'public',
        members_count: 42,
        cover_image: null,
        created_by: 'user-2',
      },
    ];

    renderScreen();

    await waitFor(() => expect(clubsSelectSpy).toHaveBeenCalled());
    const selectStr = String(clubsSelectSpy.mock.calls[0]?.[0] ?? '');
    expect(selectStr).not.toMatch(/\blat\b/);
    expect(selectStr).not.toMatch(/\blng\b/);
    expect(selectStr).not.toMatch(/\bcover_url\b/);
    expect(selectStr).toContain('cover_image');
    expect(selectStr).toContain('location_label');

    fireEvent.click(screen.getByRole('tab', { name: 'Clubs' }));
    const clubMatches = await screen.findAllByText('Cordée des Alpes');
    expect(clubMatches.length).toBeGreaterThanOrEqual(1);
  });

  it('2. header Messages control does NOT carry aria-label="aller au compte"', () => {
    renderScreen();
    const headerBtn = screen.getByText('Messages').closest('button');
    expect(headerBtn).toBeTruthy();
    const ariaLabel = headerBtn?.getAttribute('aria-label') ?? '';
    expect(ariaLabel).not.toMatch(/aller au compte/i);
    expect(ariaLabel).toBe('Messages');
  });

  it('3. "Explorer les clubs" CTA uses light text (#FBFAF6 / --lkv-on-primary) on dark green and routes to /communaute?tab=clubs', async () => {
    renderScreen();

    fireEvent.click(screen.getByRole('tab', { name: 'Clubs' }));
    const cta = await screen.findByRole('button', { name: 'Explorer les clubs' });

    // `.mbtn.p` forces `color: #17402C !important` in compte-v8.css — must not be combined with dark bg.
    expect(cta.classList.contains('p')).toBe(false);
    const hasLightClass = cta.className.includes('text-[#FBFAF6]');
    const inlineColor = cta.style.color.toUpperCase();
    const hasLightToken =
      hasLightClass ||
      inlineColor.includes('#FBFAF6') ||
      inlineColor.includes('--LKV-ON-PRIMARY') ||
      inlineColor.includes('--LKV-SURFACE-CANVAS');
    expect(hasLightToken).toBe(true);

    fireEvent.click(cta);
    expect(routerPush).toHaveBeenCalledWith('/communaute?tab=clubs');
  });

  it('4. clicking "Nouvelle discussion" opens the new-conversation composer drawer rather than only focusing search', async () => {
    renderScreen();

    const searchInput = screen.getByLabelText('Rechercher une discussion, une personne ou un message');
    const newThreadBtns = await screen.findAllByRole('button', { name: 'Nouvelle discussion' });
    expect(newThreadBtns.length).toBeGreaterThan(0);

    fireEvent.click(newThreadBtns[0]);

    // The new-conversation directory drawer should open (not merely focusing searchInput).
    expect(document.activeElement).not.toBe(searchInput);
    expect(await screen.findByLabelText('Rechercher un voyageur')).toBeTruthy();
  });

  it('5. filter tablist exposes all 5 tabs including Demandes with horizontal scroll support', () => {
    renderScreen();

    const tablist = screen.getByRole('tablist', { name: 'Filtrer les discussions' });
    expect(tablist.className).toContain('overflow-x-auto');
    expect(tablist.className).toContain('no-scrollbar');

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(5);
    expect(screen.getByRole('tab', { name: 'Demandes' })).toBeTruthy();
  });

  it('6. initial data load fires once under StrictMode instead of 2x', async () => {
    function Probe() {
      useConversations('user-strict-1');
      return null;
    }

    render(
      <React.StrictMode>
        <Probe />
      </React.StrictMode>
    );

    await waitFor(() => expect(getConversationsMock).toHaveBeenCalled());
    expect(getConversationsMock).toHaveBeenCalledTimes(1);
  });
});
