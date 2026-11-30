import { describe, expect, it } from 'vitest';
import { evaluateBivouacRegulation } from '../bivouacRegulations';
import { parseTransitousItineraries } from '../../server/transitousClient';
import { parseRefugesInfoFeatures } from '../../server/refugesInfoClient';

describe('Chantier 3A — Open-Data Terrain Pro (Transitous, refuges.info, Bivouac légal)', () => {
  it('parses Transitous MOTIS v1 itineraries into clean French transit summaries', () => {
    const sample = {
      itineraries: [
        {
          duration: 14700, // 245 min = 4h05
          transfers: 1,
          startTime: '2026-12-05T07:45:00Z',
          endTime: '2026-12-05T11:50:00Z',
          legs: [
            { mode: 'WALK' },
            { mode: 'HIGHSPEED_RAIL' },
            { mode: 'REGIONAL_RAIL' },
          ],
        },
        {
          duration: 19800,
          transfers: 2,
          legs: [{ mode: 'BUS' }],
        },
      ],
    };

    const itineraries = parseTransitousItineraries(sample);
    expect(itineraries).toHaveLength(2);
    expect(itineraries[0].durationMin).toBe(245);
    expect(itineraries[0].transfers).toBe(1);
    expect(itineraries[0].summary).toContain('TGV / Grande vitesse');
    expect(itineraries[0].summary).toContain('4h05');
    expect(itineraries[0].summary).toContain('1 correspondance');
  });

  it('parses refuges.info GeoJSON features and filters out destroyed huts', () => {
    const sampleGeoJson = {
      type: 'FeatureCollection',
      features: [
        {
          id: 421,
          geometry: { type: 'Point', coordinates: [6.283, 44.918] },
          properties: {
            id: 421,
            nom: 'Refuge du Soreiller',
            type: { valeur: 'refuge gardé' },
            coord: { alt: 2719 },
            places: { valeur: 70 },
            etat: { valeur: 'Ouvert' },
          },
        },
        {
          id: 999,
          geometry: { type: 'Point', coordinates: [6.21, 44.89] },
          properties: {
            id: 999,
            nom: 'Cabane effondrée',
            type: { valeur: 'cabane non gardée' },
            etat: { valeur: 'Détruit' },
          },
        },
      ],
    };

    const huts = parseRefugesInfoFeatures(sampleGeoJson);
    expect(huts).toHaveLength(1);
    expect(huts[0].name).toBe('Refuge du Soreiller');
    expect(huts[0].kind).toBe('refuge');
    expect(huts[0].elevationM).toBe(2719);
    expect(huts[0].places).toBe(70);
    expect(huts[0].label).toContain('2719 m');
    expect(huts[0].label).toContain('70 pl.');
  });

  it('evaluates legal bivouac rules accurately for Calanques, Écrins, GR20, Lapland & Switzerland', () => {
    const calanques = evaluateBivouacRegulation({
      lat: 43.21,
      lon: 5.45,
      countryCode: 'FR',
      destination: 'Calanques de Cassis',
    });
    expect(calanques.status).toBe('prohibited');
    expect(calanques.forcesShelter).toBe(true);

    const ecrins = evaluateBivouacRegulation({
      lat: 44.91,
      lon: 6.28,
      countryCode: 'FR',
      destination: 'Massif des Écrins',
    });
    expect(ecrins.status).toBe('regulated');
    expect(ecrins.allowedHours).toBe('19h–9h');

    const gr20 = evaluateBivouacRegulation({
      lat: 42.22,
      lon: 9.05,
      countryCode: 'FR',
      destination: 'GR20 Corse',
    });
    expect(gr20.status).toBe('regulated');
    expect(gr20.summary).toContain('PNRC');

    const lapland = evaluateBivouacRegulation({
      lat: 66.5,
      lon: 25.72,
      countryCode: 'FI',
      destination: 'Laponie finlandaise',
    });
    expect(lapland.status).toBe('allowed');
    expect(lapland.legalBadge).toContain('Jokamiehenoikeus');

    const swissPark = evaluateBivouacRegulation({
      lat: 46.67,
      lon: 10.2,
      countryCode: 'CH',
      destination: 'Parc National Suisse',
    });
    expect(swissPark.status).toBe('prohibited');
    expect(swissPark.forcesShelter).toBe(true);
  });
});
