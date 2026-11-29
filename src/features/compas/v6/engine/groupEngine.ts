import { resolveActivityContract, resolveGroupCapacity } from '../brain/coupledFatigue';
import type { CompasV6Plan } from '../types';

export type GroupWeakestLevel = 'debut' | 'regulier' | 'aguerri';

/**
 * Recalibre intégralement un plan Compas V6 lors d'un changement de taille d'équipage
 * ou de niveau contraignant :
 * - Budget (postes par personne vs partagés, total & par personne)
 * - Réservations (offres individuelles vs location véhicule partagée)
 * - Capacité groupe & biomécanique (fitScore, durée d'étape, poids sac partagé)
 * - Déductions affichées dans Synthèse & CompasBrainPanel
 */
export function rebalancePlanForGroup(
  plan: CompasV6Plan,
  nextPartySize: number,
  weakestLevel?: GroupWeakestLevel
): CompasV6Plan {
  const prevParty = Math.max(1, plan.partySize || 1);
  const nextParty = Math.max(1, Math.min(20, Math.round(nextPartySize)));
  const ratio = nextParty / prevParty;

  // 1. Budget : hébergement, repas, activités, divers et transport individuel suivent le nombre de personnes
  const budgetLines = plan.budgetLines.map((b) => {
    const isSharedVehicle =
      b.category === 'transport' && /(voiture|van|car|location|péage|carburant)/i.test(b.label);
    const nextAmount = isSharedVehicle ? b.amountEur : Math.round(b.amountEur * ratio);
    return {
      ...b,
      amountEur: Math.max(0, nextAmount),
      perPersonEur: Math.round(Math.max(0, nextAmount) / nextParty),
    };
  });

  const totalBudgetEur = budgetLines.reduce((s, b) => s + b.amountEur, 0);
  const budgetPerPersonEur = Math.round(totalBudgetEur / nextParty);

  // 2. Réservations : les offres individuelles (hôtel, vol, activité) s'ajustent au groupe
  const bookings = plan.bookings.map((offer) => {
    if (offer.vertical === 'car' || offer.vertical === 'gear') return offer;
    const nextOfferAmt = Math.max(1, Math.round(offer.amountEur * ratio));
    return {
      ...offer,
      amountEur: nextOfferAmt,
      subtitle:
        nextParty > 1
          ? `${nextParty} pers · ${offer.subtitle?.replace(/^\d+\s*pers\s*·\s*/i, '') ?? ''}`.trim()
          : offer.subtitle?.replace(/^\d+\s*pers\s*·\s*/i, '') ?? offer.subtitle,
    };
  });

  // 3. Moteur physiologique & capacité de groupe (coupledFatigue)
  const resolvedLevel: GroupWeakestLevel =
    weakestLevel ??
    plan.brain?.groupCapacity?.weakestLevel ??
    (plan.pace === 'tranquille' ? 'debut' : plan.pace === 'soutenu' ? 'aguerri' : 'regulier');

  const contract = resolveActivityContract(plan.activity, plan.nights);
  const groupCapacity = resolveGroupCapacity({
    size: nextParty,
    weakestLevel: resolvedLevel,
    contract,
    budgetPerPersonEur,
    hasMixedLevels: nextParty > 1,
  });

  // Partage du matériel collectif (tente, réchaud, trousse secours) quand on part à plusieurs
  const groupPackFactor = nextParty >= 4 ? 0.88 : nextParty >= 2 ? 0.93 : 1;
  const paceFactor =
    nextParty > 1 && resolvedLevel === 'debut'
      ? 1.15
      : nextParty > 1
        ? 1.06
        : 1;

  const baseBiomech = plan.biomechanics;
  const nextBiomechanics = baseBiomech
    ? {
        ...baseBiomech,
        packWeightKg: Math.round(baseBiomech.packWeightKg * groupPackFactor * 10) / 10,
      }
    : baseBiomech;

  const nextDayStates = plan.brain?.dayStates?.map((ds) => {
    const dayObj = plan.days.find((d) => d.day === ds.dayIndex);
    const km = dayObj?.distanceKm ?? 0;
    const dplus = dayObj?.elevationGainM ?? 0;
    const overKm = km > groupCapacity.maxDailyKm ? 18 : 0;
    const overDplus = dplus > groupCapacity.maxDailyDplusM ? 15 : 0;
    const nextFit = Math.max(25, Math.min(99, ds.fitScore - overKm - overDplus + (nextParty > 1 && overKm === 0 ? 2 : 0)));
    const nextDur = Math.round(ds.estimatedDurationMin * (paceFactor / (prevParty > 1 ? 1.06 : 1)));
    return {
      ...ds,
      fitScore: nextFit,
      estimatedDurationMin: Math.max(20, nextDur),
      packWeightKg: Math.round(ds.packWeightKg * groupPackFactor * 10) / 10,
    };
  });

  // 4. Mise à jour de la déduction "group"
  const groupValue =
    nextParty === 1
      ? 'Solo (1 personne)'
      : `Groupe · ${nextParty} personnes (niveau ${resolvedLevel === 'debut' ? 'tranquille' : resolvedLevel === 'aguerri' ? 'aguerri' : 'régulier'})`;

  const hasGroupDeduction = plan.deductions.some((d) => d.key === 'group');
  const deductions = hasGroupDeduction
    ? plan.deductions.map((d) => (d.key === 'group' ? { ...d, value: groupValue } : d))
    : [
        ...plan.deductions,
        { key: 'group', label: 'Groupe', value: groupValue, source: 'Équipage Compas' },
      ];

  return {
    ...plan,
    partySize: nextParty,
    budgetLines,
    totalBudgetEur,
    budgetPerPersonEur,
    bookings,
    biomechanics: nextBiomechanics,
    deductions,
    brain: plan.brain
      ? {
          ...plan.brain,
          groupCapacity,
          dayStates: nextDayStates ?? plan.brain.dayStates,
        }
      : plan.brain,
  };
}
