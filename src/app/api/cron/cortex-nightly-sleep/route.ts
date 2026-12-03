import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { sharedCapsuleStore } from '@/brains/capsules/capsuleStore';
import { runNightlyCortexSleep } from '@/brains/cortex/nightlySleep';
import { runNightlySleepDb } from '@/brains/server/cortexSupabaseStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function isAuthorizedCronOrAdmin(req: NextRequest): Promise<boolean> {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret && process.env.NODE_ENV !== 'production') return true;
  if (secret && req.headers.get('authorization') === `Bearer ${secret}`) return true;

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;
    const { data: isAdmin } = await supabase.rpc('is_admin');
    return Boolean(isAdmin);
  } catch {
    return false;
  }
}

/**
 * Tâche quotidienne 100 % déterministe (« Sommeil du Cortex », 0 appel LLM, 0 €).
 * Promeut les capsules vérifiées, déprécie celles contredites par le terrain,
 * purge les capsules probation orphelines > 30 jours et les cellules géo expirées.
 */
export async function POST(req: NextRequest) {
  if (!(await isAuthorizedCronOrAdmin(req))) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  const report = runNightlyCortexSleep(sharedCapsuleStore);
  const dbReport = await runNightlySleepDb();
  return NextResponse.json({ ok: true, report, dbReport });
}
