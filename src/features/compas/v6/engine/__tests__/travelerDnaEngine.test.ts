import { describe, expect, it } from 'vitest';
import {
  extractImplicitWishesFromTexts,
  synthesizeTravelerDna,
  type TravelerDnaSynthesisInput,
} from '../travelerDnaEngine';

describe('travelerDnaEngine — extractImplicitWishesFromTexts', () => {
  it('extracts aurores_boreales and grands_paysages from a French community post', () => {
    const wishes = extractImplicitWishesFromTexts([
      {
        text: "J'aime les paysages magnifiques et je rêverais de voir des aurores boréales",
        source: 'community_post',
      },
    ]);

    const keywords = wishes.map((w) => w.keyword);
    expect(keywords).toContain('aurores_boreales');
    expect(keywords).toContain('grands_paysages');

    for (const wish of wishes) {
      expect(wish.source).toBe('community_post');
      expect(wish.confidence).toBeGreaterThan(0);
      expect(wish.confidence).toBeLessThanOrEqual(1);
      expect(wish.excerpt.length).toBeGreaterThan(0);
      expect(wish.excerpt.length).toBeLessThanOrEqual(110);
    }
  });

  it('deduplicates wishes by keyword and keeps the highest confidence and a clean short excerpt', () => {
    const longPrefix = 'A'.repeat(90);
    const wishes = extractImplicitWishesFromTexts([
      {
        text: 'Petit commentaire sur la Laponie.',
        source: 'comment',
      },
      {
        text: `${longPrefix} Je rêve vraiment de voir des aurores boréales sous un ciel arctique pur en Laponie cet hiver !`,
        source: 'community_post',
      },
    ]);

    const auroraWishes = wishes.filter((w) => w.keyword === 'aurores_boreales');
    expect(auroraWishes).toHaveLength(1);
    expect(auroraWishes[0].source).toBe('community_post');
    expect(auroraWishes[0].confidence).toBeGreaterThanOrEqual(0.8);
    expect(auroraWishes[0].excerpt.length).toBeLessThanOrEqual(110);
  });

  it('recognizes all 10 French/English travel dream categories', () => {
    const wishes = extractImplicitWishesFromTexts([
      {
        text: 'Observer la faune et des bouquetins puis photographier un volcan en éruption et un glacier.',
        source: 'carnet',
      },
      {
        text: 'Dormir sous les étoiles en bivouac sauvage avant de grimper un sommet à 4000m en alpinisme.',
        source: 'community_post',
      },
      {
        text: 'Découvrir la gastronomie, les marchés, un musée, un château, du snorkeling sur une crique et un onsen.',
        source: 'saved_post',
      },
      {
        text: 'Chasing northern lights over a dramatic fjord.',
        source: 'comment',
      },
    ]);

    const keywords = new Set(wishes.map((w) => w.keyword));
    expect(keywords.has('aurores_boreales')).toBe(true);
    expect(keywords.has('grands_paysages')).toBe(true);
    expect(keywords.has('faune_sauvage')).toBe(true);
    expect(keywords.has('volcans_geologie')).toBe(true);
    expect(keywords.has('bivouac_etoiles')).toBe(true);
    expect(keywords.has('gastronomie_terroir')).toBe(true);
    expect(keywords.has('culture_patrimoine')).toBe(true);
    expect(keywords.has('mer_iles')).toBe(true);
    expect(keywords.has('bien_etre_thermal')).toBe(true);
    expect(keywords.has('sommets_defi')).toBe(true);
  });

  it('returns an empty list for empty or unrelated entries', () => {
    expect(
      extractImplicitWishesFromTexts([
        { text: '   ', source: 'comment' },
        { text: 'Bonjour à tous, super application !', source: 'community_post' },
      ])
    ).toEqual([]);
  });

  it('does not falsely match hiking "marche" as gastronomie_terroir', () => {
    const wishes = extractImplicitWishesFromTexts([
      {
        text: 'Belle marche en montagne au lever du soleil, super journée !',
        source: 'community_post',
      },
    ]);

    expect(wishes.map((w) => w.keyword)).not.toContain('gastronomie_terroir');
  });
});

describe('travelerDnaEngine — synthesizeTravelerDna', () => {
  const profileAInput: TravelerDnaSynthesisInput = {
    inferredProfile: 'aventurier',
    inferredLevel: 'aguerri',
    favoriteActivities: ['trail', 'bivouac', 'trekking'],
    clubNames: ['Club Alpin Mont-Blanc', 'Ultra Trail Vercors'],
    recentDestinations: ['Chamonix', 'Lofoten', 'Laponie'],
    implicitWishes: extractImplicitWishesFromTexts([
      {
        text: "J'adore le bivouac sous les étoiles, les crêtes alpines, la faune sauvage et je rêve de voir des aurores boréales.",
        source: 'community_post',
      },
    ]),
    pokedexObservations: [
      { commonName: 'Renne sauvage', scientificName: 'Rangifer tarandus', kingdom: 'Animalia', placeLabel: 'Abisko' },
      { commonName: 'Bouquetin des Alpes', scientificName: 'Capra ibex', kingdom: 'Animalia', placeLabel: 'Vanoise' },
      { commonName: 'Aigle royal', scientificName: 'Aquila chrysaetos', kingdom: 'Animalia', placeLabel: 'Écrins' },
      { commonName: 'Edelweiss', scientificName: 'Leontopodium nivale', kingdom: 'Plantae', placeLabel: 'Vanoise' },
    ],
    carnetTexts: ['Traversée autonome sous tente en Laponie', 'Ultra trail des crêtes du Mercantour'],
    savedPlaceNames: ['Refuge du Goûter', 'Bivouac Lac Blanc', 'Col du Galibier'],
    kalmanProfile: {
      flat_speed_kmh: 5.8,
      ascent_speed_m_per_h: 540,
      confidence: 0.92,
      sample_count: 22,
    },
    physiology: {
      ctl: 72,
      readinessScore: 88,
      sessionCount: 18,
    },
  };

  const profileBInput: TravelerDnaSynthesisInput = {
    inferredProfile: 'touriste',
    inferredLevel: 'debut',
    favoriteActivities: ['cultural', 'citytrip'],
    clubNames: [],
    recentDestinations: ['Florence', 'Lisbonne', 'Kyoto'],
    implicitWishes: extractImplicitWishesFromTexts([
      {
        text: 'Fan de musées, de patrimoine, de gastronomie, de marchés et de petits cafés en ville.',
        source: 'community_post',
      },
    ]),
    pokedexObservations: [],
    carnetTexts: ['Week-end architecture et cuisine locale à Rome'],
    savedPlaceNames: ['Musée des Offices', 'Marché Time Out Lisbonne'],
    kalmanProfile: {
      flat_speed_kmh: 3.5,
      ascent_speed_m_per_h: 210,
      confidence: 0.65,
      sample_count: 4,
    },
    physiology: {
      ctl: 12,
      readinessScore: 74,
      sessionCount: 2,
    },
  };

  it('produces completely distinct DNA profiles for contrasting travelers (Profile A vs Profile B)', () => {
    const dnaA = synthesizeTravelerDna(profileAInput);
    const dnaB = synthesizeTravelerDna(profileBInput);

    // Distinct archetypes
    expect(dnaA.archetype).not.toBe(dnaB.archetype);
    expect(['explorateur_sauvage', 'sportif_engage']).toContain(dnaA.archetype);
    expect(dnaB.archetype).toBe('epicurien_culturel');

    // Distinct practiced sports
    expect(dnaA.practicedSports).toContain('trail');
    expect(dnaA.practicedSports).toContain('bivouac');
    expect(dnaB.practicedSports).toContain('cultural');
    expect(dnaB.practicedSports).toContain('citytrip');
    expect(dnaA.practicedSports).not.toEqual(dnaB.practicedSports);

    // Distinct Kalman pace telemetry
    expect(dnaA.kalmanPace).not.toBeNull();
    expect(dnaB.kalmanPace).not.toBeNull();
    expect(dnaA.kalmanPace!.flatKmh).toBeGreaterThan(dnaB.kalmanPace!.flatKmh);
    expect(dnaA.kalmanPace!.climbMPerHour).toBeGreaterThan(dnaB.kalmanPace!.climbMPerHour);
    expect(dnaA.kalmanPace!.enduranceIndex).toBeGreaterThan(dnaB.kalmanPace!.enduranceIndex);

    // Distinct preferred biomes
    expect(dnaA.preferredBiomes.length).toBeGreaterThan(0);
    expect(dnaB.preferredBiomes.length).toBeGreaterThan(0);
    expect(dnaA.preferredBiomes).not.toEqual(dnaB.preferredBiomes);

    // Pokédex affinities populated for Profile A, empty for Profile B
    expect(dnaA.pokedexAffinities.observedCount).toBe(4);
    expect(dnaA.pokedexAffinities.kingdoms).toContain('Animalia');
    expect(dnaA.pokedexAffinities.recentSpecies).toContain('Renne sauvage');
    expect(dnaB.pokedexAffinities.observedCount).toBe(0);

    // Deterministic & distinct signature hashes
    expect(dnaA.dnaSignatureHash).not.toBe(dnaB.dnaSignatureHash);
    expect(synthesizeTravelerDna(profileAInput).dnaSignatureHash).toBe(dnaA.dnaSignatureHash);
    expect(dnaA.summaryLine.length).toBeGreaterThan(10);
    expect(dnaB.summaryLine.length).toBeGreaterThan(10);
  });

  it('classifies a scenic aurora & landscapes lover as esthete_contemplatif', () => {
    const dna = synthesizeTravelerDna({
      inferredProfile: 'polyvalent',
      inferredLevel: 'regulier',
      favoriteActivities: ['hiking'],
      clubNames: [],
      recentDestinations: ['Islande', 'Écosse'],
      implicitWishes: extractImplicitWishesFromTexts([
        {
          text: 'Je cherche des paysages magnifiques, des panoramas sur les fjords, des aurores boréales et des sources chaudes.',
          source: 'community_post',
        },
      ]),
      pokedexObservations: [
        { commonName: 'Macareux moine', scientificName: 'Fratercula arctica', kingdom: 'Animalia', placeLabel: 'Vik' },
      ],
      carnetTexts: ['Lumière dorée sur les fjords et volcans'],
      savedPlaceNames: ['Belvédère de Kirkjufell'],
      kalmanProfile: null,
      physiology: null,
    });

    expect(dna.archetype).toBe('esthete_contemplatif');
    expect(dna.kalmanPace).toBeNull();
    expect(dna.preferredBiomes.length).toBeGreaterThan(0);
  });

  it('falls back cleanly to polyvalent for a cold-start user with no signals', () => {
    const dna = synthesizeTravelerDna({
      inferredProfile: 'touriste',
      inferredLevel: 'debut',
      favoriteActivities: [],
      clubNames: [],
      recentDestinations: [],
      implicitWishes: [],
      pokedexObservations: [],
      carnetTexts: [],
      savedPlaceNames: [],
      kalmanProfile: null,
      physiology: null,
    });

    expect(dna.archetype).toBe('polyvalent');
    expect(dna.practicedSports).toEqual([]);
    expect(dna.kalmanPace).toBeNull();
    expect(dna.dnaSignatureHash.length).toBeGreaterThanOrEqual(8);
    expect(dna.summaryLine.length).toBeGreaterThan(5);
  });

  it('uses sensible defaults for partial or zero/NaN Kalman inputs without clamping to 2.0 or emitting NaN', () => {
    const dnaZeroFlat = synthesizeTravelerDna({
      inferredProfile: 'polyvalent',
      inferredLevel: 'regulier',
      favoriteActivities: ['hiking'],
      clubNames: [],
      recentDestinations: [],
      implicitWishes: [],
      kalmanProfile: {
        flat_speed_kmh: 0,
        ascent_speed_m_per_h: 500,
      },
      physiology: null,
    });

    expect(dnaZeroFlat.kalmanPace).not.toBeNull();
    expect(dnaZeroFlat.kalmanPace!.flatKmh).toBe(4.2);
    expect(dnaZeroFlat.kalmanPace!.climbMPerHour).toBe(500);
    expect(Number.isFinite(dnaZeroFlat.kalmanPace!.enduranceIndex)).toBe(true);

    const dnaNanClimb = synthesizeTravelerDna({
      inferredProfile: 'polyvalent',
      inferredLevel: 'regulier',
      favoriteActivities: ['hiking'],
      clubNames: [],
      recentDestinations: [],
      implicitWishes: [],
      kalmanProfile: {
        flat_speed_kmh: 5.1,
        ascent_speed_m_per_h: Number.NaN,
      },
      physiology: null,
    });

    expect(dnaNanClimb.kalmanPace).not.toBeNull();
    expect(dnaNanClimb.kalmanPace!.flatKmh).toBe(5.1);
    expect(dnaNanClimb.kalmanPace!.climbMPerHour).toBe(320);
    expect(Number.isFinite(dnaNanClimb.kalmanPace!.enduranceIndex)).toBe(true);
  });

  it('does not classify a hiking "marche" carnet/post as epicurien_culturel or urbain_patrimoine', () => {
    const dna = synthesizeTravelerDna({
      inferredProfile: 'polyvalent',
      inferredLevel: 'regulier',
      favoriteActivities: ['hiking'],
      clubNames: [],
      recentDestinations: ['Vercors'],
      implicitWishes: extractImplicitWishesFromTexts([
        { text: 'Belle marche en montagne sur les sentiers', source: 'community_post' },
      ]),
      carnetTexts: ['Belle marche en montagne de 15 km'],
      savedPlaceNames: ['Départ de marche du plateau'],
      kalmanProfile: null,
      physiology: null,
    });

    expect(dna.archetype).not.toBe('epicurien_culturel');
    expect(dna.preferredBiomes).not.toContain('urbain_patrimoine');
  });
});
