import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createBookingProvider } from '@/features/booking/server/bookingProvider';
import type {
  BookingCandidate,
  BookingProviderId,
  CheckoutResult,
  NuiteePaymentSdkPayload,
} from '@/features/booking/server/bookingProviderTypes';
import { startCheckout } from '@/features/booking/server/checkoutService';
import type { BookingStore } from '@/features/booking/server/bookingPersistence';
import { addTripCartLine } from '@/features/cart/server/cartService';

export const dynamic = 'force-dynamic';

const ALLOWLISTED_CHECKOUT_HOSTS = [
  'routestack.ai',
  'stripe.com',
  'viator.com',
  'nuitee.com',
  'liteapi.travel',
] as const;

const checkoutSchema = z.object({
  tripId: z.string().uuid().optional().nullable(),
  offerId: z.string().min(1).max(4096),
  providerReference: z.string().max(4096).optional().nullable(),
  externalUrl: z.string().max(1000).optional().nullable(),
  vertical: z.enum(['flight', 'car', 'activity', 'hotel', 'gear']),
  provider: z.string().min(1).max(80),
  title: z.string().min(1).max(200),
  amountEur: z.number().positive().max(50000),
  currency: z.string().regex(/^[A-Z]{3}$/).default('EUR'),
  productId: z.string().uuid().optional().nullable(),
});

function isAllowlistedCheckoutUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  if (parsed.username || parsed.password) return false;
  const host = parsed.hostname.toLowerCase();
  return ALLOWLISTED_CHECKOUT_HOSTS.some(
    (allowed) => host === allowed || host.endsWith(`.${allowed}`)
  );
}

function normalizeProvider(raw: string): Exclude<BookingProviderId, 'unavailable'> {
  const value = raw.trim().toLowerCase();
  if (value === 'nuitee' || value === 'routestack' || value === 'viator' || value === 'affiliate') {
    return value;
  }
  return 'affiliate';
}

function morLabelForProvider(provider: string): string {
  if (provider === 'nuitee') return 'Nuitée Connect';
  if (provider === 'routestack') return 'RouteStack';
  if (provider === 'viator') return 'Viator';
  return 'Partenaire LKDV';
}

/**
 * POST /api/compas/checkout
 * Route le matériel (`gear`) vers le checkout Boutique LKDV (`/checkout`), et toutes les
 * verticales voyage (`flight`, `hotel`, `car`, `activity`) vers les fournisseurs MoR
 * (`Nuitée Connect`, `RouteStack`, `Viator`) avec allowlist HTTPS stricte.
 */
export async function POST(req: NextRequest) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Requête invalide.' }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Paramètres de réservation invalides.' }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { success: false, error: 'Connecte-toi pour réserver et payer directement dans LKDV.', requiresAuth: true },
      { status: 401 }
    );
  }

  const {
    tripId,
    offerId,
    providerReference,
    externalUrl,
    vertical,
    provider,
    title,
    amountEur,
    currency,
    productId,
  } = parsed.data;

  // Matériel boutique LKDV : checkout propre LKDV
  if (vertical === 'gear') {
    try {
      if (tripId && productId) {
        await addTripCartLine(
          { supabase, userId: user.id, tripId },
          {
            kind: 'product',
            refId: productId,
            quantity: 1,
            metadata: { source: 'compas-v6', offerId, provider, vertical },
          }
        );
      }
      return NextResponse.json({
        success: true,
        bookingId: null,
        mode: 'acp',
        checkoutChannel: 'lkdv_shop',
        checkoutUrl: tripId ? `/checkout?trip=${encodeURIComponent(tripId)}` : '/checkout',
        paymentSdk: null,
        provider: 'lkdv',
        morLabel: 'Boutique LKDV',
        cartUrl: '/panier',
        message: `${title} ajouté au panier LKDV.`,
      });
    } catch (err) {
      console.error('[compas-v6/checkout]', err);
      return NextResponse.json(
        { success: false, error: 'Impossible d’ajouter au checkout pour le moment.' },
        { status: 500 }
      );
    }
  }

  // Verticales voyage : résolution MoR via BookingProviderRouter
  const normalizedProvider = normalizeProvider(provider);
  const candidate: BookingCandidate = {
    id: offerId,
    provider: normalizedProvider,
    vertical,
    title,
    description: null,
    amount: amountEur,
    currency,
    deeplink: externalUrl ?? null,
    bookingKind: normalizedProvider === 'nuitee' ? 'acp' : 'deeplink',
    requiresRevalidation: false,
    providerReference: providerReference ?? offerId,
    metadata: { source: 'compas-v6' },
  };

  let resolvedResult: CheckoutResult | null = null;
  let checkoutChannel: 'nuitee_sdk' | 'in_app_sheet' = 'in_app_sheet';
  let checkoutUrl: string | null = null;
  let paymentSdk: NuiteePaymentSdkPayload | null = null;
  let effectiveProvider: Exclude<BookingProviderId, 'unavailable'> = normalizedProvider;
  let morLabel = morLabelForProvider(normalizedProvider);

  const fallbackExternalUrl = externalUrl?.trim() || null;

  try {
    const bookingProvider = createBookingProvider();
    const providerResult = await bookingProvider.checkoutUrl(candidate, {
      tripId: tripId ?? 'compas-v6-direct',
      userId: user.id,
      campaign: 'compas-v6',
    });

    if (providerResult.paymentSdk) {
      resolvedResult = providerResult;
      checkoutChannel = 'nuitee_sdk';
      checkoutUrl = null;
      paymentSdk = providerResult.paymentSdk;
      effectiveProvider = 'nuitee';
      morLabel = 'Nuitée Connect';
    } else if (providerResult.url) {
      if (!isAllowlistedCheckoutUrl(providerResult.url)) {
        return NextResponse.json(
          { success: false, error: 'URL partenaire non autorisée.' },
          { status: 422 }
        );
      }
      resolvedResult = providerResult;
      checkoutChannel = 'in_app_sheet';
      checkoutUrl = providerResult.url;
      paymentSdk = null;
    }
  } catch (err) {
    console.warn('[compas-v6/checkout] provider checkoutUrl failed:', err instanceof Error ? err.message : err);
  }

  if (!resolvedResult) {
    if (fallbackExternalUrl) {
      if (!isAllowlistedCheckoutUrl(fallbackExternalUrl)) {
        return NextResponse.json(
          { success: false, error: 'URL partenaire non autorisée.' },
          { status: 422 }
        );
      }
      resolvedResult = {
        mode: 'deeplink',
        url: fallbackExternalUrl,
        bookingId: null,
        paymentSdk: null,
      };
      checkoutChannel = 'in_app_sheet';
      checkoutUrl = fallbackExternalUrl;
      paymentSdk = null;
    } else {
      return NextResponse.json(
        {
          success: false,
          error: 'Aucun fournisseur de réservation actif pour cette offre. Actualise les offres en direct.',
        },
        { status: 503 }
      );
    }
  }

  let bookingId: string | null = null;
  if (tripId) {
    try {
      const store = supabase as unknown as BookingStore;
      const finalResult = resolvedResult;
      const persisted = await startCheckout({
        store,
        cart: { supabase, userId: user.id, tripId },
        userId: user.id,
        tripId,
        candidate: { ...candidate, provider: effectiveProvider },
        campaign: 'compas-v6',
        metadata: {
          source: 'compas-v6',
          originalVertical: vertical,
          checkoutChannel,
          morLabel,
        },
        checkoutUrl: async () => finalResult,
      });
      bookingId = persisted.bookingId;
    } catch (err) {
      console.warn('[compas-v6/checkout] startCheckout persistence warning:', err instanceof Error ? err.message : err);
    }
  }

  return NextResponse.json({
    success: true,
    bookingId,
    mode: resolvedResult.mode,
    checkoutChannel,
    checkoutUrl,
    paymentSdk,
    provider: effectiveProvider,
    morLabel,
    cartUrl: '/panier',
    message:
      checkoutChannel === 'nuitee_sdk'
        ? `${title} prêt pour paiement sécurisé Nuitée Connect.`
        : `${title} prêt pour réservation via ${morLabel}.`,
  });
}
