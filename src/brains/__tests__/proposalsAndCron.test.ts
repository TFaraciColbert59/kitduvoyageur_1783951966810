import { describe, expect, it } from 'vitest';
import {
  buildProactiveProposals,
  MAX_NON_SAFETY_PENDING_PROPOSALS,
  resolveProposalDecision,
} from '@/brains/proposals/proposalEngine';
import { createInitialCapsuleState } from '@/brains/capsules/naturalSelection';
import { InMemoryCapsuleStore } from '@/brains/capsules/capsuleStore';
import { DAILY_CRON_TASKS, MANUAL_ONLY_CRON_ROUTES } from '@/lib/cron/dailyTasks';

describe('Chantier 1D — Propositions Proactives 1-Tap & Cron Déterministe', () => {
  it('plafonne à 2 propositions non-sécurité en attente mais laisse toujours passer les propositions sécurité', () => {
    const proposals = buildProactiveProposals({
      userId: 'u-1',
      surface: 'hub',
      targetEntityType: 'trip',
      targetEntityId: 'trip-1',
      actions: [
        { id: 't1', agentId: 'agent-03-discovery', priority: 'tip', headline: 'Tip 1', impactSummary: 'A', score: 0.7, patch: {} },
        { id: 't2', agentId: 'agent-04-budget', priority: 'high_value', headline: 'Budget 1', impactSummary: 'B', score: 0.85, patch: {} },
        { id: 't3', agentId: 'agent-03-discovery', priority: 'tip', headline: 'Tip 2', impactSummary: 'C', score: 0.6, patch: {} },
        { id: 's1', agentId: 'agent-02-weather', priority: 'safety', headline: 'Orage 14h crête', impactSummary: 'Plan B', score: 0.9, patch: {} },
      ],
    });

    const safety = proposals.filter((p) => p.priority === 'safety');
    const nonSafety = proposals.filter((p) => p.priority !== 'safety');

    expect(safety).toHaveLength(1);
    expect(nonSafety.length).toBeLessThanOrEqual(MAX_NON_SAFETY_PENDING_PROPOSALS);
    expect(proposals[0]?.priority).toBe('safety');
  });

  it('un clic [ Appliquer ] ou [ Ignorer ] alimente automatiquement la sélection naturelle de la capsule associée', () => {
    const store = new InMemoryCapsuleStore();
    const cap = createInitialCapsuleState({
      id: 'cap-weather-1',
      agentId: 'agent-02-weather',
      capsuleKind: 'weather_micro_rule',
      scopeKey: 'weather:vercors:storm',
      compiledPayload: { shelterShiftKm: 1.8 },
    });
    store.upsert(cap);

    const [proposal] = buildProactiveProposals({
      userId: 'u-1',
      surface: 'hub',
      targetEntityType: 'trip',
      targetEntityId: 'trip-1',
      actions: [
        {
          id: 'w-1',
          agentId: 'agent-02-weather',
          priority: 'safety',
          headline: 'Avancer départ à 7h30',
          impactSummary: 'Évite orage 14h.',
          score: 0.95,
          capsuleId: cap.id,
          patch: { departHour: 7.5 },
        },
      ],
    });

    const applied = resolveProposalDecision({
      proposal,
      decision: 'applied',
      capsuleStore: store,
      capsuleScopeKey: cap.scopeKey,
    });
    expect(applied.proposal.status).toBe('applied');
    expect(store.getByScopeKey(cap.scopeKey)?.alpha).toBeGreaterThan(cap.alpha);
  });

  it('enregistre cortex-nightly-sleep dans DAILY_CRON_TASKS et recompile-deprecated-capsules dans MANUAL_ONLY_CRON_ROUTES', () => {
    expect(DAILY_CRON_TASKS.some((t) => t.name === 'cortex-nightly-sleep')).toBe(true);
    expect(MANUAL_ONLY_CRON_ROUTES['recompile-deprecated-capsules']).toBeDefined();
  });
});
