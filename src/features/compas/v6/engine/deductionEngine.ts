import type { CompasActivity } from '../../engine/compasModel';
import type { CompasIntentAction } from '../../engine/intent';
import type { CompasDeduction, CompasHardSettings, UserFusionContext } from '../types';

export interface ResolvedTripIntent {
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  partySize: number;
  activity: CompasActivity;
  pace: 'tranquille' | 'normal' | 'soutenu';
  nights: 'bivouac' | 'refuge' | 'hebergement' | 'mixte';
  level: 'debut' | 'regulier' | 'aguerri';
  budgetEur: number | null;
  carFree: boolean;
  maxPackKg: number | null;
  wishes: string[];
  avoid: string[];
  deductions: CompasDeduction[];
}

function addDaysIso(iso: string, delta: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function nextSaturdayIso(todayIso: string): string {
  const d = new Date(`${todayIso}T12:00:00Z`);
  const day = d.getUTCDay(); // 0=Sun..6=Sat
  const daysUntilSat = day === 6 ? 7 : (6 - day + 7) % 7 || 7;
  d.setUTCDate(d.getUTCDate() + daysUntilSat);
  return d.toISOString().slice(0, 10);
}

function daysBetweenInclusive(startIso: string, endIso: string): number {
  const ms = Date.parse(`${endIso}T12:00:00Z`) - Date.parse(`${startIso}T12:00:00Z`);
  if (!Number.isFinite(ms) || ms < 0) return 1;
  return Math.max(1, Math.min(30, Math.round(ms / 86_400_000) + 1));
}

function inferActivityFromPrompt(text: string): CompasActivity | null {
  const q = text.toLowerCase();
  if (/\b(bivouac|tente|dormir dehors|sous les etoiles|sous les étoiles)\b/.test(q)) return 'bivouac';
  if (/\b(trek|trekking|gr20|gr10|tmb|tour du mont blanc|traversee|traversée|itinerant|itinérant)\b/.test(q)) return 'trekking';
  if (/\b(rando|randonnee|randonnée|marche|sentier|sommet|col)\b/.test(q)) return 'hiking';
  if (/\b(velo|vélo|bikepacking|cyclotourisme|vtt)\b/.test(q)) return 'cycling';
  if (/\b(ski|raquettes|neige|station)\b/.test(q)) return 'ski';
  if (/\b(alpinisme|glacier|crampons|4000)\b/.test(q)) return 'mountaineering';
  if (/\b(escalade|grimpe|falaise)\b/.test(q)) return 'climbing';
  if (/\b(van|vanlife|camping-car|fourgon)\b/.test(q)) return 'vanlife';
  if (/\b(road ?trip|voiture|boucle en voiture)\b/.test(q)) return 'roadtrip';
  if (/\b(plage|mer|soleil|baignade|crique|farniente)\b/.test(q)) return 'beach';
  if (/\b(city ?trip|ville|musee|musée|week-end urbain|capital)\b/.test(q)) return 'citytrip';
  if (/\b(culture|culturel|patrimoine|visite|gastronomie)\b/.test(q)) return 'cultural';
  if (/\b(kayak|canoe|canoë|paddle|voile|bateau|riviere|rivière)\b/.test(q)) return 'water';
  if (/\b(trail|courir|course)\b/.test(q)) return 'trail';
  return null;
}

function defaultDestinationFor(
  prompt: string,
  activity: CompasActivity,
  fusion: UserFusionContext,
  todayIso: string
): { destination: string; reason: string } {
  const q = prompt.toLowerCase();
  const month = Number(todayIso.slice(5, 7));
  const winter = month === 11 || month === 12 || month <= 3;

  if (/\b(soleil|chaud|plage|mer)\b/.test(q)) {
    return winter
      ? { destination: 'Andalousie', reason: 'Soleil doux garanti à cette saison en Europe' }
      : { destination: 'Corse', reason: 'Soleil, criques et nature accessible' };
  }
  if (activity === 'bivouac' || activity === 'trekking' || activity === 'hiking') {
    if (fusion.homeCity?.toLowerCase().includes('lyon')) {
      return { destination: 'Vercors', reason: `Massif idéal à moins de 2h de ${fusion.homeCity}` };
    }
    return { destination: 'Vercors', reason: 'Massif polyvalent parfait pour randonner et dormir en nature' };
  }
  if (activity === 'citytrip' || activity === 'cultural') {
    return { destination: 'Lisbonne', reason: 'Destination culturelle et lumineuse facile sur un séjour court' };
  }
  if (activity === 'roadtrip' || activity === 'vanlife') {
    return { destination: 'Bretagne', reason: 'Itinéraire côtier riche et facile en liberté' };
  }
  if (activity === 'cycling') {
    return { destination: 'Loire à Vélo', reason: 'Véloroute balisée, fluide et accessible' };
  }
  if (activity === 'ski') {
    return { destination: 'Chamonix', reason: 'Domaine alpin complet avec accès train' };
  }
  return fusion.inferredProfile === 'aventurier'
    ? { destination: 'Écrins', reason: 'Adapté à ton profil aventurier' }
    : { destination: 'Annecy', reason: 'Équilibre parfait entre lac, nature douce et confort' };
}

function defaultNightsFor(
  activity: CompasActivity,
  fusion: UserFusionContext
): 'bivouac' | 'refuge' | 'hebergement' | 'mixte' {
  if (activity === 'bivouac') return 'bivouac';
  if (activity === 'trekking' || activity === 'mountaineering') return 'refuge';
  if (activity === 'citytrip' || activity === 'cultural' || activity === 'beach') return 'hebergement';
  if (activity === 'hiking' && fusion.inferredProfile === 'aventurier') return 'mixte';
  return 'hebergement';
}

function defaultPaceFor(fusion: UserFusionContext): 'tranquille' | 'normal' | 'soutenu' {
  if (fusion.inferredLevel === 'debut' || fusion.inferredProfile === 'touriste') return 'tranquille';
  if (fusion.inferredLevel === 'aguerri' && fusion.inferredProfile === 'aventurier') return 'soutenu';
  return 'normal';
}

/**
 * Moteur de déduction ZÉRO-BLOCAGE :
 * Priorité stricte : 1) HardSettings (drawer Réglages) > 2) Actions extraites du message > 3) Déduction fusionnelle profil.
 * Ne rejette JAMAIS une demande : chaque champ manquant est déduit et listé dans `deductions`.
 */
export function resolveIntentWithDeductions(input: {
  prompt: string;
  extractedActions: CompasIntentAction[];
  hardSettings: CompasHardSettings;
  fusion: UserFusionContext;
  todayIso: string;
}): ResolvedTripIntent {
  const { prompt, extractedActions, hardSettings, fusion, todayIso } = input;
  const deductions: CompasDeduction[] = [];

  const findAction = <T extends CompasIntentAction['type']>(type: T) =>
    extractedActions.find((a): a is Extract<CompasIntentAction, { type: T }> => a.type === type);

  // 1. Activité
  const actFromAction = findAction('set_activity')?.activity ?? null;
  const actFromPrompt = inferActivityFromPrompt(prompt);
  let activity: CompasActivity;
  if (hardSettings.activity) {
    activity = hardSettings.activity;
  } else if (actFromAction) {
    activity = actFromAction;
  } else if (actFromPrompt) {
    activity = actFromPrompt;
  } else if (fusion.favoriteActivities[0]) {
    activity = fusion.favoriteActivities[0];
    deductions.push({
      key: 'activity',
      label: 'Activité',
      value: activity,
      reason: 'Déduite de tes activités habituelles LKDV',
    });
  } else {
    activity = fusion.inferredProfile === 'aventurier' ? 'hiking' : 'mixed';
    deductions.push({
      key: 'activity',
      label: 'Activité',
      value: activity === 'hiking' ? 'Randonnée' : 'Voyage découverte',
      reason:
        fusion.inferredProfile === 'aventurier'
          ? 'Adaptée à ton profil outdoor'
          : 'Format équilibré grand public (nature + découverte)',
    });
  }

  // 2. Destination
  const destFromAction = findAction('set_destination')?.place ?? findAction('search_route')?.query ?? null;
  let destination: string;
  if (hardSettings.destination?.trim()) {
    destination = hardSettings.destination.trim();
  } else if (destFromAction?.trim()) {
    destination = destFromAction.trim();
  } else {
    const inferred = defaultDestinationFor(prompt, activity, fusion, todayIso);
    destination = inferred.destination;
    deductions.push({
      key: 'destination',
      label: 'Destination',
      value: destination,
      reason: inferred.reason,
    });
  }

  // 3. Départ (Origin)
  const originFromAction = findAction('set_origin')?.place ?? null;
  let origin: string;
  if (hardSettings.origin?.trim()) {
    origin = hardSettings.origin.trim();
  } else if (originFromAction?.trim()) {
    origin = originFromAction.trim();
  } else if (fusion.homeCity?.trim()) {
    origin = fusion.homeCity.trim();
    deductions.push({
      key: 'origin',
      label: 'Départ',
      value: origin,
      reason: 'Pris depuis ton profil LKDV',
    });
  } else {
    origin = 'Paris';
    deductions.push({
      key: 'origin',
      label: 'Départ',
      value: origin,
      reason: 'Point de départ par défaut (modifiable dans Réglages)',
    });
  }

  // 4. Dates & Durée (jamais bloquées)
  const datesFromAction = findAction('set_dates');
  const durationFromAction = findAction('set_duration');
  const promptDaysMatch = prompt.match(/\b(\d{1,2})\s*(?:jours?|j\b)/i);
  const promptNightsMatch = prompt.match(/\b(\d{1,2})\s*nuits?\b/i);
  const promptWeek = /\bune\s+semaine\b/i.test(prompt);
  const promptWeekend = /\bweek[- ]?end\b/i.test(prompt);

  let startDate = hardSettings.startDate ?? datesFromAction?.start ?? null;
  let endDate = hardSettings.endDate ?? datesFromAction?.end ?? null;
  let durationDays =
    hardSettings.durationDays ??
    durationFromAction?.days ??
    (promptDaysMatch ? Number(promptDaysMatch[1]) : null) ??
    (promptNightsMatch ? Number(promptNightsMatch[1]) + 1 : null) ??
    (promptWeek ? 7 : null) ??
    (promptWeekend ? 2 : null);

  if (startDate && endDate) {
    durationDays = daysBetweenInclusive(startDate, endDate);
  } else if (startDate && durationDays) {
    endDate = addDaysIso(startDate, Math.max(1, durationDays) - 1);
  } else if (!startDate && durationDays) {
    startDate = nextSaturdayIso(todayIso);
    endDate = addDaysIso(startDate, Math.max(1, durationDays) - 1);
    deductions.push({
      key: 'dates',
      label: 'Dates',
      value: `Départ le ${startDate}`,
      reason: 'Prochain week-end disponible (modifiable en 1 tap)',
    });
  } else if (startDate && !durationDays) {
    durationDays = 3;
    endDate = addDaysIso(startDate, 2);
    deductions.push({
      key: 'duration',
      label: 'Durée',
      value: '3 jours',
      reason: 'Durée idéale par défaut pour une escapade complète',
    });
  } else {
    durationDays = activity === 'trekking' || activity === 'roadtrip' ? 4 : 3;
    startDate = nextSaturdayIso(todayIso);
    endDate = addDaysIso(startDate, durationDays - 1);
    deductions.push({
      key: 'dates',
      label: 'Dates & durée',
      value: `${durationDays} jours dès le ${startDate}`,
      reason: 'Fenêtre optimale déduite automatiquement',
    });
  }
  durationDays = Math.max(1, Math.min(21, durationDays ?? 3));

  // 5. Groupe
  const partyFromAction = findAction('set_party_size')?.count ?? null;
  let partySize: number;
  if (hardSettings.partySize && hardSettings.partySize > 0) {
    partySize = hardSettings.partySize;
  } else if (partyFromAction && partyFromAction > 0) {
    partySize = partyFromAction;
  } else if (/\b(en couple|a deux|à deux)\b/i.test(prompt)) {
    partySize = 2;
  } else if (/\b(en famille)\b/i.test(prompt)) {
    partySize = 4;
    deductions.push({
      key: 'partySize',
      label: 'Groupe',
      value: '4 personnes (famille)',
      reason: 'Déduit de ta mention « en famille »',
    });
  } else {
    partySize = 1;
    deductions.push({
      key: 'partySize',
      label: 'Groupe',
      value: 'Solo (1 personne)',
      reason: 'Par défaut — ajoute des compagnons ou dis « on part à 4 »',
    });
  }

  // 6. Rythme, Nuits, Niveau
  const paceFromAction = findAction('set_pace')?.pace ?? null;
  const pace = hardSettings.pace ?? paceFromAction ?? defaultPaceFor(fusion);
  if (!hardSettings.pace && !paceFromAction) {
    deductions.push({
      key: 'pace',
      label: 'Rythme',
      value: pace === 'tranquille' ? 'Tranquille' : pace === 'soutenu' ? 'Soutenu' : 'Équilibré',
      reason: `Calibré sur ton profil ${fusion.inferredProfile}`,
    });
  }

  const nightsFromAction = findAction('set_nights')?.nights ?? null;
  const nights = hardSettings.nights ?? nightsFromAction ?? defaultNightsFor(activity, fusion);
  if (!hardSettings.nights && !nightsFromAction) {
    deductions.push({
      key: 'nights',
      label: 'Hébergement',
      value:
        nights === 'bivouac'
          ? 'Bivouac'
          : nights === 'refuge'
            ? 'Refuges / gîtes'
            : nights === 'mixte'
              ? 'Mixte nature & confort'
              : 'Hébergements confort',
      reason: 'Choisi selon ton activité et ton profil',
    });
  }

  const levelFromAction = findAction('set_level')?.level ?? null;
  const level = hardSettings.level ?? levelFromAction ?? fusion.inferredLevel;

  // 7. Budget, Sans voiture, Envies
  const budgetFromAction = findAction('set_budget')?.amount ?? null;
  const budgetEur = hardSettings.budgetEur ?? budgetFromAction ?? null;

  const carFreeFromAction = Boolean(findAction('set_car_free'));
  const carFree = hardSettings.carFree ?? carFreeFromAction;

  const maxPackKg = hardSettings.maxPackKg ?? findAction('set_max_pack')?.kg ?? null;

  const wishes = [
    ...(hardSettings.wishes ?? []),
    ...extractedActions
      .filter((a): a is Extract<CompasIntentAction, { type: 'wish' }> => a.type === 'wish')
      .map((a) => a.label),
  ];
  const avoid = [
    ...(hardSettings.avoid ?? []),
    ...extractedActions
      .filter((a): a is Extract<CompasIntentAction, { type: 'avoid' }> => a.type === 'avoid')
      .map((a) => a.label),
  ];

  return {
    origin,
    destination,
    startDate: startDate!,
    endDate: endDate!,
    durationDays,
    partySize,
    activity,
    pace,
    nights,
    level,
    budgetEur,
    carFree,
    maxPackKg,
    wishes,
    avoid,
    deductions,
  };
}
