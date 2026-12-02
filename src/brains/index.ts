import { runBlackboardSession } from './cortex/blackboard';
import { arbitrateBlackboard } from './cortex/lexicographicArbiter';
import { buildProactiveProposals, type ProactiveProposal } from './proposals/proposalEngine';
import type {
  ArbitrationVerdict,
  BrainTrigger,
  CortexBlackboard,
  CortexSurface,
  ExplorerTwinV1,
  LkdvBrainAgent,
} from './cortex/types';
import { geographerTracesAgent } from './agents/01-geographer-traces';
import { weatherHazardsAgent } from './agents/02-weather-hazards';
import { discoveryPokedexAgent } from './agents/03-discovery-pokedex';
import { budgetBookingsAgent } from './agents/04-budget-bookings';
import { regulationsBivouacWaterAgent } from './agents/05-regulations-bivouac-water';
import { bodyBiomechanicsAgent } from './agents/06-body-biomechanics';
import { gearKitLifecycleAgent } from './agents/07-gear-kit-lifecycle';
import { safetySosLiveAgent } from './agents/08-safety-sos-live';
import { socialFeedMatchingAgent } from './agents/09-social-feed-matching';
import { storytellingCarnetsMediaAgent } from './agents/10-storytelling-carnets-media';
import { trustModerationPrivacyAgent } from './agents/11-trust-moderation-privacy';
import { progressionXpShopAgent } from './agents/12-progression-xp-shop';
import { adminOpsAgent } from './agents/13-admin-ops';

/**
 * Registre canonique officiel des 13 Agents-Cerveaux transverses LKDV.
 * L'ordre garantit la résolution en <= 3 passes (Physique/Météo -> Sac/Corps/Budget -> Verrou Privacy).
 */
export const LKDV_13_AGENTS: readonly LkdvBrainAgent[] = [
  weatherHazardsAgent,
  geographerTracesAgent,
  regulationsBivouacWaterAgent,
  gearKitLifecycleAgent,
  bodyBiomechanicsAgent,
  discoveryPokedexAgent,
  budgetBookingsAgent,
  safetySosLiveAgent,
  socialFeedMatchingAgent,
  storytellingCarnetsMediaAgent,
  progressionXpShopAgent,
  adminOpsAgent,
  trustModerationPrivacyAgent, // Toujours exécuté en verrou final du Tableau Noir
] as const;

export interface EvaluateCortexInput {
  trigger: BrainTrigger;
  surface: CortexSurface;
  twin: ExplorerTwinV1;
  context?: Record<string, unknown>;
  targetEntityType?: string;
  targetEntityId?: string | null;
}

export interface EvaluateCortexOutput {
  blackboard: CortexBlackboard;
  verdict: ArbitrationVerdict;
  proposals: ProactiveProposal[];
}

/**
 * Point d'entrée universel de LKDV Cortex (isomorphe Edge / Mobile Offline).
 * Exécute les agents pertinents parmi les 13, applique l'arbitre lexicographique
 * et retourne les propositions proactives 1-tap prêtes pour `CortexProposalPill`.
 */
export function evaluateCortex(input: EvaluateCortexInput): EvaluateCortexOutput {
  const blackboard = runBlackboardSession({
    trigger: input.trigger,
    surface: input.surface,
    twin: input.twin,
    agents: LKDV_13_AGENTS,
    context: input.context,
    maxPasses: 3,
  });

  const verdict = arbitrateBlackboard(blackboard);
  const proposals = buildProactiveProposals({
    userId: input.twin.userId,
    surface: input.surface,
    targetEntityType: input.targetEntityType ?? 'session',
    targetEntityId: input.targetEntityId ?? null,
    actions: verdict.recommendedActions,
  });

  return { blackboard, verdict, proposals };
}

export {
  buildExplorerTwinV1,
  type BuildExplorerTwinInput,
} from './cortex/twinBuilder';
export { routeIntentFrugal } from './cortex/ambiguityRouter';
export { runNightlyCortexSleep } from './cortex/nightlySleep';
export { computeCortexAdminHealth } from './agents/13-admin-ops';
export { sharedCapsuleStore } from './capsules/capsuleStore';
export { sharedGeoCellCache } from './geo-cells/geoCellStore';
export type { ProactiveProposal } from './proposals/proposalEngine';
