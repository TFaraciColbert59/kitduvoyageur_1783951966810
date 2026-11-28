import { describe, expect, it } from 'vitest';
import { resolveIntentWithDeductions } from '../engine/deductionEngine';
import type { UserFusionContext } from '../types';

const baseFusion: UserFusionContext = {
  userId: 'u-1',
  displayName: 'Alex',
  homeCity: 'Lyon',
  homeCountryCode: 'FR',
  inferredProfile: 'polyvalent',
  inferredLevel: 'regulier',
  favoriteActivities: ['hiking'],
  recentDestinations: [],
  clubNames: [],
  inventory: [],
  socialListings: [],
  shopCatalog: [],
};

describe('resolveIntentWithDeductions', () => {
  it('ne bloque jamais sur un prompt vague et déduit tous les champs manquants explicitement', () => {
    const res = resolveIntentWithDeductions({
      prompt: 'Je veux partir au soleil quelques jours',
      extractedActions: [],
      hardSettings: {},
      fusion: { ...baseFusion, inferredProfile: 'touriste', favoriteActivities: [] },
      todayIso: '2026-11-28',
    });

    expect(res.destination).toBe('Andalousie');
    expect(res.origin).toBe('Lyon');
    expect(res.durationDays).toBeGreaterThanOrEqual(2);
    expect(res.startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(res.endDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(res.partySize).toBe(1);
    expect(res.deductions.length).toBeGreaterThanOrEqual(3);
    expect(res.deductions.some((d) => d.key === 'origin' && d.value === 'Lyon')).toBe(true);
    expect(res.deductions.some((d) => d.key === 'destination')).toBe(true);
  });

  it('donne priorité absolue aux réglages en dur sur les actions extraites et le profil', () => {
    const res = resolveIntentWithDeductions({
      prompt: 'Week-end rando dans le Vercors',
      extractedActions: [
        { type: 'set_destination', place: 'Vercors' },
        { type: 'set_duration', days: 2, hours: null },
        { type: 'set_party_size', count: 2 },
      ],
      hardSettings: {
        destination: 'Corse',
        origin: 'Marseille',
        startDate: '2026-12-10',
        endDate: '2026-12-15',
        partySize: 4,
        activity: 'trekking',
        nights: 'refuge',
        budgetEur: 900,
        carFree: true,
      },
      fusion: baseFusion,
      todayIso: '2026-11-28',
    });

    expect(res.destination).toBe('Corse');
    expect(res.origin).toBe('Marseille');
    expect(res.durationDays).toBe(6);
    expect(res.partySize).toBe(4);
    expect(res.activity).toBe('trekking');
    expect(res.nights).toBe('refuge');
    expect(res.budgetEur).toBe(900);
    expect(res.carFree).toBe(true);
  });
});
