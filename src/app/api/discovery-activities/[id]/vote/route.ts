import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { rateLimit, rateLimitHeaders } from '@/lib/rate-limit';
import { computeActivityTrustStatus } from '@/features/discovery-activities/consensusEngine';
import {
  DISCOVERY_ACTIVITY_COLUMNS,
  syncLinkedPostSnapshot,
  type DiscoveryActivityRow,
} from '@/features/discovery-activities/serverMapper';
import type { DiscoveryTrustStatus } from '@/features/discovery-activities/types';

export const dynamic = 'force-dynamic';

const voteSchema = z.object({
  vote: z.union([z.literal(-1), z.literal(0), z.literal(1)]),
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
      { error: 'Connectez-vous pour voter sur cette activité.' },
      { status: 401 }
    );
  }

  const rl = await rateLimit({
    key: `discovery:vote:${user.id}`,
    limit: 60,
    windowMs: 10 * 60_000,
    failMode: 'open',
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Trop de votes rapides. Patientez un instant.' },
      { status: 429, headers: rateLimitHeaders(rl) }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 });
  }

  const parsed = voteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Vote invalide (-1, 0 ou 1).' }, { status: 400 });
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
  const { vote } = parsed.data;

  if (vote === 0) {
    await supabase
      .from('discovery_activity_votes')
      .delete()
      .eq('activity_id', id)
      .eq('user_id', user.id);
  } else {
    const { error: upsertErr } = await supabase
      .from('discovery_activity_votes')
      .upsert(
        {
          activity_id: id,
          user_id: user.id,
          vote,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'activity_id,user_id' }
      );
    if (upsertErr) {
      return NextResponse.json({ error: upsertErr.message }, { status: 500 });
    }
  }

  // Recalcule le score exact depuis les votes enregistrés
  const { data: allVotes } = await supabase
    .from('discovery_activity_votes')
    .select('vote')
    .eq('activity_id', id);

  let upvotes = 0;
  let downvotes = 0;
  for (const v of (allVotes ?? []) as Array<{ vote: number }>) {
    if (v.vote === 1) upvotes += 1;
    else if (v.vote === -1) downvotes += 1;
  }
  const score = upvotes - downvotes;

  const nextTrust = computeActivityTrustStatus({
    currentStatus: (activityRow.trust_status || 'nouveau') as DiscoveryTrustStatus,
    score,
    appliedRevisionsCount: activityRow.revision_count ?? 1,
  });

  const { data: updated } = await supabase
    .from('discovery_activities')
    .update({
      upvotes_count: upvotes,
      downvotes_count: downvotes,
      score,
      verifications_count: Math.max(activityRow.verifications_count ?? 0, upvotes),
      trust_status: nextTrust,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select(DISCOVERY_ACTIVITY_COLUMNS)
    .maybeSingle();

  if (updated) {
    await syncLinkedPostSnapshot(supabase, updated as DiscoveryActivityRow);
  }

  return NextResponse.json({
    activityId: id,
    userVote: vote,
    upvotesCount: upvotes,
    downvotesCount: downvotes,
    score,
    trustStatus: nextTrust,
  });
}
