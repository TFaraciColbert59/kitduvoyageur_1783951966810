import { NextRequest, NextResponse } from 'next/server';
import { sharedCapsuleStore } from '@/brains/capsules/capsuleStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthorizedCron(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return process.env.NODE_ENV !== 'production';
  return req.headers.get('authorization') === `Bearer ${secret}`;
}

/**
 * Route MANUELLE / FLAGGÉE de distillation contrastive des capsules publiques dépréciées.
 * Déclarée dans `MANUAL_ONLY_CRON_ROUTES` : n'exécute aucun appel LLM sans
 * `CORTEX_AUTO_DISTILL_ENABLED=true`.
 */
export async function POST(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  const enabled = process.env.CORTEX_AUTO_DISTILL_ENABLED === 'true';
  const deprecated = sharedCapsuleStore
    .listAll()
    .filter((c) => c.trustTier === 'deprecated')
    .map((c) => ({ id: c.id, scopeKey: c.scopeKey, agentId: c.agentId }));

  if (!enabled) {
    return NextResponse.json({
      ok: true,
      mode: 'dry_run_disabled',
      deprecatedCandidates: deprecated.length,
    });
  }

  return NextResponse.json({
    ok: true,
    mode: 'queued',
    deprecatedCandidates: deprecated.length,
    keys: deprecated.slice(0, 20),
  });
}
