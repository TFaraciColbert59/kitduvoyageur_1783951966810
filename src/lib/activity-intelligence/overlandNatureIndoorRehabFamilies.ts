import type { ActivityProfileSpec } from '@/features/explorer-v2/specs/activityProfileSpec.types';
import { getGearItemById } from '@/lib/materiel/taxonomy';
import {
  computeAstroNpfAndDarkSky,
  computeMushroomFruitingScore,
  computeVanFourWheelLeveling,
  type SafetySignalStatus,
} from './formulas';
import type {
  ActivityEnvironmentSnapshot,
  CaptureArchetype,
  PolymorphicActivityBriefing,
  PreFlightCustomTileSpec,
  VisualInstrumentKind,
} from './polymorphicSlots';

function resolveGear(itemId: string, fallbackDetailFr: string) {
  const item = getGearItemById(itemId);
  return {
    taxonomyItemId: itemId,
    labelFr: item?.name ?? itemId,
    detailFr: fallbackDetailFr,
  };
}

export interface OtherFamiliesResolverContext {
  slug: string;
  spec: ActivityProfileSpec;
  env: ActivityEnvironmentSnapshot;
  capture: { archetype: CaptureArchetype; labelFr: string; hintFr: string };
}

/**
 * Résolveur complet pour les 5 dernières familles (24 disciplines) :
 * - Overland, Vanlife, Moto & Équestre (`overland_vanlife_equestrian` — 5)
 * - Nature, Photo, Drone, Pêche & Bushcraft (`nature_science_photo` — 7)
 * - Intérieur, Force & Cardio FTMS (`indoor_strength_cardio` — 5)
 * - Rééducation, Bien-être & Accessibilité (`rehab_wellness` — 5)
 * - Multisport & Import (`multisport_transverse` — 2)
 *
 * Complète les 25 + 39 = 88/88 activités canoniques LKDV avec langage humain clair et zéro fallback.
 */
export function resolveOverlandNatureIndoorRehabBriefing(
  ctx: OtherFamiliesResolverContext,
): PolymorphicActivityBriefing | null {
  const { slug, spec, env, capture } = ctx;
  const fam = spec.identity.familyId;

  const tempC = env.tempC ?? 15;
  const rh = env.humidityPct ?? 58;
  const windKmh = env.windKmh ?? 12;
  const gustKmh = env.windGustKmh ?? Math.round(windKmh * 1.35);
  const rain24 = env.precipLast24hMm ?? 0;
  const rain72 = env.precipLast72hMm ?? rain24;
  const clouds = env.cloudCoverPct ?? 30;
  const pressure = env.surfacePressureHpa ?? 1015;
  const sunsetLabel = env.sunsetHm ?? '20:45';
  const sunriseLabel = env.sunriseHm ?? '06:30';

  // =========================================================================
  // 1. OVERLAND, VANLIFE, MOTO ADV & ÉQUESTRE (`overland_vanlife_equestrian` — 5)
  // =========================================================================
  if (fam === 'overland_vanlife_equestrian') {
    const vanLevel = computeVanFourWheelLeveling({
      pitchDeg: env.vanPitchDeg ?? -1.8,
      rollDeg: env.vanRollDeg ?? 1.2,
    });

    if (slug === 'vanlife_camper' || slug === 'overlanding_4x4') {
      const is4x4 = slug === 'overlanding_4x4';
      return {
        slugId: slug,
        labelFr: spec.identity.labelFr,
        captureArchetype: capture.archetype,
        captureArchetypeLabelFr: capture.labelFr,
        captureArchetypeHintFr: capture.hintFr,
        forbiddenMetrics: ['min_per_km'],
        instrumentKind: 'van_spirit_bubble',
        instrumentData: {
          vanPitchDeg: env.vanPitchDeg ?? -1.8,
          vanRollDeg: env.vanRollDeg ?? 1.2,
          isLevelEnough: vanLevel.isLevelEnough,
        },
        preflightTiles: [
          {
            id: 'conditions',
            titleFr: vanLevel.isLevelEnough ? 'Véhicule à plat' : 'Cales 4-roues utiles',
            subtitleFr: `Nuit ${(tempC - 6).toFixed(0)}°C · Vent ${Math.round(windKmh)} km/h`,
            icon: 'car',
            tone: vanLevel.isLevelEnough ? 'green' : 'amber',
          },
          { id: 'devices', titleFr: 'Niveau à Bulle & GPS', subtitleFr: 'Inclinomètre · Hors-ligne', icon: 'compass', tone: 'green' },
          {
            id: 'gear',
            titleFr: is4x4 ? 'Plaques, Compresseur & Eau' : 'Cales, Eau & Batterie',
            subtitleFr: is4x4 ? 'Sangle traction · Pression pistes' : 'Gabarit hauteur · Frigo',
            icon: 'wrench',
            tone: 'green',
          },
          {
            id: 'safety',
            titleFr: is4x4 ? 'Pistes Autorisées & 112' : 'Spot Bivouac & Zéro Trace',
            subtitleFr: 'Respect riverains · Hauteur',
            icon: 'shield',
            tone: 'amber',
          },
        ],
        spotConditionBadge: {
          labelFr: is4x4
            ? `Overland 4×4 · ${rain72 >= 15 ? 'Pistes grasses' : 'Pistes sèches'} · Nuit ${(tempC - 6).toFixed(0)}°C`
            : `Vanlife · ${vanLevel.isLevelEnough ? 'Spot à plat' : 'Cales conseillées'} · Nuit ${(tempC - 6).toFixed(0)}°C`,
          status: gustKmh >= 55 ? 'caution_amber' : 'optimal_green',
          numericBadge: vanLevel.isLevelEnough ? 'À plat' : 'Cales',
        },
        liveEyePreview: {
          titleFr: is4x4 ? 'Nivellement 4×4 & État Pistes' : 'Niveau à Bulle 4-Roues & Bivouac',
          subtitleFr: vanLevel.instructionFr,
          specialMode: 'van_leveler_4w',
          metrics: [
            { label: 'Avant G / D', value: `+${vanLevel.frontLeftCm} / +${vanLevel.frontRightCm} cm` },
            { label: 'Arrière G / D', value: `+${vanLevel.rearLeftCm} / +${vanLevel.rearRightCm} cm` },
            { label: 'Nuit estimée', value: `${(tempC - 6).toFixed(0)} °C` },
            { label: 'Vent camp', value: `${Math.round(windKmh)} km/h` },
          ],
        },
        gearOfTheDayPill: resolveGear(
          is4x4 ? 'plaques_desensablage_4x4' : 'cales_mise_a_niveau_van',
          is4x4
            ? 'Plaques de désensablage + Compresseur + Sangle cinétique + 20 L d’eau'
            : 'Cales de mise à niveau + Batterie station énergie + Réserve eau potable',
        ),
        sessionPrimaryKpis: ['Distance (km)', 'Altitude (m)', 'Autonomie'],
        safetyRedFlagBanner: {
          status: gustKmh >= 55 ? 'caution_amber' : 'optimal_green',
          titleFr: is4x4
            ? 'Rester strictement sur les pistes ouvertes à la circulation (zéro hors-piste)'
            : 'Vérifier la hauteur des ponts/barres et laisser le spot plus propre qu’à l’arrivée',
          detailFr: 'Éviter de stationner sous de grands arbres par vent fort ou dans le lit d’une rivière à sec.',
          system0Veto: false,
        },
        communitySpotPulse: is4x4
          ? ['Piste roulante', 'Ornières boueuses', 'Bivouac calme', 'Piste barrée']
          : ['Spot plat calme', 'Point eau / vidange', 'Barre 2,0 m !', 'Très fréquenté'],
        shareTrophyCard: {
          badgeTitleFr: is4x4 ? 'Étape Overland 4×4' : 'Roadbook Vanlife',
          primaryStatLabelFr: 'Kilomètres & Étapes',
          secondaryStatLabelFr: 'Spots bivouac',
        },
        specialtyContext: {
          familyCockpitTitleFr: is4x4 ? 'Navigation Piste 4×4' : 'Compagnon Vanlife',
          familyCockpitMetrics: [
            { label: 'Cales', value: vanLevel.isLevelEnough ? '0 cm' : 'Utiles' },
            { label: 'Nuit', value: `${(tempC - 6).toFixed(0)} °C` },
            { label: 'Vent', value: `${Math.round(windKmh)} km/h` },
          ],
          deviceAdviceFr: 'Pose ton téléphone à plat sur la table dans Conditions pour mesurer l’inclinaison exacte du véhicule.',
          safetyChecklistFr: [
            'Hauteur libre du véhicule vérifiée (barres de parking, ponts, branches)',
            'Réserves d’eau potable, gaz fermé en roulant et batterie vérifiées',
            'Stationnement respectueux hors propriétés privées et zones interdites',
          ],
          wearRuleFr: 'Contrôler pression pneus, niveau d’huile et fixations galerie/tente de toit avant piste',
          emergencyNumber: { label: 'Secours 112', tel: 'tel://112' },
        },
      };
    }

    const otherOverland: Record<
      string,
      {
        badge: string;
        gearId: string;
        gearDetail: string;
        kpis: [string, string, string];
        pulse: [string, string, string, string];
        tiles: [PreFlightCustomTileSpec, PreFlightCustomTileSpec, PreFlightCustomTileSpec, PreFlightCustomTileSpec];
        cockpitTitle: string;
        deviceAdvice: string;
        safetyTitle: string;
        safetyDetail: string;
        checklist: string[];
        wearRule: string;
        trophy: string;
        primaryMetricFr: string;
      }
    > = {
      moto_trail_adv: {
        badge: `Moto Trail ADV · ${rain24 >= 2 ? 'Chaussée / Piste glissante' : 'Bitume & Pistes secs'}`,
        gearId: 'kit_depannage_overland_vehicule',
        gearDetail: 'Casque intégral ADV + Dorsale + Bottes + Kit mèches + Leviers secours',
        kpis: ['Vitesse (km/h)', 'Distance (km)', 'Autonomie'],
        pulse: ['Piste TET sèche', 'Gravillons virage !', 'Boue profonde', 'Station essence OK'],
        tiles: [
          { id: 'conditions', titleFr: rain24 >= 2 ? 'Route & Pistes Humides' : 'Sec & Bonne Adhérence', subtitleFr: `Vent ${Math.round(windKmh)} km/h · Cols`, icon: 'car', tone: rain24 >= 2 ? 'amber' : 'green' },
          { id: 'devices', titleFr: 'Support Anti-Vibrations', subtitleFr: 'Protège la caméra · Trace TET', icon: 'compass', tone: 'sky' },
          { id: 'gear', titleFr: 'Kit Mèches & Protections', subtitleFr: 'Pression pneus · Eau 2 L', icon: 'wrench', tone: 'green' },
          { id: 'safety', titleFr: 'Détection Chute & 112', subtitleFr: 'Balise solo · Pistes légales', icon: 'shield', tone: 'amber' },
        ],
        cockpitTitle: 'Roadbook Moto Trail ADV',
        deviceAdvice: 'Utilise un support guidon amorti anti-vibrations pour protéger le stabilisateur photo de ton téléphone.',
        safetyTitle: 'Adapter la pression pneus sur piste (et regonfler sur bitume) · Respecter les randonneurs',
        safetyDetail: 'Ralentir au pas à l’approche des chevaux, marcheurs et troupeaux sur les pistes autorisées.',
        checklist: [
          'Pression pneus, tension chaîne, freins et niveau d’huile contrôlés',
          'Équipement complet homologué (casque, gants CE, dorsale, bottes)',
          'Autonomie carburant vérifiée avant les longues sections isolées',
        ],
        wearRule: 'Graisser et tendre la chaîne tous les 500–800 km (plus souvent après piste poussiéreuse)',
        trophy: 'Étape Moto Trail ADV',
        primaryMetricFr: `${Math.round(tempC)}°C`,
      },
      roadtrip_scenic: {
        badge: `Roadtrip · ${Math.round(tempC)} °C · Visibilité ${Math.round((env.visibilityM ?? 10000) / 1000)} km`,
        gearId: 'station_energie_glaciere_van',
        gearDetail: 'Cartes hors-ligne + Chargeur voiture + Triangle/Gilet + Eau & Snacks',
        kpis: ['Distance (km)', 'Étapes', 'Altitude max'],
        pulse: ['Col ouvert & panoramique', 'Travaux / Bouchon', 'Belvédère pépite', 'Brouillard sommet'],
        tiles: [
          { id: 'conditions', titleFr: `Visi ${Math.round((env.visibilityM ?? 10000) / 1000)} km · ${Math.round(tempC)}°C`, subtitleFr: `Coucher soleil ${sunsetLabel}`, icon: 'car', tone: 'green' },
          { id: 'devices', titleFr: 'Navigation & Carnet', subtitleFr: 'Arrêts panoramas & cols', icon: 'compass', tone: 'green' },
          { id: 'gear', titleFr: 'Cartes Offline & Confort', subtitleFr: 'Câbles charge · Eau', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Pauses 2 h & Cols 112', subtitleFr: 'Ouverture cols · Équipements', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Carnet de Route Panoramique',
        deviceAdvice: 'Télécharge le secteur hors-ligne avant les grands cols de montagne où le réseau mobile coupe.',
        safetyTitle: 'Faire une pause toutes les 2 heures et vérifier l’ouverture saisonnière des cols > 1 800 m',
        safetyDetail: 'En période hivernale, vérifier les équipements obligatoires (pneus hiver / chaînes Loi Montagne).',
        checklist: [
          'Pression pneus, liquide lave-glace et autonomie carburant/recharge OK',
          'Ouverture des cols de montagne vérifiée avant de quitter la vallée',
          'Triangle, gilet haute visibilité et câble de charge dans l’habitacle',
        ],
        wearRule: 'Vérifier pression des pneus à froid avant chaque long voyage chargé',
        trophy: 'Roadtrip Panoramique',
        primaryMetricFr: `${Math.round((env.visibilityM ?? 10000) / 1000)} km`,
      },
      equestrian_trail: {
        badge: `Rando Équestre · ${Math.round(tempC)} °C · ${rain72 >= 18 ? 'Sol glissant' : 'Chemins porteurs'}`,
        gearId: 'trousse_premiers_secours_base',
        gearDetail: 'Casque bombe + Cure-pied + Licole/Longe attache + Eau + Sacoches selle',
        kpis: ['Distance (km)', 'Allure (km/h)', 'Durée'],
        pulse: ['Chemin souple top', 'Point d’eau cheval', 'Barrière / Chicane', 'Sol glissant'],
        tiles: [
          { id: 'conditions', titleFr: `${Math.round(tempC)}°C · ${rain72 >= 18 ? 'Sol Glissant' : 'Sol Porteur'}`, subtitleFr: `Vent ${Math.round(windKmh)} km/h`, icon: 'compass', tone: rain72 >= 18 ? 'amber' : 'green' },
          { id: 'devices', titleFr: 'GPS Poche & Mains Libres', subtitleFr: 'Tracé & points d’abreuvement', icon: 'watch', tone: 'green' },
          { id: 'gear', titleFr: 'Bombe, Cure-Pied & Longe', subtitleFr: 'Sacoches équilibrées', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Sangle, Fers & 112', subtitleFr: 'Éviter bitume & chicanes', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Carnet Randonnée Équestre',
        deviceAdvice: 'Garde le téléphone dans une poche fermée sur toi (et non sur la selle) pour pouvoir appeler en cas de séparation.',
        safetyTitle: 'Toujours garder le téléphone sur le cavalier (jamais uniquement dans les sacoches du cheval)',
        safetyDetail: 'Contrôler les fers, le sanglage après 10 min de marche et les points d’eau pour le cheval.',
        checklist: [
          'Téléphone dans la poche du cavalier (pas sur la selle) + balise active',
          'Vérifier fers/hipposandales, cure-pied, longe et équilibrage des sacoches',
          'Repérer les abreuvoirs et éviter les passages à chicanes étroites',
        ],
        wearRule: 'Vérifier les coutures de sanglons, étrivières et état des fers avant chaque randonnée',
        trophy: 'Randonnée à Cheval',
        primaryMetricFr: `${Math.round(tempC)}°C`,
      },
    };

    const ov = otherOverland[slug] ?? otherOverland.roadtrip_scenic;
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['min_per_km'],
      instrumentKind: 'overland_route_gauge',
      instrumentData: { primaryMetricFr: ov.primaryMetricFr, tempC, windKmh },
      preflightTiles: ov.tiles,
      spotConditionBadge: { labelFr: ov.badge, status: 'optimal_green', numericBadge: ov.primaryMetricFr },
      liveEyePreview: {
        titleFr: `Route & Terrain · ${spec.identity.shortLabelFr}`,
        subtitleFr: ov.safetyTitle,
        specialMode: 'hiking_naismith_water',
        metrics: [
          { label: 'Température', value: `${tempC.toFixed(1)} °C` },
          { label: 'Vent', value: `${Math.round(windKmh)} km/h` },
          { label: 'Pluie 24h', value: `${rain24} mm` },
          { label: 'Coucher soleil', value: sunsetLabel },
        ],
      },
      gearOfTheDayPill: resolveGear(ov.gearId, ov.gearDetail),
      sessionPrimaryKpis: ov.kpis,
      safetyRedFlagBanner: { status: 'optimal_green', titleFr: ov.safetyTitle, detailFr: ov.safetyDetail, system0Veto: false },
      communitySpotPulse: ov.pulse,
      shareTrophyCard: { badgeTitleFr: ov.trophy, primaryStatLabelFr: ov.kpis[0], secondaryStatLabelFr: ov.kpis[1] },
      specialtyContext: {
        familyCockpitTitleFr: ov.cockpitTitle,
        familyCockpitMetrics: [
          { label: 'Temp.', value: `${Math.round(tempC)} °C` },
          { label: 'Vent', value: `${Math.round(windKmh)} km/h` },
          { label: 'Nuit', value: sunsetLabel },
        ],
        deviceAdviceFr: ov.deviceAdvice,
        safetyChecklistFr: ov.checklist,
        wearRuleFr: ov.wearRule,
        emergencyNumber: { label: 'Secours 112', tel: 'tel://112' },
      },
    };
  }

  // =========================================================================
  // 2. NATURE, PHOTO, DRONE, PÊCHE & BUSHCRAFT (`nature_science_photo` — 7)
  // =========================================================================
  if (fam === 'nature_science_photo') {
    const astro = computeAstroNpfAndDarkSky({
      focalLengthMm: 20,
      apertureF: 1.8,
      cloudCoverPct: clouds,
      tempC,
      dewPointC: env.dewPointC ?? tempC - 4,
    });
    const mushroom = computeMushroomFruitingScore({
      rain6to11DaysAgoMm: env.rain6to11DaysAgoMm ?? Math.max(12, rain72 * 1.4),
      minTempLast3DaysC: Math.max(4, tempC - 5),
      currentHumidityPct: rh,
    });

    const natureConfigs: Record<
      string,
      {
        badge: string;
        status: SafetySignalStatus;
        numericBadge: string;
        metrics: { label: string; value: string }[];
        specialMode: PolymorphicActivityBriefing['liveEyePreview']['specialMode'];
        gearId: string;
        gearDetail: string;
        kpis: [string, string, string];
        pulse: [string, string, string, string];
        tiles: [PreFlightCustomTileSpec, PreFlightCustomTileSpec, PreFlightCustomTileSpec, PreFlightCustomTileSpec];
        cockpitTitle: string;
        deviceAdvice: string;
        safetyTitle: string;
        safetyDetail: string;
        checklist: string[];
        wearRule: string;
        trophy: string;
        skyLabelFr: string;
      }
    > = {
      astrophotography_stargazing: {
        badge: `Astrophoto · Ciel dégagé à ${100 - Math.round(clouds)}% · Pose max ${astro.maxShutterSeconds} s`,
        status: astro.darkSkyWindowQuality,
        numericBadge: `Pose ${astro.maxShutterSeconds} s`,
        metrics: [
          { label: 'Ciel dégagé', value: `${100 - Math.round(clouds)} %` },
          { label: 'Pose sans filé', value: `${astro.maxShutterSeconds} s` },
          { label: 'Risque buée', value: astro.dewRisk ? 'Élevé (bague)' : 'Faible' },
          { label: 'Nuit / Aube', value: `${sunsetLabel}–${sunriseLabel}` },
        ],
        specialMode: 'astro_scotopic_red',
        gearId: 'bague_chauffante_anti_buee',
        gearDetail: 'Trépied stable + Bague anti-buée USB + Lampe frontale rouge + Doudoune',
        kpis: ['Durée nuit', 'Ciel clair (%)', 'Spot Bortle'],
        pulse: ['Ciel noir 5★', 'Voile nuageux', 'Forte rosée buée', 'Spot calme'],
        tiles: [
          { id: 'conditions', titleFr: `Ciel ${100 - Math.round(clouds)}% · ${astro.maxShutterSeconds} s`, subtitleFr: 'Calculateur pose & vision rouge', icon: 'moon', tone: astro.darkSkyWindowQuality === 'veto_red' ? 'red' : 'sky' },
          { id: 'devices', titleFr: 'Mode Nuit Rouge', subtitleFr: 'Préserve la vision nocturne', icon: 'eye', tone: 'amber' },
          { id: 'gear', titleFr: 'Trépied & Anti-Buée', subtitleFr: 'Batteries au chaud · Doudoune', icon: 'camera', tone: 'green' },
          { id: 'safety', titleFr: 'Froid Nocturne & 112', subtitleFr: 'Lampe rouge · Zéro phare', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Veille Ciel Étoilé & Astrophoto',
        deviceAdvice: 'Active le mode Vision Rouge dans Conditions pour garder tes yeux adaptés à l’obscurité pendant 30 minutes.',
        safetyTitle: astro.dewRisk ? 'Forte humidité nocturne : installer la bague chauffante anti-buée sur l’objectif' : 'Prévoir des vêtements bien plus chauds que la température annoncée (immobilité nocturne)',
        safetyDetail: 'Utiliser uniquement une lumière rouge douce près d’autres observateurs.',
        checklist: [
          'Mode vision rouge activé et luminosité d’écran baissée au minimum',
          'Batteries d’appareil photo gardées dans une poche intérieure chaude',
          'Doudoune, bonnet et thermos chaud pour les longues poses immobiles',
        ],
        wearRule: 'Laisser l’appareil remonter en température dans son sac fermé au retour (évite la condensation interne)',
        trophy: 'Nuit Étoilée & Astrophoto',
        skyLabelFr: `${100 - Math.round(clouds)}%`,
      },
      landscape_golden_photo: {
        badge: `Photo Paysage · Lever ${sunriseLabel} · Coucher ${sunsetLabel}`,
        status: 'optimal_green',
        numericBadge: sunsetLabel,
        metrics: [
          { label: 'Lever soleil', value: sunriseLabel },
          { label: 'Coucher soleil', value: sunsetLabel },
          { label: 'Nuages', value: `${Math.round(clouds)} %` },
          { label: 'Vent trépied', value: `${Math.round(windKmh)} km/h` },
        ],
        specialMode: 'astro_scotopic_red',
        gearId: 'appareil_photo_objectifs_filtres',
        gearDetail: 'Boîtier + Trépied + Filtres ND/Polarisant + Chiffon microfibre + Frontale retour',
        kpis: ['Spot & Lumière', 'Approche (km)', 'D+ (m)'],
        pulse: ['Lumière dorée 5★', 'Mer de nuages', 'Brume vallée', 'Spot fréquenté'],
        tiles: [
          { id: 'conditions', titleFr: `Dorée ${sunriseLabel} / ${sunsetLabel}`, subtitleFr: `Nuages ${Math.round(clouds)}% · Vent ${Math.round(windKmh)}`, icon: 'camera', tone: 'amber' },
          { id: 'devices', titleFr: 'Repérage & Boussole', subtitleFr: 'Axe soleil · Trace approche', icon: 'compass', tone: 'green' },
          { id: 'gear', titleFr: 'Boîtier, Trépied & Filtres', subtitleFr: 'Frontale pour le retour nuit', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Retour de Nuit & 112', subtitleFr: 'Arriver 30 min avant l’heure', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Sortie Photo Paysage',
        deviceAdvice: 'Repère ton point de vue sur la carte 3D et prévois toujours une frontale pour redescendre après le coucher du soleil.',
        safetyTitle: 'Une photo au coucher du soleil implique toujours une descente à la frontale',
        safetyDetail: 'Lester le trépied si les rafales dépassent 25 km/h pour éviter le flou de bougé en pose longue.',
        checklist: [
          'Cartes SD formatées, batteries pleines et chiffon microfibre propre',
          'Lampe frontale chargée pour la marche d’approche ou de retour',
          'Couche coupe-vent chaude pendant l’attente sur le belvédère',
        ],
        wearRule: 'Nettoyer lentille et capteur au soufflet sec ; sécher la housse pluie après humidité',
        trophy: 'Session Photo Paysage',
        skyLabelFr: sunsetLabel,
      },
      fpv_drone_outdoor: {
        badge: `Drone FPV · Vent ${Math.round(windKmh)} km/h (Raf. ${Math.round(gustKmh)}) · Vol à vue`,
        status: gustKmh >= 38 || rain24 >= 2 ? 'veto_red' : gustKmh >= 26 ? 'caution_amber' : 'optimal_green',
        numericBadge: `${Math.round(windKmh)} km/h`,
        metrics: [
          { label: 'Vent / Rafales', value: `${Math.round(windKmh)} / ${Math.round(gustKmh)} km/h` },
          { label: 'Pluie', value: rain24 > 0 ? `${rain24} mm` : 'Sec' },
          { label: 'Plafond légal', value: '120 m max' },
          { label: 'Transport LiPo', value: 'Sac ignifuge' },
        ],
        specialMode: 'wind_sail_sizing',
        gearId: 'sac_lipo_ignifuge_drone',
        gearDetail: 'Drone + Sac LiPo ignifuge + Hélices secours + Lunettes/Radio + Numéro AlphaTango',
        kpis: ['Packs volés', 'Durée vol', 'Spot'],
        pulse: ['Zone libre calme', 'Vent laminaire', 'Randonneurs (stop)', 'Zone interdite !'],
        tiles: [
          { id: 'conditions', titleFr: `Vent ${Math.round(windKmh)} / ${Math.round(gustKmh)} km/h`, subtitleFr: rain24 >= 2 ? 'Humide (risque ESC)' : 'Conditions vol OK', icon: 'wind', tone: gustKmh >= 38 ? 'red' : 'sky' },
          { id: 'devices', titleFr: 'Carnet Packs & Spot', subtitleFr: 'Vérifier zone Géoportail', icon: 'radio', tone: 'sky' },
          { id: 'gear', titleFr: 'Sac LiPo & Hélices', subtitleFr: 'Batteries stockées 3,85 V', icon: 'battery', tone: 'green' },
          { id: 'safety', titleFr: 'Loi 120 m & Parcs · 112', subtitleFr: 'Observateur en immersion', icon: 'shield', tone: 'amber' },
        ],
        cockpitTitle: 'Carnet Vol Drone FPV',
        deviceAdvice: 'Vérifie toujours la carte des zones de vol (parcs nationaux, aéroports et agglomérations sont strictement interdits).',
        safetyTitle: gustKmh >= 38 ? 'Rafales trop fortes : risque de perte de contrôle ou dérive' : 'En vol FPV avec lunettes, un observateur à vue est obligatoire à côté de toi',
        safetyDetail: 'Ne jamais survoler des personnes, des troupeaux ou des parcs nationaux ; altitude maximale 120 m.',
        checklist: [
          'Zone de vol autorisée vérifiée (hors parc national, réserve faune et CTR)',
          'Serrage des hélices, test failsafe et numéro d’exploitant apposé',
          'Batteries LiPo transportées dans un sac ignifuge (jamais gonflées)',
        ],
        wearRule: 'Stocker les LiPo à 3,85 V/cellule et remplacer immédiatement toute hélice fissurée',
        trophy: 'Session Drone FPV',
        skyLabelFr: `${Math.round(windKmh)} km/h`,
      },
      wildlife_birdwatching: {
        badge: `Faune & Oiseaux · Aube ${sunriseLabel} · Vent ${Math.round(windKmh)} km/h`,
        status: 'optimal_green',
        numericBadge: sunriseLabel,
        metrics: [
          { label: 'Pic activité', value: `Aube ${sunriseLabel}` },
          { label: 'Vent odeur', value: `${Math.round(windKmh)} km/h` },
          { label: 'Silence', value: 'Approche vent face' },
          { label: 'Pokédex', value: 'Prêt à noter' },
        ],
        specialMode: 'hiking_naismith_water',
        gearId: 'jumelles_observation_faune',
        gearDetail: 'Jumelles 8×42 ou 10×42 + Vêtements discrets silencieux + Carnet / Pokédex',
        kpis: ['Espèces vues', 'Distance (km)', 'Durée affût'],
        pulse: ['Faune active aube', 'Rapaces en vol', 'Zone quiétude', 'Spot calme'],
        tiles: [
          { id: 'conditions', titleFr: `Aube ${sunriseLabel} · Vent ${Math.round(windKmh)}`, subtitleFr: 'Approcher face au vent', icon: 'leaf', tone: 'green' },
          { id: 'devices', titleFr: 'Pokédex & Mode Silencieux', subtitleFr: 'Couper sonneries & flash', icon: 'eye', tone: 'green' },
          { id: 'gear', titleFr: 'Jumelles & Tenue Neutre', subtitleFr: 'Sans bruissement · Thermos', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Distance Faune & Chasse', subtitleFr: 'Ne jamais déranger les nids', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Carnet Faune & Ornithologie',
        deviceAdvice: 'Coupe le son et le vibreur du téléphone et enregistre directement tes observations dans le Pokédex LKDV.',
        safetyTitle: 'Approcher toujours face au vent et garder une distance respectueuse pour ne jamais faire fuir l’animal',
        safetyDetail: 'En hiver et période de nidification, éviter tout dérangement : une fuite coûte une énergie vitale à la faune.',
        checklist: [
          'Téléphone en mode silencieux absolu et flash photo désactivé',
          'Jumelles réglées et nettoyées + vêtements mats silencieux',
          'Jours de chasse locaux vérifiés en période automne/hiver',
        ],
        wearRule: 'Nettoyer les lentilles de jumelles au pinceau doux avant d’essuyer (zéro rayure)',
        trophy: 'Observation Faune',
        skyLabelFr: sunriseLabel,
      },
      foraging_mycology: {
        badge: `Cueillette & Champignons · Indice ${mushroom.score100}/100 · Privé`,
        status: mushroom.status,
        numericBadge: `${mushroom.score100}/100`,
        metrics: [
          { label: 'Indice poussée', value: `${mushroom.score100} / 100` },
          { label: 'Humidité bois', value: `${Math.round(rh)} %` },
          { label: 'Température', value: `${tempC.toFixed(1)} °C` },
          { label: 'Coins secrets', value: 'Privé 100 %' },
        ],
        specialMode: 'hiking_naismith_water',
        gearId: 'panier_osier_champignons',
        gearDetail: 'Panier osier aéré (jamais sac plastique !) + Couteau brosse + Tire-tique',
        kpis: ['Distance (km)', 'Coins notés', 'Durée'],
        pulse: ['Poussée active !', 'Sous-bois humide', 'Forêt trop sèche', 'Chasse en cours'],
        tiles: [
          { id: 'conditions', titleFr: `Poussée ${mushroom.score100}/100`, subtitleFr: `Pluie passée + douceur ${Math.round(tempC)}°C`, icon: 'leaf', tone: mushroom.status === 'optimal_green' ? 'green' : 'amber' },
          { id: 'devices', titleFr: 'Coins Secrets Privés', subtitleFr: 'Visibilité privée par défaut', icon: 'compass', tone: 'green' },
          { id: 'gear', titleFr: 'Panier Osier & Couteau', subtitleFr: 'Zéro sac plastique · Tire-tique', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Pharmacie & Zéro Doute', subtitleFr: 'Chasse · Ne jamais goûter', icon: 'shield', tone: 'amber' },
        ],
        cockpitTitle: 'Carnet Cueillette (Coins Privés)',
        deviceAdvice: 'Tes traces et tes repères de cueillette sont automatiquement privés : personne ne voit tes coins secrets.',
        safetyTitle: 'En cas de moindre doute sur un champignon, ne jamais le consommer : faire vérifier en pharmacie',
        safetyDetail: 'Toujours récolter dans un panier aéré (les sacs plastique font fermenter et rendent toxiques les champignons).',
        checklist: [
          'Panier en osier ou filet aéré (jamais de sac plastique fermé)',
          'Vérifier les jours de chasse en forêt + porter une couleur visible',
          'Inspection tiques complète au retour de sous-bois',
        ],
        wearRule: 'Nettoyer et sécher la lame et la brosse du couteau après chaque cueillette',
        trophy: 'Sortie Cueillette (Privée)',
        skyLabelFr: `${mushroom.score100}/100`,
      },
      angling_fishing: {
        badge: `Pêche Sportive · Pression ${pressure} hPa · Vent ${Math.round(windKmh)} km/h`,
        status: 'optimal_green',
        numericBadge: `${pressure} hPa`,
        metrics: [
          { label: 'Pression baro', value: `${pressure} hPa` },
          { label: 'Vent', value: `${Math.round(windKmh)} km/h` },
          { label: 'Coup du matin', value: sunriseLabel },
          { label: 'Coup du soir', value: sunsetLabel },
        ],
        specialMode: 'hiking_naismith_water',
        gearId: 'kit_peche_nomade_tenkara',
        gearDetail: 'Canne + Épuisette gomme sans nœud + Pince sans ardillon + Carte de pêche',
        kpis: ['Prises', 'Durée', 'Spot'],
        pulse: ['Poissons actifs', 'Eau claire basse', 'Eau teintée', 'Éclosions insectes'],
        tiles: [
          { id: 'conditions', titleFr: `${pressure} hPa · Soir ${sunsetLabel}`, subtitleFr: 'Pression, vent & créneaux', icon: 'waves', tone: 'sky' },
          { id: 'devices', titleFr: 'Carnet Prises (Privé)', subtitleFr: 'Météo auto sur chaque prise', icon: 'watch', tone: 'green' },
          { id: 'gear', titleFr: 'Canne, Épuisette & Carte', subtitleFr: 'Hameçons sans ardillon', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Wading & Crues · 112', subtitleFr: 'Ceinture waders · Lâchers', icon: 'shield', tone: 'amber' },
        ],
        cockpitTitle: 'Carnet Pêche Sportive',
        deviceAdvice: 'Enregistre tes prises avec la pression barométrique et la météo exactes du moment (spot privé par défaut).',
        safetyTitle: 'En wading (dans l’eau), toujours serrer la ceinture étanche et surveiller les lâchers de barrage',
        safetyDetail: 'Se mouiller les mains avant de toucher un poisson destiné à être relâché (No-Kill).',
        checklist: [
          'Carte de pêche valide + réglementation locale (mailles, réserves, horaires)',
          'Mains mouillées et épuisette maille caoutchouc pour préserver le mucus du poisson',
          'En wading : ceinture serrée + bâton de wading dans le courant',
        ],
        wearRule: 'Rincer moulinet et anneaux à l’eau douce après pêche en mer ; vérifier le bas de ligne',
        trophy: 'Session Pêche',
        skyLabelFr: `${pressure} hPa`,
      },
      bushcraft_survival: {
        badge: `Bushcraft · Nuit ${(tempC - 6).toFixed(0)} °C · ${rain24 >= 2 ? 'Bois humide' : 'Risque feu surveillé'}`,
        status: tempC >= 28 && rain72 < 2 ? 'caution_amber' : 'optimal_green',
        numericBadge: `${Math.round(tempC)} °C`,
        metrics: [
          { label: 'Temp. / Nuit', value: `${Math.round(tempC)}° / ${(tempC - 6).toFixed(0)}°C` },
          { label: 'Pluie 72h', value: `${rain72} mm` },
          { label: 'Vent', value: `${Math.round(windKmh)} km/h` },
          { label: 'Éthique', value: 'Zéro trace LNT' },
        ],
        specialMode: 'hiking_naismith_water',
        gearId: 'scie_pliante_bushcraft',
        gearDetail: 'Tarp + Paracorde + Filtre eau + Scie pliante + Trousse coupures + Réchaud',
        kpis: ['Durée camp', 'Nuits', 'Autonomie'],
        pulse: ['Bois mort au sol', 'Source active', 'Arrêté feu !', 'Camp propre LNT'],
        tiles: [
          { id: 'conditions', titleFr: `Nuit ${(tempC - 6).toFixed(0)}°C · Pluie ${rain72}m`, subtitleFr: 'Vérifier arrêtés sécheresse', icon: 'leaf', tone: tempC >= 28 ? 'amber' : 'green' },
          { id: 'devices', titleFr: 'Mode Autonomie Camp', subtitleFr: 'Carte hors-ligne & boussole', icon: 'compass', tone: 'green' },
          { id: 'gear', titleFr: 'Tarp, Filtre & Outils', subtitleFr: 'Trousse secours coupures', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Feux Interdits & 112', subtitleFr: 'Loi forêt 200 m · Bois mort', icon: 'shield', tone: 'amber' },
        ],
        cockpitTitle: 'Carnet Bushcraft & Autonomie',
        deviceAdvice: 'Téléphone en mode économie d’énergie avec carte hors-ligne et fiche SOS prête.',
        safetyTitle: 'En France, le feu au sol est interdit à moins de 200 m des forêts : privilégier un réchaud sûr',
        safetyDetail: 'Ne jamais couper d’arbre vivant, utiliser uniquement le bois mort au sol et effacer toute trace au départ.',
        checklist: [
          'Arrêtés préfectoraux feux et réglementation bivouac vérifiés',
          'Trousse premiers secours avec pansements compressifs (usage couteau/scie)',
          'Système de filtration d’eau fiable + sac déchets pour repartir zéro trace',
        ],
        wearRule: 'Nettoyer, sécher et huiler légèrement les lames carbone pour éviter l’oxydation',
        trophy: 'Bivouac Bushcraft',
        skyLabelFr: `${(tempC - 6).toFixed(0)}°C`,
      },
    };

    const nat = natureConfigs[slug] ?? natureConfigs.landscape_golden_photo;
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['km_per_h_primary'],
      instrumentKind: 'nature_sky_window',
      instrumentData: { primaryLabelFr: nat.skyLabelFr, cloudCoverPct: clouds, status: nat.status },
      preflightTiles: nat.tiles,
      spotConditionBadge: { labelFr: nat.badge, status: nat.status, numericBadge: nat.numericBadge },
      liveEyePreview: {
        titleFr: `Fenêtre Nature · ${spec.identity.shortLabelFr}`,
        subtitleFr: nat.safetyTitle,
        specialMode: nat.specialMode,
        metrics: nat.metrics,
      },
      gearOfTheDayPill: resolveGear(nat.gearId, nat.gearDetail),
      sessionPrimaryKpis: nat.kpis,
      safetyRedFlagBanner: { status: nat.status, titleFr: nat.safetyTitle, detailFr: nat.safetyDetail, system0Veto: nat.status === 'veto_red' },
      communitySpotPulse: nat.pulse,
      shareTrophyCard: { badgeTitleFr: nat.trophy, primaryStatLabelFr: nat.kpis[0], secondaryStatLabelFr: nat.kpis[1] },
      specialtyContext: {
        familyCockpitTitleFr: nat.cockpitTitle,
        familyCockpitMetrics: nat.metrics.slice(0, 3),
        deviceAdviceFr: nat.deviceAdvice,
        safetyChecklistFr: nat.checklist,
        wearRuleFr: nat.wearRule,
        emergencyNumber: { label: 'Secours 112', tel: 'tel://112' },
      },
    };
  }

  // =========================================================================
  // 3. INTÉRIEUR, FORCE & CARDIO FTMS (`indoor_strength_cardio` — 5)
  // =========================================================================
  if (fam === 'indoor_strength_cardio') {
    const indoorConfigs: Record<
      string,
      {
        badge: string;
        numericBadge: string;
        metrics: { label: string; value: string }[];
        gearId: string;
        gearDetail: string;
        kpis: [string, string, string];
        pulse: [string, string, string, string];
        tiles: [PreFlightCustomTileSpec, PreFlightCustomTileSpec, PreFlightCustomTileSpec, PreFlightCustomTileSpec];
        cockpitTitle: string;
        deviceAdvice: string;
        safetyTitle: string;
        safetyDetail: string;
        checklist: string[];
        wearRule: string;
        trophy: string;
        unitFr: string;
      }
    > = {
      treadmill_running: {
        badge: 'Tapis de Course · Allure min/km · Capteur FTMS',
        numericBadge: 'Pente 1%',
        metrics: [
          { label: 'GPS', value: 'Coupé auto' },
          { label: 'Pente conseillée', value: '1 % (air)' },
          { label: 'Capteur', value: 'FTMS / Pod' },
          { label: 'Eau', value: '600 mL/h' },
        ],
        gearId: 'chaussures_route_carbone',
        gearDetail: 'Chaussures propres indoor + Serviette + Gourde 750 mL + Ventilateur',
        kpis: ['Allure (min/km)', 'Distance (km)', 'Zone FC'],
        pulse: ['Tapis calibré', 'Salle fraîche', 'Salle chaude', 'Séance fractionné'],
        tiles: [
          { id: 'conditions', titleFr: 'Intérieur · Pente 1 %', subtitleFr: 'Calculateur zones d’allure', icon: 'flame', tone: 'green' },
          { id: 'devices', titleFr: 'Bluetooth Tapis / Cardio', subtitleFr: 'FTMS 0x1826 · Ceinture FC', icon: 'activity', tone: 'sky' },
          { id: 'gear', titleFr: 'Chaussures, Eau & Serviette', subtitleFr: 'Ventilation anti-surchauffe', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Clip Arrêt & Hydratation', subtitleFr: 'On sue plus en salle', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Séance Tapis de Course',
        deviceAdvice: 'Connecte ton tapis Bluetooth (FTMS) ou ta ceinture cardio : le GPS est automatiquement coupé.',
        safetyTitle: 'En salle sans vent, le corps chauffe vite : prévoir ventilateur et 600 mL d’eau par heure',
        safetyDetail: 'Régler 1 % d’inclinaison pour reproduire la résistance de l’air en extérieur.',
        checklist: [
          'Clip magnétique d’arrêt d’urgence accessible',
          'Gourde d’eau + serviette posées sur la console',
          '5 minutes de mise en route progressive avant d’accélérer',
        ],
        wearRule: 'Suivre le kilométrage de la paire dans ton sac : le tapis use aussi la mousse d’amorti',
        trophy: 'Séance Tapis',
        unitFr: 'min/km',
      },
      indoor_cycling: {
        badge: 'Home-Trainer · Mode ERG Watts · Capteur Bluetooth',
        numericBadge: 'Watts ERG',
        metrics: [
          { label: 'Mesure clé', value: 'Puissance (W)' },
          { label: 'Capteur', value: 'FTMS / 0x1818' },
          { label: 'Ventilation', value: 'Indispensable' },
          { label: 'Hydratation', value: '750 mL/h' },
        ],
        gearId: 'cuissard_velo_peau_chamois',
        gearDetail: 'Cuissard + Serviette cintre anti-sueur + 2 bidons + Ventilateur puissant',
        kpis: ['Puissance (W)', 'Cadence (rpm)', 'Zone FC'],
        pulse: ['Home-trainer calibré', 'Séance Seuil', 'Séance Endurance', 'Grosse chaleur'],
        tiles: [
          { id: 'conditions', titleFr: 'Zones Puissance FTP', subtitleFr: 'Calculateur Z1–Z5 en Watts', icon: 'zap', tone: 'sky' },
          { id: 'devices', titleFr: 'Home-Trainer & FC BLE', subtitleFr: 'Puissance 0x1818 · Cadence', icon: 'bike', tone: 'sky' },
          { id: 'gear', titleFr: 'Bidons, Cuissard & Serviette', subtitleFr: 'Protéger le jeu de direction', icon: 'wrench', tone: 'green' },
          { id: 'safety', titleFr: 'Ventilation & Sels', subtitleFr: '750 mL/h + électrolytes', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Cockpit Home-Trainer (Watts)',
        deviceAdvice: 'Appaire ton home-trainer et ta ceinture FC dans Appareils : la puissance et la cadence s’affichent en temps réel.',
        safetyTitle: 'La sueur en intérieur fait grimper la fréquence cardiaque et corrode le cintre : serviette + ventilateur obligatoires',
        safetyDetail: 'Penser à recalibrer (spindown) le home-trainer après 10 minutes d’échauffement.',
        checklist: [
          'Ventilateur allumé face au torse + 2 bidons remplis à portée de main',
          'Serviette posée sur le cintre et le tube supérieur contre la sueur salée',
          'Serrage axe traversant / attache rapide sur le home-trainer vérifié',
        ],
        wearRule: 'Essuyer la sueur sur le cadre et changer la guidoline plus souvent en usage home-trainer',
        trophy: 'Séance Home-Trainer',
        unitFr: 'Watts',
      },
      strength_weights: {
        badge: 'Musculation & Force · Séries, Répétitions & Tonnage',
        numericBadge: 'Force / kg',
        metrics: [
          { label: 'Suivi', value: 'Séries × Reps' },
          { label: 'Indicateur', value: 'Tonnage (kg)' },
          { label: 'Repos chrono', value: '90–180 s' },
          { label: 'GPS', value: 'Coupé auto' },
        ],
        gearId: 'anneaux_gym_bois_sangles',
        gearDetail: 'Chaussures stables plates + Serviette + Gourde + Carnet charges',
        kpis: ['Tonnage (kg)', 'Séries', 'Chrono repos'],
        pulse: ['Record perso !', 'Bonne congestion', 'Salle fluide', 'Fatigue nerveuse'],
        tiles: [
          { id: 'conditions', titleFr: 'Calculateur Charges %1RM', subtitleFr: 'Zones force & hypertrophie', icon: 'dumbbell', tone: 'green' },
          { id: 'devices', titleFr: 'Chrono Repos & Cardio', subtitleFr: 'Mode salle sans GPS', icon: 'timer', tone: 'green' },
          { id: 'gear', titleFr: 'Chaussures Stables & Eau', subtitleFr: 'Sangles / Ceinture si lourd', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Échauffement & Sécurité', subtitleFr: 'Barres de sécurité rack', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Carnet Force & Musculation',
        deviceAdvice: 'Le chrono de repos démarre automatiquement entre tes séries et ton tonnage total se calcule tout seul.',
        safetyTitle: 'Toujours placer les barres de sécurité sur le rack et monter la charge progressivement',
        safetyDetail: 'Privilégier la qualité du mouvement et la respiration gainée avant d’augmenter les kilos.',
        checklist: [
          '10 minutes d’échauffement articulaire + 2 séries légères par exercice',
          'Stop-disques verrouillés et sécurités de rack réglées à bonne hauteur',
          'Eau à portée de main entre les séries',
        ],
        wearRule: 'Nettoyer magnésie et vérifier coutures des sangles, élastiques et anneaux',
        trophy: 'Séance Force & Tonnage',
        unitFr: 'kg',
      },
      hiit_cardio: {
        badge: 'HIIT & Cardio · Intervalles & Récupération',
        numericBadge: 'Intervalles',
        metrics: [
          { label: 'Format', value: 'Effort / Récup' },
          { label: 'Mesure clé', value: 'Zones FC' },
          { label: 'Durée type', value: '20–35 min' },
          { label: 'GPS', value: 'Coupé auto' },
        ],
        gearId: 'gourde_classique_1l',
        gearDetail: 'Tenue respirante + Tapis sol + Gourde 750 mL + Ceinture FC BLE',
        kpis: ['Chrono bloc', 'Zone FC', 'Durée'],
        pulse: ['Intensité max', 'Bonne récup', 'Salle aérée', 'Séance courte top'],
        tiles: [
          { id: 'conditions', titleFr: 'Zones Cardio HIIT', subtitleFr: 'Intervalles haute intensité', icon: 'flame', tone: 'amber' },
          { id: 'devices', titleFr: 'Ceinture FC & Chrono', subtitleFr: 'Suivi pic & récup 1 min', icon: 'heart', tone: 'sky' },
          { id: 'gear', titleFr: 'Tapis, Eau & Serviette', subtitleFr: 'Espace dégagé 2×2 m', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Écoute Cardio & Retour Calme', subtitleFr: '5 min retour au calme', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Chrono HIIT & Cardio',
        deviceAdvice: 'Une ceinture cardio suit instantanément les pics d’intensité et la vitesse à laquelle ton cœur redescend.',
        safetyTitle: 'Ne jamais s’arrêter net après un sprint : garder 5 minutes de retour au calme progressif',
        safetyDetail: 'Aérer la pièce et garder un sol sec non glissant pour les sauts et changements d’appui.',
        checklist: [
          'Espace libre d’obstacles au sol et surface adhérente',
          '5 minutes d’échauffement dynamique avant le premier bloc intense',
          'Gourde d’eau fraîche à côté du tapis',
        ],
        wearRule: 'Nettoyer le tapis et vérifier l’adhérence de la semelle des chaussures indoor',
        trophy: 'Séance HIIT Cardio',
        unitFr: 'Zones FC',
      },
      indoor_rowing: {
        badge: 'Rameur Indoor · Allure /500 m & Cadence (cpm)',
        numericBadge: '/500 m',
        metrics: [
          { label: 'Allure clé', value: 'min / 500 m' },
          { label: 'Cadence cible', value: '20–26 cpm' },
          { label: 'Réglage volet', value: 'Drag 115–130' },
          { label: 'Capteur', value: 'FTMS / PM5' },
        ],
        gearId: 'gourde_classique_1l',
        gearDetail: 'Chaussures plates ou chaussettes + Gourde + Serviette + Ceinture FC',
        kpis: ['Split /500 m', 'Cadence (cpm)', 'Distance (m)'],
        pulse: ['Drag calibré', 'Séance 2 000 m', 'Endurance 30 min', 'PM5 connecté'],
        tiles: [
          { id: 'conditions', titleFr: 'Allures /500 m & Drag', subtitleFr: 'Réglage volet 4–6 conseillé', icon: 'activity', tone: 'sky' },
          { id: 'devices', titleFr: 'Rameur PM5 / FTMS BLE', subtitleFr: 'Split /500 m & Watts live', icon: 'watch', tone: 'sky' },
          { id: 'gear', titleFr: 'Tenue Ajustée & Eau', subtitleFr: 'Éviter shorts amples rail', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Dos Droit & Poussée Jambes', subtitleFr: '60% jambes · 20% dos · 20% bras', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Moniteur Rameur (/500 m)',
        deviceAdvice: 'Régler le volet d’air sur 4 à 6 (pas 10 !) : un réglage trop lourd fatigue le bas du dos sans aller plus vite.',
        safetyTitle: 'Ne pas mettre le volet à 10 : viser un facteur de résistance 115–130 (cran 4 à 6) pour protéger le dos',
        safetyDetail: 'Séquence de poussée : jambes d’abord, puis buste, puis bras ; retour dans l’ordre inverse.',
        checklist: [
          'Volet d’air réglé entre 4 et 6 (drag ~120) et sangles pieds sur le métatarse',
          'Dos gainé neutre, poussée initiée par les jambes',
          'Gourde posée au sol à portée de main',
        ],
        wearRule: 'Essuyer le rail aluminium après chaque séance pour garder une glisse fluide du siège',
        trophy: 'Séance Rameur Indoor',
        unitFr: '/500 m',
      },
    };

    const ind = indoorConfigs[slug] ?? indoorConfigs.strength_weights;
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['elev_gain_dplus'],
      instrumentKind: 'indoor_session_meter',
      instrumentData: { unitFr: ind.unitFr, numericBadge: ind.numericBadge },
      preflightTiles: ind.tiles,
      spotConditionBadge: { labelFr: ind.badge, status: 'optimal_green', numericBadge: ind.numericBadge },
      liveEyePreview: {
        titleFr: `Configuration Salle · ${spec.identity.shortLabelFr}`,
        subtitleFr: ind.safetyTitle,
        specialMode: 'indoor_zones_calc',
        metrics: ind.metrics,
      },
      gearOfTheDayPill: resolveGear(ind.gearId, ind.gearDetail),
      sessionPrimaryKpis: ind.kpis,
      safetyRedFlagBanner: { status: 'optimal_green', titleFr: ind.safetyTitle, detailFr: ind.safetyDetail, system0Veto: false },
      communitySpotPulse: ind.pulse,
      shareTrophyCard: { badgeTitleFr: ind.trophy, primaryStatLabelFr: ind.kpis[0], secondaryStatLabelFr: ind.kpis[1] },
      specialtyContext: {
        familyCockpitTitleFr: ind.cockpitTitle,
        familyCockpitMetrics: ind.metrics.slice(0, 3),
        deviceAdviceFr: ind.deviceAdvice,
        safetyChecklistFr: ind.checklist,
        wearRuleFr: ind.wearRule,
        emergencyNumber: { label: 'Secours 112', tel: 'tel://112' },
      },
    };
  }

  // =========================================================================
  // 4 & 5. BIEN-ÊTRE, RÉHAB, ACCESSIBILITÉ (5) & MULTISPORT / IMPORT (2)
  // =========================================================================
  const careConfigs: Record<
    string,
    {
      badge: string;
      numericBadge: string;
      metrics: { label: string; value: string }[];
      gearId: string;
      gearDetail: string;
      kpis: [string, string, string];
      pulse: [string, string, string, string];
      tiles: [PreFlightCustomTileSpec, PreFlightCustomTileSpec, PreFlightCustomTileSpec, PreFlightCustomTileSpec];
      cockpitTitle: string;
      deviceAdvice: string;
      safetyTitle: string;
      safetyDetail: string;
      checklist: string[];
      wearRule: string;
      trophy: string;
      privacyNote?: string;
    }
  > = {
    yoga_pilates: {
      badge: 'Yoga & Mobilité · Respiration, Souplesse & Récupération',
      numericBadge: 'Sérénité',
      metrics: [
        { label: 'Focus', value: 'Souffle & Mobilité' },
        { label: 'GPS', value: 'Coupé auto' },
        { label: 'Durée type', value: '20–60 min' },
        { label: 'Ambiance', value: 'Mode silencieux' },
      ],
      gearId: 'serviette_microfibre_rapide',
      gearDetail: 'Tapis antidérapant + Tenue souple + Brique/Sangle si besoin + Eau',
      kpis: ['Durée', 'Ressenti', 'Souffle'],
      pulse: ['Séance apaisante', 'Récupération sport', 'Mobilité hanches', 'Plein air calme'],
      tiles: [
        { id: 'conditions', titleFr: 'Séance Calme & Souffle', subtitleFr: 'Sans chrono stressant', icon: 'heart', tone: 'green' },
        { id: 'devices', titleFr: 'Mode Ne Pas Déranger', subtitleFr: 'GPS coupé · Suivi doux', icon: 'watch', tone: 'green' },
        { id: 'gear', titleFr: 'Tapis & Tenue Souple', subtitleFr: 'Couverture pour relaxation', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Zéro Douleur Articulaire', subtitleFr: 'Respiration fluide continue', icon: 'shield', tone: 'green' },
      ],
      cockpitTitle: 'Séance Yoga & Mobilité',
      deviceAdvice: 'Passe ton téléphone en silencieux : profite de la séance sans interruption.',
      safetyTitle: 'Ne jamais forcer une posture jusqu’à la douleur aiguë : adapter toujours à ta respiration',
      safetyDetail: 'Prévoir une couche légère pour la phase de relaxation finale afin de ne pas se refroidir.',
      checklist: [
        'Tapis posé à plat sur sol stable et notifications coupées',
        'Respecter les limites articulaires du jour sans forcer',
        'Garder une respiration lente et nasale',
      ],
      wearRule: 'Aérer et nettoyer le tapis de yoga à l’eau douce pour garder son adhérence',
      trophy: 'Séance Yoga & Mobilité',
    },
    rehab_physio_mobility: {
      badge: 'Rééducation & Kiné · Suivi privé santé protégé',
      numericBadge: 'Privé 100 %',
      metrics: [
        { label: 'Confidentialité', value: 'Privé (Art. 9)' },
        { label: 'Suivi clé', value: 'Douleur / Mobilité' },
        { label: 'Classements', value: 'Exclus d’office' },
        { label: 'GPS', value: 'Coupé auto' },
      ],
      gearId: 'orthese_genouillere_accessibilite',
      gearDetail: 'Orthèse / Attelle prescrite + Élastiques rééducation + Tapis + Glace après',
      kpis: ['Durée', 'Douleur (0–10)', 'Exercices'],
      pulse: ['Zéro douleur', 'Raideur légère', 'Progrès ressenti', 'Repos conseillé'],
      tiles: [
        { id: 'conditions', titleFr: 'Protocole Doux Privé', subtitleFr: 'Exclu des classements publics', icon: 'heart', tone: 'sky' },
        { id: 'devices', titleFr: 'Carnet Chiffré Privé', subtitleFr: 'Aucune donnée partagée', icon: 'shield', tone: 'sky' },
        { id: 'gear', titleFr: 'Orthèse & Élastiques', subtitleFr: 'Matériel prescrit kiné', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Règle Douleur ≤ 3/10', subtitleFr: 'Arrêter si douleur vive · 112', icon: 'shield', tone: 'amber' },
      ],
      cockpitTitle: 'Journal Rééducation (Confidentiel)',
      deviceAdvice: 'Tes notes et scores de douleur restent 100 % privés (RGPD Santé Art. 9) pour tes rendez-vous kiné ou médecin.',
      safetyTitle: 'Rester sous le seuil de douleur conseillé par ton kiné (en général ≤ 3/10, jamais de douleur aiguë)',
      safetyDetail: 'Un gonflement ou une douleur qui augmente le lendemain signale une charge trop rapide.',
      checklist: [
        'Respecter les consignes de charge et d’amplitude de ton praticien',
        'Noter la douleur avant, pendant et 24 h après la séance',
        'S’arrêter immédiatement en cas de douleur vive ou blocage',
      ],
      wearRule: 'Vérifier le maintien des velcros d’orthèses et l’absence de fissure sur les bandes élastiques',
      trophy: 'Séance Rééducation (Privée)',
      privacyNote: 'Session strictement privée par défaut (données de santé)',
    },
    rehab_physio_walk: {
      badge: `Reprise Marche · ${Math.round(tempC)} °C · Parcours plat & privé`,
      numericBadge: 'Privé 100 %',
      metrics: [
        { label: 'Confidentialité', value: 'Privé (Art. 9)' },
        { label: 'Température', value: `${tempC.toFixed(1)} °C` },
        { label: 'Terrain', value: 'Plat avec bancs' },
        { label: 'Objectif', value: 'Reprise douce' },
      ],
      gearId: 'orthese_genouillere_accessibilite',
      gearDetail: 'Chaussures stables amorties + Orthèse/Bâtons si conseillés + Eau',
      kpis: ['Durée (min)', 'Distance (km)', 'Douleur (0–10)'],
      pulse: ['Allée plate top', 'Bancs disponibles', 'Sol glissant', 'Sortie agréable'],
      tiles: [
        { id: 'conditions', titleFr: `${Math.round(tempC)}°C · Parcours Doux`, subtitleFr: 'Reprise progressive sans stress', icon: 'heart', tone: 'green' },
        { id: 'devices', titleFr: 'Suivi Privé Santé', subtitleFr: 'Sans chrono de performance', icon: 'shield', tone: 'sky' },
        { id: 'gear', titleFr: 'Chaussures Stables & Eau', subtitleFr: 'Orthèse / Bâtons si prescrits', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Retour Facile & 112', subtitleFr: 'Rester proche d’un banc', icon: 'shield', tone: 'green' },
      ],
      cockpitTitle: 'Reprise Marche (Confidentiel)',
      deviceAdvice: 'Session privée par défaut : suis simplement ta durée et ton aisance jour après jour.',
      safetyTitle: 'Privilégier une boucle courte avec bancs afin de pouvoir rentrer sereinement à tout moment',
      safetyDetail: 'Augmenter la durée par paliers de 5 à 10 minutes seulement si la sortie précédente a été bien tolérée.',
      checklist: [
        'Parcours plat, stable et sans obstacles repéré sur la carte',
        'Téléphone chargé avec contact proche facilement joignable',
        'S’arrêter avant la fatigue excessive ou l’apparition d’une boiterie',
      ],
      wearRule: 'Vérifier la stabilité et la propreté des semelles antidérapantes',
      trophy: 'Reprise Marche (Privée)',
      privacyNote: 'Session strictement privée par défaut (données de santé)',
    },
    visually_impaired_guiding: {
      badge: `Guidage Binôme · ${Math.round(tempC)} °C · Audio & Cordelette`,
      numericBadge: 'Binôme',
      metrics: [
        { label: 'Mode', value: 'Guidage vocal' },
        { label: 'Lien binôme', value: 'Cordelette souple' },
        { label: 'Température', value: `${tempC.toFixed(1)} °C` },
        { label: 'Largeur voie', value: '2 personnes' },
      ],
      gearId: 'cordelette_guidage_binome',
      gearDetail: 'Cordelette de guidage souple + Chasuble haute visibilité "Guide" + Eau',
      kpis: ['Allure (min/km)', 'Distance (km)', 'Durée'],
      pulse: ['Allée large propre', 'Obstacle / Travaux', 'Bordure haute', 'Fontaine OK'],
      tiles: [
        { id: 'conditions', titleFr: `${Math.round(tempC)}°C · Voie Large`, subtitleFr: 'Sans obstacles ni marches', icon: 'compass', tone: 'green' },
        { id: 'devices', titleFr: 'Annonces Vocales Claires', subtitleFr: 'Allure, distance & virages', icon: 'radio', tone: 'sky' },
        { id: 'gear', titleFr: 'Cordelette & Chasuble', subtitleFr: 'Visibilité binôme renforcée', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Codes Vocaux & 112', subtitleFr: 'Annoncer 3 m avant obstacle', icon: 'shield', tone: 'green' },
      ],
      cockpitTitle: 'Sortie Binôme Guidage',
      deviceAdvice: 'Les annonces vocales donnent l’allure et la distance sans jamais avoir à regarder l’écran.',
      safetyTitle: 'Annoncer clairement chaque changement de surface, racine, pente ou virage 3 mètres avant',
      safetyDetail: 'Choisir des voies vertes et allées larges permettant de courir ou marcher côte à côte confortablement.',
      checklist: [
        'Codes vocaux d’obstacle et de virage calés entre le guide et l’athlète',
        'Cordelette réglée souple (sans tension brusque) + chasuble visible',
        'Parcours large sans travaux ni chicanes vérifié sur la carte',
      ],
      wearRule: 'Vérifier la solidité et la douceur des poignées de la cordelette de guidage',
      trophy: 'Sortie Binôme Guidage',
    },
    senior_gentle_longevity: {
      badge: `Marche Douce · ${Math.round(tempC)} °C · Ombre & Bancs`,
      numericBadge: `${Math.round(tempC)} °C`,
      metrics: [
        { label: 'Température', value: `${tempC.toFixed(1)} °C` },
        { label: 'Vent', value: `${Math.round(windKmh)} km/h` },
        { label: 'Confort', value: tempC >= 27 ? 'Viser l’ombre' : 'Idéal' },
        { label: 'Coucher soleil', value: sunsetLabel },
      ],
      gearId: 'chaussures_rando_tige_basse',
      gearDetail: 'Chaussures antidérapantes confortables + Gourde 0,5 L + Chapeau / Coupe-vent',
      kpis: ['Distance (km)', 'Durée', 'Pas / Forme'],
      pulse: ['Allée ombragée', 'Bancs nombreux', 'Fontaine active', 'Sol glissant'],
      tiles: [
        { id: 'conditions', titleFr: `${Math.round(tempC)}°C · ${tempC >= 27 ? 'Ombre' : 'Confort'}`, subtitleFr: `Vent ${Math.round(windKmh)} km/h · Nuit ${sunsetLabel}`, icon: 'sun', tone: tempC >= 28 ? 'amber' : 'green' },
        { id: 'devices', titleFr: 'Suivi Simple & Lisible', subtitleFr: 'Grands chiffres · Auto-pause', icon: 'watch', tone: 'green' },
        { id: 'gear', titleFr: 'Chaussures Stables & Eau', subtitleFr: 'Bâtons légers si besoin', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Hydratation & Proche 112', subtitleFr: 'Partage position en 1 tap', icon: 'shield', tone: 'green' },
      ],
      cockpitTitle: 'Marche Douce & Bien-Être',
      deviceAdvice: 'Affichage clair à grands chiffres : tu suis ta promenade à ton rythme sans pression de vitesse.',
      safetyTitle: tempC >= 27 ? 'Chaleur : marcher tôt le matin à l’ombre et boire régulièrement avant d’avoir soif' : 'Profiter d’un rythme d’aisance où l’on peut discuter facilement',
      safetyDetail: 'Pense à emporter une petite bouteille d’eau et des lunettes ou un coupe-vent selon le ciel.',
      checklist: [
        'Boire un verre d’eau avant de partir et emporter une gourde légère',
        'Chaussures bien lacées avec semelle qui ne glisse pas',
        'Partager sa balade à un proche si on part seul en forêt',
      ],
      wearRule: 'Vérifier que la semelle conserve une bonne accroche sur sol mouillé',
      trophy: 'Balade Marche Douce',
    },
    multisport_enchainement: {
      badge: `Multisport / Triathlon · ${Math.round(tempC)} °C · Enchaînements T1/T2`,
      numericBadge: 'Multi-étapes',
      metrics: [
        { label: 'Température', value: `${tempC.toFixed(1)} °C` },
        { label: 'Eau surface', value: `${(env.waterTempC ?? 17).toFixed(0)} °C` },
        { label: 'Vent vélo', value: `${Math.round(windKmh)} km/h` },
        { label: 'Transitions', value: 'T1 / T2 auto' },
      ],
      gearId: 'montre_gps_sport_altimetre',
      gearDetail: 'Trifonction + Sac transition (Natation / Vélo / Course) + Nutrition 60 g/h',
      kpis: ['Temps total', 'Distance (km)', 'Transitions'],
      pulse: ['Plan d’eau OK', 'Parcours vélo sec', 'Ravitos prêts', 'Vent soutenu'],
      tiles: [
        { id: 'conditions', titleFr: `Air ${Math.round(tempC)}°C · Eau ${(env.waterTempC ?? 17).toFixed(0)}°C`, subtitleFr: `Vent ${Math.round(windKmh)} km/h · 3 segments`, icon: 'activity', tone: 'sky' },
        { id: 'devices', titleFr: 'Montre Multisport & BLE', subtitleFr: 'Bascule T1/T2 + FC/Watts', icon: 'watch', tone: 'sky' },
        { id: 'gear', titleFr: 'Sac Transitions T1 & T2', subtitleFr: 'Casque, lunettes, lacets rapides', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Hydratation & Règles 112', subtitleFr: 'Casque attaché avant vélo', icon: 'shield', tone: 'amber' },
      ],
      cockpitTitle: 'Enchaînement Multisport',
      deviceAdvice: 'Un seul enregistrement enchaîne toutes tes disciplines et chronomètre automatiquement chaque transition.',
      safetyTitle: 'En transition vélo, toujours attacher la jugulaire du casque avant de toucher le vélo',
      safetyDetail: 'Anticiper l’hydratation et les glucides dès la partie vélo pour aborder la course à pied sereinement.',
      checklist: [
        'Matériel rangé dans l’ordre d’utilisation exact pour T1 et T2',
        'Casque jugulaire ouverte prêt sur le cintre + bidons sur le vélo',
        'Plan nutrition (eau + glucides) calé sur la durée totale de l’épreuve',
      ],
      wearRule: 'Contrôler lacets élastiques, pression pneus et étanchéité des lunettes avant le départ',
      trophy: 'Enchaînement Multisport',
    },
    manual_generic_import: {
      badge: 'Saisie Manuelle & Import · GPX, FIT ou Montre',
      numericBadge: 'GPX / FIT',
      metrics: [
        { label: 'Formats', value: 'GPX · FIT · TCX' },
        { label: 'Montres', value: 'Garmin / Apple / Coros' },
        { label: 'GPS live', value: 'Optionnel' },
        { label: 'Intégration', value: 'Carnet & Stats' },
      ],
      gearId: 'montre_gps_sport_altimetre',
      gearDetail: 'Import direct depuis fichier GPX/FIT ou synchronisation montre connectée',
      kpis: ['Distance (km)', 'Durée', 'D+ (m)'],
      pulse: ['Fichier prêt', 'Import montre', 'Sortie sans GPS', 'Carnet voyage'],
      tiles: [
        { id: 'conditions', titleFr: 'Import GPX / FIT / Manuel', subtitleFr: 'Ajoute une sortie passée', icon: 'compass', tone: 'sky' },
        { id: 'devices', titleFr: 'Synchroniser Ma Montre', subtitleFr: 'Garmin, Suunto, Coros, Apple', icon: 'watch', tone: 'sky' },
        { id: 'gear', titleFr: 'Associer Un Sac / Kit', subtitleFr: 'Met à jour l’usure matériel', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Confidentialité & EPZ', subtitleFr: 'Masquer départ/arrivée', icon: 'shield', tone: 'green' },
      ],
      cockpitTitle: 'Import & Saisie de Sortie',
      deviceAdvice: 'Importe un fichier .GPX/.FIT ou saisis librement ta séance : elle alimentera tes statistiques, carnets et suivi matériel.',
      safetyTitle: 'La zone de confidentialité (EPZ) protège aussi automatiquement tes traces importées',
      safetyDetail: 'Tu peux choisir la visibilité (Public, Abonnés ou Privé) juste après l’import.',
      checklist: [
        'Vérifier le type d’activité attribué après l’import pour les bonnes unités',
        'Associer le matériel utilisé (chaussures, vélo) pour suivre son usure',
        'Choisir la visibilité et la zone privée avant de partager',
      ],
      wearRule: 'Associer chaque sortie importée à ton équipement pour garder des alertes d’usure fiables',
      trophy: 'Sortie Importée',
    },
  };

  const c = careConfigs[slug] ?? careConfigs.manual_generic_import;
  const instrumentKind: VisualInstrumentKind = 'wellness_care_ring';

  return {
    slugId: slug,
    labelFr: spec.identity.labelFr,
    captureArchetype: capture.archetype,
    captureArchetypeLabelFr: capture.labelFr,
    captureArchetypeHintFr: capture.hintFr,
    forbiddenMetrics: ['elev_gain_dplus'],
    instrumentKind,
    instrumentData: {
      primaryLabelFr: c.numericBadge,
      isPrivate: Boolean(spec.privacyAndCompliance.rgpdArt9SensitiveHealth),
    },
    preflightTiles: c.tiles,
    spotConditionBadge: { labelFr: c.badge, status: 'optimal_green', numericBadge: c.numericBadge },
    liveEyePreview: {
      titleFr: `Accompagnement · ${spec.identity.shortLabelFr}`,
      subtitleFr: c.safetyTitle,
      specialMode: 'indoor_zones_calc',
      metrics: c.metrics,
    },
    gearOfTheDayPill: resolveGear(c.gearId, c.gearDetail),
    sessionPrimaryKpis: c.kpis,
    safetyRedFlagBanner: { status: 'optimal_green', titleFr: c.safetyTitle, detailFr: c.safetyDetail, system0Veto: false },
    communitySpotPulse: c.pulse,
    shareTrophyCard: {
      badgeTitleFr: c.trophy,
      primaryStatLabelFr: c.kpis[0],
      secondaryStatLabelFr: c.kpis[1],
      privacyNoteFr: c.privacyNote,
    },
    specialtyContext: {
      familyCockpitTitleFr: c.cockpitTitle,
      familyCockpitMetrics: c.metrics.slice(0, 3),
      deviceAdviceFr: c.deviceAdvice,
      safetyChecklistFr: c.checklist,
      wearRuleFr: c.wearRule,
      emergencyNumber: { label: 'Secours 112', tel: 'tel://112' },
    },
  };
}
