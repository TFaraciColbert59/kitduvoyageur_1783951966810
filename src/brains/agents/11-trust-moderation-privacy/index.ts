import { blurSensitiveCoordinate250m } from '../../geo-cells/geoCellCache';
import type { CortexBlackboard, LkdvBrainAgent } from '../../cortex/types';

export interface TrustPrivacyCheckInput {
  segmentAttempt?: {
    sport: 'foot' | 'bike' | 'ski';
    avgSpeedKmh: number;
    vamMPerHour?: number;
  };
  proposedPublicSpot?: {
    kind: 'bivouac' | 'trailhead' | 'refuge';
    lat: number;
    lon: number;
    insideUserPrivacyZone?: boolean;
  };
}

/**
 * Agent 11 — Confiance, Modération, Anti-Triche & Vie Privée (Verrou final du Tableau Noir).
 */
export const trustModerationPrivacyAgent: LkdvBrainAgent = {
  id: 'agent-11-trust-moderation-privacy',
  version: '1.0.0',
  triggers: ['outing_completed', 'moderation_check', 'trip_check', 'story_draft'],
  solve(bb: CortexBlackboard): void {
    const check = bb.context.trustCheck as TrustPrivacyCheckInput | undefined;
    if (!check) return;

    // 1. Anti-triche cinématique multi-sports
    if (check.segmentAttempt) {
      const { sport, avgSpeedKmh, vamMPerHour = 0 } = check.segmentAttempt;
      const impossibleFoot = sport === 'foot' && (avgSpeedKmh > 24 || vamMPerHour > 2200);
      const impossibleBike = sport === 'bike' && avgSpeedKmh > 78;
      if (impossibleFoot || impossibleBike) {
        bb.addVeto({
          code: 'trust_anticheat_flagged',
          agentId: this.id,
          tier: 'legality',
          reason: `Chrono segment hors limites physiques (${sport}: ${avgSpeedKmh} km/h, VAM ${vamMPerHour} m/h).`,
        });
      }
    }

    // 2. Verrou vie privée spatiale (epzEngine + floutage >= 250 m des bivouacs sauvages)
    if (check.proposedPublicSpot) {
      const spot = check.proposedPublicSpot;
      if (spot.insideUserPrivacyZone) {
        bb.addVeto({
          code: 'privacy_epz_blocked',
          agentId: this.id,
          tier: 'legality',
          reason: 'Coordonnée située dans une zone de confidentialité utilisateur (EPZ) — publication bloquée.',
        });
      } else if (spot.kind === 'bivouac') {
        const blurred = blurSensitiveCoordinate250m(spot.lat, spot.lon);
        bb.addFact({
          key: 'privacy.sanitized_spot',
          agentId: this.id,
          value: blurred,
          confidence: 1,
          provenance: 'measured',
        });
      }
    }
  },
};
