import { describe, expect, it } from 'vitest';
import { computeTripBiomechanicsRust } from '../engine/rustBiomechanics';

describe('computeTripBiomechanicsRust (Rust/WASM lkdv-route-core)', () => {
  it('exécute le noyau Rust/WASM et calcule durée, pénalité sac et kcal', async () => {
    const res = await computeTripBiomechanicsRust({
      activity: 'hiking',
      level: 'regulier',
      days: [
        {
          day: 1,
          date: '2026-12-05',
          title: 'Villard-de-Lans → Corrençon',
          from: 'Lyon',
          to: 'Corrençon',
          lat: 45.03,
          lon: 5.52,
          distanceKm: 14,
          elevationGainM: 650,
          move: 'marche',
          stayName: 'Refuge de la Combe',
          stayKind: 'refuge',
          stayPriceEur: 52,
          notes: null,
        },
        {
          day: 2,
          date: '2026-12-06',
          title: 'Corrençon → Gresse-en-Vercors',
          from: 'Corrençon',
          to: 'Gresse-en-Vercors',
          lat: 44.9,
          lon: 5.56,
          distanceKm: 16,
          elevationGainM: 720,
          move: 'marche',
          stayName: null,
          stayKind: 'refuge',
          stayPriceEur: null,
          notes: null,
        },
      ],
      kit: [
        {
          id: 'k1',
          name: 'Sac à dos + bivouac',
          category: 'Portage',
          priority: 'essentiel',
          weightG: 8500,
          quantity: 1,
          packed: false,
          status: 'owned_ok',
          ownedItemName: 'Sac 45L',
          ownedCondition: 'bon',
          alertMessage: null,
          socialOffers: [],
          shopOffer: null,
          explicitRecommendation: null,
        },
      ],
    });

    expect(res).not.toBeNull();
    expect(res?.engineUsed).toBe('rust_wasm_local');
    expect(res?.totalDurationMin).toBeGreaterThan(120);
    expect(res?.totalKcal).toBeGreaterThan(500);
    expect(res?.packWeightKg).toBe(8.5);
  });
});
