/**
 * Contrats fondamentaux de LKDV Cortex & des 13 Agents Auto-Distillants.
 *
 * 100 % isomorphe (Cloudflare Workers, Node.js, Navigateur/Capacitor offline).
 * Zéro dépendance Node native, zéro champ santé/médical RGPD Art. 9 dans ExplorerTwinV1.
 */

export type CortexSurface =
  | 'hub'
  | 'explorer'
  | 'compas'
  | 'club'
  | 'carnet'
  | 'kit_studio'
  | 'communaute'
  | 'admin';

export type BrainTrigger =
  | 'trip_plan'
  | 'trip_check'
  | 'live_gps'
  | 'outing_completed'
  | 'gear_check'
  | 'feed_rank'
  | 'story_draft'
  | 'moderation_check'
  | 'xp_evaluate'
  | 'admin_audit'
  | 'nightly_sleep'
  | 'fuzzy_intent';

export type FactProvenance = 'measured' | 'estimated' | 'capsule_gold' | 'unavailable';

export type VetoTier = 'safety' | 'legality' | 'hard_constraint' | 'preference';

export type ProposalPriority = 'safety' | 'high_value' | 'tip';

export type CapsuleTrustTier = 'probation' | 'verified' | 'gold_offline' | 'deprecated';

export type CapsuleKind =
  | 'intent_pattern'
  | 'budget_matrix'
  | 'gear_recipe'
  | 'activity_gem_pack'
  | 'moderation_filter'
  | 'weather_micro_rule'
  | 'regulation_brief'
  | 'route_corridor_template';

export interface TwinKinematicAggregate {
  sessionCount: number;
  totalDistanceKm: number;
  totalElevationGainM: number;
  avgFlatKmh: number;
  avgClimbMPerHour: number;
}

export interface TwinGearSummary {
  basePackKg: number;
  sleepingBagComfortC: number | null;
  criticalWearAlerts: number;
  ownedCanonicalIds?: string[];
}

/**
 * Jumeau Numérique unifié (< 8 Ko sérialisé) partagé par les 13 Agents.
 * Double-vue étanche :
 * - `localMetrics` : inclut toutes les sources personnelles (y compris Strava) -> Marche 1 uniquement.
 * - `aiCleanMetrics` : exclut strictement `source_origin === 'strava_api'` -> Marches 2/3 & collectif.
 */
export interface ExplorerTwinV1 {
  schemaVersion: 1;
  userId: string;
  level: 'debut' | 'regulier' | 'aguerri';
  archetype:
    | 'explorateur_sauvage'
    | 'esthete_contemplatif'
    | 'sportif_engage'
    | 'epicurien_culturel'
    | 'polyvalent';
  hasStravaData: boolean;
  localMetrics: TwinKinematicAggregate;
  aiCleanMetrics: TwinKinematicAggregate;
  gear: TwinGearSummary;
  wishes: string[];
  clubs: string[];
  pokedexKingdoms: string[];
  typicalDailyBudgetEur: number;
  updatedAtIso: string;
}

export interface BrainFact<T = unknown> {
  key: string;
  agentId: string;
  value: T;
  confidence: number;
  provenance: FactProvenance;
}

export interface HardVeto {
  code: string;
  agentId: string;
  tier: VetoTier;
  reason: string;
  metadata?: Record<string, unknown>;
}

export interface CandidateAction {
  id: string;
  agentId: string;
  priority: ProposalPriority;
  headline: string;
  impactSummary: string;
  score: number;
  resolvesVetoCode?: string;
  surface?: CortexSurface;
  capsuleId?: string | null;
  patch: Record<string, unknown>;
}

export interface CortexBlackboard {
  readonly trigger: BrainTrigger;
  readonly surface: CortexSurface;
  readonly twin: ExplorerTwinV1;
  readonly context: Record<string, unknown>;
  readonly facts: Map<string, BrainFact>;
  readonly vetoes: HardVeto[];
  readonly actions: CandidateAction[];
  passesExecuted: number;
  elapsedMs: number;
  hasFact(key: string): boolean;
  getFactValue<T = unknown>(key: string): T | undefined;
  addFact<T = unknown>(fact: BrainFact<T>): void;
  hasVeto(code: string): boolean;
  addVeto(veto: HardVeto): void;
  addAction(action: CandidateAction): void;
}

export interface AgentFeedbackEvent {
  userId: string;
  agentId: string;
  capsuleId?: string;
  outcome: 'applied' | 'ignored' | 'field_confirmed' | 'field_contradicted';
  observedRatio?: number;
  metadata?: Record<string, unknown>;
}

export interface LkdvBrainAgent {
  readonly id: string;
  readonly version: string;
  readonly triggers: readonly BrainTrigger[];
  solve(blackboard: CortexBlackboard): void;
  learn?(event: AgentFeedbackEvent): void;
}

export interface ArbitrationVerdict {
  recommendedActions: CandidateAction[];
  unresolvedSafetyVetoes: HardVeto[];
  unresolvedLegalityVetoes: HardVeto[];
  unresolvedHardVetoes: HardVeto[];
  abstainRecommended: boolean;
}
