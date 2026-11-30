import type { CompasV6Plan } from '../types';
import { applyBookingAlternativeSelection } from '../engine/workspaceStateHelpers';
import { computeConformalEtaWindow } from './unifiedTrailAndConformal';
import type { DayCoupledState, GeoCoord } from './types';

function fmtClock(minutesFromMidnight: number): string {
  const safe = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutesFromMidnight)));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, '0')}h${String(m).padStart(2, '0')}`;
}

export interface PointOfNoReturnStatus {
  readonly dayIndex: number;
  readonly turnaroundTimeMin: number;
  readonly turnaroundLabel: string;
  readonly etaP10Min: number;
  readonly etaP90Min: number;
  readonly etaP10Label: string;
  readonly etaP90Label: string;
  readonly sunsetLabel: string;
  readonly remainingBeforeTurnaroundMin: number;
  readonly status: 'safe' | 'caution' | 'turnaround_now';
  readonly planBLabel: string;
  readonly planBCoord: GeoCoord | null;
  readonly advisory: string;
}

/**
 * Calcule hors-ligne (< 1 ms) le Point de non-retour et l'intervalle conforme [P10, P90]
 * pour la journée active sur le terrain.
 */
export function computePointOfNoReturn(params: {
  dayState: DayCoupledState | null;
  currentTimeMin: number;
  observedPaceRatio?: number;
  sessionCount?: number;
}): PointOfNoReturnStatus | null {
  const { dayState, currentTimeMin, observedPaceRatio = 1, sessionCount = 0 } = params;
  if (!dayState) return null;

  const paceFactor = Math.max(0.55, Math.min(1.4, observedPaceRatio));
  const adjustedDuration = Math.round(dayState.estimatedDurationMin / paceFactor);

  const computed = computeConformalEtaWindow({
    startTimeMin: dayState.startTimeMin,
    estimatedDurationMin: adjustedDuration,
    sunsetTimeMin: dayState.sunsetTimeMin,
    sunsetSafetyMarginMin: 45,
    sessionCount,
    routeType: dayState.maxAltitudeM >= 2200 ? 'alpine' : 'mountain',
  });

  const etaP10Min =
    paceFactor === 1 && dayState.etaP10Min != null ? dayState.etaP10Min : computed.etaP10Min;
  const etaP90Min =
    paceFactor === 1 && dayState.etaP90Min != null ? dayState.etaP90Min : computed.etaP90Min;
  const turnaroundTimeMin =
    paceFactor === 1 && dayState.turnaroundTimeMin != null
      ? dayState.turnaroundTimeMin
      : computed.turnaroundTimeMin;

  const remainingBeforeTurnaroundMin = Math.round(turnaroundTimeMin - currentTimeMin);
  const exceedsSunsetP90 = etaP90Min > dayState.sunsetTimeMin - 30;

  let status: PointOfNoReturnStatus['status'] = 'safe';
  if (remainingBeforeTurnaroundMin <= 0 || exceedsSunsetP90) {
    status = 'turnaround_now';
  } else if (remainingBeforeTurnaroundMin <= 45) {
    status = 'caution';
  }

  const planBLabel = dayState.planB?.label || 'Échappatoire vallée la plus proche';
  const advisory =
    status === 'turnaround_now'
      ? `Point de non-retour dépassé (${fmtClock(turnaroundTimeMin)}) — bascule recommandée vers ${planBLabel} pour éviter la nuit.`
      : status === 'caution'
        ? `Plus que ${remainingBeforeTurnaroundMin} min avant le point de non-retour (${fmtClock(turnaroundTimeMin)}) — vérifie ton rythme.`
        : `Marge confortable : arrivée estimée entre ${fmtClock(etaP10Min)} et ${fmtClock(etaP90Min)} (coucher ${fmtClock(dayState.sunsetTimeMin)}).`;

  return {
    dayIndex: dayState.dayIndex,
    turnaroundTimeMin,
    turnaroundLabel: fmtClock(turnaroundTimeMin),
    etaP10Min,
    etaP90Min,
    etaP10Label: fmtClock(etaP10Min),
    etaP90Label: fmtClock(etaP90Min),
    sunsetLabel: fmtClock(dayState.sunsetTimeMin),
    remainingBeforeTurnaroundMin,
    status,
    planBLabel,
    planBCoord: dayState.planB?.bailoutCoord ?? null,
    advisory,
  };
}

export interface BudgetMitigationAction {
  readonly id: string;
  readonly label: string;
  readonly savingsEur: number;
  readonly kind: 'switch_bivouac' | 'trim_activities';
  readonly targetOfferId?: string;
  readonly targetAlternativeId?: string;
}

export interface LiveBudgetConsequences {
  readonly targetEur: number;
  readonly spentEur: number;
  readonly remainingEur: number;
  readonly projectedEndEur: number;
  readonly projectedOverrunEur: number;
  readonly dailyBurnRateEur: number;
  readonly remainingDailyAllowanceEur: number;
  readonly severity: 'ok' | 'watch' | 'overrun';
  readonly consequenceText: string;
  readonly mitigationActions: BudgetMitigationAction[];
}

/**
 * Évalue en direct les conséquences concrètes des dépenses terrain sur la fin du voyage
 * et propose des actions de rééquilibrage immédiates en 1 tap (ex. basculer une nuit future sur Bivouac 0 €).
 */
export function evaluateLiveBudgetConsequences(params: {
  plan: CompasV6Plan;
  spentEur: number;
  currentDay: number;
}): LiveBudgetConsequences {
  const { plan, spentEur, currentDay } = params;
  const totalDays = Math.max(1, plan.durationDays);
  const safeDay = Math.max(1, Math.min(totalDays, Math.round(currentDay)));
  const remainingDays = Math.max(1, totalDays - safeDay);
  const targetEur = Math.max(
    1,
    Math.round(plan.targetBudgetEur ?? plan.totalBudgetEur ?? 100)
  );
  const cleanSpent = Math.max(0, Math.round(spentEur));
  const dailyBurnRateEur = Math.round(cleanSpent / safeDay);

  // Projection réaliste : dépenses déjà engagées + part proratisée du plan ou cadence observée
  const plannedDaily = targetEur / totalDays;
  const effectiveFutureDaily = Math.max(plannedDaily * 0.75, dailyBurnRateEur);
  const projectedEndEur =
    safeDay >= totalDays
      ? cleanSpent
      : Math.round(cleanSpent + effectiveFutureDaily * (totalDays - safeDay));

  const projectedOverrunEur = Math.max(0, projectedEndEur - targetEur);
  const remainingEur = targetEur - cleanSpent;
  const remainingDailyAllowanceEur = Math.max(0, Math.round(remainingEur / remainingDays));

  const severity: LiveBudgetConsequences['severity'] =
    cleanSpent > targetEur || projectedOverrunEur > Math.round(targetEur * 0.08)
      ? 'overrun'
      : projectedOverrunEur > 0 || cleanSpent > targetEur * (safeDay / totalDays) * 1.08
        ? 'watch'
        : 'ok';

  // Chercher des nuits futures encore payantes basculables sur eco_bivouac (0 €)
  const mitigationActions: BudgetMitigationAction[] = [];
  const futurePaidNights = (plan.bookings ?? []).filter(
    (b) =>
      b.vertical === 'hotel' &&
      b.amountEur > 0 &&
      (b.dayNumber == null || b.dayNumber >= safeDay) &&
      Array.isArray(b.alternatives) &&
      b.alternatives.some((a) => a.tier === 'eco_bivouac' && a.amountEur < b.amountEur)
  );

  for (const night of futurePaidNights.slice(0, 2)) {
    const ecoAlt = night.alternatives!.find((a) => a.tier === 'eco_bivouac')!;
    const savings = Math.max(0, Math.round(night.amountEur - ecoAlt.amountEur));
    if (savings > 0) {
      mitigationActions.push({
        id: `mit-biv-${night.id}`,
        label: `Basculer J${night.dayNumber ?? safeDay} sur ${ecoAlt.label} (-${savings} €)`,
        savingsEur: savings,
        kind: 'switch_bivouac',
        targetOfferId: night.id,
        targetAlternativeId: ecoAlt.id,
      });
    }
  }

  const paidActivities = (plan.bookings ?? []).filter(
    (b) => b.vertical === 'activity' && b.amountEur >= 15 && (b.dayNumber == null || b.dayNumber >= safeDay)
  );
  if (paidActivities.length > 0 && projectedOverrunEur > 0) {
    const act = paidActivities[0];
    mitigationActions.push({
      id: `mit-act-${act.id}`,
      label: `Alléger « ${act.title.slice(0, 28)} » (-${Math.round(act.amountEur)} €)`,
      savingsEur: Math.round(act.amountEur),
      kind: 'trim_activities',
      targetOfferId: act.id,
    });
  }

  let consequenceText = `Budget maîtrisé : il reste ~${remainingDailyAllowanceEur} €/j sur les ${remainingDays} jour(s) à venir.`;
  if (severity === 'overrun') {
    const daysCovered = dailyBurnRateEur > 0 ? Math.floor(Math.max(0, remainingEur) / dailyBurnRateEur) : 0;
    consequenceText =
      remainingEur <= 0
        ? `Budget déjà dépassé de ${Math.abs(remainingEur)} € — chaque dépense supplémentaire creuse le déficit de fin de séjour.`
        : `À ce rythme (${dailyBurnRateEur} €/j), ton budget sera épuisé dans ~${Math.max(1, daysCovered)} j (dépassement projeté de +${projectedOverrunEur} €) — active une bascule ci-dessous.`;
  } else if (severity === 'watch') {
    consequenceText = `Rythme légèrement au-dessus du prévu (+${projectedOverrunEur} € projeté) : vise ~${remainingDailyAllowanceEur} €/j jusqu'à la fin.`;
  }

  return {
    targetEur,
    spentEur: cleanSpent,
    remainingEur,
    projectedEndEur,
    projectedOverrunEur,
    dailyBurnRateEur,
    remainingDailyAllowanceEur,
    severity,
    consequenceText,
    mitigationActions,
  };
}

/** Applique en 1 tap une action de rééquilibrage budget sur le plan Compas actif. */
export function applyBudgetMitigation(
  plan: CompasV6Plan,
  action: BudgetMitigationAction
): CompasV6Plan {
  if (action.kind === 'switch_bivouac' && action.targetOfferId && action.targetAlternativeId) {
    return applyBookingAlternativeSelection(plan, action.targetOfferId, action.targetAlternativeId);
  }
  if (action.kind === 'trim_activities' && action.targetOfferId) {
    const nextBookings = plan.bookings.filter((b) => b.id !== action.targetOfferId);
    const nextLines = plan.budgetLines.map((l) =>
      l.category === 'activites'
        ? {
            ...l,
            amountEur: Math.max(0, l.amountEur - action.savingsEur),
            perPersonEur: Math.round(Math.max(0, l.amountEur - action.savingsEur) / Math.max(1, plan.partySize)),
          }
        : l
    );
    const total = nextLines.reduce((s, l) => s + Math.max(0, Math.round(l.amountEur)), 0);
    return {
      ...plan,
      bookings: nextBookings,
      budgetLines: nextLines,
      totalBudgetEur: total,
      budgetPerPersonEur: Math.round(total / Math.max(1, plan.partySize)),
    };
  }
  return plan;
}

export interface EveningBriefingResult {
  readonly nextDayNumber: number;
  readonly adapted: boolean;
  readonly mode: 'nominal' | 'recovery_reduced' | 'early_storm_start' | 'plan_b_sheltered';
  readonly headline: string;
  readonly details: string;
  readonly updatedPlan: CompasV6Plan;
}

/**
 * Briefing du soir (100 % offline, < 5 ms) : ajuste automatiquement l'étape de demain
 * selon la fatigue ressentie (RPE 1..10), une douleur signalée ou une alerte orage/vent.
 */
export function generateEveningBriefing(params: {
  plan: CompasV6Plan;
  currentDay: number;
  observedRpe: number; // 1..10
  painReported?: boolean;
  tomorrowStorm?: boolean;
}): EveningBriefingResult {
  const { plan, currentDay, observedRpe, painReported = false, tomorrowStorm = false } = params;
  const nextDayNumber = Math.min(plan.days.length, Math.max(1, currentDay + 1));
  const targetDay = plan.days.find((d) => d.day === nextDayNumber);

  if (!targetDay) {
    return {
      nextDayNumber,
      adapted: false,
      mode: 'nominal',
      headline: 'Dernière journée atteinte',
      details: 'Profite du retour et valide ton Carnet pour calibrer ton profil ADN.',
      updatedPlan: plan,
    };
  }

  const rpe = Math.max(1, Math.min(10, Math.round(observedRpe)));

  if (painReported) {
    const nextDayState = plan.brain?.dayStates?.find((s) => s.dayIndex === nextDayNumber);
    const planB = nextDayState?.planB;
    const updatedDays = plan.days.map((d) =>
      d.day === nextDayNumber
        ? {
            ...d,
            distanceKm: planB ? planB.distanceKm : Number(((d.distanceKm ?? 10) * 0.5).toFixed(1)),
            elevationGainM: Math.round((d.elevationGainM ?? 400) * 0.4),
            notes: `Briefing soir (douleur) : bascule sécurité vers ${planB?.label ?? 'échappatoire douce'}.`,
          }
        : d
    );
    return {
      nextDayNumber,
      adapted: true,
      mode: 'plan_b_sheltered',
      headline: `J${nextDayNumber} basculé en Plan B abrité`,
      details: `Douleur signalée (RPE ${rpe}/10) : étape allégée de moitié vers ${planB?.label ?? 'la vallée'}.`,
      updatedPlan: { ...plan, days: updatedDays },
    };
  }

  if (rpe >= 8) {
    const updatedDays = plan.days.map((d) =>
      d.day === nextDayNumber
        ? {
            ...d,
            distanceKm: Number(Math.max(3, (d.distanceKm ?? 12) * 0.7).toFixed(1)),
            elevationGainM: Math.round((d.elevationGainM ?? 500) * 0.65),
            notes: `Briefing soir (RPE ${rpe}/10) : charge J${nextDayNumber} réduite de 30 % pour récupérer.`,
          }
        : d
    );
    return {
      nextDayNumber,
      adapted: true,
      mode: 'recovery_reduced',
      headline: `J${nextDayNumber} allégé (-30 % distance & D+)`,
      details: `Fatigue élevée constatée (RPE ${rpe}/10) : allure douce et récupération prioritaire demain.`,
      updatedPlan: { ...plan, days: updatedDays },
    };
  }

  if (tomorrowStorm) {
    const updatedDayStates = (plan.brain?.dayStates ?? []).map((s) =>
      s.dayIndex === nextDayNumber
        ? {
            ...s,
            startTimeMin: Math.max(360, s.startTimeMin - 60),
            arrivalTimeMin: Math.max(480, s.arrivalTimeMin - 60),
          }
        : s
    );
    const updatedDays = plan.days.map((d) =>
      d.day === nextDayNumber
        ? {
            ...d,
            notes: `Briefing soir (alerte météo) : départ avancé d'1h pour passer les crêtes avant la dégradation.`,
          }
        : d
    );
    return {
      nextDayNumber,
      adapted: true,
      mode: 'early_storm_start',
      headline: `Départ J${nextDayNumber} avancé de 60 min`,
      details: `Risque orage/vent demain : passage matinal sécurisé avant midi, Plan B prêt hors-ligne.`,
      updatedPlan: {
        ...plan,
        days: updatedDays,
        brain: plan.brain ? { ...plan.brain, dayStates: updatedDayStates } : plan.brain,
      },
    };
  }

  return {
    nextDayNumber,
    adapted: false,
    mode: 'nominal',
    headline: `J${nextDayNumber} maintenu au nominal (${targetDay.title})`,
    details: `Bonne récupération (RPE ${rpe}/10) : ${targetDay.distanceKm ?? 12} km · D+ ${targetDay.elevationGainM ?? 350} m prévus demain.`,
    updatedPlan: plan,
  };
}
