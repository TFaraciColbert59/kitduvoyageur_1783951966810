import { describe, expect, it } from 'vitest';
import { buildFusionKit } from '../engine/fusionGearEngine';
import type { UserFusionContext } from '../types';

describe('buildFusionKit', () => {
  it('détecte des bâtons de marche usés et intègre explicitement le prêt/location/vente d’un abonné', () => {
    const fusion: UserFusionContext = {
      userId: 'u-me',
      displayName: 'Tony',
      homeCity: 'Lyon',
      homeCountryCode: 'FR',
      inferredProfile: 'aventurier',
      inferredLevel: 'aguerri',
      favoriteActivities: ['hiking'],
      recentDestinations: [],
      clubNames: ['CAF Lyon'],
      inventory: [
        {
          id: 'inv-1',
          name: 'Bâtons de marche Black Diamond',
          brand: 'Black Diamond',
          category: 'Progression',
          weightG: 420,
          condition: 'usé',
          status: 'en_stock',
          isLent: false,
          maintenanceDueAt: null,
          expiryDate: null,
          quantity: 1,
        },
        {
          id: 'inv-2',
          name: 'Trousse de secours montagne',
          brand: 'Ortovox',
          category: 'Sécurité',
          weightG: 200,
          condition: 'bon',
          status: 'en_stock',
          isLent: false,
          maintenanceDueAt: null,
          expiryDate: '2026-11-01',
          quantity: 1,
        },
      ],
      socialListings: [
        {
          id: 'soc-1',
          ownerId: 'u-lucas',
          ownerName: 'Lucas',
          ownerAvatar: null,
          relation: 'abonne',
          itemName: 'Bâtons de marche Leki Carbone',
          brand: 'Leki',
          category: 'Progression',
          weightG: 360,
          condition: 'bon',
          listingMode: 'location',
          priceEur: 8,
        },
        {
          id: 'soc-2',
          ownerId: 'u-emma',
          ownerName: 'Emma',
          ownerAvatar: null,
          relation: 'abonne',
          itemName: 'Bâtons de marche TSL',
          brand: 'TSL',
          category: 'Progression',
          weightG: 400,
          condition: 'neuf',
          listingMode: 'pret',
          priceEur: null,
        },
      ],
      shopCatalog: [
        {
          id: 'shop-1',
          slug: 'batons-carbone',
          name: 'Bâtons Carbone Pro',
          brand: 'LKDV',
          category: 'Progression',
          weightG: 350,
          mode: 'achat',
          priceEur: 79,
          pricePerDay: null,
          image: null,
        },
      ],
    };

    const kit = buildFusionKit({
      activity: 'hiking',
      nights: 'refuge',
      durationDays: 3,
      startDate: '2026-12-05',
      fusion,
    });

    const poles = kit.find((k) => k.name.toLowerCase().includes('bâtons'));
    expect(poles).toBeDefined();
    expect(poles?.status).toBe('owned_worn');
    expect(poles?.alertMessage).toContain('usé');
    expect(poles?.socialOffers.length).toBe(2);
    // Le prêt gratuit passe avant la location
    expect(poles?.socialOffers[0].ownerName).toBe('Emma');
    expect(poles?.socialOffers[0].listingMode).toBe('pret');
    expect(poles?.explicitRecommendation).toContain('Emma');
    expect(poles?.explicitRecommendation).toContain('prêt gratuit');

    const firstAid = kit.find((k) => k.name.toLowerCase().includes('secours'));
    expect(firstAid?.status).toBe('owned_expired');
    expect(firstAid?.alertMessage).toContain('péremption');
  });
});
