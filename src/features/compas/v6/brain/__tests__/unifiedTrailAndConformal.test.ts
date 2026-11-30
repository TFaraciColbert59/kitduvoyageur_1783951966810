import { describe, expect, it } from 'vitest';
import {
  computeConformalEtaWindow,
  resolveNamedTrailCorridor,
  untangleRegionalStages,
} from '../unifiedTrailAndConformal';
import type { GroundTruthStage } from '../types';

function makeStage(day: number, name: string, lat: number, lon: number): GroundTruthStage {
  return {
    id: `st-${day}`,
    name,
    lat,
    lon,
    distanceKm: 18,
    elevationGainM: 450,
    elevationLossM: 420,
    maxAltitudeM: 900,
    sacGrade: 2,
    surface: 'trail',
    waterPointsCount: 2,
    maxDryStretchKm: 6,
    shelterAvailable: true,
    bivouacAllowed: true,
    resupplyAvailable: true,
    stayName: name,
    stayKind: 'hebergement',
    stayPriceEur: 70,
    source: 'seed_verified',
  };
}

describe('Chantier 1A — Unification Moteur (untangleStages, trailRoute OSM & Calibration Conforme P10/P90)', () => {
  it('untangleRegionalStages réordonne un circuit régional en zigzag et économise des centaines de km', () => {
    // Rennes -> Quimper (ouest) -> Saint-Malo (nord-est) -> Brest (extrême ouest) -> Vannes (sud)
    const zigzag = [
      makeStage(1, 'Rennes', 48.1173, -1.6778),
      makeStage(2, 'Quimper', 47.9975, -4.0979),
      makeStage(3, 'Saint-Malo', 48.6493, -2.0257),
      makeStage(4, 'Brest', 48.3904, -4.4861),
      makeStage(5, 'Vannes', 47.6582, -2.7608),
    ];

    const res = untangleRegionalStages(zigzag, { isWorldTour: false, isNamedLinearTrail: false });
    expect(res.reordered).toBe(true);
    expect(res.savedKm).toBeGreaterThan(100);
    // Départ et arrivée préservés
    expect(res.stages[0].name).toBe('Rennes');
    expect(res.stages[res.stages.length - 1].name).toBe('Vannes');
  });

  it('untangleRegionalStages ne touche jamais un sentier linéaire nommé (GR20) ni un Tour du monde', () => {
    const stages = [
      makeStage(1, 'Calenzana', 42.508, 8.855),
      makeStage(2, 'Ortu di u Piobbu', 42.463, 8.912),
      makeStage(3, 'Carrozzu', 42.431, 8.904),
      makeStage(4, 'Asco Stagnu', 42.404, 8.921),
    ];
    const linearRes = untangleRegionalStages(stages, { isWorldTour: false, isNamedLinearTrail: true });
    expect(linearRes.reordered).toBe(false);
    expect(linearRes.stages.map((s) => s.name)).toEqual(stages.map((s) => s.name));
  });

  it('computeConformalEtaWindow produit un intervalle [P10, P90] plus serré avec historique GPS et calcule le point de non-retour', () => {
    const cold = computeConformalEtaWindow({
      startTimeMin: 480, // 08h00
      estimatedDurationMin: 300, // 5h00 -> 13h00
      sunsetTimeMin: 1140, // 19h00
      sunsetSafetyMarginMin: 45,
      sessionCount: 0,
      hasHeartRate: false,
      routeType: 'alpine',
      recentEtaMaeRatio: 0.14,
    });

    const calibrated = computeConformalEtaWindow({
      startTimeMin: 480,
      estimatedDurationMin: 300,
      sunsetTimeMin: 1140,
      sunsetSafetyMarginMin: 45,
      sessionCount: 25,
      hasHeartRate: true,
      routeType: 'alpine',
      recentEtaMaeRatio: 0.05,
    });

    expect(cold.etaP10Min).toBeLessThan(cold.arrivalNominalMin);
    expect(cold.etaP90Min).toBeGreaterThan(cold.arrivalNominalMin);
    // L'incertitude P90-P10 se resserre nettement quand l'utilisateur a 25 sorties calibrées
    expect(calibrated.etaP90Min - calibrated.etaP10Min).toBeLessThan(
      cold.etaP90Min - cold.etaP10Min
    );
    // Le point de non-retour garantit de ne jamais dépasser sunset - marge
    expect(calibrated.turnaroundTimeMin).toBeLessThan(1140 - 45);
    expect(calibrated.turnaroundTimeMin).toBeGreaterThan(480);
  });

  it('resolveNamedTrailCorridor reconnaît les grands sentiers nommés (GR20, TMB, Kungsleden, Laugavegur)', () => {
    const gr20 = resolveNamedTrailCorridor('Corse', 'GR20 nord en 8 jours');
    expect(gr20).not.toBeNull();
    expect(gr20?.canonicalRef).toBe('GR20');
    expect(gr20?.overpassRefPattern).toMatch(/GR/);
    expect(gr20?.waypoints.length).toBeGreaterThanOrEqual(5);

    const tmb = resolveNamedTrailCorridor('Chamonix', 'Tour du Mont-Blanc en 9 jours');
    expect(tmb).not.toBeNull();
    expect(tmb?.canonicalRef).toBe('TMB');
    expect(tmb?.waypoints.length).toBeGreaterThanOrEqual(5);

    const kungs = resolveNamedTrailCorridor('Laponie', 'Trek Kungsleden Abisko 6 jours');
    expect(kungs).not.toBeNull();
    expect(kungs?.canonicalRef).toBe('KUNGSLEDEN');
  });
});
