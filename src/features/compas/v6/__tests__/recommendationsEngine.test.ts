import { describe, expect, it } from 'vitest';
import { buildPersonalizedRecommendations } from '../engine/recommendationsEngine';
import type { UserFusionContext } from '../types';

const emptyFusion: UserFusionContext = {
  userId: null,
  displayName: null,
  homeCity: null,
  homeCountryCode: null,
  inferredProfile: 'touriste',
  inferredLevel: 'debut',
  favoriteActivities: [],
  recentDestinations: [],
  clubNames: [],
  inventory: [],
  socialListings: [],
  shopCatalog: [],
};

describe('buildPersonalizedRecommendations', () => {
  it('retourne 4 recommandations grand public équilibrées pour un visiteur anonyme', () => {
    const recs = buildPersonalizedRecommendations(emptyFusion, '2026-11-28');
    expect(recs).toHaveLength(4);
    expect(recs[0].title).toContain('Andalousie');
    expect(recs.every((r) => r.prompt.length > 10 && r.reasonTag.length > 3)).toBe(true);
  });

  it('personnalise selon l’équipement bivouac et la ville de départ en été', () => {
    const recs = buildPersonalizedRecommendations(
      {
        ...emptyFusion,
        userId: 'u-1',
        homeCity: 'Lyon',
        inferredProfile: 'aventurier',
        clubNames: ['CAF Lyon'],
        inventory: [
          {
            id: '1',
            name: 'Tente Hubba NX',
            brand: 'MSR',
            category: 'Couchage',
            weightG: 1540,
            condition: 'bon',
            status: 'en_stock',
            isLent: false,
            maintenanceDueAt: null,
            expiryDate: null,
            quantity: 1,
          },
        ],
      },
      '2026-07-12'
    );

    expect(recs[0].id).toBe('rec-bivouac-gear');
    expect(recs[0].prompt).toContain('depuis Lyon');
    expect(recs[3].reasonTag).toContain('CAF Lyon');
  });
});
