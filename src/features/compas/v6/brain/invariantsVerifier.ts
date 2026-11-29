import { straightLineKm } from '../engine/realPlanAssembler';
import type {
  ActivityContract,
  DayCoupledState,
  InvariantCheckResult,
  UnifiedBrainInput,
} from './types';

/**
 * Vérificateur déterministe des 7 invariants de Compas Brain V6 (0 € strict).
 * Aucun plan ne peut être certifié `VERIFIED` si un invariant `hard` échoue.
 */
export function verifySevenInvariants(params: {
  input: UnifiedBrainInput;
  contract: ActivityContract;
  dayStates: DayCoupledState[];
  stayKinds: Array<'bivouac' | 'refuge' | 'hebergement'>;
}): {
  allPassed: boolean;
  hardPassed: boolean;
  checks: InvariantCheckResult[];
} {
  const { input, contract, dayStates, stayKinds } = params;
  const checks: InvariantCheckResult[] = [];

  // 1. Continuité spatiale inter-jours
  let maxGapKm = 0;
  for (let i = 1; i < dayStates.length; i++) {
    const prev = dayStates[i - 1].endCoord;
    const curr = dayStates[i].endCoord;
    const gap = straightLineKm(prev.lat, prev.lon, curr.lat, curr.lon);
    if (gap > maxGapKm) maxGapKm = gap;
  }
  const maxAllowedSpanKm =
    contract.family === 'roadtrip_vanlife'
      ? 550
      : contract.family === 'cycling_bikepacking'
        ? 160
        : contract.family === 'city_multimodal'
          ? 120
          : 55;
  checks.push({
    id: 'spatial_continuity',
    passed: dayStates.length > 0 && maxGapKm <= maxAllowedSpanKm,
    severity: 'hard',
    detail:
      maxGapKm <= maxAllowedSpanKm
        ? `Enchaînement continu vérifié (écart max inter-ancres ${maxGapKm.toFixed(1)} km).`
        : `Rupture spatiale détectée (${maxGapKm.toFixed(1)} km > ${maxAllowedSpanKm} km).`,
  });

  // 2. Fenêtre solaire & horaire porte-à-porte
  const daylightViolations = dayStates.filter(
    (d) =>
      d.availableWindowMin < 45 ||
      (contract.sunsetSafetyMarginMin > 0 &&
        d.arrivalTimeMin > d.sunsetTimeMin - contract.sunsetSafetyMarginMin)
  );
  checks.push({
    id: 'daylight_window',
    passed: daylightViolations.length === 0,
    severity: 'hard',
    detail:
      daylightViolations.length === 0
        ? `Toutes les étapes arrivent avec marge solaire (${contract.sunsetSafetyMarginMin} min) et transit J1/J_fin respecté.`
        : `${daylightViolations.length} journée(s) dépassent la fenêtre de jour ou le budget temps porte-à-porte.`,
  });

  // 3. Viabilité physiologique & fatigue cumulée
  const maxFatigue = dayStates.reduce((m, d) => Math.max(m, d.fatigueTotal), 0);
  const minFit = dayStates.reduce((m, d) => Math.min(m, d.fitScore), 100);
  const physioOk =
    maxFatigue <= 1.85 &&
    (input.physiology.rehabPainHigh ? minFit >= 20 : minFit >= 40);
  checks.push({
    id: 'physiological_viability',
    passed: physioOk,
    severity: 'hard',
    detail: physioOk
      ? `Charge cumulée maîtrisée (fatigue max ${maxFatigue.toFixed(2)}, fit min ${minFit}/100).`
      : `Surcharge physiologique ou veto sécurité actif (fatigue ${maxFatigue.toFixed(2)}, fit min ${minFit}/100).`,
  });

  // 4. Cohérence matériel & thermique (bivouac)
  const thermalUnsafeDays = dayStates.filter((d, idx) => {
    if (stayKinds[idx] !== 'bivouac') return false;
    const w = input.groundTruth.weatherByDay[idx];
    if (!w) return false;
    if (input.gear.sleepingBagLimitC != null && w.minTempC < input.gear.sleepingBagLimitC) {
      return true;
    }
    return false;
  });
  checks.push({
    id: 'gear_thermal_coherence',
    passed: thermalUnsafeDays.length === 0,
    severity: 'hard',
    detail:
      thermalUnsafeDays.length === 0
        ? 'Cohérence thermique kit/nuitée validée sur toutes les étapes.'
        : `${thermalUnsafeDays.length} nuit(s) bivouac sous la limite thermique du sac de couchage.`,
  });

  // 5. Autonomie eau & ravitaillement
  const waterFailures = dayStates.filter((d) => !d.waterResupplyOk);
  checks.push({
    id: 'water_resupply_autonomy',
    passed: waterFailures.length === 0,
    severity: 'hard',
    detail:
      waterFailures.length === 0
        ? `Autonomie hydrique respectée (capacité ${input.gear.waterCarryCapacityL} L).`
        : `${waterFailures.length} étape(s) dépassent la capacité d'emport eau sans point de ravitaillement.`,
  });

  // 6. Enveloppe budgétaire (soft si pas de budget fixé, hard-warn si dépassement > +5 %)
  const totalCost = dayStates.reduce((sum, d) => sum + d.dayCostEur, 0);
  const budgetTarget = input.group.minBudgetPerPersonEur ?? input.intent.budgetEur ?? null;
  const budgetOk = budgetTarget == null || totalCost <= budgetTarget * 1.05;
  checks.push({
    id: 'budget_envelope',
    passed: budgetOk,
    severity: 'soft',
    detail:
      budgetTarget == null
        ? `Coût estimé ${Math.round(totalCost)} €/pers (aucun plafond strict imposé).`
        : budgetOk
          ? `Budget respecté (${Math.round(totalCost)} € <= ${Math.round(budgetTarget * 1.05)} € tolérance 5 %).`
          : `Dépassement budgétaire (${Math.round(totalCost)} € > ${budgetTarget} € cible) : arbitrage recommandé.`,
  });

  // 7. Existence d'un Plan B géolocalisé
  const missingPlanB = dayStates.filter((d) => !d.planB || !d.planB.label);
  checks.push({
    id: 'plan_b_availability',
    passed: missingPlanB.length === 0,
    severity: 'hard',
    detail:
      missingPlanB.length === 0
        ? `Plan B / échappatoire géolocalisée disponible sur ${dayStates.length}/${dayStates.length} jours.`
        : `${missingPlanB.length} journée(s) sans Plan B.`,
  });

  const hardPassed = checks.filter((c) => c.severity === 'hard').every((c) => c.passed);
  const allPassed = checks.every((c) => c.passed);
  return { allPassed, hardPassed, checks };
}
