import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { straightLineKm } from '../engine/realPlanAssembler';
import type { ResolvedTripIntent } from '../engine/deductionEngine';
import {
  emptyCorridorEcosystemBundle,
  fuzzWildSpot250m,
  loadCorridorEcosystemItems,
  type CorridorAuthor,
  type CorridorEcosystemBundle,
} from '../server/corridorSocialPokedexLoader';
import type { CompasV6Day, CompasV6MapPoi, TravelerImplicitWish, UserFusionContext } from '../types';
import { inferDiscoveryActivityTypeFromText } from '@/features/discovery-activities/poiVisuals';
import type { DayCoupledState, RouteDecisionNode } from './types';

export interface AiStageActivitySeed {
  day: number;
  title: string;
  badge?: string;
  whyChosen?: string;
  timeSlot?: string | null;
  costDeltaEur?: number | null;
  provenanceBadge?: string | null;
}

type FlexibleMapPoi = CompasV6MapPoi & {
  kind?: string;
  day?: number;
};

function addDaysIso(iso: string, delta: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function relationLabelFr(relation: CorridorAuthor['relation']): string {
  if (relation === 'ami') return 'abonné(e)';
  if (relation === 'club') return 'membre de ton club';
  return 'communauté LKDV';
}

function wishProvenanceLabel(wish: TravelerImplicitWish | undefined): string {
  if (!wish) return 'Adapté à ton ADN Voyageur';
  if (wish.source === 'community_post') return 'D’après ton post communauté';
  if (wish.source === 'comment') return 'D’après ton commentaire communauté';
  if (wish.source === 'saved_post') return 'D’après tes inspirations enregistrées';
  if (wish.source === 'carnet') return 'D’après tes carnets de voyage';
  return 'D’après ton Pokédex LKDV';
}

function isWinterMonthIso(iso: string): boolean {
  const month = Number(iso.slice(5, 7));
  return Number.isFinite(month) && (month >= 11 || month <= 3);
}

function shortStagePlace(day: CompasV6Day): string {
  const clean = (day.to || day.title || 'cette étape').trim();
  return clean.length > 42 ? `${clean.slice(0, 39).trim()}…` : clean;
}

interface CandidateActivitySpec {
  key: string;
  day: CompasV6Day;
  title: string;
  badge: string;
  whyChosen: string;
  impactLabel: string;
  timeSlot: string;
  costDeltaEur: number;
  provenanceBadge: string;
  altLabel: string;
  deltaMin: number;
  externalUrl?: string | null;
}

function buildDnaTailoredActivities(params: {
  validDays: CompasV6Day[];
  intent: ResolvedTripIntent;
  fusion: UserFusionContext;
  isOutdoor: boolean;
  isArctic: boolean;
  isCold: boolean;
  isTightBudget: boolean;
}): CandidateActivitySpec[] {
  const { validDays, intent, fusion, isOutdoor, isArctic, isCold, isTightBudget } = params;
  const implicitWishes = fusion.dna?.implicitWishes ?? [];
  const allWishTokens = [
    ...intent.wishes,
    ...implicitWishes.map((w) => `${w.keyword} ${w.label}`),
  ].map((s) => s.toLowerCase());

  const auroraImplicitWish = implicitWishes.find((w) =>
    /aurore|aurora|northern_lights|ciel_etoile/i.test(`${w.keyword} ${w.label}`),
  );
  const hasAuroraWish =
    Boolean(auroraImplicitWish) ||
    allWishTokens.some((w) => /aurore|aurora|northern/i.test(w));
  const wildlifeWish = implicitWishes.find((w) =>
    /faune|wildlife|animau|renne|oiseau|pokedex/i.test(`${w.keyword} ${w.label}`),
  );
  const hasWildlifeSignal =
    Boolean(wildlifeWish) ||
    allWishTokens.some((w) => /faune|wildlife|animau|renne|nature/i.test(w)) ||
    (fusion.dna?.pokedexAffinities?.observedCount ?? 0) >= 3;

  const archetype =
    fusion.dna?.archetype ??
    (fusion.inferredProfile === 'aventurier'
      ? 'explorateur_sauvage'
      : fusion.inferredProfile === 'touriste'
        ? 'epicurien_culturel'
        : 'polyvalent');

  const specs: CandidateActivitySpec[] = [];
  const usedDayNumbers = new Set<number>();
  const pickDay = (preferredIdx: number): CompasV6Day => {
    const clamped = Math.max(0, Math.min(validDays.length - 1, preferredIdx));
    if (!usedDayNumbers.has(validDays[clamped].day)) {
      usedDayNumbers.add(validDays[clamped].day);
      return validDays[clamped];
    }
    const free = validDays.find((d) => !usedDayNumbers.has(d.day));
    if (free) {
      usedDayNumbers.add(free.day);
      return free;
    }
    return validDays[clamped];
  };

  // 1. Chasse aux aurores boréales (prioritaire si souhait ADN ou latitude arctique >= 64°)
  if (hasAuroraWish || isArctic) {
    const darkSkyDay =
      validDays.find((d) => /saariselk|inari|abisko|troms|lofoten/i.test(`${d.title} ${d.to}`)) ??
      pickDay(Math.min(validDays.length - 1, 1));
    usedDayNumbers.add(darkSkyDay.day);
    const place = shortStagePlace(darkSkyDay);
    const costEur = isTightBudget ? 0 : 28;
    const provenance = auroraImplicitWish
      ? wishProvenanceLabel(auroraImplicitWish)
      : hasAuroraWish
        ? 'D’après tes envies de voyage'
        : 'Fenêtre ciel noir arctique';

    specs.push({
      key: `aurora-j${darkSkyDay.day}`,
      day: darkSkyDay,
      title: `Chasse aux aurores boréales (ciel noir) — ${place}`,
      badge: costEur === 0 ? 'Aurores · Tactique 0 €' : 'Aurores boréales · Ciel noir',
      whyChosen: auroraImplicitWish
        ? `Placé sur un belvédère hors pollution lumineuse près de ${place} pour réaliser ton envie d’aurores boréales repérée dans ton profil (« ${auroraImplicitWish.excerpt.slice(0, 70)} »).`
        : `Fenêtre nocturne optimale sous l’ovale auroral autour de ${place}, sur un horizon nord dégagé et accessible à pied depuis ton étape.`,
      impactLabel: costEur === 0 ? '21h30 – 00h30 · Autonomie 0 €' : `21h30 – 00h30 · ~${costEur} €/pers.`,
      timeSlot: '21h30 – 00h30',
      costDeltaEur: costEur,
      provenanceBadge: provenance,
      altLabel: 'Observer directement depuis le seuil du camp (0 € · 0 km)',
      deltaMin: -60,
      externalUrl: null,
    });
  }

  // 2. Activités arctiques / polaires multi-étapes
  if (isArctic) {
    if (validDays.length >= 1) {
      const dayTaiga = pickDay(0);
      const place = shortStagePlace(dayTaiga);
      specs.push({
        key: `arctic-taiga-j${dayTaiga.day}`,
        day: dayTaiga,
        title: `Immersion raquettes & piste de taïga — ${place}`,
        badge: 'Outdoor polaire · Étape',
        whyChosen: `Mise en jambes calibrée sur ton profil ${archetype.replace('_', ' ')} : traversée de forêt boréale et crêtes enneigées autour de ${place} dans la fenêtre lumineuse.`,
        impactLabel: isTightBudget ? '2h30 · Prêt/location douce' : '3h · Raquettes / ski nordique',
        timeSlot: '10h00 – 13h00',
        costDeltaEur: isTightBudget ? 15 : 38,
        provenanceBadge: 'Calibré ADN & saison polaire',
        altLabel: 'Remplacer par une boucle pédestre damée gratuite (0 €)',
        deltaMin: -90,
        externalUrl: `https://www.manawa.com/fr-FR/search?q=${encodeURIComponent(`${place} snowshoeing`)}`,
      });
    }

    if (validDays.length >= 3) {
      const dayWildlife = pickDay(2);
      const place = shortStagePlace(dayWildlife);
      specs.push({
        key: `arctic-wildlife-j${dayWildlife.day}`,
        day: dayWildlife,
        title: `Affût faune arctique (rennes & lagopèdes) — ${place}`,
        badge: 'Faune sauvage · Pokédex',
        whyChosen: hasWildlifeSignal
          ? `Créneau calme au lever du jour près de ${place} aligné avec ton affinité faune/Pokédex pour observer rennes sauvages et oiseaux boréaux sans dérangement.`
          : `Approche silencieuse en lisière de forêt boréale autour de ${place} pour observer la faune arctique dans son habitat naturel.`,
        impactLabel: '1h30 · Observation silencieuse 0 €',
        timeSlot: '08h30 – 10h00',
        costDeltaEur: 0,
        provenanceBadge: wildlifeWish ? wishProvenanceLabel(wildlifeWish) : 'Affinité Pokédex & faune',
        altLabel: 'Poursuivre directement sur l’itinéraire principal (-45 min)',
        deltaMin: -45,
        externalUrl: null,
      });
    }

    if (validDays.length >= 4) {
      const dayCulture = pickDay(3);
      const place = shortStagePlace(dayCulture);
      specs.push({
        key: `arctic-sami-j${dayCulture.day}`,
        day: dayCulture,
        title: `Rencontre culture Sámi & artisanat du Grand Nord — ${place}`,
        badge: 'Culture locale · Étape',
        whyChosen: `Complète la dimension outdoor par une immersion culturelle authentique à ${place} : histoire arctique, savoir-faire traditionnel et cuisine nordique.`,
        impactLabel: '2h · Musée / artisanat local',
        timeSlot: '14h00 – 16h00',
        costDeltaEur: isTightBudget ? 14 : 26,
        provenanceBadge: 'Équilibre terrain & culture locale',
        altLabel: 'Garder l’après-midi libre au village (0 €)',
        deltaMin: -90,
        externalUrl: `https://www.viator.com/searchResults/all?text=${encodeURIComponent(place)}`,
      });
    }
  } else {
    // 3. Activités non-arctiques calibrées sur l'archétype ADN & réparties sur plusieurs étapes
    const isAdventureDna =
      archetype === 'explorateur_sauvage' ||
      archetype === 'sportif_engage' ||
      (fusion.inferredProfile === 'aventurier' && isOutdoor);

    const firstDay = pickDay(Math.min(validDays.length - 1, 1));
    const place1 = shortStagePlace(firstDay);

    if (isAdventureDna) {
      specs.push({
        key: `adv-sensation-j${firstDay.day}`,
        day: firstDay,
        title: isCold
          ? `Sortie ski nordique / raquettes hors-piste — ${place1}`
          : `Parapente, canyoning ou kayak encadré — ${place1}`,
        badge: 'Expérience Outdoor ciblée',
        whyChosen: `Sélectionné pour ton profil ${archetype.replace('_', ' ')} (${intent.level}) : une demi-journée sensations encadrée directement greffée à l’étape J${firstDay.day}.`,
        impactLabel: isTightBudget ? 'Demi-journée · Option locale douce' : 'Demi-journée · Partenaire Manawa / Viator',
        timeSlot: '14h00 – 17h00',
        costDeltaEur: isTightBudget ? 35 : 65,
        provenanceBadge: 'Calibré ADN sportif & outdoor',
        altLabel: 'Garder une demi-journée libre / récupération (0 €)',
        deltaMin: -120,
        externalUrl: `https://www.manawa.com/fr-FR/search?q=${encodeURIComponent(place1)}`,
      });
    } else {
      specs.push({
        key: `cult-gem-j${firstDay.day}`,
        day: firstDay,
        title: `Visite guidée, patrimoine ou musée incontournable — ${place1}`,
        badge: 'Activité culturelle ciblée',
        whyChosen: `Sélectionné pour ton profil ${archetype.replace('_', ' ')} : visite coupe-file ou découverte patrimoniale à intégrer sur la respiration de J${firstDay.day}.`,
        impactLabel: '2h · Partenaire Tiqets / Viator',
        timeSlot: '10h30 – 12h30',
        costDeltaEur: isTightBudget ? 12 : 24,
        provenanceBadge: 'Calibré ADN culturel',
        altLabel: 'Garder une demi-journée libre / flânerie (0 €)',
        deltaMin: -120,
        externalUrl: `https://www.viator.com/searchResults/all?text=${encodeURIComponent(place1)}`,
      });
    }

    if (validDays.length >= 3) {
      const secondDay = pickDay(Math.min(validDays.length - 1, 2));
      const place2 = shortStagePlace(secondDay);
      specs.push({
        key: `second-gem-j${secondDay.day}`,
        day: secondDay,
        title: hasWildlifeSignal
          ? `Affût faune locale & balade photo au lever du jour — ${place2}`
          : `Marché producteur & spécialités locales — ${place2}`,
        badge: hasWildlifeSignal ? 'Nature & Pokédex' : 'Gastronomie & terroir',
        whyChosen: hasWildlifeSignal
          ? `Point d’observation tranquille près de ${place2} recommandé pour enrichir ton Pokédex faune/flore sans quitter ton axe d’étape.`
          : `Halte gourmande et ravitaillement en produits locaux à ${place2} pour goûter le terroir sans alourdir le budget.`,
        impactLabel: hasWildlifeSignal ? '1h30 · Observation libre 0 €' : '1h30 · ~18 €/pers.',
        timeSlot: hasWildlifeSignal ? '07h30 – 09h00' : '12h00 – 13h30',
        costDeltaEur: hasWildlifeSignal ? 0 : 18,
        provenanceBadge: hasWildlifeSignal ? 'Affinité Pokédex LKDV' : 'Vie locale sur la trace',
        altLabel: 'Passer directement à la suite de l’étape (-60 min)',
        deltaMin: -60,
        externalUrl: null,
      });
    }

    if (validDays.length >= 4) {
      const thirdDay = pickDay(0);
      const place3 = shortStagePlace(thirdDay);
      specs.push({
        key: `third-gem-j${thirdDay.day}`,
        day: thirdDay,
        title: `Point « heure dorée » & carnet photo — ${place3}`,
        badge: 'Moment contemplatif',
        whyChosen: `Spot orienté ouest repéré près de ${place3} pour profiter de la lumière rasante en fin d’étape et capturer le relief en toute sécurité avant la nuit.`,
        impactLabel: '45 min · Accès libre 0 €',
        timeSlot: '18h00 – 18h45',
        costDeltaEur: 0,
        provenanceBadge: 'Calibré fenêtre solaire',
        altLabel: 'Rejoindre directement l’hébergement (-30 min)',
        deltaMin: -30,
        externalUrl: null,
      });
    }
  }

  return specs;
}

/**
 * Enrichit le tracé d'un voyage avec tout l'écosystème vivant LKDV et des points de décision explicables (0 € strict) :
 * 1. Posts communautaires, Stories (prêtes pour StoriesViewer) et découvertes Pokédex (amis/clubs en priorité)
 * 2. Sorties Club LKDV prévues à proximité du parcours (`club_events`)
 * 3. Spots de bivouac sauvages floutés éthiquement (~250 m)
 * 4. Activités multiples calibrées à l'ADN Voyageur et réparties sur les étapes
 * 5. Attentions de parcours (« Petits plaisirs » sauna/fika/récupération)
 * 6. Ravitaillements, détours panoramiques et échappatoires Plan B vérifiées
 */
export async function buildCorridorDecisionNodes(params: {
  supabase: SupabaseClient;
  intent: ResolvedTripIntent;
  fusion: UserFusionContext;
  days: CompasV6Day[];
  dayStates: DayCoupledState[];
  mapPois: CompasV6MapPoi[];
  ecosystemBundle?: CorridorEcosystemBundle | null;
  aiStageActivities?: AiStageActivitySeed[];
}): Promise<RouteDecisionNode[]> {
  const { supabase, intent, fusion, days, dayStates, mapPois, aiStageActivities } = params;
  const nodes: RouteDecisionNode[] = [];
  const validDays = days.filter((d) => d.lat != null && d.lon != null);
  if (validDays.length === 0) return nodes;

  const isOutdoor = ['hiking', 'trekking', 'bivouac', 'trail', 'cycling', 'mountaineering', 'ski'].includes(
    intent.activity,
  );
  const isArctic =
    validDays.some((d) => (d.lat as number) >= 64) ||
    /laponie|lapland|abisko|rovaniemi|inari|saariselk|troms|lofoten|svalbard|islande/i.test(
      intent.destination,
    );
  const isCold =
    isArctic ||
    (isWinterMonthIso(intent.startDate) && validDays.some((d) => (d.lat as number) >= 44));
  const isTightBudget =
    intent.budgetEur != null &&
    intent.budgetEur / Math.max(1, intent.durationDays * Math.max(1, intent.partySize)) <= 105;

  // Chargement parallèle de l'écosystème social / Pokédex / bivouacs + sorties Club
  const ecosystemPromise: Promise<CorridorEcosystemBundle> =
    params.ecosystemBundle !== undefined
      ? Promise.resolve(params.ecosystemBundle ?? emptyCorridorEcosystemBundle())
      : loadCorridorEcosystemItems({
          supabase,
          userId: fusion.userId,
          days: validDays,
          circleUserIds: fusion.circleUserIds ?? [],
          clubIds: fusion.clubIds ?? [],
        }).catch(() => emptyCorridorEcosystemBundle());

  const clubEventsPromise: Promise<Array<Record<string, unknown>>> = (async () => {
    try {
      const fromIso = addDaysIso(intent.startDate, -2);
      const toIso = addDaysIso(intent.endDate, 2);
      const res = await supabase
        .from('club_events')
        .select('id, club_id, title, starts_at, location_name, lat, lng')
        .gte('starts_at', `${fromIso}T00:00:00Z`)
        .lte('starts_at', `${toIso}T23:59:59Z`)
        .limit(20);
      return Array.isArray(res?.data) ? (res.data as Array<Record<string, unknown>>) : [];
    } catch {
      return [];
    }
  })();

  const [ecosystem, clubEvents] = await Promise.all([ecosystemPromise, clubEventsPromise]);

  // 1. Stories live / récentes sur la trace (StoriesViewer plein écran sur place)
  for (const story of ecosystem.stories) {
    const relLabel = relationLabelFr(story.author.relation);
    const captionSnippet = story.storyUser.slides[0]?.caption;
    nodes.push({
      id: `story-${story.id}`,
      day: story.day,
      lat: story.lat,
      lon: story.lon,
      kind: 'social_story',
      title: captionSnippet ? `${story.author.name} · ${captionSnippet.slice(0, 48)}` : `Story de ${story.author.name}`,
      badge:
        story.author.relation === 'ami'
          ? `Story d’ami · ${story.author.name}`
          : story.author.relation === 'club'
            ? `Story Club · ${story.author.name}`
            : `Story sur la trace · ${story.author.name}`,
      whyChosen: captionSnippet
        ? `Story partagée sur ton parcours par ${story.author.name} (${relLabel}) : « ${captionSnippet} » — aperçu terrain récent.`
        : `Story visuelle publiée à proximité de l’étape J${story.day} par ${story.author.name} (${relLabel}) pour voir les conditions réelles.`,
      impactLabel: `${story.storyUser.slides.length} slide${story.storyUser.slides.length > 1 ? 's' : ''} · Ouverture sur place`,
      alternative: {
        label: 'Masquer cette story sur la carte Compas',
        deltaKm: 0,
        deltaDplusM: 0,
        deltaMin: 0,
      },
      provenanceBadge:
        story.author.relation === 'ami'
          ? `Cercle proche · ${story.author.name}`
          : story.author.relation === 'club'
            ? 'Ton club LKDV'
            : 'Story communauté LKDV',
      mediaUrl: story.storyUser.slides[0]?.image ?? null,
      author: story.author,
      storyUser: story.storyUser,
    });
  }

  // 2. Observations Pokédex faune / flore (amis/abonnés strictement en tête)
  for (const sighting of ecosystem.pokedex) {
    const relLabel = relationLabelFr(sighting.author.relation);
    const placeText = sighting.placeLabel || `l’étape J${sighting.day}`;
    nodes.push({
      id: `pokedex-${sighting.id}`,
      day: sighting.day,
      lat: sighting.lat,
      lon: sighting.lon,
      kind: 'pokedex_spotted',
      title: sighting.commonName,
      badge:
        sighting.author.relation === 'ami'
          ? `Pokédex · ${sighting.author.name} (abonné)`
          : sighting.author.relation === 'club'
            ? `Pokédex · Club (${sighting.author.name})`
            : 'Pokédex · Communauté LKDV',
      whyChosen: `${sighting.commonName} (${sighting.scientificName}) découvert ici par ${sighting.author.name} (${relLabel}) près de ${placeText}${sighting.note ? ` : « ${sighting.note} »` : ' — ouvre l’œil sur ce tronçon.'}`,
      impactLabel: `Observation ${sighting.kingdom} · ${sighting.distKm < 1 ? '< 1 km' : `${sighting.distKm.toFixed(1)} km`}`,
      alternative: {
        label: 'Garder le rythme d’étape sans pause d’observation',
        deltaKm: 0,
        deltaDplusM: 0,
        deltaMin: -10,
      },
      provenanceBadge:
        sighting.author.relation === 'ami'
          ? `Repéré par ${sighting.author.name} (abonné)`
          : sighting.author.relation === 'club'
            ? `Repéré par ton club`
            : 'Découverte Pokédex LKDV',
      mediaUrl: sighting.photoUrl,
      author: sighting.author,
      pokedex: {
        taxonId: sighting.taxonId,
        commonName: sighting.commonName,
        scientificName: sighting.scientificName,
        kingdom: sighting.kingdom,
        photoUrl: sighting.photoUrl,
        observedAt: sighting.observedAt,
      },
    });
  }

  // 3. Posts communautaires le long de la trace (cercle proche d'abord, zéro post privé)
  for (const post of ecosystem.posts) {
    const relLabel = relationLabelFr(post.author.relation);
    nodes.push({
      id: `social-post-${post.id}`,
      day: post.day,
      lat: post.lat,
      lon: post.lon,
      kind: 'social_post',
      title: post.title,
      badge:
        post.author.relation === 'ami'
          ? `Post d’ami · ${post.author.name}`
          : post.author.relation === 'club'
            ? `Post Club · ${post.author.name}`
            : `Retour terrain · ${post.author.name}`,
      whyChosen: `Retour publié près de ton tracé par ${post.author.name} (${relLabel}) : « ${post.excerpt} ».`,
      impactLabel: `${post.likesCount} j’aime · Ouvrir & commenter sur place`,
      alternative: {
        label: 'Revenir à la vue étapes sans ouvrir le récit',
        deltaKm: 0,
        deltaDplusM: 0,
        deltaMin: 0,
      },
      provenanceBadge:
        post.author.relation === 'ami'
          ? `Partagé par ${post.author.name} (abonné)`
          : post.author.relation === 'club'
            ? 'Partagé dans ton club'
            : 'Récit communauté LKDV',
      mediaUrl: post.mediaUrl,
      postId: post.id,
      author: post.author,
    });
  }

  // 4. Sorties Club LKDV prévues dans la fenêtre de dates autour du parcours
  const myClubSet = new Set(fusion.clubIds ?? []);
  for (const ev of clubEvents) {
    const lat = Number(ev.lat);
    const lon = Number(ev.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    let nearestDay: CompasV6Day | null = null;
    let bestDistKm = Infinity;
    for (const d of validDays) {
      const dist = straightLineKm(d.lat as number, d.lon as number, lat, lon);
      if (dist < bestDistKm) {
        bestDistKm = dist;
        nearestDay = d;
      }
    }
    if (nearestDay && bestDistKm <= 45) {
      const distStr = bestDistKm < 1 ? '< 1 km' : `${bestDistKm.toFixed(1)} km`;
      const evClubId = typeof ev.club_id === 'string' ? ev.club_id : null;
      const isMyClub = Boolean(evClubId && myClubSet.has(evClubId));
      nodes.push({
        id: `club-ev-${String(ev.id)}`,
        day: nearestDay.day,
        lat,
        lon,
        kind: 'club_outing',
        title: String(ev.title ?? 'Sortie Club LKDV'),
        badge: `Sortie Club à ${distStr}`,
        whyChosen: `Une sortie de la communauté LKDV est déjà programmée près de ${nearestDay.title} pendant tes dates — idéal pour partager un tronçon ou un refuge.`,
        impactLabel: `Détour ${distStr} · Communauté LKDV`,
        alternative: {
          label: 'Rester sur ton itinéraire solo sans détour',
          deltaKm: 0,
          deltaDplusM: 0,
          deltaMin: 0,
        },
        externalUrl: '/communaute?tab=clubs',
        provenanceBadge: isMyClub ? 'Sortie de ton club LKDV' : 'Sortie Club ouverte LKDV',
        costDeltaEur: 0,
        author: {
          id: evClubId ?? 'lkdv-club',
          name: isMyClub ? (fusion.clubNames[0] ?? 'Ton Club LKDV') : 'Club LKDV',
          avatarUrl: null,
          relation: isMyClub ? 'club' : 'communaute',
        },
      });
    }
  }

  // 5. Spots de bivouac sauvages (floutés ~250 m éthiquement)
  const bivouacDaysCovered = new Set<number>();
  for (const spot of ecosystem.bivouacPlaces) {
    if (spot.category !== 'bivouac' && !spot.isWildFuzzed) continue;
    bivouacDaysCovered.add(spot.day);
    nodes.push({
      id: `bivouac-${spot.id}`,
      day: spot.day,
      lat: spot.lat,
      lon: spot.lon,
      kind: 'bivouac_spot',
      title: spot.name,
      badge: 'Bivouac sauvage · 0 €',
      whyChosen: spot.description
        ? `Spot de bivouac partagé près de l’étape J${spot.day} (${spot.description}). Position volontairement floutée de ~250 m pour préserver le milieu naturel.`
        : `Spot de bivouac repéré près de l’étape J${spot.day} (0 €). Coordonnées floutées éthiquement de ~250 m pour éviter la surfréquentation.`,
      impactLabel: `0 € · Zone floutée ~250 m${spot.altitudeM != null ? ` · ${spot.altitudeM} m` : ''}`,
      alternative: {
        label: 'Basculer sur un refuge ou hébergement calibré',
        deltaKm: 0.6,
        deltaDplusM: 0,
        deltaMin: 15,
      },
      provenanceBadge: spot.author?.relation === 'ami'
        ? `Spot d’ami (${spot.author.name}) · Flouté ~250 m`
        : 'Spot sauvage flouté ~250 m · Éthique LKDV',
      costDeltaEur: 0,
      author: spot.author,
    });
  }

  // Fallback bivouac éthique si nuitées bivouac / mixte demandées
  if (
    (intent.nights === 'bivouac' || intent.nights === 'mixte' || validDays.some((d) => d.stayKind === 'bivouac')) &&
    bivouacDaysCovered.size === 0
  ) {
    const bivouacDay = validDays.find((d) => d.stayKind === 'bivouac') ?? validDays[0];
    const fuzzed = fuzzWildSpot250m(
      bivouacDay.lat as number,
      bivouacDay.lon as number,
      `compas-eco-bivouac-${bivouacDay.day}-${bivouacDay.to}`,
    );
    nodes.push({
      id: `bivouac-eco-j${bivouacDay.day}`,
      day: bivouacDay.day,
      lat: fuzzed.lat,
      lon: fuzzed.lon,
      kind: 'bivouac_spot',
      title: `Zone bivouac / cabane libre — ${shortStagePlace(bivouacDay)}`,
      badge: 'Option bivouac 0 €',
      whyChosen: `Zone de campement léger / cabane libre calibrée pour ton mode nuitée (${intent.nights}) autour de ${shortStagePlace(bivouacDay)}, avec floutage éthique ~250 m.`,
      impactLabel: '0 € · Flouté ~250 m · Sans trace',
      alternative: {
        label: 'Choisir un hébergement / refuge gardé sur cette étape',
        deltaKm: 0.8,
        deltaDplusM: 0,
        deltaMin: 15,
      },
      provenanceBadge: 'Option bivouac 0 € · Flouté ~250 m',
      costDeltaEur: 0,
    });
  }

  // 6. Activités découverte collaboratives vérifiées (Wikipédia × Reddit) + activités AI/DNA
  const emittedActivityTitles = new Set<string>();
  for (const disc of (ecosystem.discoveryActivities ?? []).slice(0, 6)) {
    const title = disc.name.trim();
    if (!title || emittedActivityTitles.has(title.toLowerCase())) continue;
    emittedActivityTitles.add(title.toLowerCase());
    const costEur = disc.priceEur != null ? Math.round(disc.priceEur) : 0;
    nodes.push({
      id: `discovery-wiki-${disc.id}`,
      day: disc.day,
      lat: disc.lat,
      lon: disc.lon,
      kind: 'activity_gem',
      title,
      badge: `${disc.priceLabel} · ${disc.openingHours}`,
      whyChosen: disc.description
        ? `${disc.description} (À ${disc.distKm.toFixed(1)} km du tracé · ${disc.openingHours})`
        : `Activité découverte hors parcours recommandée par la communauté LKDV à ${disc.distKm.toFixed(1)} km de l’étape J${disc.day}.`,
      impactLabel: `${disc.priceLabel}${disc.durationMin ? ` · ~${disc.durationMin} min` : ''}`,
      alternative: {
        label: 'Garder ce créneau libre / récupération (0 €)',
        deltaKm: 0,
        deltaDplusM: 0,
        deltaMin: -(disc.durationMin ?? 60),
      },
      provenanceBadge:
        disc.trustStatus === 'verifie_communaute'
          ? `Wiki LKDV vérifié · +${disc.score} votes`
          : `Activité Wiki communauté · +${disc.score} votes`,
      costDeltaEur: costEur,
      externalUrl: disc.websiteUrl,
      discoveryActivityId: disc.id,
      activityType: disc.activityType,
    });
  }

  if (Array.isArray(aiStageActivities) && aiStageActivities.length > 0) {
    for (const [idx, act] of aiStageActivities.slice(0, 6).entries()) {
      const targetDay = validDays.find((d) => d.day === act.day) ?? validDays[idx % validDays.length];
      const title = act.title.trim();
      if (!title || emittedActivityTitles.has(title.toLowerCase())) continue;
      emittedActivityTitles.add(title.toLowerCase());
      const offsetSign = idx % 2 === 0 ? 1 : -1;
      nodes.push({
        id: `activity-ai-j${targetDay.day}-${idx}`,
        day: targetDay.day,
        lat: (targetDay.lat as number) + offsetSign * 0.0028,
        lon: (targetDay.lon as number) - offsetSign * 0.0025,
        kind: 'activity_gem',
        title,
        badge: act.badge ?? 'Expérience calibrée ADN',
        whyChosen:
          act.whyChosen && act.whyChosen.length > 20
            ? act.whyChosen
            : `Expérience sur-mesure sélectionnée pour l’étape J${targetDay.day} (${shortStagePlace(targetDay)}) en accord avec ton ADN Voyageur.`,
        impactLabel: `${act.timeSlot ?? 'Créneau dédié'}${act.costDeltaEur != null ? ` · ${act.costDeltaEur === 0 ? '0 €' : `${act.costDeltaEur} €`}` : ''}`,
        alternative: {
          label: 'Garder ce créneau libre / récupération (0 €)',
          deltaKm: 0,
          deltaDplusM: 0,
          deltaMin: -90,
        },
        timeSlot: act.timeSlot ?? null,
        costDeltaEur: act.costDeltaEur ?? null,
        provenanceBadge: act.provenanceBadge ?? 'Recommandé par Compas ADN',
        activityType: inferDiscoveryActivityTypeFromText(title, act.badge),
      });
    }
  }

  const dnaActivities = buildDnaTailoredActivities({
    validDays,
    intent,
    fusion,
    isOutdoor,
    isArctic,
    isCold,
    isTightBudget,
  });

  for (const [idx, spec] of dnaActivities.entries()) {
    if (emittedActivityTitles.has(spec.title.toLowerCase())) continue;
    emittedActivityTitles.add(spec.title.toLowerCase());
    const angle = (idx + 1) * 1.35;
    nodes.push({
      id: `activity-gem-${spec.key}`,
      day: spec.day.day,
      lat: Number(((spec.day.lat as number) + Math.sin(angle) * 0.0032).toFixed(5)),
      lon: Number(((spec.day.lon as number) + Math.cos(angle) * 0.0036).toFixed(5)),
      kind: 'activity_gem',
      title: spec.title,
      badge: spec.badge,
      whyChosen: spec.whyChosen,
      impactLabel: spec.impactLabel,
      alternative: {
        label: spec.altLabel,
        deltaKm: 0,
        deltaDplusM: 0,
        deltaMin: spec.deltaMin,
      },
      externalUrl: spec.externalUrl ?? null,
      provenanceBadge: spec.provenanceBadge,
      costDeltaEur: spec.costDeltaEur,
      timeSlot: spec.timeSlot,
      activityType: inferDiscoveryActivityTypeFromText(spec.title, spec.badge),
    });
  }

  // 7. Attentions de parcours (« Petits plaisirs » sauna/fika/récupération sur froid ou multi-jours)
  if (isCold || validDays.length >= 2) {
    const recoveryDay =
      validDays[Math.min(validDays.length - 1, Math.max(0, Math.floor(validDays.length / 2)))] ??
      validDays[0];
    const recoveryPlace = shortStagePlace(recoveryDay);
    const pleasureCost = isArctic ? (isTightBudget ? 12 : 24) : isTightBudget ? 8 : 16;

    nodes.push({
      id: `petit-plaisir-j${recoveryDay.day}`,
      day: recoveryDay.day,
      lat: Number(((recoveryDay.lat as number) + 0.0018).toFixed(5)),
      lon: Number(((recoveryDay.lon as number) - 0.0022).toFixed(5)),
      kind: 'petit_plaisir',
      title: isArctic
        ? `Sauna nordique au feu de bois & bain polaire — ${recoveryPlace}`
        : isCold
          ? `Pause refuge chauffé & boisson chaude locale — ${recoveryPlace}`
          : `Pause café panoramique & spécialité locale — ${recoveryPlace}`,
      badge: isCold ? 'Petit plaisir · Récupération froid' : 'Petit plaisir · Pause étape',
      whyChosen: isArctic
        ? `Attention de parcours prévue après l’effort dans le froid arctique à ${recoveryPlace} : relance la récupération musculaire avant la veillée nocturne.`
        : `Moment de respiration calibré à mi-parcours autour de ${recoveryPlace} pour savourer le lieu et recharger les batteries sans casser ton budget.`,
      impactLabel: `1h15 · ~${pleasureCost} €/pers.`,
      alternative: {
        label: 'Passer directement au bivouac / hébergement (0 €)',
        deltaKm: 0,
        deltaDplusM: 0,
        deltaMin: -60,
      },
      provenanceBadge: isCold
        ? 'Attention de parcours · Récupération froid'
        : 'Attention de parcours · Pause confort',
      costDeltaEur: pleasureCost,
      timeSlot: isCold ? '17h30 – 19h00' : '15h30 – 16h45',
    });
  }

  // 8. Points de ravitaillement / épiceries stratégiques (tous les 2-3 jours)
  const flexPois = mapPois as FlexibleMapPoi[];
  const groceryPois = flexPois.filter(
    (p) =>
      p.kind === 'food' ||
      p.kind === 'grocery' ||
      /(epicerie|épicerie|boulangerie|supermarche|supermarché|market|coop|spar|rewe|edeka|boulanger|k-market|s-market)/i.test(
        p.name,
      ),
  );
  if (groceryPois.length > 0) {
    for (const gp of groceryPois.slice(0, 3)) {
      nodes.push({
        id: `resupply-${gp.id}`,
        day: gp.day ?? 1,
        lat: gp.lat,
        lon: gp.lon,
        kind: 'grocery_resupply',
        title: gp.name,
        badge: 'Épicerie · Ravitaillement',
        whyChosen:
          'Point de ravitaillement placé sur ton passage pour recharger vivres et eau fraîche sans alourdir le sac dès J1 (-1,3 kg économisés).',
        impactLabel: 'Arrêt 15 min · Allège le sac',
        alternative: {
          label: 'Sauter ce ravitaillement et porter 1j de vivres en plus (+0,65 kg)',
          deltaKm: -0.4,
          deltaDplusM: 0,
          deltaMin: -15,
        },
        provenanceBadge: 'Logistique vivres & poids sac',
      });
    }
  } else if (validDays.length >= 2) {
    const pivotDay = validDays[Math.min(validDays.length - 1, Math.floor(validDays.length / 2))];
    nodes.push({
      id: `resupply-pivot-j${pivotDay.day}`,
      day: pivotDay.day,
      lat: (pivotDay.lat as number) + 0.002,
      lon: (pivotDay.lon as number) - 0.002,
      kind: 'grocery_resupply',
      title: `Ravitaillement & épicerie — ${pivotDay.title}`,
      badge: 'Ravitaillement vivres',
      whyChosen: `Point de passage volontaire au cœur de ${pivotDay.title} pour refaire le plein d'eau et de vivres à mi-parcours.`,
      impactLabel: 'Arrêt 15 min · Autonomie 48h',
      alternative: {
        label: 'Partir en autonomie complète (+1,3 kg dans le sac)',
        deltaKm: 0,
        deltaDplusM: 0,
        deltaMin: -15,
      },
      provenanceBadge: 'Logistique vivres & autonomie',
    });
  }

  // 9. Détours panoramiques volontaires (sommets, belvédères, grottes, cascades)
  const scenicPois = flexPois.filter(
    (p) =>
      p.kind === 'sight' ||
      p.kind === 'viewpoint' ||
      /(sommet|pic |col |belvedere|belvédère|cascade|grotte|panorama|viewpoint|peak|chateau|château)/i.test(
        p.name,
      ),
  );
  if (scenicPois.length > 0) {
    for (const sp of scenicPois.slice(0, 3)) {
      const detourKm = isOutdoor ? 1.8 : 0.9;
      const detourDplus = isOutdoor ? 170 : 45;
      const detourMin = isOutdoor ? 35 : 20;
      nodes.push({
        id: `scenic-${sp.id}`,
        day: sp.day ?? 1,
        lat: sp.lat,
        lon: sp.lon,
        kind: 'scenic_detour',
        title: sp.name,
        badge: isOutdoor ? 'Détour sommet / panorama' : 'Point de vue volontaire',
        whyChosen: `Compas fait volontairement un léger détour par ${sp.name} : meilleur panorama du secteur, parfaitement calibré pour ton profil ${fusion.inferredProfile} (${intent.level}).`,
        impactLabel: `+${detourKm} km · +${detourDplus} m D+ · +${detourMin} min`,
        alternative: {
          label: `Rester sur le tracé direct (-${detourKm} km · -${detourMin} min)`,
          deltaKm: -detourKm,
          deltaDplusM: -detourDplus,
          deltaMin: -detourMin,
        },
        provenanceBadge: 'Détour panoramique volontaire',
      });
    }
  } else {
    const queenDay = [...validDays].sort((a, b) => (b.elevationGainM ?? 0) - (a.elevationGainM ?? 0))[0];
    const detourKm = isOutdoor ? 1.6 : 1.1;
    const detourDplus = isOutdoor ? 160 : 40;
    const detourMin = isOutdoor ? 32 : 20;
    nodes.push({
      id: `scenic-queen-j${queenDay.day}`,
      day: queenDay.day,
      lat: (queenDay.lat as number) + 0.004,
      lon: (queenDay.lon as number) + 0.004,
      kind: 'scenic_detour',
      title: isOutdoor ? `Crête panoramique — ${queenDay.title}` : `Belvédère historique — ${queenDay.title}`,
      badge: isOutdoor ? 'Passage sommet volontaire' : 'Détour panoramique',
      whyChosen: `Détour choisi volontairement pour la vue la plus spectaculaire autour de ${queenDay.title}, tout en restant dans ta marge horaire avant le coucher du soleil.`,
      impactLabel: `+${detourKm} km · +${detourDplus} m D+ · +${detourMin} min`,
      alternative: {
        label: `Éviter la montée et passer par la vallée (-${detourKm} km · -${detourDplus} m D+)`,
        deltaKm: -detourKm,
        deltaDplusM: -detourDplus,
        deltaMin: -detourMin,
      },
      provenanceBadge: 'Étape reine · Panorama',
    });
  }

  // 10. Plan B vérifié le plus critique (si outdoor)
  const firstVerifiedPlanB = dayStates.find((s) => s.planB.source === 'verified_anchor');
  if (firstVerifiedPlanB && isOutdoor) {
    nodes.push({
      id: `planb-j${firstVerifiedPlanB.dayIndex}`,
      day: firstVerifiedPlanB.dayIndex,
      lat: firstVerifiedPlanB.planB.bailoutCoord.lat,
      lon: firstVerifiedPlanB.planB.bailoutCoord.lon,
      kind: 'plan_b',
      title: firstVerifiedPlanB.planB.label,
      badge: `Plan B · J${firstVerifiedPlanB.dayIndex}`,
      whyChosen: `Échappatoire de sécurité pré-calculée (${firstVerifiedPlanB.planB.triggerCondition}). Accessible hors-ligne même sans réseau.`,
      impactLabel: `${firstVerifiedPlanB.planB.distanceKm} km · ~${firstVerifiedPlanB.planB.durationMin} min`,
      alternative: {
        label: `Activer ce Plan B sur J${firstVerifiedPlanB.dayIndex}`,
        deltaKm: Number((firstVerifiedPlanB.planB.distanceKm - firstVerifiedPlanB.distanceKm).toFixed(1)),
        deltaDplusM: -Math.round(firstVerifiedPlanB.elevationGainM * 0.6),
        deltaMin: firstVerifiedPlanB.planB.durationMin - firstVerifiedPlanB.estimatedDurationMin,
      },
      provenanceBadge: 'Sécurité terrain vérifiée',
    });
  }

  return nodes;
}
