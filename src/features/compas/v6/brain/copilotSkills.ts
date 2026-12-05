import 'server-only';

import { z } from 'zod';
import { askAI } from '@/lib/ai/askAI';
import {
  OPENCODE_GO_ZDR_MODEL,
  opencodeGoProvider,
  sanitizePromptForContributor,
} from '@/lib/ai/providers/opencodeGo';
import type {
  CopilotBriefing,
  ReplanConstraintPatch,
  VerifiedMultiDayPlan,
} from './types';

const fullGuideSchema = z.object({
  summary: z.string().min(10).max(500),
  dailyNotes: z.array(z.string().min(5).max(240)).max(21),
  localTraps: z.array(z.string().min(5).max(180)).max(4).optional(),
  curatedGems: z
    .array(
      z.object({
        day: z.number().int().min(1).max(30),
        name: z.string().min(2).max(100),
        why: z.string().min(5).max(160),
      })
    )
    .max(5)
    .optional(),
  gearTip: z.string().min(5).max(200).nullable().optional(),
});

const replanPatchSchema = z.object({
  targetDay: z.number().int().min(1).max(30).nullable().optional(),
  scaleEffortFactor: z.number().min(0.45).max(1.35).nullable().optional(),
  budgetDeltaEur: z.number().min(-2000).max(2000).nullable().optional(),
  nightsOverride: z.enum(['bivouac', 'refuge', 'hebergement', 'mixte']).nullable().optional(),
  paceOverride: z.enum(['tranquille', 'normal', 'soutenu']).nullable().optional(),
  addNote: z.string().max(180).nullable().optional(),
  explanation: z.string().min(5).max(240),
});

const COPILOT_GUIDE_SYSTEM = [
  'Tu es le copilote terrain Compas de Le Kit du Voyageur (LKDV) : guide expérimenté, concret, direct.',
  'RÈGLES STRICTES :',
  '- Ne modifie jamais distances, dénivelés, coordonnées, budgets ni vetos calculés par le cœur déterministe.',
  '- Pour curatedGems, choisis UNIQUEMENT parmi les POIs fournis dans verifiedPois (ne jamais inventer un lieu).',
  '- Donne jusqu à 3 pièges locaux concrets (localTraps : jours de fermeture, espèces, eau, météo locale).',
  '- Réponds uniquement en JSON valide : { "summary", "dailyNotes", "localTraps", "curatedGems", "gearTip" }.',
].join('\n');

const REPLAN_SYSTEM = [
  'Tu es le traducteur de contraintes Compas LKDV.',
  'Convertis la demande libre du voyageur en un JSON strict de patch de contraintes sans inventer de lieu :',
  '{ "targetDay": number|null, "scaleEffortFactor": 0.45..1.35|null, "budgetDeltaEur": number|null, "nightsOverride": "bivouac"|"refuge"|"hebergement"|"mixte"|null, "paceOverride": "tranquille"|"normal"|"soutenu"|null, "addNote": string|null, "explanation": string }.',
].join('\n');

/**
 * Construit un fallback déterministe 0 € riche (pièges locaux + pépites sur vrais POIs)
 * quand la clé OpenCode Go est absente ou en erreur.
 */
function buildDeterministicEnrichedBriefing(params: {
  plan: VerifiedMultiDayPlan;
  verifiedPois: Array<{ day: number; name: string; kind: string }>;
  wornGearLabels: string[];
}): CopilotBriefing {
  const curatedGems = params.verifiedPois.slice(0, 3).map((p) => ({
    day: p.day,
    name: p.name,
    why:
      p.kind === 'water'
        ? 'Point d’eau cartographié ; disponibilité à confirmer'
        : p.kind === 'shelter'
          ? 'Abri / refuge cartographié ; accès et ouverture à confirmer'
          : 'Point d’intérêt géolocalisé sur l’étape',
  }));
  const gearTip =
    params.wornGearLabels.length > 0
      ? `Vérifie avant départ : ${params.wornGearLabels.slice(0, 2).join(', ')} signalé(s) usé(s) dans Kit Studio.`
      : null;

  return {
    ...params.plan.copilotBriefing,
    curatedGems: curatedGems.length > 0 ? curatedGems : undefined,
    gearTip,
  };
}

/**
 * Appel unique « Guide Complet » (1 appel JSON < 780 tokens -> coût ~0,0003 €) :
 * résumé arbitrages + notes jour par jour + pièges locaux + curateur de pépites sur vrais POIs + conseil sac.
 * Utilise strictement `dataClass: 'personal'` (`glm-5.3-flash`, ZDR).
 */
export async function enrichPlanWithCopilot(params: {
  plan: VerifiedMultiDayPlan;
  destination: string;
  countryCode?: string | null;
  userId?: string;
  hasSensitiveHealthData?: boolean;
  verifiedPois?: Array<{ day: number; name: string; kind: string }>;
  wornGearLabels?: string[];
}): Promise<CopilotBriefing> {
  const {
    plan,
    destination,
    countryCode = null,
    userId,
    hasSensitiveHealthData = false,
    verifiedPois = [],
    wornGearLabels = [],
  } = params;

  const deterministicFallback = buildDeterministicEnrichedBriefing({
    plan,
    verifiedPois,
    wornGearLabels,
  });

  if (
    hasSensitiveHealthData ||
    plan.abstained ||
    !plan.invariants.hardPassed ||
    plan.days.length === 0 ||
    !opencodeGoProvider.isAvailable()
  ) {
    return deterministicFallback;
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
    countryCode,
    daysCount: plan.days.length,
    tradeoffs: plan.tradeoffs.slice(0, 4),
    wornGear: wornGearLabels.slice(0, 3),
    verifiedPois: verifiedPois.slice(0, 12),
    days: compactDays,
  });

  try {
    const res = await askAI({
      feature: 'compas-autofill',
      tier: 'fast',
      dataClass: 'personal',
      system: COPILOT_GUIDE_SYSTEM,
      prompt: sanitizePromptForContributor(rawPrompt),
      maxTokens: 780,
      userId,
      json: true,
      signal: AbortSignal.timeout(6_500),
    });

    if (res.degraded || res.provider === 'fallback' || res.provider === 'noop') {
      return deterministicFallback;
    }

    const parsedJson = JSON.parse(res.text);
    const validated = fullGuideSchema.safeParse(parsedJson);
    if (!validated.success) {
      return deterministicFallback;
    }

    // Garde anti-hallucination : ne garder que les pépites dont le nom existe dans verifiedPois
    const allowedPoiNames = new Set(verifiedPois.map((p) => p.name.toLowerCase()));
    const safeGems = (validated.data.curatedGems ?? []).filter((g) =>
      allowedPoiNames.has(g.name.toLowerCase())
    );

    return {
      mode: res.provider === 'opencode-go' ? 'opencode_go' : 'deterministic_fallback',
      model: res.model || OPENCODE_GO_ZDR_MODEL,
      summary: validated.data.summary,
      dailyNotes:
        validated.data.dailyNotes.length === plan.days.length
          ? validated.data.dailyNotes
          : plan.copilotBriefing.dailyNotes,
      localTraps: validated.data.localTraps,
      curatedGems: safeGems.length > 0 ? safeGems : deterministicFallback.curatedGems,
      gearTip: validated.data.gearTip ?? deterministicFallback.gearTip,
      sanitizedForContributor: true,
    };
  } catch {
    return deterministicFallback;
  }
}

/**
 * Encyclopédie publique cachée 30 jours (`dataClass: 'public'` -> `muse-spark-1.3-contributor`).
 * Zéro donnée personnelle envoyée ; coût marginal ≈ 0 € dès le 2e utilisateur.
 */
export async function fetchPublicLocalTraps(
  destination: string,
  countryCode?: string | null
): Promise<string[]> {
  if (!opencodeGoProvider.isAvailable()) return [];
  try {
    const res = await askAI({
      feature: 'compas-autofill',
      tier: 'fast',
      dataClass: 'public',
      cacheTtlSeconds: 30 * 86_400,
      system:
        'Donne 3 conseils pratiques et pièges locaux concrets pour un voyageur (fermetures, paiements, transports, eau). JSON strict : { "traps": ["...", "...", "..."] }.',
      prompt: JSON.stringify({ destination, countryCode: countryCode ?? null }),
      maxTokens: 280,
      json: true,
      signal: AbortSignal.timeout(4_500),
    });
    if (res.degraded) return [];
    const parsed = z
      .object({ traps: z.array(z.string().min(5).max(180)).max(4) })
      .safeParse(JSON.parse(res.text));
    return parsed.success ? parsed.data.traps : [];
  } catch {
    return [];
  }
}

/**
 * Parseur déterministe 0 € pour le Copilot Replan (repli garanti sans clé IA).
 */
export function parseReplanRulesDeterministic(instruction: string): ReplanConstraintPatch {
  const q = instruction
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const dayMatch = q.match(/\b(?:j|jour)\s*(\d{1,2})\b/);
  const targetDay = dayMatch ? Number(dayMatch[1]) : null;

  let scaleEffortFactor: number | null = null;
  if (/\b(trop dur|allege|alleger|plus cool|plus doux|tranquille|coupe|raccourci|repos|moins long)\b/.test(q)) {
    scaleEffortFactor = 0.72;
  } else if (/\b(plus dur|plus long|sportif|intensif|soutenu|allonge)\b/.test(q)) {
    scaleEffortFactor = 1.2;
  }

  let budgetDeltaEur: number | null = null;
  const budgetMatch = q.match(/(?:baisse|reduis|moins|economise)[^0-9]{0,20}(\d{2,4})\s*(?:€|eur)?/);
  if (budgetMatch) {
    budgetDeltaEur = -Math.abs(Number(budgetMatch[1]));
  } else if (/\b(moins cher|budget serre|economique|auberge)\b/.test(q)) {
    budgetDeltaEur = -150;
  }

  let nightsOverride: ReplanConstraintPatch['nightsOverride'] = null;
  if (/\b(bivouac|tente)\b/.test(q)) nightsOverride = 'bivouac';
  else if (/\b(refuge|gite)\b/.test(q)) nightsOverride = 'refuge';
  else if (/\b(hotel|confort|auberge)\b/.test(q)) nightsOverride = 'hebergement';

  const paceOverride: ReplanConstraintPatch['paceOverride'] =
    scaleEffortFactor != null && scaleEffortFactor < 1
      ? 'tranquille'
      : scaleEffortFactor != null && scaleEffortFactor > 1
        ? 'soutenu'
        : null;

  const parts: string[] = [];
  if (scaleEffortFactor != null) {
    parts.push(
      targetDay
        ? `Jour ${targetDay} ajusté (${Math.round(scaleEffortFactor * 100)} % de charge)`
        : `Charge globale ajustée (${Math.round(scaleEffortFactor * 100)} %)`
    );
  }
  if (budgetDeltaEur != null) parts.push(`Budget ajusté (${budgetDeltaEur} €)`);
  if (nightsOverride) parts.push(`Nuitées basculées en ${nightsOverride}`);

  return {
    targetDay,
    scaleEffortFactor,
    budgetDeltaEur,
    nightsOverride,
    paceOverride,
    addNote: instruction.trim().slice(0, 140),
    explanation:
      parts.length > 0
        ? parts.join(' · ')
        : 'Consigne enregistrée et appliquée sur le plan.',
  };
}

/**
 * Copilot Replan en 1 phrase : utilise `glm-5.3-flash` (ZDR) si disponible,
 * sinon repli instantané sur `parseReplanRulesDeterministic` (0 €).
 */
export async function translateReplanRequest(params: {
  instruction: string;
  destination: string;
  durationDays: number;
  budgetEur: number;
  userId?: string;
}): Promise<{ patch: ReplanConstraintPatch; usedAi: boolean }> {
  const fallback = parseReplanRulesDeterministic(params.instruction);

  if (!opencodeGoProvider.isAvailable()) {
    return { patch: fallback, usedAi: false };
  }

  try {
    const res = await askAI({
      feature: 'compas-intent',
      tier: 'fast',
      dataClass: 'personal',
      system: REPLAN_SYSTEM,
      prompt: sanitizePromptForContributor(
        JSON.stringify({
          instruction: params.instruction,
          destination: params.destination,
          durationDays: params.durationDays,
          budgetEur: params.budgetEur,
        })
      ),
      maxTokens: 220,
      userId: params.userId,
      json: true,
      signal: AbortSignal.timeout(4_500),
    });

    if (res.degraded || res.provider === 'fallback' || res.provider === 'noop') {
      return { patch: fallback, usedAi: false };
    }
    const parsed = replanPatchSchema.safeParse(JSON.parse(res.text));
    if (!parsed.success) return { patch: fallback, usedAi: false };
    return { patch: parsed.data, usedAi: true };
  } catch {
    return { patch: fallback, usedAi: false };
  }
}
