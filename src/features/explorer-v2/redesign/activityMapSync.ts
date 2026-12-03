import { resolveActivityProfile } from '../specs/resolveActivityProfile';
import {
  ALL_UNIFIED_LAYERS_FALSE,
  type UnifiedLayerKey,
} from '../state/presets';
import type { MapBaseStyle } from '../state/types';

export interface ActivityMapFilterChip {
  layerKey: UnifiedLayerKey;
  labelFr: string;
  shortHintFr: string;
  accentTone?: 'forest' | 'sky' | 'amber' | 'danger';
}

export interface ActivityMapSyncProfile {
  recommendedBaseStyle: MapBaseStyle;
  availableBaseStyles: readonly { id: MapBaseStyle; labelFr: string }[];
  defaultLayers: Partial<Record<UnifiedLayerKey, boolean>>;
  quickFilterChips: readonly ActivityMapFilterChip[];
  mapLegendFr: string;
  interactiveTipFr: string;
}

const DEFAULT_STYLES: readonly { id: MapBaseStyle; labelFr: string }[] = [
  { id: 'relief', labelFr: 'Relief 3D' },
  { id: 'cycle', labelFr: 'Cycle' },
  { id: 'satellite', labelFr: 'Satellite' },
  { id: 'plan', labelFr: 'Plan' },
];

/**
 * Moteur déclaratif Activité ↔ Carte 3D Interactive :
 * Associe chaque discipline à son fond de carte optimal, ses calques activés automatiquement
 * à la sélection, et ses filtres rapides interactifs (PreFlight + HUD Live + Bilan).
 */
export function resolveActivityMapProfile(slugOrAlias: string | null | undefined): ActivityMapSyncProfile {
  const spec = resolveActivityProfile(slugOrAlias);
  const slug = spec.identity.slugId;
  const fam = spec.identity.familyId;

  // ── 1. NEIGE & BACKCOUNTRY ───────────────────────────────────────────────
  if (fam === 'snow_winter') {
    const isResort = slug === 'alpine_ski' || slug === 'snowboard' || slug === 'nordic_ski';
    if (isResort) {
      return {
        recommendedBaseStyle: 'relief',
        availableBaseStyles: DEFAULT_STYLES,
        defaultLayers: {
          hillshade: true,
          terrain3d: true,
          wmtSlopes: true,
          snow: true,
          refuges: true,
          summits: true,
          dangers: true,
        },
        quickFilterChips: [
          { layerKey: 'wmtSlopes', labelFr: 'Pistes ski', shortHintFr: 'Alpin & nordique', accentTone: 'sky' },
          { layerKey: 'avalancheSlope', labelFr: 'Pentes >30°', shortHintFr: 'Hors-piste BERA', accentTone: 'danger' },
          { layerKey: 'snow', labelFr: 'Neige', shortHintFr: 'Couverture neigeuse', accentTone: 'sky' },
          { layerKey: 'terrain3d', labelFr: 'Relief 3D', shortHintFr: 'MNT ombré', accentTone: 'forest' },
          { layerKey: 'refuges', labelFr: 'Refuges', shortHintFr: 'Altitude & restos', accentTone: 'forest' },
          { layerKey: 'rainRadar', labelFr: 'Radar météo', shortHintFr: 'Précipitations live', accentTone: 'amber' },
        ],
        mapLegendFr: 'Pistes balisées, couverture neigeuse, sommets & relief 3D actifs.',
        interactiveTipFr: 'Touche un sommet, un refuge ou une trace sur la carte 3D pour l’inspecter.',
      };
    }

    return {
      recommendedBaseStyle: 'relief',
      availableBaseStyles: DEFAULT_STYLES,
      defaultLayers: {
        hillshade: true,
        terrain3d: true,
        avalancheSlope: true,
        wmtSlopes: true,
        snow: true,
        refuges: true,
        summits: true,
        dangers: true,
        rescue: true,
      },
      quickFilterChips: [
        { layerKey: 'avalancheSlope', labelFr: 'Pentes >30°', shortHintFr: '30° / 35° / 40° / 45°', accentTone: 'danger' },
        { layerKey: 'wmtSlopes', labelFr: 'Itinéraires ski', shortHintFr: 'Traces ski rando', accentTone: 'sky' },
        { layerKey: 'refuges', labelFr: 'Refuges hiver', shortHintFr: 'Locaux ouverts', accentTone: 'forest' },
        { layerKey: 'dangers', labelFr: 'Dangers & BERA', shortHintFr: 'Signalements terrain', accentTone: 'amber' },
        { layerKey: 'terrain3d', labelFr: 'Relief 3D', shortHintFr: 'MNT ombré', accentTone: 'forest' },
        { layerKey: 'rescue', labelFr: 'Secours', shortHintFr: 'PGHM & abris', accentTone: 'danger' },
      ],
      mapLegendFr: 'Calque pentes avalanche >30°, refuges d’hiver, sommets et relief 3D actifs.',
      interactiveTipFr: 'Glisse la carte pour lire l’altitude, les pentes >30° et les refuges du secteur.',
    };
  }

  // ── 2. COURSE, TRAIL & ATHLÉTISME ────────────────────────────────────────
  if (fam === 'running_trail') {
    const isTrailMountain =
      slug === 'trail_running' ||
      slug === 'ultra_trail' ||
      slug === 'skyrunning_kv' ||
      slug === 'course_orientation' ||
      slug === 'cani_trail_run';

    if (isTrailMountain) {
      return {
        recommendedBaseStyle: 'relief',
        availableBaseStyles: DEFAULT_STYLES,
        defaultLayers: {
          hillshade: true,
          terrain3d: true,
          routes: true,
          walkRoutes: true,
          wmtHiking: true,
          water: true,
          refuges: true,
          summits: true,
          dangers: true,
        },
        quickFilterChips: [
          { layerKey: 'wmtHiking', labelFr: 'Sentiers GR', shortHintFr: 'Waymarked Trails', accentTone: 'forest' },
          { layerKey: 'water', labelFr: 'Points d’eau', shortHintFr: 'Sources & fontaines', accentTone: 'sky' },
          { layerKey: 'refuges', labelFr: 'Refuges / Abris', shortHintFr: 'Ravitos montagne', accentTone: 'forest' },
          { layerKey: 'dangers', labelFr: 'Vigilances', shortHintFr: 'Patous, boue, chasse', accentTone: 'amber' },
          { layerKey: 'rainRadar', labelFr: 'Radar pluie', shortHintFr: 'Orages & averses', accentTone: 'sky' },
          { layerKey: 'terrain3d', labelFr: 'Relief 3D', shortHintFr: 'Courbes & D+', accentTone: 'forest' },
        ],
        mapLegendFr: 'Sentiers GR/PR balisés, sources d’eau, refuges, sommets et relief 3D actifs.',
        interactiveTipFr: 'Touche une source d’eau, un col ou une trace trail sur la carte pour l’engager.',
      };
    }

    return {
      recommendedBaseStyle: 'plan',
      availableBaseStyles: DEFAULT_STYLES,
      defaultLayers: {
        routes: true,
        walkRoutes: true,
        water: true,
        dangers: true,
        rescue: true,
        rainRadar: false,
      },
      quickFilterChips: [
        { layerKey: 'walkRoutes', labelFr: 'Voies douces', shortHintFr: 'Parcs & berges', accentTone: 'forest' },
        { layerKey: 'water', labelFr: 'Fontaines', shortHintFr: 'Eau potable', accentTone: 'sky' },
        { layerKey: 'routes', labelFr: 'Boucles', shortHintFr: 'Traces locales', accentTone: 'forest' },
        { layerKey: 'rescue', labelFr: 'Défibrillateurs', shortHintFr: 'Stades & DAE', accentTone: 'danger' },
        { layerKey: 'rainRadar', labelFr: 'Radar pluie', shortHintFr: 'Nowcast 30 min', accentTone: 'sky' },
        { layerKey: 'surfaceLayer', labelFr: 'Revêtements', shortHintFr: 'Bitume vs gravier', accentTone: 'amber' },
      ],
      mapLegendFr: 'Voies piétonnes/berges, fontaines d’eau potable et défibrillateurs actifs.',
      interactiveTipFr: 'Touche une boucle ou une fontaine directement sur la carte pour préparer ta sortie.',
    };
  }

  // ── 3. VÉLO, GRAVEL, VTT & MOBILITÉ ──────────────────────────────────────
  if (fam === 'cycling_mobility') {
    const isMtb = slug === 'mtb_xc_trail' || slug === 'mtb_enduro_dh' || slug === 'emtb';
    if (isMtb) {
      return {
        recommendedBaseStyle: 'relief',
        availableBaseStyles: DEFAULT_STYLES,
        defaultLayers: {
          hillshade: true,
          terrain3d: true,
          routes: true,
          wmtMtb: true,
          surfaceLayer: true,
          water: true,
          bikePois: true,
          dangers: true,
        },
        quickFilterChips: [
          { layerKey: 'wmtMtb', labelFr: 'Pistes VTT', shortHintFr: 'Singletracks S1–S5', accentTone: 'forest' },
          { layerKey: 'surfaceLayer', labelFr: 'Surfaces', shortHintFr: 'Terre / cailloux', accentTone: 'amber' },
          { layerKey: 'water', labelFr: 'Points d’eau', shortHintFr: 'Fontaines', accentTone: 'sky' },
          { layerKey: 'bikePois', labelFr: 'Ateliers / Bornes', shortHintFr: 'Réparation & E-Bike', accentTone: 'forest' },
          { layerKey: 'dangers', labelFr: 'Alertes', shortHintFr: 'Arbres / Chasse', accentTone: 'danger' },
          { layerKey: 'terrain3d', labelFr: 'Relief 3D', shortHintFr: 'D+ / Spéciales', accentTone: 'forest' },
        ],
        mapLegendFr: 'Réseau VTT balisé, revêtements, fontaines, ateliers et relief 3D actifs.',
        interactiveTipFr: 'Touche un sentier VTT ou un point d’eau sur la carte pour le charger.',
      };
    }

    const isGravel = slug === 'gravel_cycling' || slug === 'bikepacking_touring';
    return {
      recommendedBaseStyle: 'cycle',
      availableBaseStyles: DEFAULT_STYLES,
      defaultLayers: {
        hillshade: true,
        terrain3d: isGravel,
        routes: true,
        bikeRoutes: true,
        wmtCycling: true,
        surfaceLayer: true,
        water: true,
        bikePois: true,
        dangers: true,
      },
      quickFilterChips: [
        { layerKey: 'wmtCycling', labelFr: 'Réseau Vélo', shortHintFr: 'EuroVelo & véloroutes', accentTone: 'forest' },
        { layerKey: 'surfaceLayer', labelFr: 'Surfaces G1–G3', shortHintFr: 'Bitume vs gravier', accentTone: 'amber' },
        { layerKey: 'bikePois', labelFr: 'Ateliers & Pompes', shortHintFr: 'Réparation vélo', accentTone: 'forest' },
        { layerKey: 'water', labelFr: 'Fontaines', shortHintFr: 'Eau & cimetières', accentTone: 'sky' },
        { layerKey: 'dangers', labelFr: 'Tunnels / Travaux', shortHintFr: 'Vigilances route', accentTone: 'danger' },
        { layerKey: 'rainRadar', labelFr: 'Radar pluie', shortHintFr: 'Vent & averses', accentTone: 'sky' },
      ],
      mapLegendFr: isGravel
        ? 'Véloroutes, surfaces (bitume vs chemin blanc), fontaines et ateliers actifs.'
        : 'Fond Cycle, véloroutes, cols, fontaines et stations réparation actifs.',
      interactiveTipFr: 'Touche un col, une fontaine ou une trace vélo sur la carte pour l’ajouter.',
    };
  }

  // ── 4. AUTRES FAMILLES (NAUTIQUE, MONTAGNE, ASTRO, NATURE, RANDO) ────────
  if (fam === 'nautical_wind_glide' || fam === 'swimming_aquatic') {
    return {
      recommendedBaseStyle: 'plan',
      availableBaseStyles: DEFAULT_STYLES,
      defaultLayers: { openseamap: true, waterwaysNav: true, rainRadar: true, rescue: true },
      quickFilterChips: [
        { layerKey: 'openseamap', labelFr: 'Balises mer', shortHintFr: 'OpenSeaMap', accentTone: 'sky' },
        { layerKey: 'rainRadar', labelFr: 'Radar météo', shortHintFr: 'Grains & rafales', accentTone: 'amber' },
        { layerKey: 'rescue', labelFr: 'Secours côte', shortHintFr: 'SNSM / CROSS', accentTone: 'danger' },
        { layerKey: 'waterwaysNav', labelFr: 'Voies d’eau', shortHintFr: 'Rivages & accès', accentTone: 'sky' },
      ],
      mapLegendFr: 'Balisage nautique OpenSeaMap, radar météo et secours côtiers actifs.',
      interactiveTipFr: 'Explore le littoral directement sur la carte pour lire les conditions exactes du spot.',
    };
  }

  if (slug === 'astrophotography_stargazing') {
    return {
      recommendedBaseStyle: 'relief',
      availableBaseStyles: DEFAULT_STYLES,
      defaultLayers: { lightPollution: true, summits: true, terrain3d: true },
      quickFilterChips: [
        { layerKey: 'lightPollution', labelFr: 'Pollution lum.', shortHintFr: 'Échelle Bortle', accentTone: 'sky' },
        { layerKey: 'summits', labelFr: 'Belvédères', shortHintFr: 'Horizon dégagé', accentTone: 'forest' },
        { layerKey: 'rainRadar', labelFr: 'Nuages', shortHintFr: 'Couverture ciel', accentTone: 'amber' },
      ],
      mapLegendFr: 'Calque pollution lumineuse Bortle et sommets dégagés actifs.',
      interactiveTipFr: 'Déplace la carte vers une zone sombre Bortle 1–3 pour évaluer la fenêtre Voie Lactée.',
    };
  }

  return {
    recommendedBaseStyle: 'relief',
    availableBaseStyles: DEFAULT_STYLES,
    defaultLayers: {
      hillshade: true,
      terrain3d: true,
      routes: true,
      wmtHiking: true,
      water: true,
      refuges: true,
      summits: true,
      dangers: true,
    },
    quickFilterChips: [
      { layerKey: 'wmtHiking', labelFr: 'Sentiers', shortHintFr: 'Itinéraires balisés', accentTone: 'forest' },
      { layerKey: 'water', labelFr: 'Eau', shortHintFr: 'Fontaines & sources', accentTone: 'sky' },
      { layerKey: 'refuges', labelFr: 'Refuges', shortHintFr: 'Abris & cabanes', accentTone: 'forest' },
      { layerKey: 'dangers', labelFr: 'Alertes', shortHintFr: 'Risques terrain', accentTone: 'amber' },
      { layerKey: 'terrain3d', labelFr: 'Relief 3D', shortHintFr: 'Topographie', accentTone: 'forest' },
    ],
    mapLegendFr: 'Sentiers balisés, points d’eau, refuges et relief 3D actifs.',
    interactiveTipFr: 'Touche une trace ou un repère directement sur la carte 3D.',
  };
}

/**
 * Construit un état de visibilité propre (zéro fuite des calques du sport précédent)
 * pour la carte 3D Explorer lors de la sélection d'une activité.
 */
export function buildActivityLayerVisibility(
  slugOrAlias: string | null | undefined,
): Record<UnifiedLayerKey, boolean> {
  const profile = resolveActivityMapProfile(slugOrAlias);
  return {
    ...ALL_UNIFIED_LAYERS_FALSE,
    ...profile.defaultLayers,
  };
}
