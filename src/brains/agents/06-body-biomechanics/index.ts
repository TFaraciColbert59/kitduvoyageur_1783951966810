import type { CortexBlackboard, LkdvBrainAgent } from '../../cortex/types';

export interface BodyBiomechanicsInput {
  prevMetabolicFatigue?: number; // 0..1
  prevEccentricDoms?: number; // 0..1
  descentM?: number;
  elevationGainM?: number;
  sleepQualityFactor?: number; // 0.55 (bivouac froid) .. 1.0 (hôtel)
  prevSleepAltitudeM?: number;
  nextSleepAltitudeM?: number;
  groupMinFlatKmh?: number;
}

export interface CoupledFatigueResult {
  metabolicFatigue: number;
  eccentricDoms: number;
  totalFatigueIndex: number;
  effectiveFlatKmh: number;
}

/**
 * Modèle de fatigue multi-jours à double compartiment (Banister métabolique 18h + DOMS excentrique 60h).
 */
export function computeTwoCompartmentFatigue(params: {
  prevMet: number;
  prevEcc: number;
  descentM: number;
  elevationGainM: number;
  packKg: number;
  sleepQualityRho: number;
  baseFlatKmh: number;
}): CoupledFatigueResult {
  const rho = Math.max(0.55, Math.min(1.0, params.sleepQualityRho));
  const restHours = 12;
  const metDecay = Math.exp(-(restHours * rho) / 18);
  const eccDecay = Math.exp(-(restHours * rho) / 60);

  const metLoad = Math.min(0.6, (params.elevationGainM / 1800) * (1 + params.packKg / 50));
  const eccLoad = Math.min(0.65, Math.pow(Math.max(0, params.descentM) / 1000, 1.25) * 0.28 * (1 + params.packKg / 65));

  const metabolicFatigue = Math.min(1, Math.round((params.prevMet * metDecay + metLoad) * 1000) / 1000);
  const eccentricDoms = Math.min(1, Math.round((params.prevEcc * eccDecay + eccLoad) * 1000) / 1000);
  const totalFatigueIndex = Math.round((0.55 * metabolicFatigue + 0.45 * eccentricDoms) * 1000) / 1000;
  const effectiveFlatKmh = Math.round(params.baseFlatKmh * Math.max(0.65, 1 - totalFatigueIndex * 0.25) * 100) / 100;

  return { metabolicFatigue, eccentricDoms, totalFatigueIndex, effectiveFlatKmh };
}

/**
 * Agent 06 — Corps, Biomécanique & Capteurs (48 sports).
 * 100 % Marche 1 locale/serveur (zéro donnée santé envoyée vers un LLM externe).
 */
export const bodyBiomechanicsAgent: LkdvBrainAgent = {
  id: 'agent-06-body-biomechanics',
  version: '1.0.0',
  triggers: ['trip_plan', 'trip_check', 'live_gps', 'outing_completed'],
  solve(bb: CortexBlackboard): void {
    const body = bb.context.body as BodyBiomechanicsInput | undefined;
    if (!body) return;

    const packKg = bb.getFactValue<number>('gear.dynamic_pack_kg') ?? bb.twin.gear.basePackKg;
    // Règle de cordée : maillon contraignant si en groupe
    const baseFlatKmh =
      typeof body.groupMinFlatKmh === 'number'
        ? Math.min(bb.twin.localMetrics.avgFlatKmh, body.groupMinFlatKmh)
        : bb.twin.localMetrics.avgFlatKmh;

    const fatigue = computeTwoCompartmentFatigue({
      prevMet: body.prevMetabolicFatigue ?? 0.15,
      prevEcc: body.prevEccentricDoms ?? 0.1,
      descentM: body.descentM ?? 600,
      elevationGainM: body.elevationGainM ?? 600,
      packKg,
      sleepQualityRho: body.sleepQualityFactor ?? 0.85,
      baseFlatKmh,
    });

    bb.addFact({
      key: 'body.coupled_fatigue',
      agentId: this.id,
      value: fatigue,
      confidence: bb.twin.localMetrics.sessionCount >= 5 ? 0.91 : 0.74,
      provenance: bb.twin.localMetrics.sessionCount >= 5 ? 'measured' : 'estimated',
    });

    // Acclimatation altitude UIAA/WMS : max +500 m de couchage/nuit au-dessus de 3 000 m
    if (
      typeof body.nextSleepAltitudeM === 'number' &&
      body.nextSleepAltitudeM >= 3000 &&
      typeof body.prevSleepAltitudeM === 'number' &&
      body.nextSleepAltitudeM - body.prevSleepAltitudeM > 500
    ) {
      const delta = Math.round(body.nextSleepAltitudeM - body.prevSleepAltitudeM);
      bb.addVeto({
        code: 'body_acclimatation_breach',
        agentId: this.id,
        tier: 'safety',
        reason: `Gain d'altitude de couchage +${delta} m (> 500 m/nuit au-dessus de 3 000 m, règle UIAA).`,
      });
      bb.addAction({
        id: 'body-insert-acclimatation-night',
        agentId: this.id,
        resolvesVetoCode: 'body_acclimatation_breach',
        priority: 'safety',
        headline: 'Insérer un palier d’acclimatation intermédiaire',
        impactSummary: `Limite le gain nocturne à +500 m/nuit (actuellement +${delta} m) pour prévenir le MAM.`,
        score: 0.97,
        surface: bb.surface,
        patch: { insertAcclimatationStage: true, maxSleepAltitudeM: body.prevSleepAltitudeM + 500 },
      });
    } else if (fatigue.totalFatigueIndex >= 0.75) {
      bb.addAction({
        id: 'body-lighten-next-day',
        agentId: this.id,
        priority: 'high_value',
        headline: 'Alléger l’étape suivante de -25 % (DOMS cumulés élevés)',
        impactSummary: `Indice fatigue ${Math.round(fatigue.totalFatigueIndex * 100)} % après fort dénivelé négatif.`,
        score: 0.86,
        surface: bb.surface,
        patch: { routeRole: 'gentle', targetDistanceMultiplier: 0.75 },
      });
    }
  },
};
