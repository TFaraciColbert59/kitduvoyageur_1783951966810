import { describe, expect, it, vi } from 'vitest';
import { createBookingProvider } from '../server/bookingProvider';
import {
  confirmNuiteeBooking,
  createNuiteeBookingProvider,
} from '../server/nuiteeBookingProvider';
import { BOOKING_PROVIDER_ERROR_CODES, BookingProviderError } from '../server/bookingProviderErrors';
import { startCheckout } from '../server/checkoutService';
import type { BookingStore } from '../server/bookingPersistence';
import type {
  BookingCandidate,
  CheckoutContext,
  CheckoutResult,
} from '../server/bookingProviderTypes';

const TRIP_ID = '11111111-1111-4111-8111-111111111111';
const USER_ID = '33333333-3333-4333-8333-333333333333';
const BOOKING_ID = '44444444-4444-4444-8444-444444444444';

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('nuiteeBookingProvider', () => {
  it('Test 1: est désactivé (fail-closed) sans clé API', async () => {
    const provider = createNuiteeBookingProvider({ env: {} });

    expect(provider.id).toBe('nuitee');
    expect(provider.isConfigured()).toBe(false);
    expect(provider.mode).toBe('disabled');
    expect(provider.supportedVerticals).toEqual(['hotel']);

    await expect(
      provider.search({
        vertical: 'hotel',
        destination: 'Paris',
        checkIn: '2026-12-10',
        checkOut: '2026-12-12',
      })
    ).rejects.toMatchObject({
      code: BOOKING_PROVIDER_ERROR_CODES.config,
    });

    await expect(
      provider.checkoutUrl(
        {
          id: 'offer-1',
          provider: 'nuitee',
          vertical: 'hotel',
          title: 'Hotel Lumière',
          description: null,
          amount: 180,
          currency: 'EUR',
          deeplink: null,
          bookingKind: 'acp',
          requiresRevalidation: false,
          providerReference: 'offer-1',
          metadata: {},
        },
        { tripId: TRIP_ID, userId: USER_ID }
      )
    ).rejects.toBeInstanceOf(BookingProviderError);

    // Fail-closed: live mode requested with only sandbox key must remain disabled
    const liveWithoutFullKey = createNuiteeBookingProvider({
      env: {
        NUITEE_MODE: 'live',
        NUITEE_SANDBOX_API_KEY: 'sand_test_key',
      },
    });
    expect(liveWithoutFullKey.isConfigured()).toBe(false);
    expect(liveWithoutFullKey.mode).toBe('disabled');
  });

  it('NUITEE_MODE=disabled (ou mode invalide) désactive Nuitée même avec une clé présente', () => {
    const killed = createNuiteeBookingProvider({
      env: {
        NUITEE_MODE: 'disabled',
        NUITEE_SANDBOX_API_KEY: 'sand_key_123',
        NUITEE_FULL_API_KEY: 'live_key_123',
      },
    });
    expect(killed.isConfigured()).toBe(false);
    expect(killed.mode).toBe('disabled');

    const invalid = createNuiteeBookingProvider({
      env: {
        NUITEE_MODE: 'staging',
        NUITEE_SANDBOX_API_KEY: 'sand_key_123',
      },
    });
    expect(invalid.isConfigured()).toBe(false);
    expect(invalid.mode).toBe('disabled');
  });

  it('Test 2: recherche hôtel sandbox normalise BookingCandidate avec marginPct=12', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      mockJsonResponse({
        data: [
          {
            hotelId: 'lp12345',
            name: 'Hôtel des Alpes',
            address: '12 Rue du Mont-Blanc, Chamonix',
            roomTypes: [
              {
                offerId: 'off_abc_999',
                offerRetailRate: { amount: 245.5, currency: 'EUR' },
                rates: [
                  {
                    name: 'Chambre Double Vue Montagne',
                    retailRate: {
                      total: [{ amount: 245.5, currency: 'EUR' }],
                    },
                  },
                ],
              },
            ],
          },
        ],
      })
    );

    const provider = createNuiteeBookingProvider({
      env: {
        NUITEE_SANDBOX_API_KEY: 'sand_key_123',
        NUITEE_MARGIN_PCT: '12',
      },
      fetchImpl: fetchMock,
    });

    expect(provider.isConfigured()).toBe(true);
    expect(provider.mode).toBe('sandbox');

    const result = await provider.search({
      vertical: 'hotel',
      destination: 'Chamonix',
      checkIn: '2026-12-10',
      checkOut: '2026-12-12',
      travelers: 2,
      currency: 'EUR',
      limit: 5,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.liteapi.travel/v3.0/hotels/rates');
    expect(init?.method).toBe('POST');
    expect((init?.headers as Record<string, string>)['X-API-Key']).toBe('sand_key_123');
    expect(JSON.parse(String(init?.body))).toMatchObject({
      occupancies: [{ adults: 2 }],
      currency: 'EUR',
      guestNationality: 'FR',
      checkin: '2026-12-10',
      checkout: '2026-12-12',
      aiSearch: 'Chamonix',
      includeHotelData: true,
      margin: 12,
      maxRatesPerHotel: 1,
      limit: 5,
    });

    expect(result.provider).toBe('nuitee');
    expect(result.mode).toBe('sandbox');
    expect(result.offers).toHaveLength(1);
    const offer = result.offers[0]!;
    expect(offer).toMatchObject({
      provider: 'nuitee',
      vertical: 'hotel',
      title: 'Hôtel des Alpes',
      amount: 245.5,
      currency: 'EUR',
      deeplink: null,
      bookingKind: 'acp',
      providerReference: 'off_abc_999',
      metadata: {
        mor: 'nuitee',
        sub_provider: 'nuitee',
        marginPct: 12,
        offerId: 'off_abc_999',
        hotelId: 'lp12345',
        usePaymentSdk: true,
      },
    });
  });

  it('Test 3: checkoutUrl appelle /rates/prebook avec usePaymentSdk=true et renvoie paymentSdk', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      mockJsonResponse({
        data: {
          prebookId: 'pb_789',
          secretKey: 'sk_test_ephemeral_secret',
          transactionId: 'tx_456',
          price: 245.5,
          currency: 'EUR',
        },
      })
    );

    const provider = createNuiteeBookingProvider({
      env: { NUITEE_SANDBOX_API_KEY: 'sand_key_123' },
      fetchImpl: fetchMock,
    });

    const candidate: BookingCandidate = {
      id: 'off_abc_999',
      provider: 'nuitee',
      vertical: 'hotel',
      title: 'Hôtel des Alpes',
      description: null,
      amount: 245.5,
      currency: 'EUR',
      deeplink: null,
      bookingKind: 'acp',
      requiresRevalidation: false,
      providerReference: 'off_abc_999',
      metadata: { mor: 'nuitee', sub_provider: 'nuitee', marginPct: 12 },
    };

    const checkout = await provider.checkoutUrl(candidate, {
      tripId: TRIP_ID,
      userId: USER_ID,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://book.liteapi.travel/v3.0/rates/prebook');
    expect(JSON.parse(String(init?.body))).toEqual({
      offerId: 'off_abc_999',
      usePaymentSdk: true,
    });

    expect(checkout).toEqual({
      mode: 'acp',
      url: null,
      bookingId: null,
      paymentSdk: {
        provider: 'nuitee',
        prebookId: 'pb_789',
        secretKey: 'sk_test_ephemeral_secret',
        transactionId: 'tx_456',
        environment: 'sandbox',
        amount: 245.5,
        currency: 'EUR',
      },
    });
  });

  it('confirmNuiteeBooking appelle /rates/book avec TRANSACTION_ID', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      mockJsonResponse({
        data: {
          bookingId: 'bk_nuitee_1',
          status: 'CONFIRMED',
          hotelConfirmationCode: 'HTL-9988',
        },
      })
    );

    const confirmed = await confirmNuiteeBooking({
      prebookId: 'pb_789',
      transactionId: 'tx_456',
      guest: {
        firstName: 'Camille',
        lastName: 'Martin',
        email: 'camille@example.com',
      },
      env: { NUITEE_SANDBOX_API_KEY: 'sand_key_123' },
      fetchImpl: fetchMock,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://book.liteapi.travel/v3.0/rates/book');
    expect(JSON.parse(String(init?.body))).toEqual({
      prebookId: 'pb_789',
      holder: {
        firstName: 'Camille',
        lastName: 'Martin',
        email: 'camille@example.com',
      },
      payment: {
        method: 'TRANSACTION_ID',
        transactionId: 'tx_456',
      },
      guests: [
        {
          occupancyNumber: 1,
          firstName: 'Camille',
          lastName: 'Martin',
          email: 'camille@example.com',
        },
      ],
    });
    expect(confirmed).toEqual({
      bookingId: 'bk_nuitee_1',
      status: 'CONFIRMED',
      hotelConfirmationCode: 'HTL-9988',
    });
  });

  it('Test 4: createBookingProvider route hotel vers nuitee si configuré, sinon fallback routestack', () => {
    const routeStackEnv = {
      ROUTESTACK_MODE: 'sandbox',
      ROUTESTACK_SANDBOX_API_KEY: 'rs_sand_key',
      ROUTESTACK_SANDBOX_PARTNER_SECRET: 'rs_sand_secret',
    };

    const withNuitee = createBookingProvider({
      env: {
        ...routeStackEnv,
        NUITEE_SANDBOX_API_KEY: 'sand_key_123',
      },
    });
    expect(withNuitee.providerFor('hotel').id).toBe('nuitee');
    expect(withNuitee.providerFor('flight').id).toBe('routestack');
    expect(withNuitee.providerFor('car').id).toBe('routestack');

    const withoutNuitee = createBookingProvider({
      env: routeStackEnv,
    });
    expect(withoutNuitee.providerFor('hotel').id).toBe('routestack');
    expect(withoutNuitee.providerFor('flight').id).toBe('routestack');
  });

  it('router.checkoutUrl dispatche un candidat hôtel routestack vers routestack (pas nuitee)', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      mockJsonResponse({ error: 'mocked_routestack_boundary' }, 503)
    );
    try {
      const router = createBookingProvider({
        env: {
          ROUTESTACK_MODE: 'sandbox',
          ROUTESTACK_SANDBOX_API_KEY: 'rs_sand_key',
          ROUTESTACK_SANDBOX_PARTNER_SECRET: 'rs_sand_secret',
          NUITEE_SANDBOX_API_KEY: 'sand_key_123',
        },
      });
      expect(router.providerFor('hotel').id).toBe('nuitee');

      const routeStackHotelCandidate: BookingCandidate = {
        id: 'rs-hotel-1',
        provider: 'routestack',
        vertical: 'hotel',
        title: 'Hôtel RouteStack',
        description: null,
        amount: 190,
        currency: 'EUR',
        deeplink: 'https://checkout.routestack.ai/pay/rs-hotel-1',
        bookingKind: 'deeplink',
        requiresRevalidation: false,
        providerReference: 'rs-hotel-1',
        metadata: {},
      };

      await expect(
        router.checkoutUrl(routeStackHotelCandidate, {
          tripId: TRIP_ID,
          userId: USER_ID,
        })
      ).rejects.toMatchObject({ provider: 'routestack' });

      expect(fetchSpy).toHaveBeenCalled();
      for (const [calledUrl] of fetchSpy.mock.calls) {
        const urlStr = String(calledUrl);
        expect(urlStr).toContain('routestack.ai');
        expect(urlStr).not.toContain('liteapi.travel');
      }
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('Test 5: startCheckout persiste provider=affiliate, sub_provider=nuitee, sans secretKey, et préserve paymentSdk', async () => {
    let insertedRow: Record<string, unknown> | null = null;
    const store = {
      rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
      from: vi.fn().mockReturnValue({
        insert: vi.fn((row: Record<string, unknown>) => {
          insertedRow = row;
          return {
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: {
                  id: BOOKING_ID,
                  trip_id: TRIP_ID,
                  vertical: row.vertical,
                  provider: row.provider,
                  external_ref: row.external_ref,
                  amount_eur: row.amount_eur,
                  currency: row.currency,
                  status: 'pending',
                  checkout_mode: row.checkout_mode,
                  metadata: row.metadata,
                  created_at: '2026-11-28T20:00:00.000Z',
                  updated_at: '2026-11-28T20:00:00.000Z',
                },
                error: null,
              }),
            }),
          };
        }),
      }),
    } as unknown as BookingStore;

    const paymentSdk = {
      provider: 'nuitee' as const,
      prebookId: 'pb_789',
      secretKey: 'sk_live_must_never_be_persisted',
      transactionId: 'tx_456',
      environment: 'sandbox' as const,
      amount: 245.5,
      currency: 'EUR',
    };

    const checkoutUrl = vi.fn(
      async (_candidate: BookingCandidate, _context: CheckoutContext): Promise<CheckoutResult> => ({
        mode: 'acp',
        url: null,
        bookingId: null,
        paymentSdk,
      })
    );

    const result = await startCheckout(
      {
        store,
        cart: { userId: USER_ID, tripId: TRIP_ID } as never,
        userId: USER_ID,
        tripId: TRIP_ID,
        candidate: {
          id: 'off_abc_999',
          provider: 'nuitee',
          vertical: 'hotel',
          title: 'Hôtel des Alpes',
          description: null,
          amount: 245.5,
          currency: 'EUR',
          deeplink: null,
          bookingKind: 'acp',
          requiresRevalidation: false,
          providerReference: 'off_abc_999',
          metadata: { mor: 'nuitee', sub_provider: 'nuitee', marginPct: 12 },
        },
        metadata: {
          secretKey: 'sk_should_be_stripped',
          prebookId: 'pb_789',
        },
        checkoutUrl,
      },
      { addCartLine: vi.fn().mockResolvedValue(undefined) }
    );

    expect(insertedRow).not.toBeNull();
    expect(insertedRow?.provider).toBe('affiliate');
    expect(insertedRow?.checkout_mode).toBe('acp');
    const persistedMeta = insertedRow?.metadata as Record<string, unknown>;
    expect(persistedMeta.sub_provider).toBe('nuitee');
    expect(persistedMeta.mor).toBe('nuitee');
    expect(JSON.stringify(persistedMeta)).not.toContain('secretKey');
    expect(JSON.stringify(persistedMeta)).not.toContain('sk_live_must_never_be_persisted');
    expect(JSON.stringify(persistedMeta)).not.toContain('sk_should_be_stripped');

    expect(result.bookingId).toBe(BOOKING_ID);
    expect(result.paymentSdk).toEqual(paymentSdk);
  });
});
