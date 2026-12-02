import { NextRequest, NextResponse } from 'next/server';
import { sharedCapsuleStore } from '@/brains/capsules/capsuleStore';
import { runNightlyCortexSleep } from '@/brains/cortex/nightlySleep';
import { runNightlySleepDb } from '@/brains/server/cortexSupabaseStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthorizedCron(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return process.env.NODE_ENV !== 'production';
  const auth = req.headers.get('authorization');
  return auth === `Bearer ${secret}`;
}

/**
 * Tâche quotidienne 100 % déterministe (« Sommeil du Cortex », 0 appel LLM, 0 €).
 * Promeut les capsules vérifiées, déprécie celles contredites par le terrain,
 * et purge les capsules probation orphelines > 30 jours.
 */
export async function POST(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  const report = runNightlyCortexSleep(sharedCapsuleStore);
  const dbReport = await runNightlySleepDb();
  return NextResponse.json({ ok: true, report, dbReport });
}
