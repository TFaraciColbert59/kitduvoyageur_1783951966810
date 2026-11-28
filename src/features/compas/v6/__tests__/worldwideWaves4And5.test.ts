import { describe, expect, it } from 'vitest';
import { parseIntentRules } from '../../engine/intent';
import { resolveIntentWithDeductions } from '../engine/deductionEngine';
import { buildFusionKit } from '../engine/fusionGearEngine';
import {
  assembleRealWorldEconomicsAndSafety,
  estimateDestinationAltitudeM,
  isTropicalCountry,
} from '../engine/realPlanAssembler';
import { computeTripBiomechanicsRust } from '../engine/rustBiomechanics';
import type { CompasV6Day, UserFusionContext } from '../types';

function makeClubFusion(idx: number): UserFusionContext {
  return {
    userId: `u-w4-${idx}`,
    displayName: 'Alpiniste',
    homeCity: 'Grenoble',
    homeCountryCode: 'FR',
    inferredProfile: 'aventurier',
    inferredLevel: 'aguerri',
    favoriteActivities: ['trekking'],
    recentDestinations: ['Vercors'],
    clubNames: ['CAF Grenoble'],
    inventory: [
      {
        id: 'inv-tent',
        name: 'Tente 2 places MSR',
        brand: 'MSR',
        category: 'Couchage',
        weightG: 1600,
        condition: 'abîmé',
        status: 'en_stock',
        isLent: false,
        maintenanceDueAt: null,
        expiryDate: null,
        quantity: 1,
      },
      {
        id: 'inv-poles',
        name: 'Bâtons de marche',
        brand: 'Leki',
        category: 'Progression',
        weightG: 400,
        condition: 'bon',
        status: 'en_pret',
        isLent: true,
        maintenanceDueAt: null,
        expiryDate: null,
        quantity: 1,
      },
    ],
    socialListings: [
      {
        id: 'club-tent',
        ownerId: 'u-club-1',
        ownerName: 'Thomas',
        ownerAvatar: null,
        relation: 'club',
        clubName: 'CAF Grenoble',
        itemName: 'Tente 3 saisons Big Agnes',
        brand: 'Big Agnes',
        category: 'Couchage',
        weightG: 1250,
        condition: 'neuf',
        listingMode: 'pret',
        priceEur: null,
      },
      {
        id: 'club-poles',
        ownerId: 'u-club-2',
        ownerName: 'Julie',
        ownerAvatar: null,
        relation: 'club',
        clubName: 'CAF Grenoble',
        itemName: 'Bâtons de marche Black Diamond',
        brand: 'Black Diamond',
        category: 'Progression',
        weightG: 370,
        condition: 'bon',
        listingMode: 'location',
        priceEur: 5,
      },
    ],
    shopCatalog: [],
  };
}

describe('Compas V6 — Vagues 4 & 5 (200 scénarios avancés : club gear, FX, alertes budget, DEM altitude, cas extrêmes)', () => {
  it('Vague 4 : 100 scénarios combinant matériel de club, FX live, alerte budget cible, alertes officielles et altitude DEM', () => {
    const errors: string[] = [];
    const fxCases = [
      { dest: 'Bhoutan Paro', cc: 'BT', lat: 27.43, lon: 89.41, altM: 3400, cur: 'BTN', rate: 90.5 },
      { dest: 'Éthiopie Simien', cc: 'ET', lat: 13.25, lon: 38.07, altM: 3800, cur: 'ETB', rate: 135.0 },
      { dest: 'Colorado Rockies', cc: 'US', lat: 39.55, lon: -105.78, altM: 3200, cur: 'USD', rate: 1.08 },
      { dest: 'Tokyo', cc: 'JP', lat: 35.68, lon: 139.76, altM: 80, cur: 'JPY', rate: 162.4 },
      { dest: 'Zermatt', cc: 'CH', lat: 46.02, lon: 7.75, altM: 2900, cur: 'CHF', rate: 0.94 },
    ];

    for (let i = 0; i < 100; i++) {
      const c = fxCases[i % fxCases.length];
      const fusion = makeClubFusion(i);
      const tightBudget = i % 2 === 0 ? 250 : null;
      const prompt = `5 jours bivouac à ${c.dest}`;
      const intent = resolveIntentWithDeductions({
        prompt,
        extractedActions: parseIntentRules(prompt, '2026-08-10', 'fr'),
        hardSettings: {
          destination: c.dest,
          origin: 'Grenoble',
          budgetEur: tightBudget,
        },
        fusion,
        todayIso: '2026-08-10',
      });

      const maxAlt = estimateDestinationAltitudeM(c.dest, c.altM);
      const kit = buildFusionKit({
        activity: intent.activity,
        nights: intent.nights,
        durationDays: intent.durationDays,
        startDate: intent.startDate,
        fusion,
        climate: { maxAltitudeM: maxAlt, minTempC: c.altM >= 2500 ? 0 : 18, isTropical: isTropicalCountry(c.cc) },
      });

      // Vérifie détection tente abîmée -> prêt gratuit club CAF Grenoble (Thomas)
      const tent = kit.find((k) => k.name.toLowerCase().includes('tente'));
      if (!tent || tent.status !== 'owned_worn' || !tent.explicitRecommendation?.includes('club CAF Grenoble')) {
        errors.push(`W4#${i}: club tent recommendation missing`);
      }

      // Vérifie détection bâtons déjà prêtés -> location club CAF Grenoble (Julie)
      const poles = kit.find((k) => k.name.toLowerCase().includes('bâtons'));
      if (!poles || poles.status !== 'owned_lent_out' || poles.socialOffers[0]?.ownerName !== 'Julie') {
        errors.push(`W4#${i}: club poles lent-out replacement missing`);
      }

      const days: CompasV6Day[] = Array.from({ length: intent.durationDays }, (_, d) => ({
        day: d + 1,
        date: intent.startDate,
        title: `${c.dest} J${d + 1}`,
        from: d === 0 ? 'Grenoble' : `${c.dest} J${d}`,
        to: `${c.dest} J${d + 1}`,
        lat: c.lat,
        lon: c.lon,
        distanceKm: 14,
        elevationGainM: 700,
        move: 'marche',
        stayName: d === intent.durationDays - 1 ? null : `Bivouac J${d + 1}`,
        stayKind: 'bivouac',
        stayPriceEur: 0,
        notes: null,
      }));

      const econ = assembleRealWorldEconomicsAndSafety({
        intent,
        fusion,
        originGeo: { lat: 45.1885, lon: 5.7245, countryCode: 'FR', airportIata: 'LYS' },
        destGeo: { lat: c.lat, lon: c.lon, countryCode: c.cc, maxAltitudeM: maxAlt },
        days,
        kit,
        fxRateToLocal: { currency: c.cur, rate: c.rate },
        officialAlerts: i % 3 === 0 ? ['Vigilance jaune orages en montagne'] : [],
      });

      if (tightBudget && econ.totalBudgetEur > tightBudget && !econ.budgetAlert) {
        errors.push(`W4#${i}: budgetAlert missing when ${econ.totalBudgetEur} > ${tightBudget}`);
      }
      if (c.altM >= 2500 && !econ.safetyNotes.some((n) => n.includes('UIAA'))) {
        errors.push(`W4#${i}: UIAA alert missing for DEM alt ${c.altM}m`);
      }
      if (i % 3 === 0 && !econ.safetyNotes.some((n) => n.includes('Alerte officielle'))) {
        errors.push(`W4#${i}: official alert not surfaced`);
      }
      if (!econ.formalities.some((f) => f.includes(c.cur))) {
        errors.push(`W4#${i}: live FX ${c.cur} not surfaced`);
      }
    }

    expect(errors).toEqual([]);
  });

  it('Vague 5 : 100 cas extrêmes (1j à 21j, groupes de 12, froid -15°C, Rust/WASM multi-étapes)', async () => {
    const errors: string[] = [];

    for (let i = 0; i < 100; i++) {
      const duration = (i % 21) + 1;
      const party = (i % 12) + 1;
      const fusion = makeClubFusion(i);
      const intent = resolveIntentWithDeductions({
        prompt: `${duration} jours ski en Laponie à ${party} personnes`,
        extractedActions: [],
        hardSettings: { durationDays: duration, partySize: party, destination: 'Rovaniemi', origin: 'Paris' },
        fusion,
        todayIso: '2026-01-10',
      });

      const kit = buildFusionKit({
        activity: intent.activity,
        nights: intent.nights,
        durationDays: intent.durationDays,
        startDate: intent.startDate,
        fusion,
        climate: { minTempC: -15, maxAltitudeM: 400 },
      });

      if (!kit.some((k) => k.name.toLowerCase().includes('doudoune')) || !kit.some((k) => k.name.toLowerCase().includes('gants'))) {
        errors.push(`W5#${i}: cold gear missing at -15°C`);
      }

      const days: CompasV6Day[] = Array.from({ length: intent.durationDays }, (_, d) => ({
        day: d + 1,
        date: intent.startDate,
        title: `Rovaniemi J${d + 1}`,
        from: d === 0 ? 'Paris' : `Rovaniemi J${d}`,
        to: `Rovaniemi J${d + 1}`,
        lat: 66.5,
        lon: 25.72,
        distanceKm: 12,
        elevationGainM: 250,
        move: 'ski',
        stayName: d === intent.durationDays - 1 ? null : `Chalet J${d + 1}`,
        stayKind: 'hebergement',
        stayPriceEur: null,
        notes: null,
      }));

      const econ = assembleRealWorldEconomicsAndSafety({
        intent,
        fusion,
        originGeo: { lat: 48.8566, lon: 2.3522, countryCode: 'FR', airportIata: 'CDG' },
        destGeo: { lat: 66.5, lon: 25.72, countryCode: 'FI' },
        days,
        kit,
      });

      const sum = econ.budgetLines.reduce((s, b) => s + b.amountEur, 0);
      if (sum !== econ.totalBudgetEur || econ.transportMode !== 'flight' || econ.budgetPerPersonEur <= 0) {
        errors.push(`W5#${i}: invalid extreme economics (${sum} vs ${econ.totalBudgetEur})`);
      }

      // Vérifie Rust/WASM sur 10 graphes de longueurs variées (1j à 14j)
      if (i < 10) {
        const bio = await computeTripBiomechanicsRust({
          activity: 'ski',
          level: 'aguerri',
          days: days.slice(0, Math.min(days.length, 14)),
          kit,
        });
        if (bio?.engineUsed !== 'rust_wasm_local' || !(bio.totalKcal > 0)) {
          errors.push(`W5#${i}: Rust/WASM failed on ${days.length}-day graph`);
        }
      }
    }

    expect(errors).toEqual([]);
  });
});
