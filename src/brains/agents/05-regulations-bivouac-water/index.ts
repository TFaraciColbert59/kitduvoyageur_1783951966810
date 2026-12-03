import { resolveCanonicalGearItem } from '@/lib/materiel/taxonomy';
import type { CortexBlackboard, LkdvBrainAgent } from '../../cortex/types';

export interface RegulationsContextInput {
  parkBivouacRule?: 'allowed' | 'hourly_19_9' | 'forbidden' | 'nordic_right_to_roam';
  stayKind?: 'bivouac' | 'refuge' | 'hotel';
  waterGapHours?: number;
  carryCapacityLiters?: number;
  ambientTempC?: number;
  transportMode?: 'trail' | 'bike' | 'car' | 'train' | 'ferry' | 'flight';
  packedGearNames?: string[];
}

/**
 * Agent 05 — Réglementation, Bivouac Légal, Eau & Formalités (dont règles cabine avion IATA).
 */
export const regulationsBivouacWaterAgent: LkdvBrainAgent = {
  id: 'agent-05-regulations-bivouac-water',
  version: '1.0.0',
  triggers: ['trip_plan', 'trip_check', 'gear_check', 'fuzzy_intent'],
  solve(bb: CortexBlackboard): void {
    const reg = bb.context.regulations as RegulationsContextInput | undefined;
    if (!reg) return;

    // 1. Légalité du bivouac en Parc National / Réserve
    if (reg.stayKind === 'bivouac' && reg.parkBivouacRule === 'forbidden') {
      bb.addVeto({
        code: 'regulations_bivouac_forbidden',
        agentId: this.id,
        tier: 'legality',
        reason: 'Bivouac strictement interdit dans ce cœur de parc ou cette réserve.',
      });
      bb.addAction({
        id: 'regulations-move-outside-park',
        agentId: this.id,
        resolvesVetoCode: 'regulations_bivouac_forbidden',
        priority: 'safety',
        headline: 'Déplacer la nuitée vers le refuge ou l’aire autorisée hors réserve',
        impactSummary: 'Évite toute infraction environnementale et amende sur zone protégée.',
        score: 0.96,
        surface: bb.surface,
        patch: { stayKind: 'refuge', respectParkBoundary: true },
      });
    }

    // 2. Invariant autonomie hydrique entre deux sources fiables
    if (typeof reg.waterGapHours === 'number' && reg.waterGapHours > 0) {
      const tempC = reg.ambientTempC ?? bb.getFactValue<number>('weather.night_min_c') ?? 18;
      const litersPerHour = tempC >= 28 ? 0.75 : tempC >= 20 ? 0.55 : 0.4;
      const requiredL = Math.round(reg.waterGapHours * litersPerHour * 10) / 10;
      const capacityL = reg.carryCapacityLiters ?? 2.5;

      bb.addFact({
        key: 'regulations.water_autonomy',
        agentId: this.id,
        value: { requiredL, capacityL, deficitL: Math.max(0, Math.round((requiredL - capacityL) * 10) / 10) },
        confidence: 0.9,
        provenance: 'estimated',
      });

      if (requiredL > capacityL) {
        bb.addVeto({
          code: 'regulations_water_deficit',
          agentId: this.id,
          tier: 'safety',
          reason: `Besoin hydrique estimé ${requiredL} L > capacité d'emport ${capacityL} L sur ce tronçon sec.`,
        });
        bb.addAction({
          id: 'regulations-add-water-resupply',
          agentId: this.id,
          resolvesVetoCode: 'regulations_water_deficit',
          priority: 'safety',
          headline: `Ajouter un ravitaillement eau ou +${Math.ceil(requiredL - capacityL)} L d’emport`,
          impactSummary: `Tronçon sec de ${reg.waterGapHours}h nécessitant ${requiredL} L.`,
          score: 0.95,
          surface: bb.surface,
          patch: { addWaterResupplyStop: true, recommendedCarryLiters: Math.ceil(requiredL) },
        });
      }
    }

    // 3. Règles cabine avion IATA via LKDV_GEAR_TAXONOMY (`cabinAllowed`)
    if (reg.transportMode === 'flight' && Array.isArray(reg.packedGearNames) && reg.packedGearNames.length > 0) {
      const blockedCabin: string[] = [];
      for (const name of reg.packedGearNames) {
        const canonical = resolveCanonicalGearItem(name);
        if (
          canonical &&
          (canonical.cabinAllowed === 'soute_uniquement' || canonical.cabinAllowed === 'reglemente')
        ) {
          blockedCabin.push(canonical.label);
        }
      }
      if (blockedCabin.length > 0) {
        bb.addFact({
          key: 'regulations.iata_cabin_blocked',
          agentId: this.id,
          value: blockedCabin,
          confidence: 0.98,
          provenance: 'capsule_gold',
        });
        bb.addAction({
          id: 'regulations-iata-hold-luggage',
          agentId: this.id,
          priority: 'high_value',
          headline: `Alerte cabine avion : ${blockedCabin.slice(0, 2).join(', ')}`,
          impactSummary: 'Passer en bagage soute ou prévoir l’achat local (ex. cartouche gaz) à l’arrivée.',
          score: 0.89,
          surface: bb.surface,
          patch: { iataBlockedItems: blockedCabin },
        });
      }
    }
  },
};
