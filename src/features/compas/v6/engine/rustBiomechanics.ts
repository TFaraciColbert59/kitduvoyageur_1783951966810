import { executeRoutingKernel, modeToKernelCode } from '@/features/explorer-v2/routing/wasmBridge';
import {
  SURFACE_DIRT_TRAIL,
  SURFACE_PAVED,
  type CompactCorridorGraph,
  type RoutingTravelMode,
} from '@/features/explorer-v2/routing/types';
import type { CompasActivity } from '../../engine/compasModel';
import type { CompasV6Day, FusionKitItem } from '../types';

export interface CompasRustBiomechanics {
  engineUsed: 'rust_wasm_local' | 'ts_parity_local';
  computeTimeMs: number;
  totalDurationMin: number;
  packPenaltyMin: number;
  totalKcal: number;
  packWeightKg: number;
}

function mapActivityToRoutingMode(activity: CompasActivity): RoutingTravelMode {
  if (activity === 'cycling') return 'velo';
  if (activity === 'trail' || activity === 'running') return 'trail';
  if (activity === 'ski') return 'ski';
  if (activity === 'water') return 'kayak';
  return 'rando';
}

/**
 * Calcule la biomécanique réelle du voyage (durée totale, pénalité poids du sac, kcal)
 * directement via le noyau Rust/WASM `crates/lkdv-route-core` (`public/wasm/lkdv_route_core.wasm`).
 */
export async function computeTripBiomechanicsRust(input: {
  days: CompasV6Day[];
  kit: FusionKitItem[];
  activity: CompasActivity;
  level: 'debut' | 'regulier' | 'aguerri';
}): Promise<CompasRustBiomechanics | null> {
  if (input.days.length === 0) return null;

  const packGrams = input.kit.reduce((sum, item) => sum + (item.weightG ?? 0) * item.quantity, 0);
  const packWeightKg = Math.round((packGrams / 1000) * 10) / 10;

  const isOutdoor = ['hiking', 'trekking', 'bivouac', 'trail', 'cycling', 'mountaineering', 'ski'].includes(
    input.activity
  );

  // Construire le graphe de corridor compact des étapes (N+1 nœuds, N arêtes)
  const nodes: CompactCorridorGraph['nodes'] = [];
  const edges: CompactCorridorGraph['edges'] = [];

  const first = input.days[0];
  nodes.push({
    lat: first.lat ?? 45.18,
    lon: first.lon ?? 5.72,
    eleM: isOutdoor ? 900 : 120,
    poiFlags: 1,
  });

  let currentEle = isOutdoor ? 900 : 120;
  for (let i = 0; i < input.days.length; i++) {
    const d = input.days[i];
    const rawDistM = Math.max(1000, (d.distanceKm ?? 8) * 1000);
    // Sur roadtrip/vanlife/citytrip/cultural/beach, on mesure l'effort piéton d'exploration sur place (jamais 270 km d'autoroute à pied !)
    const distM = isOutdoor
      ? rawDistM
      : input.activity === 'roadtrip' || input.activity === 'vanlife'
        ? Math.min(7_500, Math.max(3_500, rawDistM * 0.08))
        : Math.min(11_000, Math.max(3_500, rawDistM));
    const rawDplusM = Math.max(0, d.elevationGainM ?? (isOutdoor ? 450 : 60));
    const dplusM = isOutdoor ? rawDplusM : Math.min(180, rawDplusM);
    const dminusM = Math.round(dplusM * 0.85);
    currentEle = Math.max(50, currentEle + Math.round((dplusM - dminusM) * 0.4));

    nodes.push({
      lat: d.lat ?? 45.18 + (i + 1) * 0.04,
      lon: d.lon ?? 5.72 + (i + 1) * 0.03,
      eleM: currentEle,
      poiFlags: d.stayName ? 3 : 1,
    });

    const isBike = input.activity === 'cycling';
    edges.push({
      from: i,
      to: i + 1,
      lengthM: distM,
      dplusM,
      dminusM,
      maxSlopeDeg: isBike ? 6 : isOutdoor ? 16 : 4,
      surface: isBike || !isOutdoor ? SURFACE_PAVED : SURFACE_DIRT_TRAIL,
      sacGrade: isBike ? 0 : isOutdoor ? (input.level === 'aguerri' ? 3 : 2) : 1,
      mtbGrade: 0,
      wwGrade: 0,
      flags: 0,
      hazardFlags: 0,
    });
  }

  const graph: CompactCorridorGraph = {
    version: 1,
    nodes,
    edges,
    fetchedAtIso: new Date().toISOString(),
    source: 'hybrid_external',
  };

  const flatSpeedKmh =
    input.activity === 'cycling'
      ? input.level === 'aguerri'
        ? 22
        : 16
      : input.level === 'aguerri'
        ? 5.2
        : input.level === 'debut'
          ? 3.8
          : 4.5;

  const res = await executeRoutingKernel(graph, 0, nodes.length - 1, {
    modeCode: modeToKernelCode(mapActivityToRoutingMode(input.activity)),
    priorityCode: 0,
    mobilityCode: 0,
    capFlags: 0,
    sacMaxGrade: input.level === 'aguerri' ? 5 : 3,
    mtbMaxGrade: 3,
    wwMaxGrade: 2,
    avalancheBra: 0,
    envFlags: 0,
    bodyWeightKg: 72,
    packWeightKg: Math.min(25, Math.max(1, packWeightKg || 6)),
    flatSpeedKmh,
    ascentMPerH: input.level === 'aguerri' ? 480 : input.level === 'debut' ? 280 : 360,
    speedPercentile: 50,
    vo2max: input.level === 'aguerri' ? 54 : input.level === 'debut' ? 38 : 46,
    readinessScore: 80,
    acclimCeilingM: 3200,
    windKmh: 12,
    ridgeWindKmh: 20,
    precipMmH: 0,
    snowDepthCm: 0,
    freezingLevelM: 3000,
    tempC: 16,
  });

  const best = res.routes[0];
  if (!best) return null;

  return {
    engineUsed: res.engineUsed,
    computeTimeMs: res.computeTimeMs,
    totalDurationMin: Math.round(best.durationSec / 60),
    packPenaltyMin: Math.round(best.packDeltaSec / 60),
    totalKcal: Math.round(best.kcal),
    packWeightKg,
  };
}
