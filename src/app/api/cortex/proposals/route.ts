import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { sharedCapsuleStore } from '@/brains/capsules/capsuleStore';
import { resolveProposalDecision, type ProactiveProposal } from '@/brains/proposals/proposalEngine';
import {
  getAuthenticatedCortexUserId,
  listPendingProposalsDb,
  resolveProposalDecisionDb,
} from '@/brains/server/cortexSupabaseStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authUserId = await getAuthenticatedCortexUserId();
    if (!authUserId) {
      return NextResponse.json({ ok: true, proposals: [], authenticated: false });
    }
    const surface = req.nextUrl.searchParams.get('surface') ?? undefined;
    const proposals = await listPendingProposalsDb(authUserId, surface);
    return NextResponse.json({ ok: true, proposals, authenticated: true });
  } catch {
    return NextResponse.json({ ok: false, proposals: [] }, { status: 500 });
  }
}

const ProposalDecisionSchema = z.object({
  proposalId: z.string().min(1),
  userId: z.string().min(1).default('anonymous'),
  decision: z.enum(['applied', 'ignored']),
  capsuleScopeKey: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = ProposalDecisionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Décision invalide' }, { status: 400 });
    }

    const stubProposal: ProactiveProposal = {
      id: parsed.data.proposalId,
      userId: parsed.data.userId,
      surface: 'hub',
      targetEntityType: 'trip',
      targetEntityId: null,
      agentIds: [],
      priority: 'high_value',
      headline: '',
      impactSummary: '',
      actionPatch: {},
      capsuleId: null,
      status: 'pending',
      createdAtIso: new Date().toISOString(),
      resolvedAtIso: null,
      expiresAtIso: new Date(Date.now() + 3_600_000).toISOString(),
    };

    const resolved = resolveProposalDecision({
      proposal: stubProposal,
      decision: parsed.data.decision,
      capsuleStore: sharedCapsuleStore,
      capsuleScopeKey: parsed.data.capsuleScopeKey,
    });

    const authUserId = await getAuthenticatedCortexUserId();
    const dbRes = authUserId
      ? await resolveProposalDecisionDb({
          userId: authUserId,
          proposalId: parsed.data.proposalId,
          decision: parsed.data.decision,
          capsuleScopeKey: parsed.data.capsuleScopeKey,
        })
      : { persisted: false, capsuleUpdated: false };

    return NextResponse.json({
      ok: true,
      status: resolved.proposal.status,
      capsuleUpdated: resolved.capsuleUpdated || dbRes.capsuleUpdated,
      persistedInDb: dbRes.persisted,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Erreur enregistrement décision' }, { status: 500 });
  }
}
