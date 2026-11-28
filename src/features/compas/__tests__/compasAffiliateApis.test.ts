import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import {
  BOOKING_PROVIDER_ERROR_CODES,
  BookingProviderError,
} from '@/features/booking/server/bookingProviderErrors';
import type {
  BookingCandidate,
  BookingSearchRequest,
  BookingSearchResult,
  CheckoutContext,
  CheckoutResult,
} from '@/features/booking/server/bookingProviderTypes';

const mockGetUser = vi.fn();
const mockSearch = vi.fn();
const mockCheckoutUrl = vi.fn();
const mockConfirmNuiteeBooking = vi.fn();
const mockStartCheckout = vi.fn();
const mockAddTripCartLine = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
  })),
}));

vi.mock('@/features/booking/server/bookingProvider', () => ({
  createBookingProvider: vi.fn(() => ({
    id: 'router',
    mode: 'live',
    supportedVerticals: ['flight', 'hotel', 'car', 'activity'],
    supports: () => true,
    isConfigured: () => true,
    providerFor: vi.fn(),
    search: mockSearch,
    revalidate: vi.fn(),
    checkoutUrl: mockCheckoutUrl,
  })),
  confirmNuiteeBooking: (...args: unknown[]) => mockConfirmNuiteeBooking(...args),
}));

vi.mock('@/features/booking/server/nuiteeBookingProvider', () => ({
  confirmNuiteeBooking: (...args: unknown[]) => mockConfirmNuiteeBooking(...args),
}));

vi.mock('@/features/booking/server/checkoutService', () => ({
  startCheckout: (...args: unknown[]) => mockStartCheckout(...args),
}));

vi.mock('@/features/cart/server/cartService', () => ({
  addTripCartLine: (...args: unknown[]) => mockAddTripCartLine(...args),
}));

const AUTH_USER = { id: '33333333-3333-4333-8333-333333333333', email: 'alex@lkdv.fr' };
const TRIP_ID = '11111111-1111-4111-8111-111111111111';
const BOOKING_ID = '44444444-4444-4444-8444-444444444444';

function makeRequest(url: string, body: unknown): NextRequest {
  return new NextRequest(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function makeCandidate(overrides: Partial<BookingCandidate>): BookingCandidate {
  return {
    id: 'cand-1',
    provider: 'routestack',
    vertical: 'flight',
    title: 'Vol Paris → Lisbonne',
    description: 'Direct · 2h30',
    amount: 149,
    currency: 'EUR',
    deeplink: 'https://checkout.routestack.ai/offers/cand-1',
    bookingKind: 'deeplink',
    requiresRevalidation: false,
    providerReference: 'ref-cand-1',
    metadata: {},
    ...overrides,
  };
}

describe('Compas V6 Affiliate APIs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: AUTH_USER } });
    mockAddTripCartLine.mockResolvedValue({ id: 'line-1' });
  });

  describe('POST /api/compas/offers', () => {
    it('Test 1: lit .offers sur flight/hotel/car/activity et ignore car quand carFree=true', async () => {
      const { POST } = await import('@/app/api/compas/offers/route');

      mockSearch.mockImplementation(async (req: BookingSearchRequest): Promise<BookingSearchResult> => {
        if (req.vertical === 'flight') {
          return {
            provider: 'routestack',
            mode: 'live',
            fetchedAt: '2026-11-28T20:00:00.000Z',
            offers: [
              makeCandidate({
                id: 'fl-1',
                vertical: 'flight',
                provider: 'routestack',
                providerReference: 'rs-fl-1',
                title: 'Paris → Porto',
                amount: 120.4,
              }),
            ],
          };
        }
        if (req.vertical === 'hotel') {
          return {
            provider: 'nuitee',
            mode: 'sandbox',
            fetchedAt: '2026-11-28T20:00:00.000Z',
            offers: [
              makeCandidate({
                id: 'ht-1',
                vertical: 'hotel',
                provider: 'nuitee',
                providerReference: 'nuitee-offer-1',
                title: 'Hôtel Ribeira',
                amount: 185,
                deeplink: null,
                bookingKind: 'acp',
              }),
            ],
          };
        }
        if (req.vertical === 'car') {
          return {
            provider: 'routestack',
            mode: 'live',
            fetchedAt: '2026-11-28T20:00:00.000Z',
            offers: [
              makeCandidate({
                id: 'car-1',
                vertical: 'car',
                provider: 'routestack',
                providerReference: 'rs-car-1',
                title: 'Compacte Aéroport Porto',
                amount: 95,
              }),
            ],
          };
        }
        return {
          provider: 'viator',
          mode: 'live',
          fetchedAt: '2026-11-28T20:00:00.000Z',
          offers: [
            makeCandidate({
              id: 'act-1',
              vertical: 'activity',
              provider: 'viator',
              providerReference: 'viator-act-1',
              title: 'Croisière Douro',
              amount: 42,
              deeplink: 'https://www.viator.com/tours/Porto/123',
            }),
          ],
        };
      });

      const resAll = await POST(
        makeRequest('http://localhost/api/compas/offers', {
          origin: 'Paris',
          destination: 'Porto',
          startDate: '2026-12-10',
          endDate: '2026-12-14',
          partySize: 2,
          carFree: false,
        })
      );
      expect(resAll.status).toBe(200);
      const bodyAll = await resAll.json();
      expect(bodyAll.success).toBe(true);
      expect(bodyAll.mode).toBe('live');
      expect(bodyAll.offers).toHaveLength(4);
      expect(bodyAll.offers.map((o: { vertical: string }) => o.vertical)).toEqual([
        'flight',
        'hotel',
        'car',
        'activity',
      ]);

      const hotelOffer = bodyAll.offers.find((o: { vertical: string }) => o.vertical === 'hotel');
      expect(hotelOffer).toMatchObject({
        provider: 'nuitee',
        providerReference: 'nuitee-offer-1',
        checkoutChannel: 'nuitee_sdk',
        morLabel: 'Nuitée Connect',
      });

      const activityOffer = bodyAll.offers.find((o: { vertical: string }) => o.vertical === 'activity');
      expect(activityOffer).toMatchObject({
        provider: 'viator',
        providerReference: 'viator-act-1',
        checkoutChannel: 'in_app_sheet',
        morLabel: 'Viator',
      });

      mockSearch.mockClear();

      const resCarFree = await POST(
        makeRequest('http://localhost/api/compas/offers', {
          origin: 'Paris',
          destination: 'Porto',
          startDate: '2026-12-10',
          endDate: '2026-12-14',
          partySize: 2,
          carFree: true,
        })
      );
      expect(resCarFree.status).toBe(200);
      const bodyCarFree = await resCarFree.json();
      expect(bodyCarFree.offers).toHaveLength(3);
      expect(bodyCarFree.offers.map((o: { vertical: string }) => o.vertical)).toEqual([
        'flight',
        'hotel',
        'activity',
      ]);
      expect(mockSearch).toHaveBeenCalledTimes(3);
      expect(
        mockSearch.mock.calls.some(([arg]: [BookingSearchRequest]) => arg.vertical === 'car')
      ).toBe(false);
    });

    it('Test 2: renvoie les offres survivantes quand une verticale échoue', async () => {
      const { POST } = await import('@/app/api/compas/offers/route');

      mockSearch.mockImplementation(async (req: BookingSearchRequest): Promise<BookingSearchResult> => {
        if (req.vertical === 'car') {
          throw new BookingProviderError({
            code: BOOKING_PROVIDER_ERROR_CODES.upstream,
            provider: 'routestack',
            message: 'Car provider down',
          });
        }
        return {
          provider: req.vertical === 'activity' ? 'viator' : 'routestack',
          mode: 'sandbox',
          fetchedAt: '2026-11-28T20:00:00.000Z',
          offers: [
            makeCandidate({
              id: `${req.vertical}-1`,
              vertical: req.vertical,
              provider: req.vertical === 'activity' ? 'viator' : 'routestack',
              amount: 80,
            }),
          ],
        };
      });

      const res = await POST(
        makeRequest('http://localhost/api/compas/offers', {
          origin: 'Lyon',
          destination: 'Chamonix',
          startDate: '2026-12-15',
          endDate: '2026-12-15',
          partySize: 1,
        })
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.mode).toBe('sandbox');
      expect(body.offers).toHaveLength(3);
      expect(body.offers.map((o: { vertical: string }) => o.vertical)).toEqual([
        'flight',
        'hotel',
        'activity',
      ]);
    });
  });

  describe('POST /api/compas/checkout', () => {
    it('Test 3: route Nuitée -> nuitee_sdk, RouteStack/Viator -> in_app_sheet, gear -> lkdv_shop', async () => {
      const { POST } = await import('@/app/api/compas/checkout/route');

      const nuiteeResult: CheckoutResult = {
        mode: 'acp',
        url: null,
        bookingId: null,
        paymentSdk: {
          provider: 'nuitee',
          prebookId: 'pb_123',
          secretKey: 'sec_live_xyz',
          transactionId: 'tx_456',
          environment: 'sandbox',
          amount: 210,
          currency: 'EUR',
        },
      };
      mockCheckoutUrl.mockResolvedValueOnce(nuiteeResult);
      mockStartCheckout.mockImplementationOnce(async (input: { checkoutUrl: (c: BookingCandidate, ctx: CheckoutContext) => Promise<CheckoutResult>; candidate: BookingCandidate; tripId: string; userId: string }) => {
        const res = await input.checkoutUrl(input.candidate, { tripId: input.tripId, userId: input.userId });
        return { ...res, bookingId: BOOKING_ID };
      });

      const nuiteeRes = await POST(
        makeRequest('http://localhost/api/compas/checkout', {
          tripId: TRIP_ID,
          offerId: 'offer-hotel-1',
          providerReference: 'nuitee-ref-1',
          vertical: 'hotel',
          provider: 'nuitee',
          title: 'Hôtel Mont-Blanc',
          amountEur: 210,
          currency: 'EUR',
        })
      );
      expect(nuiteeRes.status).toBe(200);
      const nuiteeBody = await nuiteeRes.json();
      expect(nuiteeBody).toMatchObject({
        success: true,
        bookingId: BOOKING_ID,
        mode: 'acp',
        checkoutChannel: 'nuitee_sdk',
        checkoutUrl: null,
        provider: 'nuitee',
        morLabel: 'Nuitée Connect',
        paymentSdk: nuiteeResult.paymentSdk,
      });
      expect(mockCheckoutUrl).toHaveBeenCalledTimes(1);
      expect(mockStartCheckout).toHaveBeenCalledTimes(1);

      // RouteStack / Viator -> in_app_sheet with verified HTTPS URL
      mockCheckoutUrl.mockResolvedValueOnce({
        mode: 'deeplink',
        url: 'https://www.viator.com/checkout/abc123',
        bookingId: null,
      });

      const viatorRes = await POST(
        makeRequest('http://localhost/api/compas/checkout', {
          offerId: 'act-99',
          vertical: 'activity',
          provider: 'viator',
          title: 'Randonnée glaciaire',
          amountEur: 95,
          currency: 'EUR',
        })
      );
      expect(viatorRes.status).toBe(200);
      const viatorBody = await viatorRes.json();
      expect(viatorBody).toMatchObject({
        success: true,
        bookingId: null,
        mode: 'deeplink',
        checkoutChannel: 'in_app_sheet',
        checkoutUrl: 'https://www.viator.com/checkout/abc123',
        paymentSdk: null,
        provider: 'viator',
        morLabel: 'Viator',
      });

      // Gear -> lkdv_shop
      const gearRes = await POST(
        makeRequest('http://localhost/api/compas/checkout', {
          tripId: TRIP_ID,
          offerId: 'gear-1',
          vertical: 'gear',
          provider: 'lkdv',
          title: 'Bâtons carbone',
          amountEur: 79,
          currency: 'EUR',
        })
      );
      expect(gearRes.status).toBe(200);
      const gearBody = await gearRes.json();
      expect(gearBody).toMatchObject({
        success: true,
        checkoutChannel: 'lkdv_shop',
        checkoutUrl: `/checkout?trip=${encodeURIComponent(TRIP_ID)}`,
        morLabel: 'Boutique LKDV',
      });
    });

    it('Test 4: rejette toute URL non-HTTPS ou hors allowlist (422) et ne détourne pas vers /checkout', async () => {
      const { POST } = await import('@/app/api/compas/checkout/route');

      mockCheckoutUrl.mockRejectedValueOnce(
        new BookingProviderError({
          code: BOOKING_PROVIDER_ERROR_CODES.unavailable,
          provider: 'unavailable',
          message: 'Aucun fournisseur actif.',
        })
      );

      const evilRes = await POST(
        makeRequest('http://localhost/api/compas/checkout', {
          offerId: 'fl-evil',
          vertical: 'flight',
          provider: 'routestack',
          title: 'Vol suspect',
          amountEur: 120,
          currency: 'EUR',
          externalUrl: 'https://evil-phishing.example.com/pay',
        })
      );
      expect(evilRes.status).toBe(422);
      const evilBody = await evilRes.json();
      expect(evilBody.success).toBe(false);

      mockCheckoutUrl.mockRejectedValueOnce(
        new BookingProviderError({
          code: BOOKING_PROVIDER_ERROR_CODES.unavailable,
          provider: 'unavailable',
          message: 'Aucun fournisseur actif.',
        })
      );

      const httpRes = await POST(
        makeRequest('http://localhost/api/compas/checkout', {
          offerId: 'fl-http',
          vertical: 'flight',
          provider: 'routestack',
          title: 'Vol HTTP',
          amountEur: 120,
          currency: 'EUR',
          externalUrl: 'http://checkout.routestack.ai/pay',
        })
      );
      expect(httpRes.status).toBe(422);

      // No provider & no externalUrl -> 503 (never routes to /checkout)
      mockCheckoutUrl.mockRejectedValueOnce(
        new BookingProviderError({
          code: BOOKING_PROVIDER_ERROR_CODES.unavailable,
          provider: 'unavailable',
          message: 'Aucun fournisseur actif.',
        })
      );

      const noProviderRes = await POST(
        makeRequest('http://localhost/api/compas/checkout', {
          offerId: 'fl-offline',
          vertical: 'flight',
          provider: 'routestack',
          title: 'Vol estimé',
          amountEur: 120,
          currency: 'EUR',
        })
      );
      expect(noProviderRes.status).toBe(503);
      const noProviderBody = await noProviderRes.json();
      expect(noProviderBody.success).toBe(false);
      expect(noProviderBody.checkoutUrl).toBeUndefined();
    });
  });

  describe('POST /api/compas/checkout/confirm', () => {
    it('Test 5: exige une authentification (401) et finalise via confirmNuiteeBooking', async () => {
      const { POST } = await import('@/app/api/compas/checkout/confirm/route');

      mockGetUser.mockResolvedValueOnce({ data: { user: null } });
      const unauthRes = await POST(
        makeRequest('http://localhost/api/compas/checkout/confirm', {
          prebookId: 'pb_123',
          transactionId: 'tx_456',
          firstName: 'Alex',
          lastName: 'Martin',
          email: 'alex@lkdv.fr',
        })
      );
      expect(unauthRes.status).toBe(401);
      expect(mockConfirmNuiteeBooking).not.toHaveBeenCalled();

      mockConfirmNuiteeBooking.mockResolvedValueOnce({
        bookingId: 'nuitee_bk_789',
        status: 'CONFIRMED',
        hotelConfirmationCode: 'HTL-9988',
      });

      const okRes = await POST(
        makeRequest('http://localhost/api/compas/checkout/confirm', {
          prebookId: 'pb_123',
          transactionId: 'tx_456',
          firstName: 'Alex',
          lastName: 'Martin',
          email: 'alex@lkdv.fr',
        })
      );
      expect(okRes.status).toBe(200);
      const okBody = await okRes.json();
      expect(okBody).toEqual({
        success: true,
        bookingId: 'nuitee_bk_789',
        status: 'CONFIRMED',
        hotelConfirmationCode: 'HTL-9988',
      });
      expect(mockConfirmNuiteeBooking).toHaveBeenCalledWith({
        prebookId: 'pb_123',
        transactionId: 'tx_456',
        guest: {
          firstName: 'Alex',
          lastName: 'Martin',
          email: 'alex@lkdv.fr',
        },
      });
    });

    it('Test 6: mappe BookingProviderError vers un statut HTTP cohérent (400/502/503)', async () => {
      const { POST } = await import('@/app/api/compas/checkout/confirm/route');

      mockConfirmNuiteeBooking.mockRejectedValueOnce(
        new BookingProviderError({
          code: BOOKING_PROVIDER_ERROR_CODES.config,
          provider: 'nuitee',
          message: 'Nuitée non configuré.',
        })
      );

      const res503 = await POST(
        makeRequest('http://localhost/api/compas/checkout/confirm', {
          prebookId: 'pb_123',
          transactionId: 'tx_456',
          firstName: 'Alex',
          lastName: 'Martin',
          email: 'alex@lkdv.fr',
        })
      );
      expect(res503.status).toBe(503);

      mockConfirmNuiteeBooking.mockRejectedValueOnce(
        new BookingProviderError({
          code: BOOKING_PROVIDER_ERROR_CODES.upstream,
          provider: 'nuitee',
          message: 'Erreur upstream Nuitée.',
        })
      );

      const res502 = await POST(
        makeRequest('http://localhost/api/compas/checkout/confirm', {
          prebookId: 'pb_123',
          transactionId: 'tx_456',
          firstName: 'Alex',
          lastName: 'Martin',
          email: 'alex@lkdv.fr',
        })
      );
      expect(res502.status).toBe(502);
    });
  });
});
