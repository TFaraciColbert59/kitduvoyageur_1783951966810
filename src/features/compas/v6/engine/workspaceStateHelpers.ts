import type { CompasV6BookingOffer, CompasV6Plan } from '../types';

export type WorkspaceResaLens = 'all' | 'hotel' | 'flight' | 'activity';

/**
 * Filtre les réservations Compas SANS JAMAIS masquer ni plafonner aucune réservation.
 * - `all` : 100 % des réservations (transports, nuits, bivouacs, activités, matériel)
 * - `hotel` : toutes les nuitées (`hotel` + `bivouac`)
 * - `flight` : tous les transports (`flight` + `car`)
 * - `activity` : toutes les activités, sorties club & attentions de parcours
 * - `chapterId` (optionnel) : filtre sur le chapitre actif tout en gardant les transports globaux (`chapterId == null`) en vue `all`/`flight`.
 */
export function filterWorkspaceBookings(
  bookings: CompasV6BookingOffer[],
  lens: WorkspaceResaLens,
  chapterId?: string | null
): CompasV6BookingOffer[] {
  const byChapter = chapterId
    ? bookings.filter((b) => {
        if (b.chapterId === chapterId) return true;
        if (!b.chapterId && (lens === 'all' || lens === 'flight') && (b.vertical === 'flight' || b.vertical === 'car')) {
          return true;
        }
        return false;
      })
    : bookings;

  if (lens === 'all') return byChapter;
  if (lens === 'hotel') {
    return byChapter.filter((b) => b.vertical === 'hotel' || b.vertical === 'bivouac');
  }
  if (lens === 'flight') {
    return byChapter.filter((b) => b.vertical === 'flight' || b.vertical === 'car');
  }
  return byChapter.filter((b) => b.vertical === 'activity');
}

/**
 * Applique instantanément la bascule d'une alternative d'hébergement/bivouac (3 paliers)
 * sur un ticket de nuitée : met à jour le ticket, l'étape `days` correspondante,
 * la ligne `b-lodging`, les totaux budget et l'alerte de dépassement.
 */
export function applyBookingAlternativeSelection(
  plan: CompasV6Plan,
  offerId: string,
  alternativeId: string
): CompasV6Plan {
  const targetOffer = plan.bookings.find((b) => b.id === offerId);
  const chosenAlt = targetOffer?.alternatives?.find((a) => a.id === alternativeId);
  if (!targetOffer || !chosenAlt) return plan;

  const nextVertical: CompasV6BookingOffer['vertical'] =
    chosenAlt.stayKind === 'bivouac' || chosenAlt.tier === 'eco_bivouac' ? 'bivouac' : 'hotel';

  const nextBookings = plan.bookings.map((b) => {
    if (b.id !== offerId) return b;
    return {
      ...b,
      vertical: nextVertical,
      title: chosenAlt.title,
      subtitle: chosenAlt.subtitle || b.subtitle,
      amountEur: Math.max(0, Math.round(chosenAlt.amountEur)),
      selectedAlternativeId: chosenAlt.id,
      bookableInApp: nextVertical !== 'bivouac',
    };
  });

  const party = Math.max(1, plan.partySize);
  const nextDays = plan.days.map((d) => {
    const matchesDay =
      (targetOffer.dayNumber != null && d.day === targetOffer.dayNumber) ||
      (targetOffer.dayNumber == null && targetOffer.date != null && d.date === targetOffer.date);
    if (!matchesDay) return d;
    return {
      ...d,
      stayName: chosenAlt.title,
      stayKind: chosenAlt.stayKind ?? (nextVertical === 'bivouac' ? 'bivouac' : 'hebergement'),
      stayPriceEur: Math.round(Math.max(0, chosenAlt.amountEur) / party),
    };
  });

  const lodgingSum = nextBookings
    .filter((b) => b.vertical === 'hotel' || b.vertical === 'bivouac')
    .reduce((sum, b) => sum + Math.max(0, Math.round(b.amountEur)), 0);

  const hasLodgingLine = plan.budgetLines.some((l) => l.id === 'b-lodging');
  const nextBudgetLines = (
    hasLodgingLine
      ? plan.budgetLines.map((l) =>
          l.id === 'b-lodging'
            ? {
                ...l,
                amountEur: lodgingSum,
                perPersonEur: Math.round(lodgingSum / party),
                detail:
                  lodgingSum === 0
                    ? 'Bivouac / abris gratuits sélectionnés'
                    : 'Nuitées recalibrées en direct',
              }
            : l
        )
      : [
          ...plan.budgetLines,
          {
            id: 'b-lodging',
            category: 'hebergement' as const,
            label: 'Nuitées',
            amountEur: lodgingSum,
            perPersonEur: Math.round(lodgingSum / party),
            detail: 'Nuitées recalibrées en direct',
          },
        ]
  ).map((l) => ({
    ...l,
    perPersonEur:
      l.assignedTo && l.assignedTo !== 'Partagé'
        ? Math.max(0, Math.round(l.amountEur))
        : Math.round(Math.max(0, l.amountEur) / party),
  }));

  const totalBudgetEur = nextBudgetLines.reduce((s, l) => s + Math.max(0, Math.round(l.amountEur)), 0);
  const budgetPerPersonEur = Math.round(totalBudgetEur / party);
  const baseTarget = plan.targetBudgetEur ?? null;
  const over = baseTarget != null && baseTarget > 0 ? totalBudgetEur - baseTarget : 0;

  return {
    ...plan,
    days: nextDays,
    bookings: nextBookings,
    budgetLines: nextBudgetLines,
    totalBudgetEur,
    budgetPerPersonEur,
    budgetAlert:
      over > 0
        ? `Dépassement de +${over} € sur le budget prévu (${baseTarget} €) — bascule une nuit sur Bivouac 0 € ou ajuste une activité. Le suivi live pendant le voyage se gère dans le Hub.`
        : null,
  };
}
