import { describe, expect, it } from 'vitest';
import { sanitizeCarnetsRows } from '../useCarnetsFeed';
import type { CarnetFeedRow } from '../communityFeedRpc';

function row(overrides: Partial<CarnetFeedRow> = {}): CarnetFeedRow {
  return {
    id: 'c1',
    title: 'Tour des Écrins',
    destination: 'Massif des Écrins',
    cover_image: null,
    author_id: 'u1',
    author_name: 'Camille',
    author_avatar: null,
    start_date: '2026-07-01',
    end_date: '2026-07-04',
    nb_nuits: 3,
    route_distance_km: null,
    elevation_gain_m: null,
    likes_count: 0,
    comments_count: 0,
    liked_by_me: false,
    travelers: null,
    is_live: false,
    lat: null,
    lng: null,
    distance_km: null,
    visibility: 'public',
    country_iso: 'FR',
    sort_key: 0,
    ...overrides,
  };
}

describe('sanitizeCarnetsRows', () => {
  it('déduplique par identifiant et par couple titre/destination en gardant la version la plus riche', () => {
    const bare = row({ id: 'c-bare', title: 'Tour du Mont-Blanc', destination: 'Chamonix' });
    const rich = row({
      id: 'c-rich',
      title: '  Tour du Mont-Blanc  ',
      destination: 'chamonix',
      cover_image: 'https://cdn.test/cover.jpg',
      distance_km: 165,
      elevation_gain_m: 9800,
    });
    const dupId = row({ id: 'c-rich', title: 'Autre titre ignoré' });

    const out = sanitizeCarnetsRows([bare, rich, dupId], 'discover');
    expect(out.map((r) => r.id)).toEqual(['c-rich']);
  });

  it('filtre les carnets non publics sur les onglets publics et écarte les lignes vides ou de test jetables', () => {
    const out = sanitizeCarnetsRows(
      [
        row({ id: 'c-priv', visibility: 'private', title: 'Carnet privé' }),
        row({ id: 'c-blank', title: '   ', destination: '' }),
        row({ id: 'c-junk', title: 'test_e2e', destination: 'Nowhere' }),
        row({ id: 'c-ok', title: 'Traversée du Vercors', destination: 'Vercors', distance_km: 52 }),
      ],
      'discover',
    );
    expect(out.map((r) => r.id)).toEqual(['c-ok']);
  });
});
