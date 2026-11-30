import type { ResolvedTripIntent } from './deductionEngine';
import type {
  TravelerDnaProfile,
  TravelerImplicitWish,
  UserFusionContext,
} from '../types';

export interface DispatchedStageActivity {
  title: string;
  badge: string;
  kind: 'activity_gem' | 'scenic_detour' | 'bivouac_spot' | 'petit_plaisir';
  costEur: number;
  freeAlternativeLabel: string;
  whyChosen: string;
  timeSlot?: string;
}

export interface DispatchedStageSeed {
  day: number;
  place: string;
  from: string | null;
  lat: number;
  lon: number;
  countryCode: string | null;
  regionTitle: string;
  move: string;
  distanceKm: number;
  elevationGainM: number;
  stayKind: 'bivouac' | 'refuge' | 'hebergement';
  stayName: string;
  note: string;
  dnaReason: string;
  dnaSourceTag: string | null;
  petitPlaisir: string | null;
  suggestedActivities: DispatchedStageActivity[];
}

interface AnchorStop {
  place: string;
  lat: number;
  lon: number;
  countryCode: string;
  baseKm: number;
  baseGainM: number;
  stayWild: string;
  stayRefuge: string;
  stayComfort: string;
  note: string;
  petitPlaisir: string;
  focusVariants: string[];
  activityTitle: string;
  activityBadge: string;
  activityKind: DispatchedStageActivity['kind'];
  activityCostEur: number;
  freeAlternative: string;
  whyChosen: string;
}

interface WorldRegionTrack {
  regionTitle: string;
  countryCode: string;
  defaultMove: string;
  stops: AnchorStop[];
}

const LAPLAND_DEST_RE = /\b(laponie|lapland|rovaniemi|inari|abisko|kiruna|troms[øo])\b/i;
const WORLD_TOUR_DEST_RE = /\b(tour\s+du\s+monde|world\s+tour|autour\s+du\s+monde|round\s+the\s+world)\b/i;

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function sourceTagFor(source: TravelerImplicitWish['source'] | null | undefined): string {
  switch (source) {
    case 'community_post':
      return "D'après ton post communauté";
    case 'comment':
      return "D'après ton commentaire communauté";
    case 'saved_post':
      return "D'après un post enregistré";
    case 'carnet':
      return "D'après ton carnet de voyage";
    case 'pokedex':
      return "D'après ton Pokédex";
    default:
      return "D'après ton profil LKDV";
  }
}

function resolveEffectiveArchetype(
  fusion: UserFusionContext,
  intent: ResolvedTripIntent
): TravelerDnaProfile['archetype'] {
  if (fusion.dna?.archetype) return fusion.dna.archetype;
  if (
    fusion.inferredProfile === 'aventurier' ||
    intent.activity === 'bivouac' ||
    intent.activity === 'trekking' ||
    intent.activity === 'mountaineering'
  ) {
    return fusion.inferredLevel === 'aguerri' ? 'sportif_engage' : 'explorateur_sauvage';
  }
  if (
    fusion.inferredProfile === 'touriste' ||
    intent.activity === 'cultural' ||
    intent.activity === 'citytrip'
  ) {
    return 'epicurien_culturel';
  }
  return 'polyvalent';
}

function resolveStayKind(
  intent: ResolvedTripIntent,
  archetype: TravelerDnaProfile['archetype'],
  tightBudget: boolean
): 'bivouac' | 'refuge' | 'hebergement' {
  if (intent.nights === 'bivouac') return 'bivouac';
  if (intent.nights === 'refuge') return 'refuge';
  if (tightBudget) {
    return archetype === 'explorateur_sauvage' || archetype === 'sportif_engage'
      ? 'bivouac'
      : 'refuge';
  }
  if (archetype === 'explorateur_sauvage') return 'bivouac';
  if (archetype === 'sportif_engage') return 'refuge';
  if (intent.nights === 'mixte') {
    return archetype === 'epicurien_culturel' ? 'hebergement' : 'refuge';
  }
  return 'hebergement';
}

function calibrateMetrics(
  baseKm: number,
  baseGainM: number,
  archetype: TravelerDnaProfile['archetype'],
  fusion: UserFusionContext,
  intent: ResolvedTripIntent
): { distanceKm: number; elevationGainM: number } {
  const archetypeScale: Record<
    TravelerDnaProfile['archetype'],
    { km: number; gain: number }
  > = {
    sportif_engage: { km: 1.32, gain: 1.4 },
    explorateur_sauvage: { km: 1.18, gain: 1.25 },
    polyvalent: { km: 1.0, gain: 1.0 },
    esthete_contemplatif: { km: 0.78, gain: 0.65 },
    epicurien_culturel: { km: 0.65, gain: 0.42 },
  };

  const paceScale =
    intent.pace === 'soutenu' ? 1.15 : intent.pace === 'tranquille' ? 0.82 : 1.0;

  let kalmanKmBoost = 1.0;
  let kalmanClimbBoost = 1.0;
  if (fusion.dna?.kalmanPace) {
    const flat = fusion.dna.kalmanPace.flatKmh;
    const climb = fusion.dna.kalmanPace.climbMPerHour;
    kalmanKmBoost = flat >= 5.2 ? 1.14 : flat <= 3.6 ? 0.85 : 1.0;
    kalmanClimbBoost = climb >= 480 ? 1.18 : climb <= 240 ? 0.78 : 1.0;
  }

  const distanceKm = Math.max(
    3,
    Math.round(baseKm * archetypeScale[archetype].km * paceScale * kalmanKmBoost)
  );
  const elevationGainM = Math.max(
    25,
    Math.round(baseGainM * archetypeScale[archetype].gain * paceScale * kalmanClimbBoost)
  );

  return { distanceKm, elevationGainM };
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

/* ========================================================================== *
 * 1. ITINÉRAIRE SUR-MESURE LAPONIE & ARC ARCTIQUE                            *
 * ========================================================================== */

const LAPLAND_ANCHORS: readonly AnchorStop[] = [
  {
    place: 'Rovaniemi — Crête boréale d’Ounasvaara',
    lat: 66.5039,
    lon: 25.7294,
    countryCode: 'FI',
    baseKm: 11,
    baseGainM: 220,
    stayWild: 'Cabane libre autiotupa d’Ounasvaara (0 €)',
    stayRefuge: 'Refuge nordique d’Ounasvaara',
    stayComfort: 'Chalet en bois rond Arctic TreeHouse',
    note: 'Mise en jambe sur les crêtes enneigées au bord du Cercle Polaire et repérage du ciel dégagé.',
    petitPlaisir: 'Sauna finlandais au feu de bois et infusion chaude aux myrtilles sauvages',
    focusVariants: [
      'Rovaniemi — Forêt boréale d’Ounasvaara',
      'Rovaniemi — Confluent de la Kemijoki & sentier arctique',
    ],
    activityTitle: 'Traversée raquettes sur les crêtes d’Ounasvaara',
    activityBadge: 'Arctique',
    activityKind: 'scenic_detour',
    activityCostEur: 0,
    freeAlternative: 'Sentier balisé en accès libre (Jokamiehenoikeus — 0 €)',
    whyChosen: 'Vue dégagée à 360° sur la taïga dès l’arrivée en Laponie',
  },
  {
    place: 'Parc National de Pyhä-Luosto — Crête d’Ukko-Luosto',
    lat: 67.1419,
    lon: 26.9061,
    countryCode: 'FI',
    baseKm: 14,
    baseGainM: 420,
    stayWild: 'Cabane libre autiotupa de Lampivaara (0 €)',
    stayRefuge: 'Cabane sauvage autiotupa de Pyhä-Luosto (0 €)',
    stayComfort: 'Lodge panoramique sous les pins de Luosto',
    note: 'Montée sur les tunturit glacés de Pyhä-Luosto, forêt ancienne et horizon nord sans pollution lumineuse.',
    petitPlaisir: 'Soupe chaude au saumon arctique et feu de camp sous abri laavu',
    focusVariants: [
      'Parc National de Pyhä-Luosto — Crête d’Ukko-Luosto',
      'Pyhä-Luosto — Canyon d’Isokuru & forêt primaire',
    ],
    activityTitle: 'Ascension douce du sommet d’Ukko-Luosto',
    activityBadge: 'Panorama',
    activityKind: 'scenic_detour',
    activityCostEur: 0,
    freeAlternative: 'Montée libre sur crête balisée & refuge de jour (0 €)',
    whyChosen: 'Crête arctique exposée plein nord idéale pour observer les lumières polaires',
  },
  {
    place: 'Saariselkä & Parc National Urho Kekkonen — Kaunispää',
    lat: 68.4196,
    lon: 27.4114,
    countryCode: 'FI',
    baseKm: 16,
    baseGainM: 460,
    stayWild: 'Cabane libre autiotupa d’Urho Kekkonen (0 €)',
    stayRefuge: 'Refuge sauvage autiotupa de Vellinsärpimä (0 €)',
    stayComfort: 'Écolodge nordique de Saariselkä avec sauna privé',
    note: 'Immersion profonde dans la toundra du parc Urho Kekkonen sur les pistes de rennes sauvages.',
    petitPlaisir: 'Sauna traditionnel suivi d’un bain de neige fraîche',
    focusVariants: [
      'Saariselkä & Parc Urho Kekkonen — Crête de Kaunispää',
      'Parc Urho Kekkonen — Vallée de Kiilopää & toundra',
    ],
    activityTitle: 'Piste sauvage des rennes dans Urho Kekkonen',
    activityBadge: 'Faune & toundra',
    activityKind: 'activity_gem',
    activityCostEur: 0,
    freeAlternative: 'Itinéraire libre dans le parc national + cabane de jour (0 €)',
    whyChosen: 'Un des territoires les plus préservés de Laponie pour croiser les rennes',
  },
  {
    place: 'Lac Inari — Belvédère ciel noir d’Otsamo',
    lat: 68.906,
    lon: 27.0275,
    countryCode: 'FI',
    baseKm: 13,
    baseGainM: 380,
    stayWild: 'Cabane libre autiotupa d’Otsamo (0 €)',
    stayRefuge: 'Cabane libre autiotupa du Lac Inari (0 €)',
    stayComfort: 'Guesthouse au bord du lac gelé d’Inari',
    note: 'Cœur du pays Sami au bord du lac Inari, ciel nocturne classé parmi les plus purs d’Europe.',
    petitPlaisir: 'Chocolat chaud fumant face au lac gelé et visite du patrimoine Sami',
    focusVariants: [
      'Lac Inari — Belvédère ciel noir d’Otsamo',
      'Inari — Île sacrée d’Ukko & rives gelées',
    ],
    activityTitle: 'Belvédère ciel noir du mont Otsamo face au lac Inari',
    activityBadge: 'Ciel noir',
    activityKind: 'scenic_detour',
    activityCostEur: 0,
    freeAlternative: 'Randonnée libre jusqu’à la cabane d’Otsamo (0 €)',
    whyChosen: 'Horizon dégagé sur 300° au-dessus du lac Inari pour les nuits arctiques',
  },
  {
    place: 'Abisko — Vallée de l’Abiskojåkka & Aurora Sky Ridge',
    lat: 68.3495,
    lon: 18.8312,
    countryCode: 'SE',
    baseKm: 15,
    baseGainM: 520,
    stayWild: 'Bivouac réglementé du Parc National d’Abisko (0 €)',
    stayRefuge: 'Station de montagne STF Abisko Turiststation',
    stayComfort: 'Lodge panoramique d’Abisko face à Lapporten',
    note: 'Microclimat sec du "Blue Hole" d’Abisko offrant le taux de ciel dégagé le plus élevé de l’Arctique.',
    petitPlaisir: 'Fika suédois (kanelbulle chaude & café) au retour du canyon',
    focusVariants: [
      'Abisko — Canyon de l’Abiskojåkka & Aurora Sky Ridge',
      'Abisko — Porte de Lapporten & début du Kungsleden',
    ],
    activityTitle: 'Affût céleste au pied de la vallée de Lapporten',
    activityBadge: 'Blue Hole',
    activityKind: 'activity_gem',
    activityCostEur: 0,
    freeAlternative: 'Crête libre hors lumières au bord du lac Torneträsk (0 €)',
    whyChosen: 'Microclimat unique d’Abisko maximisant les chances de ciel clair',
  },
  {
    place: 'Kiruna & Nikkaluokta — Vallée du Kebnekaise',
    lat: 67.8558,
    lon: 20.2253,
    countryCode: 'SE',
    baseKm: 17,
    baseGainM: 490,
    stayWild: 'Bivouac hivernal vallée de Láddjuvággi (0 €)',
    stayRefuge: 'Refuge STF Nikkaluokta',
    stayComfort: 'Hôtel nordique de Kiruna & sauna panoramique',
    note: 'Vallée glaciaire menant vers le plus haut sommet de Suède au cœur de la Laponie sauvage.',
    petitPlaisir: 'Bouillon chaud lapon au coin du poêle après la traversée',
    focusVariants: [
      'Nikkaluokta — Vallée glaciaire du Kebnekaise',
      'Kiruna — Plateau de Jukkasjärvi & rivière Torne',
    ],
    activityTitle: 'Exploration de la vallée glaciaire de Nikkaluokta',
    activityBadge: 'Haute Laponie',
    activityKind: 'activity_gem',
    activityCostEur: 0,
    freeAlternative: 'Piste nordique libre vers le lac Láddjujávri (0 €)',
    whyChosen: 'Grands volumes alpins et ambiance expédition polaire accessible',
  },
  {
    place: 'Tromsø & Alpes de Lyngen — Fjords arctiques',
    lat: 69.6492,
    lon: 18.9553,
    countryCode: 'NO',
    baseKm: 14,
    baseGainM: 640,
    stayWild: 'Cabane libre DNT des Alpes de Lyngen (0 €)',
    stayRefuge: 'Refuge côtier DNT face au fjord de Lyngen',
    stayComfort: 'Maison côtière de Tromsø avec vue fjord',
    note: 'Sommets alpins plongeant directement dans la mer de Norvège sous le 69e parallèle.',
    petitPlaisir: 'Sauna flottant sur le fjord et boisson chaude face aux sommets',
    focusVariants: [
      'Alpes de Lyngen — Lac glaciaire Blåvatnet',
      'Tromsø — Crête de Fjellheisen & île de Kvaløya',
    ],
    activityTitle: 'Belvédère maritime sur les fjords de Kvaløya',
    activityBadge: 'Fjords polaires',
    activityKind: 'scenic_detour',
    activityCostEur: 0,
    freeAlternative: 'Sentier côtier libre de Kvaløya au crépuscule (0 €)',
    whyChosen: 'Contraste spectaculaire entre océan arctique et sommets enneigés',
  },
];

function buildLaplandStages(params: {
  intent: ResolvedTripIntent;
  fusion: UserFusionContext;
}): DispatchedStageSeed[] {
  const { intent, fusion } = params;
  const archetype = resolveEffectiveArchetype(fusion, intent);
  const tightBudget =
    intent.budgetEur != null &&
    (intent.budgetEur <= 700 || intent.budgetEur / Math.max(1, intent.durationDays) <= 180);

  const auroraImplicit = fusion.dna?.implicitWishes.find(
    (w) => w.keyword === 'aurores_boreales'
  );
  const wantsAurora =
    Boolean(auroraImplicit) ||
    intent.wishes.some((w) => /aurore|aurora|northern/i.test(normalizeText(w)));
  const auroraSourceTag = auroraImplicit
    ? sourceTagFor(auroraImplicit.source)
    : "D'après ton profil LKDV";

  const prefersAbiskoFirst = /abisko|kiruna/i.test(normalizeText(intent.destination));
  const orderedAnchors = prefersAbiskoFirst
    ? [...LAPLAND_ANCHORS.slice(4), ...LAPLAND_ANCHORS.slice(0, 4)]
    : [...LAPLAND_ANCHORS];

  const stayKind = resolveStayKind(intent, archetype, tightBudget);
  const totalDays = Math.max(1, Math.min(365, intent.durationDays));
  const stages: DispatchedStageSeed[] = [];

  for (let i = 0; i < totalDays; i += 1) {
    const anchorIdx = i % orderedAnchors.length;
    const cycle = Math.floor(i / orderedAnchors.length);
    const anchor = orderedAnchors[anchorIdx];
    const place =
      cycle === 0
        ? anchor.place
        : anchor.focusVariants[cycle % anchor.focusVariants.length] ?? anchor.place;

    const { distanceKm, elevationGainM } = calibrateMetrics(
      anchor.baseKm,
      anchor.baseGainM,
      archetype,
      fusion,
      intent
    );

    const isAuroraHighlightDay =
      wantsAurora && (i === Math.min(totalDays - 1, 1) || i === totalDays - 1 || anchorIdx === 3 || anchorIdx === 4);

    const stayName = tightBudget
      ? anchor.stayWild
      : stayKind === 'bivouac'
        ? anchor.stayWild
        : stayKind === 'refuge'
          ? anchor.stayRefuge
          : anchor.stayComfort;

    const suggestedActivities: DispatchedStageActivity[] = [
      {
        title: anchor.activityTitle,
        badge: anchor.activityBadge,
        kind: anchor.activityKind,
        costEur: tightBudget ? 0 : anchor.activityCostEur,
        freeAlternativeLabel: anchor.freeAlternative,
        whyChosen: anchor.whyChosen,
        timeSlot: '10h00–15h00',
      },
    ];

    if (isAuroraHighlightDay) {
      suggestedActivities.push({
        title: tightBudget
          ? 'Veillée Aurores Boréales — Crête ciel noir & cabane autiotupa (0 €)'
          : 'Affût Aurores Boréales — Belvédère ciel noir arctique',
        badge: 'Aurores · ADN',
        kind: 'scenic_detour',
        costEur: tightBudget ? 0 : 45,
        freeAlternativeLabel:
          'Accès libre à pied hors pollution lumineuse + abri autiotupa chauffé au bois (0 €)',
        whyChosen: tightBudget
          ? "Réalise ton rêve d'aurores boréales à 0 € grâce aux cabanes libres autiotupa et aux crêtes hors pollution lumineuse"
          : "Fenêtre d'observation optimale sous l'ovale auroral calibrée sur ton ADN Voyageur",
        timeSlot: '21h30–00h30',
      });
    }

    suggestedActivities.push({
      title: anchor.petitPlaisir,
      badge: 'Attention parcours',
      kind: 'petit_plaisir',
      costEur: tightBudget ? 0 : 18,
      freeAlternativeLabel: 'Pause chaude au poêle à bois en cabane libre (0 €)',
      whyChosen: 'Récupération thermique essentielle sous climat subarctique',
      timeSlot: '17h30–19h00',
    });

    const jitterLat = cycle === 0 ? 0 : (cycle % 2 === 0 ? 0.025 : -0.025);
    const jitterLon = cycle === 0 ? 0 : (cycle % 2 === 0 ? 0.03 : -0.03);

    stages.push({
      day: i + 1,
      place,
      from: i === 0 ? intent.origin : stages[i - 1].place,
      lat: round4(anchor.lat + jitterLat),
      lon: round4(anchor.lon + jitterLon),
      countryCode: anchor.countryCode,
      regionTitle:
        anchor.countryCode === 'FI'
          ? 'Laponie finlandaise'
          : anchor.countryCode === 'SE'
            ? 'Laponie suédoise'
            : 'Norvège arctique',
      move: i === 0 ? 'bus' : anchor.countryCode !== stages[i - 1].countryCode ? 'train' : 'marche',
      distanceKm,
      elevationGainM,
      stayKind: tightBudget && stayKind === 'hebergement' ? 'refuge' : stayKind,
      stayName,
      note: tightBudget && isAuroraHighlightDay
        ? `${anchor.note} Tactique budget serré : nuit en cabane libre autiotupa (0 €) et affût aurores boréales en autonomie sur crête ciel noir.`
        : anchor.note,
      dnaReason: isAuroraHighlightDay
        ? `Étape ciel noir sélectionnée pour l'envie d'aurores boréales (${tightBudget ? 'tactique terrain 0 €' : 'fenêtre optimale'}).`
        : `Itinéraire arctique calibré pour un profil ${archetype.replace('_', ' ')}.`,
      dnaSourceTag: isAuroraHighlightDay ? auroraSourceTag : "D'après ton profil LKDV",
      petitPlaisir: anchor.petitPlaisir,
      suggestedActivities,
    });
  }

  return stages;
}

/* ========================================================================== *
 * 2. GRAPHES MONDIAUX DIVERGENTS PAR ADN VOYAGEUR (1..365 JOURS)             *
 * ========================================================================== */

const WILD_ATHLETE_WORLD_TRACKS: readonly WorldRegionTrack[] = [
  {
    regionTitle: 'Patagonie australe',
    countryCode: 'AR',
    defaultMove: 'marche',
    stops: [
      {
        place: 'El Chaltén — Camp Laguna de los Tres (Fitz Roy)',
        lat: -49.3315,
        lon: -72.8863,
        countryCode: 'AR',
        baseKm: 21,
        baseGainM: 880,
        stayWild: 'Campement libre Poincenot (0 €)',
        stayRefuge: 'Refuge de montagne El Chaltén',
        stayComfort: 'Lodge de randonneurs El Chaltén',
        note: 'Ascension au pied des aiguilles granitiques du Fitz Roy et traversée de la vallée del Blanco.',
        petitPlaisir: 'Maté brûlant et empanadas artisanales au retour du col',
        focusVariants: [
          'El Chaltén — Camp Laguna de los Tres (Fitz Roy)',
          'El Chaltén — Crête Loma del Pliegue Tumbado',
          'El Chaltén — Vallée Laguna Torre & glacier Grande',
        ],
        activityTitle: 'Lever de soleil sur les aiguilles du Fitz Roy',
        activityBadge: 'Haute randonnée',
        activityKind: 'scenic_detour',
        activityCostEur: 0,
        freeAlternative: 'Sentier libre du parc national Los Glaciares (0 €)',
        whyChosen: 'Dénivelé soutenu et bivouac face à un monument granitique mondial',
      },
      {
        place: 'Torres del Paine — Vallée Française & Camp Italiano',
        lat: -50.9423,
        lon: -73.4068,
        countryCode: 'AR',
        baseKm: 22,
        baseGainM: 920,
        stayWild: 'Campement Italiano au cœur du massif (0 €)',
        stayRefuge: 'Refuge Paine Grande',
        stayComfort: 'EcoCamp géodésique Torres del Paine',
        note: 'Trek engagé sous les glaciers suspendus du Paine Grande et belvédère Británico.',
        petitPlaisir: 'Chocolat chaud patagon à l’abri du vent austral',
        focusVariants: [
          'Torres del Paine — Vallée Française & Camp Italiano',
          'Torres del Paine — Base Las Torres & glacier Grey',
          'Torres del Paine — Traversée du col John Gardner',
        ],
        activityTitle: 'Traversée du belvédère Británico et observation des condors',
        activityBadge: 'Trek & faune',
        activityKind: 'activity_gem',
        activityCostEur: 25,
        freeAlternative: 'Affût faune autonome sur le sentier du lac Nordenskjöld (0 €)',
        whyChosen: 'Allie engagement physique et observation de la faune australe',
      },
      {
        place: 'Terre de Feu — Sierra Valdivieso (Ushuaïa)',
        lat: -54.8019,
        lon: -68.303,
        countryCode: 'AR',
        baseKm: 19,
        baseGainM: 840,
        stayWild: 'Bivouac Laguna Esmeralda (0 €)',
        stayRefuge: 'Refuge de la vallée Carbajal',
        stayComfort: 'Cabane en bois sur les hauteurs d’Ushuaïa',
        note: 'Boucle australe entre tourbières, glaciers suspendus et crêtes du bout du monde.',
        petitPlaisir: 'Soupe chaude de crabe austral après la descente',
        focusVariants: [
          'Terre de Feu — Sierra Valdivieso & Laguna Esmeralda',
          'Terre de Feu — Glacier Vinciguerra & crêtes australes',
        ],
        activityTitle: 'Montée au glacier Vinciguerra et grottes de glace',
        activityBadge: 'Bout du monde',
        activityKind: 'bivouac_spot',
        activityCostEur: 0,
        freeAlternative: 'Itinéraire libre balisé depuis la vallée d’Andorra (0 €)',
        whyChosen: 'Expérience sauvage authentique loin des foules maritimes',
      },
    ],
  },
  {
    regionTitle: 'Pérou — Cordillère Blanche',
    countryCode: 'PE',
    defaultMove: 'marche',
    stops: [
      {
        place: 'Huaraz — Acclimatation Laguna 69 (4 600 m)',
        lat: -9.5278,
        lon: -77.5278,
        countryCode: 'PE',
        baseKm: 16,
        baseGainM: 860,
        stayWild: 'Bivouac Cebollapampa (0 €)',
        stayRefuge: 'Refuge Huascarán',
        stayComfort: 'Casa de montaña Huaraz',
        note: 'Montée progressive d’acclimatation face au Chacraraju et eaux glaciaires turquoise.',
        petitPlaisir: 'Infusion de muña andine et pain chaud à Huaraz',
        focusVariants: [
          'Huaraz — Laguna 69 & vallon de Llanganuco',
          'Huaraz — Belvédère Laguna Churup (4 450 m)',
        ],
        activityTitle: 'Acclimatation active à la Laguna 69',
        activityBadge: 'Altitude',
        activityKind: 'scenic_detour',
        activityCostEur: 12,
        freeAlternative: 'Montée autonome depuis la vallée de Llanganuco',
        whyChosen: 'Calibration physiologique indispensable avant les cols à 4 700 m',
      },
      {
        place: 'Trek Santa Cruz — Col Punta Unión (4 750 m)',
        lat: -8.9431,
        lon: -77.6147,
        countryCode: 'PE',
        baseKm: 20,
        baseGainM: 1050,
        stayWild: 'Campement Taullipampa sous l’Alpamayo (0 €)',
        stayRefuge: 'Refuge de haute vallée Vaquería',
        stayComfort: 'Lodge andin de Caraz',
        note: 'Passage du col mythique de Punta Unión face à la pyramide glaciaire de l’Alpamayo.',
        petitPlaisir: 'Soupe de quinoa fumante au bivouac sous la Voie lactée',
        focusVariants: [
          'Trek Santa Cruz — Col Punta Unión (4 750 m)',
          'Cordillère Blanche — Vallée Arhuaycocha & Alpamayo',
        ],
        activityTitle: 'Franchissement du col Punta Unión en autonomie',
        activityBadge: 'Haute montagne',
        activityKind: 'bivouac_spot',
        activityCostEur: 0,
        freeAlternative: 'Bivouac autonome sous les étoiles à Taullipampa (0 €)',
        whyChosen: 'Col engagé correspondant à un profil sportif aguerri',
      },
      {
        place: 'Cordillère Huayhuash — Camp Jahuacocha',
        lat: -10.2333,
        lon: -76.9667,
        countryCode: 'PE',
        baseKm: 19,
        baseGainM: 980,
        stayWild: 'Campement libre Laguna Jahuacocha (0 €)',
        stayRefuge: 'Refuge communautaire de Llamac',
        stayComfort: 'Auberge rustique de Chiquián',
        note: 'Un des plus beaux cirques glaciaires des Andes face au Yerupajá (6 635 m).',
        petitPlaisir: 'Truite fraîche des lagunes préparée au campement',
        focusVariants: [
          'Cordillère Huayhuash — Camp Jahuacocha',
          'Cordillère Huayhuash — Col Sambunya & Laguna Solteracocha',
        ],
        activityTitle: 'Panorama des 6 000 m depuis le col Sambunya',
        activityBadge: 'Expédition',
        activityKind: 'activity_gem',
        activityCostEur: 15,
        freeAlternative: 'Boucle crête libre autour du lac Jahuacocha (0 €)',
        whyChosen: 'Sauvagerie absolue et haute altitude pour explorateur autonome',
      },
    ],
  },
  {
    regionTitle: 'Nouvelle-Zélande — Île du Sud',
    countryCode: 'NZ',
    defaultMove: 'marche',
    stops: [
      {
        place: 'Fiordland — Milford Track & Mackinnon Pass',
        lat: -44.8035,
        lon: 167.7755,
        countryCode: 'NZ',
        baseKm: 20,
        baseGainM: 820,
        stayWild: 'Campement backcountry DOC Fiordland (0 €)',
        stayRefuge: 'Refuge DOC Mintaro Hut',
        stayComfort: 'Lodge de Te Anau face au lac',
        note: 'Forêt pluviale tempérée, cascades vertigineuses et traversée du col Mackinnon.',
        petitPlaisir: 'Flat white artisanal et tourte chaude à Te Anau',
        focusVariants: [
          'Fiordland — Milford Track & Mackinnon Pass',
          'Fiordland — Kepler Track & crêtes du mont Luxmore',
        ],
        activityTitle: 'Traversée des crêtes de Mackinnon Pass',
        activityBadge: 'Great Walk',
        activityKind: 'scenic_detour',
        activityCostEur: 30,
        freeAlternative: 'Boucle libre Lake Marian dans le Fiordland (0 €)',
        whyChosen: 'Itinérance mythique dans la nature vierge de l’Île du Sud',
      },
      {
        place: 'Routeburn Track — Harris Saddle & Conical Hill',
        lat: -44.725,
        lon: 168.175,
        countryCode: 'NZ',
        baseKm: 19,
        baseGainM: 940,
        stayWild: 'Bivouac sauvage Lake Mackenzie (0 €)',
        stayRefuge: 'Refuge DOC Routeburn Falls Hut',
        stayComfort: 'Chalet de montagne à Glenorchy',
        note: 'Sentier en balcon entre les Alpes du Sud et la vallée glaciaire de Hollyford.',
        petitPlaisir: 'Bain chaud minéral après la descente des Alpes du Sud',
        focusVariants: [
          'Routeburn Track — Harris Saddle & Conical Hill',
          'Mont Aspiring — Vallée de Rob Roy & glacier',
        ],
        activityTitle: 'Sommet express de Conical Hill au-dessus des lacs alpins',
        activityBadge: 'Trail & crêtes',
        activityKind: 'activity_gem',
        activityCostEur: 0,
        freeAlternative: 'Aller-retour libre depuis Harris Saddle (0 €)',
        whyChosen: 'Vue aérienne sur la mer de Tasman et la chaîne alpine',
      },
      {
        place: 'Mont Cook — Mueller Hut & Vallée de Hooker',
        lat: -43.7343,
        lon: 170.0962,
        countryCode: 'NZ',
        baseKm: 15,
        baseGainM: 1050,
        stayWild: 'Bivouac alpin Sealy Tarns (0 €)',
        stayRefuge: 'Mueller Hut (1 800 m)',
        stayComfort: 'Refuge confortable Aoraki Village',
        note: 'Ascension raide face aux séracs du Mont Sefton et nuit sous la réserve de ciel étoilé Aoraki.',
        petitPlaisir: 'Observation de la Croix du Sud avec thé brûlant sur la terrasse',
        focusVariants: [
          'Mont Cook — Mueller Hut & Sealy Tarns',
          'Aoraki — Vallée de Tasman & lac glaciaire',
        ],
        activityTitle: 'Nuit astronomique dans la réserve Dark Sky d’Aoraki',
        activityBadge: 'Ciel étoilé',
        activityKind: 'bivouac_spot',
        activityCostEur: 0,
        freeAlternative: 'Observation libre depuis Sealy Tarns (0 €)',
        whyChosen: 'Combine 1 000 m de dénivelé sec et ciel étoilé d’exception',
      },
    ],
  },
  {
    regionTitle: 'Népal — Himalaya Annapurna',
    countryCode: 'NP',
    defaultMove: 'marche',
    stops: [
      {
        place: 'Crête de Mardi Himal — High Camp (3 550 m)',
        lat: 28.4317,
        lon: 83.9301,
        countryCode: 'NP',
        baseKm: 16,
        baseGainM: 980,
        stayWild: 'Bivouac de crête Forest Camp (0 €)',
        stayRefuge: 'Teahouse de crête Mardi Himal High Camp',
        stayComfort: 'Lodge himalayen vue Machapuchare',
        note: 'Sentier aérien en forêt de rhododendrons débouchant face à la paroi du Machapuchare.',
        petitPlaisir: 'Dal bhat traditionnel et thé au gingembre frais face aux 7 000 m',
        focusVariants: [
          'Crête de Mardi Himal — High Camp (3 550 m)',
          'Annapurna — Belvédère de Khopra Danda',
        ],
        activityTitle: 'Lever de soleil sur l’arête de Mardi Himal Viewpoint',
        activityBadge: 'Himalaya',
        activityKind: 'scenic_detour',
        activityCostEur: 0,
        freeAlternative: 'Montée matinale autonome depuis High Camp (0 €)',
        whyChosen: 'Crête sauvage bien moins fréquentée que les grands axes classiques',
      },
      {
        place: 'Vallée de Manang & Lac glaciaire Tilicho (4 919 m)',
        lat: 28.6667,
        lon: 84.0167,
        countryCode: 'NP',
        baseKm: 18,
        baseGainM: 920,
        stayWild: 'Campement d’altitude Tilicho Base Camp',
        stayRefuge: 'Teahouse de pierre à Manang',
        stayComfort: 'Lodge tibétain de Braga',
        note: 'Immersion haute altitude vers l’un des plus hauts lacs du monde sous la grande barrière.',
        petitPlaisir: 'Momos chauds et soupe à l’ail réconfortante en altitude',
        focusVariants: [
          'Vallée de Manang & Lac Tilicho (4 919 m)',
          'Manang — Monastère de Braga & Ice Lake (4 600 m)',
        ],
        activityTitle: 'Ascension au lac Tilicho en haute vallée',
        activityBadge: 'Haute altitude',
        activityKind: 'activity_gem',
        activityCostEur: 0,
        freeAlternative: 'Trek libre avec permis ACAP standard',
        whyChosen: 'Défi altitudinal calibré sur ton endurance Kalman',
      },
      {
        place: 'Col de Thorong La (5 416 m) & Bas-Mustang',
        lat: 28.7939,
        lon: 83.9378,
        countryCode: 'NP',
        baseKm: 17,
        baseGainM: 960,
        stayWild: 'Campement de Thorong Phedi',
        stayRefuge: 'Refuge de haute montagne High Camp',
        stayComfort: 'Maison traditionnelle de Kagbeni (Mustang)',
        note: 'Passage mythique au-dessus de 5 400 m avant de basculer dans les canyons ocres du Mustang.',
        petitPlaisir: 'Tarte aux pommes de Marpha et masala chai chaud',
        focusVariants: [
          'Col de Thorong La (5 416 m) & Muktinath',
          'Mustang — Villages fortifiés de Kagbeni & Marpha',
        ],
        activityTitle: 'Traversée du col de Thorong La à l’aube',
        activityBadge: 'Col mythique',
        activityKind: 'activity_gem',
        activityCostEur: 0,
        freeAlternative: 'Passage en autonomie dès 4h30 avant le vent de vallée (0 €)',
        whyChosen: 'Point culminant emblématique d’un Tour du monde sportif',
      },
    ],
  },
  {
    regionTitle: 'Dolomites — Alpes italiennes',
    countryCode: 'IT',
    defaultMove: 'marche',
    stops: [
      {
        place: 'Lago di Braies & Refuge Biella (Alta Via 1)',
        lat: 46.6943,
        lon: 12.0854,
        countryCode: 'IT',
        baseKm: 17,
        baseGainM: 950,
        stayWild: 'Bivouac d’altitude réglementé (coucher-lever)',
        stayRefuge: 'Rifugio Biella (2 327 m)',
        stayComfort: 'Refuge-hôtel alpin de Fanes',
        note: 'Ouverture sur l’Alta Via 1 par les pierriers dolomitiques de la Croda del Becco.',
        petitPlaisir: 'Strudel aux pommes et espresso serré sur la terrasse du refuge',
        focusVariants: [
          'Lago di Braies & Refuge Biella (Alta Via 1)',
          'Hauts plateaux de Fanes & Col Locia',
        ],
        activityTitle: 'Traversée de la Porta Sora al Forn',
        activityBadge: 'Alta Via',
        activityKind: 'scenic_detour',
        activityCostEur: 0,
        freeAlternative: 'Sentier CAI balisé en accès libre (0 €)',
        whyChosen: 'Relief calcaire spectaculaire parfait pour le trail et le trek',
      },
      {
        place: 'Tre Cime di Lavaredo & Refuge Locatelli',
        lat: 46.6187,
        lon: 12.3028,
        countryCode: 'IT',
        baseKm: 18,
        baseGainM: 880,
        stayWild: 'Bivouac d’urgence Bivacco de Toni',
        stayRefuge: 'Rifugio Antonio Locatelli (2 405 m)',
        stayComfort: 'Chalet alpin de Misurina',
        note: 'Enchaînement des tours calcaires, tunnels de crête du Monte Paterno et lacs d’altitude.',
        petitPlaisir: 'Polenta chaude aux cèpes face à l’enrosadira du soir',
        focusVariants: [
          'Tre Cime di Lavaredo & Refuge Locatelli',
          'Cadini di Misurina — Belvédère des aiguilles',
        ],
        activityTitle: 'Boucle des crêtes du Monte Paterno au coucher du soleil',
        activityBadge: 'Alpin & photo',
        activityKind: 'activity_gem',
        activityCostEur: 0,
        freeAlternative: 'Tour pédestre libre par le val Fiscalina (0 €)',
        whyChosen: 'Lumières rosées uniques sur les parois dolomitiques',
      },
      {
        place: 'Passo Giau, Cinque Torri & Marmolada',
        lat: 46.4828,
        lon: 12.0539,
        countryCode: 'IT',
        baseKm: 19,
        baseGainM: 910,
        stayWild: 'Bivouac discret sous le col Averau',
        stayRefuge: 'Rifugio Nuvolau (2 575 m)',
        stayComfort: 'Hôtel de montagne à Cortina',
        note: 'Arête panoramique du Nuvolau dominant tout l’amphithéâtre des Dolomites centrales.',
        petitPlaisir: 'Chocolat chaud italien dense au refuge perché du Nuvolau',
        focusVariants: [
          'Passo Giau & Crête du Nuvolau',
          'Cinque Torri & Refuge Lagazuoi',
        ],
        activityTitle: 'Crête panoramique Passo Giau → Nuvolau',
        activityBadge: 'Crêtes',
        activityKind: 'scenic_detour',
        activityCostEur: 0,
        freeAlternative: 'Sentier libre depuis Passo Giau (0 €)',
        whyChosen: 'Enchaînement technique fluide et vue 360° sur la Marmolada',
      },
    ],
  },
  {
    regionTitle: 'Lofoten & Norvège arctique',
    countryCode: 'NO',
    defaultMove: 'marche',
    stops: [
      {
        place: 'Reine & Arête de Reinebringen (Lofoten)',
        lat: 67.9325,
        lon: 13.0886,
        countryCode: 'NO',
        baseKm: 15,
        baseGainM: 760,
        stayWild: 'Bivouac légal Allemannsretten face au fjord (0 €)',
        stayRefuge: 'Cabane de randonneurs de Reine',
        stayComfort: 'Rorbuer traditionnel sur pilotis',
        note: 'Montée nerveuse au-dessus du Reinefjord entre pics granitiques et mer de Norvège.',
        petitPlaisir: 'Kanelbolle chaud et café filtre sur le quai de Reine',
        focusVariants: [
          'Reine & Arête de Reinebringen (Lofoten)',
          'Moskenesøya — Traversée Bunes Beach & Helvetestinden',
        ],
        activityTitle: 'Ascension au crépuscule sur l’arête de Reinebringen',
        activityBadge: 'Arctique',
        activityKind: 'scenic_detour',
        activityCostEur: 0,
        freeAlternative: 'Droit d’accès libre norvégien Allemannsretten (0 €)',
        whyChosen: 'Verticalité immédiate au-dessus de l’océan arctique',
      },
      {
        place: 'Plage sauvage de Kvalvika & Sommet Ryten',
        lat: 68.0272,
        lon: 13.1003,
        countryCode: 'NO',
        baseKm: 16,
        baseGainM: 720,
        stayWild: 'Bivouac sauvage sur les dunes de Kvalvika (0 €)',
        stayRefuge: 'Auberge nordique de Ramberg',
        stayComfort: 'Cabane panoramique de Fredvang',
        note: 'Bivouac face aux vagues polaires entouré de parois verticales de 500 mètres.',
        petitPlaisir: 'Sauna sur le fjord suivi d’un plongeon tonique',
        focusVariants: [
          'Plage sauvage de Kvalvika & Sommet Ryten',
          'Flakstadøya — Crête de Volandstinden',
        ],
        activityTitle: 'Bivouac sauvage face à l’océan arctique à Kvalvika',
        activityBadge: 'Bivouac mythique',
        activityKind: 'bivouac_spot',
        activityCostEur: 0,
        freeAlternative: 'Campement libre sur herbe rase selon Allemannsretten (0 €)',
        whyChosen: 'Symbole ultime du bivouac côtier sauvage en Europe',
      },
    ],
  },
  {
    regionTitle: 'Canada — Rocheuses & Banff',
    countryCode: 'CA',
    defaultMove: 'marche',
    stops: [
      {
        place: 'Lac Louise — Plain of Six Glaciers',
        lat: 51.4254,
        lon: -116.1773,
        countryCode: 'CA',
        baseKm: 19,
        baseGainM: 780,
        stayWild: 'Campement backcountry Parc de Banff',
        stayRefuge: 'Refuge alpin Abbot Pass / Lake O’Hara',
        stayComfort: 'Lodge en rondins de Banff',
        note: 'Sentier glaciaire au cœur des Rocheuses canadiennes entre moraines et lacs émeraude.',
        petitPlaisir: 'Thé chaud et biscuits maison à la Teahouse d’altitude',
        focusVariants: [
          'Lac Louise — Plain of Six Glaciers',
          'Parc de Yoho — Iceline Trail & chutes Takakkaw',
        ],
        activityTitle: 'Boucle glaciaire de la Plain of Six Glaciers',
        activityBadge: 'Rocheuses',
        activityKind: 'scenic_detour',
        activityCostEur: 12,
        freeAlternative: 'Sentier panoramique du Big Beehive inclus dans le pass parc',
        whyChosen: 'Grands espaces boréaux et faune sauvage (marmottes, chèvres des montagnes)',
      },
      {
        place: 'Parc National Jasper — Skyline Trail',
        lat: 52.8737,
        lon: -118.0814,
        countryCode: 'CA',
        baseKm: 22,
        baseGainM: 890,
        stayWild: 'Campement The Notch (2 510 m)',
        stayRefuge: 'Refuge backcountry Shovel Pass',
        stayComfort: 'Chalet forestier de Jasper',
        note: 'Plus de 25 km au-dessus de la limite des arbres sur l’une des plus belles crêtes d’Amérique du Nord.',
        petitPlaisir: 'Sources chaudes de Miette Hot Springs au retour du trek',
        focusVariants: [
          'Parc Jasper — Skyline Trail & The Notch',
          'Jasper — Vallée du mont Edith Cavell',
        ],
        activityTitle: 'Crête aérienne du Skyline Trail',
        activityBadge: 'Itinérance',
        activityKind: 'bivouac_spot',
        activityCostEur: 15,
        freeAlternative: 'Randonnée libre sur la boucle Bald Hills (0 €)',
        whyChosen: 'Itinérance soutenue en altitude sur crêtes panoramiques',
      },
    ],
  },
  {
    regionTitle: 'Islande — Hauts Plateaux',
    countryCode: 'IS',
    defaultMove: 'marche',
    stops: [
      {
        place: 'Landmannalaugar — Crêtes rhyolitiques & Laugavegur',
        lat: 63.9908,
        lon: -19.0613,
        countryCode: 'IS',
        baseKm: 20,
        baseGainM: 760,
        stayWild: 'Campement volcanique de Landmannalaugar',
        stayRefuge: 'Refuge FÍ Hrafntinnusker',
        stayComfort: 'Refuge géothermique de Hrauneyjar',
        note: 'Traversée des montagnes multicolores, fumerolles et déserts d’obsidienne du Laugavegur.',
        petitPlaisir: 'Bain naturel à 38 °C dans la rivière géothermique après l’étape',
        focusVariants: [
          'Landmannalaugar — Crêtes de Bláhnúkur',
          'Laugavegur — Lac Álftavatn & vallée de Þórsmörk',
        ],
        activityTitle: 'Bain géothermique naturel après la crête de Bláhnúkur',
        activityBadge: 'Volcans',
        activityKind: 'petit_plaisir',
        activityCostEur: 0,
        freeAlternative: 'Source chaude naturelle de Landmannalaugar en accès libre (0 €)',
        whyChosen: 'Géologie volcanique brute et récupération thermique naturelle',
      },
      {
        place: 'Skaftafell & Langue glaciaire du Vatnajökull',
        lat: 64.0156,
        lon: -16.9665,
        countryCode: 'IS',
        baseKm: 18,
        baseGainM: 710,
        stayWild: 'Campement de Skaftafell face au glacier',
        stayRefuge: 'Refuge de vallée Morsárdalur',
        stayComfort: 'Ferme-auberge face au Vatnajökull',
        note: 'Boucle vers Kristínartindar dominant la plus grande calotte glaciaire d’Europe.',
        petitPlaisir: 'Soupe d’agneau islandaise fumante et skyr aux myrtilles',
        focusVariants: [
          'Skaftafell — Sommet Kristínartindar & glacier',
          'Vatnajökull — Lagune glaciaire de Fjallsárlón',
        ],
        activityTitle: 'Crête panoramique de Kristínartindar face à la calotte',
        activityBadge: 'Glacier',
        activityKind: 'scenic_detour',
        activityCostEur: 0,
        freeAlternative: 'Sentier libre du parc national Vatnajökull (0 €)',
        whyChosen: 'Vue plongeante spectaculaire sur les langues glaciaires',
      },
    ],
  },
];

const CULTURAL_EPICUREAN_WORLD_TRACKS: readonly WorldRegionTrack[] = [
  {
    regionTitle: 'Japon — Kyoto & Alpes japonaises',
    countryCode: 'JP',
    defaultMove: 'train',
    stops: [
      {
        place: 'Kyoto — Quartier de Gion, Kiyomizu & Chemin de la Philosophie',
        lat: 35.0116,
        lon: 135.7681,
        countryCode: 'JP',
        baseKm: 8,
        baseGainM: 120,
        stayWild: 'Guesthouse traditionnelle machiya à Higashiyama',
        stayRefuge: 'Ryokan familial à Kyoto',
        stayComfort: 'Ryokan de charme avec jardin zen à Gion',
        note: 'Flânerie matinale dans les sanctuaires boisés, maisons de thé et marché culinaire de Nishiki.',
        petitPlaisir: 'Cérémonie du thé matcha dans un pavillon de jardin silencieux',
        focusVariants: [
          'Kyoto — Quartier de Gion & Chemin de la Philosophie',
          'Kyoto — Bambouseraie d’Arashiyama & temple Tenryū-ji',
          'Kyoto — Sanctuaire Fushimi Inari & marché Nishiki',
        ],
        activityTitle: 'Balade culturelle et dégustation au marché Nishiki',
        activityBadge: 'Culture & terroir',
        activityKind: 'activity_gem',
        activityCostEur: 22,
        freeAlternative: 'Flânerie libre sur le Chemin de la Philosophie et sanctuaires ouverts (0 €)',
        whyChosen: 'Concentré unique de patrimoine, jardins zen et gastronomie fine',
      },
      {
        place: 'Kanazawa — Jardin Kenroku-en & Quartier des Samouraïs',
        lat: 36.5613,
        lon: 136.6562,
        countryCode: 'JP',
        baseKm: 7,
        baseGainM: 90,
        stayWild: 'Auberge design près d’Higashi Chaya',
        stayRefuge: 'Boutique-hôtel à Kanazawa',
        stayComfort: 'Ryokan raffiné proche de Kenroku-en',
        note: 'L’un des trois plus beaux jardins du Japon, musée d’art contemporain et marché marin d’Omicho.',
        petitPlaisir: 'Dégustation de sushis frais du matin au marché d’Omicho',
        focusVariants: [
          'Kanazawa — Jardin Kenroku-en & Higashi Chaya',
          'Kanazawa — Musée du XXIe siècle & quartier Nagamachi',
        ],
        activityTitle: 'Visite du jardin Kenroku-en et ateliers de laque',
        activityBadge: 'Patrimoine',
        activityKind: 'activity_gem',
        activityCostEur: 18,
        freeAlternative: 'Promenade libre dans le quartier historique Higashi Chaya (0 €)',
        whyChosen: 'Raffinement artisanal, musées majeurs et cuisine côtière',
      },
      {
        place: 'Takayama & Shirakawa-go — Villages historiques & Onsen',
        lat: 36.1461,
        lon: 137.2522,
        countryCode: 'JP',
        baseKm: 7,
        baseGainM: 160,
        stayWild: 'Minshuku traditionnel en bois',
        stayRefuge: 'Ryokan thermal à Takayama',
        stayComfort: 'Ryokan avec onsen extérieur privé en cèdre',
        note: 'Rues de marchands de l’époque Edo, brasseries de saké et bains thermaux en plein air.',
        petitPlaisir: 'Bain thermal onsen extérieur au crépuscule et dîner kaiseki',
        focusVariants: [
          'Takayama — Vieille ville Sanmachi & brasseries de saké',
          'Shirakawa-go — Fermes aux toits de chaume UNESCO',
        ],
        activityTitle: 'Bain thermal onsen et découverte des brasseries de saké',
        activityBadge: 'Bien-être & goût',
        activityKind: 'petit_plaisir',
        activityCostEur: 28,
        freeAlternative: 'Marché matinal de Miyagawa et promenade des temples (0 €)',
        whyChosen: 'Allie douceur thermale, architecture traditionnelle et gastronomie',
      },
    ],
  },
  {
    regionTitle: 'Mexique — Oaxaca & Yucatán',
    countryCode: 'MX',
    defaultMove: 'bus',
    stops: [
      {
        place: 'Oaxaca — Centre colonial, marchés & artisanat zapotèque',
        lat: 17.0732,
        lon: -96.7266,
        countryCode: 'MX',
        baseKm: 7,
        baseGainM: 110,
        stayWild: 'Posada colorée dans le quartier Jalatlaco',
        stayRefuge: 'Casa coloniale à Oaxaca',
        stayComfort: 'Hôtel-boutique avec patio fleuri à Santo Domingo',
        note: 'Capitale gastronomique du Mexique : moles anciens, marchés vibrants et couvent Santo Domingo.',
        petitPlaisir: 'Chocolat chaud artisanal aux épices et dégustation de mole negro',
        focusVariants: [
          'Oaxaca — Centre colonial & marché 20 de Noviembre',
          'Oaxaca — Site archéologique de Monte Albán & Teotitlán',
        ],
        activityTitle: 'Parcours gastronomique des marchés et textiles zapotèques',
        activityBadge: 'Gastronomie',
        activityKind: 'activity_gem',
        activityCostEur: 24,
        freeAlternative: 'Flânerie libre dans Jalatlaco et jardin ethnobotanique (0 €)',
        whyChosen: 'Terroir vivant reconnu mondialement pour sa cuisine et ses artisans',
      },
      {
        place: 'Mérida — Haciendas & Cénotes cristallins du Yucatán',
        lat: 20.9674,
        lon: -89.5926,
        countryCode: 'MX',
        baseKm: 8,
        baseGainM: 60,
        stayWild: 'Casa d’hôtes près du Paseo de Montejo',
        stayRefuge: 'Boutique-hôtel colonial à Mérida',
        stayComfort: 'Hacienda restaurée avec bassin ombragé',
        note: 'Architecture coloniale pastel, musique sur la Plaza Grande et baignade en cénotes turquoise.',
        petitPlaisir: 'Pause fraîcheur et jus de citron vert au patio d’une hacienda',
        focusVariants: [
          'Mérida — Paseo de Montejo & musées mayas',
          'Uxmal & Cénotes sacrés de Cuzamá',
        ],
        activityTitle: 'Baignade matinale dans un cénote calme et visite d’Uxmal',
        activityBadge: 'Patrimoine maya',
        activityKind: 'scenic_detour',
        activityCostEur: 20,
        freeAlternative: 'Concerts gratuits et galeries du centre historique de Mérida (0 €)',
        whyChosen: 'Rythme doux mêlant civilisations anciennes et pauses baignade',
      },
      {
        place: 'Valladolid & Lagune aux sept couleurs de Bacalar',
        lat: 20.6896,
        lon: -88.2022,
        countryCode: 'MX',
        baseKm: 6,
        baseGainM: 45,
        stayWild: 'Cabaña éco au bord de la lagune',
        stayRefuge: 'Hôtel de charme à Valladolid',
        stayComfort: 'Écolodge sur ponton face à la lagune de Bacalar',
        note: 'Eaux translucides aux sept nuances de bleu, calme absolu et cuisine yucatèque.',
        petitPlaisir: 'Fin d’après-midi sur ponton en bois face au coucher de soleil',
        focusVariants: [
          'Valladolid — Couvent San Bernardino & Calzada de los Frailes',
          'Bacalar — Lagune aux sept couleurs & fort San Felipe',
        ],
        activityTitle: 'Navigation douce à la voile sur la lagune de Bacalar',
        activityBadge: 'Contemplation',
        activityKind: 'activity_gem',
        activityCostEur: 32,
        freeAlternative: 'Baignade libre depuis les pontons municipaux de Bacalar (0 €)',
        whyChosen: 'Parenthèse lumineuse et apaisante loin de l’agitation côtière',
      },
    ],
  },
  {
    regionTitle: 'Grèce — Cyclades',
    countryCode: 'GR',
    defaultMove: 'ferry',
    stops: [
      {
        place: 'Athènes — Acropole, Plaka & Musée archéologique',
        lat: 37.9715,
        lon: 23.7257,
        countryCode: 'GR',
        baseKm: 8,
        baseGainM: 140,
        stayWild: 'Appartement lumineux à Koukaki',
        stayRefuge: 'Hôtel-boutique au pied de l’Acropole',
        stayComfort: 'Hôtel de charme avec terrasse vue Parthénon',
        note: 'Cœur antique de la Méditerranée, ruelles blanches d’Anafiotika et tavernes animées.',
        petitPlaisir: 'Mezzés grecs et verre d’Assyrtiko au coucher du soleil sur la colline Philopappos',
        focusVariants: [
          'Athènes — Acropole, Anafiotika & Musée de l’Acropole',
          'Athènes — Quartier de Pangrati & Cap Sounion',
        ],
        activityTitle: 'Visite matinale de l’Acropole et promenade d’Anafiotika',
        activityBadge: 'Antiquité',
        activityKind: 'activity_gem',
        activityCostEur: 25,
        freeAlternative: 'Panorama libre sur le Parthénon depuis la colline Philopappos (0 €)',
        whyChosen: 'Haut lieu d’histoire, musées majeurs et douceur méditerranéenne',
      },
      {
        place: 'Sifnos — Villages blanchis, potiers & tavernes égéennes',
        lat: 36.9778,
        lon: 24.7136,
        countryCode: 'GR',
        baseKm: 8,
        baseGainM: 180,
        stayWild: 'Chambre cycladique à Apollonia',
        stayRefuge: 'Maison d’hôtes à Kastro',
        stayComfort: 'Suite blanchie à la chaux face à la mer Égée',
        note: 'L’île la plus gourmande des Cyclades, reliée par des sentiers dallés de marbre blanc.',
        petitPlaisir: 'Revithada mijotée au feu de bois dans une taverne face à la mer',
        focusVariants: [
          'Sifnos — Village médiéval de Kastro & chapelle des Sept Martyrs',
          'Sifnos — Monastère de Chrysopigi & ateliers de potiers',
        ],
        activityTitle: 'Chemin de marbre d’Apollonia à Kastro et pause potiers',
        activityBadge: 'Art de vivre',
        activityKind: 'scenic_detour',
        activityCostEur: 0,
        freeAlternative: 'Sentiers dallés historiques ouverts librement sur toute l’île (0 €)',
        whyChosen: 'Mariage parfait de gastronomie grecque, marche douce et architecture',
      },
      {
        place: 'Milos — Falaises blanches de Sarakiniko & criques',
        lat: 36.742,
        lon: 24.4586,
        countryCode: 'GR',
        baseKm: 7,
        baseGainM: 120,
        stayWild: 'Studio portuaire à Adamas',
        stayRefuge: 'Maison de pêcheur (syrma) à Klima',
        stayComfort: 'Boutique-hôtel panoramique à Plaka',
        note: 'Paysages lunaires de craie blanche sur eau turquoise et ports de pêche colorés.',
        petitPlaisir: 'Café frappé face aux maisons de pêcheurs colorées de Klima',
        focusVariants: [
          'Milos — Sarakiniko, Klima & coucher de soleil à Plaka',
          'Milos — Criques volcaniques de Kleftiko & Fyriplaka',
        ],
        activityTitle: 'Exploration côtière de Sarakiniko et du village de Klima',
        activityBadge: 'Criques & lumière',
        activityKind: 'scenic_detour',
        activityCostEur: 0,
        freeAlternative: 'Accès libre aux roches blanches et baignades cristallines (0 €)',
        whyChosen: 'Lumières égéennes exceptionnelles sans effort sportif excessif',
      },
    ],
  },
  {
    regionTitle: 'Portugal — Lisbonne & Douro',
    countryCode: 'PT',
    defaultMove: 'train',
    stops: [
      {
        place: 'Lisbonne — Alfama, Chiado & Belém',
        lat: 38.7117,
        lon: -9.1303,
        countryCode: 'PT',
        baseKm: 8,
        baseGainM: 150,
        stayWild: 'Guesthouse en azulejos à Graça',
        stayRefuge: 'Hôtel de charme dans le Chiado',
        stayComfort: 'Palacete boutique vue Tage à Alfama',
        note: 'Collines baignées de lumière atlantique, miradouros, azulejos et soirées fado.',
        petitPlaisir: 'Pastéis de nata tièdes à la cannelle et café bica sur un miradouro',
        focusVariants: [
          'Lisbonne — Alfama, Château São Jorge & Chiado',
          'Lisbonne — Belém, LX Factory & bords du Tage',
          'Sintra — Palais de Pena & Quinta da Regaleira',
        ],
        activityTitle: 'Parcours des miradouros et musées d’azulejos',
        activityBadge: 'City & art',
        activityKind: 'activity_gem',
        activityCostEur: 16,
        freeAlternative: 'Itinéraire libre des miradouros de Graça et Santa Luzia (0 €)',
        whyChosen: 'Lumière douce, patrimoine vivant et gastronomie accessible',
      },
      {
        place: 'Porto & Vallée du Douro — Vignobles en terrasses',
        lat: 41.1406,
        lon: -8.613,
        countryCode: 'PT',
        baseKm: 7,
        baseGainM: 130,
        stayWild: 'Maison d’hôtes dans la Ribeira',
        stayRefuge: 'Quinta viticole dans le Douro',
        stayComfort: 'Hôtel-boutique sur les terrasses du Douro',
        note: 'Train panoramique longeant le fleuve Douro, librairies historiques et quintas séculaires.',
        petitPlaisir: 'Dégustation de vin du Douro et fromages de brebis face aux terrasses',
        focusVariants: [
          'Porto — Ribeira, Pont Dom-Luís & librairie Lello',
          'Vallée du Douro — Train panoramique jusqu’à Pinhão',
        ],
        activityTitle: 'Ligne ferroviaire panoramique du Douro et visite de quinta',
        activityBadge: 'Terroir',
        activityKind: 'petit_plaisir',
        activityCostEur: 25,
        freeAlternative: 'Promenade libre sur les quais de la Ribeira et jardins du Palácio de Cristal (0 €)',
        whyChosen: 'Expérience œnogastronomique et paysagère en train sans voiture',
      },
    ],
  },
  {
    regionTitle: 'Indonésie — Bali & îles',
    countryCode: 'ID',
    defaultMove: 'voiture',
    stops: [
      {
        place: 'Ubud — Rizières de Tegallalang, artisanat & temples',
        lat: -8.5069,
        lon: 115.2625,
        countryCode: 'ID',
        baseKm: 7,
        baseGainM: 110,
        stayWild: 'Homestay balinais au milieu des rizières',
        stayRefuge: 'Villa-jardin calme au nord d’Ubud',
        stayComfort: 'Éco-retraite surplombant la vallée d’Ayung',
        note: 'Balade matinale sur la crête de Campuhan, galeries d’art et cuisine balinaise parfumée.',
        petitPlaisir: 'Massage balinais traditionnel et infusion au gingembre face aux rizières',
        focusVariants: [
          'Ubud — Crête de Campuhan & ateliers d’artisanat',
          'Sidemen — Rizières secrètes & temple d’eau Tirta Empul',
        ],
        activityTitle: 'Cours de cuisine balinaise et visite du marché matinal',
        activityBadge: 'Saveurs',
        activityKind: 'activity_gem',
        activityCostEur: 26,
        freeAlternative: 'Promenade libre au lever du jour sur Campuhan Ridge Walk (0 €)',
        whyChosen: 'Immersion culturelle douce, art vivant et gastronomie tropicale',
      },
      {
        place: 'Amed & Nusa Lembongan — Criques volcaniques & récifs',
        lat: -8.334,
        lon: 115.647,
        countryCode: 'ID',
        baseKm: 6,
        baseGainM: 70,
        stayWild: 'Bungalow simple en bord de mer à Amed',
        stayRefuge: 'Écolodge face au volcan Agung',
        stayComfort: 'Villa côtière calme à Nusa Lembongan',
        note: 'Snorkeling facile depuis la plage, bateaux jukung au lever du soleil et criques limpides.',
        petitPlaisir: 'Poisson grillé au citron vert les pieds dans le sable au crépuscule',
        focusVariants: [
          'Amed — Criques volcaniques & jardins de corail',
          'Nusa Lembongan — Mangrove & falaises de Nusa Penida',
        ],
        activityTitle: 'Snorkeling doux sur les jardins de corail depuis la crique',
        activityBadge: 'Mer & récif',
        activityKind: 'scenic_detour',
        activityCostEur: 10,
        freeAlternative: 'Baignade libre depuis la baie de Jemeluk (0 €)',
        whyChosen: 'Repos marin et contemplation des fonds sans logistique lourde',
      },
    ],
  },
  {
    regionTitle: 'Toscane & Côte Amalfitaine',
    countryCode: 'IT',
    defaultMove: 'train',
    stops: [
      {
        place: 'Florence — Galerie des Offices & Quartier d’Oltrarno',
        lat: 43.7696,
        lon: 11.2558,
        countryCode: 'IT',
        baseKm: 8,
        baseGainM: 100,
        stayWild: 'Chambre d’hôtes à Oltrarno',
        stayRefuge: 'Hôtel historique près du Ponte Vecchio',
        stayComfort: 'Palazzo-boutique avec vue sur le Duomo',
        note: 'Chefs-d’œuvre de la Renaissance, ateliers d’artisans de l’Oltrarno et piazzale Michelangelo.',
        petitPlaisir: 'Gelato artisanal à la pistache de Bronte et aperitivo sur l’Arno',
        focusVariants: [
          'Florence — Galerie des Offices & Oltrarno',
          'Sienne & Collines cyprès du Val d’Orcia',
        ],
        activityTitle: 'Visite de la Galerie des Offices et ateliers de l’Oltrarno',
        activityBadge: 'Renaissance',
        activityKind: 'activity_gem',
        activityCostEur: 25,
        freeAlternative: 'Montée libre au Piazzale Michelangelo au coucher du soleil (0 €)',
        whyChosen: 'Sommet mondial de l’histoire de l’art et du bien-vivre italien',
      },
      {
        place: 'Ravello & Sentier des Dieux (Côte Amalfitaine)',
        lat: 40.649,
        lon: 14.6118,
        countryCode: 'IT',
        baseKm: 8,
        baseGainM: 220,
        stayWild: 'B&B familial à Bomerano',
        stayRefuge: 'Maison de citronniers à Ravello',
        stayComfort: 'Villa panoramique sur les jardins de Ravello',
        note: 'Terrasses suspendues au-dessus de la mer Tyrrhénienne, jardins Villa Cimbrone et citronneraies.',
        petitPlaisir: 'Granita au citron d’Amalfi face au golfe de Salerne',
        focusVariants: [
          'Ravello — Villa Cimbrone & jardins suspendus',
          'Positano — Sentier des Dieux & criques amalfitaines',
        ],
        activityTitle: 'Promenade panoramique sur le Sentier des Dieux',
        activityBadge: 'Belvédère',
        activityKind: 'scenic_detour',
        activityCostEur: 0,
        freeAlternative: 'Sentier historique libre de Bomerano à Nocelle (0 €)',
        whyChosen: 'L’un des balcons côtiers les plus photogéniques d’Europe',
      },
    ],
  },
  {
    regionTitle: 'Espagne — Andalousie',
    countryCode: 'ES',
    defaultMove: 'train',
    stops: [
      {
        place: 'Séville — Alcázar, Triana & Patios fleuris',
        lat: 37.3891,
        lon: -5.9845,
        countryCode: 'ES',
        baseKm: 8,
        baseGainM: 60,
        stayWild: 'Casa-patio dans Santa Cruz',
        stayRefuge: 'Hôtel de charme à Triana',
        stayComfort: 'Palais andalou restauré avec patio d’orangers',
        note: 'Architecture mudéjare, jardins parfumés de l’Alcázar et art de vivre sur le Guadalquivir.',
        petitPlaisir: 'Tapas chaudes et verre de xérès frais sous les orangers',
        focusVariants: [
          'Séville — Real Alcázar & quartier de Triana',
          'Cordoue — Grande Mosquée-Cathédrale & patios',
        ],
        activityTitle: 'Découverte de l’Alcázar et soirée flamenco authentique',
        activityBadge: 'Patrimoine',
        activityKind: 'activity_gem',
        activityCostEur: 22,
        freeAlternative: 'Promenade libre Plaza de España et rives de Triana (0 €)',
        whyChosen: 'Chaleur culturelle, musique et gastronomie conviviale',
      },
      {
        place: 'Grenade — Alhambra, Albaicín & Bains arabes',
        lat: 37.1773,
        lon: -3.5986,
        countryCode: 'ES',
        baseKm: 7,
        baseGainM: 150,
        stayWild: 'Carmen traditionnel dans l’Albaicín',
        stayRefuge: 'Hôtel-boutique vue Alhambra',
        stayComfort: 'Maison mauresque avec jardin face à la Sierra Nevada',
        note: 'Palais nasrides, belvédère San Nicolás et bains thermaux inspirés d’Al-Andalus.',
        petitPlaisir: 'Thé à la menthe et pâtisseries andalouses face à l’Alhambra illuminée',
        focusVariants: [
          'Grenade — Palais nasrides de l’Alhambra',
          'Grenade — Ruelles blanches de l’Albaicín & Sacromonte',
        ],
        activityTitle: 'Bains arabes traditionnels et coucher de soleil à San Nicolás',
        activityBadge: 'Bien-être',
        activityKind: 'petit_plaisir',
        activityCostEur: 35,
        freeAlternative: 'Belvédère libre San Nicolás et ruelles de l’Albaicín (0 €)',
        whyChosen: 'Alchimie parfaite entre patrimoine UNESCO et détente thermale',
      },
    ],
  },
  {
    regionTitle: 'Maroc — Fès & Essaouira',
    countryCode: 'MA',
    defaultMove: 'train',
    stops: [
      {
        place: 'Fès — Médina artisanale & Riads historiques',
        lat: 34.0331,
        lon: -5.0003,
        countryCode: 'MA',
        baseKm: 7,
        baseGainM: 110,
        stayWild: 'Dar familiale dans la médina',
        stayRefuge: 'Riad restauré près de Bab Bou Jeloud',
        stayComfort: 'Riad-palais avec patio en zellige et hammam',
        note: 'Médersas sculptées, ateliers de potiers et cuisine fassie raffinée.',
        petitPlaisir: 'Thé à la menthe fraîche et cornes de gazelle sur la terrasse du riad',
        focusVariants: [
          'Fès — Médersa Bou Inania & souks des artisans',
          'Marrakech — Jardins Majorelle & musée Yves Saint Laurent',
        ],
        activityTitle: 'Visite des médersas historiques et atelier céramique',
        activityBadge: 'Artisanat',
        activityKind: 'activity_gem',
        activityCostEur: 18,
        freeAlternative: 'Balade libre des portes et jardins Jnan Sbil (0 €)',
        whyChosen: 'Savoir-faire séculaire et gastronomie marocaine de référence',
      },
      {
        place: 'Essaouira — Remparts atlantiques & Port de pêche',
        lat: 31.5085,
        lon: -9.7595,
        countryCode: 'MA',
        baseKm: 7,
        baseGainM: 50,
        stayWild: 'Maison bleue et blanche dans la médina',
        stayRefuge: 'Riad lumineux près de la Skala',
        stayComfort: 'Riad océanique face aux remparts',
        note: 'Brise atlantique, remparts dorés, galeries d’art et sardines grillées sur le port.',
        petitPlaisir: 'Tajine de poisson aux citrons confits face à l’océan',
        focusVariants: [
          'Essaouira — Remparts de la Skala & port bleu',
          'Essaouira — Plages sauvages de Sidi Kaouki',
        ],
        activityTitle: 'Promenade des remparts et ateliers de marqueterie de thuya',
        activityBadge: 'Océan & art',
        activityKind: 'scenic_detour',
        activityCostEur: 0,
        freeAlternative: 'Accès libre aux remparts de la Skala et au port (0 €)',
        whyChosen: 'Douceur océanique, artisanat et rythme contemplatif',
      },
    ],
  },
];

const POLYVALENT_WORLD_TRACKS: readonly WorldRegionTrack[] = [
  {
    regionTitle: 'Islande — Cercle d’Or & Côte Sud',
    countryCode: 'IS',
    defaultMove: 'voiture',
    stops: [
      {
        place: 'Reykjavík & Parc national de Þingvellir',
        lat: 64.2559,
        lon: -21.129,
        countryCode: 'IS',
        baseKm: 12,
        baseGainM: 260,
        stayWild: 'Campement de Þingvellir',
        stayRefuge: 'Guesthouse islandaise du Sud',
        stayComfort: 'Hôtel design à Reykjavík',
        note: 'Faille tectonique entre deux continents, geysers actifs et piscines géothermiques.',
        petitPlaisir: 'Bain chaud géothermique local et brioche à la cannelle',
        focusVariants: [
          'Reykjavík & Faille de Þingvellir',
          'Vík — Plages de sable noir & cascades Skógafoss',
          'Jökulsárlón — Lagune glaciaire & Diamond Beach',
        ],
        activityTitle: 'Marche entre les plaques tectoniques et sources chaudes',
        activityBadge: 'Nature & volcans',
        activityKind: 'scenic_detour',
        activityCostEur: 15,
        freeAlternative: 'Sentier libre de la faille d’Almannagjá (0 €)',
        whyChosen: 'Équilibre idéal entre grand spectacle naturel et confort logistique',
      },
    ],
  },
  {
    regionTitle: 'Japon — Tokyo, Hakone & Kyoto',
    countryCode: 'JP',
    defaultMove: 'train',
    stops: [
      {
        place: 'Tokyo — Yanaka, Meiji-jingū & Hakone face au Mont Fuji',
        lat: 35.2324,
        lon: 139.1069,
        countryCode: 'JP',
        baseKm: 11,
        baseGainM: 280,
        stayWild: 'Auberge de montagne à Hakone',
        stayRefuge: 'Ryokan avec onsen à Hakone',
        stayComfort: 'Hôtel panoramique vue Mont Fuji',
        note: 'Contraste saisissant entre quartiers paisibles de Tokyo, volcans d’Hakone et temples anciens.',
        petitPlaisir: 'Onsen volcanique fumant et ramen artisanal le soir',
        focusVariants: [
          'Tokyo — Quartier ancien de Yanaka & forêt Meiji',
          'Hakone — Lac Ashi & belvédère sur le Mont Fuji',
          'Miyajima — Sanctuaire flottant & mont Misen',
        ],
        activityTitle: 'Traversée du lac Ashi et sentier des cèdres d’Hakone',
        activityBadge: 'Culture & nature',
        activityKind: 'activity_gem',
        activityCostEur: 20,
        freeAlternative: 'Ancienne route pavée du Tōkaidō en accès libre (0 €)',
        whyChosen: 'Combine efficacité ferroviaire, patrimoine et randonnée panoramique',
      },
    ],
  },
  {
    regionTitle: 'Nouvelle-Zélande — Volcans & Fjords',
    countryCode: 'NZ',
    defaultMove: 'voiture',
    stops: [
      {
        place: 'Tongariro & Queenstown — Lac Wakatipu',
        lat: -45.0312,
        lon: 168.6626,
        countryCode: 'NZ',
        baseKm: 14,
        baseGainM: 520,
        stayWild: 'Campement DOC au bord du lac',
        stayRefuge: 'Lodge de randonneurs à Queenstown',
        stayComfort: 'Hôtel vue lac Wakatipu',
        note: 'Lacs émeraude volcaniques au nord puis fjords et montagnes spectaculaires au sud.',
        petitPlaisir: 'Pause café au soleil face aux Remarkables',
        focusVariants: [
          'Tongariro — Crêtes volcaniques & lacs émeraude',
          'Queenstown — Ben Lomond & rives du lac Wakatipu',
          'Milford Sound — Fjord & cascades géantes',
        ],
        activityTitle: 'Randonnée panoramique sur les hauteurs du lac Wakatipu',
        activityBadge: 'Grands paysages',
        activityKind: 'scenic_detour',
        activityCostEur: 0,
        freeAlternative: 'Sentier libre de Queenstown Hill & Bob’s Cove (0 €)',
        whyChosen: 'Variété maximale entre volcans, lacs alpins et fjords',
      },
    ],
  },
  {
    regionTitle: 'Chili — Désert d’Atacama & Valparaíso',
    countryCode: 'CL',
    defaultMove: 'bus',
    stops: [
      {
        place: 'San Pedro de Atacama — Vallée de la Lune & Salars',
        lat: -22.9087,
        lon: -68.1997,
        countryCode: 'CL',
        baseKm: 12,
        baseGainM: 340,
        stayWild: 'Campement désertique sous les étoiles',
        stayRefuge: 'Casa en adobe à San Pedro',
        stayComfort: 'Lodge désertique avec observatoire',
        note: 'Canyons de sel sculptés, lagunes altiplano peuplées de flamants roses et ciel le plus pur du globe.',
        petitPlaisir: 'Observation des constellations de l’hémisphère Sud au calme',
        focusVariants: [
          'San Pedro de Atacama — Vallée de la Lune',
          'Altiplano — Lagunes Miscanti & Salar de Tara',
          'Valparaíso — Collines colorées & Pacifique',
        ],
        activityTitle: 'Coucher de soleil sur la Vallée de la Lune et ciel étoilé',
        activityBadge: 'Désert & étoiles',
        activityKind: 'scenic_detour',
        activityCostEur: 18,
        freeAlternative: 'Observation libre du ciel nocturne en bordure d’oasis (0 €)',
        whyChosen: 'Paysages minéraux hors du commun et astronomie mondiale',
      },
    ],
  },
  {
    regionTitle: 'Maroc — Haut Atlas & Océan',
    countryCode: 'MA',
    defaultMove: 'voiture',
    stops: [
      {
        place: 'Vallée d’Imlil (Haut Atlas) & Aït Benhaddou',
        lat: 31.1369,
        lon: -7.919,
        countryCode: 'MA',
        baseKm: 13,
        baseGainM: 540,
        stayWild: 'Bivouac de vallée berbère',
        stayRefuge: 'Gîte d’étape berbère à Imlil',
        stayComfort: 'Kasbah de charme face à l’Atlas',
        note: 'Villages en pisé accrochés aux pentes de l’Atlas, cols lumineux et accueil chaleureux.',
        petitPlaisir: 'Tajine parfumé aux amandes et thé à la menthe en terrasse',
        focusVariants: [
          'Vallée d’Imlil — Balcons du Toubkal',
          'Aït Benhaddou — Ksar UNESCO & vallée de l’Ounila',
          'Agadir & Criques sauvages de Taghazout',
        ],
        activityTitle: 'Marche entre les villages berbères de la vallée d’Imlil',
        activityBadge: 'Atlas & rencontre',
        activityKind: 'activity_gem',
        activityCostEur: 15,
        freeAlternative: 'Sentiers muletiers libres entre Aroumd et Tamatert (0 €)',
        whyChosen: 'Allie randonnée accessible, patrimoine et hospitalité',
      },
    ],
  },
  {
    regionTitle: 'Norvège — Fjords de l’Ouest',
    countryCode: 'NO',
    defaultMove: 'train',
    stops: [
      {
        place: 'Bergen, Aurlandsfjord & Geirangerfjord',
        lat: 60.8608,
        lon: 7.1144,
        countryCode: 'NO',
        baseKm: 13,
        baseGainM: 480,
        stayWild: 'Bivouac légal Allemannsretten au bord du fjord (0 €)',
        stayRefuge: 'Cabane DNT sur les hauteurs d’Aurland',
        stayComfort: 'Hôtel historique en bois au bord du fjord',
        note: 'Train panoramique de Flåm, belvédères vertigineux sur les fjords et villages portuaires.',
        petitPlaisir: 'Gaufre norvégienne chaude au brunost face aux cascades du fjord',
        focusVariants: [
          'Bergen — Quartier Bryggen & plateau du mont Fløyen',
          'Aurlandsfjord — Belvédère Stegastein & vallée d’Aurlandsdalen',
          'Geirangerfjord — Crêtes de Skageflå & Ålesund',
        ],
        activityTitle: 'Randonnée balcon vers la ferme suspendue de Skageflå',
        activityBadge: 'Fjords',
        activityKind: 'scenic_detour',
        activityCostEur: 0,
        freeAlternative: 'Sentier libre surplombant le fjord (Allemannsretten — 0 €)',
        whyChosen: 'Combinaison fluide de train panoramique, bateau et randonnée',
      },
    ],
  },
  {
    regionTitle: 'Portugal — Açores & Madère',
    countryCode: 'PT',
    defaultMove: 'marche',
    stops: [
      {
        place: 'São Miguel — Lacs volcaniques de Sete Cidades',
        lat: 37.8615,
        lon: -25.7945,
        countryCode: 'PT',
        baseKm: 13,
        baseGainM: 420,
        stayWild: 'Campement côtier des Açores',
        stayRefuge: 'Maison en pierre volcanique à Furnas',
        stayComfort: 'Quinta botanique avec bassins thermaux',
        note: 'Crêtes de caldeiras verdoyantes, sources chaudes de Furnas et plantations de thé atlantiques.',
        petitPlaisir: 'Bain thermal en forêt tropicale à Terra Nostra',
        focusVariants: [
          'São Miguel — Crête de Sete Cidades',
          'Furnas — Vallée géothermique & sources chaudes',
        ],
        activityTitle: 'Tour des crêtes de Sete Cidades et sources de Furnas',
        activityBadge: 'Îles volcaniques',
        activityKind: 'scenic_detour',
        activityCostEur: 12,
        freeAlternative: 'Belvédère libre Boca do Inferno et sentiers de caldeira (0 €)',
        whyChosen: 'Nature volcanique luxuriante et bains chauds naturels',
      },
    ],
  },
  {
    regionTitle: 'Écosse — Highlands & Île de Skye',
    countryCode: 'GB',
    defaultMove: 'train',
    stops: [
      {
        place: 'Île de Skye — Quiraing, Old Man of Storr & Glen Coe',
        lat: 57.6435,
        lon: -6.2654,
        countryCode: 'GB',
        baseKm: 13,
        baseGainM: 490,
        stayWild: 'Bivouac libre Scottish Outdoor Access Code (0 €)',
        stayRefuge: 'Bothy écossais / auberge de Portree',
        stayComfort: 'Inn chaleureux au feu de tourbe à Portree',
        note: 'Crêtes sculptées par l’Atlantique Nord, lochs brumeux et pubs musicaux chaleureux.',
        petitPlaisir: 'Soupe cullen skink fumante au coin du feu après la lande',
        focusVariants: [
          'Île de Skye — Crêtes du Quiraing & Old Man of Storr',
          'Highlands — Vallée dramatique de Glen Coe & Loch Ness',
        ],
        activityTitle: 'Boucle panoramique sur les falaises du Quiraing',
        activityBadge: 'Highlands',
        activityKind: 'scenic_detour',
        activityCostEur: 0,
        freeAlternative: 'Droit d’accès libre écossais sur toutes les landes (0 €)',
        whyChosen: 'Ambiance dramatique du Nord et étape finale mémorable',
      },
    ],
  },
];

function selectWorldTracksForDna(
  archetype: TravelerDnaProfile['archetype'],
  durationDays: number
): readonly WorldRegionTrack[] {
  let pool: readonly WorldRegionTrack[];
  if (archetype === 'explorateur_sauvage' || archetype === 'sportif_engage') {
    pool = WILD_ATHLETE_WORLD_TRACKS;
  } else if (archetype === 'epicurien_culturel' || archetype === 'esthete_contemplatif') {
    pool = CULTURAL_EPICUREAN_WORLD_TRACKS;
  } else {
    pool = POLYVALENT_WORLD_TRACKS;
  }

  const targetRegionCount =
    durationDays >= 240
      ? pool.length
      : durationDays >= 120
        ? Math.min(pool.length, 6)
        : durationDays >= 45
          ? Math.min(pool.length, 5)
          : durationDays >= 15
            ? Math.min(pool.length, 4)
            : Math.min(pool.length, Math.max(2, Math.ceil(durationDays / 4)));

  return pool.slice(0, Math.max(1, targetRegionCount));
}

function buildWorldTourStages(params: {
  intent: ResolvedTripIntent;
  fusion: UserFusionContext;
}): DispatchedStageSeed[] {
  const { intent, fusion } = params;
  const archetype = resolveEffectiveArchetype(fusion, intent);
  const tightBudget =
    intent.budgetEur != null &&
    intent.budgetEur / Math.max(1, intent.durationDays) <= 65;
  const stayKind = resolveStayKind(intent, archetype, tightBudget);

  const totalDays = Math.max(1, Math.min(365, intent.durationDays));
  const selectedRegions = selectWorldTracksForDna(archetype, totalDays);
  const regionCount = selectedRegions.length;

  // Répartition proportionnelle exacte des jours sur les régions sélectionnées (somme === totalDays)
  const basePerRegion = Math.floor(totalDays / regionCount);
  const remainder = totalDays % regionCount;

  const primaryWish = fusion.dna?.implicitWishes[0];
  const primarySourceTag = primaryWish
    ? sourceTagFor(primaryWish.source)
    : "D'après ton profil LKDV";

  const stages: DispatchedStageSeed[] = [];
  let currentDay = 1;

  for (let rIdx = 0; rIdx < regionCount; rIdx += 1) {
    const region = selectedRegions[rIdx];
    const daysInRegion = basePerRegion + (rIdx < remainder ? 1 : 0);

    for (let dLocal = 0; dLocal < daysInRegion; dLocal += 1) {
      const stopIdx = dLocal % region.stops.length;
      const cycle = Math.floor(dLocal / region.stops.length);
      const stop = region.stops[stopIdx];

      const variantIdx = (dLocal + cycle) % stop.focusVariants.length;
      const place = dLocal < region.stops.length ? stop.place : stop.focusVariants[variantIdx];

      const angle = ((dLocal * 1.15) % (Math.PI * 2));
      const radiusDeg = cycle === 0 ? 0 : Math.min(0.32, 0.14 + 0.08 * cycle);
      const lat = round4(stop.lat + Math.sin(angle) * radiusDeg);
      const lon = round4(stop.lon + Math.cos(angle) * radiusDeg);

      const prev = stages[stages.length - 1] ?? null;
      const jumpKm = prev ? haversineKm(prev.lat, prev.lon, lat, lon) : 0;
      const isIntercontinentalJump = dLocal === 0 && rIdx > 0 && jumpKm > 900;
      const move = isIntercontinentalJump
        ? 'vol'
        : dLocal === 0 && rIdx > 0
          ? 'train'
          : region.defaultMove;

      const { distanceKm, elevationGainM } = calibrateMetrics(
        stop.baseKm,
        stop.baseGainM,
        archetype,
        fusion,
        intent
      );

      const stayName =
        stayKind === 'bivouac'
          ? stop.stayWild
          : stayKind === 'refuge'
            ? stop.stayRefuge
            : stop.stayComfort;

      const suggestedActivities: DispatchedStageActivity[] = [
        {
          title: stop.activityTitle,
          badge: stop.activityBadge,
          kind: stop.activityKind,
          costEur: tightBudget ? 0 : stop.activityCostEur,
          freeAlternativeLabel: stop.freeAlternative,
          whyChosen: stop.whyChosen,
          timeSlot: '09h30–15h30',
        },
        {
          title: stop.petitPlaisir,
          badge: isIntercontinentalJump ? 'Escale & confort' : 'Attention parcours',
          kind: 'petit_plaisir',
          costEur: tightBudget ? 0 : 16,
          freeAlternativeLabel: 'Pause panoramique libre avec encas local (0 €)',
          whyChosen: isIntercontinentalJump
            ? 'Récupération douce après le transit longue distance entre chapitres'
            : 'Attention de parcours adaptée à ton rythme et à la région',
          timeSlot: '18h00–19h30',
        },
      ];

      stages.push({
        day: currentDay,
        place,
        from: prev ? prev.place : intent.origin,
        lat,
        lon,
        countryCode: stop.countryCode,
        regionTitle: region.regionTitle,
        move,
        distanceKm,
        elevationGainM,
        stayKind,
        stayName,
        note: isIntercontinentalJump
          ? `Transition vers ${region.regionTitle} · ${stop.note}`
          : stop.note,
        dnaReason:
          archetype === 'explorateur_sauvage' || archetype === 'sportif_engage'
            ? `Chapitre ${region.regionTitle} choisi pour ton ADN outdoor/sportif (${distanceKm} km · ${elevationGainM} m D+).`
            : archetype === 'epicurien_culturel' || archetype === 'esthete_contemplatif'
              ? `Chapitre ${region.regionTitle} choisi pour ton ADN culturel & contemplatif (rythme doux, patrimoine et terroir).`
              : `Chapitre ${region.regionTitle} équilibré entre nature emblématique et culture locale.`,
        dnaSourceTag: primarySourceTag,
        petitPlaisir: stop.petitPlaisir,
        suggestedActivities,
      });

      currentDay += 1;
    }
  }

  return stages;
}

/* ========================================================================== *
 * 3. FALLBACK GÉNÉRIQUE MULTI-ÉCHELLES (ZÉRO "SECTEUR N" JAMAIS)             *
 * ========================================================================== */

interface GenericTemplate {
  suffix: string;
  bearingDeg: number;
  radiusKm: number;
  baseKm: number;
  baseGainM: number;
  activityTitle: string;
  activityBadge: string;
  activityKind: DispatchedStageActivity['kind'];
  petitPlaisir: string;
  note: string;
}

const GENERIC_OUTDOOR_TEMPLATES: readonly GenericTemplate[] = [
  {
    suffix: 'Porte d’entrée & sentier belvédère',
    bearingDeg: 0,
    radiusKm: 0,
    baseKm: 14,
    baseGainM: 520,
    activityTitle: 'Mise en jambe sur les premiers belvédères naturels',
    activityBadge: 'Mise en jambe',
    activityKind: 'scenic_detour',
    petitPlaisir: 'Boisson chaude et spécialité locale face au relief',
    note: 'Prise de repères sur le terrain et premier panorama d’ensemble sur le massif.',
  },
  {
    suffix: 'Crêtes Nord & panoramas sauvages',
    bearingDeg: 35,
    radiusKm: 11,
    baseKm: 18,
    baseGainM: 840,
    activityTitle: 'Traversée des crêtes Nord hors sentiers battus',
    activityBadge: 'Crêtes',
    activityKind: 'activity_gem',
    petitPlaisir: 'Pause pique-nique panoramique face aux sommets',
    note: 'Étape engagée le long des lignes de crête avec vue dégagée sur les vallées voisines.',
  },
  {
    suffix: 'Vallée Est & clairières de bivouac',
    bearingDeg: 105,
    radiusKm: 13,
    baseKm: 17,
    baseGainM: 710,
    activityTitle: 'Affût nature et bivouac en lisière de vallée',
    activityBadge: 'Bivouac',
    activityKind: 'bivouac_spot',
    petitPlaisir: 'Infusion chaude sous les étoiles loin des lumières',
    note: 'Descente vers une vallée préservée idéale pour observer la faune au crépuscule.',
  },
  {
    suffix: 'Hauts plateaux Sud & cols d’altitude',
    bearingDeg: 185,
    radiusKm: 14,
    baseKm: 19,
    baseGainM: 890,
    activityTitle: 'Franchissement des hauts plateaux et cols panoramiques',
    activityBadge: 'Hauts plateaux',
    activityKind: 'scenic_detour',
    petitPlaisir: 'Fromage fermier et pain de campagne au refuge d’étape',
    note: 'Grand espace ouvert sur les hauts plateaux, atmosphère sauvage et lumière rasante.',
  },
  {
    suffix: 'Gorges Ouest & boucle des torrents',
    bearingDeg: 260,
    radiusKm: 12,
    baseKm: 16,
    baseGainM: 640,
    activityTitle: 'Sentier en balcon au-dessus des gorges et cascades',
    activityBadge: 'Gorges',
    activityKind: 'activity_gem',
    petitPlaisir: 'Baignade fraîche en vasque naturelle et goûter local',
    note: 'Retour en boucle fluide par les gorges fraîches et passerelles boisées.',
  },
  {
    suffix: 'Belvédère des cimes & traversée finale',
    bearingDeg: 315,
    radiusKm: 8,
    baseKm: 15,
    baseGainM: 580,
    activityTitle: 'Boucle finale au lever du jour sur le grand belvédère',
    activityBadge: 'Final',
    activityKind: 'scenic_detour',
    petitPlaisir: 'Repas chaud de célébration en auberge de vallée',
    note: 'Dernier grand point de vue avant de refermer la boucle en douceur.',
  },
];

const GENERIC_CULTURAL_TEMPLATES: readonly GenericTemplate[] = [
  {
    suffix: 'Cœur historique, ruelles & marchés',
    bearingDeg: 0,
    radiusKm: 0,
    baseKm: 7,
    baseGainM: 90,
    activityTitle: 'Découverte du centre ancien et des halles gourmandes',
    activityBadge: 'Patrimoine',
    activityKind: 'activity_gem',
    petitPlaisir: 'Café en terrasse et pâtisserie locale du matin',
    note: 'Immersion douce dans l’architecture locale, les places vivantes et le terroir.',
  },
  {
    suffix: 'Collines panoramiques & villages perchés',
    bearingDeg: 50,
    radiusKm: 9,
    baseKm: 8,
    baseGainM: 180,
    activityTitle: 'Balade vers les villages perchés et ateliers d’artisans',
    activityBadge: 'Terroir',
    activityKind: 'scenic_detour',
    petitPlaisir: 'Dégustation de produits régionaux sur un belvédère',
    note: 'Échappée lumineuse sur les hauteurs environnantes, entre vignobles et placettes calmes.',
  },
  {
    suffix: 'Vallée voisine, jardins & musées',
    bearingDeg: 135,
    radiusKm: 11,
    baseKm: 7,
    baseGainM: 110,
    activityTitle: 'Visite culturelle des musées et jardins remarquables',
    activityBadge: 'Culture',
    activityKind: 'activity_gem',
    petitPlaisir: 'Pause thé ou glace artisanale à l’ombre des jardins',
    note: 'Journée dédiée à l’histoire locale, aux arts et aux espaces apaisants.',
  },
  {
    suffix: 'Rivages, belvédères & tables locales',
    bearingDeg: 225,
    radiusKm: 10,
    baseKm: 8,
    baseGainM: 130,
    activityTitle: 'Promenade au fil de l’eau et coucher de soleil panoramique',
    activityBadge: 'Contemplation',
    activityKind: 'scenic_detour',
    petitPlaisir: 'Dîner de spécialités locales face aux lumières du soir',
    note: 'Rythme contemplatif le long des berges et belvédères au soleil déclinant.',
  },
  {
    suffix: 'Quartiers d’artisans & promenades secrètes',
    bearingDeg: 305,
    radiusKm: 7,
    baseKm: 6,
    baseGainM: 85,
    activityTitle: 'Parcours des galeries indépendantes et venelles cachées',
    activityBadge: 'Art de vivre',
    activityKind: 'petit_plaisir',
    petitPlaisir: 'Brunch ou spécialité maison dans une adresse confidentielle',
    note: 'Clôture en douceur à la découverte des adresses confidentielles et artisans.',
  },
];

function buildGenericRegionalStages(params: {
  intent: ResolvedTripIntent;
  fusion: UserFusionContext;
  destLat: number;
  destLon: number;
  countryCode: string | null;
}): DispatchedStageSeed[] {
  const { intent, fusion, destLat, destLon, countryCode } = params;
  const archetype = resolveEffectiveArchetype(fusion, intent);
  const tightBudget =
    intent.budgetEur != null &&
    intent.budgetEur / Math.max(1, intent.durationDays) <= 65;
  const stayKind = resolveStayKind(intent, archetype, tightBudget);

  const isCultural =
    archetype === 'epicurien_culturel' ||
    archetype === 'esthete_contemplatif' ||
    intent.activity === 'citytrip' ||
    intent.activity === 'cultural';
  const templates = isCultural ? GENERIC_CULTURAL_TEMPLATES : GENERIC_OUTDOOR_TEMPLATES;

  const totalDays = Math.max(1, Math.min(365, intent.durationDays));
  const cosLat = Math.max(0.2, Math.cos((destLat * Math.PI) / 180));
  const primaryWish = fusion.dna?.implicitWishes[0];
  const sourceTag = primaryWish ? sourceTagFor(primaryWish.source) : "D'après ton profil LKDV";
  const stages: DispatchedStageSeed[] = [];

  for (let i = 0; i < totalDays; i += 1) {
    const tpl = templates[i % templates.length];
    const lap = Math.floor(i / templates.length);
    const radiusKm = tpl.radiusKm * (1 + lap * 0.35);
    const rad = ((tpl.bearingDeg + lap * 24) * Math.PI) / 180;
    const lat = round4(destLat + (radiusKm * Math.cos(rad)) / 111);
    const lon = round4(destLon + (radiusKm * Math.sin(rad)) / (111 * cosLat));

    const { distanceKm, elevationGainM } = calibrateMetrics(
      tpl.baseKm,
      tpl.baseGainM,
      archetype,
      fusion,
      intent
    );

    const place =
      lap === 0
        ? `${intent.destination} — ${tpl.suffix}`
        : `${intent.destination} — ${tpl.suffix} (boucle élargie)`;

    const stayName =
      stayKind === 'bivouac'
        ? `Spot nature & bivouac de ${intent.destination} (0 €)`
        : stayKind === 'refuge'
          ? `Refuge / gîte d’étape de ${intent.destination}`
          : `Hébergement de charme à ${intent.destination}`;

    stages.push({
      day: i + 1,
      place,
      from: i === 0 ? intent.origin : stages[i - 1].place,
      lat,
      lon,
      countryCode,
      regionTitle: intent.destination,
      move: i === 0 ? (intent.carFree ? 'train' : 'voiture') : isCultural ? 'marche' : 'marche',
      distanceKm,
      elevationGainM,
      stayKind,
      stayName,
      note: tpl.note,
      dnaReason: `Étape générée autour de ${intent.destination} selon ton ADN ${archetype.replace('_', ' ')}.`,
      dnaSourceTag: sourceTag,
      petitPlaisir: tpl.petitPlaisir,
      suggestedActivities: [
        {
          title: tpl.activityTitle,
          badge: tpl.activityBadge,
          kind: tpl.activityKind,
          costEur: tightBudget ? 0 : isCultural ? 15 : 0,
          freeAlternativeLabel: 'Parcours libre et points de vue ouverts (0 €)',
          whyChosen: `Sélectionné pour correspondre à ton rythme ${intent.pace} et ton profil LKDV`,
          timeSlot: '10h00–16h00',
        },
        {
          title: tpl.petitPlaisir,
          badge: 'Attention parcours',
          kind: 'petit_plaisir',
          costEur: tightBudget ? 0 : 14,
          freeAlternativeLabel: 'Pause conviviale avec pique-nique du marché (0 €)',
          whyChosen: 'Moment de respiration calibré sur la journée',
          timeSlot: '17h30–19h00',
        },
      ],
    });
  }

  return stages;
}

/**
 * Construit un squelette d'étapes 100 % nommé, géolocalisé et divergeant selon l'ADN Voyageur
 * pour toute durée de 1 à 365 jours — sans JAMAIS produire « Destination — Secteur N ».
 */
export function buildDnaParameterizedStages(params: {
  intent: ResolvedTripIntent;
  fusion: UserFusionContext;
  destLat: number;
  destLon: number;
  countryCode: string | null;
}): DispatchedStageSeed[] {
  const { intent, fusion, destLat, destLon, countryCode } = params;
  const normDest = normalizeText(intent.destination);

  if (LAPLAND_DEST_RE.test(normDest)) {
    return buildLaplandStages({ intent, fusion });
  }

  if (WORLD_TOUR_DEST_RE.test(normDest) || intent.durationDays >= 45) {
    return buildWorldTourStages({ intent, fusion });
  }

  return buildGenericRegionalStages({
    intent,
    fusion,
    destLat,
    destLon,
    countryCode,
  });
}
