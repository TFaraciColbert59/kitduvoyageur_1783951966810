import { describe, expect, it } from 'vitest';
import {
  buildExplorerTwinV1,
  computeCortexAdminHealth,
  evaluateCortex,
  LKDV_13_AGENTS,
} from '@/brains';

describe('Chantier 5 — Registre Unifié des 13 Agents & Agent 13 Ops', () => {
  it('expose exactement les 13 Agents canoniques avec Agent 11 Privacy en verrou final', () => {
    expect(LKDV_13_AGENTS).toHaveLength(13);
    const ids = new Set(LKDV_13_AGENTS.map((a) => a.id));
    expect(ids.size).toBe(13);
    expect(LKDV_13_AGENTS[LKDV_13_AGENTS.length - 1]?.id).toBe('agent-11-trust-moderation-privacy');
  });

  it('exécute une évaluation complète multi-agents < 40 ms et remonte la santé Ops + alerte dérive ETA', () => {
    const twin = buildExplorerTwinV1({
      userId: 'admin-test',
      level: 'regulier',
      archetype: 'polyvalent',
      sessions: [],
      gearSummary: { basePackKg: 8.0, sleepingBagComfortC: 5, criticalWearAlerts: 0 },
      wishes: ['bivouac_etoiles'],
      clubs: [],
      pokedexKingdoms: [],
      typicalDailyBudgetEur: 40,
    });

    const out = evaluateCortex({
      trigger: 'admin_audit',
      surface: 'admin',
      twin,
      context: { etaMaePct: 18.4 },
    });

    expect(out.blackboard.elapsedMs).toBeLessThan(40);
    expect(out.blackboard.hasVeto('admin_eta_drift_detected')).toBe(true);
    expect(out.proposals.some((p) => p.headline.includes('18.4 %'))).toBe(true);

    const snap = computeCortexAdminHealth({ etaMaePct: 7.2 });
    expect(snap.totalAgents).toBe(13);
    expect(snap.driftAlert).toBe(false);
  });
});
