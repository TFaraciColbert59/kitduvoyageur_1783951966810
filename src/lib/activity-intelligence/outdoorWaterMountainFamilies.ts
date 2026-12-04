import type { ActivityProfileSpec } from '@/features/explorer-v2/specs/activityProfileSpec.types';
import { getGearItemById } from '@/lib/materiel/taxonomy';
import {
  computeScubaNitroxAndNoFly,
  computeSurfEnergyAndStars,
  computeWindFoilKiteSizing,
  evaluateAvalancheAndRadiativeRefreeze,
  evaluateCanineHeatSafety,
  evaluateColdWaterImmersion,
  evaluateRockDryingReadiness,
  type SafetySignalStatus,
} from './formulas';
import type {
  ActivityEnvironmentSnapshot,
  CaptureArchetype,
  PolymorphicActivityBriefing,
  PreFlightCustomTileSpec,
} from './polymorphicSlots';

function resolveGear(itemId: string, fallbackDetailFr: string) {
  const item = getGearItemById(itemId);
  return {
    taxonomyItemId: itemId,
    labelFr: item?.name ?? itemId,
    detailFr: fallbackDetailFr,
  };
}

export interface FamilyResolverContext {
  slug: string;
  spec: ActivityProfileSpec;
  env: ActivityEnvironmentSnapshot;
  capture: { archetype: CaptureArchetype; labelFr: string; hintFr: string };
}

/**
 * Résolveur complet pour 4 familles plein air, montagne et eau (39 disciplines) :
 * - Randonnée, Trek & Pèlerinage (`hiking_trekking` — 8)
 * - Alpinisme, Escalade, Canyon & Spéléo (`alpinism_vertical` — 8)
 * - Natation, Plongée & Rivière (`swimming_aquatic` — 8)
 * - Surf, Vent, Glisse, Voile & Vol Libre (`nautical_wind_glide` — 15)
 *
 * Langage clair, humain et intuitif pour les débutants ; données mesurées précises pour les experts.
 */
export function resolveOutdoorWaterMountainBriefing(
  ctx: FamilyResolverContext,
): PolymorphicActivityBriefing | null {
  const { slug, spec, env, capture } = ctx;
  const fam = spec.identity.familyId;

  if (
    fam !== 'hiking_trekking' &&
    fam !== 'alpinism_vertical' &&
    fam !== 'swimming_aquatic' &&
    fam !== 'nautical_wind_glide'
  ) {
    return null;
  }

  const tempC = env.tempC ?? 15;
  const rh = env.humidityPct ?? 58;
  const windKmh = env.windKmh ?? 12;
  const gustKmh = env.windGustKmh ?? Math.round(windKmh * 1.35);
  const rain24 = env.precipLast24hMm ?? 0;
  const rain72 = env.precipLast72hMm ?? rain24;
  const clouds = env.cloudCoverPct ?? 30;
  const waterC = env.waterTempC ?? 16;
  const elevationM = env.elevationM;
  const sunsetLabel = env.sunsetHm ?? '20:45';
  const sunriseLabel = env.sunriseHm ?? '06:30';
  const windKnots = Math.max(2, Math.round(windKmh / 1.852));
  const gustKnots = Math.max(windKnots, Math.round(gustKmh / 1.852));
  const discharge = env.riverDischargeM3s ?? 12;

  // =========================================================================
  // 1. RANDONNÉE, TREK & PÈLERINAGE (`hiking_trekking` — 8 disciplines)
  // =========================================================================
  if (fam === 'hiking_trekking') {
    const waterLiters = Number(Math.max(1.0, Math.min(3.5, 1.2 + Math.max(0, tempC - 12) * 0.08)).toFixed(1));
    const groundState = rain72 >= 16 ? 'Sentiers boueux' : rain24 >= 3 ? 'Sol humide' : 'Sentiers secs';
    const heatStatus: SafetySignalStatus = tempC >= 32 ? 'veto_red' : tempC >= 26 || gustKmh >= 45 ? 'caution_amber' : 'optimal_green';

    if (slug === 'cani_rando') {
      const canine = evaluateCanineHeatSafety({
        tempC,
        humidityPct: rh,
        directSunOnAsphalt: clouds < 40,
      });
      const canineIdx = Math.round(tempC + rh * 0.5);
      return {
        slugId: slug,
        labelFr: spec.identity.labelFr,
        captureArchetype: capture.archetype,
        captureArchetypeLabelFr: capture.labelFr,
        captureArchetypeHintFr: capture.hintFr,
        forbiddenMetrics: ['km_per_h_primary'],
        instrumentKind: 'running_canine_heat',
        instrumentData: { tempC, humidityPct: rh, thermalIndex: canineIdx, maxSafeTempC: 22 },
        preflightTiles: [
          {
            id: 'conditions',
            titleFr: `Confort chien · ${Math.round(tempC)}°C`,
            subtitleFr: canine.status === 'veto_red' ? 'Trop chaud pour tracter' : `Humidité ${Math.round(rh)}% · Sous-bois`,
            icon: 'dog',
            tone: canine.status === 'veto_red' ? 'red' : canine.status === 'caution_amber' ? 'amber' : 'green',
          },
          { id: 'devices', titleFr: 'Guidage vocal & GPS', subtitleFr: 'Mains libres sur la ligne', icon: 'watch', tone: 'green' },
          { id: 'gear', titleFr: 'Harnais, Ligne & Eau', subtitleFr: `${waterLiters} L + gamelle chien`, icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Coussinets & Troupeaux', subtitleFr: 'Test sol 5 s · Patous', icon: 'shield', tone: canine.status === 'veto_red' ? 'red' : 'amber' },
        ],
        spotConditionBadge: {
          labelFr: `Cani-rando · ${Math.round(tempC)} °C · ${canine.status === 'veto_red' ? 'Pause chaleur chien' : 'Fraîcheur adaptée'}`,
          status: canine.status,
          numericBadge: `${Math.round(rh)}% air`,
        },
        liveEyePreview: {
          titleFr: 'Météo & Confort du Chien',
          subtitleFr: canine.headlineFr,
          specialMode: 'hiking_naismith_water',
          metrics: [
            { label: 'Température', value: `${tempC.toFixed(1)} °C` },
            { label: 'Humidité', value: `${Math.round(rh)} %` },
            { label: 'Eau binôme', value: `${waterLiters} L + 0.5 L` },
            { label: 'État sentier', value: groundState },
          ],
        },
        gearOfTheDayPill: resolveGear('kit_chien_aventure_canirando', 'Harnais confortable + laisse amortie + gamelle pliante + baume coussinets'),
        sessionPrimaryKpis: ['Distance (km)', 'D+ (m)', 'Pauses eau'],
        safetyRedFlagBanner: {
          status: canine.status,
          titleFr: canine.headlineFr,
          detailFr: canine.detailFr,
          system0Veto: canine.status === 'veto_red',
        },
        communitySpotPulse: ['Ruisseau accessible', 'Sentier ombragé', 'Troupeaux / Patous', 'Sol brûlant'],
        shareTrophyCard: {
          badgeTitleFr: 'Rando avec Chien',
          primaryStatLabelFr: 'Distance & Dénivelé',
          secondaryStatLabelFr: 'Confort thermique du binôme',
        },
        specialtyContext: {
          familyCockpitTitleFr: 'Veille Confort Cani-Rando',
          familyCockpitMetrics: [
            { label: 'Air', value: `${Math.round(tempC)} °C` },
            { label: 'Eau chien', value: '500 mL+' },
            { label: 'Nuit', value: sunsetLabel },
          ],
          deviceAdviceFr: 'Garde les mains libres pour ton chien : suis la trace à la voix ou au poignet.',
          safetyChecklistFr: [
            'Poser la main 5 secondes sur le sol : si c’est chaud, éviter le bitume et les rochers',
            'Garder le chien attaché à l’approche des troupeaux et en réserve naturelle',
            'Proposer de l’eau fraîche toutes les 30 à 45 minutes',
          ],
          wearRuleFr: 'Vérifier les coutures du harnais, les coussinets et la présence de tiques au retour',
          emergencyNumber: { label: 'Secours 112', tel: 'tel://112' },
        },
      };
    }

    const hikeConfigs: Record<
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
      }
    > = {
      hiking: {
        badge: `Rando · ${groundState} · Nuit ${sunsetLabel}`,
        gearId: 'chaussures_rando_tige_haute',
        gearDetail: `${waterLiters} L d’eau + Chaussures accroche + Coupe-vent + Frontale de secours`,
        kpis: ['D+ (m)', 'Distance (km)', 'Vitesse montée'],
        pulse: ['Sentier sec', 'Source active', 'Boue / Glissant', 'Troupeaux'],
        tiles: [
          { id: 'conditions', titleFr: `${groundState} · ${Math.round(tempC)}°C`, subtitleFr: `Coucher soleil ${sunsetLabel}`, icon: 'sun', tone: heatStatus === 'optimal_green' ? 'green' : 'amber' },
          { id: 'devices', titleFr: 'GPS & Carte Hors-Ligne', subtitleFr: 'Économie batterie montagne', icon: 'compass', tone: 'green' },
          { id: 'gear', titleFr: `Sac journée · ${waterLiters} L eau`, subtitleFr: 'Chaussures · Coupe-vent', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Secours 112 & Balise', subtitleFr: 'Couverture survie · Sifflet', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Compagnon Randonnée Journée',
        deviceAdvice: 'Télécharge la carte hors-ligne avant le départ : la 4G disparaît vite dès la première vallée.',
        safetyTitle: heatStatus === 'optimal_green' ? `Météo calme · Retour conseillé avant ${sunsetLabel}` : `Chaleur / Vent (${Math.round(tempC)} °C · ${Math.round(gustKmh)} km/h)`,
        safetyDetail: `Prévoir ${waterLiters} L d’eau par personne et une frontale même pour une sortie courte.`,
        checklist: [
          `Emporter ${waterLiters} L d’eau + un encas énergétique`,
          'Coupe-vent imperméable + frontale chargée au fond du sac',
          'Vérifier l’heure de la nuit et partager son itinéraire à un proche',
        ],
        wearRule: 'Vérifier les crampons des semelles tous les 600–800 km et réimperméabiliser la veste',
        trophy: 'Randonnée Journée',
      },
      trekking_bivouac: {
        badge: `Trek & Bivouac · Nuit ${(tempC - 7).toFixed(0)}°C · ${groundState}`,
        gearId: 'tente_3_saisons_autoportante',
        gearDetail: `Duvet confort ≤ ${(tempC - 8).toFixed(0)} °C + Filtre eau + Réchaud + Sac 45–60 L`,
        kpis: ['Étape (km)', 'D+ (m)', 'Autonomie eau'],
        pulse: ['Bivouac autorisé', 'Source potable', 'Refuge ouvert', 'Vent fort camp'],
        tiles: [
          { id: 'conditions', titleFr: `Nuit ~${(tempC - 7).toFixed(0)}°C · Vent ${Math.round(windKmh)}`, subtitleFr: `Lever ${sunriseLabel} · Nuit ${sunsetLabel}`, icon: 'tent', tone: tempC - 7 <= 0 ? 'amber' : 'sky' },
          { id: 'devices', titleFr: 'Mode Autonomie Multi-Jours', subtitleFr: 'Powerbank · Carte offline', icon: 'battery', tone: 'green' },
          { id: 'gear', titleFr: 'Tente, Duvet & Filtre Eau', subtitleFr: `Confort ≤ ${(tempC - 8).toFixed(0)}°C · Popote`, icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Règles Bivouac & 112', subtitleFr: '19h–9h · Zéro trace LNT', icon: 'shield', tone: 'amber' },
        ],
        cockpitTitle: 'Navigation Trek & Bivouac',
        deviceAdvice: 'Passe le téléphone en mode avion la nuit et garde la powerbank dans le duvet par temps frais.',
        safetyTitle: 'Bivouac responsable : monter après 19 h, démonter avant 9 h, zéro feu au sol',
        safetyDetail: `Température nocturne estimée ${(tempC - 7).toFixed(0)} °C : prévoir un matelas isolant (R-Value ≥ 3) et filtre à eau.`,
        checklist: [
          'Vérifier la réglementation bivouac du parc (horaires et distance des refuges)',
          'Filtre à eau ou pastilles de purification pour les sources d’altitude',
          'Emporter tous ses déchets dans un sac zip étanche (Leave No Trace)',
        ],
        wearRule: 'Aérer le duvet hors housse au retour et sécher complètement la tente pour éviter la moisissure',
        trophy: 'Étape Trek & Bivouac',
      },
      walking: {
        badge: `Marche Active · ${Math.round(tempC)}°C · ${rain24 >= 2 ? 'Pluie légère' : 'Temps sec'}`,
        gearId: 'chaussures_rando_tige_basse',
        gearDetail: 'Chaussures souples respirantes + Gourde 0,75 L + Protection soleil/pluie',
        kpis: ['Distance (km)', 'Vitesse (km/h)', 'Durée'],
        pulse: ['Chemin agréable', 'Fontaine ouverte', 'Banc / Pause', 'Passage humide'],
        tiles: [
          { id: 'conditions', titleFr: `${Math.round(tempC)}°C · ${rain24 >= 2 ? 'Averses' : 'Agréable'}`, subtitleFr: `Vent ${Math.round(windKmh)} km/h · Nuit ${sunsetLabel}`, icon: 'sun', tone: 'green' },
          { id: 'devices', titleFr: 'Suivi Poche Simple', subtitleFr: 'Auto-pause feux & pauses', icon: 'watch', tone: 'green' },
          { id: 'gear', titleFr: 'Chaussures Légères & Eau', subtitleFr: 'Gourde · Lunettes soleil', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Masque Domicile & 112', subtitleFr: 'Départ privé 400 m', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Suivi Marche & Balade',
        deviceAdvice: 'Laisse le téléphone dans la poche : l’auto-pause gère toute seule tes arrêts café ou photos.',
        safetyTitle: 'Balade sereine · Départ et arrivée masqués automatiquement autour de chez toi',
        safetyDetail: 'Pense à prendre de l’eau dès que la balade dépasse 1 heure.',
        checklist: [
          'Chaussures déjà faites au pied pour éviter les ampoules',
          'Gourde légère et protection solaire ou coupe-vent pliable',
          'Zone de confidentialité active autour de ton adresse',
        ],
        wearRule: 'Renouveler les chaussures de marche active tous les 700–900 km quand l’amorti s’affaisse',
        trophy: 'Marche & Balade',
      },
      nordic_walking: {
        badge: `Marche Nordique · ${groundState} · Bâtons carbone`,
        gearId: 'batons_marche_nordique_carbone',
        gearDetail: 'Bâtons carbone avec gantelets + Embouts caoutchouc (bitume) / pointes (terre)',
        kpis: ['Vitesse (km/h)', 'Distance (km)', 'Cadence'],
        pulse: ['Chemin roulant', 'Bitume (embouts)', 'Sol boueux', 'Fontaine OK'],
        tiles: [
          { id: 'conditions', titleFr: `${groundState} · ${Math.round(tempC)}°C`, subtitleFr: 'Choisir pointes ou embouts', icon: 'activity', tone: 'green' },
          { id: 'devices', titleFr: 'Cardio & Cadence Bras', subtitleFr: 'Montre ou ceinture BLE', icon: 'watch', tone: 'green' },
          { id: 'gear', titleFr: 'Bâtons & Embouts', subtitleFr: 'Gantelets · Ceinture eau', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Échauffement & 112', subtitleFr: 'Épaules & posture', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Rythme Marche Nordique',
        deviceAdvice: 'Une ceinture cardio mesure l’effort réel : la poussée des bras mobilise 80 % des muscles.',
        safetyTitle: 'Mettre les embouts caoutchouc sur bitume pour protéger coudes et poignets',
        safetyDetail: 'Régler la hauteur de bâtons à ~0,68 × taille (coude à 90°).',
        checklist: [
          'Vérifier les gantelets gauche/droite et les embouts adaptés au sol',
          'Échauffement doux des épaules et chevilles pendant 5 minutes',
          'Ceinture porte-gourde pour garder les mains libres',
        ],
        wearRule: 'Vérifier l’usure des pointes tungstène et des embouts caoutchouc tous les 300 km',
        trophy: 'Séance Marche Nordique',
      },
      fastpacking: {
        badge: `Fastpacking · Sac léger · ${waterLiters} L/étape`,
        gearId: 'quilt_bivouac_ultralight',
        gearDetail: 'Sac gilet 20–30 L (< 5 kg base) + Quilt duvet + Tarp/Bivy + Filtre rapide',
        kpis: ['Allure (min/km)', 'D+ (m)', 'Distance (km)'],
        pulse: ['Sentier rapide', 'Source eau OK', 'Bivouac discret', 'Orage crête'],
        tiles: [
          { id: 'conditions', titleFr: `${groundState} · Nuit ${(tempC - 6).toFixed(0)}°C`, subtitleFr: `Fenêtre ${sunriseLabel}–${sunsetLabel}`, icon: 'flame', tone: 'sky' },
          { id: 'devices', titleFr: 'GPS Éco & Montre', subtitleFr: 'Autonomie 2 jours · Offline', icon: 'battery', tone: 'green' },
          { id: 'gear', titleFr: 'Setup Ultraléger (<5 kg)', subtitleFr: 'Quilt · Filtre · Flasques', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Refroidissement & 112', subtitleFr: 'Veste chaude obligatoire', icon: 'shield', tone: 'amber' },
        ],
        cockpitTitle: 'Cadence Fastpacking',
        deviceAdvice: 'Enchaîner course légère et bivouac exige une batterie fiable : passe le GPS en mode éco.',
        safetyTitle: 'Effort rapide + sac minimal : garde toujours une vraie couche chaude sèche pour le soir',
        safetyDetail: 'Glisser le quilt et les vêtements secs dans un sac étanche interne.',
        checklist: [
          'Couche sèche isolante en sac étanche pour la fin de journée',
          'Filtre à eau ultra-rapide directement sur flasque souple',
          'Plan de repli vallée repéré en cas d’orage ou de froid imprévu',
        ],
        wearRule: 'Contrôler les coutures des sacs ultralégers et la compression du duvet après chaque raid',
        trophy: 'Raid Fastpacking',
      },
      pilgrimage: {
        badge: `Pèlerinage · Étape douce · ${Math.round(tempC)}°C`,
        gearId: 'credenciale_pelerin',
        gearDetail: 'Crédenciale + Crème anti-frottements + Pansements ampoules + Bâtons + Poncho',
        kpis: ['Étape (km)', 'D+ (m)', 'Tampons / Jours'],
        pulse: ['Gîte / Albergue OK', 'Fontaine village', 'Chemin sec', 'Épicerie ouverte'],
        tiles: [
          { id: 'conditions', titleFr: `${Math.round(tempC)}°C · ${groundState}`, subtitleFr: 'Partir tôt avant la chaleur', icon: 'sun', tone: 'green' },
          { id: 'devices', titleFr: 'GPS Léger & Batterie', subtitleFr: 'Charge soir au gîte', icon: 'compass', tone: 'green' },
          { id: 'gear', titleFr: 'Crédenciale & Soin Pieds', subtitleFr: 'Sac ≤ 10% du poids corps', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Ampoules & Étapes 112', subtitleFr: 'Aération pieds toutes les 2h', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Carnet de Pèlerinage',
        deviceAdvice: 'Suivi simple de l’étape du jour, avec repérage direct des fontaines, gîtes et boulangeries.',
        safetyTitle: 'Prévention n°1 : protéger ses pieds dès le premier échauffement (zéro ampoule)',
        safetyDetail: 'Viser un sac sous 10 % de ton poids corporel ; 2 tampons par jour requis sur les 100 derniers km de Compostelle.',
        checklist: [
          'Crédenciale dans une pochette étanche + tampon du départ',
          'Crème anti-frottements le matin + chaussettes de rechange sèches',
          'Vérifier les horaires d’ouverture du gîte d’étape ce soir',
        ],
        wearRule: 'Changer de chaussettes à mi-étape et aérer les pieds à chaque grande pause',
        trophy: 'Étape de Pèlerinage',
      },
      family_stroller_hike: {
        badge: `Balade Famille · ${Math.round(tempC)}°C · Parcours doux`,
        gearId: 'porte_bebe_rando_equipement_enfant',
        gearDetail: 'Porte-bébé pare-soleil ou poussette tout-terrain + Goûter + Eau + Couches',
        kpis: ['Distance (km)', 'Durée douce', 'Pauses'],
        pulse: ['Accessible poussette', 'Aire pique-nique', 'Ombre / Bancs', 'Point d’eau OK'],
        tiles: [
          { id: 'conditions', titleFr: `${Math.round(tempC)}°C · UV ${Math.round(env.uvIndex ?? 4)}`, subtitleFr: 'Ombre & protection enfant', icon: 'sun', tone: tempC >= 27 ? 'amber' : 'green' },
          { id: 'devices', titleFr: 'GPS Simple & Photos', subtitleFr: 'Auto-pause goûter & jeux', icon: 'camera', tone: 'green' },
          { id: 'gear', titleFr: 'Porte-Bébé, Eau & Goûter', subtitleFr: 'Chapeau · Crème solaire', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Froid Enfant & 112', subtitleFr: 'L’enfant porté bouge moins', icon: 'shield', tone: 'amber' },
        ],
        cockpitTitle: 'Balade Famille & Enfants',
        deviceAdvice: 'Trajet calme et lisible, avec repérage facile des bancs, tables pique-nique et fontaines.',
        safetyTitle: 'Un enfant en porte-bébé ne marche pas : toujours une couche plus chaude que toi',
        safetyDetail: 'Vérifier les jambes, le chapeau UV et l’hydratation de l’enfant toutes les 30 minutes.',
        checklist: [
          'Une couche chaude supplémentaire + bonnet/chapeau UV pour l’enfant',
          'Eau, goûter facile et petite trousse bobos (pansements + sérum phy)',
          'Vérifier que la largeur du chemin convient à la poussette si utilisée',
        ],
        wearRule: 'Contrôler les sangles, boucles et pare-soleil du porte-bébé avant chaque sortie',
        trophy: 'Sortie Famille',
      },
    };

    const h = hikeConfigs[slug] ?? hikeConfigs.hiking;
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: [],
      instrumentKind: 'hiking_altitude_daylight',
      instrumentData: {
        elevationM: elevationM ?? 650,
        tempC,
        sunsetHm: sunsetLabel,
        waterLiters,
        groundState,
      },
      preflightTiles: h.tiles,
      spotConditionBadge: {
        labelFr: h.badge,
        status: heatStatus,
        numericBadge: `${Math.round(tempC)} °C`,
      },
      liveEyePreview: {
        titleFr: `Conditions & Temps de Marche · ${spec.identity.shortLabelFr}`,
        subtitleFr: `${groundState} · Coucher du soleil ${sunsetLabel}`,
        specialMode: 'hiking_naismith_water',
        metrics: [
          { label: 'Température', value: `${tempC.toFixed(1)} °C` },
          { label: 'Eau conseillée', value: `${waterLiters} L` },
          { label: 'État du sol', value: groundState },
          { label: 'Coucher soleil', value: sunsetLabel },
        ],
      },
      gearOfTheDayPill: resolveGear(h.gearId, h.gearDetail),
      sessionPrimaryKpis: h.kpis,
      safetyRedFlagBanner: {
        status: heatStatus,
        titleFr: h.safetyTitle,
        detailFr: h.safetyDetail,
        system0Veto: heatStatus === 'veto_red',
      },
      communitySpotPulse: h.pulse,
      shareTrophyCard: {
        badgeTitleFr: h.trophy,
        primaryStatLabelFr: h.kpis[0],
        secondaryStatLabelFr: h.kpis[1],
      },
      specialtyContext: {
        familyCockpitTitleFr: h.cockpitTitle,
        familyCockpitMetrics: [
          { label: 'Sol', value: groundState.split(' ')[0] },
          { label: 'Eau', value: `${waterLiters} L` },
          { label: 'Nuit', value: sunsetLabel },
        ],
        deviceAdviceFr: h.deviceAdvice,
        safetyChecklistFr: h.checklist,
        wearRuleFr: h.wearRule,
        emergencyNumber: { label: 'Secours 112', tel: 'tel://112' },
      },
    };
  }

  // =========================================================================
  // 2. ALPINISME, ESCALADE, CANYON & SPÉLÉO (`alpinism_vertical` — 8 disciplines)
  // =========================================================================
  if (fam === 'alpinism_vertical') {
    const bera = env.beraLevel ?? 2;
    const avy = evaluateAvalancheAndRadiativeRefreeze({
      beraLevel: bera,
      plannedMaxSlopeDeg: env.plannedMaxSlopeDeg ?? 35,
      nightTempC: Math.min(tempC - 4, -2),
      nightCloudCoverPct: clouds,
    });
    const rock = evaluateRockDryingReadiness({
      lithology: slug === 'bouldering' ? 'sandstone_fontainebleau' : 'limestone',
      precipLast24hMm: rain24,
      precipLast72hMm: rain72,
      humidityPct: rh,
      windKmh,
    });

    const vertConfigs: Record<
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
        veto: boolean;
        checklist: string[];
        wearRule: string;
        trophy: string;
        emergency: { label: string; tel: string };
        forbidden: string[];
        verticalStateFr: string;
      }
    > = {
      mountaineering: {
        badge: `Alpinisme · Iso 0° ${env.freezingLevelM ?? 2600} m · Vent ${Math.round(gustKmh)} km/h`,
        status: avy.status,
        numericBadge: `BERA ${bera}/5`,
        metrics: [
          { label: 'Isotherme 0 °C', value: `${env.freezingLevelM ?? 2600} m` },
          { label: 'Regel nocturne', value: avy.refreezeQualityFr.split('(')[0].trim() },
          { label: 'Rafales sommet', value: `${Math.round(gustKmh)} km/h` },
          { label: 'Plafond pente', value: `< ${avy.maxRecommendedSlopeDeg}°` },
        ],
        specialMode: 'snow_bera_munter',
        gearId: 'crampons_alpinisme',
        gearDetail: 'Crampons + Piolet + Baudrier + Kit crevasse + Corde glacier + Casque',
        kpis: ['Altitude (m)', 'Vitesse (m/h)', 'D+ (m)'],
        pulse: ['Bon regel matin', 'Rimaye ouverte', 'Chutes de pierres', 'Arête sèche'],
        tiles: [
          { id: 'conditions', titleFr: `Iso 0° ${env.freezingLevelM ?? 2600} m`, subtitleFr: `Regel · Rafales ${Math.round(gustKmh)} km/h`, icon: 'mountain', tone: avy.status === 'veto_red' ? 'red' : 'sky' },
          { id: 'devices', titleFr: 'Alti Baro & Mode Avion', subtitleFr: 'Batterie protégée du froid', icon: 'gauge', tone: 'green' },
          { id: 'gear', titleFr: 'Crampons, Piolet & Corde', subtitleFr: 'Kit crevasse · Casque UIAA', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'PGHM 112 & Horaire', subtitleFr: 'Demi-tour avant dégel', icon: 'shield', tone: avy.status === 'veto_red' ? 'red' : 'amber' },
        ],
        cockpitTitle: 'Altimètre Haute Montagne',
        deviceAdvice: 'Départ avant l’aube : téléphone contre le corps en mode avion pour préserver la batterie.',
        safetyTitle: `Haute montagne · ${avy.headlineFr}`,
        safetyDetail: 'Respecter l’horaire de descente avant le réchauffement des faces et le risque de chutes de pierres.',
        veto: avy.status === 'veto_red',
        checklist: [
          'Encordement glacier, nœuds de freinage et kit mouflage prêts',
          'Contrôle crampons réglés sur les chaussures + casque + frontale',
          'Horaire limite de demi-tour fixé avec la cordée',
        ],
        wearRule: 'Contrôler l’état de la gaine de corde, des sangles (< 5–10 ans) et l’affûtage crampons',
        trophy: 'Course d’Alpinisme',
        emergency: { label: 'PGHM / 112', tel: 'tel://112' },
        forbidden: ['min_per_km'],
        verticalStateFr: `Iso ${env.freezingLevelM ?? 2600}m`,
      },
      rock_climbing_outdoor: {
        badge: `Falaise · ${rock.readyToClimb ? 'Rocher sec' : 'Rocher humide'} · ${Math.round(tempC)}°C`,
        status: rock.status,
        numericBadge: `${Math.round(rh)}% air`,
        metrics: [
          { label: 'État rocher', value: rock.readyToClimb ? 'Sec & sain' : 'Humide' },
          { label: 'Pluie 24h / 72h', value: `${rain24} / ${rain72} mm` },
          { label: 'Température', value: `${tempC.toFixed(1)} °C` },
          { label: 'Vent paroi', value: `${Math.round(windKmh)} km/h` },
        ],
        specialMode: 'hiking_naismith_water',
        gearId: 'baudrier_casque_escalade',
        gearDetail: 'Baudrier + Casque + Corde 70–80 m + 14 dégaines + Assureur + Chaussons',
        kpis: ['Voies faites', 'Niveau max', 'Durée'],
        pulse: ['Rocher sec top', 'Résurgences eau', 'Falaise à l’ombre', 'Chutes pierres'],
        tiles: [
          { id: 'conditions', titleFr: rock.readyToClimb ? 'Rocher Sec & Collante' : 'Rocher Humide', subtitleFr: `Pluie 72h ${rain72} mm · ${Math.round(tempC)}°C`, icon: 'mountain', tone: rock.readyToClimb ? 'green' : 'amber' },
          { id: 'devices', titleFr: 'Carnet de Croix', subtitleFr: 'Saisie voies sans GPS', icon: 'watch', tone: 'green' },
          { id: 'gear', titleFr: 'Corde, Dégaines & Casque', subtitleFr: 'Contrôle EPI · Nœud bout', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Partner Check & 112', subtitleFr: 'Nœud en 8 · Mousqueton fermé', icon: 'shield', tone: 'amber' },
        ],
        cockpitTitle: 'Carnet Falaise & Grande Voie',
        deviceAdvice: 'Téléphone dans le sac au pied des voies : enregistre tes croix et cotations tranquillement entre deux longueurs.',
        safetyTitle: 'Partner Check obligatoire avant chaque longueur (nœud, assureur, bout de corde)',
        safetyDetail: 'Faire systématiquement un nœud d’arrêt en bout de corde et porter le casque en grande voie.',
        veto: rock.status === 'veto_red',
        checklist: [
          'Double contrôle croisé : nœud en 8, pontet, mousqueton verrouillé',
          'Nœud d’arrêt noué au bout de la corde dans le sac',
          'Casque porté par l’assureur et le grimpeur (chutes de pierres)',
        ],
        wearRule: 'Vérifier gaine corde, usure des dégaines et date de fabrication du baudrier (max 10 ans)',
        trophy: 'Session Escalade Falaise',
        emergency: { label: 'Secours 112', tel: 'tel://112' },
        forbidden: ['km_per_h_primary', 'min_per_km'],
        verticalStateFr: rock.readyToClimb ? 'Sec' : 'Humide',
      },
      bouldering: {
        badge: `Bloc · ${rock.readyToClimb ? 'Collante sèche' : 'Grès humide : pause'}`,
        status: rock.status,
        numericBadge: `${Math.round(rh)}% air`,
        metrics: [
          { label: 'Adhérence', value: rock.readyToClimb ? 'Collante top' : 'Humide fragile' },
          { label: 'Pluie 24h / 72h', value: `${rain24} / ${rain72} mm` },
          { label: 'Température', value: `${tempC.toFixed(1)} °C` },
          { label: 'Vent séchage', value: `${Math.round(windKmh)} km/h` },
        ],
        specialMode: 'hiking_naismith_water',
        gearId: 'crashpad_escalade_bloc',
        gearDetail: 'Crash-pad + Brosse poils doux + Paillasson chaussons + Magnésie',
        kpis: ['Blocs réussis', 'Niveau max', 'Durée'],
        pulse: ['Collante 5★', 'Grès humide (stop)', 'Forêt sèche', 'Beaucoup de monde'],
        tiles: [
          { id: 'conditions', titleFr: rock.readyToClimb ? 'Collante Optimale' : 'STOP Grès Humide', subtitleFr: `Air ${Math.round(rh)}% · Vent ${Math.round(windKmh)} km/h`, icon: 'mountain', tone: rock.status === 'veto_red' ? 'red' : 'green' },
          { id: 'devices', titleFr: 'Journal Blocs (Sans GPS)', subtitleFr: 'Essais & cotations', icon: 'watch', tone: 'green' },
          { id: 'gear', titleFr: 'Crash-Pad & Brosse', subtitleFr: 'Paillasson · Chaussons', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Parade & Respect Grès', subtitleFr: 'Ne pas grimper humide', icon: 'shield', tone: rock.status === 'veto_red' ? 'red' : 'green' },
        ],
        cockpitTitle: 'Carnet Bloc Naturel',
        deviceAdvice: 'Aucun GPS nécessaire en forêt : note directement les blocs ouverts et les essais entre deux repos.',
        safetyTitle: rock.headlineFr,
        safetyDetail: rock.detailFr,
        veto: rock.status === 'veto_red',
        checklist: [
          'Tester la sécheresse du grès avant de poser la main (ne jamais casser de prise humide)',
          'Placer le crash-pad sur les pierres/racines + pareur attentif',
          'Brosser la magnésie en partant et essuyer ses chaussons',
        ],
        wearRule: 'Vérifier la fermeté de la mousse du crash-pad et le ressemelage avant de percer la pointe',
        trophy: 'Session Escalade Bloc',
        emergency: { label: 'Secours 112', tel: 'tel://112' },
        forbidden: ['km_per_h_primary', 'min_per_km', 'elev_gain_dplus'],
        verticalStateFr: rock.readyToClimb ? 'Collante' : 'Humide',
      },
      via_ferrata: {
        badge: `Via Ferrata · ${rain24 >= 2 ? 'Câble glissant' : 'Paroi sèche'} · Orages surveillés`,
        status: gustKmh >= 45 || rain24 >= 4 ? 'caution_amber' : 'optimal_green',
        numericBadge: `${Math.round(tempC)} °C`,
        metrics: [
          { label: 'Paroi / Câble', value: rain24 >= 2 ? 'Mouillé' : 'Sec' },
          { label: 'Vent paroi', value: `${Math.round(windKmh)} km/h` },
          { label: 'Température', value: `${tempC.toFixed(1)} °C` },
          { label: 'Risque foudre', value: clouds >= 80 ? 'Vigilance' : 'Faible' },
        ],
        specialMode: 'hiking_naismith_water',
        gearId: 'longe_via_ferrata_absorbeur',
        gearDetail: 'Longe à absorbeur EN 958 + Baudrier + Casque + Gants mitaines + Poulie si tyrolienne',
        kpis: ['D+ (m)', 'Durée', 'Altitude (m)'],
        pulse: ['Câble en bon état', 'Paroi sèche', 'File d’attente', 'Parcours fermé'],
        tiles: [
          { id: 'conditions', titleFr: rain24 >= 2 ? 'Paroi Humide' : 'Paroi Sèche', subtitleFr: `Vent ${Math.round(windKmh)} km/h · Zéro orage`, icon: 'mountain', tone: rain24 >= 2 ? 'amber' : 'green' },
          { id: 'devices', titleFr: 'Alti & Chrono Poche', subtitleFr: 'Mains libres sur le câble', icon: 'watch', tone: 'green' },
          { id: 'gear', titleFr: 'Longe EN 958 & Casque', subtitleFr: 'Gants câble · Longe repos', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Orage = Foudre Câble', subtitleFr: '1 seul par tronçon · 112', icon: 'shield', tone: 'amber' },
        ],
        cockpitTitle: 'Progression Via Ferrata',
        deviceAdvice: 'Téléphone sécurisé en poche zippée : ne jamais lâcher le câble pour prendre une photo sans vache de repos.',
        safetyTitle: 'Câble métallique = paratonnerre géant : ne jamais s’engager sous menace d’orage',
        safetyDetail: 'Un seul pratiquant entre deux points d’ancrage du câble ; contrôler l’absorbeur non déchiré avant départ.',
        veto: false,
        checklist: [
          'Absorbeur de choc EN 958 intact (pochette témoin fermée) et mousquetons fluides',
          'Casque attaché + gants protégeant des brins métalliques du câble',
          'Un seul grimpeur par section de câble entre deux queues de cochon',
        ],
        wearRule: 'Remplacer immédiatement la longe à absorbeur après toute chute déclenchant la déchirure',
        trophy: 'Parcours Via Ferrata',
        emergency: { label: 'PGHM / 112', tel: 'tel://112' },
        forbidden: ['min_per_km'],
        verticalStateFr: rain24 >= 2 ? 'Humide' : 'Sec',
      },
      canyoning: {
        badge: `Canyoning · Débit ${discharge.toFixed(1)} m³/s · Pluie 72h ${rain72} mm`,
        status: discharge > 25 || rain24 >= 12 ? 'veto_red' : discharge > 16 || rain72 >= 18 ? 'caution_amber' : 'optimal_green',
        numericBadge: `${discharge.toFixed(1)} m³/s`,
        metrics: [
          { label: 'Débit rivière', value: `${discharge.toFixed(1)} m³/s` },
          { label: 'Pluie 24h / 72h', value: `${rain24} / ${rain72} mm` },
          { label: 'Eau estimée', value: `${Math.max(7, Math.round(tempC - 4))} °C` },
          { label: 'Risque crue', value: rain24 >= 12 ? 'Élevé' : 'Faible' },
        ],
        specialMode: 'cold_water_timer',
        gearId: 'corde_statique_canyon_speleo',
        gearDetail: 'Néoprène 5 mm + Casque + Baudrier jupe + Corde semi-statique + Bidon étanche + Couteau',
        kpis: ['Durée canyon', 'Rappels', 'D− (m)'],
        pulse: ['Débit parfait', 'Gros débit (prudence)', 'Vasque saine', 'Arbre coincé'],
        tiles: [
          { id: 'conditions', titleFr: `Débit ${discharge.toFixed(1)} m³/s`, subtitleFr: `Pluie bassin 72h : ${rain72} mm`, icon: 'droplets', tone: discharge > 25 || rain24 >= 12 ? 'red' : 'sky' },
          { id: 'devices', titleFr: 'Montre Étanche / Bidon', subtitleFr: 'Téléphone au sec en bidon', icon: 'watch', tone: 'sky' },
          { id: 'gear', titleFr: 'Néoprène 5 mm & Corde', subtitleFr: 'Huit · Couteau · Sifflet', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Crue Éclair & Barrage', subtitleFr: 'Météo amont · Secours 112', icon: 'shield', tone: discharge > 25 || rain24 >= 12 ? 'red' : 'amber' },
        ],
        cockpitTitle: 'Veille Canyon & Hydrologie',
        deviceAdvice: 'Téléphone dans un bidon étanche avec la pharmacie : l’eau et les chocs détruisent les écrans en canyon.',
        safetyTitle: rain24 >= 12 || discharge > 25 ? 'VETO HYDROLOGIE : risque de crue éclair en gorge' : 'Toujours vérifier la météo sur le bassin versant en amont',
        safetyDetail: 'Un orage à 15 km en amont peut faire monter l’eau de 2 m en 5 minutes. Sonder chaque vasque avant de sauter.',
        veto: discharge > 25 || rain24 >= 12,
        checklist: [
          'Météo vérifiée sur tout le bassin versant amont (zéro risque d’orage)',
          'Vérifier les arrêtés municipaux et les lâchers de barrage EDF',
          'Couteau accessible sur le baudrier, sifflet et couverture survie en bidon étanche',
        ],
        wearRule: 'Rincer corde et mousquetons à l’eau claire après chaque canyon et vérifier les frottements',
        trophy: 'Descente Canyoning',
        emergency: { label: 'PGHM / 112', tel: 'tel://112' },
        forbidden: ['min_per_km', 'km_per_h_primary'],
        verticalStateFr: `${discharge.toFixed(0)} m³/s`,
      },
      speleologie: {
        badge: `Spéléo · Pluie 72h ${rain72} mm · ${rain72 >= 20 ? 'Risque mise en charge' : 'Karst stable'}`,
        status: rain72 >= 20 || rain24 >= 10 ? 'veto_red' : rain72 >= 10 ? 'caution_amber' : 'optimal_green',
        numericBadge: 'Sans GPS',
        metrics: [
          { label: 'Pluie 24 h', value: `${rain24} mm` },
          { label: 'Pluie 72 h', value: `${rain72} mm` },
          { label: 'GPS sous terre', value: 'Coupé auto' },
          { label: 'Alerte surface', value: 'Heure limite' },
        ],
        specialMode: 'hiking_naismith_water',
        gearId: 'corde_statique_canyon_speleo',
        gearDetail: 'Casque + 2 éclairages indépendants + Corde EN 1891 + Point chaud + Survie',
        kpis: ['Temps sous terre', 'Profondeur (m)', 'Heure limite'],
        pulse: ['Cavité sèche', 'Actif calme', 'Montée d’eau !', 'Équipement OK'],
        tiles: [
          { id: 'conditions', titleFr: rain72 >= 20 ? 'Risque Crue Karst' : 'Hydrologie Stable', subtitleFr: `Pluie 72h : ${rain72} mm`, icon: 'droplets', tone: rain72 >= 20 ? 'red' : 'green' },
          { id: 'devices', titleFr: 'Coupé auto (cavité)', subtitleFr: 'Chrono & alerte surface', icon: 'radio', tone: 'sky' },
          { id: 'gear', titleFr: '2 Frontales & Corde', subtitleFr: 'Point chaud · Combi spéléo', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Heure Limite & SSF 112', subtitleFr: 'Contact surface informé', icon: 'shield', tone: rain72 >= 20 ? 'red' : 'amber' },
        ],
        cockpitTitle: 'Veille Sous-Terre (Sans GPS)',
        deviceAdvice: 'Le GPS est automatiquement coupé sous terre pour éviter de vider la batterie : seul le chrono et la veille surface tournent.',
        safetyTitle: rain72 >= 20 ? 'VETO KARST : risque de siphonnement et crue souterraine' : 'Toujours laisser son Heure Limite de Sortie à un contact en surface',
        safetyDetail: 'Emporter impérativement 2 sources lumineuses indépendantes + couverture survie + point chaud.',
        veto: rain72 >= 20,
        checklist: [
          'Contact en surface prévenu avec cavité exacte et Heure Limite de Sortie',
          'Deux éclairages autonomes testés + piles de rechange étanches',
          'Point chaud (bougie + couverture survie) dans le kit individuel',
        ],
        wearRule: 'Contrôler bloqueurs, descendeur, longes dynamiques et propreté des cordes après chaque sortie',
        trophy: 'Exploration Spéléo',
        emergency: { label: 'SSF / 112', tel: 'tel://112' },
        forbidden: ['min_per_km', 'km_per_h_primary'],
        verticalStateFr: 'Cavité',
      },
      ice_climbing: {
        badge: `Cascade Glace · ${Math.round(tempC)}°C · BERA ${bera}/5`,
        status: tempC >= 2 || bera >= 4 ? 'veto_red' : tempC >= -1 || bera === 3 ? 'caution_amber' : 'optimal_green',
        numericBadge: `${Math.round(tempC)} °C`,
        metrics: [
          { label: 'Temp. glace', value: `${tempC.toFixed(1)} °C` },
          { label: 'Indice BERA', value: `${bera} / 5` },
          { label: 'Isotherme 0 °C', value: `${env.freezingLevelM ?? 1600} m` },
          { label: 'Stabilité', value: tempC <= -3 ? 'Glace froide' : 'Redoux' },
        ],
        specialMode: 'snow_bera_munter',
        gearId: 'piolets_traction_cascade_glace',
        gearDetail: '2 piolets techniques + Crampons monopointes + Broches glace + DVA + 2 paires gants',
        kpis: ['Longueurs', 'Altitude (m)', 'D+ (m)'],
        pulse: ['Glace sorbet top', 'Glace cassante', 'Eau sous glace', 'Pente amont chargée'],
        tiles: [
          { id: 'conditions', titleFr: tempC >= 2 ? 'Redoux Dangereux' : `Glace ${Math.round(tempC)}°C`, subtitleFr: `BERA ${bera}/5 · Pentes amont`, icon: 'snowflake', tone: tempC >= 2 || bera >= 4 ? 'red' : 'sky' },
          { id: 'devices', titleFr: 'DVA >30 cm & Baro', subtitleFr: 'Téléphone poche interne', icon: 'radio', tone: 'amber' },
          { id: 'gear', titleFr: 'Piolets, Broches & Gants', subtitleFr: '2 paires gants · Abalakov', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Avalanches Amont & 112', subtitleFr: 'Chutes de glaçons · PGHM', icon: 'shield', tone: tempC >= 2 || bera >= 4 ? 'red' : 'amber' },
        ],
        cockpitTitle: 'Veille Cascade de Glace',
        deviceAdvice: 'Garde le téléphone au chaud contre toi et loin du DVA : le froid coupe net les batteries.',
        safetyTitle: tempC >= 2 ? 'Alerte redoux : risque d’effondrement de stalactites et coulées amont' : 'Toujours observer le bassin avalancheux au-dessus de la cascade',
        safetyDetail: 'Ne jamais assurer directement dans l’axe des chutes de glace ; vérifier l’affûtage des broches.',
        veto: tempC >= 4 || bera >= 4,
        checklist: [
          'Bassin neigeux au-dessus de la cascade vérifié (BERA + soleil)',
          'Broches à glace affûtées + crochet Abalakov + 2 paires de gants secs',
          'Relais toujours décalé hors de l’axe de chute du leader',
        ],
        wearRule: 'Affûter régulièrement les lames de piolets et les dents de broches à la lime douce',
        trophy: 'Session Cascade de Glace',
        emergency: { label: 'PGHM / 112', tel: 'tel://112' },
        forbidden: ['min_per_km'],
        verticalStateFr: `${Math.round(tempC)}°C`,
      },
      indoor_climbing: {
        badge: 'Escalade en Salle · Carnet de croix & cotations',
        status: 'optimal_green',
        numericBadge: 'Intérieur',
        metrics: [
          { label: 'Mode', value: 'Sans GPS' },
          { label: 'Format', value: 'Bloc & Voies' },
          { label: 'Échauffement', value: '15 min doigts' },
          { label: 'Repos conseillé', value: '2–3 min / essai' },
        ],
        specialMode: 'indoor_zones_calc',
        gearId: 'chaussons_escalade',
        gearDetail: 'Chaussons + Magnésie liquide/boule + Baudrier & assureur (si voie) + Gourde',
        kpis: ['Voies / Blocs', 'Niveau max', 'Durée'],
        pulse: ['Nouvelles ouvertures', 'Salle calme', 'Heure de pointe', 'Prises propres'],
        tiles: [
          { id: 'conditions', titleFr: 'Séance Salle (Sans GPS)', subtitleFr: 'Suivi blocs, voies & progrès', icon: 'mountain', tone: 'green' },
          { id: 'devices', titleFr: 'Saisie Rapide & FC', subtitleFr: 'GPS coupé pour batterie', icon: 'watch', tone: 'green' },
          { id: 'gear', titleFr: 'Chaussons & Magnésie', subtitleFr: 'Baudrier · Assureur · Eau', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Poulies Doigts & Chute', subtitleFr: 'Échauffement progressif', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Carnet Escalade en Salle',
        deviceAdvice: 'GPS désactivé automatiquement : note tes blocs/voies validés sans vider la batterie.',
        safetyTitle: 'Échauffer progressivement les doigts (15 min faciles) pour protéger les poulies',
        safetyDetail: 'Contrôler son nœud et l’enrouleur automatique avant chaque voie ; dégager les tapis de chute en bloc.',
        veto: false,
        checklist: [
          '10 à 15 minutes d’échauffement sur prises faciles avant les arquées',
          'Vérifier la zone de réception sur le tapis avant de monter en bloc',
          'En voie : double contrôle nœud + système d’assurage avec le partenaire',
        ],
        wearRule: 'Ressemeler les chaussons dès que la gomme de pointe s’affine avant d’attaquer l’enrobage',
        trophy: 'Séance Escalade Salle',
        emergency: { label: 'Accueil / 112', tel: 'tel://112' },
        forbidden: ['km_per_h_primary', 'min_per_km', 'elev_gain_dplus'],
        verticalStateFr: 'Salle',
      },
    };

    const v = vertConfigs[slug] ?? vertConfigs.rock_climbing_outdoor;
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: v.forbidden,
      instrumentKind: 'mountain_vertical_rock',
      instrumentData: {
        stateLabelFr: v.verticalStateFr,
        tempC,
        windKmh,
        status: v.status,
      },
      preflightTiles: v.tiles,
      spotConditionBadge: {
        labelFr: v.badge,
        status: v.status,
        numericBadge: v.numericBadge,
      },
      liveEyePreview: {
        titleFr: `Terrain & Sécurité · ${spec.identity.shortLabelFr}`,
        subtitleFr: v.safetyTitle,
        specialMode: v.specialMode,
        metrics: v.metrics,
      },
      gearOfTheDayPill: resolveGear(v.gearId, v.gearDetail),
      sessionPrimaryKpis: v.kpis,
      safetyRedFlagBanner: {
        status: v.status,
        titleFr: v.safetyTitle,
        detailFr: v.safetyDetail,
        system0Veto: v.veto,
      },
      communitySpotPulse: v.pulse,
      shareTrophyCard: {
        badgeTitleFr: v.trophy,
        primaryStatLabelFr: v.kpis[0],
        secondaryStatLabelFr: v.kpis[1],
      },
      specialtyContext: {
        familyCockpitTitleFr: v.cockpitTitle,
        familyCockpitMetrics: v.metrics.slice(0, 3),
        deviceAdviceFr: v.deviceAdvice,
        safetyChecklistFr: v.checklist,
        wearRuleFr: v.wearRule,
        emergencyNumber: v.emergency,
      },
    };
  }

  // =========================================================================
  // 3. NATATION, PLONGÉE & RIVIÈRE (`swimming_aquatic` — 8 disciplines)
  // =========================================================================
  if (fam === 'swimming_aquatic') {
    const cold = evaluateColdWaterImmersion(waterC);
    const scuba = computeScubaNitroxAndNoFly({ fo2Fraction: env.nitroxFo2 ?? 0.32 });

    const aquaConfigs: Record<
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
        veto: boolean;
        checklist: string[];
        wearRule: string;
        trophy: string;
        emergency: { label: string; tel: string };
      }
    > = {
      swim_pool: {
        badge: 'Piscine · Bassin 25 m / 50 m · Allures /100 m',
        status: 'optimal_green',
        numericBadge: 'Bassin',
        metrics: [
          { label: 'Bassin', value: '25 m / 50 m' },
          { label: 'Unité clé', value: 'min / 100 m' },
          { label: 'GPS', value: 'Montre piscine' },
          { label: 'Hydratation', value: '500 mL bord' },
        ],
        specialMode: 'indoor_zones_calc',
        gearId: 'maillot_de_bain',
        gearDetail: 'Maillot + Lunettes anti-buée + Bonnet + Gourde au bord du bassin',
        kpis: ['Allure /100 m', 'Distance (m)', 'Longueurs'],
        pulse: ['Ligne fluide', 'Ligne chargée', 'Bassin 50 m', 'Eau agréable'],
        tiles: [
          { id: 'conditions', titleFr: 'Bassin 25 m ou 50 m', subtitleFr: 'Allures /100 m & SWOLF', icon: 'waves', tone: 'sky' },
          { id: 'devices', titleFr: 'Montre Natation', subtitleFr: 'Téléphone au sec au casier', icon: 'watch', tone: 'sky' },
          { id: 'gear', titleFr: 'Lunettes, Bonnet & Eau', subtitleFr: 'Plaquettes / Pull-buoy', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Éthique Ligne d’Eau', subtitleFr: 'Nager à droite · Hydratation', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Chrono Natation Piscine',
        deviceAdvice: 'Laisse ton téléphone au casier : ta montre compte les longueurs et synchronise ta séance à la sortie.',
        safetyTitle: 'On transpire aussi dans l’eau : garder une gourde au bord de la ligne',
        safetyDetail: 'Nager à droite dans le couloir et choisir la ligne correspondant à son allure.',
        veto: false,
        checklist: [
          'Vérifier la longueur du bassin réglée sur la montre (25 m vs 50 m)',
          'Gourde d’eau posée en bout de ligne',
          'Rinçage des lunettes à l’eau froide sans frotter l’intérieur anti-buée',
        ],
        wearRule: 'Rincer maillot et lunettes à l’eau douce après chaque séance pour protéger du chlore',
        trophy: 'Séance Natation Piscine',
        emergency: { label: 'Maître-nageur / 112', tel: 'tel://112' },
      },
      swim_open_water: {
        badge: `Eau Libre · Eau ${waterC.toFixed(1)} °C · Vent ${Math.round(windKmh)} km/h`,
        status: waterC < 12 ? 'caution_amber' : 'optimal_green',
        numericBadge: `${waterC.toFixed(1)} °C`,
        metrics: [
          { label: 'Eau surface', value: `${waterC.toFixed(1)} °C` },
          { label: 'Clapot / Vent', value: `${Math.round(windKmh)} km/h` },
          { label: 'Combi conseillée', value: waterC < 18 ? 'Néoprène' : 'Optionnelle' },
          { label: 'Visibilité', value: 'Bouée fluo' },
        ],
        specialMode: 'cold_water_timer',
        gearId: 'bouee_nage_eau_libre',
        gearDetail: `Bouée fluo obligatoire + Bonnet vif + ${waterC < 18 ? 'Combinaison néoprène' : 'Maillot UV'}`,
        kpis: ['Allure /100 m', 'Distance (m)', 'Durée'],
        pulse: ['Eau calme miroir', 'Clapot / Houle', 'Méduses vues', 'Eau limpide'],
        tiles: [
          { id: 'conditions', titleFr: `Eau ${waterC.toFixed(1)}°C · ${Math.round(windKmh)} km/h`, subtitleFr: waterC < 18 ? 'Combinaison conseillée' : 'Eau tempérée', icon: 'waves', tone: waterC < 12 ? 'amber' : 'sky' },
          { id: 'devices', titleFr: 'Montre / Dans la Bouée', subtitleFr: 'Téléphone étanche dans bouée', icon: 'watch', tone: 'sky' },
          { id: 'gear', titleFr: 'Bouée Fluo & Bonnet Vif', subtitleFr: 'Crème anti-frottements cou', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Bateaux & CROSS 196', subtitleFr: 'Nager à 2 · Bande 300 m', icon: 'shield', tone: 'amber' },
        ],
        cockpitTitle: 'Navigation Eau Libre',
        deviceAdvice: 'En mer ou en lac, glisse ton téléphone en pochette étanche DANS la bouée fluo et suis ta trace à la montre.',
        safetyTitle: 'Bouée fluo + bonnet vif indispensables pour être vu par les bateaux et paddles',
        safetyDetail: 'Rester dans la bande côtière des 300 m et ne jamais nager seul en eau fraîche.',
        veto: false,
        checklist: [
          'Bouée de nage fluo attachée à la taille + bonnet couleur vive',
          'Vérifier les courants, marées et chenaux de bateaux avant la mise à l’eau',
          'Vêtements chauds et boisson tiède prêts sur la plage pour la sortie',
        ],
        wearRule: 'Rincer la combinaison néoprène à l’eau douce et sécher à l’ombre sans cintre fin',
        trophy: 'Sortie Nage Eau Libre',
        emergency: { label: 'CROSS Mer 196', tel: 'tel://196' },
      },
      scuba_diving: {
        badge: `Plongée · Prof. max ${scuba.modMeters} m (EAN32) · Eau ${waterC.toFixed(1)}°C`,
        status: 'optimal_green',
        numericBadge: `Max ${scuba.modMeters} m`,
        metrics: [
          { label: 'Eau surface', value: `${waterC.toFixed(1)} °C` },
          { label: 'Profondeur max', value: `${scuba.modMeters} m` },
          { label: 'Délai sans avion', value: `${scuba.noFlyHoursRequired} h` },
          { label: 'Col route max', value: `< ${scuba.maxSafeRoadPassAltitudeM} m` },
        ],
        specialMode: 'nitrox_mod',
        gearId: 'kit_pmt_plongee_ordinateur',
        gearDetail: 'Ordinateur plongée + Parachute de palier + Sifflet + Lampe + Carnet',
        kpis: ['Prof. max (m)', 'Durée (min)', 'Paliers'],
        pulse: ['Visibilité >15 m', 'Courant faible', 'Thermocline fraîche', 'Faune riche'],
        tiles: [
          { id: 'conditions', titleFr: `Eau ${waterC.toFixed(1)}°C · Max ${scuba.modMeters} m`, subtitleFr: 'Calculateur Nitrox & paliers', icon: 'waves', tone: 'sky' },
          { id: 'devices', titleFr: 'Ordi Plongée (Au sec)', subtitleFr: 'Import carnet après sortie', icon: 'watch', tone: 'sky' },
          { id: 'gear', titleFr: 'Parachute, Ordi & Combi', subtitleFr: 'Contrôle bloc & détendeur', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Pas d’Avion 24h · 196', subtitleFr: 'Ni col >1000 m après plongée', icon: 'shield', tone: 'amber' },
        ],
        cockpitTitle: 'Carnet de Plongée',
        deviceAdvice: 'Téléphone laissé au sec sur le bateau : importe tes paramètres depuis ton ordinateur ou ta montre après la plongée.',
        safetyTitle: `Règle de décompression : attendre ${scuba.noFlyHoursRequired} h avant l’avion ou un col routier > 1 000 m`,
        safetyDetail: 'Contrôle binôme (Air, Gilet, Lest, Boucles) systématique avant la mise à l’eau.',
        veto: false,
        checklist: [
          'Check binôme complet : robinet ouvert, pression bloc, inflateur, lestage',
          'Mélange analysé si Nitrox et profondeur max réglée sur l’ordinateur',
          'Parachute de palier + dévidoir + couteau/cisaille accessibles',
        ],
        wearRule: 'Révision annuelle du détendeur et requalification réglementaire du bloc vérifiées',
        trophy: 'Carnet de Plongée',
        emergency: { label: 'CROSS Mer 196', tel: 'tel://196' },
      },
      ice_cold_swimming: {
        badge: `Eau Froide · ${waterC.toFixed(1)} °C · Max ${cold.maxUnacclimatizedMinutes} min`,
        status: cold.status,
        numericBadge: `${waterC.toFixed(1)} °C`,
        metrics: [
          { label: 'Temp. eau', value: `${waterC.toFixed(1)} °C` },
          { label: 'Durée max sûre', value: `${cold.maxUnacclimatizedMinutes} min` },
          { label: 'Veille sortie', value: `${cold.afterdropWatchMinutes} min` },
          { label: 'Vent sortie', value: `${Math.round(windKmh)} km/h` },
        ],
        specialMode: 'cold_water_timer',
        gearId: 'bouee_nage_eau_libre',
        gearDetail: 'Bonnet néoprène + Chaussons/Gants + Poncho chaud + Thermos boisson chaude',
        kpis: ['Durée eau (min)', 'Temp. eau (°C)', 'Réchauffement'],
        pulse: ['Accès facile', 'Eau glacée pure', 'Vent froid plage', 'Binôme présent'],
        tiles: [
          { id: 'conditions', titleFr: `Eau ${waterC.toFixed(1)}°C · Max ${cold.maxUnacclimatizedMinutes}m`, subtitleFr: 'Calculateur choc thermique', icon: 'snowflake', tone: cold.status === 'veto_red' ? 'red' : 'amber' },
          { id: 'devices', titleFr: 'Chrono Montre (Au sec)', subtitleFr: 'Alerte durée max immersion', icon: 'timer', tone: 'sky' },
          { id: 'gear', titleFr: 'Bonnet, Poncho & Thermos', subtitleFr: 'Vêtements faciles à enfiler', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Jamais Seul · Afterdrop', subtitleFr: 'Refroidissement 30 min après', icon: 'shield', tone: 'red' },
        ],
        cockpitTitle: 'Chrono Sécurité Eau Froide',
        deviceAdvice: 'Prépare tes habits dans l’ordre d’enfilage AVANT d’entrer dans l’eau : les doigts engourdis ne ferment plus les fermetures éclair.',
        safetyTitle: cold.headlineFr,
        safetyDetail: 'Ne jamais entrer seul, respirer calmement les 90 premières secondes, et se réchauffer doucement (pas de douche brûlante).',
        veto: cold.status === 'veto_red',
        checklist: [
          'Binôme présent sur la berge pendant toute l’immersion',
          'Entrée progressive sans plonger la tête (choc thermique respiratoire)',
          'Vêtements chauds amples + boisson chaude prêts à 2 mètres',
        ],
        wearRule: 'Vérifier l’état des coutures des gants et chaussons néoprène pour garder les extrémités isolées',
        trophy: 'Immersion Eau Froide',
        emergency: { label: 'Secours 112', tel: 'tel://112' },
      },
      freediving_snorkeling_spear: {
        badge: `Apnée & PMT · Eau ${waterC.toFixed(1)} °C · Vent ${Math.round(windKmh)} km/h`,
        status: gustKmh >= 38 ? 'caution_amber' : 'optimal_green',
        numericBadge: `${waterC.toFixed(1)} °C`,
        metrics: [
          { label: 'Eau surface', value: `${waterC.toFixed(1)} °C` },
          { label: 'Vent / Clapot', value: `${Math.round(windKmh)} km/h` },
          { label: 'Règle vitale', value: '1 en bas / 1 haut' },
          { label: 'Bouée signal', value: 'Obligatoire' },
        ],
        specialMode: 'cold_water_timer',
        gearId: 'kit_pmt_plongee_ordinateur',
        gearDetail: 'Masque + Tuba + Palmes + Bouée pavillon Alpha + Combinaison adaptée',
        kpis: ['Prof. max (m)', 'Apnées', 'Durée'],
        pulse: ['Eau cristalline', 'Visi trouble', 'Courant sensible', 'Belle faune'],
        tiles: [
          { id: 'conditions', titleFr: `Eau ${waterC.toFixed(1)}°C · Visi`, subtitleFr: `Vent ${Math.round(windKmh)} km/h`, icon: 'waves', tone: 'sky' },
          { id: 'devices', titleFr: 'Montre Apnée (Au sec)', subtitleFr: 'Temps surface ≥ 2× apnée', icon: 'watch', tone: 'sky' },
          { id: 'gear', titleFr: 'Bouée, Masque & Palmes', subtitleFr: 'Ceinture largage rapide', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Binôme Surface & 196', subtitleFr: 'Jamais d’hyperventilation', icon: 'shield', tone: 'red' },
        ],
        cockpitTitle: 'Journal Apnée & Exploration',
        deviceAdvice: 'Téléphone au sec sur le rivage ou dans une bouée étanche ; utilise la montre pour respecter le temps de récupération.',
        safetyTitle: 'Règle absolue : un binôme surveille en surface pendant que l’autre descend',
        safetyDetail: 'Ne jamais hyperventiler avant une descente (risque de syncope sans prévenir) ; bouée de signalisation obligatoire.',
        veto: false,
        checklist: [
          'Surveillance alternée stricte : jamais les deux sous l’eau en même temps',
          'Bouée de signalisation bien visible des embarcations',
          'Temps de récupération en surface au moins double du temps d’apnée',
        ],
        wearRule: 'Rincer masque, palmes et combinaison à l’eau douce ; vérifier le largage rapide de la ceinture',
        trophy: 'Sortie Apnée & PMT',
        emergency: { label: 'CROSS Mer 196', tel: 'tel://196' },
      },
      packraft: {
        badge: `Packraft · Débit ${discharge.toFixed(1)} m³/s · Terre + Rivière`,
        status: discharge > 30 || rain24 >= 15 ? 'veto_red' : 'optimal_green',
        numericBadge: `${discharge.toFixed(1)} m³/s`,
        metrics: [
          { label: 'Débit rivière', value: `${discharge.toFixed(1)} m³/s` },
          { label: 'Pluie 24h', value: `${rain24} mm` },
          { label: 'Eau estimée', value: `${Math.max(8, Math.round(tempC - 3))} °C` },
          { label: 'Vent vallée', value: `${Math.round(windKmh)} km/h` },
        ],
        specialMode: 'hiking_naismith_water',
        gearId: 'packraft_tpu_ultraleger',
        gearDetail: 'Packraft TPU + Pagaie 4 brins + Gilet flottaison + Casque (eau vive) + Patchs TPU',
        kpis: ['Distance (km)', 'D+ Marche', 'Rivière (km)'],
        pulse: ['Niveau d’eau top', 'Branches / Embâcle', 'Mise à l’eau facile', 'Courant fort'],
        tiles: [
          { id: 'conditions', titleFr: `Débit ${discharge.toFixed(1)} m³/s`, subtitleFr: `Pluie 24h ${rain24} mm · Vent ${Math.round(windKmh)}`, icon: 'waves', tone: discharge > 30 ? 'red' : 'sky' },
          { id: 'devices', titleFr: 'GPS Pochette Étanche', subtitleFr: 'Marche + Navigation liés', icon: 'compass', tone: 'green' },
          { id: 'gear', titleFr: 'Packraft, Gilet & Patchs', subtitleFr: 'Sac gonfleur · Pagaie 4 brins', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Gilet & Repérage Rapides', subtitleFr: 'Rappels / Embâcles · 112', icon: 'shield', tone: 'amber' },
        ],
        cockpitTitle: 'Expédition Amphibie Packraft',
        deviceAdvice: 'Téléphone dans une pochette étanche flottante avec dragonne pour enregistrer la marche et la rivière d’une traite.',
        safetyTitle: 'Toujours reconnaître à pied un rapide ou un barrage avant de s’engager',
        safetyDetail: 'Gilet d’aide à la flottabilité obligatoire sur l’eau + kit de réparation rapide TPU accessible.',
        veto: discharge > 35,
        checklist: [
          'Gilet de flottabilité ajusté + sifflet + casque dès classe II',
          'Repérer les embâcles (arbres couchés) et déversoirs/barrages à porter',
          'Kit de réparation patchs TPU + briquet/adhésif étanche dans le sac',
        ],
        wearRule: 'Sécher le packraft à l’ombre avant pliage et vérifier l’étanchéité de la valve',
        trophy: 'Aventure Packraft',
        emergency: { label: 'Secours 112', tel: 'tel://112' },
      },
      canoe_bivouac: {
        badge: `Canoë-Bivouac · Débit ${discharge.toFixed(1)} m³/s · Vent ${Math.round(windKmh)} km/h`,
        status: discharge > 35 || gustKmh >= 45 ? 'caution_amber' : 'optimal_green',
        numericBadge: `${discharge.toFixed(1)} m³/s`,
        metrics: [
          { label: 'Débit rivière', value: `${discharge.toFixed(1)} m³/s` },
          { label: 'Vent', value: `${Math.round(windKmh)} km/h` },
          { label: 'Nuit bivouac', value: `${(tempC - 6).toFixed(0)} °C` },
          { label: 'Coucher soleil', value: sunsetLabel },
        ],
        specialMode: 'hiking_naismith_water',
        gearId: 'sac_etanche_drybag',
        gearDetail: 'Bidons/Sacs étanches attachés + Gilet + Pagaie secours + Chapeau + Eau 2 L',
        kpis: ['Distance (km)', 'Vitesse (km/h)', 'Étapes'],
        pulse: ['Rivière navigable', 'Peu d’eau (grattage)', 'Plage bivouac OK', 'Barrage à porter'],
        tiles: [
          { id: 'conditions', titleFr: `Débit ${discharge.toFixed(1)} · ${Math.round(tempC)}°C`, subtitleFr: `Nuit ${(tempC - 6).toFixed(0)}°C · Soleil ${sunsetLabel}`, icon: 'waves', tone: 'sky' },
          { id: 'devices', titleFr: 'GPS Étanche & Batterie', subtitleFr: 'Repérage plages & barrages', icon: 'compass', tone: 'green' },
          { id: 'gear', titleFr: 'Sacs Étanches & Gilet', subtitleFr: 'Attachés au canoë · Eau', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Barrages & Bivouac 112', subtitleFr: 'Rappels mortels · Porter', icon: 'shield', tone: 'amber' },
        ],
        cockpitTitle: 'Descente Canoë-Bivouac',
        deviceAdvice: 'Attache tes sacs étanches au canoë : en cas de dessalage, tout reste solidaire de l’embarcation.',
        safetyTitle: 'Ne jamais franchir un barrage ou seuil en béton (rappel d’eau dangereux) : porter par la berge',
        safetyDetail: 'Vérifier les zones de bivouac autorisées le long de la rivière et embarquer une réserve d’eau potable.',
        veto: false,
        checklist: [
          'Gilet de flottabilité porté + chaussures fermées qui tiennent dans l’eau',
          'Bidons et sacs étanches solidement amarrés dans le canoë',
          'Chapeau, crème solaire et 2 L d’eau potable (la réverbération brûle vite)',
        ],
        wearRule: 'Vérifier les joints des bidons étanches et les sangles d’amarrage avant embarquement',
        trophy: 'Itinérance Canoë-Bivouac',
        emergency: { label: 'Secours 112', tel: 'tel://112' },
      },
      wild_swimming_hot_springs: {
        badge: `Sources & Vasques · Air ${Math.round(tempC)} °C · ${groundStateLabel(rain24, rain72)}`,
        status: rain24 >= 12 ? 'caution_amber' : 'optimal_green',
        numericBadge: `${Math.round(tempC)} °C`,
        metrics: [
          { label: 'Air extérieur', value: `${tempC.toFixed(1)} °C` },
          { label: 'Eau estimée', value: `${Math.max(10, Math.round(tempC - 3))} °C` },
          { label: 'Pluie 24h', value: `${rain24} mm` },
          { label: 'Coucher soleil', value: sunsetLabel },
        ],
        specialMode: 'cold_water_timer',
        gearId: 'serviette_microfibre_rapide',
        gearDetail: 'Chaussures d’eau adhérentes + Serviette microfibre + Couche chaude + Zéro savon',
        kpis: ['Approche (km)', 'D+ (m)', 'Durée'],
        pulse: ['Eau claire propre', 'Spot calme', 'Rochers glissants', 'Courant fort'],
        tiles: [
          { id: 'conditions', titleFr: `Air ${Math.round(tempC)}°C · Eau douce`, subtitleFr: `Pluie 24h ${rain24} mm`, icon: 'droplets', tone: 'sky' },
          { id: 'devices', titleFr: 'GPS Approche & Repères', subtitleFr: 'Garder le spot discret', icon: 'compass', tone: 'green' },
          { id: 'gear', titleFr: 'Chaussures Eau & Serviette', subtitleFr: 'Couche chaude après bain', icon: 'backpack', tone: 'green' },
          { id: 'safety', titleFr: 'Sonder & Zéro Savon', subtitleFr: 'Respect rivière · 112', icon: 'shield', tone: 'green' },
        ],
        cockpitTitle: 'Exploration Vasques & Sources',
        deviceAdvice: 'Marche d’approche suivie au GPS ; pense à régler ta sortie en privé si tu protèges un coin naturel fragile.',
        safetyTitle: 'Toujours vérifier la profondeur et les rochers immergés avant de plonger',
        safetyDetail: 'Ne jamais utiliser de savon ni de crème solaire chimique dans les vasques et torrents de montagne.',
        veto: false,
        checklist: [
          'Entrer doucement pour vérifier la température et la profondeur réelle',
          'Chaussures d’eau pour éviter les coupures sur rochers glissants',
          'Zéro savon, zéro déchet : préserver la faune aquatique',
        ],
        wearRule: 'Rincer et sécher les chaussures d’eau pour éviter les odeurs et préserver la gomme',
        trophy: 'Baignade Naturelle',
        emergency: { label: 'Secours 112', tel: 'tel://112' },
      },
    };

    const aq = aquaConfigs[slug] ?? aquaConfigs.swim_open_water;
    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['elev_gain_dplus'],
      instrumentKind: 'water_thermal_depth',
      instrumentData: {
        waterTempC: waterC,
        primaryValueFr: aq.numericBadge,
        secondaryLabelFr: aq.metrics[1]?.value ?? '',
        status: aq.status,
      },
      preflightTiles: aq.tiles,
      spotConditionBadge: {
        labelFr: aq.badge,
        status: aq.status,
        numericBadge: aq.numericBadge,
      },
      liveEyePreview: {
        titleFr: `Conditions Eau · ${spec.identity.shortLabelFr}`,
        subtitleFr: aq.safetyTitle,
        specialMode: aq.specialMode,
        metrics: aq.metrics,
      },
      gearOfTheDayPill: resolveGear(aq.gearId, aq.gearDetail),
      sessionPrimaryKpis: aq.kpis,
      safetyRedFlagBanner: {
        status: aq.status,
        titleFr: aq.safetyTitle,
        detailFr: aq.safetyDetail,
        system0Veto: aq.veto,
      },
      communitySpotPulse: aq.pulse,
      shareTrophyCard: {
        badgeTitleFr: aq.trophy,
        primaryStatLabelFr: aq.kpis[0],
        secondaryStatLabelFr: aq.kpis[1],
      },
      specialtyContext: {
        familyCockpitTitleFr: aq.cockpitTitle,
        familyCockpitMetrics: aq.metrics.slice(0, 3),
        deviceAdviceFr: aq.deviceAdvice,
        safetyChecklistFr: aq.checklist,
        wearRuleFr: aq.wearRule,
        emergencyNumber: aq.emergency,
      },
    };
  }

  // =========================================================================
  // 4. SURF, VENT, VOILE, PAGAIE & VOL LIBRE (`nautical_wind_glide` — 15 disciplines)
  // =========================================================================
  if (slug === 'surf_shortboard_longboard' || slug === 'bodyboard_bodysurf' || slug === 'surf_foil_downwind') {
    const isBody = slug === 'bodyboard_bodysurf';
    const isFoil = slug === 'surf_foil_downwind';
    const surf = computeSurfEnergyAndStars({
      swellHeightM: env.swellHeightM ?? 1.4,
      swellPeriodS: env.swellPeriodS ?? 12,
      windKmh,
      windRelativeToShoreDeg: env.windRelativeToShoreDeg ?? 155,
      waterTempC: waterC,
      beachSlopeTan: isBody ? 0.085 : 0.05,
    });
    const status: SafetySignalStatus =
      surf.energyKj > 650 ? 'caution_amber' : surf.solidStars >= 3 ? 'optimal_green' : 'caution_amber';

    return {
      slugId: slug,
      labelFr: spec.identity.labelFr,
      captureArchetype: capture.archetype,
      captureArchetypeLabelFr: capture.labelFr,
      captureArchetypeHintFr: capture.hintFr,
      forbiddenMetrics: ['elev_gain_dplus', 'min_per_km'],
      instrumentKind: 'surf_swell_wave',
      instrumentData: {
        energyKj: surf.energyKj,
        solidStars: surf.solidStars,
        windQualityLabel: surf.windQualityLabel,
      },
      preflightTiles: [
        {
          id: 'conditions',
          titleFr: `${surf.energyKj} kJ · ${surf.windQualityLabel}`,
          subtitleFr: `Houle ${(env.swellHeightM ?? 1.4).toFixed(1)} m · ${(env.swellPeriodS ?? 12).toFixed(0)} s`,
          icon: 'waves',
          tone: status === 'optimal_green' ? 'green' : 'amber',
        },
        {
          id: 'devices',
          titleFr: isFoil ? 'Montre & Pochette Étanche' : 'Montre / Au sec',
          subtitleFr: 'Téléphone laissé hors de l’eau',
          icon: 'watch',
          tone: 'sky',
        },
        {
          id: 'gear',
          titleFr: surf.wetsuitLabel.split(' ')[0] + ' ' + (surf.wetsuitLabel.split(' ')[1] ?? ''),
          subtitleFr: isFoil ? 'Leash foil + Casque + Impact' : surf.waxLabel,
          icon: 'backpack',
          tone: 'green',
        },
        {
          id: 'safety',
          titleFr: 'Baïnes & CROSS 196',
          subtitleFr: 'Priorité pic · Courants',
          icon: 'shield',
          tone: surf.energyKj > 450 ? 'amber' : 'green',
        },
      ],
      spotConditionBadge: {
        labelFr: `${isFoil ? 'Foil' : isBody ? 'Bodyboard' : 'Surf'} · ${surf.energyKj} kJ · ${surf.windQualityLabel}`,
        status,
        solidStars: surf.solidStars,
        fadedStars: surf.fadedStars,
        numericBadge: `${surf.energyKj} kJ`,
      },
      liveEyePreview: {
        titleFr: `Houle, Vent & Néoprène · ${spec.identity.shortLabelFr}`,
        subtitleFr: `${surf.breakerType} · Eau ${waterC.toFixed(1)} °C`,
        publicWebcamLabelFr:
          (env.publicWebcamsCount ?? 0) > 0
            ? `${env.publicWebcamsCount} webcam${(env.publicWebcamsCount ?? 0) > 1 ? 's' : ''} publique${(env.publicWebcamsCount ?? 0) > 1 ? 's' : ''}`
            : 'Vérifier les conditions visuelles sur la plage',
        publicWebcamUrl: env.publicWebcamUrl ?? null,
        specialMode: 'cold_water_timer',
        metrics: [
          { label: 'Houle', value: `${(env.swellHeightM ?? 1.4).toFixed(1)} m · ${(env.swellPeriodS ?? 12).toFixed(0)} s` },
          { label: 'Puissance', value: `${surf.energyKj} kJ` },
          { label: 'Vent', value: `${Math.round(windKmh)} km/h` },
          { label: 'Eau', value: `${waterC.toFixed(1)} °C` },
        ],
      },
      gearOfTheDayPill: resolveGear(
        isFoil ? 'foil_complet_mat_aile' : isBody ? 'planche_bodyboard_pe_pp' : 'planche_surf_quiver',
        `${surf.wetsuitLabel} · ${surf.waxLabel}`,
      ),
      sessionPrimaryKpis: ['Vagues surfées', 'Vitesse (nds)', 'Durée'],
      safetyRedFlagBanner: {
        status: surf.energyKj > 550 ? 'caution_amber' : 'optimal_green',
        titleFr: isFoil
          ? 'Foil : garder ses distances au pic · Casque & gilet impact conseillés'
          : `Observer les courants de baïne 5 min avant la mise à l’eau (${surf.energyKj} kJ)`,
        detailFr: 'En cas de courant vers le large, ne pas lutter de face : dériver latéralement puis revenir par les mousses.',
        system0Veto: false,
      },
      communitySpotPulse: ['Glassy propre', 'Offshore calé', 'Courant fort', 'Monde au pic'],
      shareTrophyCard: {
        badgeTitleFr: isFoil ? 'Session Surf Foil' : isBody ? 'Session Bodyboard' : 'Session Surf',
        primaryStatLabelFr: 'Vagues surfées',
        secondaryStatLabelFr: `${surf.energyKj} kJ · ${surf.windQualityLabel}`,
      },
      specialtyContext: {
        familyCockpitTitleFr: `Journal ${spec.identity.shortLabelFr}`,
        familyCockpitMetrics: [
          { label: 'Houle', value: `${(env.swellHeightM ?? 1.4).toFixed(1)} m` },
          { label: 'Énergie', value: `${surf.energyKj} kJ` },
          { label: 'Eau', value: `${waterC.toFixed(0)} °C` },
        ],
        deviceAdviceFr: 'Laisse ton téléphone au sec : enregistre tes vagues à la montre ou complète ton journal à la sortie.',
        safetyChecklistFr: [
          'Observer le plan d’eau 5 minutes (courants, baïnes, chenal d’entrée)',
          'Vérifier l’état du leash et de la cordelette avant d’aller à l’eau',
          'Respecter la priorité du surfeur le plus proche du pic',
        ],
        wearRuleFr: 'Rincer combinaison et leash à l’eau douce ; remplacer tout leash entaillé',
        emergencyNumber: { label: 'CROSS Mer 196', tel: 'tel://196' },
      },
    };
  }

  const windSizing = computeWindFoilKiteSizing({
    windKnots,
    gustKnots,
    isOffshoreWind: Boolean(env.isOffshoreWind),
  });

  const windConfigs: Record<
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
      veto: boolean;
      checklist: string[];
      wearRule: string;
      trophy: string;
      emergency: { label: string; tel: string };
      primaryWindLabel: string;
    }
  > = {
    kitesurf: {
      badge: `Kitesurf · ${windKnots}–${gustKnots} nds · Aile ${windSizing.kiteSizeM2} m²`,
      status: windSizing.status,
      numericBadge: `Aile ${windSizing.kiteSizeM2} m²`,
      metrics: [
        { label: 'Vent / Rafales', value: `${windKnots} / ${gustKnots} nds` },
        { label: 'Aile conseillée', value: `${windSizing.kiteSizeM2} m²` },
        { label: 'Eau', value: `${waterC.toFixed(1)} °C` },
        { label: 'Écart rafales', value: `+${windSizing.gustSpreadKnots} nds` },
      ],
      specialMode: 'wind_sail_sizing',
      gearId: 'aile_kitesurf_gonflable',
      gearDetail: `Aile ${windSizing.kiteSizeM2} m² + Harnais + Coupe-lignes + Gilet impact`,
      kpis: ['Vitesse (nds)', 'Distance (MN)', 'Sauts / Vmax'],
      pulse: ['Vent stable top', 'Rafaleux', 'Offshore (danger)', 'Plan d’eau flat'],
      tiles: [
        { id: 'conditions', titleFr: `${windKnots}–${gustKnots} nds · ${windSizing.kiteSizeM2} m²`, subtitleFr: 'Calculateur taille d’aile', icon: 'wind', tone: windSizing.status === 'veto_red' ? 'red' : 'sky' },
        { id: 'devices', titleFr: 'Montre / Pochette Étanche', subtitleFr: 'Vitesse nœuds & bords', icon: 'watch', tone: 'sky' },
        { id: 'gear', titleFr: `Aile ${windSizing.kiteSizeM2} m² & Harnais`, subtitleFr: 'Coupe-lignes · Combi', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Largueur & CROSS 196', subtitleFr: 'Jamais seul en offshore', icon: 'shield', tone: windSizing.status === 'veto_red' ? 'red' : 'amber' },
      ],
      cockpitTitle: 'Navigation Kitesurf',
      deviceAdvice: 'Montre GPS ou téléphone en pochette étanche sécurisée dans la combinaison : enregistre ta vitesse en nœuds.',
      safetyTitle: windSizing.warningFr ?? 'Tester le largueur rapide avant chaque décollage et dégager sous le vent',
      safetyDetail: 'Ne jamais décoller avec un vent venant de terre (offshore) sans bateau de sécurité.',
      veto: windSizing.status === 'veto_red',
      checklist: [
        'Test du système de largage rapide (quick-release) avant de gréer',
        'Vérifier les lignes (zéro nœud), le coupe-lignes et le sens du vent',
        'Zone dégagée sous le vent avant décollage assisté',
      ],
      wearRule: 'Rincer la barre et vérifier l’usure des lignes et du border-choquer après chaque session',
      trophy: 'Session Kitesurf',
      emergency: { label: 'CROSS Mer 196', tel: 'tel://196' },
      primaryWindLabel: `${windSizing.kiteSizeM2} m²`,
    },
    wingfoil: {
      badge: `Wingfoil · ${windKnots}–${gustKnots} nds · Wing ${windSizing.wingSizeM2} m²`,
      status: windSizing.status,
      numericBadge: `Wing ${windSizing.wingSizeM2} m²`,
      metrics: [
        { label: 'Vent / Rafales', value: `${windKnots} / ${gustKnots} nds` },
        { label: 'Wing conseillée', value: `${windSizing.wingSizeM2} m²` },
        { label: 'Eau', value: `${waterC.toFixed(1)} °C` },
        { label: 'Clapot', value: `${(env.swellHeightM ?? 0.6).toFixed(1)} m` },
      ],
      specialMode: 'wind_sail_sizing',
      gearId: 'wing_gonflable_foil',
      gearDetail: `Wing ${windSizing.wingSizeM2} m² + Casque + Gilet impact + Double leash (wing & planche)`,
      kpis: ['Vitesse (nds)', 'Distance (MN)', 'Vol foil'],
      pulse: ['Vent régulier', 'Houle freefly', 'Algues sur foil', 'Vent trop mou'],
      tiles: [
        { id: 'conditions', titleFr: `${windKnots}–${gustKnots} nds · ${windSizing.wingSizeM2} m²`, subtitleFr: 'Dimensionnement wing', icon: 'wind', tone: windSizing.status === 'veto_red' ? 'red' : 'sky' },
        { id: 'devices', titleFr: 'Montre GPS Nœuds', subtitleFr: 'Suivi bords & Vmax', icon: 'watch', tone: 'sky' },
        { id: 'gear', titleFr: `Wing ${windSizing.wingSizeM2} m² & Casque`, subtitleFr: 'Gilet impact · Double leash', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Protection Foil & 196', subtitleFr: 'Chuter loin de l’aile avant', icon: 'shield', tone: 'amber' },
      ],
      cockpitTitle: 'Navigation Wingfoil',
      deviceAdvice: 'Suivi au poignet en nœuds : le téléphone reste au sec ou en pochette étanche flottante sous le gilet.',
      safetyTitle: windSizing.warningFr ?? 'Casque + gilet impact recommandés : le foil coupe sous l’eau',
      safetyDetail: 'S’assurer d’avoir suffisamment de fond avant de lancer le vol et garder son leash vérifié.',
      veto: windSizing.status === 'veto_red',
      checklist: [
        'Serrage complet de la visserie du mât, du fuselage et des ailes du foil',
        'Casque, gilet impact et double leash (poignet/taille + cheville) attachés',
        'Profondeur vérifiée au départ (bancs de sable / rochers)',
      ],
      wearRule: 'Rincer la visserie inox du foil à l’eau douce et vérifier la pression de la wing',
      trophy: 'Session Wingfoil',
      emergency: { label: 'CROSS Mer 196', tel: 'tel://196' },
      primaryWindLabel: `${windSizing.wingSizeM2} m²`,
    },
    windsurf: {
      badge: `Windsurf · ${windKnots}–${gustKnots} nds · Voile ${windSizing.windsurfSailM2} m²`,
      status: windSizing.status,
      numericBadge: `Voile ${windSizing.windsurfSailM2} m²`,
      metrics: [
        { label: 'Vent / Rafales', value: `${windKnots} / ${gustKnots} nds` },
        { label: 'Voile conseillée', value: `${windSizing.windsurfSailM2} m²` },
        { label: 'Eau', value: `${waterC.toFixed(1)} °C` },
        { label: 'Écart rafales', value: `+${windSizing.gustSpreadKnots} nds` },
      ],
      specialMode: 'wind_sail_sizing',
      gearId: 'combinaison_neoprene',
      gearDetail: `Voile ${windSizing.windsurfSailM2} m² + Combinaison adaptée + Harnais + Bout de secours`,
      kpis: ['Vitesse (nds)', 'Distance (MN)', 'Vmax 10s'],
      pulse: ['Plan d’eau glissant', 'Clapot formé', 'Vent établi', 'Grain / Rafales'],
      tiles: [
        { id: 'conditions', titleFr: `${windKnots}–${gustKnots} nds · ${windSizing.windsurfSailM2} m²`, subtitleFr: 'Calculateur surface voile', icon: 'wind', tone: 'sky' },
        { id: 'devices', titleFr: 'Montre Vmax Nœuds', subtitleFr: 'Records 500 m & Alpha', icon: 'watch', tone: 'sky' },
        { id: 'gear', titleFr: `Voile ${windSizing.windsurfSailM2} m² & Combi`, subtitleFr: 'Harnais · Bout de secours', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Dérive & CROSS 196', subtitleFr: 'Rester sur le flotteur si casse', icon: 'shield', tone: 'amber' },
      ],
      cockpitTitle: 'Navigation Windsurf',
      deviceAdvice: 'Enregistre tes bords en nœuds au poignet : les meilleurs runs 10 s et 500 m sont calculés à l’arrivée.',
      safetyTitle: windSizing.warningFr ?? 'En cas de casse, ne jamais abandonner sa planche (c’est ta meilleure bouée)',
      safetyDetail: 'Contrôler le diabolo de pied de mât et les bouts d’amure avant de quitter le bord.',
      veto: windSizing.status === 'veto_red',
      checklist: [
        'Contrôler l’état du diabolo caoutchouc de pied de mât et des bouts',
        'Vérifier la direction du vent (éviter de s’éloigner par vent de terre)',
        'Prévenir un proche de l’heure de retour prévue',
      ],
      wearRule: 'Remplacer les bouts usés et contrôler la fissure éventuelle du tendon de pied de mât',
      trophy: 'Session Windsurf',
      emergency: { label: 'CROSS Mer 196', tel: 'tel://196' },
      primaryWindLabel: `${windSizing.windsurfSailM2} m²`,
    },
    sailing: {
      badge: `Voile · Vent ${windKnots} nds (Raf. ${gustKnots}) · Eau ${waterC.toFixed(0)}°C`,
      status: gustKnots >= 28 ? 'caution_amber' : 'optimal_green',
      numericBadge: `${windKnots} nds`,
      metrics: [
        { label: 'Vent / Rafales', value: `${windKnots} / ${gustKnots} nds` },
        { label: 'Pression baro', value: `${env.surfacePressureHpa ?? 1015} hPa` },
        { label: 'Eau', value: `${waterC.toFixed(1)} °C` },
        { label: 'Coucher soleil', value: sunsetLabel },
      ],
      specialMode: 'wind_sail_sizing',
      gearId: 'gilet_flottaison_securite_eau',
      gearDetail: 'Gilet 150N + VHF canal 16 + Veste de quart + Lampe flash + Carte marine',
      kpis: ['SOG (nds)', 'Distance (MN)', 'Cap (°)'],
      pulse: ['Brise régulière', 'Mer formée', 'Mouillage abrité', 'Grain au large'],
      tiles: [
        { id: 'conditions', titleFr: `${windKnots}–${gustKnots} nds · ${env.surfacePressureHpa ?? 1015} hPa`, subtitleFr: 'Vent, houle & pression', icon: 'wind', tone: gustKnots >= 28 ? 'amber' : 'sky' },
        { id: 'devices', titleFr: 'GPS Marin & VHF 16', subtitleFr: 'Cap fond & milles nautiques', icon: 'compass', tone: 'sky' },
        { id: 'gear', titleFr: 'Gilet 150N & Veste Quart', subtitleFr: 'Harnais · Armement sécu', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Homme à la Mer · 196', subtitleFr: 'VHF Ch. 16 · CROSS Mer', icon: 'shield', tone: 'amber' },
      ],
      cockpitTitle: 'Navigation Voile & Croisière',
      deviceAdvice: 'Affiche la vitesse fond en nœuds (SOG), le cap et la distance en milles nautiques (MN).',
      safetyTitle: gustKnots >= 28 ? `Vent soutenu (${gustKnots} nds) : prendre un ris tôt avant le grain` : 'Veille VHF canal 16 et port du gilet dès la brise ou de nuit',
      safetyDetail: 'Vérifier les horaires de marée, courants et hauteurs d’eau avant d’entrer au port ou au mouillage.',
      veto: false,
      checklist: [
        'Bulletin météo marine côtière et horaires de marée consultés',
        'Gilets de sauvetage, VHF chargée (Ch. 16) et armement vérifiés',
        'Briefing équipage sur la manœuvre Homme à la Mer (MOB)',
      ],
      wearRule: 'Vérifier la date de péremption des fusées et des cartouches CO₂ des gilets automatiques',
      trophy: 'Navigation à la Voile',
      emergency: { label: 'CROSS / VHF 16 (196)', tel: 'tel://196' },
      primaryWindLabel: `${windKnots} nds`,
    },
    kayak_sea_lake: {
      badge: `Kayak Mer/Lac · Vent ${windKnots} nds · Eau ${waterC.toFixed(0)}°C`,
      status: gustKnots >= 20 ? 'caution_amber' : 'optimal_green',
      numericBadge: `${windKnots} nds`,
      metrics: [
        { label: 'Vent / Rafales', value: `${windKnots} / ${gustKnots} nds` },
        { label: 'Eau surface', value: `${waterC.toFixed(1)} °C` },
        { label: 'Clapot', value: `${(env.swellHeightM ?? 0.4).toFixed(1)} m` },
        { label: 'Coucher soleil', value: sunsetLabel },
      ],
      specialMode: 'cold_water_timer',
      gearId: 'gilet_flottaison_securite_eau',
      gearDetail: 'Gilet 50N + Jupe + Leash pagaie + Pompe écope + Pochette étanche VHF/Tel',
      kpis: ['Vitesse (nds)', 'Distance (MN)', 'Durée'],
      pulse: ['Mer d’huile', 'Vent de face', 'Crique abritée', 'Trafic bateaux'],
      tiles: [
        { id: 'conditions', titleFr: `Vent ${windKnots} nds · Eau ${waterC.toFixed(0)}°C`, subtitleFr: 'Clapot & courants côtiers', icon: 'waves', tone: gustKnots >= 20 ? 'amber' : 'sky' },
        { id: 'devices', titleFr: 'GPS Pochette Étanche', subtitleFr: 'Flottante sur le gilet', icon: 'compass', tone: 'sky' },
        { id: 'gear', titleFr: 'Gilet, Jupe & Leash', subtitleFr: 'Écope · Eau 1,5 L', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Division 245 & CROSS 196', subtitleFr: 'Distance abri · Sifflet', icon: 'shield', tone: 'amber' },
      ],
      cockpitTitle: 'Navigation Kayak Mer & Lac',
      deviceAdvice: 'Téléphone en pochette étanche flottante attachée sur le gilet (jamais libre au fond du kayak).',
      safetyTitle: gustKnots >= 20 ? `Rafales ${gustKnots} nds : longer les côtes abritées du vent de terre` : 'Toujours porter le gilet et attacher le leash de pagaie',
      safetyDetail: 'En mer, respecter la distance réglementaire d’un abri (300 m / 2 milles selon homologation du kayak).',
      veto: false,
      checklist: [
        'Gilet de flottabilité + sifflet + bout de remorquage + écope',
        'Vérifier les horaires de marée et le sens du vent (aller face au vent)',
        'Protection solaire, coupe-vent et 1,5 L d’eau à portée de main',
      ],
      wearRule: 'Rincer jupe, gilet et pagaie à l’eau douce pour éviter le blocage des clips par le sel',
      trophy: 'Sortie Kayak Mer & Lac',
      emergency: { label: 'CROSS Mer 196', tel: 'tel://196' },
      primaryWindLabel: `${windKnots} nds`,
    },
    kayak_whitewater: {
      badge: `Eau Vive · Débit ${discharge.toFixed(1)} m³/s · Pluie 24h ${rain24} mm`,
      status: discharge > 30 || rain24 >= 15 ? 'veto_red' : 'optimal_green',
      numericBadge: `${discharge.toFixed(1)} m³/s`,
      metrics: [
        { label: 'Débit rivière', value: `${discharge.toFixed(1)} m³/s` },
        { label: 'Pluie 24h', value: `${rain24} mm` },
        { label: 'Eau estimée', value: `${Math.max(7, Math.round(tempC - 4))} °C` },
        { label: 'Sécurité', value: 'Corde + Casque' },
      ],
      specialMode: 'cold_water_timer',
      gearId: 'gilet_flottaison_securite_eau',
      gearDetail: 'Casque eau vive + Gilet 70N + Corde de sécurité + Couteau + Chaussons néoprène',
      kpis: ['Distance (km)', 'Vitesse (km/h)', 'Durée'],
      pulse: ['Niveau top classe III', 'Gros niveau crue', 'Arbre en travers !', 'Embarquement OK'],
      tiles: [
        { id: 'conditions', titleFr: `Débit ${discharge.toFixed(1)} m³/s`, subtitleFr: `Pluie 24h ${rain24} mm`, icon: 'waves', tone: discharge > 30 ? 'red' : 'sky' },
        { id: 'devices', titleFr: 'Montre Étanche / Bidon', subtitleFr: 'Trace rivière au sec', icon: 'watch', tone: 'sky' },
        { id: 'gear', titleFr: 'Casque, Gilet & Corde', subtitleFr: 'Couteau · Néoprène', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Navigation en Groupe · 112', subtitleFr: 'Reconnaissance rapides', icon: 'shield', tone: discharge > 30 ? 'red' : 'amber' },
      ],
      cockpitTitle: 'Descente Eau Vive',
      deviceAdvice: 'Téléphone protégé dans un bidon étanche : suis la descente à la montre.',
      safetyTitle: discharge > 30 ? 'Débit très élevé : vérifier l’échelle de crue avant d’embarquer' : 'Ne jamais naviguer seul en eau vive (minimum 2 à 3 embarcations)',
      safetyDetail: 'Reconnaître de la berge tout passage inconnu ou encombré de branches.',
      veto: discharge > 35,
      checklist: [
        'Casque ajusté, gilet haute flottabilité et corde de lancer accessible',
        'Échelle de niveau d’eau et lâchers de barrage vérifiés',
        'Signaux main/sifflet convenus avec l’équipe avant le départ',
      ],
      wearRule: 'Vérifier les coutures du gilet, la coque du kayak et sécher la corde de sécurité',
      trophy: 'Descente Eau Vive',
      emergency: { label: 'Secours 112', tel: 'tel://112' },
      primaryWindLabel: `${discharge.toFixed(0)} m³/s`,
    },
    stand_up_paddle: {
      badge: `SUP · Vent ${Math.round(windKmh)} km/h · Eau ${waterC.toFixed(0)}°C`,
      status: windKmh >= 24 ? 'caution_amber' : 'optimal_green',
      numericBadge: `${Math.round(windKmh)} km/h`,
      metrics: [
        { label: 'Vent', value: `${Math.round(windKmh)} km/h` },
        { label: 'Eau', value: `${waterC.toFixed(1)} °C` },
        { label: 'Clapot', value: `${(env.swellHeightM ?? 0.3).toFixed(1)} m` },
        { label: 'Stabilité', value: windKmh <= 14 ? 'Glisse calme' : 'Clapot' },
      ],
      specialMode: 'cold_water_timer',
      gearId: 'gilet_flottaison_securite_eau',
      gearDetail: 'Leash adapté (droit ou rapide rivière) + Gilet ceinture + Pochette étanche + Eau',
      kpis: ['Distance (km)', 'Vitesse (km/h)', 'Durée'],
      pulse: ['Eau miroir 5★', 'Vent de face dur', 'Mise à l’eau facile', 'Courant fort'],
      tiles: [
        { id: 'conditions', titleFr: `Vent ${Math.round(windKmh)} km/h · ${waterC.toFixed(0)}°C`, subtitleFr: windKmh <= 14 ? 'Plan d’eau calme' : 'Attention prise au vent', icon: 'waves', tone: windKmh >= 24 ? 'amber' : 'sky' },
        { id: 'devices', titleFr: 'Montre ou Pochette Cou', subtitleFr: 'Trace & vitesse glisse', icon: 'watch', tone: 'sky' },
        { id: 'gear', titleFr: 'Leash, Gilet & Pagaie', subtitleFr: 'Pression 15 PSI · Eau', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Vent de Terre & 196', subtitleFr: 'Aller face au vent', icon: 'shield', tone: 'amber' },
      ],
      cockpitTitle: 'Balade Stand-Up Paddle',
      deviceAdvice: 'Pars toujours face au vent à l’aller pour rentrer tranquillement porté par le vent au retour.',
      safetyTitle: windKmh >= 24 ? 'Vent fort pour un SUP : rester près du bord et à genoux si rafales' : 'Port du leash obligatoire (et leash largage rapide en rivière)',
      safetyDetail: 'Un SUP dérive très vite par vent de terre : rester vigilant si le vent forcit.',
      veto: false,
      checklist: [
        'Planche gonflable à la bonne pression (15 PSI) + aileron verrouillé',
        'Leash attaché (cheville en mer/lac, ceinture largage rapide en rivière)',
        'Gilet d’aide à la flottabilité + pochette étanche',
      ],
      wearRule: 'Ne jamais laisser un SUP gonflable en plein soleil à 15 PSI sur la plage (risque surpression)',
      trophy: 'Sortie Stand-Up Paddle',
      emergency: { label: 'CROSS / 112', tel: 'tel://196' },
      primaryWindLabel: `${Math.round(windKmh)} km/h`,
    },
    rowing_outdoor: {
      badge: `Aviron · Vent ${Math.round(windKmh)} km/h · Split /500 m`,
      status: windKmh >= 28 ? 'caution_amber' : 'optimal_green',
      numericBadge: `${Math.round(windKmh)} km/h`,
      metrics: [
        { label: 'Vent bassin', value: `${Math.round(windKmh)} km/h` },
        { label: 'Eau', value: `${waterC.toFixed(1)} °C` },
        { label: 'Unité clé', value: 'min / 500 m' },
        { label: 'Plan d’eau', value: windKmh <= 12 ? 'Miroir' : 'Agité' },
      ],
      specialMode: 'indoor_zones_calc',
      gearId: 'gourde_classique_1l',
      gearDetail: 'Tenue ajustée + Gourde + Gilet selon règlement bassin + Feux si aube',
      kpis: ['Split /500 m', 'Cadence (cpm)', 'Distance (km)'],
      pulse: ['Bassin miroir 5★', 'Vagues péniches', 'Vent travers', 'Courant fort'],
      tiles: [
        { id: 'conditions', titleFr: windKmh <= 12 ? 'Bassin Miroir' : `Vent ${Math.round(windKmh)} km/h`, subtitleFr: `Eau ${waterC.toFixed(0)}°C · Courant`, icon: 'waves', tone: windKmh >= 28 ? 'amber' : 'sky' },
        { id: 'devices', titleFr: 'Support Coque & Cardio', subtitleFr: 'Split /500 m & cadence', icon: 'activity', tone: 'green' },
        { id: 'gear', titleFr: 'Tenue Ajustée & Eau', subtitleFr: 'Feux si sortie matinale', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Sens Navigation & 112', subtitleFr: 'Regarder derrière tous les 5 coups', icon: 'shield', tone: 'green' },
      ],
      cockpitTitle: 'Cockpit Aviron (/500 m)',
      deviceAdvice: 'Fixe le téléphone étanche face à toi sur la planche de pied pour lire en direct le split /500 m et la cadence.',
      safetyTitle: 'Navigation dos à la route : contrôler sa trajectoire tous les 5 coups de rame',
      safetyDetail: 'Respecter strictement le sens de circulation du bassin et la priorité aux embarcations lourdes.',
      veto: false,
      checklist: [
        'Sens de circulation du fleuve/bassin respecté (rive droite montante/descendante)',
        'Éclairage blanc obligatoire si sortie avant le lever du soleil',
        'Vérifier les bouchons de vidange et le serrage des dames de nage',
      ],
      wearRule: 'Rincer les coulisses et vérifier les talonnières de sécurité (libération rapide des pieds)',
      trophy: 'Sortie Aviron Outdoor',
      emergency: { label: 'Secours 112', tel: 'tel://112' },
      primaryWindLabel: '/500 m',
    },
    land_sand_yachting: {
      badge: `Char à Voile · Vent ${windKnots}–${gustKnots} nds · Plage`,
      status: gustKnots >= 35 ? 'caution_amber' : 'optimal_green',
      numericBadge: `${windKnots} nds`,
      metrics: [
        { label: 'Vent / Rafales', value: `${windKnots} / ${gustKnots} nds` },
        { label: 'Voile', value: `${windSizing.windsurfSailM2} m²` },
        { label: 'Plage', value: rain24 >= 4 ? 'Sable lourd' : 'Sable porteur' },
        { label: 'Coucher soleil', value: sunsetLabel },
      ],
      specialMode: 'wind_sail_sizing',
      gearId: 'lunettes_soleil_cat3_cat4',
      gearDetail: 'Casque + Lunettes anti-sable + Gants écoute + Coupe-vent étanche',
      kpis: ['Vitesse (km/h)', 'Distance (km)', 'Vmax'],
      pulse: ['Sable dur roulant', 'Vent travers top', 'Bâches d’eau', 'Plage fréquentée'],
      tiles: [
        { id: 'conditions', titleFr: `${windKnots}–${gustKnots} nds`, subtitleFr: 'Marée basse & sable dur', icon: 'wind', tone: 'sky' },
        { id: 'devices', titleFr: 'GPS Vmax & Bords', subtitleFr: 'Téléphone poche zippée', icon: 'gauge', tone: 'green' },
        { id: 'gear', titleFr: 'Casque, Lunettes & Gants', subtitleFr: 'Protection projections sable', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Priorité Piétons & 112', subtitleFr: 'Marée montante surveillée', icon: 'shield', tone: 'amber' },
      ],
      cockpitTitle: 'Vitesse Char à Voile',
      deviceAdvice: 'Glisse le téléphone dans une poche fermée : le sable fin raye les écrans et entre dans les ports.',
      safetyTitle: 'Priorité absolue aux piétons et surveiller la montée de la marée sur les bâches',
      safetyDetail: 'Port du casque et de lunettes protectrices obligatoire contre les projections de sable à haute vitesse.',
      veto: false,
      checklist: [
        'Horaires de marée basse vérifiés (fenêtre 2 h avant à 2 h après)',
        'Casque, lunettes couvrantes et gants d’écoute portés',
        'Zone réglementée respectée loin des baigneurs et dunes protégées',
      ],
      wearRule: 'Rincer roulements de roues, poulies et axes à l’eau douce après chaque session sur sable salé',
      trophy: 'Session Char à Voile',
      emergency: { label: 'Secours 112', tel: 'tel://112' },
      primaryWindLabel: `${windKnots} nds`,
    },
    paragliding_hike_fly: {
      badge: `Parapente · Vent ${Math.round(windKmh)} km/h (Raf. ${Math.round(gustKmh)}) · Plafond`,
      status: gustKmh >= 32 ? 'veto_red' : gustKmh >= 24 ? 'caution_amber' : 'optimal_green',
      numericBadge: `${Math.round(windKmh)} km/h`,
      metrics: [
        { label: 'Vent / Rafales', value: `${Math.round(windKmh)} / ${Math.round(gustKmh)} km/h` },
        { label: 'Pression baro', value: `${env.surfacePressureHpa ?? 1015} hPa` },
        { label: 'Nuages', value: `${Math.round(clouds)} %` },
        { label: 'Altitude zone', value: `${elevationM ?? 950} m` },
      ],
      specialMode: 'wind_sail_sizing',
      gearId: 'parachute_secours_vol_libre',
      gearDetail: 'Voile + Sellette + Secours plié (<12 mois) + Radio FFVL + Casque + Vario',
      kpis: ['Altitude (m)', 'Vario (m/s)', 'Distance XC'],
      pulse: ['Brise face calme', 'Thermiques doux', 'Trop fort déco !', 'Sous le vent'],
      tiles: [
        { id: 'conditions', titleFr: `Vent ${Math.round(windKmh)} / ${Math.round(gustKmh)} km/h`, subtitleFr: 'Aérologie, balises & plafond', icon: 'wind', tone: gustKmh >= 32 ? 'red' : 'sky' },
        { id: 'devices', titleFr: 'Alti-Vario & Radio FFVL', subtitleFr: 'Baro + Espaces aériens', icon: 'radio', tone: 'green' },
        { id: 'gear', titleFr: 'Voile, Secours & Casque', subtitleFr: 'Check pré-vol 5 points', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Espaces Aériens & 112', subtitleFr: 'Zones rapaces · Météo', icon: 'shield', tone: gustKmh >= 32 ? 'red' : 'amber' },
      ],
      cockpitTitle: 'Instruments Vol Libre',
      deviceAdvice: 'Téléphone sécurisé par dragonne sur le cockpit de sellette : suis ton altitude baro et les espaces aériens.',
      safetyTitle: gustKmh >= 32 ? 'VETO AÉROLOGIE : rafales trop fortes pour décoller en sécurité' : 'Check 5 points obligatoire avant de décoller (cuissardes, ventrale, casque, secours, aile)',
      safetyDetail: 'Consulter les balises vent réelles du décollage et de l’atterrissage ainsi que les zones aériennes actives (SUP AIP / NOTAM).',
      veto: gustKmh >= 35,
      checklist: [
        'Check 5 points : cuissardes, ventrale, casque, poignée secours, suspentes claires',
        'Balises vent décollage ET atterrissage cohérentes (pas de foehn ni rotor)',
        'Espaces aériens (TMA/CTR) et zones sensibles rapaces vérifiés',
      ],
      wearRule: 'Repliage du parachute de secours tous les 6 à 12 mois et contrôle porosité/calage voile tous les 2 ans',
      trophy: 'Vol Parapente / Hike & Fly',
      emergency: { label: 'PGHM / 112', tel: 'tel://112' },
      primaryWindLabel: `${Math.round(windKmh)} km/h`,
    },
    hang_gliding_sailplane: {
      badge: `Delta & Planeur · Vent ${Math.round(windKmh)} km/h · Thermiques`,
      status: gustKmh >= 42 ? 'caution_amber' : 'optimal_green',
      numericBadge: `${Math.round(windKmh)} km/h`,
      metrics: [
        { label: 'Vent / Rafales', value: `${Math.round(windKmh)} / ${Math.round(gustKmh)} km/h` },
        { label: 'Pression QNH', value: `${env.surfacePressureHpa ?? 1015} hPa` },
        { label: 'Nébulosité', value: `${Math.round(clouds)} %` },
        { label: 'Visibilité', value: `${Math.round((env.visibilityM ?? 10000) / 1000)} km` },
      ],
      specialMode: 'wind_sail_sizing',
      gearId: 'parachute_secours_vol_libre',
      gearDetail: 'Secours vérifié + Radio aéro + Alti-vario + FLARM/Balise + Eau',
      kpis: ['Altitude (m)', 'Finesse / Vitesse', 'Distance (km)'],
      pulse: ['Cumulus formés', 'Confluence active', 'Vent fort vallée', 'Terrain vache OK'],
      tiles: [
        { id: 'conditions', titleFr: `QNH ${env.surfacePressureHpa ?? 1015} · ${Math.round(windKmh)} km/h`, subtitleFr: `Visi ${Math.round((env.visibilityM ?? 10000) / 1000)} km · Plafond`, icon: 'wind', tone: 'sky' },
        { id: 'devices', titleFr: 'Vario, FLARM & Radio', subtitleFr: 'Trace IGC & espaces', icon: 'radio', tone: 'green' },
        { id: 'gear', titleFr: 'Secours, Harnais & Eau', subtitleFr: 'Check pré-vol complet', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Espaces & Champs Posés', subtitleFr: 'Toujours un terrain en vue', icon: 'shield', tone: 'amber' },
      ],
      cockpitTitle: 'Navigation Vol à Voile',
      deviceAdvice: 'Enregistrement trace baro/GPS en mode cockpit : garde toujours un terrain posable dans le cône de finesse.',
      safetyTitle: 'Toujours conserver un champ de poser dégagé dans son cône de finesse',
      safetyDetail: 'Vérifier les NOTAM / espaces aériens actifs et l’accrochage harnais (Hang Check) avant décollage.',
      veto: false,
      checklist: [
        'Hang Check / visite pré-vol complète de l’aile et des commandes',
        'NOTAM, zones militaires activées et QNH calés',
        'Radio, FLARM et batterie secours vérifiés',
      ],
      wearRule: 'Contrôle annuel des câbles, axes, voile et repliage du parachute de secours',
      trophy: 'Vol Delta / Planeur',
      emergency: { label: 'Secours Aéro / 112', tel: 'tel://112' },
      primaryWindLabel: `${Math.round(windKmh)} km/h`,
    },
    skydiving_wingsuit: {
      badge: `Chute & Wingsuit · Vent sol ${windKnots} nds · Nuages ${Math.round(clouds)}%`,
      status: windKnots >= 22 || clouds >= 85 ? 'caution_amber' : 'optimal_green',
      numericBadge: `${windKnots} nds`,
      metrics: [
        { label: 'Vent sol', value: `${windKnots} / ${gustKnots} nds` },
        { label: 'Nuages', value: `${Math.round(clouds)} %` },
        { label: 'Visibilité', value: `${Math.round((env.visibilityM ?? 10000) / 1000)} km` },
        { label: 'Pression QNH', value: `${env.surfacePressureHpa ?? 1015} hPa` },
      ],
      specialMode: 'wind_sail_sizing',
      gearId: 'parachute_secours_vol_libre',
      gearDetail: 'Sac-harnais + AAD allumé + Altimètre poignet + Alti sonore + Casque',
      kpis: ['Altitude larg.', 'Vitesse chute', 'Finesse'],
      pulse: ['Ciel dégagé top', 'Vent sol fort', 'Plafond bas', 'Zone poser claire'],
      tiles: [
        { id: 'conditions', titleFr: `Sol ${windKnots} nds · Ciel ${100 - Math.round(clouds)}%`, subtitleFr: 'Vent poser & plafond nuages', icon: 'wind', tone: windKnots >= 22 ? 'amber' : 'sky' },
        { id: 'devices', titleFr: 'Alti-Baro & Log Saut', subtitleFr: 'Téléphone sécurisé combinaison', icon: 'gauge', tone: 'green' },
        { id: 'gear', titleFr: 'Harnais, AAD & Altimètre', subtitleFr: 'Check 3 poignées', icon: 'backpack', tone: 'green' },
        { id: 'safety', titleFr: 'Check Binôme & AAD ON', subtitleFr: 'Altitude ouverture · 112', icon: 'shield', tone: 'amber' },
      ],
      cockpitTitle: 'Carnet Chute Libre & Wingsuit',
      deviceAdvice: 'Téléphone rangé dans une poche interne zippée : ne jamais tenir d’appareil à la main en saut.',
      safetyTitle: 'Vérifier l’allumage du déclencheur de sécurité (AAD) et le check matériel avant embarquement',
      safetyDetail: 'Respecter strictement les limites vent au sol du centre (DZ) et l’axe de séparation sous voile.',
      veto: false,
      checklist: [
        'Déclencheur AAD allumé et vérifié + réserve à jour de pliage',
        'Check 3 anneaux, sangles, poignées (principale, libération, secours) et casque',
        'Circuit d’atterrissage calé sur la manche à air avant de monter dans l’avion',
      ],
      wearRule: 'Respecter les échéances de repliage secours et révision AAD constructeurs',
      trophy: 'Saut Chute / Wingsuit',
      emergency: { label: 'DZ / Secours 112', tel: 'tel://112' },
      primaryWindLabel: `${windKnots} nds`,
    },
  };

  const w = windConfigs[slug] ?? windConfigs.sailing;
  return {
    slugId: slug,
    labelFr: spec.identity.labelFr,
    captureArchetype: capture.archetype,
    captureArchetypeLabelFr: capture.labelFr,
    captureArchetypeHintFr: capture.hintFr,
    forbiddenMetrics: ['min_per_km'],
    instrumentKind: 'nautical_wind_sail',
    instrumentData: {
      windKnots,
      gustKnots,
      windDirDeg: env.windDirectionDeg ?? 240,
      primaryLabelFr: w.primaryWindLabel,
      status: w.status,
    },
    preflightTiles: w.tiles,
    spotConditionBadge: {
      labelFr: w.badge,
      status: w.status,
      numericBadge: w.numericBadge,
    },
    liveEyePreview: {
      titleFr: `Vent & Plan d’Eau · ${spec.identity.shortLabelFr}`,
      subtitleFr: w.safetyTitle,
      specialMode: w.specialMode,
      metrics: w.metrics,
    },
    gearOfTheDayPill: resolveGear(w.gearId, w.gearDetail),
    sessionPrimaryKpis: w.kpis,
    safetyRedFlagBanner: {
      status: w.status,
      titleFr: w.safetyTitle,
      detailFr: w.safetyDetail,
      system0Veto: w.veto,
    },
    communitySpotPulse: w.pulse,
    shareTrophyCard: {
      badgeTitleFr: w.trophy,
      primaryStatLabelFr: w.kpis[0],
      secondaryStatLabelFr: w.kpis[1],
    },
    specialtyContext: {
      familyCockpitTitleFr: w.cockpitTitle,
      familyCockpitMetrics: w.metrics.slice(0, 3),
      deviceAdviceFr: w.deviceAdvice,
      safetyChecklistFr: w.checklist,
      wearRuleFr: w.wearRule,
      emergencyNumber: w.emergency,
    },
  };
}

function groundStateLabel(rain24: number, rain72: number): string {
  if (rain72 >= 16) return 'Sentiers humides';
  if (rain24 >= 3) return 'Sol frais';
  return 'Approche sèche';
}
