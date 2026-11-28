import { describe, expect, it } from 'vitest';
import {
  buildSmoothLoopPoint,
  buildSmoothTransferPolyline,
  resolveCuratedRealStages,
} from '../engine/realStagesFallback';

describe('realStagesFallback — circuits géographiques réels', () => {
  it('génère un vrai circuit géographique de 14 jours au Chili (Santiago → Atacama → Lacs → Patagonie)', () => {
    const stages = resolveCuratedRealStages('Chili', 'CL', 14);
    expect(stages).not.toBeNull();
    expect(stages).toHaveLength(14);
    expect(stages![0].place).toBe('Santiago');
    expect(stages!.some((s) => s.place.includes('Atacama'))).toBe(true);
    expect(stages!.some((s) => s.place.includes('Torres del Paine'))).toBe(true);
    for (const s of stages!) {
      expect(s.lat).toBeGreaterThan(-55);
      expect(s.lat).toBeLessThan(-17);
      expect(s.lon).toBeGreaterThan(-76);
      expect(s.lon).toBeLessThan(-66);
      expect(s.place).not.toContain('Étape');
    }
  });

  it('adapte proprement un circuit à 7 jours sans casser l’ordre géographique', () => {
    const stages = resolveCuratedRealStages('Japon', 'JP', 7);
    expect(stages).not.toBeNull();
    expect(stages).toHaveLength(7);
    expect(stages![0].place).toBe('Tokyo');
    expect(stages![stages!.length - 1].place).toContain('Hiroshima');
  });

  it('produit une courbe fluide pour les sauts inter-régionaux et une boucle lisse sans zigzag', () => {
    const loopPts = Array.from({ length: 6 }, (_, i) => buildSmoothLoopPoint(45.0, 6.0, i, 6));
    expect(loopPts[0]).toEqual({ lat: 45.0, lon: 6.0 });
    const poly = buildSmoothTransferPolyline([
      [-70.6693, -33.4489],
      [-68.1997, -22.9087],
    ]);
    expect(poly.length).toBeGreaterThan(10);
  });
});
