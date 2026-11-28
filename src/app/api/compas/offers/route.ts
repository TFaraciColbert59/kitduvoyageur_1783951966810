import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createBookingProvider } from '@/features/booking/server/bookingProvider';
import type { BookingSearchRequest } from '@/features/booking/server/bookingProviderTypes';
import type { CompasV6BookingOffer } from '@/features/compas/v6/types';

export const dynamic = 'force-dynamic';

const offersSchema = z.object({
  origin: z.string().min(1).max(80),
  destination: z.string().min(1).max(120),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  partySize: z.number().int().min(1).max(20).default(1),
  carFree: z.boolean().default(false),
});

function nextDayIso(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return next.toISOString().slice(0, 10);
}

function morLabelForProvider(provider: string): string {
  if (provider === 'nuitee') return 'Nuitée Connect';
  if (provider === 'routestack') return 'RouteStack';
  if (provider === 'viator') return 'Viator';
  return 'Partenaire LKDV';
}

/**
 * POST /api/compas/offers
 * Interroge en direct les connecteurs de réservation LKDV (`createBookingProvider` :
 * Nuitée Connect pour hôtels, RouteStack pour vols/voitures/hôtels, Viator pour activités)
 * et renvoie de vraies offres réservables & payables dans l'app. Dégrade proprement si une
 * verticale ou un partenaire échoue.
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

  const { origin, destination, startDate, endDate, partySize, carFree } = parsed.data;
  const effectiveEndDate = endDate > startDate ? endDate : nextDayIso(startDate);
  const offers: CompasV6BookingOffer[] = [];
  let liveMode: 'live' | 'sandbox' | 'fallback' = 'fallback';

  try {
    const provider = createBookingProvider();
    const requests: BookingSearchRequest[] = [
      {
        vertical: 'flight',
        origin,
        destination,
        departure: startDate,
        return: endDate > startDate ? endDate : undefined,
        travelers: partySize,
        currency: 'EUR',
        limit: 3,
      },
      {
        vertical: 'hotel',
        destination,
        checkIn: startDate,
        checkOut: effectiveEndDate,
        travelers: partySize,
        currency: 'EUR',
        limit: 3,
      },
    ];

    if (!carFree) {
      requests.push({
        vertical: 'car',
        destination,
        pickupAt: `${startDate}T10:00:00Z`,
        dropoffAt: `${effectiveEndDate}T10:00:00Z`,
        travelers: partySize,
        currency: 'EUR',
        limit: 2,
      });
    }

    requests.push({
      vertical: 'activity',
      destination,
      date: startDate,
      travelers: partySize,
      currency: 'EUR',
      limit: 3,
    });

    const PER_VERTICAL_TIMEOUT_MS = 6_000;
    const settled = await Promise.allSettled(
      requests.map((request) =>
        Promise.race([
          provider.search(request),
          new Promise<never>((_, reject) => {
            const timer = setTimeout(() => reject(new Error(`Timeout ${request.vertical}`)), PER_VERTICAL_TIMEOUT_MS);
            if (typeof timer === 'object' && 'unref' in timer) timer.unref();
          }),
        ])
      )
    );

    for (const res of settled) {
      if (res.status === 'fulfilled' && res.value?.offers?.length) {
        if (res.value.mode === 'live') liveMode = 'live';
        else if (liveMode === 'fallback' && res.value.mode === 'sandbox') liveMode = 'sandbox';

        for (const c of res.value.offers.slice(0, 3)) {
          if (c.amount != null && c.amount > 0) {
            const meta = c.metadata ?? {};
            const imageUrl =
              typeof meta.imageUrl === 'string' && meta.imageUrl.trim().startsWith('https://')
                ? meta.imageUrl.trim()
                : null;
            const stars =
              typeof meta.stars === 'number' && Number.isFinite(meta.stars) ? meta.stars : null;
            const rating =
              typeof meta.rating === 'number' && Number.isFinite(meta.rating) ? meta.rating : null;

            offers.push({
              id: c.id,
              vertical: c.vertical,
              provider: c.provider,
              providerReference: c.providerReference ?? c.id,
              title: c.title,
              subtitle: c.description ?? `${startDate} → ${endDate} · ${partySize} pers.`,
              amountEur: Math.round(c.amount),
              currency: c.currency ?? 'EUR',
              date: startDate,
              bookableInApp: true,
              externalUrl: c.deeplink,
              checkoutChannel: c.provider === 'nuitee' ? 'nuitee_sdk' : 'in_app_sheet',
              morLabel: morLabelForProvider(c.provider),
              imageUrl,
              stars,
              rating,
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
