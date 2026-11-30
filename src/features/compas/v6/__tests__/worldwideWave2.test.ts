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
import { plugLineFor } from '../../engine/plugs';
import type { CompasV6Day, UserFusionContext } from '../types';

interface WorldTarget {
  name: string;
  countryCode: string;
  lat: number;
  lon: number;
  expectFlightFromFR: boolean;
  expectAdapterFromFR?: boolean;
  expectCurrency?: string;
  expectHighAlt?: boolean;
  expectTropical?: boolean;
  expectVignetteIfCar?: boolean;
}

const WORLD_TARGETS: WorldTarget[] = [
  { name: 'Tokyo', countryCode: 'JP', lat: 35.68, lon: 139.76, expectFlightFromFR: true, expectAdapterFromFR: true, expectCurrency: 'JPY' },
  { name: 'Cusco Machu Picchu', countryCode: 'PE', lat: -13.53, lon: -71.97, expectFlightFromFR: true, expectCurrency: 'PEN', expectHighAlt: true },
  { name: 'Everest Base Camp Népal', countryCode: 'NP', lat: 27.98, lon: 86.92, expectFlightFromFR: true, expectCurrency: 'NPR', expectHighAlt: true },
  { name: 'Kilimandjaro', countryCode: 'TZ', lat: -3.07, lon: 37.35, expectFlightFromFR: true, expectAdapterFromFR: true, expectCurrency: 'TZS', expectHighAlt: true, expectTropical: true },
  { name: 'Patagonie', countryCode: 'AR', lat: -50.33, lon: -72.26, expectFlightFromFR: true, expectCurrency: 'ARS' },
  { name: 'Reykjavik Islande', countryCode: 'IS', lat: 64.14, lon: -21.94, expectFlightFromFR: true, expectCurrency: 'ISK' },
  { name: 'New York', countryCode: 'US', lat: 40.71, lon: -74.0, expectFlightFromFR: true, expectAdapterFromFR: true, expectCurrency: 'USD' },
  { name: 'Londres', countryCode: 'GB', lat: 51.5, lon: -0.12, expectFlightFromFR: false, expectAdapterFromFR: true, expectCurrency: 'GBP' },
  { name: 'Zermatt', countryCode: 'CH', lat: 46.02, lon: 7.75, expectFlightFromFR: false, expectCurrency: 'CHF', expectHighAlt: true, expectVignetteIfCar: true },
  { name: 'Bangkok Thaïlande', countryCode: 'TH', lat: 13.75, lon: 100.5, expectFlightFromFR: true, expectCurrency: 'THB', expectTropical: true },
  { name: 'Hanoï Vietnam', countryCode: 'VN', lat: 21.02, lon: 105.85, expectFlightFromFR: true, expectCurrency: 'VND', expectTropical: true },
  { name: 'Marrakech Maroc', countryCode: 'MA', lat: 31.63, lon: -8.0, expectFlightFromFR: true, expectCurrency: 'MAD' },
  { name: 'Queenstown Nouvelle-Zélande', countryCode: 'NZ', lat: -45.03, lon: 168.66, expectFlightFromFR: true, expectAdapterFromFR: true, expectCurrency: 'NZD' },
  { name: 'Sydney Australie', countryCode: 'AU', lat: -33.86, lon: 151.2, expectFlightFromFR: true, expectAdapterFromFR: true, expectCurrency: 'AUD' },
  { name: 'Lofoten Norvège', countryCode: 'NO', lat: 68.2, lon: 13.88, expectFlightFromFR: true, expectCurrency: 'NOK' },
  { name: 'Vercors', countryCode: 'FR', lat: 45.05, lon: 5.5, expectFlightFromFR: false },
  { name: 'Chamonix', countryCode: 'FR', lat: 45.92, lon: 6.87, expectFlightFromFR: false, expectHighAlt: true },
  { name: 'Lisbonne', countryCode: 'PT', lat: 38.72, lon: -9.14, expectFlightFromFR: true },
  { name: 'Dolomites', countryCode: 'IT', lat: 46.54, lon: 12.13, expectFlightFromFR: false, expectHighAlt: true },
  { name: 'Innsbruck Autriche', countryCode: 'AT', lat: 47.26, lon: 11.4, expectFlightFromFR: false, expectVignetteIfCar: true },
];

const ACTIVITIES = [
  'randonnée',
  'bivouac',
  'city-trip',
  'road-trip',
  'trek',
];

function makeFusion(idx: number): UserFusionContext {
  const profiles = ['touriste', 'polyvalent', 'aventurier'] as const;
  const profile = profiles[idx % 3];
  return {
    userId: `u-wave2-${idx}`,
    displayName: 'Voyageur',
    homeCity: 'Lyon',
    homeCountryCode: 'FR',
    inferredProfile: profile,
    inferredLevel: profile === 'aventurier' ? 'aguerri' : profile === 'polyvalent' ? 'regulier' : 'debut',
    favoriteActivities: [],
    recentDestinations: [],
    clubNames: [],
    inventory: [
      {
        id: 'g-1',
        name: 'Bâtons de marche Trail',
        brand: 'Leki',
        category: 'Progression',
        weightG: 390,
        condition: idx % 2 === 0 ? 'usé' : 'bon',
        status: 'en_stock',
        isLent: false,
        maintenanceDueAt: null,
        expiryDate: null,
        quantity: 1,
      },
      {
        id: 'g-2',
        name: 'Trousse de secours',
        brand: 'LKDV',
        category: 'Sécurité',
        weightG: 200,
        condition: 'bon',
        status: 'en_stock',
        isLent: false,
        maintenanceDueAt: null,
        expiryDate: idx % 4 === 0 ? '2026-01-01' : '2028-01-01',
        quantity: 1,
      },
    ],
    socialListings: [
      {
        id: 'soc-1',
        ownerId: 'u-peer',
        ownerName: 'Camille',
        ownerAvatar: null,
        relation: 'abonne',
        itemName: 'Bâtons de marche Carbone',
        brand: 'Black Diamond',
        category: 'Progression',
        weightG: 350,
        condition: 'neuf',
        listingMode: idx % 3 === 0 ? 'pret' : idx % 3 === 1 ? 'location' : 'vente',
        priceEur: idx % 3 === 0 ? null : idx % 3 === 1 ? 7 : 45,
      },
    ],
    shopCatalog: [
      {
        id: 'shop-adapt',
        slug: 'adaptateur-universel',
        name: 'Adaptateur de prise universel',
        brand: 'LKDV',
        category: 'Électronique',
        weightG: 110,
        mode: 'achat',
        priceEur: 24,
        pricePerDay: null,
        image: null,
      },
    ],
  };
}

describe('Compas V6 — Vague 2 : 100 scénarios mondiaux complets (économie réelle, prises, altitude, climat, Rust/WASM)', () => {
  it('valide 100 combinaisons (20 destinations mondiales × 5 activités) sans aucun écart', async () => {
    const errors: string[] = [];
    let count = 0;

    for (let tIdx = 0; tIdx < WORLD_TARGETS.length; tIdx++) {
      const target = WORLD_TARGETS[tIdx];
      for (let aIdx = 0; aIdx < ACTIVITIES.length; aIdx++) {
        count++;
        const actWord = ACTIVITIES[aIdx];
        const days = 3 + ((tIdx + aIdx) % 10);
        const party = 1 + ((tIdx + aIdx) % 4);
        const isCarFree = actWord === 'city-trip';
        const prompt = `${days} jours ${actWord} à ${target.name} à ${party} personnes${isCarFree ? ' sans voiture' : ''}`;
        const fusion = makeFusion(count);

        const extracted = parseIntentRules(prompt, '2026-07-01', 'fr');
        const intent = resolveIntentWithDeductions({
          prompt,
          extractedActions: extracted,
          hardSettings: { destination: target.name, origin: 'Lyon' },
          fusion,
          todayIso: '2026-07-01',
        });

        const plugLine = plugLineFor(target.countryCode, target.name, 'FR');
        const needsPlugAdapter = Boolean(plugLine && /adaptateur/i.test(plugLine));
        const maxAltitudeM = estimateDestinationAltitudeM(target.name);
        const tropical = isTropicalCountry(target.countryCode);

        const kit = buildFusionKit({
          activity: intent.activity,
          nights: intent.nights,
          durationDays: intent.durationDays,
          startDate: intent.startDate,
          fusion,
          climate: {
            minTempC: target.lat < -30 ? 1 : target.lat > 60 ? 4 : 15,
            maxAltitudeM,
            needsPlugAdapter,
            isTropical: tropical,
          },
        });

        const planDays: CompasV6Day[] = Array.from({ length: intent.durationDays }, (_, i) => ({
          day: i + 1,
          date: intent.startDate,
          title: `${target.name} J${i + 1}`,
          from: i === 0 ? intent.origin : `${target.name} J${i}`,
          to: `${target.name} J${i + 1}`,
          lat: target.lat,
          lon: target.lon,
          distanceKm: 12,
          elevationGainM: target.expectHighAlt ? 750 : 200,
          move: 'marche',
          stayName: i === intent.durationDays - 1 ? null : `Étape ${i + 1}`,
          stayKind: intent.nights === 'bivouac' ? 'bivouac' : 'hebergement',
          stayPriceEur: null,
          notes: null,
        }));

        const econ = assembleRealWorldEconomicsAndSafety({
          intent,
          fusion,
          originGeo: { lat: 45.764, lon: 4.8357, countryCode: 'FR', airportIata: 'LYS' },
          destGeo: { lat: target.lat, lon: target.lon, countryCode: target.countryCode, maxAltitudeM },
          days: planDays,
          kit,
        });

        // 1. Cohérence transport longue distance vs proche
        if (target.expectFlightFromFR && econ.transportMode !== 'flight') {
          errors.push(`#${count} ${target.name}: attendu vol, obtenu ${econ.transportMode}`);
        }
        // 2. Cohérence mathématique du budget
        const sum = econ.budgetLines.reduce((s, b) => s + b.amountEur, 0);
        if (sum !== econ.totalBudgetEur || econ.totalBudgetEur <= 0) {
          errors.push(`#${count} ${target.name}: budget incohérent (${sum} vs ${econ.totalBudgetEur})`);
        }
        // 3. Adaptateur électrique détecté + ajouté au sac
        if (target.expectAdapterFromFR) {
          if (!econ.needsPlugAdapter || !kit.some((k) => k.name.toLowerCase().includes('adaptateur'))) {
            errors.push(`#${count} ${target.name}: adaptateur électrique manquant`);
          }
        }
        // 4. Devise locale exacte
        if (target.expectCurrency && econ.localCurrency !== target.expectCurrency) {
          errors.push(`#${count} ${target.name}: devise attendue ${target.expectCurrency}, obtenue ${econ.localCurrency}`);
        }
        // 5. Haute altitude UIAA > 2500m
        if (target.expectHighAlt) {
          if (!econ.safetyNotes.some((n) => n.includes('UIAA'))) {
            errors.push(`#${count} ${target.name}: avertissement UIAA haute altitude manquant`);
          }
          if (!kit.some((k) => k.name.toLowerCase().includes('doudoune'))) {
            errors.push(`#${count} ${target.name}: doudoune manquante en haute altitude`);
          }
        }
        // 6. Pays tropical → anti-moustiques
        if (target.expectTropical && !kit.some((k) => k.name.toLowerCase().includes('moustique'))) {
          errors.push(`#${count} ${target.name}: anti-moustiques manquant en zone tropicale`);
        }
        // 7. Vignette autoroute (Suisse / Autriche en voiture)
        if (target.expectVignetteIfCar && econ.transportMode === 'car') {
          if (!econ.formalities.some((f) => f.toLowerCase().includes('autoroute'))) {
            errors.push(`#${count} ${target.name}: vignette autoroute manquante`);
          }
        }
        // 8. Hémisphère sud en juillet (Patagonie / NZ / Australie) → hiver austral signalé
        if (target.lat < -15 && !econ.safetyNotes.some((n) => n.includes('hiver austral'))) {
          errors.push(`#${count} ${target.name}: inversion saisonnière hémisphère sud non signalée`);
        }
        // 9. City-trip : pas de bâtons de marche imposés à un touriste urbain
        if (intent.activity === 'citytrip' && kit.some((k) => k.name.toLowerCase().includes('bâtons'))) {
          errors.push(`#${count} ${target.name}: bâtons de marche imposés sur un city-trip !`);
        }
        // 10. Offres réservables en app présentes (les spots bivouac gratuits à 0 € exposent leurs alternatives payantes)
        const allBookingsValid = econ.bookings.every((b) =>
          b.vertical === 'bivouac'
            ? b.amountEur === 0 && (b.alternatives?.length ?? 0) >= 2
            : b.bookableInApp && b.amountEur > 0
        );
        if (econ.bookings.length === 0 || !allBookingsValid) {
          errors.push(`#${count} ${target.name}: offres checkout intégré invalides`);
        }
      }
    }

    // 11. Vérification Rust/WASM sur 5 profils variés
    for (const act of ['hiking', 'trekking', 'cycling', 'trail', 'ski'] as const) {
      const bio = await computeTripBiomechanicsRust({
        activity: act,
        level: 'regulier',
        days: [
          {
            day: 1,
            date: '2026-07-01',
            title: 'J1',
            from: 'A',
            to: 'B',
            lat: 45.9,
            lon: 6.8,
            distanceKm: 15,
            elevationGainM: 600,
            move: 'marche',
            stayName: 'Refuge',
            stayKind: 'refuge',
            stayPriceEur: 50,
            notes: null,
          },
        ],
        kit: [],
      });
      if (bio?.engineUsed !== 'rust_wasm_local' || !(bio.totalDurationMin > 0)) {
        errors.push(`RUST_WASM failed for ${act}`);
      }
    }

    expect(count).toBe(100);
    if (errors.length > 0) {
      console.info(`\n=== VAGUE 2 RAPPORT : ${errors.length} écarts sur 100 scénarios ===\n` + errors.slice(0, 30).join('\n'));
    }
    expect(errors).toEqual([]);
  });
});
