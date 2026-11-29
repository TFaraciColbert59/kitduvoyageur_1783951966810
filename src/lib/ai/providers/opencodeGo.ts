import 'server-only';

import type { AIProvider, AIRequest, AITier } from './types';
import { ProviderError } from './types';

/**
 * Adaptateur OpenCode Go — couche copilote IA isolée avec routage strict par `dataClass`.
 *
 * Faits vérifiés sur `https://opencode.ai/inference/go/v1/models` :
 * - `muse-spark-1.3-contributor` : `training: true, zdr: false` -> STRICTEMENT réservé à `dataClass === 'public'`.
 * - `glm-5.3-flash` : `training: false, zdr: true` -> OBLIGATOIRE pour `dataClass: 'personal' | 'health'` (et défaut sûr).
 * - Lit EXCLUSIVEMENT `process.env.OPENCODE_GO_API_KEY` côté serveur (zéro secret en dur).
 * - Note CGU : obtenir l'accord écrit d'OpenCode avant mise en production multi-utilisateurs.
 */
export const OPENCODE_GO_PUBLIC_MODEL = 'muse-spark-1.3-contributor';
export const OPENCODE_GO_ZDR_MODEL = 'glm-5.3-flash';
export const OPENCODE_GO_DEFAULT_MODEL = OPENCODE_GO_ZDR_MODEL;
export const OPENCODE_GO_FALLBACK_MODEL = OPENCODE_GO_ZDR_MODEL;

const OPENCODE_GO_BASE_URL =
  process.env.OPENCODE_GO_BASE_URL?.trim() || 'https://opencode.ai/inference/go/v1';

/**
 * Sélectionne le modèle HTTP OpenCode Go selon la classe de confidentialité.
 * Garantie dure : `muse-spark-1.3-contributor` n'est JAMAIS renvoyé pour `personal` ou `health`.
 */
export function selectOpenCodeGoModel(
  dataClass: AIRequest['dataClass'] = 'personal'
): string {
  if (dataClass === 'public') {
    return process.env.OPENCODE_GO_PUBLIC_MODEL?.trim() || OPENCODE_GO_PUBLIC_MODEL;
  }
  return process.env.OPENCODE_GO_ZDR_MODEL?.trim() || OPENCODE_GO_ZDR_MODEL;
}

export function opencodeGoModelFor(_tier: AITier): string {
  return selectOpenCodeGoModel('personal');
}

/**
 * Supprime toute PII évidente (email, téléphone, coordonnées GPS haute précision)
 * comme défense en profondeur avant tout envoi HTTP externe.
 */
export function sanitizePromptForContributor(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email-redacted]')
    .replace(/\+?\d[\d\s.-]{8,}\d/g, '[phone-redacted]')
    .replace(/\b(-?\d{1,2}\.\d{5,}),\s*(-?\d{1,3}\.\d{5,})\b/g, '[gps-rounded]');
}

async function callOpenCodeModel(
  apiKey: string,
  model: string,
  req: AIRequest
): Promise<string> {
  const endpoint = `${OPENCODE_GO_BASE_URL.replace(/\/$/, '')}/chat/completions`;
  const body: Record<string, unknown> = {
    model,
    max_tokens: Math.min(900, Math.max(64, req.maxTokens)),
    temperature: req.json ? 0.25 : 0.55,
    messages: [
      { role: 'system', content: sanitizePromptForContributor(req.system) },
      { role: 'user', content: sanitizePromptForContributor(req.prompt) },
    ],
  };
  if (req.json) {
    body.response_format = { type: 'json_object' };
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
    signal: req.signal ?? AbortSignal.timeout(8_000),
  });

  if (!res.ok) {
    throw new ProviderError(`OpenCode Go HTTP ${res.status}`, res.status);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const content = json.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new ProviderError('OpenCode Go a renvoyé une réponse vide.', 502);
  }
  return content;
}

export const opencodeGoProvider: AIProvider = {
  name: 'opencode-go',

  isAvailable(): boolean {
    const key = process.env.OPENCODE_GO_API_KEY?.trim();
    return Boolean(key && key.length >= 8);
  },

  async complete(req: AIRequest): Promise<string> {
    const apiKey = process.env.OPENCODE_GO_API_KEY?.trim();
    if (!apiKey) {
      throw new ProviderError('OPENCODE_GO_API_KEY absente.', 503);
    }

    const dataClass = req.dataClass ?? 'personal';
    const primary = selectOpenCodeGoModel(dataClass);
    try {
      return await callOpenCodeModel(apiKey, primary, req);
    } catch (err) {
      // Si la requête publique échoue sur Muse Spark, repli vers GLM ZDR
      if (dataClass === 'public' && primary !== OPENCODE_GO_ZDR_MODEL && !req.signal?.aborted) {
        try {
          return await callOpenCodeModel(apiKey, OPENCODE_GO_ZDR_MODEL, req);
        } catch {
          throw err;
        }
      }
      throw err;
    }
  },
};
