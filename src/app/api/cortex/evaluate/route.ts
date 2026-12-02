import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { buildExplorerTwinV1, evaluateCortex, routeIntentFrugal, sharedCapsuleStore } from '@/brains';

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
    const twin = buildExplorerTwinV1({
      userId: 'anonymous',
      level: data.level,
      archetype: 'polyvalent',
      sessions: [],
      gearSummary: {
        basePackKg: data.basePackKg,
        sleepingBagComfortC: data.sleepingBagComfortC,
        criticalWearAlerts: 0,
      },
      wishes: [],
      clubs: [],
      pokedexKingdoms: [],
      typicalDailyBudgetEur: data.typicalDailyBudgetEur,
    });

    const intent = data.rawIntentText
      ? await routeIntentFrugal({
          rawText: data.rawIntentText,
          capsuleStore: sharedCapsuleStore,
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

    return NextResponse.json({
      ok: true,
      elapsedMs: result.blackboard.elapsedMs,
      passesExecuted: result.blackboard.passesExecuted,
      intentTierUsed: intent?.tierUsed ?? 'tier1_deterministic',
      abstainRecommended: result.verdict.abstainRecommended,
      proposals: result.proposals,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Erreur interne Cortex' }, { status: 500 });
  }
}
