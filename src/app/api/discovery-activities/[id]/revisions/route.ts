import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { rateLimit, rateLimitHeaders } from '@/lib/rate-limit';
import {
  buildActivityColumnPatch,
  computeActivityTrustStatus,
  shouldApplyRevisionImmediately,
} from '@/features/discovery-activities/consensusEngine';
import {
  DISCOVERY_ACTIVITY_COLUMNS,
  DISCOVERY_REVISION_COLUMNS,
  loadAuthorsMap,
  mapRevisionRow,
  readFieldAsString,
  syncLinkedPostSnapshot,
  type DiscoveryActivityRow,
  type DiscoveryRevisionRow,
} from '@/features/discovery-activities/serverMapper';
import type {
  DiscoveryEditableField,
  DiscoveryTrustStatus,
} from '@/features/discovery-activities/types';

export const dynamic = 'force-dynamic';

const ALLOWED_FIELDS: readonly DiscoveryEditableField[] = [
  'name',
  'activity_type',
  'description',
  'location_label',
  'price_label',
  'price_eur',
  'opening_hours',
  'website_url',
  'phone',
  'access_notes',
  'duration_min',
  'trust_status',
  'best_seasons',
  'recommended_gear_ids',
];

const revisionSchema = z.object({
  fieldName: z.enum(ALLOWED_FIELDS as [DiscoveryEditableField, ...DiscoveryEditableField[]]),
  newValue: z.string().trim().max(2000),
  reason: z.string().trim().max(300).optional().default(''),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: 'Connectez-vous pour proposer ou modifier une information.' },
      { status: 401 }
    );
  }

  const rl = await rateLimit({
    key: `discovery:rev:${user.id}`,
    limit: 25,
    windowMs: 10 * 60_000,
    failMode: 'open',
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Trop de modifications rapides. Patientez quelques minutes.' },
      { status: 429, headers: rateLimitHeaders(rl) }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 });
  }

  const parsed = revisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Modification invalide.' }, { status: 400 });
  }

  const { fieldName, newValue, reason } = parsed.data;
  const columnPatch = buildActivityColumnPatch(fieldName, newValue);
  if (!columnPatch) {
    return NextResponse.json(
      { error: 'Valeur invalide pour ce champ (vérifiez le format URL, prix ou durée).' },
      { status: 400 }
    );
  }

  const { data: existing, error: readErr } = await supabase
    .from('discovery_activities')
    .select(DISCOVERY_ACTIVITY_COLUMNS)
    .eq('id', id)
    .maybeSingle();

  if (readErr || !existing) {
    return NextResponse.json({ error: 'Activité introuvable.' }, { status: 404 });
  }

  const activityRow = existing as DiscoveryActivityRow;
  const oldValue = readFieldAsString(activityRow, fieldName);

  if ((oldValue ?? '').trim() === newValue.trim()) {
    return NextResponse.json(
      { error: 'La valeur proposée est identique à la valeur actuelle.' },
      { status: 400 }
    );
  }

  const applyNow = shouldApplyRevisionImmediately({
    isCreator: activityRow.created_by === user.id,
    oldValue,
    activityTrustStatus: (activityRow.trust_status || 'nouveau') as DiscoveryTrustStatus,
    fieldName,
  });

  const nowIso = new Date().toISOString();
  const { data: revInserted, error: revErr } = await supabase
    .from('discovery_activity_revisions')
    .insert({
      activity_id: id,
      author_id: user.id,
      field_name: fieldName,
      old_value: oldValue,
      new_value: newValue,
      reason: reason || (applyNow ? 'Mise à jour terrain' : 'Proposition communautaire'),
      status: applyNow ? 'applied' : 'proposed',
      upvotes_count: 1,
      downvotes_count: 0,
      score: 1,
      applied_at: applyNow ? nowIso : null,
    })
    .select(DISCOVERY_REVISION_COLUMNS)
    .single();

  if (revErr || !revInserted) {
    return NextResponse.json(
      { error: revErr?.message ?? 'Impossible d’enregistrer cette révision.' },
      { status: 500 }
    );
  }

  const revRow = revInserted as DiscoveryRevisionRow;

  // Vote +1 automatique de l'auteur de la révision
  await supabase.from('discovery_activity_revision_votes').upsert(
    { revision_id: revRow.id, user_id: user.id, vote: 1 },
    { onConflict: 'revision_id,user_id' }
  );

  let updatedActivity: DiscoveryActivityRow = activityRow;
  if (applyNow) {
    const nextRevCount = (activityRow.revision_count ?? 1) + 1;
    const nextTrust =
      fieldName === 'trust_status'
        ? (columnPatch.trust_status as DiscoveryTrustStatus)
        : computeActivityTrustStatus({
            currentStatus: (activityRow.trust_status || 'nouveau') as DiscoveryTrustStatus,
            score: activityRow.score ?? 1,
            appliedRevisionsCount: nextRevCount,
          });

    const { data: patched } = await supabase
      .from('discovery_activities')
      .update({
        ...columnPatch,
        trust_status: nextTrust,
        revision_count: nextRevCount,
        last_edited_by: user.id,
        updated_at: nowIso,
      })
      .eq('id', id)
      .select(DISCOVERY_ACTIVITY_COLUMNS)
      .maybeSingle();

    if (patched) {
      updatedActivity = patched as DiscoveryActivityRow;
      await syncLinkedPostSnapshot(supabase, updatedActivity);
    }
  }

  const authors = await loadAuthorsMap(supabase, [user.id]);
  const revision = mapRevisionRow(
    revRow,
    authors.get(user.id)?.fullName ?? 'Explorateur LKDV',
    1
  );

  return NextResponse.json(
    {
      revision,
      appliedImmediately: applyNow,
      activityUpdated: applyNow,
    },
    { status: 201 }
  );
}
