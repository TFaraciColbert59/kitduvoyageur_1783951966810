import { describe, expect, it } from 'vitest';
import { parseIntentRules } from '../../engine/intent';
import { resolveIntentWithDeductions } from '../engine/deductionEngine';
import { buildFusionKit } from '../engine/fusionGearEngine';
import { computeTripBiomechanicsRust } from '../engine/rustBiomechanics';
import type { CompasHardSettings, UserFusionContext } from '../types';

export interface WorldwideScenario {
  id: number;
  prompt: string;
  todayIso: string;
  expectedDestIncludes?: string;
  expectedDays?: number;
  expectedParty?: number;
  expectedActivity?: string;
  expectedCarFree?: boolean;
  hardSettings?: CompasHardSettings;
  profile: 'touriste' | 'polyvalent' | 'aventurier';
  homeCity: string;
}

const DESTINATIONS_100: Array<{
  place: string;
  prompt: string;
  expDest?: string;
  expDays?: number;
  expParty?: number;
  expAct?: string;
  expCarFree?: boolean;
  today?: string;
  profile?: 'touriste' | 'polyvalent' | 'aventurier';
}> = [
  // Europe (1-25)
  { place: 'Vercors', prompt: '3 jours de bivouac dans le Vercors en solo', expDest: 'Vercors', expDays: 3, expAct: 'bivouac' },
  { place: 'Corse', prompt: 'GR20 sud en Corse 6 jours entre amis à 4', expDest: 'Corse', expDays: 6, expParty: 4, expAct: 'trekking' },
  { place: 'Chamonix', prompt: 'Week-end ski de rando à Chamonix', expDest: 'Chamonix', expDays: 2, expAct: 'ski' },
  { place: 'Lisbonne', prompt: '4 jours city-trip à Lisbonne sans voiture en couple', expDest: 'Lisbonne', expDays: 4, expParty: 2, expAct: 'citytrip', expCarFree: true },
  { place: 'Écosse', prompt: 'Road-trip en van en Écosse 10 jours budget 1400€', expDest: 'Écosse', expDays: 10, expAct: 'vanlife' },
  { place: 'Islande', prompt: '8 jours en Islande en voiture, sources chaudes et randos', expDest: 'Islande', expDays: 8 },
  { place: 'Dolomites', prompt: 'Trek de 5 jours dans les Dolomites en refuge', expDest: 'Dolomites', expDays: 5, expAct: 'trekking' },
  { place: 'Lofoten', prompt: '7 jours aux îles Lofoten en Norvège en juillet', expDest: 'Lofoten', expDays: 7 },
  { place: 'Annecy', prompt: 'Week-end rando tranquille autour d’Annecy', expDest: 'Annecy', expDays: 2, expAct: 'hiking' },
  { place: 'Bretagne', prompt: '5 jours roadtrip en Bretagne en famille', expDest: 'Bretagne', expDays: 5, expParty: 4, expAct: 'roadtrip' },
  { place: 'Pyrénées', prompt: 'Traversée des Pyrénées 7 jours bivouac', expDest: 'Pyrénées', expDays: 7, expAct: 'bivouac' },
  { place: 'Suisse', prompt: '4 jours de rando en Suisse près de Zermatt sans voiture', expDest: 'Zermatt', expDays: 4, expCarFree: true },
  { place: 'Andalousie', prompt: 'Une semaine en Andalousie en novembre au soleil', expDest: 'Andalousie', expDays: 7 },
  { place: 'Crète', prompt: '6 jours en Crète plage et gorges de Samaria', expDest: 'Crète', expDays: 6 },
  { place: 'Sardaigne', prompt: '5 jours kayak et criques en Sardaigne', expDest: 'Sardaigne', expDays: 5, expAct: 'water' },
  { place: 'Madère', prompt: '7 jours de randonnée à Madère en octobre', expDest: 'Madère', expDays: 7, expAct: 'hiking' },
  { place: 'Açores', prompt: '8 jours nature aux Açores en couple', expDest: 'Açores', expDays: 8, expParty: 2 },
  { place: 'Laponie', prompt: '5 jours en Laponie finlandaise en janvier raquettes', expDest: 'Laponie', expDays: 5, expAct: 'ski' },
  { place: 'Rome', prompt: '3 jours culturel à Rome sans voiture', expDest: 'Rome', expDays: 3, expAct: 'cultural', expCarFree: true },
  { place: 'Barcelone', prompt: 'Week-end à Barcelone à 3 amis', expDest: 'Barcelone', expDays: 2, expParty: 3 },
  { place: 'Amsterdam', prompt: '3 jours vélo à Amsterdam et autour', expDest: 'Amsterdam', expDays: 3, expAct: 'cycling' },
  { place: 'Loire', prompt: '4 jours sur la Loire à Vélo en famille', expDest: 'Loire', expDays: 4, expParty: 4, expAct: 'cycling' },
  { place: 'Écrins', prompt: 'Alpinisme 3 jours dans les Écrins', expDest: 'Écrins', expDays: 3, expAct: 'mountaineering' },
  { place: 'Fontainebleau', prompt: '2 jours escalade à Fontainebleau depuis Paris', expDest: 'Fontainebleau', expDays: 2, expAct: 'climbing' },
  { place: 'Londres', prompt: 'Week-end city-trip à Londres en train', expDest: 'Londres', expDays: 2, expAct: 'citytrip', expCarFree: true },

  // Asie (26-45)
  { place: 'Japon', prompt: '14 jours au Japon en avril en famille, Tokyo Kyoto et mont Fuji', expDest: 'Japon', expDays: 14, expParty: 4 },
  { place: 'Népal', prompt: 'Trek Everest Base Camp au Népal 12 jours en octobre', expDest: 'Népal', expDays: 12, expAct: 'trekking' },
  { place: 'Vietnam', prompt: '12 jours découverte au Vietnam du nord au sud', expDest: 'Vietnam', expDays: 12 },
  { place: 'Thaïlande', prompt: '10 jours en Thaïlande plage et temples en février', expDest: 'Thaïlande', expDays: 10, expAct: 'beach' },
  { place: 'Bali', prompt: '9 jours à Bali en couple, plages et rizières', expDest: 'Bali', expDays: 9, expParty: 2 },
  { place: 'Sri Lanka', prompt: '11 jours au Sri Lanka en train sans voiture', expDest: 'Sri Lanka', expDays: 11, expCarFree: true },
  { place: 'Ladakh', prompt: '10 jours de trek au Ladakh en Inde en août', expDest: 'Ladakh', expDays: 10, expAct: 'trekking' },
  { place: 'Corée du Sud', prompt: '8 jours en Corée du Sud Séoul et Jeju', expDest: 'Corée du Sud', expDays: 8 },
  { place: 'Jordanie', prompt: '7 jours en Jordanie Petra et bivouac Wadi Rum', expDest: 'Jordanie', expDays: 7, expAct: 'bivouac' },
  { place: 'Oman', prompt: '8 jours road-trip en 4x4 et bivouac à Oman', expDest: 'Oman', expDays: 8, expAct: 'bivouac' },
  { place: 'Kirghizistan', prompt: '10 jours trek et yourtes au Kirghizistan', expDest: 'Kirghizistan', expDays: 10, expAct: 'trekking' },
  { place: 'Cambodge', prompt: '9 jours culturel au Cambodge Angkor', expDest: 'Cambodge', expDays: 9, expAct: 'cultural' },
  { place: 'Philippines', prompt: '12 jours plage et kayak aux Philippines', expDest: 'Philippines', expDays: 12 },
  { place: 'Malaisie', prompt: '10 jours en Malaisie nature et Kuala Lumpur', expDest: 'Malaisie', expDays: 10 },
  { place: 'Taïwan', prompt: '8 jours à vélo à Taïwan', expDest: 'Taïwan', expDays: 8, expAct: 'cycling' },
  { place: 'Géorgie', prompt: '7 jours de randonnée dans le Caucase en Géorgie', expDest: 'Géorgie', expDays: 7, expAct: 'hiking' },
  { place: 'Ouzbékistan', prompt: '9 jours culturel en Ouzbékistan Samarcande', expDest: 'Ouzbékistan', expDays: 9, expAct: 'cultural' },
  { place: 'Mongolie', prompt: '12 jours aventure et bivouac en Mongolie', expDest: 'Mongolie', expDays: 12, expAct: 'bivouac' },
  { place: 'Turquie', prompt: '7 jours randonnée en Cappadoce en Turquie', expDest: 'Cappadoce', expDays: 7, expAct: 'hiking' },
  { place: 'Kyoto', prompt: '5 jours à Kyoto en novembre sans voiture', expDest: 'Kyoto', expDays: 5, expCarFree: true },

  // Amériques (46-65)
  { place: 'Pérou', prompt: '12 jours au Pérou Cusco et trek du Machu Picchu', expDest: 'Pérou', expDays: 12, expAct: 'trekking' },
  { place: 'Patagonie', prompt: '10 jours trek en Patagonie en juillet', expDest: 'Patagonie', expDays: 10, expAct: 'trekking' },
  { place: 'Canada', prompt: '12 jours roadtrip au Québec et Gaspésie en septembre', expDest: 'Québec', expDays: 12, expAct: 'roadtrip' },
  { place: 'Yosemite', prompt: '7 jours randonnée à Yosemite en Californie', expDest: 'Yosemite', expDays: 7, expAct: 'hiking' },
  { place: 'New York', prompt: '5 jours city-trip à New York en couple', expDest: 'New York', expDays: 5, expParty: 2, expAct: 'citytrip' },
  { place: 'Costa Rica', prompt: '11 jours nature et plages au Costa Rica en famille', expDest: 'Costa Rica', expDays: 11, expParty: 4 },
  { place: 'Bolivie', prompt: '10 jours en Bolivie Salar d’Uyuni et La Paz', expDest: 'Bolivie', expDays: 10 },
  { place: 'Chili', prompt: '12 jours road-trip désert d’Atacama au Chili', expDest: 'Atacama', expDays: 12, expAct: 'roadtrip' },
  { place: 'Mexique', prompt: '10 jours culturel et plages au Mexique Yucatan', expDest: 'Mexique', expDays: 10 },
  { place: 'Colombie', prompt: '12 jours en Colombie Bogota et vallée de Cocora', expDest: 'Colombie', expDays: 12 },
  { place: 'Équateur', prompt: '9 jours en Équateur Andes et Cotopaxi', expDest: 'Équateur', expDays: 9 },
  { place: 'Brésil', prompt: '10 jours au Brésil Rio et plages', expDest: 'Brésil', expDays: 10 },
  { place: 'Utah', prompt: '8 jours en van dans les parcs de l’Utah aux États-Unis', expDest: 'Utah', expDays: 8, expAct: 'vanlife' },
  { place: 'Banff', prompt: '7 jours randonnée à Banff dans les Rocheuses canadiennes', expDest: 'Banff', expDays: 7, expAct: 'hiking' },
  { place: 'Alaska', prompt: '10 jours bivouac et kayak en Alaska', expDest: 'Alaska', expDays: 10, expAct: 'bivouac' },
  { place: 'Argentine', prompt: '12 jours en Argentine Buenos Aires et Mendoza', expDest: 'Argentine', expDays: 12 },
  { place: 'Guatemala', prompt: '9 jours volcans et lacs au Guatemala', expDest: 'Guatemala', expDays: 9 },
  { place: 'Guadeloupe', prompt: '7 jours plage et rando Soufrière en Guadeloupe', expDest: 'Guadeloupe', expDays: 7 },
  { place: 'Martinique', prompt: '7 jours en Martinique en famille', expDest: 'Martinique', expDays: 7, expParty: 4 },
  { place: 'Montréal', prompt: '4 jours city-trip à Montréal sans voiture', expDest: 'Montréal', expDays: 4, expAct: 'citytrip', expCarFree: true },

  // Afrique & Océan Indien (66-80)
  { place: 'Maroc', prompt: '6 jours trek dans le désert du Maroc et Atlas', expDest: 'Maroc', expDays: 6, expAct: 'trekking' },
  { place: 'Réunion', prompt: '10 jours de trek à La Réunion Mafate et Piton des Neiges', expDest: 'Réunion', expDays: 10, expAct: 'trekking' },
  { place: 'Tanzanie', prompt: '8 jours ascension du Kilimandjaro en Tanzanie', expDest: 'Kilimandjaro', expDays: 8 },
  { place: 'Afrique du Sud', prompt: '12 jours roadtrip en Afrique du Sud Le Cap', expDest: 'Afrique du Sud', expDays: 12, expAct: 'roadtrip' },
  { place: 'Namibie', prompt: '12 jours road-trip et bivouac en Namibie', expDest: 'Namibie', expDays: 12, expAct: 'bivouac' },
  { place: 'Madagascar', prompt: '14 jours aventure à Madagascar', expDest: 'Madagascar', expDays: 14 },
  { place: 'Cap-Vert', prompt: '7 jours randonnée à Santo Antão au Cap-Vert', expDest: 'Cap-Vert', expDays: 7, expAct: 'hiking' },
  { place: 'Kenya', prompt: '9 jours safari et nature au Kenya', expDest: 'Kenya', expDays: 9 },
  { place: 'Égypte', prompt: '8 jours culturel en Égypte Louxor et Nil', expDest: 'Égypte', expDays: 8, expAct: 'cultural' },
  { place: 'Tunisie', prompt: '5 jours soleil et désert en Tunisie', expDest: 'Tunisie', expDays: 5 },
  { place: 'Sénégal', prompt: '8 jours découverte au Sénégal', expDest: 'Sénégal', expDays: 8 },
  { place: 'Maurice', prompt: '7 jours plage à l’île Maurice en couple', expDest: 'Maurice', expDays: 7, expParty: 2, expAct: 'beach' },
  { place: 'Seychelles', prompt: '8 jours plages aux Seychelles', expDest: 'Seychelles', expDays: 8, expAct: 'beach' },
  { place: 'Marrakech', prompt: '4 jours à Marrakech en couple', expDest: 'Marrakech', expDays: 4, expParty: 2 },
  { place: 'Toubkal', prompt: '4 jours ascension du Toubkal au Maroc', expDest: 'Toubkal', expDays: 4 },

  // Océanie (81-88)
  { place: 'Nouvelle-Zélande', prompt: '14 jours en van en Nouvelle-Zélande île du sud', expDest: 'Nouvelle-Zélande', expDays: 14, expAct: 'vanlife' },
  { place: 'Australie', prompt: '14 jours roadtrip en Australie côte est', expDest: 'Australie', expDays: 14, expAct: 'roadtrip' },
  { place: 'Tasmanie', prompt: '8 jours randonnée en Tasmanie', expDest: 'Tasmanie', expDays: 8, expAct: 'hiking' },
  { place: 'Polynésie', prompt: '10 jours plage et kayak en Polynésie Tahiti', expDest: 'Polynésie', expDays: 10 },
  { place: 'Nouvelle-Calédonie', prompt: '10 jours nature en Nouvelle-Calédonie', expDest: 'Nouvelle-Calédonie', expDays: 10 },
  { place: 'Sydney', prompt: '5 jours city-trip à Sydney', expDest: 'Sydney', expDays: 5, expAct: 'citytrip' },
  { place: 'Queenstown', prompt: '6 jours trail et montagne à Queenstown', expDest: 'Queenstown', expDays: 6, expAct: 'trail' },
  { place: 'Fidji', prompt: '8 jours plage aux Fidji en couple', expDest: 'Fidji', expDays: 8, expParty: 2, expAct: 'beach' },

  // Demandes ultra-vagues / piégeuses / grand public / contraintes dures (89-100)
  { place: 'Vague soleil', prompt: 'je veux partir au soleil pas trop loin', profile: 'touriste' },
  { place: 'Vague nature', prompt: 'un bol d air en nature ce week-end', expDays: 2, profile: 'polyvalent' },
  { place: 'Vague pas cher', prompt: 'partir loin pas cher 5 jours', expDays: 5, profile: 'touriste' },
  { place: 'Vague bivouac', prompt: 'envie de dormir sous les étoiles 2 nuits', expDays: 3, expAct: 'bivouac', profile: 'aventurier' },
  { place: 'Vague famille', prompt: 'vacances en famille une semaine sans se prendre la tête', expDays: 7, expParty: 4, profile: 'touriste' },
  { place: 'Vague train', prompt: 'escapade romantique en train sans voiture', expCarFree: true, profile: 'touriste' },
  { place: 'Vague velo', prompt: '3 jours à vélo tranquille', expDays: 3, expAct: 'cycling', profile: 'polyvalent' },
  { place: 'Vague trail', prompt: 'week-end trail montagne intense', expDays: 2, expAct: 'trail', profile: 'aventurier' },
  { place: 'Vague surf', prompt: 'une semaine mer et soleil à deux', expDays: 7, expParty: 2, expAct: 'beach', profile: 'touriste' },
  { place: 'Vague hiver', prompt: '4 jours neige et raquettes', expDays: 4, expAct: 'ski', profile: 'polyvalent' },
  { place: 'Vague minimal', prompt: 'partir', profile: 'touriste' },
  { place: 'Vague typo', prompt: 'rando pyrenees 4j bivouak depui toulouse', expDays: 4, expAct: 'bivouac', profile: 'aventurier' },
];

function makeFusion(profile: 'touriste' | 'polyvalent' | 'aventurier', homeCity: string): UserFusionContext {
  return {
    userId: 'stress-user',
    displayName: 'Testeur',
    homeCity,
    homeCountryCode: 'FR',
    inferredProfile: profile,
    inferredLevel: profile === 'aventurier' ? 'aguerri' : profile === 'polyvalent' ? 'regulier' : 'debut',
    favoriteActivities: profile === 'aventurier' ? ['hiking', 'bivouac'] : [],
    recentDestinations: [],
    clubNames: profile === 'aventurier' ? ['Club Alpin'] : [],
    inventory: [
      {
        id: 'i-poles',
        name: 'Bâtons de marche Carbone',
        brand: 'Leki',
        category: 'Progression',
        weightG: 400,
        condition: 'usé',
        status: 'en_stock',
        isLent: false,
        maintenanceDueAt: null,
        expiryDate: null,
        quantity: 1,
      },
      {
        id: 'i-bag',
        name: 'Sac à dos 40L',
        brand: 'Osprey',
        category: 'Portage',
        weightG: 1100,
        condition: 'bon',
        status: 'en_stock',
        isLent: false,
        maintenanceDueAt: null,
        expiryDate: null,
        quantity: 1,
      },
    ],
    socialListings: [
      {
        id: 's-poles',
        ownerId: 'u-lucas',
        ownerName: 'Lucas',
        ownerAvatar: null,
        relation: 'abonne',
        itemName: 'Bâtons de marche Black Diamond',
        brand: 'Black Diamond',
        category: 'Progression',
        weightG: 380,
        condition: 'bon',
        listingMode: 'pret',
        priceEur: null,
      },
    ],
    shopCatalog: [],
  };
}

describe('Compas V6 — Stress Test Mondial (100 demandes variées)', () => {
  it('exécute et audite les 100 demandes mondiales (Vague 1 diagnostic)', async () => {
    const failures: string[] = [];
    const cities = ['Lyon', 'Paris', 'Marseille', 'Bordeaux', 'Toulouse', 'Nantes', 'Lille'];

    for (let i = 0; i < DESTINATIONS_100.length; i++) {
      const s = DESTINATIONS_100[i];
      const profile = s.profile ?? (i % 3 === 0 ? 'aventurier' : i % 3 === 1 ? 'polyvalent' : 'touriste');
      const fusion = makeFusion(profile, cities[i % cities.length]);
      const todayIso = s.today ?? '2026-11-28';

      const extracted = parseIntentRules(s.prompt, todayIso, 'fr');
      const resolved = resolveIntentWithDeductions({
        prompt: s.prompt,
        extractedActions: extracted,
        hardSettings: {},
        fusion,
        todayIso,
      });

      if (s.expDest) {
        const normRes = resolved.destination.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const normExp = s.expDest.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (!normRes.includes(normExp)) {
          failures.push(`#${i + 1} [${s.place}] DEST: attendu "${s.expDest}", obtenu "${resolved.destination}"`);
        }
      }
      if (s.expDays && resolved.durationDays !== s.expDays) {
        failures.push(`#${i + 1} [${s.place}] DAYS: attendu ${s.expDays}, obtenu ${resolved.durationDays}`);
      }
      if (s.expParty && resolved.partySize !== s.expParty) {
        failures.push(`#${i + 1} [${s.place}] PARTY: attendu ${s.expParty}, obtenu ${resolved.partySize}`);
      }
      if (s.expAct && resolved.activity !== s.expAct) {
        failures.push(`#${i + 1} [${s.place}] ACT: attendu ${s.expAct}, obtenu ${resolved.activity}`);
      }
      if (s.expCarFree && !resolved.carFree) {
        failures.push(`#${i + 1} [${s.place}] CARFREE: attendu true, obtenu false`);
      }

      const kit = buildFusionKit({
        activity: resolved.activity,
        nights: resolved.nights,
        durationDays: resolved.durationDays,
        startDate: resolved.startDate,
        fusion,
      });
      if (kit.length === 0) {
        failures.push(`#${i + 1} [${s.place}] KIT vide`);
      }
      // Vérifie que si bâtons requis, l'alerte usure + offre Lucas sont bien là
      const poles = kit.find((k) => k.name.toLowerCase().includes('bâtons'));
      if (poles && (poles.status !== 'owned_worn' || poles.socialOffers[0]?.ownerName !== 'Lucas')) {
        failures.push(`#${i + 1} [${s.place}] SOCIAL_GEAR: échec détection usure/Lucas`);
      }
    }

    // Rust/WASM sanity check sur un cas mondial
    const rust = await computeTripBiomechanicsRust({
      activity: 'trekking',
      level: 'regulier',
      days: [
        {
          day: 1,
          date: '2026-12-05',
          title: 'Étape 1',
          from: 'A',
          to: 'B',
          lat: 27.98,
          lon: 86.92,
          distanceKm: 12,
          elevationGainM: 800,
          move: 'marche',
          stayName: 'Lodge',
          stayKind: 'refuge',
          stayPriceEur: 35,
          notes: null,
        },
      ],
      kit: [],
    });
    expect(rust?.engineUsed).toBe('rust_wasm_local');

    if (failures.length > 0) {
      console.info(`\n=== VAGUE 1 RAPPORT : ${100 - failures.length}/100 PASS (${failures.length} écarts) ===`);
      console.info(failures.slice(0, 40).join('\n'));
    }
    expect(failures).toEqual([]);
  });
});
