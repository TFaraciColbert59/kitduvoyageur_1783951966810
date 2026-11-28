import 'server-only';

import { validateBookingSearchRequest } from './bookingSchemas';
import {
  BOOKING_PROVIDER_ERROR_CODES,
  BookingProviderError,
  normalizeBookingProviderError,
} from './bookingProviderErrors';
import type {
  BookingCandidate,
  BookingProvider,
  BookingProviderEnv,
  BookingProviderMode,
  BookingSearchRequest,
  BookingSearchResult,
  CheckoutContext,
  CheckoutResult,
} from './bookingProviderTypes';

const DEFAULT_API_BASE_URL = 'https://api.liteapi.travel/v3.0';
const DEFAULT_BOOK_BASE_URL = 'https://book.liteapi.travel/v3.0';
const DEFAULT_MARGIN_PCT = 12;
const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_LIMIT = 5;
const MAX_TITLE_LENGTH = 160;
const MAX_DESCRIPTION_LENGTH = 600;
const VALID_MODES = new Set(['sandbox', 'live', 'full']);

export interface NuiteeBookingProviderOptions {
  env?: BookingProviderEnv;
  fetchImpl?: typeof fetch;
  now?: () => Date;
}

export interface ConfirmNuiteeBookingArgs {
  prebookId: string;
  transactionId: string;
  guest: {
    firstName: string;
    lastName: string;
    email: string;
  };
  env?: BookingProviderEnv;
  fetchImpl?: typeof fetch;
}

export interface ConfirmNuiteeBookingResult {
  bookingId: string;
  status: string;
  hotelConfirmationCode: string | null;
}

interface ResolvedNuiteeConfig {
  mode: BookingProviderMode;
  apiKey: string | null;
  baseUrl: string;
  bookBaseUrl: string;
  marginPct: number;
  timeoutMs: number;
}

function trimmed(value: string | undefined): string | null {
  const next = value?.trim();
  return next ? next : null;
}

function isUsableApiKey(value: string | null): value is string {
  return Boolean(value && !value.includes('your-'));
}

function parseMarginPct(raw: string | undefined): number {
  if (!raw?.trim()) return DEFAULT_MARGIN_PCT;
  const parsed = Number(raw.trim());
  if (!Number.isFinite(parsed)) return DEFAULT_MARGIN_PCT;
  return Math.min(30, Math.max(0, parsed));
}

function parseTimeoutMs(raw: string | undefined): number {
  if (!raw?.trim()) return DEFAULT_TIMEOUT_MS;
  const parsed = Number(raw.trim());
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_TIMEOUT_MS;
  return Math.min(60_000, Math.round(parsed));
}

function resolveNuiteeConfig(env: BookingProviderEnv): ResolvedNuiteeConfig {
  const explicitMode = trimmed(env.NUITEE_MODE)?.toLowerCase() ?? null;
  const marginPct = parseMarginPct(env.NUITEE_MARGIN_PCT);
  const timeoutMs = parseTimeoutMs(env.NUITEE_TIMEOUT_MS);
  const rawBaseUrl = trimmed(env.NUITEE_API_BASE_URL);
  const rawBookBaseUrl = trimmed(env.NUITEE_BOOK_BASE_URL);
  const baseUrl = (rawBaseUrl ?? DEFAULT_API_BASE_URL).replace(/\/+$/, '');
  const bookBaseUrl = (rawBookBaseUrl ?? rawBaseUrl ?? DEFAULT_BOOK_BASE_URL).replace(/\/+$/, '');

  if (explicitMode !== null && !VALID_MODES.has(explicitMode)) {
    return {
      mode: 'disabled',
      apiKey: null,
      baseUrl,
      bookBaseUrl,
      marginPct,
      timeoutMs,
    };
  }

  const wantsLive = explicitMode === 'live' || explicitMode === 'full';
  const apiKey = wantsLive
    ? trimmed(env.NUITEE_FULL_API_KEY)
    : trimmed(env.NUITEE_SANDBOX_API_KEY) ?? trimmed(env.NUITEE_API_KEY);

  if (!isUsableApiKey(apiKey)) {
    return {
      mode: 'disabled',
      apiKey: null,
      baseUrl,
      bookBaseUrl,
      marginPct,
      timeoutMs,
    };
  }

  return {
    mode: wantsLive ? 'live' : 'sandbox',
    apiKey,
    baseUrl,
    bookBaseUrl,
    marginPct,
    timeoutMs,
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function readString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const next = value.trim();
  return next ? next : null;
}

function readAmount(value: unknown): number | null {
  const num = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100) / 100;
}

function readCurrency(value: unknown): string | null {
  const str = readString(value)?.toUpperCase();
  return str && /^[A-Z]{3}$/.test(str) ? str : null;
}

async function postNuiteeJson(
  fetchImpl: typeof fetch,
  url: string,
  apiKey: string,
  body: Record<string, unknown>,
  timeoutMs: number
): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-API-Key': apiKey,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const errorName = error instanceof Error ? error.name : undefined;
    if (errorName === 'TimeoutError' || errorName === 'AbortError') {
      throw new BookingProviderError({
        code: BOOKING_PROVIDER_ERROR_CODES.timeout,
        provider: 'nuitee',
        retryable: true,
        message: 'Le fournisseur Nuitée Connect n’a pas répondu à temps.',
        cause: error,
      });
    }
    throw normalizeBookingProviderError(error, 'nuitee');
  }

  let parsed: unknown = null;
  try {
    parsed = await response.json();
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    throw normalizeBookingProviderError(
      { status: response.status, body: parsed },
      'nuitee'
    );
  }

  const record = asRecord(parsed);
  if (!record) {
    throw new BookingProviderError({
      code: BOOKING_PROVIDER_ERROR_CODES.upstream,
      provider: 'nuitee',
      retryable: true,
      message: 'Réponse Nuitée Connect invalide.',
    });
  }
  return record;
}

function extractOfferPrice(
  roomType: Record<string, unknown>,
  firstRate: Record<string, unknown> | null
): { amount: number | null; currency: string | null } {
  const offerRetailRate = asRecord(roomType.offerRetailRate);
  if (offerRetailRate) {
    const amount = readAmount(offerRetailRate.amount);
    const currency = readCurrency(offerRetailRate.currency);
    if (amount !== null) return { amount, currency };
  }

  const retailRate = asRecord(firstRate?.retailRate);
  const totalList = Array.isArray(retailRate?.total) ? retailRate.total : [];
  const firstTotal = asRecord(totalList[0]);
  if (firstTotal) {
    const amount = readAmount(firstTotal.amount);
    const currency = readCurrency(firstTotal.currency);
    if (amount !== null) return { amount, currency };
  }

  return {
    amount: readAmount(roomType.price ?? firstRate?.price),
    currency: readCurrency(roomType.currency ?? firstRate?.currency),
  };
}

function normalizeHotelRates(
  payload: Record<string, unknown>,
  destination: string,
  marginPct: number,
  limit: number
): BookingCandidate[] {
  const rows = Array.isArray(payload.data) ? payload.data : [];
  const hotelMetaById = new Map<
    string,
    {
      name: string | null;
      address: string | null;
      imageUrl: string | null;
      stars: number | null;
      rating: number | null;
    }
  >();
  if (Array.isArray(payload.hotels)) {
    for (const rawMeta of payload.hotels) {
      const meta = asRecord(rawMeta);
      const id = readString(meta?.id ?? meta?.hotelId);
      if (id) {
        hotelMetaById.set(id, {
          name: readString(meta?.name ?? meta?.hotelName),
          address: readString(meta?.address),
          imageUrl: readString(meta?.main_photo ?? meta?.thumbnail),
          stars: typeof meta?.stars === 'number' && Number.isFinite(meta.stars) ? meta.stars : null,
          rating: typeof meta?.rating === 'number' && Number.isFinite(meta.rating) ? meta.rating : null,
        });
      }
    }
  }
  const offers: BookingCandidate[] = [];
  const seen = new Set<string>();

  for (const rawHotel of rows) {
    const hotel = asRecord(rawHotel);
    if (!hotel) continue;

    const hotelId = readString(hotel.hotelId ?? hotel.id);
    const meta = hotelId ? hotelMetaById.get(hotelId) : undefined;
    const hotelName = readString(hotel.name ?? hotel.hotelName) ?? meta?.name ?? null;
    const address = readString(hotel.address) ?? meta?.address ?? null;
    const imageUrl = readString(hotel.main_photo ?? hotel.thumbnail) ?? meta?.imageUrl ?? null;
    const stars =
      typeof hotel.stars === 'number' && Number.isFinite(hotel.stars)
        ? hotel.stars
        : (meta?.stars ?? null);
    const rating =
      typeof hotel.rating === 'number' && Number.isFinite(hotel.rating)
        ? hotel.rating
        : (meta?.rating ?? null);
    const roomTypes = Array.isArray(hotel.roomTypes) ? hotel.roomTypes : [];

    for (const rawRoomType of roomTypes) {
      const roomType = asRecord(rawRoomType);
      if (!roomType) continue;

      const rates = Array.isArray(roomType.rates) ? roomType.rates : [];
      const firstRate = asRecord(rates[0]);
      const offerId = readString(roomType.offerId ?? firstRate?.offerId ?? firstRate?.rateId);
      if (!offerId || seen.has(offerId)) continue;
      seen.add(offerId);

      const { amount, currency } = extractOfferPrice(roomType, firstRate);
      const rateName = readString(firstRate?.name ?? roomType.name);
      const descriptionParts = [rateName, address].filter((part): part is string => Boolean(part));
      const description =
        descriptionParts.length > 0
          ? descriptionParts.join(' · ').slice(0, MAX_DESCRIPTION_LENGTH)
          : null;

      offers.push({
        id: offerId,
        provider: 'nuitee',
        vertical: 'hotel',
        title: (hotelName ?? `Hôtel · ${destination}`).slice(0, MAX_TITLE_LENGTH),
        ...(hotelName ? {} : { untitled: true }),
        description,
        amount,
        currency,
        deeplink: null,
        bookingKind: 'acp',
        requiresRevalidation: false,
        providerReference: offerId,
        metadata: {
          mor: 'nuitee',
          sub_provider: 'nuitee',
          marginPct,
          offerId,
          hotelId,
          usePaymentSdk: true,
          imageUrl,
          stars,
          rating,
        },
      });

      if (offers.length >= limit) return offers;
    }
  }

  return offers;
}

export function createNuiteeBookingProvider(
  options: NuiteeBookingProviderOptions = {}
): BookingProvider {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? (() => new Date());
  const config = resolveNuiteeConfig(env);

  const isConfigured = () => config.mode !== 'disabled' && Boolean(config.apiKey);

  return {
    id: 'nuitee',
    mode: config.mode,
    supportedVerticals: ['hotel'],
    supports(vertical) {
      return vertical === 'hotel';
    },
    isConfigured,

    async search(request: BookingSearchRequest): Promise<BookingSearchResult> {
      if (!isConfigured() || !config.apiKey) {
        throw new BookingProviderError({
          code: BOOKING_PROVIDER_ERROR_CODES.config,
          provider: 'nuitee',
          message: 'Nuitée Connect n’est pas configuré pour ce mode.',
        });
      }

      const validated = validateBookingSearchRequest(request);
      if (validated.vertical !== 'hotel') {
        throw new BookingProviderError({
          code: BOOKING_PROVIDER_ERROR_CODES.validation,
          provider: 'nuitee',
          message: 'Nuitée Connect ne propose que des hôtels dans ce moteur.',
        });
      }

      const limit = validated.limit ?? DEFAULT_LIMIT;
      const responseJson = await postNuiteeJson(
        fetchImpl,
        `${config.baseUrl}/hotels/rates`,
        config.apiKey,
        {
          occupancies: [{ adults: validated.travelers ?? 1 }],
          currency: validated.currency ?? 'EUR',
          guestNationality: 'FR',
          checkin: validated.checkIn,
          checkout: validated.checkOut,
          aiSearch: validated.destination,
          includeHotelData: true,
          margin: config.marginPct,
          maxRatesPerHotel: 1,
          limit,
        },
        config.timeoutMs
      );

      return {
        provider: 'nuitee',
        mode: config.mode === 'live' ? 'live' : 'sandbox',
        offers: normalizeHotelRates(
          responseJson,
          validated.destination,
          config.marginPct,
          limit
        ),
        fetchedAt: now().toISOString(),
      };
    },

    async revalidate(candidate: BookingCandidate): Promise<BookingCandidate> {
      return { ...candidate, requiresRevalidation: true };
    },

    async checkoutUrl(
      candidate: BookingCandidate,
      _context: CheckoutContext
    ): Promise<CheckoutResult> {
      if (!isConfigured() || !config.apiKey) {
        throw new BookingProviderError({
          code: BOOKING_PROVIDER_ERROR_CODES.config,
          provider: 'nuitee',
          message: 'Nuitée Connect n’est pas configuré pour ce mode.',
        });
      }

      const offerId = readString(candidate.providerReference ?? candidate.id);
      if (!offerId) {
        throw new BookingProviderError({
          code: BOOKING_PROVIDER_ERROR_CODES.validation,
          provider: 'nuitee',
          message: 'Candidat Nuitée Connect sans offerId exploitable.',
        });
      }

      const responseJson = await postNuiteeJson(
        fetchImpl,
        `${config.bookBaseUrl}/rates/prebook`,
        config.apiKey,
        {
          offerId,
          usePaymentSdk: true,
        },
        config.timeoutMs
      );

      const data = asRecord(responseJson.data) ?? responseJson;
      const prebookId = readString(data.prebookId);
      const secretKey = readString(data.secretKey);
      const transactionId = readString(data.transactionId);

      if (!prebookId || !secretKey || !transactionId) {
        throw new BookingProviderError({
          code: BOOKING_PROVIDER_ERROR_CODES.upstream,
          provider: 'nuitee',
          retryable: false,
          message: 'Réponse prebook Nuitée Connect incomplète.',
        });
      }

      const amount =
        readAmount(data.price ?? data.amount) ??
        readAmount(candidate.amount) ??
        0;
      const currency =
        readCurrency(data.currency) ??
        readCurrency(candidate.currency) ??
        'EUR';

      return {
        mode: 'acp',
        url: null,
        bookingId: null,
        paymentSdk: {
          provider: 'nuitee',
          prebookId,
          secretKey,
          transactionId,
          environment: config.mode === 'live' ? 'live' : 'sandbox',
          amount,
          currency,
        },
      };
    },
  };
}

export async function confirmNuiteeBooking(
  args: ConfirmNuiteeBookingArgs
): Promise<ConfirmNuiteeBookingResult> {
  const env = args.env ?? process.env;
  const fetchImpl = args.fetchImpl ?? fetch;
  const config = resolveNuiteeConfig(env);

  if (config.mode === 'disabled' || !config.apiKey) {
    throw new BookingProviderError({
      code: BOOKING_PROVIDER_ERROR_CODES.config,
      provider: 'nuitee',
      message: 'Nuitée Connect n’est pas configuré pour ce mode.',
    });
  }

  const responseJson = await postNuiteeJson(
    fetchImpl,
    `${config.bookBaseUrl}/rates/book`,
    config.apiKey,
    {
      prebookId: args.prebookId,
      holder: {
        firstName: args.guest.firstName,
        lastName: args.guest.lastName,
        email: args.guest.email,
      },
      payment: {
        method: 'TRANSACTION_ID',
        transactionId: args.transactionId,
      },
      guests: [
        {
          occupancyNumber: 1,
          firstName: args.guest.firstName,
          lastName: args.guest.lastName,
          email: args.guest.email,
        },
      ],
    },
    config.timeoutMs
  );

  const data = asRecord(responseJson.data) ?? responseJson;
  const bookingId = readString(data.bookingId ?? data.id);
  const status = readString(data.status) ?? 'CONFIRMED';
  const hotelConfirmationCode = readString(data.hotelConfirmationCode);

  if (!bookingId) {
    throw new BookingProviderError({
      code: BOOKING_PROVIDER_ERROR_CODES.upstream,
      provider: 'nuitee',
      retryable: false,
      message: 'Confirmation Nuitée Connect sans identifiant de réservation.',
    });
  }

  return {
    bookingId,
    status,
    hotelConfirmationCode,
  };
}
