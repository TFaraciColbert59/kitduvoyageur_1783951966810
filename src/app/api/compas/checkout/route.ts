import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { startCheckout } from '@/features/booking/server/checkoutService';
import type { BookingStore } from '@/features/booking/server/bookingPersistence';
import { addTripCartLine } from '@/features/cart/server/cartService';

export const dynamic = 'force-dynamic';

const checkoutSchema = z.object({
  tripId: z.string().uuid().optional().nullable(),
  offerId: z.string().min(1).max(160),
  vertical: z.enum(['flight', 'car', 'activity', 'hotel', 'gear']),
  provider: z.string().min(1).max(80),
  title: z.string().min(1).max(200),
  amountEur: z.number().positive().max(50000),
  currency: z.string().regex(/^[A-Z]{3}$/).default('EUR'),
  productId: z.string().uuid().optional().nullable(),
});

/**
 * POST /api/compas/checkout
 * Intègre directement toute offre Compas (transport, hébergement, activité, matériel boutique)
 * dans le système unifié de réservations & panier/checkout Stripe LKDV.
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

  const { tripId, offerId, vertical, provider, title, amountEur, currency } = parsed.data;

  // Si un tripId est présent et que c'est une verticale booking, on passe par `startCheckout` (bookings + cart_lines)
  if (tripId && vertical !== 'gear') {
    try {
      const store = supabase as unknown as BookingStore;
      const result = await startCheckout({
        store,
        cart: { supabase, userId: user.id, tripId },
        userId: user.id,
        tripId,
        candidate: {
          id: offerId,
          provider: provider === 'viator' ? 'viator' : 'routestack',
          vertical,
          title,
          description: null,
          amount: amountEur,
          currency,
          deeplink: null,
          bookingKind: 'acp',
          requiresRevalidation: false,
          providerReference: offerId,
          metadata: { source: 'compas-v6' },
        },
        campaign: 'compas-v6',
        metadata: { source: 'compas-v6', originalVertical: vertical },
        checkoutUrl: async () => ({
          mode: 'acp',
          url: `/checkout?trip=${encodeURIComponent(tripId)}&offer=${encodeURIComponent(offerId)}`,
          expiresAt: new Date(Date.now() + 3600_000).toISOString(),
        }),
      });
      return NextResponse.json({
        success: true,
        checkoutUrl: result.url,
        cartUrl: '/panier',
        message: `${title} ajouté au checkout LKDV.`,
      });
    } catch (err) {
      console.warn('[compas-v6/checkout] fallback cart line:', err instanceof Error ? err.message : err);
    }
  }

  // Fallback / matériel : ajout direct dans le panier unifié LKDV (produit boutique) ou redirection checkout
  try {
    if (tripId && parsed.data.productId) {
      await addTripCartLine(
        { supabase, userId: user.id, tripId },
        {
          kind: 'product',
          refId: parsed.data.productId,
          quantity: 1,
          metadata: { source: 'compas-v6', offerId, provider, vertical },
        }
      );
    }
    return NextResponse.json({
      success: true,
      checkoutUrl: tripId ? `/checkout?trip=${encodeURIComponent(tripId)}` : '/checkout',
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
