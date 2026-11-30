import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ResolvedTripIntent } from '../../engine/deductionEngine';
import type { CompasV6Day, UserFusionContext } from '../../types';
import type { DayCoupledState } from '../types';
import { buildCorridorDecisionNodes } from '../corridorEnrichmentEngine';
import {
  fuzzWildSpot250m,
  loadCorridorEcosystemItems,
} from '../../server/corridorSocialPokedexLoader';

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function makeLaplandDays(): CompasV6Day[] {
  return [
    {
      day: 1,
      date: '2026-12-10',
      title: 'Rovaniemi — Forêt boréale d’Ounasvaara',
      from: 'Rovaniemi',
      to: 'Ounasvaara',
      lat: 66.5039,
      lon: 25.7294,
      distanceKm: 11,
      elevationGainM: 210,
      move: 'Raquettes en taïga',
      stayName: 'Cabane libre Ounasvaara',
      stayKind: 'bivouac',
      stayPriceEur: 0,
      notes: 'Approche polaire douce.',
    },
    {
      day: 2,
      date: '2026-12-11',
      title: 'Saariselkä — Parc national Urho Kekkonen',
      from: 'Ounasvaara',
      to: 'Saariselkä',
      lat: 68.4195,
      lon: 27.4161,
      distanceKm: 14,
      elevationGainM: 320,
      move: 'Randonnée crête arctique',
      stayName: 'Refuge Kiilopää',
      stayKind: 'refuge',
      stayPriceEur: 42,
      notes: 'Ciel noir idéal pour les aurores.',
    },
    {
      day: 3,
      date: '2026-12-12',
      title: 'Lac Inari — Presqu’île sauvage Sámi',
      from: 'Saariselkä',
      to: 'Inari',
      lat: 68.906,
      lon: 27.0275,
      distanceKm: 13,
      elevationGainM: 180,
      move: 'Rive gelée et forêt de pins',
      stayName: 'Cabane du lac Inari',
      stayKind: 'bivouac',
      stayPriceEur: 0,
      notes: 'Territoire à rennes sauvages.',
    },
    {
      day: 4,
      date: '2026-12-13',
      title: 'Abisko — Canyon gelé & Sky Station',
      from: 'Inari',
      to: 'Abisko',
      lat: 68.3495,
      lon: 18.8312,
      distanceKm: 10,
      elevationGainM: 250,
      move: 'Sentier du canyon',
      stayName: 'STF Abisko Turiststation',
      stayKind: 'hebergement',
      stayPriceEur: 95,
      notes: 'Dernière nuit sous les aurores.',
    },
  ];
}

function makeLaplandIntent(): ResolvedTripIntent {
  return {
    origin: 'Paris',
    destination: 'Laponie',
    startDate: '2026-12-10',
    endDate: '2026-12-13',
    durationDays: 4,
    partySize: 2,
    activity: 'trekking',
    pace: 'normal',
    nights: 'mixte',
    level: 'regulier',
    budgetEur: 650,
    carFree: false,
    maxPackKg: 11,
    wishes: ['aurores_boreales', 'faune_sauvage'],
    avoid: [],
    deductions: [],
  };
}

function makeLaplandFusion(): UserFusionContext {
  return {
    userId: 'user-me',
    displayName: 'Arthur',
    homeCity: 'Lyon',
    homeCountryCode: 'FR',
    inferredProfile: 'aventurier',
    inferredLevel: 'regulier',
    favoriteActivities: ['trekking', 'bivouac'],
    recentDestinations: ['Vercors', 'Lofoten'],
    clubNames: ['Club Grand Nord'],
    inventory: [],
    socialListings: [],
    shopCatalog: [],
    circleUserIds: ['friend-lea'],
    clubIds: ['club-nord'],
    dna: {
      archetype: 'explorateur_sauvage',
      implicitWishes: [
        {
          keyword: 'aurores_boreales',
          label: 'Aurores boréales',
          source: 'community_post',
          excerpt: 'Je rêverais de voir des aurores boréales en Laponie cet hiver',
          confidence: 0.94,
        },
      ],
      practicedSports: ['trekking', 'bivouac', 'ski'],
      pokedexAffinities: {
        kingdoms: ['Animalia'],
        recentSpecies: ['Bouquetin des Alpes'],
        observedCount: 12,
      },
      kalmanPace: {
        flatKmh: 4.5,
        climbMPerHour: 430,
        enduranceIndex: 0.82,
      },
      preferredBiomes: ['polaire', 'montagne'],
      dnaSignatureHash: 'dna-lapland-test-01',
      summaryLine: 'Explorateur sauvage attiré par le Grand Nord et la faune',
    },
  };
}

function makeDayStates(days: CompasV6Day[]): DayCoupledState[] {
  return days.map((d) => ({
    dayIndex: d.day,
    dateIso: d.date ?? '2026-12-10',
    startCoord: { lat: d.lat ?? 68.4, lon: d.lon ?? 27.0 },
    endCoord: { lat: d.lat ?? 68.4, lon: d.lon ?? 27.0 },
    startTimeMin: 540,
    arrivalTimeMin: 860,
    sunsetTimeMin: 900,
    availableWindowMin: 360,
    estimatedDurationMin: 240,
    distanceKm: d.distanceKm ?? 12,
    elevationGainM: d.elevationGainM ?? 200,
    elevationLossM: 180,
    maxAltitudeM: 480,
    sleepAltitudeM: 320,
    fatigueMetabolic: 0.3,
    fatigueEccentric: 0.15,
    fatigueTotal: 0.25,
    acclimatizedAltM: 500,
    packWeightKg: 10,
    hydrationLiters: 2,
    waterResupplyOk: true,
    sleepRecoveryFactor: 0.85,
    dayCostEur: 55,
    remainingBudgetEur: 400,
    fitScore: 88,
    planB: {
      label: `Repli village — ${d.to}`,
      bailoutCoord: { lat: (d.lat ?? 68.4) - 0.02, lon: (d.lon ?? 27.0) + 0.02 },
      distanceKm: 3.2,
      durationMin: 45,
      triggerCondition: 'grand froid / blizzard',
      shelterKind: 'refuge',
      source: 'verified_anchor',
    },
  }));
}

/**
 * Construit un faux client Supabase chainable (thenable) renvoyant des tables mockées.
 */
function createMockSupabase(tables: Record<string, Array<Record<string, unknown>>>): SupabaseClient {
  const makeBuilder = (table: string) => {
    const rows = tables[table] ?? [];
    const result = Promise.resolve({ data: rows, error: null });
    const builder: Record<string, unknown> = {
      select: () => builder,
      eq: () => builder,
      neq: () => builder,
      in: () => builder,
      or: () => builder,
      gte: () => builder,
      lte: () => builder,
      gt: () => builder,
      lt: () => builder,
      order: () => builder,
      limit: () => builder,
      maybeSingle: () => Promise.resolve({ data: rows[0] ?? null, error: null }),
      then: result.then.bind(result),
      catch: result.catch.bind(result),
    };
    return builder;
  };

  return {
    from: (table: string) => makeBuilder(table),
  } as unknown as SupabaseClient;
}

describe('Corridor Social & Pokédex Ecosystem Loader (Task 5)', () => {
  const RAW_BIVOUAC_LAT = 68.9062;
  const RAW_BIVOUAC_LON = 27.0281;

  const mockTables: Record<string, Array<Record<string, unknown>>> = {
    public_profiles: [
      { id: 'friend-lea', display_name: 'Léa', avatar_url: 'https://cdn.lkdv.test/lea.jpg' },
      { id: 'stranger-pub', display_name: 'Marc', avatar_url: 'https://cdn.lkdv.test/marc.jpg' },
      { id: 'stranger-priv', display_name: 'Inconnu Privé', avatar_url: null },
    ],
    community_posts: [
      {
        id: 'post-public-1',
        author_id: 'stranger-pub',
        title: 'Ciel dégagé à Saariselkä',
        content: 'Superbe nuit claire au parc Urho Kekkonen, pistes damées propres.',
        image_url: 'https://cdn.lkdv.test/saariselka.jpg',
        audience: 'public',
        lat: 68.421,
        lng: 27.419,
        likes_count: 42,
        created_at: '2026-11-28T10:00:00Z',
      },
      {
        id: 'post-friend-1',
        author_id: 'friend-lea',
        title: 'Nuit magique sous les aurores à Inari',
        content: 'Bivouac féérique au bord du lac Inari, feu de bois et ciel vert intense.',
        image_url: 'https://cdn.lkdv.test/inari-aurora.jpg',
        audience: 'abonnies',
        lat: 68.909,
        lng: 27.031,
        likes_count: 19,
        created_at: '2026-11-29T08:00:00Z',
      },
      {
        id: 'post-private-stranger',
        author_id: 'stranger-priv',
        title: 'Journal privé secret Inari',
        content: 'Ce post privé ne doit jamais apparaître sur le tracé.',
        image_url: 'https://cdn.lkdv.test/secret.jpg',
        audience: 'private',
        lat: 68.906,
        lng: 27.028,
        likes_count: 0,
        created_at: '2026-11-29T09:00:00Z',
      },
      {
        id: 'post-private-friend',
        author_id: 'friend-lea',
        title: 'Brouillon privé Léa',
        content: 'Ne pas exposer les posts strictement privés des non-propriétaires.',
        image_url: null,
        audience: 'private',
        lat: 68.907,
        lng: 27.029,
        likes_count: 0,
        created_at: '2026-11-29T09:10:00Z',
      },
    ],
    post_stories: [
      {
        id: 'story-friend-1',
        author_id: 'friend-lea',
        club_id: null,
        image_url: 'https://cdn.lkdv.test/story-aurora-lea.jpg',
        storage_path: null,
        caption: 'Aurore verte en direct au-dessus de Saariselkä !',
        media_type: 'image',
        visibility: 'public',
        created_at: '2026-11-29T20:00:00Z',
        expires_at: '2099-12-31T23:59:59Z',
        composition: { lat: 68.42, lng: 27.415 },
      },
      {
        id: 'story-private-stranger',
        author_id: 'stranger-priv',
        club_id: null,
        image_url: 'https://cdn.lkdv.test/story-secret.jpg',
        storage_path: null,
        caption: 'Story privée',
        media_type: 'image',
        visibility: 'private',
        created_at: '2026-11-29T20:00:00Z',
        expires_at: '2099-12-31T23:59:59Z',
        composition: { lat: 68.42, lng: 27.415 },
      },
    ],
    pokedex_observations: [
      {
        id: 'obs-public-1',
        user_id: 'stranger-pub',
        taxon_id: 944,
        common_name: 'Lagopède alpin',
        scientific_name: 'Lagopus muta',
        kingdom: 'Animalia',
        lat: 68.419,
        lng: 27.417,
        place_label: 'Crête Saariselkä',
        note: 'Plumage blanc parfait dans la neige.',
        photo_url: 'https://cdn.lkdv.test/lagopede.jpg',
        observed_at: '2026-11-27T11:00:00Z',
      },
      {
        id: 'obs-friend-renne',
        user_id: 'friend-lea',
        taxon_id: 42195,
        common_name: 'Renne sauvage',
        scientific_name: 'Rangifer tarandus',
        kingdom: 'Animalia',
        lat: 68.905,
        lng: 27.026,
        place_label: 'Rive nord du lac Inari',
        note: 'Petit troupeau paisible à l’aube en lisière de forêt.',
        photo_url: 'https://cdn.lkdv.test/renne.jpg',
        observed_at: '2026-11-28T07:30:00Z',
      },
    ],
    places: [
      {
        id: 'place-bivouac-inari',
        name: 'Clairière sauvage des pins d’Inari',
        category: 'bivouac',
        latitude: RAW_BIVOUAC_LAT,
        longitude: RAW_BIVOUAC_LON,
        altitude_m: 145,
        description: 'Sol plat abrité du vent du nord près du lac.',
        sensitivity: 'sensitive',
        author_id: 'friend-lea',
      },
    ],
    club_events: [
      {
        id: 'club-evt-lapland',
        club_id: 'club-nord',
        title: 'Traversée raquettes Saariselkä',
        starts_at: '2026-12-11T08:30:00Z',
        location_name: 'Saariselkä',
        lat: 68.42,
        lng: 27.41,
      },
    ],
  };

  it('fuzzWildSpot250m floute de manière déterministe entre 150 m et 350 m sans jamais renvoyer les coordonnées exactes', () => {
    const a1 = fuzzWildSpot250m(RAW_BIVOUAC_LAT, RAW_BIVOUAC_LON, 'place-bivouac-inari');
    const a2 = fuzzWildSpot250m(RAW_BIVOUAC_LAT, RAW_BIVOUAC_LON, 'place-bivouac-inari');
    expect(a1).toEqual(a2);
    expect(a1.lat === RAW_BIVOUAC_LAT && a1.lon === RAW_BIVOUAC_LON).toBe(false);

    const distM = haversineMeters(RAW_BIVOUAC_LAT, RAW_BIVOUAC_LON, a1.lat, a1.lon);
    expect(distM).toBeGreaterThanOrEqual(150);
    expect(distM).toBeLessThanOrEqual(350);

    const midLat = fuzzWildSpot250m(45.1885, 5.7245, 'vercors-wild-1');
    const distMidM = haversineMeters(45.1885, 5.7245, midLat.lat, midLat.lon);
    expect(distMidM).toBeGreaterThanOrEqual(150);
    expect(distMidM).toBeLessThanOrEqual(350);
  });

  it('loadCorridorEcosystemItems priorise le cercle proche (ami/club), floute le bivouac sauvage et exclut les posts privés', async () => {
    const supabase = createMockSupabase(mockTables);
    const days = makeLaplandDays();

    const bundle = await loadCorridorEcosystemItems({
      supabase,
      userId: 'user-me',
      days,
      circleUserIds: ['friend-lea'],
      clubIds: ['club-nord'],
    });

    // Posts privés exclus (ni étranger, ni brouillon privé d'un non-propriétaire)
    expect(bundle.posts.some((p) => p.id === 'post-private-stranger')).toBe(false);
    expect(bundle.posts.some((p) => p.id === 'post-private-friend')).toBe(false);
    expect(bundle.posts.length).toBe(2);
    expect(bundle.posts[0].id).toBe('post-friend-1');
    expect(bundle.posts[0].author.relation).toBe('ami');
    expect(bundle.posts[1].author.relation).toBe('communaute');

    // Pokédex : l'observation d'ami (Renne sauvage) passe AVANT le public
    expect(bundle.pokedex.length).toBe(2);
    expect(bundle.pokedex[0].commonName).toBe('Renne sauvage');
    expect(bundle.pokedex[0].author.relation).toBe('ami');
    expect(bundle.pokedex[0].author.name).toBe('Léa');
    expect(bundle.pokedex[1].author.relation).toBe('communaute');

    // Stories : story privée exclue, story publique d'amie bien formatée pour StoriesViewer
    expect(bundle.stories.length).toBe(1);
    expect(bundle.stories[0].author.relation).toBe('ami');
    expect(bundle.stories[0].storyUser.slides[0]?.image).toBe(
      'https://cdn.lkdv.test/story-aurora-lea.jpg',
    );

    // Bivouac sauvage : flouté ~250 m
    expect(bundle.bivouacPlaces.length).toBe(1);
    const spot = bundle.bivouacPlaces[0];
    expect(spot.isWildFuzzed).toBe(true);
    expect(spot.lat === RAW_BIVOUAC_LAT && spot.lon === RAW_BIVOUAC_LON).toBe(false);
    const bivouacDistM = haversineMeters(RAW_BIVOUAC_LAT, RAW_BIVOUAC_LON, spot.lat, spot.lon);
    expect(bivouacDistM).toBeGreaterThanOrEqual(150);
    expect(bivouacDistM).toBeLessThanOrEqual(350);
  });

  it('buildCorridorDecisionNodes place posts, stories, Pokédex ami, bivouac flouté, petits plaisirs et plusieurs activités sur 4 jours en Laponie', async () => {
    const supabase = createMockSupabase(mockTables);
    const days = makeLaplandDays();
    const intent = makeLaplandIntent();
    const fusion = makeLaplandFusion();
    const dayStates = makeDayStates(days);

    const nodes = await buildCorridorDecisionNodes({
      supabase,
      intent,
      fusion,
      days,
      dayStates,
      mapPois: [],
    });

    // Jamais de post privé dans les nœuds
    expect(nodes.some((n) => n.postId === 'post-private-stranger')).toBe(false);
    expect(nodes.some((n) => n.postId === 'post-private-friend')).toBe(false);

    // Posts sociaux
    const postNodes = nodes.filter((n) => n.kind === 'social_post');
    expect(postNodes.length).toBeGreaterThanOrEqual(2);
    expect(postNodes[0].author?.relation).toBe('ami');
    expect(postNodes[0].postId).toBe('post-friend-1');

    // Stories sociales avec storyUser.slides[0].image valide
    const storyNodes = nodes.filter((n) => n.kind === 'social_story');
    expect(storyNodes.length).toBeGreaterThanOrEqual(1);
    expect(storyNodes[0].storyUser?.slides[0]?.image).toBe(
      'https://cdn.lkdv.test/story-aurora-lea.jpg',
    );

    // Pokédex : Renne sauvage de Léa classé en premier avec relation 'ami'
    const pokedexNodes = nodes.filter((n) => n.kind === 'pokedex_spotted');
    expect(pokedexNodes.length).toBeGreaterThanOrEqual(2);
    expect(pokedexNodes[0].author?.relation).toBe('ami');
    expect(pokedexNodes[0].pokedex?.commonName).toBe('Renne sauvage');
    expect(pokedexNodes[0].pokedex?.taxonId).toBe(42195);

    // Bivouac sauvage flouté (150m - 350m des coordonnées brutes)
    const bivouacNodes = nodes.filter((n) => n.kind === 'bivouac_spot');
    expect(bivouacNodes.length).toBeGreaterThanOrEqual(1);
    const communityBivouac = bivouacNodes.find((n) => n.title.includes('Inari'));
    expect(communityBivouac).toBeDefined();
    const distM = haversineMeters(
      RAW_BIVOUAC_LAT,
      RAW_BIVOUAC_LON,
      communityBivouac!.lat,
      communityBivouac!.lon,
    );
    expect(distM).toBeGreaterThanOrEqual(150);
    expect(distM).toBeLessThanOrEqual(350);

    // Plusieurs activités distinctes sur le voyage (dont aurores boréales avec badge de provenance)
    const activityNodes = nodes.filter((n) => n.kind === 'activity_gem');
    expect(activityNodes.length).toBeGreaterThanOrEqual(3);
    const distinctActivityDays = new Set(activityNodes.map((n) => n.day));
    expect(distinctActivityDays.size).toBeGreaterThanOrEqual(3);
    const auroraActivity = activityNodes.find((n) => /aurore/i.test(n.title));
    expect(auroraActivity).toBeDefined();
    expect(auroraActivity?.provenanceBadge).toBeTruthy();

    // Petit plaisir / récupération froid (sauna nordique, etc.)
    const pleasureNodes = nodes.filter((n) => n.kind === 'petit_plaisir');
    expect(pleasureNodes.length).toBeGreaterThanOrEqual(1);
    expect(pleasureNodes[0].provenanceBadge).toBeTruthy();

    // Contrat d'explicabilité strict sur tous les nœuds
    for (const node of nodes) {
      expect(node.whyChosen.length).toBeGreaterThan(20);
      expect(node.alternative.label.length).toBeGreaterThan(5);
    }
  });
});
