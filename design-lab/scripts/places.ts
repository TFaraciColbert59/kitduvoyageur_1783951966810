/**
 * Lieux de démonstration (coordonnées réelles approximatives, WGS84 [lng, lat]).
 * Les tracés générés autour de ces lieux sont des DÉMOS : non vérifiés, jamais présentés comme praticables.
 */
export interface DemoPlace {
  id: string;
  nameFr: string;
  regionFr: string;
  center: [number, number];
  /** Rayon approximatif du tracé de démo en km. */
  spreadKm: number;
  /** Altitude de départ de démo (m) pour le profil synthétique. */
  baseAltM: number;
}

export const PLACES: Record<string, DemoPlace> = {
  chamonix: { id: 'chamonix', nameFr: 'Lac Blanc depuis la Flégère', regionFr: 'Chamonix, Haute-Savoie', center: [6.8868, 45.9702], spreadKm: 2.2, baseAltM: 1877 },
  vanoise: { id: 'vanoise', nameFr: 'Col de la Vanoise', regionFr: 'Pralognan, Savoie', center: [6.7520, 45.3880], spreadKm: 4, baseAltM: 1420 },
  vincennes: { id: 'vincennes', nameFr: 'Bois de Vincennes', regionFr: 'Paris', center: [2.4350, 48.8330], spreadKm: 2.5, baseAltM: 52 },
  charlety: { id: 'charlety', nameFr: 'Stade Charléty', regionFr: 'Paris 13e', center: [2.3463, 48.8186], spreadKm: 0.12, baseAltM: 60 },
  morbihan: { id: 'morbihan', nameFr: 'Golfe du Morbihan', regionFr: 'Arradon, Morbihan', center: [-2.8380, 47.6050], spreadKm: 3, baseAltM: 0 },
  annecy: { id: 'annecy', nameFr: 'Lac d’Annecy — Col de la Forclaz', regionFr: 'Haute-Savoie', center: [6.2450, 45.8130], spreadKm: 3, baseAltM: 447 },
  tignes: { id: 'tignes', nameFr: 'Domaine de Tignes', regionFr: 'Savoie', center: [6.9070, 45.4690], spreadKm: 3, baseAltM: 2100 },
  vercors: { id: 'vercors', nameFr: 'Plateau du Vercors', regionFr: 'Autrans, Isère', center: [5.5450, 45.1750], spreadKm: 3, baseAltM: 1050 },
  ardeche: { id: 'ardeche', nameFr: 'Gorges de l’Ardèche', regionFr: 'Vallon-Pont-d’Arc', center: [4.4180, 44.3820], spreadKm: 4, baseAltM: 80 },
  fontainebleau: { id: 'fontainebleau', nameFr: 'Forêt de Fontainebleau — Franchard', regionFr: 'Seine-et-Marne', center: [2.6000, 48.4110], spreadKm: 1, baseAltM: 120 },
  calanques: { id: 'calanques', nameFr: 'Calanque de Sormiou', regionFr: 'Marseille', center: [5.4180, 43.2120], spreadKm: 1.5, baseAltM: 0 },
  picdumidi: { id: 'picdumidi', nameFr: 'Réserve de ciel étoilé du Pic du Midi', regionFr: 'Hautes-Pyrénées', center: [0.1420, 42.9370], spreadKm: 1.5, baseAltM: 2100 },
  somme: { id: 'somme', nameFr: 'Baie de Somme — Le Crotoy', regionFr: 'Somme', center: [1.6150, 50.2200], spreadKm: 2.5, baseAltM: 2 },
  hossegor: { id: 'hossegor', nameFr: 'Plage de la Gravière', regionFr: 'Hossegor, Landes', center: [-1.4430, 43.6700], spreadKm: 1.2, baseAltM: 0 },
  leucate: { id: 'leucate', nameFr: 'Les Coussoules', regionFr: 'Leucate, Aude', center: [3.0430, 42.8720], spreadKm: 2.5, baseAltM: 0 },
  vosges: { id: 'vosges', nameFr: 'Grand Ballon par la Route des Crêtes', regionFr: 'Haut-Rhin', center: [7.0980, 47.9010], spreadKm: 12, baseAltM: 420 },
  lyon: { id: 'lyon', nameFr: 'Salle Confluence (démo)', regionFr: 'Lyon 2e', center: [4.8180, 45.7410], spreadKm: 0.05, baseAltM: 165 },
  lepuy: { id: 'lepuy', nameFr: 'Via Podiensis — Le Puy-en-Velay', regionFr: 'Haute-Loire', center: [3.8850, 45.0430], spreadKm: 10, baseAltM: 630 },
  aubrac: { id: 'aubrac', nameFr: 'Plateau de l’Aubrac', regionFr: 'Aveyron / Lozère', center: [3.0180, 44.6230], spreadKm: 14, baseAltM: 1200 },
  abisko: { id: 'abisko', nameFr: 'Abisko — Kungsleden', regionFr: 'Laponie, Suède', center: [18.8300, 68.3500], spreadKm: 8, baseAltM: 385 },
  ceillac: { id: 'ceillac', nameFr: 'Cascades de Ceillac', regionFr: 'Queyras, Hautes-Alpes', center: [6.7780, 44.6480], spreadKm: 1, baseAltM: 1640 },
  bergerCave: { id: 'bergerCave', nameFr: 'Réseau karstique du Vercors (démo)', regionFr: 'Isère', center: [5.5520, 45.1440], spreadKm: 0.6, baseAltM: 1460 },
  portcros: { id: 'portcros', nameFr: 'Île de Port-Cros — La Gabinière', regionFr: 'Var', center: [6.3950, 43.0000], spreadKm: 0.8, baseAltM: 0 },
  dorres: { id: 'dorres', nameFr: 'Bains de Dorres', regionFr: 'Pyrénées-Orientales', center: [1.9330, 42.4820], spreadKm: 1, baseAltM: 1450 },
  lacdusalagou: { id: 'lacdusalagou', nameFr: 'Lac du Salagou', regionFr: 'Hérault', center: [3.3700, 43.6470], spreadKm: 3, baseAltM: 140 },
  millevaches: { id: 'millevaches', nameFr: 'Plateau de Millevaches', regionFr: 'Corrèze', center: [2.0300, 45.6800], spreadKm: 3, baseAltM: 850 },
  dolomites: { id: 'dolomites', nameFr: 'Via ferrata des Gorges de la Durance', regionFr: 'Briançon', center: [6.6330, 44.8700], spreadKm: 0.8, baseAltM: 1250 },
  saleve: { id: 'saleve', nameFr: 'Mont Salève', regionFr: 'Haute-Savoie', center: [6.1880, 46.1300], spreadKm: 2, baseAltM: 900 },
};

/** Lieu par activité (id canonique). Toute activité absente retombe sur le lieu par défaut de son style de carte. */
export const PLACE_BY_ACTIVITY: Record<string, string> = {
  running: 'vincennes', trail_running: 'chamonix', ultra_trail: 'chamonix', track_athletics: 'charlety', skyrunning_kv: 'chamonix',
  cani_trail_run: 'vercors', course_orientation: 'fontainebleau',
  hiking: 'vanoise', trekking_bivouac: 'vanoise', walking: 'vincennes', nordic_walking: 'vercors', fastpacking: 'vanoise', pilgrimage: 'lepuy',
  cani_rando: 'vercors', family_stroller_hike: 'annecy',
  mountaineering: 'chamonix', rock_climbing_outdoor: 'calanques', bouldering: 'fontainebleau', via_ferrata: 'dolomites', canyoning: 'ardeche',
  speleologie: 'bergerCave', ice_climbing: 'ceillac', indoor_climbing: 'lyon',
  ski_touring: 'tignes', snowshoeing: 'vercors', alpine_ski: 'tignes', snowboard: 'tignes', splitboard: 'tignes', nordic_ski: 'vercors',
  snowkite_speedriding: 'tignes', polar_pulka_mushing: 'abisko',
  road_cycling: 'vosges', gravel_cycling: 'millevaches', mtb_xc_trail: 'saleve', bike_commute: 'vincennes', mtb_enduro_dh: 'saleve',
  ebike_road_trek: 'vosges', emtb: 'saleve', wheelchair_handbike: 'annecy', bikepacking_touring: 'aubrac', skate_roller_longboard: 'annecy',
  swim_pool: 'lyon', swim_open_water: 'annecy', scuba_diving: 'portcros', packraft: 'ardeche', canoe_bivouac: 'ardeche',
  ice_cold_swimming: 'annecy', freediving_snorkeling_spear: 'portcros', wild_swimming_hot_springs: 'dorres',
  kayak_sea_lake: 'morbihan', kayak_whitewater: 'ardeche', stand_up_paddle: 'annecy', sailing: 'morbihan', surf_shortboard_longboard: 'hossegor',
  kitesurf: 'leucate', paragliding_hike_fly: 'annecy', rowing_outdoor: 'annecy', bodyboard_bodysurf: 'hossegor', surf_foil_downwind: 'leucate',
  wingfoil: 'leucate', windsurf: 'leucate', land_sand_yachting: 'leucate', hang_gliding_sailplane: 'annecy', skydiving_wingsuit: 'lacdusalagou',
  equestrian_trail: 'aubrac', vanlife_camper: 'aubrac', overlanding_4x4: 'aubrac', moto_trail_adv: 'aubrac', roadtrip_scenic: 'vosges',
  astrophotography_stargazing: 'picdumidi', landscape_golden_photo: 'vanoise', wildlife_birdwatching: 'somme', foraging_mycology: 'millevaches',
  angling_fishing: 'millevaches', bushcraft_survival: 'millevaches', fpv_drone_outdoor: 'lacdusalagou',
  treadmill_running: 'lyon', indoor_cycling: 'lyon', strength_weights: 'lyon', hiit_cardio: 'lyon', indoor_rowing: 'lyon',
  yoga_pilates: 'lyon', rehab_physio_mobility: 'lyon', rehab_physio_walk: 'vincennes', visually_impaired_guiding: 'vincennes', senior_gentle_longevity: 'vincennes',
  multisport_enchainement: 'annecy', manual_generic_import: 'vincennes',
};
