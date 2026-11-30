import { describe, expect, it } from 'vitest';
import {
  buildCompasInspirationUrl,
  buildInspirationPrompt,
  parseCompasUrlInspiration,
} from '../compasInspirationBridge';

describe('compasInspirationBridge — Chantier 2A « Je veux vivre ça »', () => {
  it('builds a wildlife observation prompt & autostart URL from a Pokédex species', () => {
    const url = buildCompasInspirationUrl({
      source: 'pokedex',
      speciesName: 'Renne arctique',
      location: 'Laponie finlandaise',
      coords: [25.72, 66.5],
      durationDays: 4,
    });

    expect(url.startsWith('/explorer?')).toBe(true);
    const parsed = parseCompasUrlInspiration(url.slice(url.indexOf('?') + 1));
    expect(parsed.isCompas).toBe(true);
    expect(parsed.forceNew).toBe(true);
    expect(parsed.autoStart).toBe(true);
    expect(parsed.source).toBe('pokedex');
    expect(parsed.prompt).toContain('Renne arctique');
    expect(parsed.prompt).toContain('Laponie finlandaise');
    expect(parsed.prompt).toContain('4 jours');
  });

  it('builds tailored prompts for all 5 LKDV surfaces (post, story, carnet, club_event, pokedex)', () => {
    const postPrompt = buildInspirationPrompt({
      source: 'post',
      location: 'Vercors',
      title: 'Bivouac sous les étoiles au Grand Veymont #bivouac #alpes',
      tags: ['bivouac', 'étoiles'],
    });
    expect(postPrompt).toContain('Vercors');
    expect(postPrompt).toContain('bivouac');
    expect(postPrompt).not.toContain('#bivouac');

    const storyPrompt = buildInspirationPrompt({
      source: 'story',
      location: 'Chamonix',
      title: 'Lever de soleil au lac Blanc',
    });
    expect(storyPrompt).toContain('Chamonix');
    expect(storyPrompt).toContain('lac Blanc');

    const carnetPrompt = buildInspirationPrompt({
      source: 'carnet',
      title: 'Traversée du Queyras',
      location: 'Queyras',
      durationDays: 6,
    });
    expect(carnetPrompt).toContain('6 jours');
    expect(carnetPrompt).toContain('Queyras');

    const clubPrompt = buildInspirationPrompt({
      source: 'club_event',
      title: 'Boucle du Pic Saint-Loup',
      distanceKm: 18.4,
      elevGainM: 760,
    });
    expect(clubPrompt).toContain('Boucle du Pic Saint-Loup');
    expect(clubPrompt).toContain('18 km');
    expect(clubPrompt).toContain('D+ 760 m');
  });

  it('disables autoStart when prompt is absent or flag is omitted', () => {
    const parsed = parseCompasUrlInspiration('compas=1&tripId=abc-123');
    expect(parsed.isCompas).toBe(true);
    expect(parsed.tripId).toBe('abc-123');
    expect(parsed.autoStart).toBe(false);
    expect(parsed.forceNew).toBe(false);
    expect(parsed.source).toBeNull();
  });
});
