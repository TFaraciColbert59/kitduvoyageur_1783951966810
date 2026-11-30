import { describe, expect, it } from 'vitest';
import {
  applyBookingAlternativeSelection,
  filterWorkspaceBookings,
} from '../../engine/workspaceStateHelpers';
import type { CompasV6BookingOffer, CompasV6Plan } from '../../types';

function makeSamplePlan(): CompasV6Plan {
  const bookings: CompasV6BookingOffer[] = [
    {
      id: 'offer-flight-1',
      vertical: 'flight',
      provider: 'routestack',
      title: 'Vol A/R Paris ⇄ Rovaniemi',
      subtitle: '2026-12-10 → 2026-12-14',
      amountEur: 320,
      currency: 'EUR',
      date: '2026-12-10',
      chapterId: null,
      bookableInApp: true,
    },
    {
      id: 'offer-stay-j1',
      vertical: 'hotel',
      provider: 'lkdv-stays',
      title: '1 nuit — Rovaniemi Lodge',
      subtitle: 'J1 · Calibré',
      amountEur: 120,
      currency: 'EUR',
      date: '2026-12-10',
      dayNumber: 1,
      chapterId: 'ch-laponie',
      bookableInApp: true,
      selectedAlternativeId: 'alt-j1-cal',
      alternatives: [
        {
          id: 'alt-j1-eco',
          tier: 'eco_bivouac',
          label: 'Bivouac / Cabane 0 €',
          title: 'Cabane libre nordique — Rovaniemi',
          subtitle: 'Gratuit · Abri bois',
          amountEur: 0,
          stayKind: 'bivouac',
        },
        {
          id: 'alt-j1-cal',
          tier: 'calibrated',
          label: 'Calibré',
          title: '1 nuit — Rovaniemi Lodge',
          subtitle: 'J1 · Calibré',
          amountEur: 120,
          stayKind: 'hebergement',
        },
        {
          id: 'alt-j1-comf',
          tier: 'comfort_gem',
          label: 'Pépite confort',
          title: 'Igloo de verre — Aurores Rovaniemi',
          subtitle: 'Vue ciel polaire',
          amountEur: 290,
          stayKind: 'hebergement',
        },
      ],
    },
    {
      id: 'offer-stay-j2',
      vertical: 'bivouac',
      provider: 'lkdv-bivouac',
      title: 'Cabane libre — Inari',
      subtitle: 'J2 · Spot légal',
      amountEur: 0,
      currency: 'EUR',
      date: '2026-12-11',
      dayNumber: 2,
      chapterId: 'ch-laponie',
      bookableInApp: false,
    },
    {
      id: 'offer-act-aurora',
      vertical: 'activity',
      provider: 'lkdv-activities',
      title: 'Chasse aux aurores boréales — Inari',
      subtitle: 'J2 · 21h30',
      amountEur: 0,
      currency: 'EUR',
      date: '2026-12-11',
      dayNumber: 2,
      chapterId: 'ch-laponie',
      provenanceBadge: "D'après ton post communauté",
      bookableInApp: true,
    },
    {
      id: 'offer-act-lofoten',
      vertical: 'activity',
      provider: 'lkdv-activities',
      title: 'Kayak fjord — Reine',
      subtitle: 'J8 · Lofoten',
      amountEur: 75,
      currency: 'EUR',
      date: '2026-12-17',
      dayNumber: 8,
      chapterId: 'ch-lofoten',
      bookableInApp: true,
    },
  ];

  return {
    tripId: 'trip-1',
    tripSlug: 'laponie-4j',
    persisted: true,
    prompt: '4 jours en Laponie',
    title: 'Laponie · 4j',
    origin: 'Paris',
    destination: 'Laponie',
    countryCode: 'FI',
    startDate: '2026-12-10',
    endDate: '2026-12-13',
    durationDays: 2,
    partySize: 2,
    activity: 'trekking',
    pace: 'normal',
    nights: 'mixte',
    level: 'regulier',
    carFree: false,
    profileAdaptedAs: 'aventurier',
    usedAi: true,
    deductions: [],
    highlights: [],
    days: [
      {
        day: 1,
        date: '2026-12-10',
        title: 'Rovaniemi',
        from: 'Paris',
        to: 'Rovaniemi',
        lat: 66.5,
        lon: 25.72,
        distanceKm: 10,
        elevationGainM: 120,
        move: 'vol',
        stayName: 'Rovaniemi Lodge',
        stayKind: 'hebergement',
        stayPriceEur: 60,
        notes: 'Arrivée',
        chapterId: 'ch-laponie',
      },
      {
        day: 2,
        date: '2026-12-11',
        title: 'Inari',
        from: 'Rovaniemi',
        to: 'Inari',
        lat: 68.9,
        lon: 27.02,
        distanceKm: 14,
        elevationGainM: 210,
        move: 'marche',
        stayName: 'Cabane libre — Inari',
        stayKind: 'bivouac',
        stayPriceEur: 0,
        notes: 'Aurores',
        chapterId: 'ch-laponie',
      },
    ],
    kit: [],
    budgetLines: [
      { id: 'b-transport', category: 'transport', label: 'Vol A/R', amountEur: 320, perPersonEur: 160, detail: null },
      { id: 'b-lodging', category: 'hebergement', label: 'Nuits', amountEur: 120, perPersonEur: 60, detail: null },
    ],
    totalBudgetEur: 440,
    budgetPerPersonEur: 220,
    targetBudgetEur: 500,
    budgetAlert: null,
    bookings,
    weatherSummary: 'Froid sec -12°C',
    formalities: [],
    safetyNotes: [],
    generatedAt: '2026-11-30T09:00:00Z',
  };
}

describe('Task 7 — Workspace Bookings Filtering & 3-Tier Alternative Switching', () => {
  it('filterWorkspaceBookings ne masque jamais aucune réservation en mode all, regroupe hotel+bivouac sous hotel, et filtre par chapitre', () => {
    const plan = makeSamplePlan();
    expect(filterWorkspaceBookings(plan.bookings, 'all', null)).toHaveLength(5);

    const nightsOnly = filterWorkspaceBookings(plan.bookings, 'hotel', null);
    expect(nightsOnly.map((b) => b.id)).toEqual(['offer-stay-j1', 'offer-stay-j2']);

    const actsOnly = filterWorkspaceBookings(plan.bookings, 'activity', null);
    expect(actsOnly.map((b) => b.id)).toEqual(['offer-act-aurora', 'offer-act-lofoten']);

    const lofotenOnly = filterWorkspaceBookings(plan.bookings, 'all', 'ch-lofoten');
    expect(lofotenOnly.map((b) => b.id)).toContain('offer-act-lofoten');
    expect(lofotenOnly.map((b) => b.id)).not.toContain('offer-stay-j1');
  });

  it('applyBookingAlternativeSelection bascule une nuit sur Bivouac 0 € ou Igloo confort et recalcule budget + alerte dépassement', () => {
    const plan = makeSamplePlan();

    // Bascule J1 sur Igloo de verre (290 €) -> budget passe de 440 € à 610 € (> cible 500 € -> alerte)
    const upgraded = applyBookingAlternativeSelection(plan, 'offer-stay-j1', 'alt-j1-comf');
    const upTicket = upgraded.bookings.find((b) => b.id === 'offer-stay-j1');
    expect(upTicket?.amountEur).toBe(290);
    expect(upTicket?.vertical).toBe('hotel');
    expect(upTicket?.selectedAlternativeId).toBe('alt-j1-comf');
    expect(upgraded.days[0].stayName).toBe('Igloo de verre — Aurores Rovaniemi');
    expect(upgraded.days[0].stayKind).toBe('hebergement');
    expect(upgraded.totalBudgetEur).toBe(610);
    expect(upgraded.budgetPerPersonEur).toBe(305);
    expect(upgraded.budgetAlert).toMatch(/110/);

    // Bascule J1 sur Bivouac / Cabane 0 € -> budget retombe à 320 € (<= cible 500 € -> alerte effacée)
    const eco = applyBookingAlternativeSelection(upgraded, 'offer-stay-j1', 'alt-j1-eco');
    const ecoTicket = eco.bookings.find((b) => b.id === 'offer-stay-j1');
    expect(ecoTicket?.amountEur).toBe(0);
    expect(ecoTicket?.vertical).toBe('bivouac');
    expect(eco.days[0].stayKind).toBe('bivouac');
    expect(eco.days[0].stayPriceEur).toBe(0);
    expect(eco.totalBudgetEur).toBe(320);
    expect(eco.budgetAlert).toBeNull();
  });
});
