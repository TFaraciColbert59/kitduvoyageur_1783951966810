import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { rateLimit, rateLimitHeaders } from '@/lib/rate-limit';
import {
  buildActivityColumnPatch,
  evaluateRevisionConsensus,
} from '@/features/discovery-activities/consensusEngine';
import {
  DISCOVERY_ACTIVITY_COLUMNS,
  DISCOVERY_REVISION_COLUMNS,
  syncLinkedPostSnapshot,
  type DiscoveryActivityRow,
  type DiscoveryRevisionRow,
} from '@/features/discovery-activities/serverMapper';
import type { DiscoveryEditableField } from '@/features/discovery-activities/types';

export const dynamic = 'force-dynamic';

const voteSchema = z.object({
  vote: z.union([z.literal(-1), z.literal(0), z.literal(1)]),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string; revisionId: string }> }
) {
  const { id, revisionId } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: 'Connectez-vous pour voter sur cette modification.' },
      { status: 401 }
    );
  }

  const rl = await rateLimit({
    key: `discovery:revvote:${user.id}`,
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

  const { data: revData, error: revReadErr } = await supabase
    .from('discovery_activity_revisions')
    .select(DISCOVERY_REVISION_COLUMNS)
    .eq('id', revisionId)
    .eq('activity_id', id)
    .maybeSingle();

  if (revReadErr || !revData) {
    return NextResponse.json({ error: 'Révision introuvable.' }, { status: 404 });
  }

  const revRow = revData as DiscoveryRevisionRow;
  const { vote } = parsed.data;

  if (vote === 0) {
    await supabase
      .from('discovery_activity_revision_votes')
      .delete()
      .eq('revision_id', revisionId)
      .eq('user_id', user.id);
  } else {
    const { error: upsertErr } = await supabase
      .from('discovery_activity_revision_votes')
      .upsert(
        {
          revision_id: revisionId,
          user_id: user.id,
          vote,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'revision_id,user_id' }
      );
    if (upsertErr) {
      return NextResponse.json({ error: upsertErr.message }, { status: 500 });
    }
  }

  const { data: allVotes } = await supabase
    .from('discovery_activity_revision_votes')
    .select('vote')
    .eq('revision_id', revisionId);

  let upvotes = 0;
  let downvotes = 0;
  for (const v of (allVotes ?? []) as Array<{ vote: number }>) {
    if (v.vote === 1) upvotes += 1;
    else if (v.vote === -1) downvotes += 1;
  }
  const score = upvotes - downvotes;

  const consensus = evaluateRevisionConsensus({
    currentStatus: (revRow.status || 'proposed') as 'proposed' | 'applied' | 'reverted',
    score,
  });

  const nowIso = new Date().toISOString();
  await supabase
    .from('discovery_activity_revisions')
    .update({
      upvotes_count: upvotes,
      downvotes_count: downvotes,
      score,
      status: consensus.nextStatus,
      ...(consensus.shouldApplyField ? { applied_at: nowIso } : {}),
    })
    .eq('id', revisionId);

  let activityPatched = false;
  if (consensus.shouldApplyField || consensus.shouldRevertField) {
    const targetValue = consensus.shouldApplyField ? revRow.new_value : (revRow.old_value ?? '');
    const colPatch = buildActivityColumnPatch(
      revRow.field_name as DiscoveryEditableField,
      targetValue
    );
    if (colPatch) {
      const { data: actData } = await supabase
        .from('discovery_activities')
        .select('revision_count')
        .eq('id', id)
        .maybeSingle();
      const nextRevCount = Number((actData as { revision_count?: number } | null)?.revision_count ?? 1) + 1;

      const { data: patched } = await supabase
        .from('discovery_activities')
        .update({
          ...colPatch,
          revision_count: nextRevCount,
          last_edited_by: revRow.author_id ?? user.id,
          updated_at: nowIso,
        })
        .eq('id', id)
        .select(DISCOVERY_ACTIVITY_COLUMNS)
        .maybeSingle();

      if (patched) {
        activityPatched = true;
        await syncLinkedPostSnapshot(supabase, patched as DiscoveryActivityRow);
      }
    }
  }

  return NextResponse.json({
    revisionId,
    userVote: vote,
    upvotesCount: upvotes,
    downvotesCount: downvotes,
    score,
    status: consensus.nextStatus,
    activityPatched,
  });
}
