import { describe, expect, it } from 'vitest';
import {
  applyBudgetMitigation,
  computePointOfNoReturn,
  evaluateLiveBudgetConsequences,
  generateEveningBriefing,
} from '../fieldBriefingEngine';
import type { CompasV6Plan } from '../../types';
import type { DayCoupledState } from '../types';

function makeDayState(): DayCoupledState {
  return {
    dayIndex: 1,
    dateIso: '2026-12-10',
    startCoord: { lat: 66.5, lon: 25.72 },
    endCoord: { lat: 67.02, lon: 27.14 },
    startTimeMin: 480, // 08h00
    arrivalTimeMin: 810, // 13h30
    etaP10Min: 780,
    etaP90Min: 865,
    turnaroundTimeMin: 720, // 12h00
    sunsetTimeMin: 960, // 16h00
    availableWindowMin: 420,
    estimatedDurationMin: 330,
    distanceKm: 14,
    elevationGainM: 420,
    elevationLossM: 390,
    maxAltitudeM: 540,
    sleepAltitudeM: 320,
    fatigueMetabolic: 0.25,
    fatigueEccentric: 0.12,
    fatigueTotal: 0.28,
    acclimatizedAltM: 1200,
    packWeightKg: 8.5,
    hydrationLiters: 2.0,
    waterResupplyOk: true,
    sleepRecoveryFactor: 0.9,
    dayCostEur: 95,
    remainingBudgetEur: 500,
    fitScore: 88,
    planB: {
      label: 'Abri Luosto Vallée',
      bailoutCoord: { lat: 67.14, lon: 26.91 },
      distanceKm: 5.5,
      durationMin: 90,
      triggerCondition: 'Nuit ou tempête',
      shelterKind: 'refuge',
      source: 'verified_anchor',
    },
  };
}

function makePlan(): CompasV6Plan {
  return {
    tripId: 'trip-hub-1',
    tripSlug: 'laponie-4j',
    persisted: true,
    prompt: '4 jours en Laponie',
    title: 'Laponie · 4j',
    origin: 'Paris',
    destination: 'Laponie',
    countryCode: 'FI',
    startDate: '2026-12-10',
    endDate: '2026-12-13',
    durationDays: 4,
    partySize: 1,
    activity: 'trekking',
    pace: 'normal',
    nights: 'hebergement',
    level: 'regulier',
    carFree: false,
    profileAdaptedAs: 'aventurier',
    usedAi: true,
    deductions: [],
    highlights: [],
    days: [
      {
        day: 1,
        date: '2026-12-10',
        title: 'Rovaniemi',
        from: 'Paris',
        to: 'Rovaniemi',
        lat: 66.5,
        lon: 25.72,
        distanceKm: 14,
        elevationGainM: 420,
        move: 'marche',
        stayName: 'Lodge Rovaniemi',
        stayKind: 'hebergement',
        stayPriceEur: 120,
        notes: null,
      },
      {
        day: 2,
        date: '2026-12-11',
        title: 'Pyhä-Luosto',
        from: 'Rovaniemi',
        to: 'Pyhä-Luosto',
        lat: 67.02,
        lon: 27.14,
        distanceKm: 16,
        elevationGainM: 520,
        move: 'marche',
        stayName: 'Cabane Luosto',
        stayKind: 'hebergement',
        stayPriceEur: 130,
        notes: null,
      },
    ],
    kit: [],
    budgetLines: [
      { id: 'b-transport', category: 'transport', label: 'Vol', amountEur: 250, perPersonEur: 250, detail: null },
      { id: 'b-lodging', category: 'hebergement', label: 'Nuits', amountEur: 250, perPersonEur: 250, detail: null },
    ],
    totalBudgetEur: 500,
    budgetPerPersonEur: 500,
    targetBudgetEur: 500,
    bookings: [
      {
        id: 'offer-stay-j2',
        vertical: 'hotel',
        provider: 'lkdv-stays',
        title: '1 nuit — Lodge Luosto',
        subtitle: 'J2',
        amountEur: 130,
        currency: 'EUR',
        date: '2026-12-11',
        dayNumber: 2,
        bookableInApp: true,
        selectedAlternativeId: 'alt-cal',
        alternatives: [
          {
            id: 'alt-eco',
            tier: 'eco_bivouac',
            label: 'Cabane libre 0 €',
            title: 'Autiotupa Luosto',
            subtitle: 'Gratuit',
            amountEur: 0,
            stayKind: 'bivouac',
          },
          {
            id: 'alt-cal',
            tier: 'calibrated',
            label: 'Calibré',
            title: '1 nuit — Lodge Luosto',
            subtitle: 'Calibré',
            amountEur: 130,
            stayKind: 'hebergement',
          },
        ],
      },
    ],
    weatherSummary: 'Froid -10°C',
    formalities: [],
    safetyNotes: [],
    brain: {
      solverVersion: 'brain-v6.1',
      lifecycleState: 'VERIFIED',
      solveTimeMs: 12,
      abstained: false,
      abstentionReason: null,
      activeVetoes: [],
      invariantsAllPassed: true,
      invariants: [],
      dayStates: [makeDayState()],
      variants: [],
      tradeoffs: [],
      copilotBriefing: {
        mode: 'deterministic_fallback',
        model: null,
        summary: 'OK',
        dailyNotes: [],
        sanitizedForContributor: true,
      },
    },
    generatedAt: '2026-11-30T10:00:00Z',
  };
}

describe('Chantier 1B — Field Briefing Engine (Point de non-retour, Conséquences Budget Live & Briefing Soir)', () => {
  it('computePointOfNoReturn détecte safe, caution et turnaround_now avec l’intervalle [P10, P90]', () => {
    const state = makeDayState();
    const safe = computePointOfNoReturn({ dayState: state, currentTimeMin: 600 }); // 10h00 (2h avant 12h00)
    expect(safe?.status).toBe('safe');
    expect(safe?.turnaroundLabel).toBe('12h00');

    const caution = computePointOfNoReturn({ dayState: state, currentTimeMin: 690 }); // 11h30 (30 min avant)
    expect(caution?.status).toBe('caution');

    const now = computePointOfNoReturn({ dayState: state, currentTimeMin: 735 }); // 12h15 (dépassé)
    expect(now?.status).toBe('turnaround_now');
    expect(now?.planBLabel).toBe('Aucun itinéraire de repli vérifié');
    expect(now?.planBCoord).toBeNull();
  });

  it('evaluateLiveBudgetConsequences alerte sur un dépassement projeté et propose la bascule Bivouac 0 € exécutable en 1 tap', () => {
    const plan = makePlan();
    const report = evaluateLiveBudgetConsequences({
      plan,
      spentEur: 260, // déjà 260 € dépensés dès J1 sur un budget 4j de 500 € !
      currentDay: 1,
    });
    expect(report.severity).toBe('overrun');
    expect(report.projectedOverrunEur).toBeGreaterThan(200);
    expect(report.mitigationActions.length).toBeGreaterThanOrEqual(1);
    expect(report.mitigationActions[0].kind).toBe('switch_bivouac');

    const mitigated = applyBudgetMitigation(plan, report.mitigationActions[0]);
    expect(mitigated.totalBudgetEur).toBeLessThan(plan.totalBudgetEur);
    expect(mitigated.bookings[0].vertical).toBe('bivouac');
    expect(mitigated.bookings[0].amountEur).toBe(0);
  });

  it('generateEveningBriefing allège J+1 de 30 % si RPE >= 8 et impose une revue sans modifier le plan si douleur ou orage', () => {
    const plan = makePlan();
    const tired = generateEveningBriefing({ plan, currentDay: 1, observedRpe: 9 });
    expect(tired.adapted).toBe(true);
    expect(tired.mode).toBe('recovery_reduced');
    expect(tired.updatedPlan.days[1].distanceKm).toBeLessThan(plan.days[1].distanceKm!);

    const pain = generateEveningBriefing({ plan, currentDay: 1, observedRpe: 7, painReported: true });
    expect(pain.mode).toBe('manual_route_review');
    expect(pain.adapted).toBe(false);
    expect(pain.updatedPlan).toBe(plan);
    const storm = generateEveningBriefing({ plan, currentDay: 1, observedRpe: 9, tomorrowStorm: true });
    expect(storm.mode).toBe('manual_route_review');
    expect(storm.updatedPlan).toBe(plan);
  });
});
