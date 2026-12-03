import { LKDV_GEAR_TAXONOMY, queryGearItems } from '@/lib/materiel/taxonomy';
import type { CortexBlackboard, LkdvBrainAgent } from '../../cortex/types';

export interface GearWearItemInput {
  id: string;
  name: string;
  canonicalId?: string;
  usedKm: number;
  scaleEtaKm: number; // paramètre d'échelle Weibull (ex. 750 km chaussures trail)
  shapeBeta?: number; // paramètre de forme Weibull (défaut 2.4 = usure progressive)
}

export interface GearContextInput {
  basePackKg?: number;
  waterLiters?: number;
  daysToResupply?: number;
  stayKind?: 'bivouac' | 'refuge' | 'hotel';
  trackedWearItems?: GearWearItemInput[];
}

/**
 * Probabilité d'usure critique selon la loi de survie de Weibull :
 * F(x) = 1 - exp(-(x / eta)^beta)
 */
export function computeWeibullWearProbability(
  usedKm: number,
  scaleEtaKm: number,
  shapeBeta = 2.4
): number {
  if (usedKm <= 0 || scaleEtaKm <= 0) return 0;
  const f = 1 - Math.exp(-Math.pow(usedKm / scaleEtaKm, shapeBeta));
  return Math.round(Math.max(0, Math.min(1, f)) * 1000) / 1000;
}

/**
 * Agent 07 — Matériel, Kit Studio 3D & Cycle de Vie.
 * S'appuie exclusivement sur `LKDV_GEAR_TAXONOMY` (200 objets canoniques).
 */
export const gearKitLifecycleAgent: LkdvBrainAgent = {
  id: 'agent-07-gear-kit-lifecycle',
  version: '1.0.0',
  triggers: ['trip_plan', 'trip_check', 'gear_check', 'outing_completed'],
  solve(bb: CortexBlackboard): void {
    const gearCtx = (bb.context.gear as GearContextInput | undefined) ?? {};
    const baseKg = gearCtx.basePackKg ?? bb.twin.gear.basePackKg;
    const waterKg = gearCtx.waterLiters ?? 2.0;
    const foodKg = 0.65 * Math.max(0, gearCtx.daysToResupply ?? 1);
    const dynamicPackKg = Math.round((baseKg + waterKg + foodKg) * 100) / 100;

    bb.addFact({
      key: 'gear.dynamic_pack_kg',
      agentId: this.id,
      value: dynamicPackKg,
      confidence: 0.95,
      provenance: 'measured',
    });

    bb.addFact({
      key: 'gear.taxonomy_count',
      agentId: this.id,
      value: LKDV_GEAR_TAXONOMY.items.length,
      confidence: 1,
      provenance: 'capsule_gold',
    });

    // 1. Cohérence thermique duvet vs météo altitude (lu depuis Agent 02 sur le Tableau Noir)
    const nightMinC = bb.getFactValue<number>('weather.night_min_c');
    const bagComfortC = bb.twin.gear.sleepingBagComfortC;
    if (
      gearCtx.stayKind === 'bivouac' &&
      typeof nightMinC === 'number' &&
      typeof bagComfortC === 'number' &&
      nightMinC < bagComfortC - 3
    ) {
      bb.addVeto({
        code: 'gear_bag_under_rated',
        agentId: this.id,
        tier: 'safety',
        reason: `Nuit prévue à ${nightMinC} °C pour un duvet confort +${bagComfortC} °C.`,
      });
    }

    // 2. Détection d'usure critique Weibull (> 85 %) sur l'inventaire suivi
    for (const item of gearCtx.trackedWearItems ?? []) {
      const wearProb = computeWeibullWearProbability(item.usedKm, item.scaleEtaKm, item.shapeBeta ?? 2.4);
      if (wearProb >= 0.85) {
        const essentialMatches = queryGearItems({ necessities: ['vital', 'essentiel'] }).length;
        bb.addAction({
          id: `gear-wear-alert-${item.id}`,
          agentId: this.id,
          priority: 'high_value',
          headline: `Usure critique (${Math.round(wearProb * 100)} %) sur ${item.name}`,
          impactSummary: `${item.usedKm} km cumulés — vérifie ton équipement de remplacement avant le départ (${essentialMatches} vitaux référencés).`,
          score: 0.88,
          surface: 'kit_studio',
          patch: { flagGearItemId: item.id, wearProbability: wearProb },
        });
      }
    }
  },
};
