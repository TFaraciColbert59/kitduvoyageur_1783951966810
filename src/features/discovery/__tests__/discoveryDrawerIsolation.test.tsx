// @vitest-environment jsdom
import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiscoveryActivityDrawer } from '@/features/discovery-activities/components/DiscoveryActivityDrawer';
import { DiscoveryActivitiesHubDrawer } from '@/features/discovery-activities/components/DiscoveryActivitiesHubDrawer';
import type { DiscoveryActivity } from '@/features/discovery-activities/types';

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const ACTIVITY_A_FONTAINEBLEAU: DiscoveryActivity = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Blocs de grès & circuit bleu du Cuvier',
  activityType: 'escalade',
  description: 'Secteur mythique de bloc en forêt de Fontainebleau.',
  lat: 48.442,
  lon: 2.633,
  locationLabel: 'Fontainebleau, France',
  countryCode: 'FR',
  priceLabel: 'Gratuit',
  priceEur: 0,
  openingHours: 'Accès libre 24h/24',
  websiteUrl: null,
  phone: null,
  accessNotes: 'Parking du Bas-Cuvier à 5 min.',
  durationMin: 180,
  bestSeasons: ['printemps', 'automne'],
  recommendedGearIds: [],
  tags: ['bloc', 'fontainebleau'],
  coverImageUrl: null,
  upvotesCount: 12,
  downvotesCount: 1,
  score: 11,
  verificationsCount: 4,
  trustStatus: 'verifie_communaute',
  revisionCount: 3,
  linkedPostId: null,
  createdBy: 'user-fr',
  lastEditedBy: 'user-fr',
  author: { id: 'user-fr', fullName: 'Camille', avatarUrl: null },
  userVote: 0,
  createdAt: '2026-10-01T10:00:00Z',
  updatedAt: '2026-11-01T10:00:00Z',
  revisions: [],
};

const ACTIVITY_B_REYKJADALUR: DiscoveryActivity = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Reykjadalur',
  activityType: 'bien_etre_source',
  description: 'Rivière géothermale sauvage en Islande.',
  lat: 64.022,
  lon: -21.211,
  locationLabel: 'Hveragerði, Islande',
  countryCode: 'IS',
  priceLabel: 'Parking 12 €',
  priceEur: 12,
  openingHours: '07h00–22h00',
  websiteUrl: 'https://example.is/reykjadalur',
  phone: null,
  accessNotes: 'Randonnée de 3 km depuis le parking.',
  durationMin: 120,
  bestSeasons: ['ete', 'hiver'],
  recommendedGearIds: [],
  tags: ['islande', 'source'],
  coverImageUrl: null,
  upvotesCount: 2,
  downvotesCount: 1,
  score: 1,
  verificationsCount: 1,
  trustStatus: 'nouveau',
  revisionCount: 1,
  linkedPostId: null,
  createdBy: 'user-is',
  lastEditedBy: 'user-is',
  author: { id: 'user-is', fullName: 'Sigrún', avatarUrl: null },
  userVote: 0,
  createdAt: '2026-10-02T10:00:00Z',
  updatedAt: '2026-11-02T10:00:00Z',
  revisions: [],
};

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('DiscoveryActivityDrawer · POI data isolation & race protection', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('aborts stale fetch for Reykjadalur (B) and never leaks B into Cuvier (A) or edit form', async () => {
    const deferredB = createDeferred<Response>();
    const deferredA = createDeferred<Response>();
    const signalsByUrl = new Map<string, AbortSignal | undefined>();

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      signalsByUrl.set(url, init?.signal);
      if (url.includes(ACTIVITY_B_REYKJADALUR.id)) {
        return deferredB.promise;
      }
      if (url.includes(ACTIVITY_A_FONTAINEBLEAU.id)) {
        return deferredA.promise;
      }
      return Promise.resolve(new Response(JSON.stringify({ error: 'Not found' }), { status: 404 }));
    });
    vi.stubGlobal('fetch', fetchMock);

    // 1. Open drawer on activity B (Reykjadalur) and start editing B's price + reason
    const { rerender } = render(
      <DiscoveryActivityDrawer
        open
        activityId={ACTIVITY_B_REYKJADALUR.id}
        initialActivity={ACTIVITY_B_REYKJADALUR}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Reykjadalur' })).toBeTruthy();

    // Click B's price cell to open the edit form prefilled with B's price ("Parking 12 €")
    fireEvent.click(screen.getByText('Parking 12 €'));
    const valueInputB = screen.getByLabelText(/Nouvelle valeur/i) as HTMLInputElement;
    const reasonInputB = screen.getByLabelText(/Source \/ justification/i) as HTMLInputElement;
    expect(valueInputB.value).toBe('Parking 12 €');
    fireEvent.change(valueInputB, { target: { value: 'Parking 18 € (Islande)' } });
    fireEvent.change(reasonInputB, { target: { value: 'Vu en Islande hier' } });

    // 2. Switch immediately to activity A (Fontainebleau Cuvier) while B's fetch is still in flight
    rerender(
      <DiscoveryActivityDrawer
        open
        activityId={ACTIVITY_A_FONTAINEBLEAU.id}
        initialActivity={ACTIVITY_A_FONTAINEBLEAU}
        onClose={vi.fn()}
      />,
    );

    // B's in-flight request must have been aborted via AbortController
    const signalB = signalsByUrl.get(
      `/api/discovery-activities/${encodeURIComponent(ACTIVITY_B_REYKJADALUR.id)}`,
    );
    expect(signalB).toBeDefined();
    expect(signalB?.aborted).toBe(true);

    // Resolve A first
    await act(async () => {
      deferredA.resolve(
        new Response(JSON.stringify({ activity: ACTIVITY_A_FONTAINEBLEAU }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
      await deferredA.promise;
    });

    // Now resolve the delayed fetch for B AFTER A has settled (simulating a transport ignoring abort)
    await act(async () => {
      deferredB.resolve(
        new Response(JSON.stringify({ activity: ACTIVITY_B_REYKJADALUR }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
      await deferredB.promise;
    });

    // 3. Drawer MUST strictly display A's name, score (+11), and pricing (Gratuit) — never B!
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Blocs de grès & circuit bleu du Cuvier' }),
      ).toBeTruthy();
    });
    expect(screen.queryByRole('heading', { name: 'Reykjadalur' })).toBeNull();
    expect(screen.getByText('+11')).toBeTruthy();
    expect(screen.queryByText('+1')).toBeNull();
    expect(screen.getByText('Gratuit')).toBeTruthy();
    expect(screen.queryByText('Parking 12 €')).toBeNull();

    // 4. Switching to "Modifier" tab MUST NOT carry over B's edit form values or reason
    fireEvent.click(screen.getByRole('tab', { name: /Modifier/i }));
    const valueInputA = screen.getByLabelText(/Nouvelle valeur/i) as HTMLInputElement;
    const reasonInputA = screen.getByLabelText(/Source \/ justification/i) as HTMLInputElement;
    expect(valueInputA.value).not.toContain('Islande');
    expect(valueInputA.value).not.toContain('12 €');
    expect(valueInputA.value).not.toContain('18 €');
    expect(reasonInputA.value).toBe('');
  });

  it('ignores stale initialActivity if initialActivity.id does not match activityId', async () => {
    const deferredA = createDeferred<Response>();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => deferredA.promise),
    );

    render(
      <DiscoveryActivityDrawer
        open
        activityId={ACTIVITY_A_FONTAINEBLEAU.id}
        initialActivity={ACTIVITY_B_REYKJADALUR}
        onClose={vi.fn()}
      />,
    );

    // Must never render Reykjadalur when activityId is Cuvier
    expect(screen.queryByRole('heading', { name: 'Reykjadalur' })).toBeNull();
    expect(screen.queryByText('Parking 12 €')).toBeNull();

    await act(async () => {
      deferredA.resolve(
        new Response(JSON.stringify({ activity: ACTIVITY_A_FONTAINEBLEAU }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
      await deferredA.promise;
    });

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Blocs de grès & circuit bleu du Cuvier' }),
      ).toBeTruthy();
    });
    expect(screen.getByText('+11')).toBeTruthy();
  });

  it('does not fly the map to Reykjadalur or stay stuck on stale POI when closing a pin-opened hub drawer', async () => {
    const onSelectCoordinates = vi.fn();
    const onClose = vi.fn();

    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes(ACTIVITY_A_FONTAINEBLEAU.id)) {
          return Promise.resolve(
            new Response(JSON.stringify({ activity: ACTIVITY_A_FONTAINEBLEAU }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({ activities: [ACTIVITY_B_REYKJADALUR, ACTIVITY_A_FONTAINEBLEAU] }),
            {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            },
          ),
        );
      }),
    );

    const { rerender } = render(
      <DiscoveryActivitiesHubDrawer
        open
        initialActivityId={ACTIVITY_A_FONTAINEBLEAU.id}
        initialActivity={ACTIVITY_A_FONTAINEBLEAU}
        onClose={onClose}
        onSelectCoordinates={onSelectCoordinates}
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Blocs de grès & circuit bleu du Cuvier' }),
      ).toBeTruthy();
    });

    // Must never auto-select or fly to Reykjadalur
    expect(onSelectCoordinates).not.toHaveBeenCalled();

    // Closing the pin-opened drawer should close the hub cleanly instead of dropping onto Reykjadalur list
    fireEvent.click(screen.getByRole('button', { name: /Fermer la fiche activité/i }));
    expect(onClose).toHaveBeenCalledTimes(1);

    // When parent sets open=false and initialActivityId=null, drawer must unmount completely
    rerender(
      <DiscoveryActivitiesHubDrawer
        open={false}
        initialActivityId={null}
        initialActivity={null}
        onClose={onClose}
        onSelectCoordinates={onSelectCoordinates}
      />,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens a deep-linked activity cleanly without initialActivity and closes the hub on dismiss', async () => {
    const onClose = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes(ACTIVITY_A_FONTAINEBLEAU.id)) {
          return Promise.resolve(
            new Response(JSON.stringify({ activity: ACTIVITY_A_FONTAINEBLEAU }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          );
        }
        return Promise.resolve(new Response(JSON.stringify({ activities: [] }), { status: 200 }));
      }),
    );

    render(
      <DiscoveryActivitiesHubDrawer
        open
        initialActivityId={ACTIVITY_A_FONTAINEBLEAU.id}
        initialActivity={null}
        onClose={onClose}
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Blocs de grès & circuit bleu du Cuvier' }),
      ).toBeTruthy();
    });
    expect(screen.getByText('+11')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Fermer la fiche activité/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('returns to the Hub list when closing a detail drawer opened from the Hub list', async () => {
    const onClose = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes(ACTIVITY_A_FONTAINEBLEAU.id)) {
          return Promise.resolve(
            new Response(JSON.stringify({ activity: ACTIVITY_A_FONTAINEBLEAU }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          );
        }
        return Promise.resolve(
          new Response(JSON.stringify({ activities: [ACTIVITY_A_FONTAINEBLEAU] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }),
    );

    function Harness() {
      const [selectedId, setSelectedId] = React.useState<string | null>(null);
      return (
        <DiscoveryActivitiesHubDrawer
          open
          initialActivityId={selectedId}
          onClose={onClose}
          onSelectCoordinates={({ id }) => {
            if (id) setSelectedId(id);
          }}
        />
      );
    }

    render(<Harness />);

    // Hub list loads and shows Activity A
    const listBtn = await screen.findByRole('button', {
      name: /Blocs de grès & circuit bleu du Cuvier/i,
    });
    fireEvent.click(listBtn);

    // Detail drawer opens
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Blocs de grès & circuit bleu du Cuvier' }),
      ).toBeTruthy();
    });

    // Closing detail drawer returns to the Hub list instead of closing the Hub
    fireEvent.click(screen.getByRole('button', { name: /Fermer la fiche activité/i }));
    expect(onClose).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Activités Découverte \(Wiki\)/i })).toBeTruthy();
    });
  });

  it('aborts in-flight vote and revision requests when switching to another POI', async () => {
    const deferredVoteB = createDeferred<Response>();
    const deferredRevB = createDeferred<Response>();
    let voteSignalB: AbortSignal | undefined;
    let revSignalB: AbortSignal | undefined;

    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith('/vote')) {
          voteSignalB = init?.signal;
          return deferredVoteB.promise;
        }
        if (url.endsWith('/revisions')) {
          revSignalB = init?.signal;
          return deferredRevB.promise;
        }
        if (url.includes(ACTIVITY_B_REYKJADALUR.id)) {
          return Promise.resolve(
            new Response(JSON.stringify({ activity: ACTIVITY_B_REYKJADALUR }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          );
        }
        return Promise.resolve(
          new Response(JSON.stringify({ activity: ACTIVITY_A_FONTAINEBLEAU }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }),
    );

    const { rerender } = render(
      <DiscoveryActivityDrawer
        open
        activityId={ACTIVITY_B_REYKJADALUR.id}
        initialActivity={ACTIVITY_B_REYKJADALUR}
        onClose={vi.fn()}
      />,
    );

    // Trigger vote on B while staying open
    fireEvent.click(screen.getByRole('button', { name: /Voter pour/i }));
    expect(voteSignalB).toBeDefined();
    expect(voteSignalB?.aborted).toBe(false);

    // Switch to Wiki tab on B and submit a revision (aborts prior vote mutation & starts revision fetch)
    fireEvent.click(screen.getByRole('tab', { name: /Modifier/i }));
    fireEvent.change(screen.getByLabelText(/Nouvelle valeur/i), { target: { value: '18 €' } });
    fireEvent.click(screen.getByRole('button', { name: /Soumettre cette modification Wiki/i }));
    expect(voteSignalB?.aborted).toBe(true);
    expect(revSignalB).toBeDefined();
    expect(revSignalB?.aborted).toBe(false);

    // Switch to Activity A before B's revision resolves
    rerender(
      <DiscoveryActivityDrawer
        open
        activityId={ACTIVITY_A_FONTAINEBLEAU.id}
        initialActivity={ACTIVITY_A_FONTAINEBLEAU}
        onClose={vi.fn()}
      />,
    );

    expect(revSignalB?.aborted).toBe(true);

    // Late resolution of both B mutations must not overwrite A's score or switch A's tab to history
    await act(async () => {
      deferredVoteB.resolve(
        new Response(JSON.stringify({ score: 99, userVote: 1 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
      deferredRevB.resolve(
        new Response(JSON.stringify({ appliedImmediately: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
      await Promise.all([deferredVoteB.promise, deferredRevB.promise]);
    });

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Blocs de grès & circuit bleu du Cuvier' }),
      ).toBeTruthy();
    });
    expect(screen.getByText('+11')).toBeTruthy();
    expect(screen.queryByText('+99')).toBeNull();
    expect(screen.getByRole('tab', { name: /Fiche/i }).getAttribute('aria-selected')).toBe('true');
  });
});
