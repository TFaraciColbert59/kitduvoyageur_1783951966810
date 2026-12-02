import type {
  BrainFact,
  BrainTrigger,
  CandidateAction,
  CortexBlackboard,
  CortexSurface,
  ExplorerTwinV1,
  HardVeto,
  LkdvBrainAgent,
} from './types';

export interface RunBlackboardOptions {
  trigger: BrainTrigger;
  surface?: CortexSurface;
  twin: ExplorerTwinV1;
  agents: readonly LkdvBrainAgent[];
  context?: Record<string, unknown>;
  maxPasses?: number;
}

/**
 * Exécute un cycle multi-passes déterministe sur le Tableau Noir partagé (max 3 passes, < 40 ms).
 * S'arrête dès convergence (quand une passe n'ajoute aucun nouveau fait, veto ni action).
 * 100 % pur et synchrone : fonctionne identiquement sur Cloudflare Workers et hors-ligne mobile.
 */
export function runBlackboardSession(options: RunBlackboardOptions): CortexBlackboard {
  const maxPasses = Math.max(1, Math.min(3, options.maxPasses ?? 3));
  const facts = new Map<string, BrainFact>();
  const vetoes: HardVeto[] = [];
  const vetoCodes = new Set<string>();
  const actions: CandidateAction[] = [];
  const actionIds = new Set<string>();

  let mutationsInPass = 0;

  const blackboard: CortexBlackboard = {
    trigger: options.trigger,
    surface: options.surface ?? 'explorer',
    twin: options.twin,
    context: options.context ?? {},
    facts,
    vetoes,
    actions,
    passesExecuted: 0,
    elapsedMs: 0,
    hasFact(key: string): boolean {
      return facts.has(key);
    },
    getFactValue<T = unknown>(key: string): T | undefined {
      return facts.get(key)?.value as T | undefined;
    },
    addFact<T = unknown>(fact: BrainFact<T>): void {
      const prev = facts.get(fact.key);
      if (!prev || JSON.stringify(prev.value) !== JSON.stringify(fact.value)) {
        facts.set(fact.key, fact);
        mutationsInPass += 1;
      }
    },
    hasVeto(code: string): boolean {
      return vetoCodes.has(code);
    },
    addVeto(veto: HardVeto): void {
      if (!vetoCodes.has(veto.code)) {
        vetoCodes.add(veto.code);
        vetoes.push(veto);
        mutationsInPass += 1;
      }
    },
    addAction(action: CandidateAction): void {
      if (!actionIds.has(action.id)) {
        actionIds.add(action.id);
        actions.push(action);
        mutationsInPass += 1;
      }
    },
  };

  const activeAgents = options.agents.filter((a) => a.triggers.includes(options.trigger));
  const start = performance.now();

  for (let pass = 0; pass < maxPasses; pass += 1) {
    mutationsInPass = 0;
    blackboard.passesExecuted = pass + 1;
    for (const agent of activeAgents) {
      agent.solve(blackboard);
    }
    if (mutationsInPass === 0) {
      break;
    }
  }

  blackboard.elapsedMs = Math.round((performance.now() - start) * 100) / 100;
  return blackboard;
}
