import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { translateReplanRequest } from '@/features/compas/v6/brain/copilotSkills';
import type { CompasV6Plan } from '@/features/compas/v6/types';

export const runtime = 'nodejs';

const replanRequestSchema = z.object({
  instruction: z.string().min(3).max(400),
  plan: z.object({
    destination: z.string(),
    durationDays: z.number().int().min(1),
    partySize: z.number().int().min(1),
    totalBudgetEur: z.number(),
    budgetPerPersonEur: z.number(),
    pace: z.enum(['tranquille', 'normal', 'soutenu']),
    nights: z.enum(['bivouac', 'refuge', 'hebergement', 'mixte']),
    days: z.array(z.record(z.string(), z.unknown())),
  }),
});

/**
 * POST /api/compas/replan
 * Traduit une demande en 1 phrase (« J3 trop dur », « baisse le budget de 150 € »)
 * en patch de contraintes déterministe et met à jour le plan immédiatement.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 });
  }

  const parsed = replanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Requête de ré-planification invalide.' }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  }

  const { instruction, plan } = parsed.data;
  const { patch, usedAi } = await translateReplanRequest({
    instruction,
    destination: plan.destination,
    durationDays: plan.durationDays,
    budgetEur: plan.totalBudgetEur,
    userId: user.id,
  });

  // Application déterministe du patch sur les étapes, le rythme, les nuitées et le budget
  const fullPlan = (body as { plan: CompasV6Plan }).plan;
  const factor = patch.scaleEffortFactor ?? 1;
  const updatedDays = fullPlan.days.map((d) => {
    const applies = patch.targetDay == null || d.day === patch.targetDay;
    if (!applies) return d;
    return {
      ...d,
      distanceKm:
        d.distanceKm != null
          ? Number(Math.max(1.5, d.distanceKm * factor).toFixed(1))
          : d.distanceKm,
      elevationGainM:
        d.elevationGainM != null ? Math.round(d.elevationGainM * factor) : d.elevationGainM,
      stayKind:
        patch.nightsOverride && patch.nightsOverride !== 'mixte'
          ? patch.nightsOverride
          : d.stayKind,
      notes: patch.addNote
        ? `${d.notes ? `${d.notes} · ` : ''}Ajusté : ${patch.addNote}`
        : d.notes,
    };
  });

  const nextTotalBudget = Math.max(
    50,
    Math.round(fullPlan.totalBudgetEur + (patch.budgetDeltaEur ?? 0))
  );
  const nextPerPerson = Math.round(nextTotalBudget / Math.max(1, fullPlan.partySize));

  const updatedPlan: CompasV6Plan = {
    ...fullPlan,
    pace: patch.paceOverride ?? fullPlan.pace,
    nights: patch.nightsOverride ?? fullPlan.nights,
    totalBudgetEur: nextTotalBudget,
    budgetPerPersonEur: nextPerPerson,
    days: updatedDays,
  };

  return NextResponse.json({
    ok: true,
    usedAi,
    patch,
    updatedPlan,
  });
}
