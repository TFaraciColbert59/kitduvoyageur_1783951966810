import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createBookingProvider } from '@/features/booking/server/bookingProvider';
import type { CompasV6BookingOffer } from '@/features/compas/v6/types';

export const dynamic = 'force-dynamic';

const offersSchema = z.object({
  origin: z.string().min(1).max(80),
  destination: z.string().min(1).max(120),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  partySize: z.number().int().min(1).max(20).default(1),
});

/**
 * POST /api/compas/offers
 * Interroge en direct les connecteurs de réservation LKDV (`createBookingProvider` :
 * RouteStack pour vols/voitures/hôtels, Viator pour activités) et renvoie de vraies
 * offres réservables & payables dans l'app. Dégrade proprement si un partenaire est inactif.
 */
export async function POST(req: NextRequest) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'JSON invalide.' }, { status: 400 });
  }

  const parsed = offersSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Paramètres de recherche invalides.' }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Authentification requise.' }, { status: 401 });
  }

  const { origin, destination, startDate, endDate, partySize } = parsed.data;
  const offers: CompasV6BookingOffer[] = [];
  let liveMode: 'live' | 'sandbox' | 'fallback' = 'fallback';

  try {
    const provider = createBookingProvider();
    const [flightsRes, activitiesRes] = await Promise.allSettled([
      provider.search({
        vertical: 'flight',
        origin,
        destination,
        departure: startDate,
        return: endDate,
        travelers: partySize,
        currency: 'EUR',
        limit: 3,
      }),
      provider.search({
        vertical: 'activity',
        destination,
        date: startDate,
        travelers: partySize,
        currency: 'EUR',
        limit: 3,
      }),
    ]);

    for (const res of [flightsRes, activitiesRes]) {
      if (res.status === 'fulfilled' && res.value?.candidates?.length) {
        if (res.value.mode === 'live') liveMode = 'live';
        else if (liveMode === 'fallback' && res.value.mode === 'sandbox') liveMode = 'sandbox';
        for (const c of res.value.candidates.slice(0, 2)) {
          if (c.amount != null && c.amount > 0) {
            offers.push({
              id: c.id,
              vertical: c.vertical,
              provider: c.provider,
              title: c.title,
              subtitle: c.description ?? `${startDate} → ${endDate} · ${partySize} pers.`,
              amountEur: Math.round(c.amount),
              currency: c.currency ?? 'EUR',
              date: startDate,
              bookableInApp: true,
              externalUrl: c.deeplink,
            });
          }
        }
      }
    }
  } catch (err) {
    console.warn('[api/compas/offers] provider fallback:', err instanceof Error ? err.message : err);
  }

  return NextResponse.json({
    success: true,
    mode: liveMode,
    offers,
    fetchedAt: new Date().toISOString(),
  });
}
