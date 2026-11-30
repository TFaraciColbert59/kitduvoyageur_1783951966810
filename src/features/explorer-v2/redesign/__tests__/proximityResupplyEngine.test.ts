import { describe, expect, it } from 'vitest';
import { evaluateProximityOpportunities } from '../proximityResupplyEngine';
import type { PoiItem } from '../../data/hooks';

describe('proximityResupplyEngine', () => {
  const anchor: [number, number] = [2.53, 44.31];

  it('triggers water resupply alert when predictive deficit exists on planned route', () => {
    const pois: PoiItem[] = [
      {
        id: 'spring-1',
        name: 'Source de la Calmette',
        kind: 'water',
        subtype: 'spring',
        lat: 44.312,
        lon: 2.531,
        ele_m: 610,
      } as PoiItem,
    ];

    const opps = evaluateProximityOpportunities({
      anchor,
      pois,
      isOutingActive: true,
      elapsedMin: 90,
      distanceDoneKm: 6,
      plannedDistanceKm: 20,
      plannedGainM: 600,
      carriedWaterL: 1.5,
    });

    expect(opps).toHaveLength(1);
    expect(opps[0].kind).toBe('resupply_water');
    expect(opps[0].reason).toContain('Eau');
  });

  it('triggers shop resupply when pack is missing resources', () => {
    const pois: PoiItem[] = [
      {
        id: 'shop-1',
        name: 'Épicerie du Bourg',
        kind: 'shop',
        subtype: 'grocery',
        lat: 44.313,
        lon: 2.532,
        ele_m: null,
      } as PoiItem,
    ];

    const opps = evaluateProximityOpportunities({
      anchor,
      pois,
      isOutingActive: false,
      missingResources: ['Eau', 'Frontale'],
    });

    expect(opps).toHaveLength(1);
    expect(opps[0].kind).toBe('resupply_shop');
    expect(opps[0].reason).toContain('Manque au sac');
  });

  it('surfaces nearby remarkable viewpoints and summits within 700 m', () => {
    const pois: PoiItem[] = [
      {
        id: 'summit-1',
        name: 'Puech de Montredon',
        kind: 'summit',
        subtype: 'peak',
        lat: 44.311,
        lon: 2.531,
        ele_m: 602,
      } as PoiItem,
      {
        id: 'far-summit',
        name: 'Sommet Lointain',
        kind: 'summit',
        subtype: 'peak',
        lat: 44.5,
        lon: 2.7,
        ele_m: 900,
      } as PoiItem,
    ];

    const opps = evaluateProximityOpportunities({
      anchor,
      pois,
      isOutingActive: false,
    });

    expect(opps).toHaveLength(1);
    expect(opps[0].kind).toBe('landmark');
    expect(opps[0].title).toContain('602 m');
  });
});
