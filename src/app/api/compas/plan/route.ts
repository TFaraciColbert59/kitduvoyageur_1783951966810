import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { setActiveAdventureAction } from '@/features/hub/context/activeAdventureServer';
import { reconcilePlanDestination } from '@/features/compas/v6/engine/realStagesFallback';
import type { CompasV6Plan } from '@/features/compas/v6/types';

export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  tripId: z.string().uuid(),
  plan: z.object({
    title: z.string().min(1).max(200),
    destination: z.string().min(1).max(160),
    origin: z.string().min(1).max(160),
    startDate: z.string().min(8).max(20),
    endDate: z.string().min(8).max(20),
    durationDays: z.number().int().min(1).max(365),
    partySize: z.number().int().min(1).max(30),
    totalBudgetEur: z.number().min(0).max(500000),
    days: z.array(z.any()).min(1).max(365),
    kit: z.array(z.any()).max(200),
    budgetLines: z.array(z.any()).max(200),
    bookings: z.array(z.any()).max(250),
    formalities: z.array(z.string()).max(40),
    safetyNotes: z.array(z.string()).max(40),
  }).passthrough(),
});

/**
 * PATCH /api/compas/plan
 * Persiste automatiquement chaque retouche faite dans les 6 tiroirs Compas V6
 * (métadonnées complètes + synchronisation `trip_steps` + budget + dates).
 */
export async function PATCH(req: NextRequest) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'JSON invalide.' }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Plan invalide.' }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Authentification requise.' }, { status: 401 });
  }

  const { tripId } = parsed.data;
  const plan = parsed.data.plan as unknown as CompasV6Plan;

  const { data: existing, error: readErr } = await supabase
    .from('trips')
    .select('id, user_id, metadata')
    .eq('id', tripId)
    .maybeSingle();

  if (readErr || !existing) {
    return NextResponse.json({ success: false, error: 'Voyage introuvable.' }, { status: 404 });
  }
  if (existing.user_id !== user.id) {
    return NextResponse.json({ success: false, error: 'Accès refusé.' }, { status: 403 });
  }

  const prevMeta = (existing.metadata && typeof existing.metadata === 'object' ? existing.metadata : {}) as Record<string, unknown>;
  const prevCompas = (prevMeta.compas && typeof prevMeta.compas === 'object' ? prevMeta.compas : {}) as Record<string, unknown>;

  const nextMeta = {
    ...prevMeta,
    compas: {
      ...prevCompas,
      v6: { ...plan, tripId, persisted: true },
      origin: plan.origin,
      partySize: plan.partySize,
    },
  };

  const { error: updateErr } = await supabase
    .from('trips')
    .update({
      title: plan.title,
      destination_name: plan.destination,
      start_date: plan.startDate,
      end_date: plan.endDate,
      budget_planned: plan.totalBudgetEur,
      metadata: nextMeta,
      updated_at: new Date().toISOString(),
    })
    .eq('id', tripId)
    .eq('user_id', user.id);

  if (updateErr) {
    console.error('[api/compas/plan] update failed:', updateErr.message);
    return NextResponse.json({ success: false, error: 'Impossible de sauvegarder.' }, { status: 500 });
  }

  // Synchroniser `trip_steps` pour que Hub & Explorer voient toujours les étapes à jour
  try {
    await supabase.from('trip_steps').delete().eq('trip_id', tripId);
    if (plan.days.length > 0) {
      await supabase.from('trip_steps').insert(
        plan.days.map((d, i) => ({
          trip_id: tripId,
          day_number: d.day,
          order_index: i,
          title: d.title,
          latitude: d.lat,
          longitude: d.lon,
          distance_km: d.distanceKm,
          elevation_gain_m: d.elevationGainM,
          accommodation_name: d.stayName,
          transport_mode: d.move,
          source: 'compas_v6',
        }))
      );
    }
  } catch (err) {
    console.warn('[api/compas/plan] sync trip_steps partielle:', err instanceof Error ? err.message : err);
  }

  return NextResponse.json({ success: true, savedAt: new Date().toISOString() });
}

/**
 * GET /api/compas/plan?tripId=<uuid>
 * Charge un voyage spécifique (utilisé par le sélecteur Multi-Voyages).
 */
export async function GET(req: NextRequest) {
  const tripId = req.nextUrl.searchParams.get('tripId');
  const optional = req.nextUrl.searchParams.get('optional') === '1';
  if (!tripId || !/^[0-9a-f-]{36}$/i.test(tripId)) {
    return NextResponse.json({ success: false, error: 'tripId invalide.' }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Authentification requise.' }, { status: 401 });
  }

  const { data: row } = await supabase
    .from('trips')
    .select('id, slug, title, destination_name, destination_country_code, metadata')
    .eq('id', tripId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!row) {
    if (optional) {
      return NextResponse.json({ success: true, plan: null });
    }
    return NextResponse.json({ success: false, error: 'Voyage introuvable.' }, { status: 404 });
  }

  const meta = (row.metadata && typeof row.metadata === 'object' ? row.metadata : {}) as Record<string, unknown>;
  const compas = (meta.compas && typeof meta.compas === 'object' ? meta.compas : {}) as Record<string, unknown>;
  const savedV6 = compas.v6 as CompasV6Plan | undefined;

  if (!savedV6) {
    if (optional) {
      return NextResponse.json({ success: true, plan: null });
    }
    return NextResponse.json({ success: false, error: 'Ce voyage n’a pas encore été préparé avec Compas V6.' }, { status: 404 });
  }

  const reconciledPlan = reconcilePlanDestination(
    {
      ...savedV6,
      tripId: String(row.id),
      tripSlug: String(row.slug),
      title: savedV6.title || row.title || 'Voyage',
      persisted: true,
    },
    {
      title: row.title,
      destinationName: row.destination_name,
      countryCode: row.destination_country_code,
    }
  );

  await setActiveAdventureAction({
    nature: 'sortie',
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title || reconciledPlan.title || 'Voyage'),
  }).catch(() => undefined);

  return NextResponse.json({
    success: true,
    plan: reconciledPlan,
  });
}

/**
 * DELETE /api/compas/plan?tripId=<uuid>
 * Supprime un voyage appartenant à l'utilisateur connecté.
 */
export async function DELETE(req: NextRequest) {
  const tripId = req.nextUrl.searchParams.get('tripId');
  if (!tripId || !/^[0-9a-f-]{36}$/i.test(tripId)) {
    return NextResponse.json({ success: false, error: 'tripId invalide.' }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Authentification requise.' }, { status: 401 });
  }

  const { error } = await supabase
    .from('trips')
    .delete()
    .eq('id', tripId)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ success: false, error: 'Suppression impossible.' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
