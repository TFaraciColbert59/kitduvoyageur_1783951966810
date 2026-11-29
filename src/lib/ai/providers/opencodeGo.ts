import 'server-only';

import type { AIProvider, AIRequest, AITier } from './types';
import { ProviderError } from './types';

/**
 * Adaptateur OpenCode Go — couche copilote IA ultra-économique pour Compas Brain V6.
 *
 * Contraintes strictes :
 * - Lit EXCLUSIVEMENT `process.env.OPENCODE_GO_API_KEY` côté serveur (zéro secret en dur).
 * - Modèle par défaut : `opencode-go/muse-spark-1.3-contributor` (fallback `opencode-go/beam-free`).
 * - Sanitisation anti-PII avant envoi (certains modèles Contributor pouvant entraîner sur les prompts).
 * - Si la clé est absente ou en erreur, renvoie une erreur capturée par `askAI` -> repli `noopProvider` (0 €).
 */
export const OPENCODE_GO_DEFAULT_MODEL = 'opencode-go/muse-spark-1.3-contributor';
export const OPENCODE_GO_FALLBACK_MODEL = 'opencode-go/beam-free';

const OPENCODE_GO_BASE_URL =
  process.env.OPENCODE_GO_BASE_URL?.trim() || 'https://opencode.ai/zen/v1';

export function opencodeGoModelFor(_tier: AITier): string {
  return process.env.OPENCODE_GO_MODEL?.trim() || OPENCODE_GO_DEFAULT_MODEL;
}

/**
 * Supprime toute PII évidente (email, téléphone, coordonnées GPS haute précision)
 * avant transmission à un modèle Contributor.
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

    const primary = opencodeGoModelFor(req.tier);
    try {
      return await callOpenCodeModel(apiKey, primary, req);
    } catch (err) {
      // Fallback interne ultra-économique si le modèle principal est indisponible
      if (primary !== OPENCODE_GO_FALLBACK_MODEL && !req.signal?.aborted) {
        try {
          return await callOpenCodeModel(apiKey, OPENCODE_GO_FALLBACK_MODEL, req);
        } catch {
          throw err;
        }
      }
      throw err;
    }
  },
};
