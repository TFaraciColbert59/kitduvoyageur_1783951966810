import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  assembleRealWorldEconomicsAndSafety,
  mergeStageLiveOffers,
} from '../realPlanAssembler';
import type { ResolvedTripIntent } from '../deductionEngine';
import type {
  CompasV6BookingOffer,
  CompasV6Day,
  UserFusionContext,
} from '../../types';
import type {
  BookingCandidate,
  BookingSearchRequest,
  BookingSearchResult,
} from '@/features/booking/server/bookingProviderTypes';

const mockGetUser = vi.fn();
const mockSearch = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
  })),
}));

vi.mock('@/features/booking/server/bookingProvider', () => ({
  createBookingProvider: vi.fn(() => ({
    id: 'router',
    mode: 'live',
    supportedVerticals: ['flight', 'hotel', 'car', 'activity'],
    supports: () => true,
    isConfigured: () => true,
    search: mockSearch,
    revalidate: vi.fn(),
    checkoutUrl: vi.fn(),
  })),
}));

function makeFusion(overrides: Partial<UserFusionContext> = {}): UserFusionContext {
  return {
    userId: 'user-1',
    displayName: 'Alex',
    homeCity: 'Paris',
    homeCountryCode: 'FR',
    inferredProfile: 'polyvalent',
    inferredLevel: 'regulier',
    favoriteActivities: ['roadtrip', 'hiking'],
    recentDestinations: [],
    clubNames: [],
    inventory: [],
    socialListings: [],
    shopCatalog: [],
    ...overrides,
  };
}

function makeIntent(overrides: Partial<ResolvedTripIntent> = {}): ResolvedTripIntent {
  return {
    origin: 'Paris',
    destination: 'Bretagne',
    startDate: '2026-07-01',
    endDate: '2026-07-06',
    durationDays: 6,
    partySize: 2,
    activity: 'roadtrip',
    pace: 'normal',
    nights: 'hebergement',
    level: 'regulier',
    budgetEur: 1400,
    carFree: false,
    maxPackKg: null,
    wishes: [],
    avoid: [],
    deductions: [],
    ...overrides,
  };
}

function addDays(iso: string, offset: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

describe('Task 4: Exhaustive stage-by-stage bookings, 3-tier nights & micro-logistics budget', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1', email: 'alex@lkdv.test' } } });
  });

  it('Test 1: 6-day (5-night) road-trip emits 5 distinct 3-tier night tickets, fuel + tolls lines and petits plaisirs', () => {
    const intent = makeIntent();
    const stops = [
      { name: 'Saint-Malo', lat: 48.6493, lon: -2.0257, km: 110 },
      { name: 'Perros-Guirec', lat: 48.8136, lon: -3.4437, km: 145 },
      { name: 'Presqu’île de Crozon', lat: 48.2456, lon: -4.4892, km: 135 },
      { name: 'Pointe du Raz', lat: 48.0402, lon: -4.741, km: 95 },
      { name: 'Quiberon', lat: 47.4841, lon: -3.1204, km: 160 },
      { name: 'Vannes (retour)', lat: 47.6582, lon: -2.7608, km: 65 },
    ];

    const days: CompasV6Day[] = stops.map((s, idx) => ({
      day: idx + 1,
      date: addDays(intent.startDate, idx),
      title: `Étape ${idx + 1} — ${s.name}`,
      from: idx === 0 ? intent.origin : stops[idx - 1].name,
      to: s.name,
      lat: s.lat,
      lon: s.lon,
      distanceKm: s.km,
      elevationGainM: 180,
      move: 'voiture',
      stayName: idx === stops.length - 1 ? null : s.name,
      stayKind: 'hebergement',
      stayPriceEur: null,
      notes: null,
      chapterId: 'ch-bretagne',
      countryCode: 'FR',
    }));

    const econ = assembleRealWorldEconomicsAndSafety({
      intent,
      fusion: makeFusion(),
      originGeo: { lat: 48.8566, lon: 2.3522, countryCode: 'FR', airportIata: 'CDG' },
      destGeo: { lat: 48.2, lon: -3.5, countryCode: 'FR' },
      days,
      kit: [],
      minTempC: 14,
    });

    const nightBookings = econ.bookings.filter(
      (b) => b.vertical === 'hotel' || b.vertical === 'bivouac'
    );
    expect(nightBookings).toHaveLength(5);
    expect(nightBookings.map((b) => b.dayNumber)).toEqual([1, 2, 3, 4, 5]);

    for (const night of nightBookings) {
      expect(night.vertical).toBe('hotel');
      expect(night.chapterId).toBe('ch-bretagne');
      expect(night.provenanceBadge).toBeTruthy();
      expect(night.alternatives).toHaveLength(3);
      const tiers = night.alternatives!.map((a) => a.tier);
      expect(tiers).toEqual(['eco_bivouac', 'calibrated', 'comfort_gem']);

      const eco = night.alternatives!.find((a) => a.tier === 'eco_bivouac')!;
      const calibrated = night.alternatives!.find((a) => a.tier === 'calibrated')!;
      const comfort = night.alternatives!.find((a) => a.tier === 'comfort_gem')!;

      expect(eco.amountEur).toBe(0);
      expect(eco.stayKind).toBe('bivouac');
      expect(calibrated.amountEur).toBeGreaterThan(0);
      expect(comfort.amountEur).toBeGreaterThan(calibrated.amountEur);
      expect(night.selectedAlternativeId).toBeTruthy();
      expect(night.alternatives!.some((a) => a.id === night.selectedAlternativeId)).toBe(true);
    }

    const fuelLine = econ.budgetLines.find((l) => l.id === 'b-fuel');
    const tollsLine = econ.budgetLines.find((l) => l.id === 'b-tolls');
    const plaisirLine = econ.budgetLines.find((l) => l.id === 'b-petits-plaisirs');

    expect(fuelLine).toBeDefined();
    expect(fuelLine!.amountEur).toBeGreaterThan(0);
    expect(fuelLine!.label.toLowerCase()).toContain('carburant');
    expect(fuelLine!.detail).toMatch(/km/i);
    expect(fuelLine!.detail).toMatch(/L\/100/i);

    expect(tollsLine).toBeDefined();
    expect(tollsLine!.amountEur).toBeGreaterThan(0);
    expect(tollsLine!.label.toLowerCase()).toContain('péage');

    expect(plaisirLine).toBeDefined();
    expect(plaisirLine!.amountEur).toBeGreaterThanOrEqual(25);
    expect(plaisirLine!.amountEur).toBeLessThanOrEqual(65);

    const budgetSum = econ.budgetLines.reduce((s, l) => s + l.amountEur, 0);
    expect(budgetSum).toBe(econ.totalBudgetEur);
  });

  it('Test 2: Bivouac mode still emits all night tickets with vertical=bivouac, 0 EUR, 3 switchable tiers & tight-budget cold petit plaisir', () => {
    const intent = makeIntent({
      destination: 'Laponie',
      startDate: '2026-02-10',
      endDate: '2026-02-13',
      durationDays: 4,
      partySize: 1,
      activity: 'bivouac',
      nights: 'bivouac',
      budgetEur: 450,
      carFree: true,
    });

    const places = ['Rovaniemi Nord', 'Forêt d’Inari', 'Crête d’Abisko', 'Retour Kiruna'];
    const days: CompasV6Day[] = places.map((name, idx) => ({
      day: idx + 1,
      date: addDays(intent.startDate, idx),
      title: name,
      from: idx === 0 ? 'Paris' : places[idx - 1],
      to: name,
      lat: 66.5 + idx * 0.7,
      lon: 25.7 - idx * 1.4,
      distanceKm: 14,
      elevationGainM: 320,
      move: 'marche',
      stayName: idx === places.length - 1 ? null : `Cabane libre — ${name}`,
      stayKind: 'bivouac',
      stayPriceEur: 0,
      notes: null,
      chapterId: 'ch-laponie',
      countryCode: 'FI',
      dnaSourceTag: "D'après ton post communauté",
    }));

    const econ = assembleRealWorldEconomicsAndSafety({
      intent,
      fusion: makeFusion({ inferredProfile: 'aventurier' }),
      originGeo: { lat: 48.8566, lon: 2.3522, countryCode: 'FR', airportIata: 'CDG' },
      destGeo: { lat: 66.5, lon: 25.72, countryCode: 'FI', airportIata: 'RVN' },
      days,
      kit: [],
      minTempC: -9,
    });

    const nightBookings = econ.bookings.filter(
      (b) => b.vertical === 'hotel' || b.vertical === 'bivouac'
    );
    expect(nightBookings).toHaveLength(3);
    expect(nightBookings.map((b) => b.dayNumber)).toEqual([1, 2, 3]);

    for (const night of nightBookings) {
      expect(night.vertical).toBe('bivouac');
      expect(night.amountEur).toBe(0);
      expect(night.alternatives).toHaveLength(3);
      const selected = night.alternatives!.find((a) => a.id === night.selectedAlternativeId);
      expect(selected?.tier).toBe('eco_bivouac');
      expect(selected?.amountEur).toBe(0);
      expect(night.alternatives!.find((a) => a.tier === 'calibrated')!.amountEur).toBeGreaterThan(0);
      expect(night.alternatives!.find((a) => a.tier === 'comfort_gem')!.amountEur).toBeGreaterThan(0);
    }

    const lodgingLine = econ.budgetLines.find((l) => l.id === 'b-lodging');
    expect(lodgingLine?.amountEur).toBe(0);

    const plaisirLine = econ.budgetLines.find((l) => l.id === 'b-petits-plaisirs');
    expect(plaisirLine).toBeDefined();
    expect(plaisirLine!.amountEur).toBeGreaterThanOrEqual(0);
    expect(plaisirLine!.amountEur).toBeLessThanOrEqual(15);
    expect(plaisirLine!.label.toLowerCase()).toMatch(/sauna|chaude|plaisir|confort/);
  });

  it('Test 3: Multi-country World Tour (4 chapters across continents) emits inter-chapter flight legs and handles >30-night grouping without gaps', () => {
    const intent = makeIntent({
      destination: 'Tour du monde',
      startDate: '2026-04-01',
      endDate: '2026-05-06',
      durationDays: 36,
      partySize: 1,
      activity: 'mixed',
      nights: 'hebergement',
      budgetEur: 6500,
      carFree: true,
    });

    const chapters = [
      { id: 'ch-1', cc: 'JP', place: 'Kyoto', lat: 35.0116, lon: 135.7681, count: 9 },
      { id: 'ch-2', cc: 'NZ', place: 'Queenstown', lat: -45.0312, lon: 168.6626, count: 9 },
      { id: 'ch-3', cc: 'CL', place: 'Puerto Natales', lat: -51.7309, lon: -72.5062, count: 9 },
      { id: 'ch-4', cc: 'IS', place: 'Reykjavik', lat: 64.1466, lon: -21.9426, count: 9 },
    ];

    const days: CompasV6Day[] = [];
    let dayNum = 1;
    for (const ch of chapters) {
      for (let i = 0; i < ch.count; i++) {
        const isChapterEntry = i === 0 && dayNum > 1;
        days.push({
          day: dayNum,
          date: addDays(intent.startDate, dayNum - 1),
          title: `${ch.place} — J${dayNum}`,
          from: dayNum === 1 ? 'Paris' : days[days.length - 1].to,
          to: ch.place,
          lat: ch.lat,
          lon: ch.lon,
          distanceKm: isChapterEntry ? 9000 : 18,
          elevationGainM: 250,
          move: isChapterEntry ? 'vol' : 'marche',
          stayName: dayNum === 36 ? null : ch.place,
          stayKind: 'hebergement',
          stayPriceEur: null,
          notes: null,
          chapterId: ch.id,
          countryCode: ch.cc,
        });
        dayNum++;
      }
    }

    const econ = assembleRealWorldEconomicsAndSafety({
      intent,
      fusion: makeFusion(),
      originGeo: { lat: 48.8566, lon: 2.3522, countryCode: 'FR', airportIata: 'CDG' },
      destGeo: { lat: 35.0116, lon: 135.7681, countryCode: 'JP', airportIata: 'KIX' },
      days,
      kit: [],
    });

    const flightBookings = econ.bookings.filter((b) => b.vertical === 'flight');
    // 1 approach flight + 3 inter-chapter flights (JP->NZ, NZ->CL, CL->IS)
    expect(flightBookings.length).toBeGreaterThanOrEqual(4);
    const interChapterFlights = flightBookings.filter((b) => (b.dayNumber ?? 1) > 1);
    expect(interChapterFlights).toHaveLength(3);
    expect(interChapterFlights.map((b) => b.dayNumber)).toEqual([10, 19, 28]);
    expect(interChapterFlights.map((b) => b.chapterId)).toEqual(['ch-2', 'ch-3', 'ch-4']);

    // >30 nights grouped cleanly by identical consecutive hub: 4 chapter stays covering all 35 nights without gaps!
    const nightBookings = econ.bookings.filter(
      (b) => b.vertical === 'hotel' || b.vertical === 'bivouac'
    );
    expect(nightBookings).toHaveLength(4);
    expect(nightBookings.map((b) => b.chapterId)).toEqual(['ch-1', 'ch-2', 'ch-3', 'ch-4']);
    expect(nightBookings.every((b) => b.alternatives?.length === 3)).toBe(true);

    const budgetSum = econ.budgetLines.reduce((s, l) => s + l.amountEur, 0);
    expect(budgetSum).toBe(econ.totalBudgetEur);
  });

  it('Test 4: mergeStageLiveOffers enriches Day 1 without ever wiping Day 2..5 nights, inter-chapter transports or existing activities', () => {
    const existingBookings: CompasV6BookingOffer[] = [
      {
        id: 'offer-transport-2026-07-01',
        vertical: 'car',
        provider: 'routestack',
        title: 'Trajet Paris → Saint-Malo',
        subtitle: '2026-07-01 → 2026-07-06',
        amountEur: 140,
        currency: 'EUR',
        date: '2026-07-01',
        bookableInApp: true,
        dayNumber: 1,
        chapterId: 'ch-1',
      },
      ...[1, 2, 3, 4, 5].map(
        (d): CompasV6BookingOffer => ({
          id: `offer-stay-2026-07-0${d}-j${d}`,
          vertical: 'hotel',
          provider: 'lkdv-stays',
          title: `Nuit J${d} — Étape ${d}`,
          subtitle: `2026-07-0${d} → 2026-07-0${d + 1}`,
          amountEur: 90,
          currency: 'EUR',
          date: `2026-07-0${d}`,
          bookableInApp: true,
          dayNumber: d,
          chapterId: 'ch-1',
          alternatives: [
            {
              id: `offer-stay-j${d}:eco_bivouac`,
              tier: 'eco_bivouac',
              label: 'Bivouac / Éco',
              title: `Spot bivouac — Étape ${d}`,
              subtitle: '0 €/nuit',
              amountEur: 0,
              stayKind: 'bivouac',
            },
            {
              id: `offer-stay-j${d}:calibrated`,
              tier: 'calibrated',
              label: 'Calibré',
              title: `Nuit J${d} — Étape ${d}`,
              subtitle: 'Calibré',
              amountEur: 90,
              stayKind: 'hebergement',
            },
            {
              id: `offer-stay-j${d}:comfort_gem`,
              tier: 'comfort_gem',
              label: 'Pépite confort',
              title: `Hôtel boutique — Étape ${d}`,
              subtitle: 'Confort',
              amountEur: 165,
              stayKind: 'hebergement',
            },
          ],
          selectedAlternativeId: `offer-stay-j${d}:calibrated`,
        })
      ),
      {
        id: 'corridor-act-kayak',
        vertical: 'activity',
        provider: 'lkdv-corridor',
        title: 'Kayak de mer Côte de Granit Rose',
        subtitle: 'J2 · 2h30',
        amountEur: 45,
        currency: 'EUR',
        date: '2026-07-02',
        bookableInApp: true,
        dayNumber: 2,
        chapterId: 'ch-1',
      },
    ];

    const liveOffers: CompasV6BookingOffer[] = [
      {
        id: 'nuitee-live-d1-a',
        vertical: 'hotel',
        provider: 'nuitee',
        providerReference: 'nui-ref-101',
        title: 'Hôtel des Remparts Saint-Malo',
        subtitle: '2026-07-01 → 2026-07-02 · Annulation gratuite',
        amountEur: 112,
        currency: 'EUR',
        date: '2026-07-01',
        dayNumber: 1,
        bookableInApp: true,
        checkoutChannel: 'nuitee_sdk',
        morLabel: 'Nuitée Connect',
        imageUrl: 'https://cdn.example.com/remparts.jpg',
        stars: 4,
        rating: 9.1,
      },
      {
        id: 'nuitee-live-d1-b',
        vertical: 'hotel',
        provider: 'nuitee',
        providerReference: 'nui-ref-102',
        title: 'Grand Hôtel Thermal Saint-Malo',
        subtitle: '2026-07-01 → 2026-07-02 · Spa inclus',
        amountEur: 195,
        currency: 'EUR',
        date: '2026-07-01',
        dayNumber: 1,
        bookableInApp: true,
        checkoutChannel: 'nuitee_sdk',
        morLabel: 'Nuitée Connect',
        imageUrl: 'https://cdn.example.com/thermal.jpg',
        stars: 5,
        rating: 9.5,
      },
      {
        id: 'viator-live-d1',
        vertical: 'activity',
        provider: 'viator',
        providerReference: 'via-ref-55',
        title: 'Sortie voile baie de Saint-Malo',
        subtitle: '2026-07-01 · 2 pers.',
        amountEur: 68,
        currency: 'EUR',
        date: '2026-07-01',
        dayNumber: 1,
        bookableInApp: true,
        checkoutChannel: 'in_app_sheet',
        morLabel: 'Viator',
      },
    ];

    const merged = mergeStageLiveOffers(existingBookings, liveOffers);

    const nights = merged.filter((b) => b.vertical === 'hotel' || b.vertical === 'bivouac');
    expect(nights).toHaveLength(5);
    expect(nights.map((b) => b.dayNumber)).toEqual([1, 2, 3, 4, 5]);

    const day1 = nights.find((b) => b.dayNumber === 1)!;
    expect(day1.provider).toBe('nuitee');
    expect(day1.providerReference).toBe('nui-ref-101');
    expect(day1.imageUrl).toBe('https://cdn.example.com/remparts.jpg');
    expect(day1.stars).toBe(4);
    expect(day1.rating).toBe(9.1);
    expect(day1.morLabel).toBe('Nuitée Connect');
    expect(day1.alternatives!.some((a) => a.title.includes('Grand Hôtel Thermal'))).toBe(true);

    // Days 2..5 completely untouched
    for (const d of [2, 3, 4, 5]) {
      const n = nights.find((b) => b.dayNumber === d)!;
      expect(n.title).toBe(`Nuit J${d} — Étape ${d}`);
      expect(n.amountEur).toBe(90);
      expect(n.alternatives).toHaveLength(3);
    }

    // Corridor activity + new Viator activity both present
    const activities = merged.filter((b) => b.vertical === 'activity');
    expect(activities).toHaveLength(2);
    expect(activities.some((a) => a.id === 'corridor-act-kayak')).toBe(true);
    expect(activities.some((a) => a.id === 'viator-live-d1')).toBe(true);
  });

  it('POST /api/compas/offers supports optional multi-stage queries and lifts 3-offer cap to 8', async () => {
    const { POST } = await import('@/app/api/compas/offers/route');

    mockSearch.mockImplementation(async (req: BookingSearchRequest): Promise<BookingSearchResult> => {
      if (req.vertical === 'hotel') {
        return {
          provider: 'nuitee',
          mode: 'live',
          fetchedAt: '2026-11-29T20:00:00.000Z',
          offers: Array.from({ length: 5 }, (_, i): BookingCandidate => ({
            id: `ht-${req.destination}-${i + 1}`,
            provider: 'nuitee',
            vertical: 'hotel',
            title: `Hôtel ${req.destination} #${i + 1}`,
            description: `${req.checkIn} → ${req.checkOut}`,
            amount: 95 + i * 20,
            currency: 'EUR',
            deeplink: null,
            bookingKind: 'acp',
            requiresRevalidation: false,
            providerReference: `ref-${req.destination}-${i + 1}`,
            metadata: { stars: 4, rating: 8.8 },
          })),
        };
      }
      return {
        provider: req.vertical === 'activity' ? 'viator' : 'routestack',
        mode: 'live',
        fetchedAt: '2026-11-29T20:00:00.000Z',
        offers: [
          {
            id: `${req.vertical}-1`,
            provider: req.vertical === 'activity' ? 'viator' : 'routestack',
            vertical: req.vertical,
            title: `${req.vertical} ${req.destination}`,
            description: null,
            amount: 120,
            currency: 'EUR',
            deeplink: null,
            bookingKind: 'deeplink',
            requiresRevalidation: false,
            providerReference: `ref-${req.vertical}-1`,
            metadata: {},
          },
        ],
      };
    });

    const req = new Request('http://localhost/api/compas/offers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin: 'Paris',
        destination: 'Bretagne',
        startDate: '2026-07-01',
        endDate: '2026-07-04',
        partySize: 2,
        carFree: true,
        stages: [
          { day: 1, destination: 'Saint-Malo', checkIn: '2026-07-01', checkOut: '2026-07-02' },
          { day: 2, destination: 'Perros-Guirec', checkIn: '2026-07-02', checkOut: '2026-07-03' },
        ],
      }),
    });

    const res = await POST(req as never);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);

    const day1Hotels = body.offers.filter(
      (o: CompasV6BookingOffer) => o.vertical === 'hotel' && o.dayNumber === 1
    );
    const day2Hotels = body.offers.filter(
      (o: CompasV6BookingOffer) => o.vertical === 'hotel' && o.dayNumber === 2
    );
    expect(day1Hotels).toHaveLength(5);
    expect(day2Hotels).toHaveLength(5);
    expect(day1Hotels[0].date).toBe('2026-07-01');
    expect(day2Hotels[0].date).toBe('2026-07-02');
  });
});
