/**
 * Compas — profil de déplacement d'une activité (distance du jour, moyen,
 * natures de lieux préférées). Module PUR : aucune I/O.
 *
 * Sorti de `itinerary.ts` pour que le choix des bases d'un pays
 * (`countryBases.ts`) et celui du massif d'une île (`islands.ts`) lisent le
 * MÊME barème que le planificateur, sans dépendre de lui.
 */
import type { StageMove } from './autofill';
import type { AreaPlaceKind } from './itinerary';

export interface Profile {
  move: StageMove;
  /** Distance du jour sur le terrain (km) : min, cible, max. */
  dayKm: [number, number, number];
  /** Vol d'oiseau ≈ terrain × ce coefficient (sentiers et routes serpentent). */
  crow: number;
  /** Préférence de nature de lieu (plus haut = mieux). */
  prefer: Partial<Record<AreaPlaceKind, number>>;
  itinerant: boolean;
}

const FOOT: Profile = {
  move: 'marche',
  dayKm: [10, 16, 22],
  crow: 0.65,
  prefer: { village: 3, hamlet: 2.5, hut: 2.5, town: 2, camp: 1.5, city: 0.5 },
  itinerant: true,
};
// « mixed » (aucune activité dite) n'est pas ici : un séjour sans activité se
// fait depuis une base (une ville, une région), jamais en randonnée d'étape en étape.
const PROFILES: Record<string, Profile> = {
  trekking: FOOT,
  trekking_bivouac: { ...FOOT, prefer: { ...FOOT.prefer, camp: 3, hut: 3 } },
  hiking: FOOT,
  fastpacking: { ...FOOT, dayKm: [20, 30, 42], prefer: { ...FOOT.prefer, hut: 3, camp: 3 } },
  pilgrimage: { ...FOOT, dayKm: [18, 24, 32], prefer: { village: 3, town: 3, hamlet: 2, hut: 2.5 } },
  cani_rando: { ...FOOT, dayKm: [8, 14, 20] },
  family_stroller_hike: { ...FOOT, dayKm: [4, 8, 12], prefer: { village: 3, town: 3, camp: 2 } },
  nordic_walking: { ...FOOT, dayKm: [8, 14, 20] },
  bivouac: { ...FOOT, prefer: { ...FOOT.prefer, camp: 3, hut: 3 } },
  bushcraft: { ...FOOT, dayKm: [6, 10, 15] },
  bushcraft_survival: { ...FOOT, dayKm: [6, 10, 15] },
  packraft: { ...FOOT, dayKm: [12, 22, 35], prefer: { village: 2.5, camp: 3, hamlet: 2 } },
  equestrian_trail: { ...FOOT, dayKm: [18, 28, 38], prefer: { village: 3, hamlet: 3, camp: 2.5 } },
  polar_pulka_mushing: { ...FOOT, dayKm: [12, 20, 28], prefer: { hut: 3, camp: 3, hamlet: 1.5 } },
  cycling: {
    move: 'velo',
    dayKm: [45, 70, 95],
    crow: 0.75,
    prefer: { town: 3, village: 2.5, city: 2, hamlet: 1 },
    itinerant: true,
  },
  bikepacking_touring: {
    move: 'velo',
    dayKm: [55, 85, 120],
    crow: 0.75,
    prefer: { village: 3, town: 2.5, camp: 3, hamlet: 1.5 },
    itinerant: true,
  },
  gravel_cycling: {
    move: 'velo',
    dayKm: [50, 80, 115],
    crow: 0.72,
    prefer: { village: 3, town: 2.5, hamlet: 2, camp: 2 },
    itinerant: true,
  },
  road_cycling: {
    move: 'velo',
    dayKm: [65, 105, 150],
    crow: 0.78,
    prefer: { town: 3, village: 2.5, city: 2 },
    itinerant: true,
  },
  roadtrip: {
    move: 'voiture',
    dayKm: [120, 200, 280],
    crow: 0.75,
    prefer: { town: 3, city: 3, village: 1.5 },
    itinerant: true,
  },
  roadtrip_scenic: {
    move: 'voiture',
    dayKm: [110, 180, 260],
    crow: 0.72,
    prefer: { village: 3, town: 3, city: 1.5 },
    itinerant: true,
  },
  moto_trail_adv: {
    move: 'voiture',
    dayKm: [120, 210, 300],
    crow: 0.7,
    prefer: { village: 3, town: 2.5, camp: 2.5 },
    itinerant: true,
  },
  overlanding_4x4: {
    move: 'voiture',
    dayKm: [70, 140, 220],
    crow: 0.68,
    prefer: { camp: 3, village: 2.5, hamlet: 2 },
    itinerant: true,
  },
  vanlife: {
    move: 'voiture',
    dayKm: [80, 150, 230],
    crow: 0.75,
    prefer: { town: 2.5, village: 2.5, city: 1.5, camp: 3 },
    itinerant: true,
  },
  vanlife_camper: {
    move: 'voiture',
    dayKm: [80, 150, 230],
    crow: 0.75,
    prefer: { town: 2.5, village: 2.5, city: 1.5, camp: 3 },
    itinerant: true,
  },
};
/** Séjour sur une base, en véhicule : aussi le moyen d'un changement de base à pied ou à vélo. */
export const BASE: Profile = {
  move: 'voiture',
  dayKm: [100, 200, 300],
  crow: 0.75,
  prefer: { town: 3, city: 3, village: 2 },
  itinerant: false,
};
/** Base dans un village (ski, escalade, alpinisme) plutôt qu'en ville. */
export const MOUNTAIN_BASE = new Set([
  'ski',
  'ski_touring',
  'splitboard',
  'alpine_ski',
  'snowboard',
  'nordic_ski',
  'snowshoeing',
  'snowkite_speedriding',
  'climbing',
  'rock_climbing_outdoor',
  'bouldering',
  'ice_climbing',
  'via_ferrata',
  'canyoning',
  'speleologie',
  'mountaineering',
  'trail',
  'trail_running',
  'ultra_trail',
  'skyrunning_kv',
  'cani_trail_run',
  'running',
  'paragliding_hike_fly',
  'hang_gliding_sailplane',
  'astrophotography_stargazing',
]);

/** Activité de montagne : l'altitude des lieux compte (base, hauteurs). */
export function isMountainActivity(activity: string): boolean {
  return MOUNTAIN_BASE.has(activity);
}

/** Bonus d'altitude d'une base de montagne : 0 sous 400 m, plafonné à 1 400 m. */
export function altitudeBonus(eleM: number | null): number {
  return eleM == null ? 0 : Math.min(2, Math.max(0, (eleM - 400) / 500));
}

export function profileFor(activity: string): Profile {
  const p = PROFILES[activity];
  if (p) return p;
  if (MOUNTAIN_BASE.has(activity)) return { ...BASE, prefer: { village: 3, town: 2.5, hamlet: 1.5, city: 1, hut: 1 } };
  return BASE;
}

/** Jours passés au même endroit avant de changer de base (séjour sur place). */
export function baseStay(activity: string): number {
  if (activity === 'citytrip' || activity === 'cultural') return 3;
  if (
    activity === 'roadtrip' ||
    activity === 'roadtrip_scenic' ||
    activity === 'vanlife' ||
    activity === 'vanlife_camper' ||
    activity === 'overlanding_4x4' ||
    activity === 'moto_trail_adv'
  ) {
    return 2;
  }
  return 4;
}

/** Contraintes logistiques & sécurité voyage propres aux 88 activités (No-Fly DAN, IATA batteries/boardbag, Lune). */
export interface ActivityTripLogisticsConstraint {
  noFlyAfterLastSessionHours: number;
  maxPostSessionPassAltitudeM: number | null;
  specialBaggageRuleFr: string | null;
  schedulingWindowRuleFr: string | null;
}

export function getActivityTripLogisticsConstraints(activity: string): ActivityTripLogisticsConstraint {
  const key = activity.trim().toLowerCase();
  if (key === 'scuba_diving' || key === 'diving_freediving' || key === 'plongee') {
    return {
      noFlyAfterLastSessionHours: 24,
      maxPostSessionPassAltitudeM: 1000,
      specialBaggageRuleFr: 'Détendeur & ordinateur de plongée en cabine ; lampe/phare batterie déconnectée.',
      schedulingWindowRuleFr: 'Verrou DAN 24 h strict avant vol retour ou franchissement de col routier > 1 000 m.',
    };
  }
  if (
    key === 'surf_shortboard_longboard' ||
    key === 'surf_bodyboard' ||
    key === 'surf_foil_downwind' ||
    key === 'windsurf' ||
    key === 'wingfoil' ||
    key === 'kitesurf'
  ) {
    return {
      noFlyAfterLastSessionHours: 0,
      maxPostSessionPassAltitudeM: null,
      specialBaggageRuleFr: 'Boardbag / Golfbag hors-gabarit soute : retirer dérives & mât de foil, protéger rails.',
      schedulingWindowRuleFr: 'Caler les bases côtières sur la houle longue et les marées favorables.',
    };
  }
  if (key === 'ebike_road_trek' || key === 'emtb') {
    return {
      noFlyAfterLastSessionHours: 0,
      maxPostSessionPassAltitudeM: null,
      specialBaggageRuleFr: 'IATA : batterie VAE > 160 Wh interdite sur vol passagers (privilégier train/route ou location batterie sur place).',
      schedulingWindowRuleFr: 'Étape conditionnée à un point de recharge 220 V chaque soir.',
    };
  }
  if (key === 'fpv_drone_outdoor' || key === 'astrophotography_stargazing') {
    return {
      noFlyAfterLastSessionHours: 0,
      maxPostSessionPassAltitudeM: null,
      specialBaggageRuleFr: 'Batteries LiPo / Lithium < 100 Wh obligatoirement en bagage cabine dans sac ignifuge.',
      schedulingWindowRuleFr:
        key === 'astrophotography_stargazing'
          ? 'Cibler la fenêtre Nouvelle Lune (±4 nuits) sous réserve de ciel noir Bortle ≤ 3.'
          : 'Vérifier l’enregistrement exploitant UAS local et l’interdiction de survol des Parcs Nationaux.',
    };
  }
  return {
    noFlyAfterLastSessionHours: 0,
    maxPostSessionPassAltitudeM: null,
    specialBaggageRuleFr: null,
    schedulingWindowRuleFr: null,
  };
}

/** Rang administratif d'une nature de lieu : une ville avant un bourg, un bourg avant un village. */
export const RANK: Record<AreaPlaceKind, number> = { city: 5, town: 4, village: 3, hamlet: 2, hut: 1, camp: 1 };
