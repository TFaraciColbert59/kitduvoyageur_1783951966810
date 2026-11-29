import type { CompasV6BookingOffer, CompasV6Plan } from '../types';

export interface AutoSelectedBookingsResult {
  readonly selectedIds: string[];
  readonly totalSelectedEur: number;
  readonly reasons: Record<string, string>;
}

/**
 * Sélectionne automatiquement les réservations nécessaires pour le voyage
 * (transport d'approche, hébergement si non-bivouac, location véhicule si non sans-voiture,
 * équipement manquant critique) tout en respectant le budget cible.
 *
 * Note sécurité/MoR : il s'agit d'une présélection de panier — aucun paiement n'est
 * exécuté sans confirmation explicite dans `CompasInAppCheckoutSheet`.
 */
export function selectEssentialBookings(
  plan: Pick<CompasV6Plan, 'bookings' | 'nights' | 'carFree' | 'totalBudgetEur' | 'durationDays'>
): AutoSelectedBookingsResult {
  const bookings = plan.bookings ?? [];
  if (bookings.length === 0) {
    return { selectedIds: [], totalSelectedEur: 0, reasons: {} };
  }

  const selected: CompasV6BookingOffer[] = [];
  const reasons: Record<string, string> = {};
  const budgetLimit = plan.totalBudgetEur > 0 ? plan.totalBudgetEur * 1.1 : Infinity;
  let runningTotal = 0;

  const pickBest = (
    candidates: CompasV6BookingOffer[],
    reason: string
  ): CompasV6BookingOffer | null => {
    if (candidates.length === 0) return null;
    // Priorise : 1) offre live vérifiée (providerReference), 2) réservable in-app, 3) meilleur prix
    const sorted = [...candidates].sort((a, b) => {
      const aLive = a.providerReference ? 0 : 1;
      const bLive = b.providerReference ? 0 : 1;
      if (aLive !== bLive) return aLive - bLive;
      const aInApp = a.bookableInApp ? 0 : 1;
      const bInApp = b.bookableInApp ? 0 : 1;
      if (aInApp !== bInApp) return aInApp - bInApp;
      return a.amountEur - b.amountEur;
    });
    const affordable =
      sorted.find((c) => runningTotal + c.amountEur <= budgetLimit) ?? sorted[0];
    selected.push(affordable);
    reasons[affordable.id] = reason;
    runningTotal += affordable.amountEur;
    return affordable;
  };

  // 1. Transport d'approche (vol si présent)
  const flights = bookings.filter((b) => b.vertical === 'flight');
  pickBest(flights, 'Transport d’approche indispensable');

  // 2. Hébergement (indispensable sauf bivouac 100 % autonome)
  if (plan.nights !== 'bivouac') {
    const hotels = bookings.filter((b) => b.vertical === 'hotel');
    pickBest(
      hotels,
      plan.nights === 'refuge'
        ? 'Nuitée refuge / gîte nécessaire'
        : `Hébergement nécessaire (${Math.max(1, plan.durationDays - 1)} nuit(s))`
    );
  }

  // 3. Location voiture (uniquement si non sans-voiture et pas de vol déjà hors budget)
  if (!plan.carFree) {
    const cars = bookings.filter((b) => b.vertical === 'car');
    pickBest(cars, 'Mobilité locale recommandée');
  }

  // 4. Équipement critique manquant (boutique / location LKDV)
  const gears = bookings.filter((b) => b.vertical === 'gear');
  for (const g of gears.slice(0, 2)) {
    if (runningTotal + g.amountEur <= budgetLimit) {
      selected.push(g);
      reasons[g.id] = 'Équipement manquant détecté dans ton kit';
      runningTotal += g.amountEur;
    }
  }

  return {
    selectedIds: selected.map((s) => s.id),
    totalSelectedEur: Math.round(runningTotal),
    reasons,
  };
}
