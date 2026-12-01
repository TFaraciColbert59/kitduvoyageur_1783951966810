import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  DISCOVERY_ACTIVITY_COLUMNS,
  DISCOVERY_REVISION_COLUMNS,
  loadAuthorsMap,
  mapActivityRow,
  mapRevisionRow,
  type DiscoveryActivityRow,
  type DiscoveryRevisionRow,
} from '@/features/discovery-activities/serverMapper';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.length < 10) {
    return NextResponse.json({ error: 'Identifiant invalide.' }, { status: 400 });
  }

  const supabase = await createClient();
  const [{ data: row, error }, { data: revRows }, { data: authData }] = await Promise.all([
    supabase.from('discovery_activities').select(DISCOVERY_ACTIVITY_COLUMNS).eq('id', id).maybeSingle(),
    supabase
      .from('discovery_activity_revisions')
      .select(DISCOVERY_REVISION_COLUMNS)
      .eq('activity_id', id)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase.auth.getUser(),
  ]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!row) {
    return NextResponse.json({ error: 'Activité introuvable.' }, { status: 404 });
  }

  const activityRow = row as DiscoveryActivityRow;
  const revisionsList = (revRows ?? []) as DiscoveryRevisionRow[];
  const userId = authData.user?.id ?? null;

  const [authorsMap, actVoteRes, revVotesRes] = await Promise.all([
    loadAuthorsMap(supabase, [
      activityRow.created_by,
      activityRow.last_edited_by,
      ...revisionsList.map((r) => r.author_id),
    ]),
    userId
      ? supabase
          .from('discovery_activity_votes')
          .select('vote')
          .eq('activity_id', id)
          .eq('user_id', userId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    userId && revisionsList.length > 0
      ? supabase
          .from('discovery_activity_revision_votes')
          .select('revision_id, vote')
          .eq('user_id', userId)
          .in(
            'revision_id',
            revisionsList.map((r) => r.id)
          )
      : Promise.resolve({ data: [] }),
  ]);

  const revVoteMap = new Map<string, -1 | 0 | 1>();
  for (const rv of (revVotesRes.data ?? []) as Array<{ revision_id: string; vote: number }>) {
    revVoteMap.set(rv.revision_id, rv.vote === 1 ? 1 : rv.vote === -1 ? -1 : 0);
  }

  const rawActVote = (actVoteRes.data as { vote?: number } | null)?.vote ?? 0;
  const userVote: -1 | 0 | 1 = rawActVote === 1 ? 1 : rawActVote === -1 ? -1 : 0;

  const mappedRevisions = revisionsList.map((r) =>
    mapRevisionRow(
      r,
      r.author_id ? authorsMap.get(r.author_id)?.fullName ?? 'Explorateur LKDV' : 'Communauté LKDV',
      revVoteMap.get(r.id) ?? 0
    )
  );

  const activity = mapActivityRow(
    activityRow,
    activityRow.created_by ? authorsMap.get(activityRow.created_by) ?? null : null,
    userVote,
    mappedRevisions
  );

  return NextResponse.json(
    { activity },
    {
      headers: {
        'Cache-Control': userId
          ? 'private, no-store'
          : 'public, s-maxage=20, stale-while-revalidate=90',
      },
    }
  );
}
