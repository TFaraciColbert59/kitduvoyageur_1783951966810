import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { confirmNuiteeBooking } from '@/features/booking/server/nuiteeBookingProvider';
import {
  BOOKING_PROVIDER_ERROR_CODES,
  BookingProviderError,
} from '@/features/booking/server/bookingProviderErrors';

export const dynamic = 'force-dynamic';

const confirmSchema = z.object({
  prebookId: z.string().min(1).max(200),
  transactionId: z.string().min(1).max(200),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().email().max(160),
});

function statusForProviderError(error: BookingProviderError): number {
  switch (error.code) {
    case BOOKING_PROVIDER_ERROR_CODES.validation:
      return 400;
    case BOOKING_PROVIDER_ERROR_CODES.config:
    case BOOKING_PROVIDER_ERROR_CODES.unavailable:
    case BOOKING_PROVIDER_ERROR_CODES.auth:
      return 503;
    case BOOKING_PROVIDER_ERROR_CODES.upstream:
    case BOOKING_PROVIDER_ERROR_CODES.quota:
    case BOOKING_PROVIDER_ERROR_CODES.timeout:
    case BOOKING_PROVIDER_ERROR_CODES.not_found:
    case BOOKING_PROVIDER_ERROR_CODES.unknown:
    default:
      return 502;
  }
}

/**
 * POST /api/compas/checkout/confirm
 * Finalise une réservation hôtel Nuitée Connect après paiement via le Payment SDK.
 */
export async function POST(req: NextRequest) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'JSON invalide.' }, { status: 400 });
  }

  const parsed = confirmSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: 'Paramètres de confirmation invalides.' },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { success: false, error: 'Authentification requise.', requiresAuth: true },
      { status: 401 }
    );
  }

  const { prebookId, transactionId, firstName, lastName, email } = parsed.data;

  try {
    const confirmation = await confirmNuiteeBooking({
      prebookId,
      transactionId,
      guest: {
        firstName,
        lastName,
        email,
      },
    });

    return NextResponse.json({
      success: true,
      ...confirmation,
    });
  } catch (err) {
    if (err instanceof BookingProviderError) {
      return NextResponse.json(
        { success: false, error: err.message, code: err.code },
        { status: statusForProviderError(err) }
      );
    }
    console.error('[api/compas/checkout/confirm]', err);
    return NextResponse.json(
      { success: false, error: 'Impossible de confirmer la réservation Nuitée Connect.' },
      { status: 502 }
    );
  }
}
