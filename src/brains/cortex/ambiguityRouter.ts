import { z } from 'zod';
import { createInitialCapsuleState } from '../capsules/naturalSelection';
import type { CapsuleStore } from '../capsules/capsuleStore';
import { callBrainAiGateway, type BrainAiTransport } from '../gateway/brainAiGateway';

export const MissionGraphSchema = z.object({
  maxKm: z.number().min(1).max(300).optional(),
  maxSlopePct: z.number().min(1).max(45).optional(),
  budgetMaxEur: z.number().min(0).max(50000).optional(),
  durationDays: z.number().int().min(1).max(365).optional(),
  fatigueMode: z.enum(['recup', 'normal', 'defi']).optional(),
  tags: z.array(z.string().min(1).max(40)).max(12).default([]),
  clarificationQuestion: z.string().max(160).optional(),
});

export type MissionGraph = z.infer<typeof MissionGraphSchema>;

export interface RouteIntentResult {
  scopeKey: string;
  tierUsed: 'tier0_capsule' | 'tier1_deterministic' | 'tier2_zdr_compiled';
  missionGraph: MissionGraph;
  capsuleId: string | null;
}

function normalizeTextForScope(rawText: string): string {
  return rawText
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function fnv1aHex(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function deterministicParseIntent(normalized: string): { graph: MissionGraph; isAmbiguous: boolean } {
  const tags: string[] = [];
  const budgetMatch = normalized.match(/(\d{1,5})\s*(?:eur|euros?)/);
  const daysMatch = normalized.match(/(\d{1,3})\s*(?:j|jours?)/);

  if (/\bneige\b/.test(normalized)) tags.push('neige');
  if (/\bfeu de bois|cheminee|refuge\b/.test(normalized)) tags.push('cheminee');
  if (/\bbivouac|tente|etoiles\b/.test(normalized)) tags.push('bivouac');
  if (/\bcalme|loin de la foule|sauvage\b/.test(normalized)) tags.push('calme');
  if (/\bchien\b/.test(normalized)) tags.push('chien');

  const fatigueMode = /\brince|fatigue|crame|cool|doux\b/.test(normalized)
    ? 'recup'
    : /\bdefi|intense|ultra\b/.test(normalized)
      ? 'defi'
      : 'normal';

  const isAmbiguous =
    normalized.split(' ').length >= 8 &&
    (/\bboite|vieux|surprise|coin du feu|rince|pas trop\b/.test(normalized) || tags.length >= 2);

  return {
    isAmbiguous,
    graph: {
      budgetMaxEur: budgetMatch ? Number(budgetMatch[1]) : undefined,
      durationDays: daysMatch ? Number(daysMatch[1]) : undefined,
      fatigueMode,
      tags,
    },
  };
}

/**
 * Routeur frugal Système 1 / Système 2 avec Auto-Cristallisation Système 0 :
 * 1. Cherche d'abord la capsule existante en Marche 0 (0 ms, 0 token).
 * 2. Sinon, si la demande est simple -> parseur déterministe Marche 1 (0 token).
 * 3. Si la demande est floue/atypique -> 1 seul appel ZDR (`glm-5.3-flash`, JAMAIS Muse Spark
 *    car texte libre utilisateur) puis compilation en capsule générique `probation`.
 */
export async function routeIntentFrugal(params: {
  rawText: string;
  capsuleStore: CapsuleStore;
  aiTransport?: BrainAiTransport;
  stravaTainted?: boolean;
}): Promise<RouteIntentResult> {
  const normalized = normalizeTextForScope(params.rawText);
  const scopeKey = `intent:${fnv1aHex(normalized)}`;

  // Marche 0 : Hit capsule Système 0 -> 0 ms, 0 appel LLM
  const cached = params.capsuleStore.getByScopeKey(scopeKey);
  if (cached) {
    const parsedCached = MissionGraphSchema.safeParse(cached.compiledPayload);
    if (parsedCached.success) {
      params.capsuleStore.recordHit(scopeKey, 450);
      return {
        scopeKey,
        tierUsed: 'tier0_capsule',
        missionGraph: parsedCached.data,
        capsuleId: cached.id,
      };
    }
  }

  const { graph: detGraph, isAmbiguous } = deterministicParseIntent(normalized);

  // Marche 1 : Demande claire -> 0 appel IA
  if (!isAmbiguous || !params.aiTransport) {
    return {
      scopeKey,
      tierUsed: 'tier1_deterministic',
      missionGraph: detGraph,
      capsuleId: null,
    };
  }

  // Marche 2 ZDR : Texte libre flou -> glm-5.3-flash (zdr: true) puis auto-cristallisation
  const aiRes = await callBrainAiGateway(
    {
      dataClass: 'personal',
      stravaTainted: params.stravaTainted,
      system:
        'Convertis cette demande outdoor en MissionGraph JSON strict sans aucune donnée personnelle (maxKm, maxSlopePct, budgetMaxEur, durationDays, fatigueMode, tags).',
      prompt: params.rawText.slice(0, 600),
      maxTokens: 320,
      json: true,
    },
    params.aiTransport
  );

  if (aiRes.ok && aiRes.content) {
    try {
      const jsonParsed = JSON.parse(aiRes.content);
      const validated = MissionGraphSchema.safeParse(jsonParsed);
      if (validated.success) {
        const capsule = createInitialCapsuleState({
          id: `cap_${scopeKey}`,
          agentId: 'cortex-ambiguity-router',
          capsuleKind: 'intent_pattern',
          scopeKey,
          compiledPayload: validated.data as unknown as Record<string, unknown>,
          sourceModel: aiRes.modelUsed ?? 'glm-5.3-flash',
        });
        params.capsuleStore.upsert(capsule);
        return {
          scopeKey,
          tierUsed: 'tier2_zdr_compiled',
          missionGraph: validated.data,
          capsuleId: capsule.id,
        };
      }
    } catch {
      // JSON invalide -> repli déterministe propre
    }
  }

  return {
    scopeKey,
    tierUsed: 'tier1_deterministic',
    missionGraph: detGraph,
    capsuleId: null,
  };
}
