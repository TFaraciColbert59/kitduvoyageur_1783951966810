import { describe, expect, it } from 'vitest';
import AIRPORTS from '../../data/airports.json';
import ENTRY_TABLE from '../../data/entryRequirements.json';
import { nearestAirportIn, type AirportRow } from '../../engine/airports';
import { entryRequirementIn, type EntryTable } from '../../engine/entry';
import { parseIntentRules } from '../../engine/intent';
import { plugLineFor } from '../../engine/plugs';
import { resolveIntentWithDeductions } from '../engine/deductionEngine';
import { buildFusionKit } from '../engine/fusionGearEngine';
import {
  assembleRealWorldEconomicsAndSafety,
  estimateDestinationAltitudeM,
  isTropicalCountry,
} from '../engine/realPlanAssembler';
import { buildPersonalizedRecommendations } from '../engine/recommendationsEngine';
import type { CompasHardSettings, CompasV6Day, UserFusionContext } from '../types';

const AIRPORT_ROWS = AIRPORTS as unknown as readonly AirportRow[];
const ENTRY_ROWS = ENTRY_TABLE as unknown as EntryTable;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GLOBAL_ORIGINS = [
  { city: 'Paris', cc: 'FR', lat: 48.8566, lon: 2.3522 },
  { city: 'Lyon', cc: 'FR', lat: 45.764, lon: 4.8357 },
  { city: 'Genève', cc: 'CH', lat: 46.2044, lon: 6.1432 },
  { city: 'Bruxelles', cc: 'BE', lat: 50.8503, lon: 4.3517 },
  { city: 'Montréal', cc: 'CA', lat: 45.5017, lon: -73.5673 },
  { city: 'New York', cc: 'US', lat: 40.7128, lon: -74.006 },
  { city: 'Tokyo', cc: 'JP', lat: 35.6762, lon: 139.6503 },
  { city: 'Sydney', cc: 'AU', lat: -33.8688, lon: 151.2093 },
];

const GLOBAL_DESTS = [
  { name: 'Vercors', cc: 'FR', lat: 45.05, lon: 5.5 },
  { name: 'Tokyo', cc: 'JP', lat: 35.68, lon: 139.76 },
  { name: 'Cusco', cc: 'PE', lat: -13.53, lon: -71.97 },
  { name: 'Katmandou Népal', cc: 'NP', lat: 27.71, lon: 85.32 },
  { name: 'Reykjavik', cc: 'IS', lat: 64.14, lon: -21.94 },
  { name: 'Marrakech', cc: 'MA', lat: 31.63, lon: -8.0 },
  { name: 'Le Cap', cc: 'ZA', lat: -33.92, lon: 18.42 },
  { name: 'Queenstown', cc: 'NZ', lat: -45.03, lon: 168.66 },
  { name: 'Bangkok', cc: 'TH', lat: 13.75, lon: 100.5 },
  { name: 'Ushuaia Patagonie', cc: 'AR', lat: -54.8, lon: -68.3 },
  { name: 'Zermatt', cc: 'CH', lat: 46.02, lon: 7.75 },
  { name: 'Londres', cc: 'GB', lat: 51.5, lon: -0.12 },
  { name: 'San Francisco', cc: 'US', lat: 37.77, lon: -122.41 },
  { name: 'Tromsø Norvège', cc: 'NO', lat: 69.65, lon: 18.96 },
  { name: 'La Réunion', cc: 'RE', lat: -21.11, lon: 55.53 },
];

const PROMPT_TEMPLATES = [
  (d: string, days: number, p: number) => `${days} jours à ${d} à ${p} personnes`,
  (d: string, days: number) => `Je veux partir ${days}j en bivouac vers ${d}`,
  (d: string, days: number) => `City-trip ${days} jours à ${d} sans voiture`,
  (d: string, days: number) => `Road-trip en van ${days} jours ${d} budget 1500€`,
  (d: string) => `Une semaine de trek tranquille à ${d}`,
  (d: string) => `Week-end en couple à ${d}`,
  (d: string) => `Vacances en famille à ${d} sans se prendre la tête`,
  (d: string, days: number) => `${days} jours vélo autour de ${d}`,
];

describe('Compas V6 — Vague 3 : 100 scénarios mondiaux fuzzés (datasets réels OurAirports + EntryRequirements + Plugs + Costs)', () => {
  it('passe 100/100 sans crash, sans NaN, avec données réelles cohérentes partout dans le monde', () => {
    const rng = mulberry32(20261128);
    const failures: string[] = [];

    for (let i = 0; i < 100; i++) {
      const origin = GLOBAL_ORIGINS[Math.floor(rng() * GLOBAL_ORIGINS.length)];
      const dest = GLOBAL_DESTS[Math.floor(rng() * GLOBAL_DESTS.length)];
      const daysWanted = 2 + Math.floor(rng() * 14);
      const partyWanted = 1 + Math.floor(rng() * 6);
      const month = 1 + Math.floor(rng() * 12);
      const todayIso = `2026-${String(month).padStart(2, '0')}-15`;
      const tpl = PROMPT_TEMPLATES[Math.floor(rng() * PROMPT_TEMPLATES.length)];
      const prompt = tpl(dest.name, daysWanted, partyWanted);

      const profile = (['touriste', 'polyvalent', 'aventurier'] as const)[i % 3];
      const fusion: UserFusionContext = {
        userId: `fuzz-${i}`,
        displayName: `User${i}`,
        homeCity: origin.city,
        homeCountryCode: origin.cc,
        inferredProfile: profile,
        inferredLevel: profile === 'aventurier' ? 'aguerri' : profile === 'polyvalent' ? 'regulier' : 'debut',
        favoriteActivities: [],
        recentDestinations: [],
        clubNames: i % 4 === 0 ? ['Club Montagne'] : [],
        inventory: [
          {
            id: `inv-${i}`,
            name: i % 2 === 0 ? 'Bâtons de marche' : 'Tente 2 places',
            brand: 'MSR',
            category: 'Outdoor',
            weightG: 900,
            condition: i % 3 === 0 ? 'abîmé' : 'bon',
            status: i % 5 === 0 ? 'en_pret' : 'en_stock',
            isLent: i % 5 === 0,
            maintenanceDueAt: null,
            expiryDate: null,
            quantity: 1,
          },
        ],
        socialListings: [
          {
            id: `soc-${i}`,
            ownerId: `peer-${i}`,
            ownerName: 'Sarah',
            ownerAvatar: null,
            relation: 'abonne',
            itemName: i % 2 === 0 ? 'Bâtons de marche Carbone' : 'Tente ultralight',
            brand: 'Leki',
            category: 'Outdoor',
            weightG: 400,
            condition: 'neuf',
            listingMode: (['pret', 'location', 'vente'] as const)[i % 3],
            priceEur: i % 3 === 0 ? null : 12,
          },
        ],
        shopCatalog: [],
      };

      // Recommandations personnalisées toujours valides (4 cartes)
      const recs = buildPersonalizedRecommendations(fusion, todayIso);
      if (recs.length !== 4) failures.push(`#${i}: recs.length=${recs.length}`);

      const hardSettings: CompasHardSettings =
        i % 5 === 0 ? { destination: dest.name, origin: origin.city, durationDays: daysWanted } : { destination: dest.name };

      const extracted = parseIntentRules(prompt, todayIso, 'fr');
      const intent = resolveIntentWithDeductions({
        prompt,
        extractedActions: extracted,
        hardSettings,
        fusion,
        todayIso,
      });

      const originAp = nearestAirportIn(AIRPORT_ROWS, origin.lat, origin.lon, { country: origin.cc });
      const destAp = nearestAirportIn(AIRPORT_ROWS, dest.lat, dest.lon, { country: dest.cc });
      const entry = entryRequirementIn(ENTRY_ROWS, origin.cc, dest.cc);

      const plugLine = plugLineFor(dest.cc, dest.name, origin.cc);
      const maxAltitudeM = estimateDestinationAltitudeM(dest.name);
      const kit = buildFusionKit({
        activity: intent.activity,
        nights: intent.nights,
        durationDays: intent.durationDays,
        startDate: intent.startDate,
        fusion,
        climate: {
          maxAltitudeM,
          needsPlugAdapter: Boolean(plugLine && /adaptateur/i.test(plugLine)),
          isTropical: isTropicalCountry(dest.cc),
        },
      });

      const planDays: CompasV6Day[] = Array.from({ length: intent.durationDays }, (_, d) => ({
        day: d + 1,
        date: intent.startDate,
        title: `${dest.name} J${d + 1}`,
        from: d === 0 ? intent.origin : `${dest.name} J${d}`,
        to: `${dest.name} J${d + 1}`,
        lat: dest.lat,
        lon: dest.lon,
        distanceKm: 12,
        elevationGainM: 400,
        move: 'marche',
        stayName: d === intent.durationDays - 1 ? null : `Étape ${d + 1}`,
        stayKind: intent.nights === 'bivouac' ? 'bivouac' : 'hebergement',
        stayPriceEur: null,
        notes: null,
      }));

      const econ = assembleRealWorldEconomicsAndSafety({
        intent,
        fusion,
        originGeo: { lat: origin.lat, lon: origin.lon, countryCode: origin.cc, airportIata: originAp?.iata ?? null },
        destGeo: { lat: dest.lat, lon: dest.lon, countryCode: dest.cc, maxAltitudeM, airportIata: destAp?.iata ?? null },
        days: planDays,
        kit,
        entryRequirementSummary: entry ? `Entrée ${dest.cc}: ${entry.requirement}` : null,
      });

      const sum = econ.budgetLines.reduce((s, b) => s + b.amountEur, 0);
      if (!Number.isFinite(econ.totalBudgetEur) || econ.totalBudgetEur <= 0 || sum !== econ.totalBudgetEur) {
        failures.push(`#${i} [${origin.city}->${dest.name}]: invalid budget ${econ.totalBudgetEur}`);
      }
      if (econ.formalities.length === 0 || econ.safetyNotes.length === 0) {
        failures.push(`#${i} [${origin.city}->${dest.name}]: missing formalities or safety`);
      }
      if (econ.approachKm > 850 && econ.transportMode !== 'flight') {
        failures.push(`#${i} [${origin.city}->${dest.name}]: ${econ.approachKm}km should be flight, got ${econ.transportMode}`);
      }
      if (kit.length < 4) {
        failures.push(`#${i} [${origin.city}->${dest.name}]: kit too small (${kit.length})`);
      }
    }

    expect(failures).toEqual([]);
  });
});
