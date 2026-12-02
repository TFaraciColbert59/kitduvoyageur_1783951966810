import type { CortexBlackboard, LkdvBrainAgent } from '../../cortex/types';

export interface LiveSafetyInput {
  lat: number;
  lon: number;
  altitudeM?: number;
  batteryPct?: number;
  speedKmh?: number;
  highSpeedDurationSec?: number;
  sportFamily?: 'foot' | 'bike' | 'car' | 'ski';
  offTrackMeters?: number;
}

export interface OfflineSosCoordinateCard {
  dd: string;
  dms: string;
  altitudeM: number;
  batteryPct: number;
  sms114Body: string;
}

function toDms(value: number, posHemisphere: string, negHemisphere: string): string {
  const hem = value >= 0 ? posHemisphere : negHemisphere;
  const abs = Math.abs(value);
  const deg = Math.floor(abs);
  const minFloat = (abs - deg) * 60;
  const min = Math.floor(minFloat);
  const sec = Math.round((minFloat - min) * 600) / 10;
  return `${deg}°${String(min).padStart(2, '0')}'${sec.toFixed(1)}"${hem}`;
}

/**
 * Formate une fiche SOS 112 / SMS 114 satellite 100 % hors-ligne.
 */
export function buildOfflineSosCard(input: {
  lat: number;
  lon: number;
  altitudeM?: number;
  batteryPct?: number;
}): OfflineSosCoordinateCard {
  const alt = Math.round(input.altitudeM ?? 0);
  const bat = Math.round(input.batteryPct ?? 100);
  const dd = `${input.lat.toFixed(5)}, ${input.lon.toFixed(5)}`;
  const dms = `${toDms(input.lat, 'N', 'S')} ${toDms(input.lon, 'E', 'W')}`;
  return {
    dd,
    dms,
    altitudeM: alt,
    batteryPct: bat,
    sms114Body: `SOS LKDV GPS ${dd} (${dms}) ALT ${alt}m BAT ${bat}%`,
  };
}

/**
 * Agent 08 — Sécurité Terrain, Waze Outdoor & SOS (100 % offline-capable).
 */
export const safetySosLiveAgent: LkdvBrainAgent = {
  id: 'agent-08-safety-sos-live',
  version: '1.0.0',
  triggers: ['live_gps', 'trip_check'],
  solve(bb: CortexBlackboard): void {
    const live = bb.context.liveSafety as LiveSafetyInput | undefined;
    if (!live || !Number.isFinite(live.lat) || !Number.isFinite(live.lon)) return;

    const sosCard = buildOfflineSosCard(live);
    bb.addFact({
      key: 'safety.offline_sos_card',
      agentId: this.id,
      value: sosCard,
      confidence: 1,
      provenance: 'measured',
    });

    // Mode Survie batterie < 15 %
    if (typeof live.batteryPct === 'number' && live.batteryPct <= 15) {
      bb.addVeto({
        code: 'safety_low_battery_survival',
        agentId: this.id,
        tier: 'safety',
        reason: `Batterie critique (${live.batteryPct} %) en sortie active.`,
      });
      bb.addAction({
        id: 'safety-enable-survival-mode',
        agentId: this.id,
        resolvesVetoCode: 'safety_low_battery_survival',
        priority: 'safety',
        headline: 'Activer le Mode Survie batterie (GPS éco + ping Beacon)',
        impactSummary: `Batterie à ${live.batteryPct} % : coupe la 3D et prolonge l’autonomie jusqu’à l’arrivée.`,
        score: 0.99,
        surface: 'explorer',
        patch: { survivalMode: true, gpsIntervalSec: 15, sendBeaconPing: true },
      });
    }

    // Détection oubli d'arrêt en voiture (> 35 km/h >= 45 s sur sport pédestre)
    if (
      (live.sportFamily ?? 'foot') === 'foot' &&
      (live.speedKmh ?? 0) > 35 &&
      (live.highSpeedDurationSec ?? 0) >= 45
    ) {
      bb.addAction({
        id: 'safety-crop-vehicle-segment',
        agentId: this.id,
        priority: 'high_value',
        headline: 'Trajet en voiture détecté : couper la fin de trace ?',
        impactSummary: `Vitesse ${Math.round(live.speedKmh ?? 0)} km/h détectée sur sport pédestre — protège tes records et ton XP.`,
        score: 0.91,
        surface: 'explorer',
        patch: { promptVehicleCrop: true },
      });
    }
  },
};
