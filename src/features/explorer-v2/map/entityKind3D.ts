/**
 * Pure 3D entity kind normalization for Explorer v2.
 * Kept in a zero-Three.js module so ExplorerV2.tsx never pulls Three.js (~180 KB gz)
 * into its initial JS bundle just to classify POI kinds.
 */

export type Floating3DEntityKind =
  | 'summit'
  | 'saddle'
  | 'viewpoint'
  | 'water'
  | 'spring'
  | 'refuge'
  | 'wilderness_hut'
  | 'shelter'
  | 'bivouac'
  | 'trailhead'
  | 'parking'
  | 'bus_stop'
  | 'train_station'
  | 'village'
  | 'city'
  | 'bike_shop'
  | 'bike_repair'
  | 'ebike_charging'
  | 'saved_place'
  | 'pokedex'
  | 'pokedex_flora'
  | 'pokedex_bird'
  | 'pokedex_mammal'
  | 'pokedex_fungi'
  | 'pokedex_insect'
  | 'pokedex_aqua'
  | 'carnet'
  | 'bottle'
  | 'club'
  | 'club_event'
  | 'story'
  | 'friend'
  | 'fire'
  | 'flood'
  | 'seismic'
  | 'danger'
  | 'safety_report'
  | 'live_beacon'
  | 'rescue'
  | 'aircraft'
  | 'spot';

export interface Normalize3DEntityExtra {
  iconicTaxon?: string | null;
  kingdom?: string | null;
  category?: string | null;
}

function matchSpecific3DToken(token: string): Floating3DEntityKind | null {
  switch (token) {
    case 'peak':
    case 'summit':
    case 'mountain':
    case 'volcano':
    case 'escalade':
      return 'summit';
    case 'saddle':
    case 'pass':
    case 'col':
    case 'via_ferrata':
      return 'saddle';
    case 'viewpoint':
    case 'belvedere':
    case 'panorama':
      return 'viewpoint';
    case 'water':
    case 'drinking_water':
    case 'fountain':
    case 'water_point':
    case 'baignade':
    case 'surf_glisse':
      return 'water';
    case 'spring':
    case 'waterfall':
    case 'cascade':
    case 'bien_etre_source':
    case 'glacier':
    case 'lake':
      return 'spring';
    case 'refuge':
    case 'alpine_hut':
    case 'mountain_hut':
      return 'refuge';
    case 'wilderness_hut':
    case 'cabin':
    case 'bothy':
    case 'refuge_cabane':
      return 'wilderness_hut';
    case 'shelter':
    case 'lean_to':
    case 'weather_shelter':
      return 'shelter';
    case 'bivouac':
    case 'bivouac_spot':
    case 'camp':
    case 'campsite':
    case 'camp_site':
      return 'bivouac';
    case 'trailhead':
    case 'guidepost':
    case 'information':
    case 'trail':
    case 'access':
      return 'trailhead';
    case 'parking':
    case 'bicycle_parking':
      return 'parking';
    case 'bus_stop':
    case 'bus_station':
      return 'bus_stop';
    case 'train_station':
    case 'station':
    case 'halt':
    case 'tram_stop':
    case 'cable_car':
    case 'gondola':
      return 'train_station';
    case 'village':
    case 'hamlet':
    case 'isolated_dwelling':
    case 'locality':
    case 'place':
    case 'gastronomie_locale':
      return 'village';
    case 'city':
    case 'town':
    case 'suburb':
    case 'municipality':
      return 'city';
    case 'bike_shop':
    case 'bicycle_shop':
    case 'bicycle_rental':
    case 'velo_spot':
    case 'shop':
      return 'bike_shop';
    case 'bike_repair':
    case 'bicycle_repair_station':
    case 'repair':
      return 'bike_repair';
    case 'ebike_charging':
    case 'charging_station':
    case 'charging':
      return 'ebike_charging';
    case 'saved_place':
    case 'favorite':
    case 'highlight':
    case 'bookmark':
    case 'insolite':
    case 'autre':
    case 'discovery_activity':
      return 'saved_place';
    case 'pokedex_flora':
      return 'pokedex_flora';
    case 'pokedex_bird':
      return 'pokedex_bird';
    case 'pokedex_mammal':
    case 'observation_faune':
      return 'pokedex_mammal';
    case 'pokedex_fungi':
      return 'pokedex_fungi';
    case 'pokedex_insect':
      return 'pokedex_insect';
    case 'pokedex_aqua':
    case 'kayak_paddle':
      return 'pokedex_aqua';
    case 'carnet':
    case 'artisanat_culture':
      return 'carnet';
    case 'bottle':
      return 'bottle';
    case 'club':
      return 'club';
    case 'club_event':
    case 'event':
    case 'outing':
      return 'club_event';
    case 'story':
      return 'story';
    case 'friend':
      return 'friend';
    case 'fire':
    case 'wildfire':
      return 'fire';
    case 'flood':
    case 'hydro':
      return 'flood';
    case 'seismic':
    case 'quake':
    case 'earthquake':
      return 'seismic';
    case 'rescue':
    case 'medical':
    case 'hospital':
    case 'mountain_rescue':
    case 'emergency':
      return 'rescue';
    case 'safety_report':
    case 'report':
    case 'signalement':
      return 'safety_report';
    case 'live_beacon':
    case 'beacon':
    case 'balise':
      return 'live_beacon';
    case 'danger':
    case 'hazard':
    case 'warning':
      return 'danger';
    case 'aircraft':
    case 'airspace':
      return 'aircraft';
    default:
      return null;
  }
}

export function normalize3DEntityKind(
  rawKind: string | null | undefined,
  rawSubtype?: string | null,
  extra?: Normalize3DEntityExtra,
): Floating3DEntityKind {
  const k = (rawKind ?? '').trim().toLowerCase();
  const sub = (rawSubtype ?? extra?.category ?? '').trim().toLowerCase();

  if (k === 'pokedex' || k === 'species' || sub === 'pokedex') {
    const taxon = (extra?.iconicTaxon ?? '').trim().toLowerCase();
    const kingdom = (extra?.kingdom ?? '').trim().toLowerCase();
    if (taxon === 'aves' || taxon === 'bird') return 'pokedex_bird';
    if (taxon === 'mammalia' || taxon === 'mammal') return 'pokedex_mammal';
    if (taxon === 'fungi' || kingdom === 'fungi') return 'pokedex_fungi';
    if (taxon === 'insecta' || taxon === 'arachnida' || taxon === 'insect') return 'pokedex_insect';
    if (
      taxon === 'amphibia' ||
      taxon === 'reptilia' ||
      taxon === 'actinopterygii' ||
      taxon === 'mollusca' ||
      taxon === 'aqua'
    ) {
      return 'pokedex_aqua';
    }
    if (taxon === 'plantae' || kingdom === 'flore' || kingdom === 'plantae') return 'pokedex_flora';
    if (kingdom === 'faune' || kingdom === 'animalia') return 'pokedex_mammal';
    return 'pokedex';
  }

  if (sub) {
    const subMatch = matchSpecific3DToken(sub);
    if (subMatch) return subMatch;
  }

  if (k) {
    const kindMatch = matchSpecific3DToken(k);
    if (kindMatch) return kindMatch;
  }

  return 'spot';
}
