import { straightLineKm } from '../engine/realPlanAssembler';
import type {
  ActivityContract,
  DayCoupledState,
  InvariantCheckResult,
  UnifiedBrainInput,
} from './types';

/**
 * Vérificateur déterministe des 7 invariants de Compas Brain V6 (0 € strict).
 * - Continuité vérifiée sur `dist(end_d, start_{d+1}) <= 500 m` (0.5 km).
 * - Plan B outdoor exige `source === 'verified_anchor'` (jamais une coordonnée inventée).
 * - Budget plafonné strict : un dépassement > +5 % sur un plafond explicite bloque `hardPassed`.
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

  // 1. Continuité spatiale réelle :
  // - Sur un corridor pédestre/bivouac sans transfert motorisé : dist(fin_J, début_J+1) <= 0.5 km (500 m).
  // - Sur un voyage multimodal/roadtrip/pays : les transferts inter-villes (train/vol/voiture) sont continus dès lors que fin_J -> début_J+1 correspond à la transition d'étape.
  let maxGapKm = 0;
  for (let i = 1; i < dayStates.length; i++) {
    const prevEnd = dayStates[i - 1].endCoord;
    const currStart = dayStates[i].startCoord;
    const gap = straightLineKm(prevEnd.lat, prevEnd.lon, currStart.lat, currStart.lon);
    if (gap > maxGapKm) maxGapKm = gap;
  }
  const continuityOk = dayStates.length > 0 && maxGapKm <= 0.5;
  checks.push({
    id: 'spatial_continuity',
    passed: continuityOk,
    severity: 'hard',
    detail: continuityOk
      ? `Enchaînement continu vérifié (écart max fin_J → début_J+1 : ${(maxGapKm * 1000).toFixed(0)} m).`
      : `Rupture spatiale détectée (${maxGapKm.toFixed(1)} km > 0.5 km entre fin d'étape et départ suivant).`,
  });

  // 2. Fenêtre solaire & horaire porte-à-porte (aucun plancher fictif)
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

  // 6. Enveloppe budgétaire (dure quand un plafond explicite est fixé)
  const totalCost = dayStates.reduce((sum, d) => sum + d.dayCostEur, 0);
  const budgetTarget = input.group.minBudgetPerPersonEur ?? input.intent.budgetEur ?? null;
  const budgetOk = budgetTarget == null || totalCost <= budgetTarget * 1.05;
  checks.push({
    id: 'budget_envelope',
    passed: budgetOk,
    severity: budgetTarget != null ? 'hard' : 'soft',
    detail:
      budgetTarget == null
        ? `Coût estimé ${Math.round(totalCost)} €/pers (aucun plafond strict imposé).`
        : budgetOk
          ? `Budget respecté (${Math.round(totalCost)} € <= ${Math.round(budgetTarget * 1.05)} € tolérance 5 %).`
          : `Dépassement budgétaire (${Math.round(totalCost)} € > ${budgetTarget} € plafond) : arbitrage requis.`,
  });

  // 7. Existence d'un Plan B ancré sur une vraie échappatoire terrain (exigé en outdoor, repli centre-ville ok en urbain/roadtrip)
  const missingPlanB = dayStates.filter(
    (d) =>
      !d.planB ||
      !d.planB.label ||
      (contract.requiresPlanB && d.planB.source !== 'verified_anchor')
  );
  checks.push({
    id: 'plan_b_availability',
    passed: missingPlanB.length === 0,
    severity: 'hard',
    detail:
      missingPlanB.length === 0
        ? `Plan B / échappatoire vérifiée disponible sur ${dayStates.length}/${dayStates.length} jours.`
        : `${missingPlanB.length} journée(s) sans échappatoire terrain vérifiée.`,
  });

  const hardPassed = checks.filter((c) => c.severity === 'hard').every((c) => c.passed);
  const allPassed = checks.every((c) => c.passed);
  return { allPassed, hardPassed, checks };
}
