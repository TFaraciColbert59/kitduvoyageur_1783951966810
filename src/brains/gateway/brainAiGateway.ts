/**
 * Passerelle IA stricte du Cortex (`brainAiGateway`).
 *
 * Garanties dures non négociables :
 * 1. `stravaTainted === true` -> BLOQUÉ (CGU API Strava).
 * 2. `dataClass === 'health'` -> BLOQUÉ (verrou AIPD A14 / RGPD Art. 9 : calcul 100 % Marche 1).
 * 3. `dataClass === 'personal'` (incluant toute saisie libre utilisateur) -> `glm-5.3-flash` ZDR uniquement,
 *    fail-closed vers Marche 1 si indisponible (JAMAIS `muse-spark-1.3-contributor`, JAMAIS NVIDIA).
 * 4. `dataClass === 'public'` (requêtes structurées sans prose utilisateur) -> `muse-spark-1.3-contributor`.
 */

export const BRAIN_PUBLIC_MODEL = 'muse-spark-1.3-contributor';
export const BRAIN_ZDR_MODEL = 'glm-5.3-flash';

export type BrainAiDataClass = 'public' | 'personal' | 'health';

export interface BrainAiRequest {
  dataClass: BrainAiDataClass;
  system: string;
  prompt: string;
  maxTokens: number;
  json?: boolean;
  stravaTainted?: boolean;
}

export interface BrainAiTransportRequest {
  model: string;
  dataClass: 'public' | 'personal';
  system: string;
  prompt: string;
  maxTokens: number;
  json?: boolean;
}

export type BrainAiTransport = (req: BrainAiTransportRequest) => Promise<string>;

export interface BrainAiResponse {
  ok: boolean;
  content: string | null;
  modelUsed: string | null;
  blockedReason?: 'strava_tainted' | 'rgpd_art9_local_only' | 'provider_unavailable';
}

export function selectStrictBrainModel(dataClass: 'public' | 'personal'): string {
  return dataClass === 'public' ? BRAIN_PUBLIC_MODEL : BRAIN_ZDR_MODEL;
}

export async function callBrainAiGateway(
  req: BrainAiRequest,
  transport?: BrainAiTransport
): Promise<BrainAiResponse> {
  if (req.stravaTainted) {
    return { ok: false, content: null, modelUsed: null, blockedReason: 'strava_tainted' };
  }

  if (req.dataClass === 'health') {
    return { ok: false, content: null, modelUsed: null, blockedReason: 'rgpd_art9_local_only' };
  }

  const model = selectStrictBrainModel(req.dataClass);
  const cappedTokens = Math.min(900, Math.max(64, Math.round(req.maxTokens)));

  if (!transport) {
    // Repli déterministe gracieux (0 €) si aucun transport serveur injecté ou clé absente
    return { ok: false, content: null, modelUsed: null, blockedReason: 'provider_unavailable' };
  }

  try {
    const content = await transport({
      model,
      dataClass: req.dataClass,
      system: req.system,
      prompt: req.prompt,
      maxTokens: cappedTokens,
      json: req.json,
    });
    return { ok: true, content, modelUsed: model };
  } catch {
    // Fail-closed strict : jamais de repli NVIDIA sur personal, bascule directe Marche 1
    return { ok: false, content: null, modelUsed: null, blockedReason: 'provider_unavailable' };
  }
}
