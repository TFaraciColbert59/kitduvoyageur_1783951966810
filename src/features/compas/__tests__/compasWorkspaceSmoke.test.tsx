// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import type { CompasV6Plan } from '../v6/types';

vi.mock('next/dynamic', () => ({
  default: () => () => null,
}));

import { CompasLivingWorkspace } from '../v6/components/CompasLivingWorkspace';

describe('CompasLivingWorkspace smoke', () => {
  it('mounts cleanly with SlotShell and default 35dvh peek detent', () => {
    const plan: CompasV6Plan = {
      tripId: '00000000-0000-4000-8000-000000000001',
      tripSlug: 'lisbonne-3j',
      persisted: true,
      prompt: 'Lisbonne 3 jours',
      title: 'Lisbonne · 3j',
      origin: 'Paris',
      destination: 'Lisbonne',
      countryCode: 'PT',
      startDate: '2026-12-05',
      endDate: '2026-12-07',
      durationDays: 3,
      partySize: 1,
      activity: 'citytrip',
      pace: 'normal',
      nights: 'hebergement',
      level: 'aguerri',
      carFree: false,
      profileAdaptedAs: 'aventurier',
      usedAi: false,
      deductions: [],
      highlights: [],
      days: [
        {
          day: 1,
          date: '2026-12-05',
          title: 'Arrivée',
          from: 'Paris',
          to: 'Lisbonne',
          lat: 38.72,
          lon: -9.14,
          distanceKm: 8,
          elevationGainM: 120,
          move: 'marche',
          stayName: 'Hôtel Lisbonne',
          stayKind: 'hebergement',
          stayPriceEur: 80,
          notes: null,
        },
      ],
      kit: [],
      budgetLines: [
        {
          id: 'b1',
          category: 'transport',
          label: 'Vol',
          amountEur: 200,
          perPersonEur: 200,
          detail: null,
        },
      ],
      totalBudgetEur: 200,
      budgetPerPersonEur: 200,
      bookings: [],
      weatherSummary: 'Ensoleillé',
      formalities: [],
      safetyNotes: [],
      generatedAt: '2026-11-28T00:00:00Z',
    };

    const { container } = render(
      <CompasLivingWorkspace
        plan={plan}
        onPlanChange={() => {}}
        onRefinePrompt={() => {}}
        onOpenSettings={() => {}}
        onNewTrip={() => {}}
      />
    );

    expect(container.querySelector('.lkdv-slot-shell')).toBeTruthy();
    expect(container.querySelector('.cp6-sheet-main')?.getAttribute('data-detent')).toBe('peek');
  });
});
