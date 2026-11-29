import 'server-only';

import type { AIProvider, AIRequest, AITier } from './types';
import { ProviderError } from './types';
import { resolveOpenCodeGoApiKey } from './opencodeDevBridge';

/**
 * Adaptateur OpenCode Go — couche copilote IA isolée avec routage strict par `dataClass`.
 *
 * Faits vérifiés sur `https://opencode.ai/inference/go/v1/models` :
 * - `muse-spark-1.3-contributor` : `training: true, zdr: false` -> STRICTEMENT réservé à `dataClass === 'public'`.
 * - `glm-5.3-flash` : `training: false, zdr: true` -> OBLIGATOIRE pour `dataClass: 'personal' | 'health'` (et défaut sûr).
 * - Lit `OPENCODE_GO_API_KEY` côté serveur (avec pont dev local sécurisé hors production, zéro secret en dur).
 * - Envoie systématiquement `x-opencode-session` (`ses_...`), `x-opencode-request` (`req_...`) et `User-Agent: opencode/1.0`.
 * - Note CGU : obtenir l'accord écrit d'OpenCode avant mise en production multi-utilisateurs.
 */
export const OPENCODE_GO_PUBLIC_MODEL = 'muse-spark-1.3-contributor';
export const OPENCODE_GO_ZDR_MODEL = 'glm-5.3-flash';
export const OPENCODE_GO_DEFAULT_MODEL = OPENCODE_GO_ZDR_MODEL;
export const OPENCODE_GO_FALLBACK_MODEL = OPENCODE_GO_ZDR_MODEL;

const OPENCODE_GO_BASE_URL =
  process.env.OPENCODE_GO_BASE_URL?.trim() || 'https://opencode.ai/inference/go/v1';

const MAX_OPENCODE_TOKENS = 4096;
const MIN_OPENCODE_TOKENS = 64;

function generateOpenCodeId(prefix: 'ses' | 'req'): string {
  const raw =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`.padEnd(24, '0');
  return `${prefix}_${raw.slice(0, 24)}`;
}

/**
 * Sélectionne le modèle HTTP OpenCode Go selon la classe de confidentialité.
 * Garantie dure : aucun modèle `contributor` n'est JAMAIS renvoyé pour `personal` ou `health`.
 */
export function selectOpenCodeGoModel(
  dataClass: AIRequest['dataClass'] = 'personal'
): string {
  if (dataClass === 'public') {
    return process.env.OPENCODE_GO_PUBLIC_MODEL?.trim() || OPENCODE_GO_PUBLIC_MODEL;
  }
  const envZdr = process.env.OPENCODE_GO_ZDR_MODEL?.trim();
  if (envZdr && !/contributor/i.test(envZdr)) {
    return envZdr;
  }
  return OPENCODE_GO_ZDR_MODEL;
}

export function opencodeGoModelFor(_tier: AITier): string {
  return selectOpenCodeGoModel('personal');
}

/**
 * Supprime toute PII évidente (email, coordonnées GPS haute précision, téléphone)
 * comme défense en profondeur avant tout envoi HTTP externe, tout en préservant les dates ISO.
 */
export function sanitizePromptForContributor(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email-redacted]')
    .replace(/(?<![\d.])(-?\d{1,2}\.\d{5,}),\s*(-?\d{1,3}\.\d{5,})(?!\d)/g, '[gps-rounded]')
    .replace(/(?<![\d.])(-?\d{1,3}\.\d{5,})(?!\d)/g, '[gps-rounded]')
    .replace(/(?<!\d)(?!\d{4}-\d{2}-\d{2}(?!\d))\+?\d[\d\s.-]{8,}\d(?!\d)/g, '[phone-redacted]');
}

/** Combine le signal appelant (s'il existe) et le délai maximal serveur pour ne jamais contourner le timeout. */
function buildRequestSignal(
  callerSignal: AbortSignal | undefined,
  timeoutMs: number
): { signal: AbortSignal; cleanup: () => void } {
  if (!callerSignal) {
    return { signal: AbortSignal.timeout(timeoutMs), cleanup: () => undefined };
  }

  const abortSignalStatic = AbortSignal as typeof AbortSignal & {
    any?: (signals: AbortSignal[]) => AbortSignal;
  };
  if (typeof abortSignalStatic.any === 'function') {
    return {
      signal: abortSignalStatic.any([callerSignal, AbortSignal.timeout(timeoutMs)]),
      cleanup: () => undefined,
    };
  }

  const controller = new AbortController();
  const onCallerAbort = () => controller.abort(callerSignal.reason);
  if (callerSignal.aborted) {
    controller.abort(callerSignal.reason);
    return { signal: controller.signal, cleanup: () => undefined };
  }
  callerSignal.addEventListener('abort', onCallerAbort, { once: true });
  const timer = setTimeout(() => {
    controller.abort(new DOMException('The operation was aborted due to timeout', 'TimeoutError'));
  }, timeoutMs);

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      callerSignal.removeEventListener('abort', onCallerAbort);
    },
  };
}

async function callOpenCodeModel(
  apiKey: string,
  model: string,
  req: AIRequest
): Promise<string> {
  const endpoint = `${OPENCODE_GO_BASE_URL.replace(/\/$/, '')}/chat/completions`;
  const body: Record<string, unknown> = {
    model,
    max_tokens: Math.min(MAX_OPENCODE_TOKENS, Math.max(MIN_OPENCODE_TOKENS, req.maxTokens)),
    temperature: req.json ? 0.25 : 0.55,
    messages: [
      { role: 'system', content: sanitizePromptForContributor(req.system) },
      { role: 'user', content: sanitizePromptForContributor(req.prompt) },
    ],
  };
  if (req.json) {
    body.response_format = { type: 'json_object' };
  }

  const timeoutMs = req.tier === 'heavy' ? 22_000 : 12_000;
  const { signal, cleanup } = buildRequestSignal(req.signal, timeoutMs);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'x-opencode-session': generateOpenCodeId('ses'),
        'x-opencode-request': generateOpenCodeId('req'),
        'User-Agent': 'opencode/1.0',
      },
      body: JSON.stringify(body),
      signal,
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
  } finally {
    cleanup();
  }
}

export const opencodeGoProvider: AIProvider = {
  name: 'opencode-go',

  isAvailable(): boolean {
    const key = resolveOpenCodeGoApiKey();
    return Boolean(key && key.length >= 8);
  },

  async complete(req: AIRequest): Promise<string> {
    const apiKey = resolveOpenCodeGoApiKey();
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
