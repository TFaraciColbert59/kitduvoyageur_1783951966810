import { describe, expect, it } from 'vitest';
import {
  NO_OUTING_METRICS,
  SHARED_SUMMARY_METRICS,
} from '@/features/compte/domain/metricVisibility';
import { buildCarnetDetail } from '../buildCarnetDetail';
import type { BuildCarnetDetailInput, CarnetRow } from '../types';

const CARNET: CarnetRow = {
  id: 'c1',
  author_id: 'u1',
  title: 'Tour du Mont-Blanc',
  destination: 'France / Italie / Suisse',
  description: 'Dix jours, trois pays.',
  cover_image: 'https://cdn.test/cover.jpg',
  cover_image_alt: 'Crête au lever du jour',
  start_date: '2026-09-26',
  end_date: '2026-10-02',
  visibility: 'public',
  verified: false,
  likes_count: 6,
  comments_count: 3,
  views_count: 2320,
  distance_km: 106.4,
  denivele_m: 2002,
  groupe_id: null,
  lieu_depart: 'Chamonix',
  lieu_arrivee: 'Chamonix',
};

function input(overrides: Partial<BuildCarnetDetailInput> = {}): BuildCarnetDetailInput {
  return {
    carnet: CARNET,
    author: { id: 'u1', full_name: 'Camille Rochat', handle: 'camille', avatar_url: null, trust_score: 94 },
    hikeSession: null,
    etapes: [],
    moments: [],
    kitItems: [],
    viewerId: null,
    liked: false,
    favorited: false,
    ...overrides,
  };
}

describe('buildCarnetDetail — identité', () => {
  it('reprend les compteurs réels du carnet', () => {
    const detail = buildCarnetDetail(input());
    expect(detail.engagement).toEqual({ likes: 6, comments: 3, views: 2320, liked: false, favorited: false });
  });

  it('ne fabrique aucun auteur quand la ligne est absente', () => {
    const detail = buildCarnetDetail(input({ author: null }));
    expect(detail.author).toBeNull();
  });

  it('ne marque vérifié que si la colonne vaut true', () => {
    expect(buildCarnetDetail(input()).verified).toBe(false);
    expect(buildCarnetDetail(input({ carnet: { ...CARNET, verified: true } })).verified).toBe(true);
  });

  it('calcule la propriété avec le lecteur', () => {
    expect(buildCarnetDetail(input({ viewerId: 'u1' })).isOwner).toBe(true);
    expect(buildCarnetDetail(input({ viewerId: 'u2' })).isOwner).toBe(false);
    expect(buildCarnetDetail(input({ viewerId: null })).isOwner).toBe(false);
  });

  it('retombe sur la destination puis sur un libellé honnête quand le titre manque', () => {
    expect(buildCarnetDetail(input({ carnet: { ...CARNET, title: null } })).title).toBe('France / Italie / Suisse');
    expect(
      buildCarnetDetail(input({ carnet: { ...CARNET, title: null, destination: null } })).title,
    ).toBe('Carnet sans titre');
  });

  it('expose la plage de dates formatée', () => {
    expect(buildCarnetDetail(input()).dateRange).toBe('26 sept. – 2 oct. 2026');
  });
});

describe('buildCarnetDetail — statistiques', () => {
  it('affiche distance et dénivelé une seule fois, sans division', () => {
    const detail = buildCarnetDetail(input({ hikeSession: null }));
    expect(detail.stats.map((s) => s.key)).toEqual(['distance', 'elevation']);
    expect(detail.stats[0].value).toBe('106,4 km');
    expect(detail.stats[1].value).toBe('2\u202f002 m');
  });

  it('dessine la trace trouvée sur une autre sortie que la plus récente', () => {
    const trace = {
      type: 'LineString',
      coordinates: [
        [6.86, 45.83],
        [6.87, 45.84],
      ],
    };
    const detail = buildCarnetDetail(
      input({
        viewerId: 'u1',
        /* La sortie la plus récente n'a pas de trace : elle ne doit plus
           effacer le parcours d'une sortie plus ancienne (constat Vercors). */
        hikeSession: {
          id: 'recent',
          carnet_id: 'c1',
          distance_km: '22',
          elevation_gain_m: '1120',
          duration_seconds: 18000,
          started_at: '2026-09-27T05:00:00Z',
          positions_geojson: null,
        },
        rawSessionIds: ['recent'],
        trace,
      }),
    );
    expect(detail.trace).toBe(trace);
    /* Totaux déclarés du carnet prioritaires ; la trace, elle, reste celle de
       la sortie trouvée par `pickCarnetTrace`. */
    expect(detail.distanceKm).toBeCloseTo(106.4, 6);
    expect(detail.place.lat).toBeCloseTo(45.83, 6);
  });

  it('ne rend aucune trace quand la base n’en porte aucune', () => {
    const detail = buildCarnetDetail(input({ trace: null }));
    expect(detail.trace).toBeNull();
  });

  it('fail-closed sans rawSessionIds : aucune sortie ne fournit trace ni statistiques', () => {
    const detail = buildCarnetDetail(
      input({
        viewerId: 'u1',
        hikeSession: {
          id: 'h1',
          carnet_id: 'c1',
          distance_km: 999,
          elevation_gain_m: 9999,
          duration_seconds: 3600,
          started_at: '2026-09-26T06:00:00Z',
          positions_geojson: {
            type: 'LineString',
            coordinates: [
              [6.86, 45.83],
              [6.87, 45.84],
            ],
          },
        },
      }),
    );

    expect(detail.trace).toBeNull();
    expect(detail.distanceKm).toBe(106.4);
    expect(detail.elevationM).toBe(2002);
    expect(detail.days).toEqual([]);
    expect(detail.elevationProfile).toEqual([]);
  });

  it('préfère les totaux déclarés du carnet pour son propriétaire', () => {
    const detail = buildCarnetDetail(
      input({
        viewerId: 'u1',
        hikeSession: {
          id: 'h1',
          carnet_id: 'c1',
          distance_km: '118.2',
          elevation_gain_m: '2410',
          duration_seconds: 36000,
          started_at: '2026-09-26T06:00:00Z',
          positions_geojson: { type: 'LineString', coordinates: [] },
        },
        rawSessionIds: ['h1'],
      }),
    );
    expect(detail.distanceKm).toBe(106.4);
    expect(detail.elevationM).toBe(2002);
    expect(detail.stats[0].value).toBe('106,4 km');
  });

  it('compte les jours réels des étapes, jamais une division', () => {
    const detail = buildCarnetDetail(
      input({
        etapes: [
          { id: 'e1', jour_numero: 1, ordre: 1, date_etape: null, lieu_depart: 'Chamonix', lieu_arrivee: 'Les Houches', recit: null, distance_km: 12, denivele_m: 800, duree_texte: '5h', meteo: null, temperature_c: null },
          { id: 'e2', jour_numero: 2, ordre: 2, date_etape: null, lieu_depart: 'Les Houches', lieu_arrivee: 'Contamines', recit: null, distance_km: 18, denivele_m: 1200, duree_texte: '7h', meteo: null, temperature_c: null },
        ],
      }),
    );
    const days = detail.stats.find((s) => s.key === 'days');
    expect(days?.value).toBe('2');
    expect(detail.stats.map((s) => s.key)).toEqual(['distance', 'elevation', 'days']);
  });

  it('supprime toute cellule absente', () => {
    const detail = buildCarnetDetail(
      input({ carnet: { ...CARNET, distance_km: null, denivele_m: null } }),
    );
    expect(detail.stats).toEqual([]);
  });
});

describe('buildCarnetDetail — jours, moments, kit', () => {
  it('construit un jour par étape réelle avec sa nuit (carnet_nights)', () => {
    const detail = buildCarnetDetail(
      input({
        etapes: [
          { id: 'e1', jour_numero: 1, ordre: 1, date_etape: '2026-09-26', lieu_depart: 'Chamonix', lieu_arrivee: 'Les Houches', recit: 'Départ sous la pluie.', distance_km: 12, denivele_m: 800, duree_texte: '5h', meteo: 'pluie', temperature_c: 11 },
        ],
        nights: [
          { id: 'h1', dayNumber: 1, name: 'Refuge de Bellachat', type: 'refuge', altitudeM: 2100, infos: null, lat: null, lng: null, mapRefugeId: null },
        ],
      }),
    );
    expect(detail.etapes).toHaveLength(1);
    expect(detail.etapes[0]).toMatchObject({
      dayNumber: 1,
      label: 'JOUR 1 · 26 sept.',
      from: 'Chamonix',
      to: 'Les Houches',
      note: 'Départ sous la pluie.',
      distanceKm: 12,
      elevationM: 800,
      overnight: 'Refuge de Bellachat',
    });
  });

  it('déduit les jours des moments quand il n’y a pas d’étapes, sans inventer de récit', () => {
    const detail = buildCarnetDetail(
      input({
        moments: [
          { id: 'm1', jour_numero: 2, heure: '18:30', citation: 'Bivouac au col.', auteur_nom: 'Camille', lieu: 'Col de la Seigne', image_url: 'https://cdn.test/1.jpg' },
          { id: 'm2', jour_numero: 2, heure: '20:10', citation: 'Ciel dégagé.', auteur_nom: null, lieu: null, image_url: null },
          { id: 'm3', jour_numero: 4, heure: null, citation: null, auteur_nom: null, lieu: 'Courmayeur', image_url: 'https://cdn.test/2.jpg' },
        ],
      }),
    );
    expect(detail.etapes.map((d) => d.dayNumber)).toEqual([2, 4]);
    expect(detail.etapes[0].label).toBe('JOUR 2');
    expect(detail.etapes[0].note).toBeNull();
    expect(detail.etapes[0].from).toBe('Col de la Seigne');
    expect(detail.stats.some((s) => s.key === 'days')).toBe(true);
  });

  it('ne peuple la grille photo qu’avec les moments qui ont une image', () => {
    const detail = buildCarnetDetail(
      input({
        moments: [
          { id: 'm1', jour_numero: 1, heure: null, citation: 'a', auteur_nom: null, lieu: null, image_url: 'https://cdn.test/1.jpg' },
          { id: 'm2', jour_numero: 1, heure: null, citation: 'b', auteur_nom: null, lieu: null, image_url: null },
        ],
      }),
    );
    expect(detail.moments).toHaveLength(2);
    expect(detail.photoMoments.map((m) => m.id)).toEqual(['m1']);
  });

  it('additionne seulement les poids réels et renvoie null sans aucun poids', () => {
    const detail = buildCarnetDetail(
      input({
        kitItems: [
          { id: 'k1', nom: 'Sac 45 L', detail: 'Hybride', poids_g: 1400, couleur_tag: null, sort_order: 1 },
          { id: 'k2', nom: 'Tente', detail: null, poids_g: null, couleur_tag: null, sort_order: 2 },
          { id: 'k3', nom: 'Réchaud', detail: null, poids_g: 2800, couleur_tag: null, sort_order: 3 },
        ],
      }),
    );
    expect(detail.kit.totalWeightG).toBe(4200);
    expect(detail.kit.items.map((i) => i.name)).toEqual(['Sac 45 L', 'Tente', 'Réchaud']);
    expect(detail.kit.items[1].weightG).toBeNull();
    expect(buildCarnetDetail(input()).kit.totalWeightG).toBeNull();
  });

  it('n’ajoute aucun texte d’introduction au matériel', () => {
    const detail = buildCarnetDetail(
      input({ kitItems: [{ id: 'k1', nom: 'Sac', detail: null, poids_g: 900, couleur_tag: null, sort_order: 1 }] }),
    );
    expect(JSON.stringify(detail.kit)).not.toContain('Matériel embarqué');
  });
});

describe('buildCarnetDetail — jours dérivés et totaux', () => {
  const sortie = (id: string, startedAt: string, coordinates: Array<[number, number]>) => ({
    id,
    carnet_id: 'c1',
    distance_km: null,
    elevation_gain_m: null,
    duration_seconds: 3600,
    started_at: startedAt,
    positions_geojson: { type: 'LineString', coordinates },
  });

  it('expose les jours dérivés des sorties et un résumé qui en est la somme', () => {
    const detail = buildCarnetDetail(
      input({
        viewerId: 'u1',
        sessions: [
          sortie('s2', '2026-09-27T06:00:00Z', [[6.9, 45.85], [6.91, 45.86]]),
          sortie('s1', '2026-09-26T06:00:00Z', [[6.86, 45.83], [6.87, 45.84]]),
        ],
        rawSessionIds: ['s2', 's1'],
      }),
    );

    expect(detail.days.map((day) => day.index)).toEqual([1, 2]);
    expect(detail.days.map((day) => day.date)).toEqual(['2026-09-26', '2026-09-27']);
    expect(detail.days[0].points).toHaveLength(2);
    expect(detail.days[0].durationS).toBe(3600);
    expect(detail.summary.days).toBe(2);
    expect(detail.summary.moments).toBe(0);
    expect(detail.summary.distanceKm).toBeCloseTo(
      detail.days.reduce((total, day) => total + (day.distanceKm ?? 0), 0),
      9,
    );
  });

  it('retombe sur la sortie la plus récente quand aucune liste n’est fournie', () => {
    const detail = buildCarnetDetail(
      input({
        viewerId: 'u1',
        hikeSession: sortie('s1', '2026-09-26T06:00:00Z', [[6.86, 45.83], [6.87, 45.84]]),
        rawSessionIds: ['s1'],
      }),
    );
    expect(detail.days.map((day) => day.index)).toEqual([1]);
    /* La trace de la fiche reste celle de la sortie : elle n'est pas remplacée. */
    expect(detail.trace).not.toBeNull();
  });

  it('ne retient que les sorties autorisées pour les points, le profil et les stats', () => {
    const privateSession = {
      ...sortie('s-private', '2026-09-26T06:00:00Z', [[6.86, 45.83], [6.87, 45.84]]),
      user_id: 'u2',
      visibility: 'private',
      distance_km: 42,
      elevation_gain_m: 9999,
      positions_timed: [
        { lat: 45.83, lng: 6.86, timestamp: '2026-09-26T06:00:00Z', elevationM: 1200 },
        { lat: 45.84, lng: 6.87, timestamp: '2026-09-26T06:30:00Z', elevationM: 1300 },
      ],
    };
    const mine = {
      ...sortie('s-mine', '2026-09-27T06:00:00Z', [[6.9, 45.85], [6.91, 45.86]]),
      user_id: 'u1',
      distance_km: 7,
      elevation_gain_m: 300,
    };
    const detail = buildCarnetDetail(
      input({
        viewerId: 'u1',
        viewerRole: 'participant',
        rawSessionIds: ['s-mine'],
        /* La sortie fournie pour les stats est privée : elle est refusée. */
        hikeSession: privateSession,
        sessions: [privateSession, mine],
      }),
    );

    expect(detail.days.map((day) => day.date)).toEqual(['2026-09-27']);
    expect(detail.days[0].points).toHaveLength(2);
    expect(detail.elevationProfile).toEqual([]);
    /* Repli sur les colonnes du carnet, pas sur la sortie privée. */
    expect(detail.distanceKm).toBe(106.4);
    expect(detail.elevationM).toBe(2002);
  });

  it('conserve les points et le profil du participant à la sortie autorisée', () => {
    const trace = {
      type: 'LineString',
      coordinates: [
        [6.86, 45.83],
        [6.87, 45.84],
      ],
    };
    const detail = buildCarnetDetail(
      input({
        viewerId: 'u3',
        viewerRole: 'visitor',
        traceViewer: 'participant',
        trace,
        rawSessionIds: ['s1'],
        sessions: [
          {
            ...sortie('s1', '2026-09-26T06:00:00Z', [[6.86, 45.83], [6.87, 45.84]]),
            user_id: 'u2',
            positions_geojson: trace,
            positions_timed: [
              { lat: 45.83, lng: 6.86, timestamp: '2026-09-26T06:00:00Z', elevationM: 1200 },
              { lat: 45.84, lng: 6.87, timestamp: '2026-09-26T06:30:00Z', elevationM: 1300 },
            ],
          },
        ],
      }),
    );

    expect(detail.trace).toBe(trace);
    expect(detail.days[0].points).toHaveLength(2);
    expect(detail.elevationProfile?.map((point) => point.elevationM)).toEqual([1200, 1300]);
  });

  it('écarte entièrement une sortie privée non autorisée', () => {
    const detail = buildCarnetDetail(
      input({
        viewerId: 'u1',
        viewerRole: 'participant',
        rawSessionIds: [],
        sessions: [
          {
            ...sortie('s-private', '2026-09-26T06:00:00Z', [[6.86, 45.83], [6.87, 45.84]]),
            user_id: 'u2',
            visibility: 'private',
            distance_km: 42,
            elevation_gain_m: 9999,
            positions_timed: [
              { lat: 45.83, lng: 6.86, timestamp: '2026-09-26T06:00:00Z', elevationM: 1200 },
              { lat: 45.84, lng: 6.87, timestamp: '2026-09-26T06:30:00Z', elevationM: 1300 },
            ],
          },
        ],
      }),
    );

    expect(detail.days).toEqual([]);
    expect(detail.summary.distanceKm).toBeNull();
    expect(detail.elevationProfile).toEqual([]);
    /* Le builder retombe sur les colonnes du carnet, jamais sur s-private. */
    expect(detail.distanceKm).toBe(106.4);
    expect(detail.elevationM).toBe(2002);
  });
});

describe('buildCarnetDetail — compteurs réels', () => {
  it('préfère les compteurs agrégés aux colonnes décoratives', () => {
    const detail = buildCarnetDetail(input({ counts: { likes: 3, comments: 1 } }));
    expect(detail.engagement.likes).toBe(3);
    expect(detail.engagement.comments).toBe(1);
  });

  it('retombe sur les colonnes quand aucun comptage n’est fourni', () => {
    const detail = buildCarnetDetail(input());
    expect(detail.engagement.likes).toBe(6);
    expect(detail.engagement.comments).toBe(3);
  });
});

describe('buildCarnetDetail — lieu réel', () => {
  it('expose un lieu à partir des colonnes réelles du carnet', () => {
    const detail = buildCarnetDetail(
      input({ carnet: { ...CARNET, country_iso: 'FR', lieu_depart: 'Chamonix-Mont-Blanc' } }),
    );
    expect(detail.place).toEqual({
      country: 'France',
      region: null,
      locality: 'Chamonix-Mont-Blanc',
      lat: null,
      lng: null,
    });
  });

  it('ajoute la coordonnée du premier point réel de la trace', () => {
    const detail = buildCarnetDetail(
      input({
        viewerId: 'u1',
        hikeSession: {
          id: 'h1',
          carnet_id: 'c1',
          distance_km: 12,
          elevation_gain_m: 800,
          duration_seconds: 14400,
          started_at: '2026-09-26T08:00:00Z',
          positions_geojson: { type: 'LineString', coordinates: [[6.86, 45.83], [6.87, 45.84]] },
        },
        rawSessionIds: ['h1'],
      }),
    );
    expect(detail.place.lat).toBeCloseTo(45.83, 6);
    expect(detail.place.lng).toBeCloseTo(6.86, 6);
  });

  it('ne livre jamais les coordonnées brutes d’une sortie partageable à un visiteur', () => {
    const trace = {
      type: 'LineString',
      coordinates: [
        [6.86, 45.83],
        [6.87, 45.84],
      ],
    };
    const detail = buildCarnetDetail(
      input({
        viewerId: null,
        trace,
        sessions: [
          {
            id: 's1',
            carnet_id: 'c1',
            visibility: 'collective_anonymized',
            distance_km: null,
            elevation_gain_m: null,
            duration_seconds: 3600,
            started_at: '2026-09-26T06:00:00Z',
            positions_geojson: trace,
          },
        ],
        metricVisibilities: {
          s1: SHARED_SUMMARY_METRICS,
        },
      }),
    );

    expect(detail.trace).not.toBe(trace);
    expect(detail.trace).not.toBeNull();
    expect(detail.days).toEqual([
      expect.objectContaining({ date: '2026-09-26', durationS: 3600, points: [], segments: [] }),
    ]);
    expect(detail.elevationProfile).toEqual([]);
    expect(detail.place.lat).not.toBeCloseTo(45.83, 6);
    expect(detail.place.lng).not.toBeCloseTo(6.86, 6);
  });

  it('applique la visibilité la plus restrictive : sortie privée dans carnet public', () => {
    const trace = {
      type: 'LineString',
      coordinates: [
        [6.86, 45.83],
        [6.87, 45.84],
      ],
    };
    const detail = buildCarnetDetail(
      input({
        viewerId: null,
        trace,
        traceVisibility: 'private',
      }),
    );

    expect(detail.trace).toBeNull();
    expect(detail.traceMasked).toBe(true);
    expect(detail.traceFullyMasked).toBe(true);
    expect(detail.traceError).toBeNull();
  });

  it('donne une trace raccourcie à un abonné vérifié d’un carnet friends', () => {
    const trace = {
      type: 'LineString',
      coordinates: [
        [6.86, 45.83],
        [6.87, 45.84],
        [6.88, 45.85],
      ],
    };
    const detail = buildCarnetDetail(
      input({
        viewerId: 'u2',
        trace,
        traceVisibility: 'friends',
        traceViewer: 'follower',
        sessions: [
          {
            id: 's1',
            carnet_id: 'c1',
            visibility: 'collective_anonymized',
            distance_km: null,
            elevation_gain_m: null,
            duration_seconds: 3600,
            started_at: '2026-09-26T06:00:00Z',
            positions_geojson: trace,
          },
        ],
        metricVisibilities: {
          s1: SHARED_SUMMARY_METRICS,
        },
      }),
    );

    expect(detail.trace).not.toBeNull();
    expect(detail.trace).not.toBe(trace);
    expect(detail.traceMasked).toBe(true);
    expect(detail.traceFullyMasked).toBe(false);
    expect(detail.days).toEqual([
      expect.objectContaining({ date: '2026-09-26', durationS: 3600, points: [], segments: [] }),
    ]);
  });

  it('S6.15 : masque les agrégats et le profil dès qu’une sortie du carnet masque la métrique ou que la liste est incomplète', () => {
    const detailMaskedDistance = buildCarnetDetail(
      input({
        viewerId: null,
        etapes: [
          {
            id: 'e1',
            jour_numero: 1,
            ordre: 1,
            date_etape: '2026-09-26',
            lieu_depart: 'Chamonix',
            lieu_arrivee: 'Les Houches',
            recit: null,
            distance_km: 10,
            denivele_m: 500,
            duree_texte: '4h · 10 km',
            meteo: null,
            temperature_c: null,
          },
        ],
        sessions: [
          {
            id: 's1',
            carnet_id: 'c1',
            visibility: 'collective_anonymized',
            distance_km: 10,
            elevation_gain_m: 500,
            duration_seconds: 3600,
            started_at: '2026-09-26T06:00:00Z',
            positions_geojson: null,
          },
          {
            id: 's2',
            carnet_id: 'c1',
            visibility: 'collective_anonymized',
            distance_km: 20,
            elevation_gain_m: 900,
            duration_seconds: 7200,
            started_at: '2026-09-27T06:00:00Z',
            positions_geojson: null,
          },
        ],
        metricVisibilities: {
          s1: SHARED_SUMMARY_METRICS,
          s2: { ...SHARED_SUMMARY_METRICS, distance: false },
        },
      }),
    );

    expect(detailMaskedDistance.distanceKm).toBeNull();
    expect(detailMaskedDistance.summary.distanceKm).toBeNull();
    expect(detailMaskedDistance.stats.find((s) => s.key === 'distance')).toBeUndefined();
    expect(detailMaskedDistance.etapes[0].distanceKm).toBeNull();
    expect(detailMaskedDistance.etapes[0].durationText).toBeNull();
    expect(detailMaskedDistance.elevationM).toBe(1400);
    expect(detailMaskedDistance.stats.find((s) => s.key === 'elevation')?.value).toBe('1\u202f400 m');
    expect(detailMaskedDistance.elevationProfile).toEqual([]);
    expect(detailMaskedDistance.elevationWithheld).toBe(true);

    const detailIncomplete = buildCarnetDetail(
      input({
        viewerId: null,
        sessionsComplete: false,
        sessions: [
          {
            id: 's1',
            carnet_id: 'c1',
            visibility: 'collective_anonymized',
            distance_km: 10,
            elevation_gain_m: 500,
            duration_seconds: 3600,
            started_at: '2026-09-26T06:00:00Z',
            positions_geojson: null,
          },
        ],
        metricVisibilities: {
          s1: SHARED_SUMMARY_METRICS,
        },
      }),
    );

    expect(detailIncomplete.metricVisibility).toEqual(NO_OUTING_METRICS);
    expect(detailIncomplete.distanceKm).toBeNull();
    expect(detailIncomplete.elevationM).toBeNull();
    expect(detailIncomplete.summary.distanceKm).toBeNull();
    expect(detailIncomplete.summary.elevationM).toBeNull();
    expect(detailIncomplete.elevationWithheld).toBe(true);
  });

  it('masque tout pour un visiteur non abonné même si la visibilité dit friends', () => {
    const trace = {
      type: 'LineString',
      coordinates: [
        [6.86, 45.83],
        [6.87, 45.84],
      ],
    };
    const detail = buildCarnetDetail(
      input({
        viewerId: 'u2',
        trace,
        traceVisibility: 'friends',
        traceViewer: 'visitor',
      }),
    );

    expect(detail.trace).toBeNull();
    expect(detail.traceMasked).toBe(true);
    expect(detail.traceFullyMasked).toBe(true);
  });

  it('conserve les frontières d’un MultiLineString pour un visiteur', () => {
    const trace = {
      type: 'MultiLineString',
      coordinates: [
        [
          [6.86, 45.83],
          [6.87, 45.83],
          [6.88, 45.83],
        ],
        [
          [6.96, 45.93],
          [6.97, 45.93],
          [6.98, 45.93],
        ],
      ],
    };
    const detail = buildCarnetDetail(
      input({ viewerId: null, trace, traceVisibility: 'public' }),
    );
    const geometry = detail.trace as { type: string; coordinates: number[][][] };

    expect(geometry.type).toBe('MultiLineString');
    expect(geometry.coordinates).toHaveLength(2);
    expect(detail.traceMasked).toBe(true);
    expect(detail.traceFullyMasked).toBe(false);
    expect(detail.traceError).toBeNull();
  });

  it('préserve la trace brute et les drapeaux neutres pour le propriétaire', () => {
    const trace = {
      type: 'MultiLineString',
      coordinates: [
        [
          [6.86, 45.83],
          [6.87, 45.84],
        ],
        [
          [6.96, 45.93],
          [6.97, 45.94],
        ],
      ],
    };
    const detail = buildCarnetDetail(
      input({ viewerId: 'u1', trace, traceVisibility: 'private' }),
    );

    expect(detail.trace).toBe(trace);
    expect(detail.traceMasked).toBe(false);
    expect(detail.traceFullyMasked).toBe(false);
    expect(detail.traceError).toBeNull();
  });

  it('ne devine rien quand les colonnes sont vides et qu’il n’y a pas de trace', () => {
    const detail = buildCarnetDetail(
      input({
        carnet: { ...CARNET, destination: '', lieu_depart: null, lieu_arrivee: null, country_iso: null },
      }),
    );
    expect(detail.place).toEqual({ country: null, region: null, locality: null, lat: null, lng: null });
  });
});


function sessionAt(id: string, started_at: string, coordinates: Array<[number, number]>) {
  return {
    id,
    carnet_id: 'c1',
    distance_km: null,
    elevation_gain_m: null,
    duration_seconds: 3600,
    started_at,
    positions_geojson: { type: 'LineString' as const, coordinates },
  };
}

describe('buildCarnetDetail — fenêtre du séjour', () => {
  it('ignore une sortie datée hors séjour pour la trace et les totaux', () => {
    const trace = {
      type: 'LineString' as const,
      coordinates: [
        [6.9, 45.85],
        [6.91, 45.86],
      ] as Array<[number, number]>,
    };
    const detail = buildCarnetDetail(
      input({
        /* `getCarnetDetail` fournit la trace choisie par `pickCarnetTrace`,
           qui se replie sur la sortie rattachée quand aucune n'est datée dans
           le séjour. */
        viewerId: 'u1',
        rawSessionIds: ['hors'],
        trace,
        sessions: [sessionAt('hors', '2026-10-20T06:00:00Z', trace.coordinates)],
      }),
    );
    /* Repli : la trace réelle de la sortie rattachée s'affiche quand même. */
    expect(detail.trace).not.toBeNull();
    expect(detail.distanceKm).toBeCloseTo(106.4, 6);
    expect(detail.elevationM).toBe(2002);
    expect(detail.days.every((day) => day.distanceKm === null)).toBe(true);
  });

  it('compte une sortie datée dans le séjour', () => {
    const detail = buildCarnetDetail(
      input({
        viewerId: 'u1',
        rawSessionIds: ['dans'],
        trace: { type: 'LineString', coordinates: [[6.9, 45.85], [6.91, 45.86]] },
        sessions: [
          sessionAt('dans', '2026-09-27T06:00:00Z', [
            [6.9, 45.85],
            [6.91, 45.86],
          ]),
        ],
      }),
    );
    expect(detail.trace).not.toBeNull();
    expect(detail.days.some((day) => day.distanceKm !== null)).toBe(true);
  });

  it('réconcilie distanceKm et elevationM depuis la somme des étapes quand le header est absent ou périmé, tout en respectant la confidentialité', () => {
    const reconciled = buildCarnetDetail(
      input({
        carnet: { ...CARNET, distance_km: null, denivele_m: null },
        etapes: [
          { id: 'e1', jour_numero: 1, ordre: 1, date_etape: null, lieu_depart: 'A', lieu_arrivee: 'B', recit: null, distance_km: 12.5, denivele_m: 650, duree_texte: null, meteo: null, temperature_c: null },
          { id: 'e2', jour_numero: 2, ordre: 2, date_etape: null, lieu_depart: 'B', lieu_arrivee: 'C', recit: null, distance_km: 17.5, denivele_m: 850, duree_texte: null, meteo: null, temperature_c: null },
        ],
      }),
    );
    expect(reconciled.distanceKm).toBe(30);
    expect(reconciled.elevationM).toBe(1500);

    const staleHeader = buildCarnetDetail(
      input({
        carnet: { ...CARNET, distance_km: 49, denivele_m: 3380 },
        etapes: [
          { id: 'e1', jour_numero: 1, ordre: 1, date_etape: null, lieu_depart: 'A', lieu_arrivee: 'B', recit: null, distance_km: 16.8, denivele_m: 1038, duree_texte: null, meteo: null, temperature_c: null },
          { id: 'e2', jour_numero: 2, ordre: 2, date_etape: null, lieu_depart: 'B', lieu_arrivee: 'C', recit: null, distance_km: 16.8, denivele_m: 1038, duree_texte: null, meteo: null, temperature_c: null },
          { id: 'e3', jour_numero: 3, ordre: 3, date_etape: null, lieu_depart: 'C', lieu_arrivee: 'D', recit: null, distance_km: 16.8, denivele_m: 1038, duree_texte: null, meteo: null, temperature_c: null },
          { id: 'e4', jour_numero: 4, ordre: 4, date_etape: null, lieu_depart: 'D', lieu_arrivee: 'E', recit: null, distance_km: 16.8, denivele_m: 1038, duree_texte: null, meteo: null, temperature_c: null },
          { id: 'e5', jour_numero: 5, ordre: 5, date_etape: null, lieu_depart: 'E', lieu_arrivee: 'F', recit: null, distance_km: 16.8, denivele_m: 1038, duree_texte: null, meteo: null, temperature_c: null },
        ],
      }),
    );
    expect(staleHeader.distanceKm).toBe(84);
    expect(staleHeader.elevationM).toBe(5190);

    const hidden = buildCarnetDetail(
      input({
        carnet: { ...CARNET, distance_km: null, denivele_m: null },
        etapes: [
          { id: 'e1', jour_numero: 1, ordre: 1, date_etape: null, lieu_depart: 'A', lieu_arrivee: 'B', recit: null, distance_km: 12.5, denivele_m: 650, duree_texte: null, meteo: null, temperature_c: null },
        ],
        sessions: [
          {
            id: 's-priv',
            user_id: 'u1',
            route_id: null,
            title: 'Sortie privée',
            started_at: '2026-09-26T08:00:00Z',
            ended_at: '2026-09-26T12:00:00Z',
            distance_km: 12.5,
            elevation_gain_m: 650,
            max_altitude_m: null,
            duration_seconds: 3600,
            visibility: 'private',
            positions_geojson: null,
            positions_timed: null,
            notes: null,
          },
        ],
        metricVisibilityBySession: { 's-priv': NO_OUTING_METRICS },
      }),
    );
    expect(hidden.distanceKm).toBeNull();
    expect(hidden.elevationM).toBeNull();
  });
});
