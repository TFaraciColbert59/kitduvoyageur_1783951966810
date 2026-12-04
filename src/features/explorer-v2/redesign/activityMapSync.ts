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
 * Moteur déclaratif Activité ↔ Carte 3D Interactive (12 familles · 88 activités) :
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
        mapLegendFr: 'Pistes balisées, neige au sol, sommets et relief 3D actifs.',
        interactiveTipFr: 'Touche un sommet, un refuge ou une piste sur la carte pour l’inspecter.',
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
      mapLegendFr: 'Pentes >30°, refuges d’hiver, sommets et relief 3D actifs.',
      interactiveTipFr: 'Glisse la carte pour lire l’altitude, les pentes raides et les refuges.',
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
          { layerKey: 'wmtHiking', labelFr: 'Sentiers GR', shortHintFr: 'Balisés terrain', accentTone: 'forest' },
          { layerKey: 'water', labelFr: 'Points d’eau', shortHintFr: 'Sources & fontaines', accentTone: 'sky' },
          { layerKey: 'refuges', labelFr: 'Refuges / Abris', shortHintFr: 'Ravitos montagne', accentTone: 'forest' },
          { layerKey: 'dangers', labelFr: 'Vigilances', shortHintFr: 'Patous, boue, chasse', accentTone: 'amber' },
          { layerKey: 'rainRadar', labelFr: 'Radar pluie', shortHintFr: 'Orages & averses', accentTone: 'sky' },
          { layerKey: 'terrain3d', labelFr: 'Relief 3D', shortHintFr: 'Courbes & D+', accentTone: 'forest' },
        ],
        mapLegendFr: 'Sentiers GR/PR, sources d’eau, refuges et relief 3D actifs.',
        interactiveTipFr: 'Touche une source d’eau, un col ou une trace trail pour l’engager.',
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
      },
      quickFilterChips: [
        { layerKey: 'walkRoutes', labelFr: 'Voies douces', shortHintFr: 'Parcs & berges', accentTone: 'forest' },
        { layerKey: 'water', labelFr: 'Fontaines', shortHintFr: 'Eau potable', accentTone: 'sky' },
        { layerKey: 'routes', labelFr: 'Boucles', shortHintFr: 'Traces locales', accentTone: 'forest' },
        { layerKey: 'rescue', labelFr: 'Défibrillateurs', shortHintFr: 'Stades & DAE', accentTone: 'danger' },
        { layerKey: 'rainRadar', labelFr: 'Radar pluie', shortHintFr: 'Averses 30 min', accentTone: 'sky' },
        { layerKey: 'surfaceLayer', labelFr: 'Revêtements', shortHintFr: 'Bitume vs gravier', accentTone: 'amber' },
      ],
      mapLegendFr: 'Voies douces, fontaines d’eau potable et défibrillateurs actifs.',
      interactiveTipFr: 'Touche une boucle ou une fontaine directement sur la carte.',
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
        mapLegendFr: 'Réseau VTT balisé, surfaces, fontaines, ateliers et relief 3D actifs.',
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
        { layerKey: 'surfaceLayer', labelFr: 'Surfaces', shortHintFr: 'Bitume vs gravier', accentTone: 'amber' },
        { layerKey: 'bikePois', labelFr: 'Ateliers & Pompes', shortHintFr: 'Réparation vélo', accentTone: 'forest' },
        { layerKey: 'water', labelFr: 'Fontaines', shortHintFr: 'Eau potable', accentTone: 'sky' },
        { layerKey: 'dangers', labelFr: 'Tunnels / Travaux', shortHintFr: 'Vigilances route', accentTone: 'danger' },
        { layerKey: 'rainRadar', labelFr: 'Radar pluie', shortHintFr: 'Vent & averses', accentTone: 'sky' },
      ],
      mapLegendFr: isGravel
        ? 'Véloroutes, surfaces (bitume vs chemin), fontaines et ateliers actifs.'
        : 'Fond Cycle, véloroutes, cols, fontaines et stations réparation actifs.',
      interactiveTipFr: 'Touche un col, une fontaine ou une trace vélo sur la carte.',
    };
  }

  // ── 4. RANDO, TREK, BIVOUAC & PÈLERINAGE ─────────────────────────────────
  if (fam === 'hiking_trekking') {
    const isMultiDay = slug === 'trekking_bivouac' || slug === 'pilgrimage' || slug === 'fastpacking';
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
        bivouac: isMultiDay,
        summits: true,
        dangers: true,
      },
      quickFilterChips: [
        { layerKey: 'wmtHiking', labelFr: 'Sentiers GR/PR', shortHintFr: 'Itinéraires balisés', accentTone: 'forest' },
        { layerKey: 'water', labelFr: 'Points d’eau', shortHintFr: 'Sources & fontaines', accentTone: 'sky' },
        { layerKey: 'refuges', labelFr: 'Refuges / Gîtes', shortHintFr: 'Étapes & abris', accentTone: 'forest' },
        { layerKey: 'bivouac', labelFr: 'Bivouac', shortHintFr: 'Zones autorisées', accentTone: 'forest' },
        { layerKey: 'dangers', labelFr: 'Vigilances', shortHintFr: 'Troupeaux & passages', accentTone: 'amber' },
        { layerKey: 'terrain3d', labelFr: 'Relief 3D', shortHintFr: 'Courbes & crêtes', accentTone: 'forest' },
      ],
      mapLegendFr: isMultiDay
        ? 'Sentiers GR, zones de bivouac, refuges, sources et relief 3D actifs.'
        : 'Sentiers balisés, points d’eau, refuges, sommets et relief 3D actifs.',
      interactiveTipFr: 'Touche un sentier, un refuge ou une source sur la carte pour planifier ton étape.',
    };
  }

  // ── 5. ALPINISME, VERTICALITÉ & VOL LIBRE ────────────────────────────────
  if (fam === 'alpinism_vertical') {
    const isAerial =
      slug === 'paragliding_hike_fly' ||
      slug === 'hang_gliding_sailplane' ||
      slug === 'skydiving_wingsuit';

    if (isAerial) {
      return {
        recommendedBaseStyle: 'relief',
        availableBaseStyles: DEFAULT_STYLES,
        defaultLayers: {
          hillshade: true,
          terrain3d: true,
          airspace: true,
          summits: true,
          rainRadar: true,
          rescue: true,
        },
        quickFilterChips: [
          { layerKey: 'airspace', labelFr: 'Espace aérien', shortHintFr: 'Zones CTR / TMA', accentTone: 'danger' },
          { layerKey: 'summits', labelFr: 'Décos & Crêtes', shortHintFr: 'Sommets & cols', accentTone: 'forest' },
          { layerKey: 'rainRadar', labelFr: 'Radar météo', shortHintFr: 'Grains & orages', accentTone: 'sky' },
          { layerKey: 'terrain3d', labelFr: 'Relief 3D', shortHintFr: 'Brises de pente', accentTone: 'forest' },
          { layerKey: 'rescue', labelFr: 'Secours', shortHintFr: 'Zones d’atterrissage', accentTone: 'amber' },
        ],
        mapLegendFr: 'Zones aériennes, sommets de décollage, radar météo et relief 3D actifs.',
        interactiveTipFr: 'Vérifie les zones aériennes et l’orientation des pentes avant de décoller.',
      };
    }

    const isSubterranean = slug === 'speleologie' || slug === 'canyoning';
    return {
      recommendedBaseStyle: 'relief',
      availableBaseStyles: DEFAULT_STYLES,
      defaultLayers: {
        hillshade: true,
        terrain3d: true,
        summits: true,
        refuges: true,
        water: isSubterranean,
        dangers: true,
        rescue: true,
        rainRadar: isSubterranean,
      },
      quickFilterChips: [
        { layerKey: 'summits', labelFr: 'Sommets & Parois', shortHintFr: 'Secteurs verticalité', accentTone: 'forest' },
        { layerKey: 'refuges', labelFr: 'Refuges', shortHintFr: 'Bivouacs & accès', accentTone: 'forest' },
        { layerKey: 'rescue', labelFr: 'Secours (PGHM)', shortHintFr: 'Points de repli', accentTone: 'danger' },
        { layerKey: 'rainRadar', labelFr: 'Radar pluie', shortHintFr: 'Orages / Crues', accentTone: 'sky' },
        { layerKey: 'dangers', labelFr: 'Vigilances', shortHintFr: 'Chutes pierres / Eau', accentTone: 'amber' },
        { layerKey: 'terrain3d', labelFr: 'Relief 3D', shortHintFr: 'Exposition parois', accentTone: 'forest' },
      ],
      mapLegendFr: isSubterranean
        ? 'Relief 3D, cours d’eau, radar pluie (crues) et points de secours actifs.'
        : 'Sommets, refuges d’altitude, secours montagne et relief 3D actifs.',
      interactiveTipFr: 'Inspecte les accès, échappatoires et refuges directement sur la carte 3D.',
    };
  }

  // ── 6. NATATION, PLONGÉE & SPORTS AQUATIQUES ─────────────────────────────
  if (fam === 'swimming_aquatic') {
    const isPool = slug === 'swim_pool';
    if (isPool) {
      return {
        recommendedBaseStyle: 'plan',
        availableBaseStyles: DEFAULT_STYLES,
        defaultLayers: { rescue: true },
        quickFilterChips: [
          { layerKey: 'rescue', labelFr: 'Piscines & DAE', shortHintFr: 'Secours bassin', accentTone: 'danger' },
          { layerKey: 'water', labelFr: 'Points d’eau', shortHintFr: 'Hydratation', accentTone: 'sky' },
        ],
        mapLegendFr: 'Plan épuré dédié au suivi piscine (chrono & longueurs sans GPS).',
        interactiveTipFr: 'En bassin, passe sur montre ou journal manuel pour économiser la batterie.',
      };
    }

    return {
      recommendedBaseStyle: 'plan',
      availableBaseStyles: DEFAULT_STYLES,
      defaultLayers: {
        openseamap: true,
        waterwaysNav: true,
        rainRadar: true,
        rescue: true,
        water: true,
      },
      quickFilterChips: [
        { layerKey: 'openseamap', labelFr: 'Balises mer', shortHintFr: 'OpenSeaMap', accentTone: 'sky' },
        { layerKey: 'waterwaysNav', labelFr: 'Plans d’eau', shortHintFr: 'Mises à l’eau & berges', accentTone: 'sky' },
        { layerKey: 'rescue', labelFr: 'Secours / CROSS', shortHintFr: 'Postes de secours', accentTone: 'danger' },
        { layerKey: 'rainRadar', labelFr: 'Radar météo', shortHintFr: 'Grains & orages', accentTone: 'amber' },
      ],
      mapLegendFr: 'Balisage nautique, accès plans d’eau, radar météo et secours côtiers actifs.',
      interactiveTipFr: 'Repère les mises à l’eau et les zones balisées avant d’entrer dans l’eau.',
    };
  }

  // ── 7. NAUTIQUE, VENT, SURF & GLISSE ─────────────────────────────────────
  if (fam === 'nautical_wind_glide') {
    const isRiver = slug === 'kayak_whitewater' || slug === 'packraft' || slug === 'canoe_bivouac';
    return {
      recommendedBaseStyle: isRiver ? 'relief' : 'plan',
      availableBaseStyles: DEFAULT_STYLES,
      defaultLayers: {
        openseamap: !isRiver,
        waterwaysNav: true,
        rainRadar: true,
        rescue: true,
        bivouac: slug === 'canoe_bivouac',
        hillshade: isRiver,
      },
      quickFilterChips: [
        { layerKey: 'openseamap', labelFr: 'Balises mer', shortHintFr: 'OpenSeaMap & chenaux', accentTone: 'sky' },
        { layerKey: 'waterwaysNav', labelFr: 'Voies d’eau', shortHintFr: 'Mises à l’eau & rivières', accentTone: 'sky' },
        { layerKey: 'rainRadar', labelFr: 'Radar météo', shortHintFr: 'Grains & rafales', accentTone: 'amber' },
        { layerKey: 'rescue', labelFr: 'Secours côte', shortHintFr: 'SNSM / CROSS 196', accentTone: 'danger' },
        ...(isRiver
          ? [{ layerKey: 'bivouac' as UnifiedLayerKey, labelFr: 'Bivouacs', shortHintFr: 'Halte rivière', accentTone: 'forest' as const }]
          : []),
      ],
      mapLegendFr: isRiver
        ? 'Rivières navigables, mises à l’eau, radar pluie et bivouacs actifs.'
        : 'Balisage OpenSeaMap, accès littoral, radar météo et secours SNSM actifs.',
      interactiveTipFr: 'Déplace la carte sur ton spot pour évaluer le vent, les grains et les accès.',
    };
  }

  // ── 8. OVERLAND, VANLIFE, MOTO & ÉQUESTRE ────────────────────────────────
  if (fam === 'overland_vanlife_equestrian') {
    const isHorse = slug === 'equestrian_trail';
    if (isHorse) {
      return {
        recommendedBaseStyle: 'relief',
        availableBaseStyles: DEFAULT_STYLES,
        defaultLayers: {
          hillshade: true,
          terrain3d: true,
          wmtHiking: true,
          water: true,
          surfaceLayer: true,
          dangers: true,
        },
        quickFilterChips: [
          { layerKey: 'wmtHiking', labelFr: 'Chemins larges', shortHintFr: 'Pistes cavalières', accentTone: 'forest' },
          { layerKey: 'water', labelFr: 'Abreuvoirs', shortHintFr: 'Points d’eau cheval', accentTone: 'sky' },
          { layerKey: 'surfaceLayer', labelFr: 'Sols', shortHintFr: 'Terre vs bitume', accentTone: 'amber' },
          { layerKey: 'dangers', labelFr: 'Vigilances', shortHintFr: 'Chasse & barrières', accentTone: 'danger' },
        ],
        mapLegendFr: 'Chemins cavaliers, points d’eau, nature des sols et vigilances actifs.',
        interactiveTipFr: 'Vérifie les points d’eau et évite les portions bitumées sur la carte.',
      };
    }

    return {
      recommendedBaseStyle: slug === 'roadtrip_scenic' ? 'plan' : 'satellite',
      availableBaseStyles: DEFAULT_STYLES,
      defaultLayers: {
        bivouac: true,
        water: true,
        surfaceLayer: true,
        dangers: true,
        summits: true,
      },
      quickFilterChips: [
        { layerKey: 'bivouac', labelFr: 'Spots nuit', shortHintFr: 'Bivouacs & haltes', accentTone: 'forest' },
        { layerKey: 'water', labelFr: 'Eau & Vidange', shortHintFr: 'Points d’eau', accentTone: 'sky' },
        { layerKey: 'surfaceLayer', labelFr: 'Pistes / Routes', shortHintFr: 'Revêtements & accès', accentTone: 'amber' },
        { layerKey: 'summits', labelFr: 'Cols & Panoramas', shortHintFr: 'Routes panoramiques', accentTone: 'forest' },
        { layerKey: 'dangers', labelFr: 'Restrictions', shortHintFr: 'Hauteur / Pistes fermées', accentTone: 'danger' },
      ],
      mapLegendFr: 'Spots bivouac, points d’eau, revêtements de pistes et cols panoramiques actifs.',
      interactiveTipFr: 'Passe en vue Satellite pour vérifier le dégagement et le sol de ton spot.',
    };
  }

  // ── 9. NATURE, PHOTO, ASTRO, PÊCHE & BUSHCRAFT ──────────────────────────
  if (fam === 'nature_science_photo') {
    if (slug === 'astrophotography_stargazing') {
      return {
        recommendedBaseStyle: 'relief',
        availableBaseStyles: DEFAULT_STYLES,
        defaultLayers: { lightPollution: true, summits: true, terrain3d: true, bivouac: true },
        quickFilterChips: [
          { layerKey: 'lightPollution', labelFr: 'Ciel noir (Bortle)', shortHintFr: 'Pollution lumineuse', accentTone: 'sky' },
          { layerKey: 'summits', labelFr: 'Belvédères', shortHintFr: 'Horizon dégagé', accentTone: 'forest' },
          { layerKey: 'rainRadar', labelFr: 'Nuages', shortHintFr: 'Couverture ciel', accentTone: 'amber' },
          { layerKey: 'bivouac', labelFr: 'Spots nuit', shortHintFr: 'Zones calmes', accentTone: 'forest' },
        ],
        mapLegendFr: 'Carte pollution lumineuse (Bortle), belvédères dégagés et relief 3D actifs.',
        interactiveTipFr: 'Déplace la carte vers une zone sombre pour une Voie Lactée nette.',
      };
    }

    if (slug === 'fpv_drone_outdoor') {
      return {
        recommendedBaseStyle: 'satellite',
        availableBaseStyles: DEFAULT_STYLES,
        defaultLayers: { airspace: true, summits: true, dangers: true },
        quickFilterChips: [
          { layerKey: 'airspace', labelFr: 'Zones vol / CTR', shortHintFr: 'Restrictions drone', accentTone: 'danger' },
          { layerKey: 'summits', labelFr: 'Spots vue', shortHintFr: 'Crêtes & paysages', accentTone: 'forest' },
          { layerKey: 'rainRadar', labelFr: 'Radar vent/pluie', shortHintFr: 'Averses locales', accentTone: 'sky' },
        ],
        mapLegendFr: 'Vue Satellite et zones aériennes réglementées actifs avant décollage.',
        interactiveTipFr: 'Contrôle toujours les zones réglementées et les obstacles sur la vue Satellite.',
      };
    }

    return {
      recommendedBaseStyle: 'relief',
      availableBaseStyles: DEFAULT_STYLES,
      defaultLayers: {
        hillshade: true,
        terrain3d: true,
        pokedexGbif: true,
        water: true,
        wmtHiking: true,
        bivouac: slug === 'bushcraft_survival',
        waterwaysNav: slug === 'angling_fishing',
      },
      quickFilterChips: [
        { layerKey: 'pokedexGbif', labelFr: 'Faune & Flore', shortHintFr: 'Observations locales', accentTone: 'forest' },
        { layerKey: 'water', labelFr: 'Points d’eau', shortHintFr: 'Sources & rives', accentTone: 'sky' },
        { layerKey: 'wmtHiking', labelFr: 'Sentiers discrets', shortHintFr: 'Approche nature', accentTone: 'forest' },
        { layerKey: 'summits', labelFr: 'Belvédères', shortHintFr: 'Lumière & panoramas', accentTone: 'amber' },
        ...(slug === 'angling_fishing'
          ? [{ layerKey: 'waterwaysNav' as UnifiedLayerKey, labelFr: 'Cours d’eau', shortHintFr: 'Berge & accès', accentTone: 'sky' as const }]
          : []),
      ],
      mapLegendFr: 'Biodiversité locale, sentiers discrets, cours d’eau et relief 3D actifs.',
      interactiveTipFr: 'Touche la carte pour explorer les habitats naturels et la lumière du secteur.',
    };
  }

  // ── 10. SALLE, FORCE & CARDIO INTÉRIEUR ──────────────────────────────────
  if (fam === 'indoor_strength_cardio') {
    return {
      recommendedBaseStyle: 'plan',
      availableBaseStyles: DEFAULT_STYLES,
      defaultLayers: { rescue: true },
      quickFilterChips: [
        { layerKey: 'rescue', labelFr: 'Secours / DAE', shortHintFr: 'Défibrillateurs proches', accentTone: 'danger' },
        { layerKey: 'water', labelFr: 'Fontaines', shortHintFr: 'Eau à proximité', accentTone: 'sky' },
      ],
      mapLegendFr: 'Mode intérieur : carte allégée et GPS en veille pour préserver ta batterie.',
      interactiveTipFr: 'Appaire ta ceinture cardio ou ton ergomètre Bluetooth dans l’onglet Aperçu.',
    };
  }

  // ── 11. SANTÉ, RÉÉDUCATION & BIEN-ÊTRE ───────────────────────────────────
  if (fam === 'rehab_wellness') {
    return {
      recommendedBaseStyle: 'plan',
      availableBaseStyles: DEFAULT_STYLES,
      defaultLayers: {
        walkRoutes: true,
        water: true,
        rescue: true,
      },
      quickFilterChips: [
        { layerKey: 'walkRoutes', labelFr: 'Parcours doux', shortHintFr: 'Parcs & chemins plats', accentTone: 'forest' },
        { layerKey: 'water', labelFr: 'Fontaines', shortHintFr: 'Pauses hydratation', accentTone: 'sky' },
        { layerKey: 'rescue', labelFr: 'Secours / DAE', shortHintFr: 'Sérénité terrain', accentTone: 'danger' },
        { layerKey: 'surfaceLayer', labelFr: 'Sols lisses', shortHintFr: 'Sans marches', accentTone: 'amber' },
      ],
      mapLegendFr: 'Chemins calmes, fontaines et points de secours actifs en mode sérénité.',
      interactiveTipFr: 'Privilégie une boucle plate et bien aménagée directement sur la carte.',
    };
  }

  // ── 12. MULTISPORT & IMPORT GPX/FIT ──────────────────────────────────────
  return {
    recommendedBaseStyle: 'relief',
    availableBaseStyles: DEFAULT_STYLES,
    defaultLayers: {
      hillshade: true,
      terrain3d: true,
      routes: true,
      wmtHiking: true,
      wmtCycling: true,
      water: true,
      dangers: true,
    },
    quickFilterChips: [
      { layerKey: 'routes', labelFr: 'Traces', shortHintFr: 'Parcours enregistrés', accentTone: 'forest' },
      { layerKey: 'wmtHiking', labelFr: 'Sentiers', shortHintFr: 'Segments course/rando', accentTone: 'forest' },
      { layerKey: 'wmtCycling', labelFr: 'Vélo', shortHintFr: 'Segments cyclisme', accentTone: 'sky' },
      { layerKey: 'water', labelFr: 'Points d’eau', shortHintFr: 'Transitions & ravitos', accentTone: 'sky' },
      { layerKey: 'terrain3d', labelFr: 'Relief 3D', shortHintFr: 'Profil global', accentTone: 'forest' },
    ],
    mapLegendFr: 'Traces multi-disciplines, sentiers, vélo, points d’eau et relief 3D actifs.',
    interactiveTipFr: 'Touche une trace ou importe un fichier GPX/FIT pour préparer l’enchaînement.',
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
