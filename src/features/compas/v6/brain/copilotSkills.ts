import 'server-only';

import { z } from 'zod';
import { askAI } from '@/lib/ai/askAI';
import {
  OPENCODE_GO_DEFAULT_MODEL,
  opencodeGoProvider,
  sanitizePromptForContributor,
} from '@/lib/ai/providers/opencodeGo';
import type { CopilotBriefing, VerifiedMultiDayPlan } from './types';

const briefingSchema = z.object({
  summary: z.string().min(10).max(500),
  dailyNotes: z.array(z.string().min(5).max(220)).max(21),
});

const COPILOT_SYSTEM_PROMPT = [
  'Tu es le copilote terrain Compas de Le Kit du Voyageur (LKDV) : guide de haute montagne lucide, concis et pragmatique.',
  'RÈGLES STRICTES :',
  '- Tu ne modifies jamais les distances, dénivelés, coordonnées, budgets ni vetos de sécurité calculés par le cœur déterministe.',
  '- Tu expliques clairement les arbitrages réels (fatigue, météo, sac, porte-à-porte, Plan B) en français direct.',
  '- Réponds uniquement en JSON valide : { "summary": "...", "dailyNotes": ["J1 ...", ...] }.',
].join('\n');

/**
 * Enrichit un plan déjà certifié par le cœur déterministe 0 € avec le copilote OpenCode Go.
 * Repli gracieux 100 % déterministe si `OPENCODE_GO_API_KEY` est absente, si quota épuisé,
 * ou si la garde RGPD Art. 9 bloque l'envoi de données santé sensibles.
 */
export async function enrichPlanWithCopilot(params: {
  plan: VerifiedMultiDayPlan;
  destination: string;
  userId?: string;
  hasSensitiveHealthData?: boolean;
}): Promise<CopilotBriefing> {
  const { plan, destination, userId, hasSensitiveHealthData = false } = params;

  // Garde RGPD Art. 9 + abstention + absence de clé -> repli déterministe 0 €
  if (
    hasSensitiveHealthData ||
    plan.abstained ||
    plan.days.length === 0 ||
    !opencodeGoProvider.isAvailable()
  ) {
    return plan.copilotBriefing;
  }

  const compactDays = plan.days.map((d) => ({
    day: d.day,
    title: d.title,
    km: d.distanceKm,
    dplus: d.elevationGainM,
    packKg: d.state.packWeightKg,
    waterL: d.state.hydrationLiters,
    stay: d.stayKind,
    planB: d.state.planB.label,
  }));

  const rawPrompt = JSON.stringify({
    destination,
    daysCount: plan.days.length,
    tradeoffs: plan.tradeoffs.slice(0, 4),
    days: compactDays,
  });

  try {
    const res = await askAI({
      feature: 'compas-autofill',
      tier: 'fast',
      dataClass: 'personal',
      system: COPILOT_SYSTEM_PROMPT,
      prompt: sanitizePromptForContributor(rawPrompt),
      maxTokens: 700,
      userId,
      json: true,
      signal: AbortSignal.timeout(6_000),
    });

    if (
      res.degraded ||
      res.provider === 'fallback' ||
      res.provider === 'noop'
    ) {
      return plan.copilotBriefing;
    }

    const parsedJson = JSON.parse(res.text);
    const validated = briefingSchema.safeParse(parsedJson);
    if (!validated.success) {
      return plan.copilotBriefing;
    }

    return {
      mode: res.provider === 'opencode-go' ? 'opencode_go' : 'deterministic_fallback',
      model: res.model || OPENCODE_GO_DEFAULT_MODEL,
      summary: validated.data.summary,
      dailyNotes:
        validated.data.dailyNotes.length === plan.days.length
          ? validated.data.dailyNotes
          : plan.copilotBriefing.dailyNotes,
      sanitizedForContributor: true,
    };
  } catch {
    return plan.copilotBriefing;
  }
}
