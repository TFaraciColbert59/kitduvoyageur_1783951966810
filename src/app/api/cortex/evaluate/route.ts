import { after, NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { buildExplorerTwinV1, evaluateCortex, routeIntentFrugal, sharedCapsuleStore } from '@/brains';
import type { BrainAiTransport } from '@/brains/gateway/brainAiGateway';
import {
  getAuthenticatedCortexUserId,
  loadOrBuildExplorerTwinDb,
  persistProactiveProposalsDb,
} from '@/brains/server/cortexSupabaseStore';
import { FIELD_REFERENCE_TOPICS, getFieldReferences } from '@/brains/cortex/fieldReferences';
import { askAI } from '@/lib/ai/askAI';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EvaluateBodySchema = z.object({
  trigger: z
    .enum([
      'trip_plan',
      'trip_check',
      'live_gps',
      'outing_completed',
      'gear_check',
      'feed_rank',
      'story_draft',
      'moderation_check',
      'xp_evaluate',
      'admin_audit',
      'fuzzy_intent',
    ])
    .default('trip_check'),
  surface: z
    .enum(['hub', 'explorer', 'compas', 'club', 'carnet', 'kit_studio', 'communaute', 'admin'])
    .default('hub'),
  rawIntentText: z.string().max(600).optional(),
  level: z.enum(['debut', 'regulier', 'aguerri']).default('regulier'),
  basePackKg: z.number().min(0).max(40).default(7.5),
  sleepingBagComfortC: z.number().min(-40).max(25).nullable().default(5),
  typicalDailyBudgetEur: z.number().min(0).max(2000).default(40),
  fieldReferenceTopics: z.array(z.enum(FIELD_REFERENCE_TOPICS)).max(FIELD_REFERENCE_TOPICS.length).optional(),
  context: z.record(z.string(), z.unknown()).default({}),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = EvaluateBodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Payload Cortex invalide', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const authUserId = await getAuthenticatedCortexUserId();
    const twinFallback = {
      level: data.level,
      archetype: 'polyvalent' as const,
      gearSummary: {
        basePackKg: data.basePackKg,
        sleepingBagComfortC: data.sleepingBagComfortC,
        criticalWearAlerts: 0,
      },
      wishes: [] as string[],
      clubs: [] as string[],
      pokedexKingdoms: [] as string[],
      typicalDailyBudgetEur: data.typicalDailyBudgetEur,
    };

    const { twin, source: twinSource } = authUserId
      ? await loadOrBuildExplorerTwinDb(authUserId, twinFallback)
      : {
          twin: buildExplorerTwinV1({ ...twinFallback, userId: 'anonymous', sessions: [] }),
          source: 'fallback' as const,
        };

    const zdrTransport: BrainAiTransport | undefined = authUserId
      ? async (aiReq) => {
          const res = await askAI({
            feature: 'cortex-fuzzy-intent',
            tier: 'fast',
            system: aiReq.system,
            prompt: aiReq.prompt,
            maxTokens: aiReq.maxTokens,
            userId: authUserId,
            json: aiReq.json,
            signal: AbortSignal.timeout(5_000),
          });
          if (res.degraded || res.provider === 'fallback' || !res.text) {
            throw new Error('zdr_unavailable');
          }
          return res.text;
        }
      : undefined;

    const intent = data.rawIntentText
      ? await routeIntentFrugal({
          rawText: data.rawIntentText,
          capsuleStore: sharedCapsuleStore,
          aiTransport: zdrTransport,
        })
      : null;

    const result = evaluateCortex({
      trigger: data.trigger,
      surface: data.surface,
      twin,
      context: {
        ...data.context,
        ...(intent ? { missionGraph: intent.missionGraph } : {}),
      },
    });

    if (authUserId && result.proposals.length > 0) {
      after(async () => {
        await persistProactiveProposalsDb(authUserId, result.proposals);
      });
    }

    return NextResponse.json({
      ok: true,
      twinSource,
      elapsedMs: result.blackboard.elapsedMs,
      passesExecuted: result.blackboard.passesExecuted,
      intentTierUsed: intent?.tierUsed ?? 'tier1_deterministic',
      abstainRecommended: result.verdict.abstainRecommended,
      proposals: result.proposals,
      ...(data.fieldReferenceTopics ? {
        fieldReferences: getFieldReferences(data.trigger, data.surface, data.fieldReferenceTopics),
      } : {}),
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Erreur interne Cortex' }, { status: 500 });
  }
}
