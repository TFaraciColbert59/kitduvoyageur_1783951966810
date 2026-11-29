import type { AIProvider } from './types';
import { openrouterProvider, modelFor } from './openrouter';
import { nvidiaExpertProvider, nvidiaProvider, nvidiaModelFor, NIM_EXPERT_MODEL } from './nvidia';
import { opencodeGoProvider, opencodeGoModelFor } from './opencodeGo';
import { noopProvider } from './noop';

/**
 * Sélecteur de provider — LE point d'extension unique.
 * Brancher Claude/GPT/local demain = écrire un adapter ici et l'ajouter au choix.
 * Aucun autre fichier ne choisit de provider.
 */
/**
 * Les providers A ESSAYER, dans l ordre, pour un tier donne.
 *
 * Pourquoi une chaine et pas un gagnant : `getProvider` choisissait sur la
 * seule PRESENCE d une cle. Une cle presente n est pas un service debout. Le
 * 2026-09-29, la cle NVIDIA etait la, l hote repondait en 0,2 s, et le modele
 * configure ne rendait rien : le tier `fast` etait servi par un provider muet,
 * sans aucune voie de recours, parce que le choix etait fige avant le premier
 * essai. Soixante-dix secondes d ecran fige, puis un parcours 100 % regles
 * presente comme une generation reussie.
 *
 * NVIDIA en appel direct est le seul provider (décision du 2026-10-05) :
 * OpenRouter n'est plus appelé, même si une clé traîne dans l'environnement.
 * Un NVIDIA muet tombe sur `noop`, donc sur les règles, jamais sur un tiers.
 *
 * `noop` ferme toujours la chaine : sans lui, `askAI` n aurait plus ou
 * tomber, et une exception remonterait jusqu au preparateur — exactement ce que
 * `askAI` interdit par construction.
 */
export function providerChain(_tier?: 'heavy' | 'fast', opts: { expert?: boolean } = {}): AIProvider[] {
  const disponibles: AIProvider[] = [];
  // OpenCode Go (modèle ultra-économique muse-spark-1.3-contributor) si OPENCODE_GO_API_KEY est configurée.
  if (opencodeGoProvider.isAvailable()) disponibles.push(opencodeGoProvider);
  // Savoir d'un grand modèle demandé (`AIRequest.expert`) : Nemotron 3 Ultra d'abord, Lightning en relais.
  if (opts.expert && nvidiaExpertProvider.isAvailable()) disponibles.push(nvidiaExpertProvider);
  if (nvidiaProvider.isAvailable()) disponibles.push(nvidiaProvider);
  // Relais OpenRouter (:free, budget 0 €) si NVIDIA est lent ou indisponible.
  if (openrouterProvider.isAvailable()) disponibles.push(openrouterProvider);
  if (disponibles.length === 0) return [noopProvider];
  return [...disponibles, noopProvider];
}

/** Le premier provider de la chaine. Raccourci pour les appels uniques. */
export function getProvider(tier?: 'heavy' | 'fast'): AIProvider {
  return providerChain(tier)[0];
}

export function modelNameFor(provider: AIProvider, tier: 'heavy' | 'fast'): string {
  if (provider.name === 'opencode-go') return opencodeGoModelFor(tier);
  if (provider.name === 'openrouter') return modelFor(tier);
  if (provider.name === 'nvidia') return nvidiaModelFor(tier);
  if (provider.name === 'nvidia-expert') return NIM_EXPERT_MODEL;
  return provider.name;
}

export { opencodeGoProvider, openrouterProvider, nvidiaProvider, nvidiaExpertProvider, noopProvider };
export { OPENCODE_GO_DEFAULT_MODEL, OPENCODE_GO_FALLBACK_MODEL, opencodeGoModelFor } from './opencodeGo';
export { MODEL_BY_TIER, modelFor } from './openrouter';
export { NIM_MODEL_BY_TIER, NIM_EXPERT_MODEL, nvidiaModelFor } from './nvidia';
export type { AIProvider, AIRequest, AIResponse, AITier } from './types';
export { ProviderError } from './types';
