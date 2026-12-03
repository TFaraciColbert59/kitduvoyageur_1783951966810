// @vitest-environment jsdom

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { CompasV6Plan } from '../types';
import {
  reconcilePlanDestination,
  resolveCuratedRealStages,
} from '../engine/realStagesFallback';
import { getSharedActiveTripId, setSharedActiveTripId } from '../engine/activeTripSync';
import { ExplorerCompasHud } from '../components/ExplorerCompasHud';
import { CompasWelcome } from '../components/CompasWelcome';
import { overlayStack } from '@/lib/ui/overlayStack';
import { OverlaySheet } from '@/components/compte/overlay/OverlaySheet';

vi.mock('../components/CompasLivingWorkspace', () => ({
  CompasLivingWorkspace: ({
    plan,
    onNewTrip,
    onExitCompas,
  }: {
    plan: CompasV6Plan;
    onNewTrip: () => void;
    onExitCompas?: () => void;
  }) => (
    <div data-testid="mock-compas-workspace">
      <span data-testid="workspace-trip-id">{plan.tripId}</span>
      <span data-testid="workspace-destination">{plan.destination}</span>
      <button type="button" aria-label="Nouveau voyage" onClick={onNewTrip}>
        +
      </button>
      {onExitCompas && (
        <button type="button" aria-label="Quitter Compas et revenir à Explorer" onClick={onExitCompas}>
          ×
        </button>
      )}
    </div>
  ),
}));

vi.mock('../components/HardSettingsDrawer', () => ({
  HardSettingsDrawer: () => null,
  countHardSettings: () => 0,
}));

vi.mock('../components/TripsSwitcherDrawer', () => ({
  TripsSwitcherDrawer: () => null,
}));

function buildStaleChartreusePlan(overrides: Partial<CompasV6Plan> = {}): CompasV6Plan {
  return {
    tripId: 'trip-iceland-1',
    tripSlug: 'tour-de-lisland',
    title: "tour de l'island",
    destination: 'Chartreuse',
    origin: 'Paris',
    startDate: '2026-07-10',
    endDate: '2026-07-15',
    durationDays: 6,
    partySize: 2,
    activity: 'roadtrip',
    nights: 'hebergement',
    pace: 'normal',
    totalBudgetEur: 1400,
    persisted: true,
    generatedAt: '2026-07-01T10:00:00.000Z',
    days: [
      {
        day: 1,
        date: '2026-07-10',
        title: 'Grenoble → Saint-Pierre-de-Chartreuse',
        from: 'Grenoble',
        to: 'Saint-Pierre-de-Chartreuse',
        lat: 45.25,
        lon: 5.85,
        move: 'voiture',
        distanceKm: 28,
        elevationGainM: 420,
        stayName: 'Auberge de Chartreuse',
        stayKind: 'hebergement',
        stayPriceEur: 95,
        weatherLabel: 'Clair',
        notes: 'Etape locale Chartreuse',
      },
      {
        day: 2,
        date: '2026-07-11',
        title: 'Saint-Pierre-de-Chartreuse → Chamechaude',
        from: 'Saint-Pierre-de-Chartreuse',
        to: 'Chamechaude',
        lat: 45.28,
        lon: 5.79,
        move: 'marche',
        distanceKm: 14,
        elevationGainM: 680,
        stayName: 'Hôtel du Sappey-en-Chartreuse',
        stayKind: 'hebergement',
        stayPriceEur: 90,
        weatherLabel: 'Clair',
        notes: 'Rando locale Chartreuse',
      },
    ],
    kit: [],
    budgetLines: [],
    bookings: [
      {
        id: 'stay-chartreuse-1',
        vertical: 'hotel',
        title: 'Hôtel Chartreuse',
        provider: 'nuitee',
        amountEur: 95,
        currency: 'EUR',
        status: 'available',
      },
    ],
    formalities: [],
    safetyNotes: [],
    deductions: [],
    ...overrides,
  };
}

describe('Compas V6 — destination consistency, active trip sync & Escape trap', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    overlayStack.resetForTest();
    global.fetch = originalFetch;
    document.body.classList.remove('lkdv-dialog-open');
    document.body.style.overflow = '';
  });

  it('never silently falls back to Chartreuse (45.25, 5.85) for a trip titled "tour de l\'island" or destination Iceland', () => {
    const islandStages = resolveCuratedRealStages("tour de l'island", null, 6);
    expect(islandStages).not.toBeNull();
    expect(islandStages!.length).toBe(6);
    expect(islandStages![0].lat).toBeGreaterThan(63);
    expect(islandStages![0].lon).toBeLessThan(-13);

    const stale = buildStaleChartreusePlan();
    const reconciled = reconcilePlanDestination(stale, {
      title: "tour de l'island",
      destinationName: 'Iceland',
      countryCode: 'IS',
    });

    expect(reconciled.destination).toMatch(/Island|Iceland/i);
    expect(reconciled.days.length).toBe(6);
    for (const day of reconciled.days) {
      expect(day.lat).toBeGreaterThan(62);
      expect(day.lon).toBeLessThan(-12);
      expect(Math.abs((day.lat ?? 0) - 45.25)).toBeGreaterThan(10);
      expect(day.stayName ?? '').not.toMatch(/Chartreuse|Sappey/i);
    }
    expect(reconciled.bookings.some((b) => /Chartreuse/i.test(b.title))).toBe(false);
  });

  it('returns cleanly from Nouveau voyage (+) to active trip on Escape and exposes a visible close button', async () => {
    const icelandPlan = reconcilePlanDestination(buildStaleChartreusePlan(), {
      title: "tour de l'island",
      destinationName: 'Islande',
      countryCode: 'IS',
    });

    window.localStorage.setItem('lkdv.compas.v6.offline_plan', JSON.stringify(icelandPlan));
    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/voyages/mine')) {
        return {
          ok: true,
          json: async () => ({
            trips: [
              {
                id: 'trip-iceland-1',
                slug: 'tour-de-lisland',
                title: "tour de l'island",
                destination_name: 'Islande',
              },
            ],
          }),
        } as Response;
      }
      if (url.includes('/api/compas/plan')) {
        return {
          ok: true,
          json: async () => ({ success: true, plan: icelandPlan }),
        } as Response;
      }
      return { ok: false, json: async () => ({}) } as Response;
    }) as typeof fetch;

    const onClose = vi.fn();
    render(<ExplorerCompasHud mapInstance={null} onClose={onClose} />);

    // 1. Starts in workspace with active trip
    expect(await screen.findByTestId('mock-compas-workspace')).toBeTruthy();

    // 2. Click Nouveau voyage (+) -> enters prompt view
    fireEvent.click(screen.getByRole('button', { name: 'Nouveau voyage' }));
    expect(screen.getByTestId('cp6-floating-prompt')).toBeTruthy();

    // 3. Visible close button is exposed even in prompt view
    expect(screen.getByRole('button', { name: 'Fermer Compas' })).toBeTruthy();

    // 4. Pressing Escape anywhere inside Nouveau voyage (+) returns cleanly to active trip workspace
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.getByTestId('mock-compas-workspace')).toBeTruthy();
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('calls onClose on Escape when there is no active trip in Nouveau voyage (+)', async () => {
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ trips: [] }),
    })) as unknown as typeof fetch;

    const onClose = vi.fn();
    render(<ExplorerCompasHud mapInstance={null} forceNewPrompt onClose={onClose} />);

    expect(screen.getByTestId('cp6-floating-prompt')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Fermer Compas' })).toBeTruthy();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('CompasWelcome always exposes a visible × close control (aria-label="Fermer Compas") and closes on Escape', () => {
    const onClose = vi.fn();
    render(
      <CompasWelcome
        displayName="Camille"
        profileLabel="Randonneur"
        recommendations={[]}
        hardSettings={{}}
        hasSavedPlan={false}
        onOpenSettings={vi.fn()}
        onSubmitPrompt={vi.fn()}
        onClose={onClose}
      />
    );

    const closeBtn = screen.getByRole('button', { name: 'Fermer Compas' });
    expect(closeBtn).toBeTruthy();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('syncs ExplorerCompasHud active trip with shared activeTripId even when localStorage has another cached trip', async () => {
    const staleOtherPlan = buildStaleChartreusePlan({
      tripId: 'trip-old-chartreuse',
      title: 'Week-end Chartreuse',
      destination: 'Chartreuse',
    });
    const icelandPlan = reconcilePlanDestination(buildStaleChartreusePlan(), {
      title: "tour de l'island",
      destinationName: 'Islande',
      countryCode: 'IS',
    });

    window.localStorage.setItem('lkdv.compas.v6.offline_plan', JSON.stringify(staleOtherPlan));
    setSharedActiveTripId('trip-iceland-1');

    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/voyages/mine')) {
        return {
          ok: true,
          json: async () => ({
            trips: [
              { id: 'trip-old-chartreuse', slug: 'old-chartreuse', title: 'Week-end Chartreuse', destination_name: 'Chartreuse' },
              { id: 'trip-iceland-1', slug: 'tour-de-lisland', title: "tour de l'island", destination_name: 'Islande' },
            ],
          }),
        } as Response;
      }
      if (url.includes('/api/compas/plan') && url.includes('trip-iceland-1')) {
        return {
          ok: true,
          json: async () => ({ success: true, plan: icelandPlan }),
        } as Response;
      }
      return { ok: false, json: async () => ({}) } as Response;
    }) as typeof fetch;

    render(<ExplorerCompasHud mapInstance={null} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByTestId('workspace-trip-id').textContent).toBe('trip-iceland-1');
    });
    expect(screen.getByTestId('workspace-destination').textContent).toMatch(/Island/i);
    expect(getSharedActiveTripId()).toBe('trip-iceland-1');
  });

  it('CompasWelcome ignores Escape when escapeDisabled or an open dialog is present, and ExplorerCompasHud avoids duplicate plan fetches for initialTripId', async () => {
    const onCloseWelcome = vi.fn();
    render(
      <>
        <CompasWelcome
          displayName="Camille"
          profileLabel="Randonneur"
          recommendations={[]}
          hardSettings={{}}
          hasSavedPlan={false}
          escapeDisabled
          onOpenSettings={vi.fn()}
          onSubmitPrompt={vi.fn()}
          onClose={onCloseWelcome}
        />
        <div role="dialog" aria-label="Réglages" />
      </>
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCloseWelcome).not.toHaveBeenCalled();

    cleanup();

    const icelandPlan = reconcilePlanDestination(buildStaleChartreusePlan(), {
      title: "tour de l'island",
      destinationName: 'Islande',
      countryCode: 'IS',
    });

    const planFetchSpy = vi.fn();
    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/voyages/mine')) {
        return {
          ok: true,
          json: async () => ({
            trips: [
              { id: 'trip-iceland-1', slug: 'tour-de-lisland', title: "tour de l'island", destination_name: 'Islande' },
            ],
          }),
        } as Response;
      }
      if (url.includes('/api/compas/plan')) {
        planFetchSpy(url);
        return {
          ok: true,
          json: async () => ({ success: true, plan: icelandPlan }),
        } as Response;
      }
      return { ok: false, json: async () => ({}) } as Response;
    }) as typeof fetch;

    render(<ExplorerCompasHud mapInstance={null} initialTripId="trip-iceland-1" onClose={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-compas-workspace')).toBeTruthy();
    });
    expect(planFetchSpy).toHaveBeenCalledTimes(1);
  });

  it('stacks OverlaySheet above ExplorerCompasHud: Escape closes only the child and keeps lkdv-dialog-open active', async () => {
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ trips: [] }),
    })) as unknown as typeof fetch;

    const onCloseHud = vi.fn();
    const onCloseChild = vi.fn();

    function StackedCompasHarness() {
      const [childOpen, setChildOpen] = React.useState(true);
      return (
        <>
          <ExplorerCompasHud mapInstance={null} forceNewPrompt onClose={onCloseHud} />
          {childOpen ? (
            <OverlaySheet
              title="Détail empilé"
              onClose={() => {
                onCloseChild();
                setChildOpen(false);
              }}
            >
              <div>Contenu empilé</div>
            </OverlaySheet>
          ) : null}
        </>
      );
    }

    render(<StackedCompasHarness />);

    expect(screen.getByRole('dialog', { name: 'Détail empilé' })).toBeTruthy();
    expect(document.body.classList.contains('lkdv-dialog-open')).toBe(true);

    // 1er Échap : ferme uniquement l'OverlaySheet empilé, pas ExplorerCompasHud.
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Détail empilé' })).toBeNull();
    });
    expect(onCloseChild).toHaveBeenCalledTimes(1);
    expect(onCloseHud).not.toHaveBeenCalled();
    expect(document.body.classList.contains('lkdv-dialog-open')).toBe(true);
  });
});
