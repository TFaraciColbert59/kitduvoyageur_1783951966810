import type { CortexBlackboard, LkdvBrainAgent } from '../../cortex/types';

export interface BudgetContextInput {
  durationDays: number;
  budgetCapEur: number;
  transitEur: number;
  stayPerNightEur: number;
  foodPerDayEur: number;
  activitiesEur?: number;
  clubLoanAvailable?: boolean;
  refugeAltPerNightEur?: number;
}

export interface BudgetTierBreakdown {
  ecoBivouacEur: number;
  calibratedEur: number;
  comfortGemEur: number;
  overBudgetByEur: number;
}

/**
 * Calcule les 3 paliers cohérents (`0 € Bivouac` / `Calibré` / `Confort`) et détecte tout dépassement > 5 %.
 */
export function evaluateThreeTierBudget(input: BudgetContextInput): BudgetTierBreakdown {
  const days = Math.max(1, input.durationDays);
  const nights = Math.max(1, days - 1);
  const acts = input.activitiesEur ?? 0;

  const ecoBivouacEur = Math.round(input.transitEur * 0.65 + days * Math.min(12, input.foodPerDayEur * 0.5));
  const calibratedEur = Math.round(
    input.transitEur + nights * input.stayPerNightEur + days * input.foodPerDayEur + acts
  );
  const comfortGemEur = Math.round(calibratedEur * 1.55);
  const overBudgetByEur = Math.max(0, Math.round(calibratedEur - input.budgetCapEur * 1.05));

  return {
    ecoBivouacEur,
    calibratedEur,
    comfortGemEur,
    overBudgetByEur,
  };
}

/**
 * Agent 04 — Budget, Coût Réel & Réservations.
 * Résout aussi les vetos matériel/météo par arbitrage Prêt 0 € vs Refuge vs Location.
 */
export const budgetBookingsAgent: LkdvBrainAgent = {
  id: 'agent-04-budget-bookings',
  version: '1.0.0',
  triggers: ['trip_plan', 'trip_check', 'gear_check', 'fuzzy_intent'],
  solve(bb: CortexBlackboard): void {
    const budget = bb.context.budget as BudgetContextInput | undefined;
    if (budget && Number.isFinite(budget.budgetCapEur)) {
      const tiers = evaluateThreeTierBudget(budget);
      bb.addFact({
        key: 'budget.three_tiers',
        agentId: this.id,
        value: tiers,
        confidence: 0.9,
        provenance: 'estimated',
      });

      if (tiers.overBudgetByEur > 0) {
        bb.addVeto({
          code: 'budget_cap_exceeded',
          agentId: this.id,
          tier: 'hard_constraint',
          reason: `Coût calibré ${tiers.calibratedEur} € > plafond ${budget.budgetCapEur} € (+${tiers.overBudgetByEur} €).`,
        });
        bb.addAction({
          id: 'budget-rebalance-eco',
          agentId: this.id,
          resolvesVetoCode: 'budget_cap_exceeded',
          priority: 'high_value',
          headline: `Passer en palier Éco / Bivouac (${tiers.ecoBivouacEur} €)`,
          impactSummary: `Économise ${Math.max(0, tiers.calibratedEur - tiers.ecoBivouacEur)} € pour rester sous ton budget de ${budget.budgetCapEur} €.`,
          score: 0.9,
          surface: bb.surface,
          patch: { stayTier: 'eco_bivouac', projectedTotalEur: tiers.ecoBivouacEur },
        });
      }
    }

    // Arbitrage inter-agents : si Matériel a posé un veto duvet insuffisant, comparer Prêt Club (0 €) vs Refuge
    if (bb.hasVeto('gear_bag_under_rated')) {
      const clubLoan = Boolean((bb.context.budget as BudgetContextInput | undefined)?.clubLoanAvailable);
      const refugeCost = (bb.context.budget as BudgetContextInput | undefined)?.refugeAltPerNightEur ?? 22;
      bb.addAction({
        id: clubLoan ? 'budget-club-loan-sleeping-bag' : 'budget-switch-heated-refuge',
        agentId: this.id,
        resolvesVetoCode: 'gear_bag_under_rated',
        priority: 'safety',
        headline: clubLoan
          ? 'Emprunter un duvet grand froid au Club (0 €)'
          : `Basculer la nuit froide en refuge gardé (${refugeCost} €)`,
        impactSummary: clubLoan
          ? 'Disponible dans le coffre de ton club : 0 € et sécurité thermique garantie.'
          : `Moins cher qu’acheter un duvet hiver et sécurise la nuit à basse température.`,
        score: 0.95,
        surface: bb.surface,
        patch: clubLoan
          ? { reserveClubLoanItem: 'sleeping-bag-winter', costEur: 0 }
          : { stayKind: 'refuge', estimatedCostEur: refugeCost },
      });
    }
  },
};
