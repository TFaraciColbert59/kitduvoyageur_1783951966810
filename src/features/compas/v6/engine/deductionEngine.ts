import type { CompasActivity, CompasNights } from '../../engine/compasModel';
import type { CompasIntentAction } from '../../engine/intent';
import type {
  CompasDeduction,
  CompasHardSettings,
  TravelerImplicitWish,
  UserFusionContext,
} from '../types';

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
  const day = d.getUTCDay();
  const daysUntilSat = day === 6 ? 7 : (6 - day + 7) % 7 || 7;
  d.setUTCDate(d.getUTCDate() + daysUntilSat);
  return d.toISOString().slice(0, 10);
}

function daysBetweenInclusive(startIso: string, endIso: string): number {
  const ms = Date.parse(`${endIso}T12:00:00Z`) - Date.parse(`${startIso}T12:00:00Z`);
  if (!Number.isFinite(ms) || ms < 0) return 1;
  return Math.max(1, Math.min(365, Math.round(ms / 86_400_000) + 1));
}

function normalizePrompt(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const WORLD_TOUR_RE = /\b(tour\s+du\s+monde|world\s+tour|autour\s+du\s+monde|round\s+the\s+world)\b/i;
const LAPLAND_RE = /\b(laponie|lapland|rovaniemi|inari|abisko|kiruna|troms[øo])\b/i;

/** Extrait une durée explicite en jours (1..365) depuis la demande : jours, semaines, mois, 1 an. */
export function extractExplicitDurationFromPrompt(prompt: string): number | null {
  const q = normalizePrompt(prompt);

  // Année(s) : "1 an", "un an", "d'un an", "une année", "1 year"
  if (/\b(?:1|un)\s+an\b|\bune\s+annee\b|\b(?:1|one)\s+year\b/i.test(q)) {
    return 365;
  }
  const yearsMatch = q.match(/\b(\d{1,2})\s*(?:ans|years)\b/i);
  if (yearsMatch) {
    const yrs = Number(yearsMatch[1]);
    if (Number.isFinite(yrs) && yrs >= 1) return Math.min(365, yrs * 365);
  }

  // Mois : "6 mois" -> 180, "3 mois" -> 90, "2 mois" -> 60, "1 mois" -> 30
  const numericMonthsMatch = q.match(/\b(\d{1,2})\s*(?:mois|months?)\b/i);
  if (numericMonthsMatch) {
    const m = Number(numericMonthsMatch[1]);
    if (Number.isFinite(m) && m >= 1) return Math.max(1, Math.min(365, m * 30));
  }
  const wordMonths: Array<[RegExp, number]> = [
    [/\b(?:un|one)\s+(?:mois|month)\b/i, 30],
    [/\bdeux\s+mois\b/i, 60],
    [/\btrois\s+mois\b/i, 90],
    [/\bquatre\s+mois\b/i, 120],
    [/\bcinq\s+mois\b/i, 150],
    [/\bsix\s+mois\b/i, 180],
    [/\bsept\s+mois\b/i, 210],
    [/\bhuit\s+mois\b/i, 240],
    [/\bneuf\s+mois\b/i, 270],
    [/\bdix\s+mois\b/i, 300],
    [/\bdouze\s+mois\b/i, 365],
  ];
  for (const [re, days] of wordMonths) {
    if (re.test(q)) return days;
  }

  // Semaines : "3 semaines" -> 21, "4 semaines" -> 28, "une semaine" -> 7
  const weeksMatch = q.match(/\b(\d{1,2})\s*(?:semaines?|weeks?)\b/i);
  if (weeksMatch) {
    const w = Number(weeksMatch[1]);
    if (Number.isFinite(w) && w >= 1) return Math.max(1, Math.min(365, w * 7));
  }
  if (/\bune\s+semaine\b|\bone\s+week\b/i.test(q)) return 7;
  if (/\bdeux\s+semaines\b/i.test(q)) return 14;
  if (/\btrois\s+semaines\b/i.test(q)) return 21;
  if (/\bquatre\s+semaines\b/i.test(q)) return 28;

  // Jours (1..365)
  const daysMatch = q.match(/\b(\d{1,3})\s*(?:jours?|j\b|days?)/i);
  if (daysMatch) {
    const d = Number(daysMatch[1]);
    if (Number.isFinite(d) && d >= 1) return Math.max(1, Math.min(365, d));
  }

  // Nuits
  const nightsMatch = q.match(/\b(\d{1,3})\s*(?:nuits?|nights?)\b/i);
  if (nightsMatch) {
    const n = Number(nightsMatch[1]);
    if (Number.isFinite(n) && n >= 1) return Math.max(1, Math.min(365, n + 1));
  }

  // Week-end
  if (/\blong\s+week[- ]?end\b/i.test(q)) return 3;
  if (/\bweek[- ]?end\b/i.test(q)) return 2;

  return null;
}

function normalizeWishToken(input: string): string {
  return normalizePrompt(input)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Détection explicite et robuste de l'activité depuis le message (gère tirets & fautes de frappe).
 * Prioritaire sur les heuristiques génériques (`mixed` / `roadtrip` sur `city-trip`).
 */
export function inferActivityFromPrompt(text: string): CompasActivity | null {
  const q = normalizePrompt(text);
  if (/\b(city[- ]?trip|week[- ]?end urbain)\b/.test(q)) return 'citytrip';
  if (/\b(bivouac|bivouak|tente|dormir dehors|sous les etoiles)\b/.test(q)) return 'bivouac';
  if (/\b(alpinisme|glacier|crampons|4000)\b/.test(q)) return 'mountaineering';
  if (/\b(escalade|grimpe|falaise|via ferrata)\b/.test(q)) return 'climbing';
  if (/\b(ski|raquettes|neige|station de ski)\b/.test(q)) return 'ski';
  if (/\b(vanlife|en van|van amenage|camping[- ]?car|fourgon)\b/.test(q)) return 'vanlife';
  if (/\b(road[- ]?trip|boucle en voiture)\b/.test(q)) return 'roadtrip';
  if (/\b(velo|bikepacking|cyclotourisme|gravel|vtt)\b/.test(q)) return 'cycling';
  if (/\b(trail|courir|course)\b/.test(q)) return 'trail';
  if (/\b(trek|trekking|gr20|gr10|tmb|tour du mont blanc|traversee|itinerant)\b/.test(q)) return 'trekking';
  if (/\b(kayak|canoe|paddle|voile|bateau|riviere|canyoning|rafting)\b/.test(q)) return 'water';
  if (/\b(parapente|saut en parapente|sensations|photo nature|faune sauvage)\b/.test(q)) return 'mixed';
  if (/\b(plage|mer|soleil|baignade|crique|farniente|surf|snorkeling|plongee)\b/.test(q)) return 'beach';
  if (/\b(culture|culturel|culturelles|patrimoine|musee|musees|temples|gastronomie|visites?|grottes?)\b/.test(q)) {
    return 'cultural';
  }
  if (/\b(rando|randonnee|marche|sentier|sommet|col)\b/.test(q)) return 'hiking';
  return null;
}

/** Nettoie les suffixes sociaux / logistiques / activités collés au nom d'une destination (ex. "Amsterdam city-trip musées" -> "Amsterdam"). */
export function sanitizeDestinationLabel(raw: string): string {
  const cleaned = raw
    .replace(/\s*·.*$/g, '')
    .replace(
      /\s+(?:entre\s+.*|avec\s+.*|autour\s+.*|du\s+nord\s+.*|en\s+(?:couple|famille|train|van|bivouac|rando|trek|voiture|refuge|h[oô]tel|camping|janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[ée]cembre)\b.*|niveau\s+.*|rythme\s+.*|budget\s+.*|pas\s+cher.*|sans\s+voiture.*|au\s+soleil.*|pour\s+\d+.*|depui[s]?\s+.*|solo\b.*|groupe\b.*|potes\b.*|stp\b.*|a\s+\d+.*|à\s+\d+.*|city[- ]?trip.*|road[- ]?trip.*|bikepacking.*|ski\b.*|rando(?:nn[ée]e)?\b.*|trek(?:king)?\b.*|kayak\b.*|canyoning\b.*|parapente\b.*|saut\b.*|trail\b.*|surf\b.*|plage\b.*|escalade\b.*|photo\b.*|faune\b.*|gastronomie\b.*|visites?\b.*|mus[ée]es?\b.*|grottes?\b.*|à\s+v[ée]lo.*|a\s+velo.*)$/i,
      ''
    )
    .replace(/^[’'`"\s·,-]+|[’'`"\s·,-]+$/g, '')
    .trim();
  if (!cleaned) return raw.trim();
  if (/^hauts?\s+plateaux$/i.test(cleaned)) return 'Vercors';
  if (/^r[ée]union$/i.test(cleaned)) return 'La Réunion';
  return cleaned;
}

/** Extrait un lieu spécifique nommé dans la phrase quand le parseur ne remonte que le pays. */
function extractSpecificPlaceFromPrompt(prompt: string, fallbackPlace: string | null): string | null {
  const normP = normalizePrompt(prompt);

  // 1. Tour du monde prioritaire sur toute heuristique régionale
  if (WORLD_TOUR_RE.test(normP)) {
    return 'Tour du monde';
  }

  // 2. Laponie / arc arctique prioritaire sur Suède / Finlande / Norvège
  if (LAPLAND_RE.test(normP)) {
    const normFallback = fallbackPlace ? normalizePrompt(fallbackPlace) : '';
    if (
      !fallbackPlace ||
      [
        'suede',
        'sweden',
        'finlande',
        'finland',
        'norvege',
        'norway',
        'scandinavie',
        'laponie',
        'laponie suedoise',
        'laponie finlandaise',
        'lapland',
      ].includes(normFallback)
    ) {
      return 'Laponie';
    }
  }

  const specificSpots = [
    'Atacama',
    'Utah',
    'Zermatt',
    'Cappadoce',
    'Yosemite',
    'Lofoten',
    'Machu Picchu',
    'Everest',
    'Kilimandjaro',
    'Toubkal',
    'Queenstown',
    'Kyoto',
    'Marrakech',
    'Banff',
    'Québec',
    'Mafate',
    'Dolomites',
    'Vercors',
    'Chamonix',
    'Écrins',
    'Fontainebleau',
  ];
  for (const spot of specificSpots) {
    if (normP.includes(normalizePrompt(spot))) {
      // Ne remplace le pays que si le parseur avait juste renvoyé un pays large ou rien
      if (
        !fallbackPlace ||
        ['chili', 'etats-unis', 'usa', 'suisse', 'turquie', 'canada'].includes(
          normalizePrompt(fallbackPlace)
        )
      ) {
        return spot;
      }
    }
  }
  if (fallbackPlace) return fallbackPlace;

  // Reconnaissance directe des pays, régions et massifs majeurs (évite tout faux repli vers Vercors)
  const knownDestinations: Array<{ match: RegExp; label: string }> = [
    { match: WORLD_TOUR_RE, label: 'Tour du monde' },
    { match: LAPLAND_RE, label: 'Laponie' },
    { match: /\b(allemagne|germany|deutschland|foret[- ]?noire|baviere|berlin|munich)\b/i, label: 'Allemagne' },
    { match: /\b(italie|italy|toscane|sicile|sardaigne|rome|venise|milan)\b/i, label: 'Italie' },
    { match: /\b(espagne|spain|andalousie|catalogne|barcelone|madrid|picos de europa)\b/i, label: 'Espagne' },
    { match: /\b(portugal|lisbonne|porto|madere|acores|algarve)\b/i, label: 'Portugal' },
    { match: /\b(suisse|switzerland|valais|grisons|engadine|oberland)\b/i, label: 'Suisse' },
    { match: /\b(autriche|austria|tyrol|vienne|salzbourg)\b/i, label: 'Autriche' },
    { match: /\b(norvege|norway|bergen|oslo)\b/i, label: 'Norvège' },
    { match: /\b(suede|sweden|stockholm|kungsleden)\b/i, label: 'Suède' },
    { match: /\b(islande|iceland|reykjavik|laugavegur)\b|(?:^|[\s,'’-])l['’]islande?\b|\btour\s+d[eu']\s*l['’]?islande?\b/i, label: 'Islande' },
    { match: /\b(ecosse|scotland|highlands|skye|edimbourg)\b/i, label: 'Écosse' },
    { match: /\b(irlande|ireland|dublin|connemara)\b/i, label: 'Irlande' },
    { match: /\b(grece|greece|crete|cyclades|athenes)\b/i, label: 'Grèce' },
    { match: /\b(croatie|croatia|dalmatie|split|dubrovnik)\b/i, label: 'Croatie' },
    { match: /\b(slovenie|slovenia|triglav|ljubljana|bled)\b/i, label: 'Slovénie' },
    { match: /\b(pologne|poland|tatras|cracovie|varsovie)\b/i, label: 'Pologne' },
    { match: /\b(belgique|belgium|ardennes|bruges|bruxelles)\b/i, label: 'Belgique' },
    { match: /\b(pays[- ]?bas|hollande|amsterdam)\b/i, label: 'Pays-Bas' },
    { match: /\b(danemark|denmark|copenhague)\b/i, label: 'Danemark' },
    { match: /\b(finlande|finland|helsinki)\b/i, label: 'Finlande' },
    { match: /\b(corse|gr20|ajaccio|bastia|bonifacio)\b/i, label: 'Corse' },
    { match: /\b(bretagne|gr34|finistere|morbihan)\b/i, label: 'Bretagne' },
    { match: /\b(pyrenees|gr10|gavarnie|cauterets)\b/i, label: 'Pyrénées' },
    { match: /\b(japon|japan|tokyo|osaka|hokkaido)\b/i, label: 'Japon' },
    { match: /\b(maroc|morocco|atlas|essaouira|fes)\b/i, label: 'Maroc' },
    { match: /\b(canada|montreal|vancouver|rocheuses)\b/i, label: 'Canada' },
    { match: /\b(nouvelle[- ]?zelande|new zealand)\b/i, label: 'Nouvelle-Zélande' },
    { match: /\b(argentine|patagonie|ushuaia)\b/i, label: 'Argentine' },
    { match: /\b(perou|peru|cusco|lima)\b/i, label: 'Pérou' },
    { match: /\b(chili|chile|santiago)\b/i, label: 'Chili' },
    { match: /\b(france|hexagone)\b/i, label: 'France' },
  ];
  for (const entry of knownDestinations) {
    if (entry.match.test(normP)) return entry.label;
  }

  // Fallback verbes de traversée / découverte (« traverser l'Allemagne », « parcourir la Bavière »)
  const verbMatch = prompt.match(
    /\b(?:traverser|parcourir|visiter|d[ée]couvrir|explorer|faire le tour d[eu']|tour d[eu']|aller (?:en|au|aux|à)|partir (?:en|au|aux|à))\s+(?:l['’]|la\s+|le\s+|les\s+)?([A-ZÀ-Ÿa-zà-ÿ][A-Za-zÀ-ÿ'-]{2,28})/i
  );
  if (verbMatch?.[1]) {
    const raw = verbMatch[1].trim();
    if (
      !/^(un|une|des|mon|ma|mes|le|la|les|tout|toute|plusieurs|quelques|soleil|chaud|froid|mer|plage|montagne|neige|ski|campagne|nature|foret|forêt|rando|trek|bivouac|velo|vélo|van|voiture|train|avion|weekend|vacances|voyage|aventure|pied|pieds)$/i.test(
        raw
      )
    ) {
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    }
  }

  return null;
}

function defaultDestinationFor(
  prompt: string,
  activity: CompasActivity,
  fusion: UserFusionContext,
  todayIso: string
): { destination: string; reason: string } {
  const q = normalizePrompt(prompt);
  const month = Number(todayIso.slice(5, 7));
  const winter = month === 11 || month === 12 || month <= 3;

  if (/\b(soleil|chaud|plage|mer)\b/.test(q)) {
    return winter
      ? { destination: 'Andalousie', reason: 'Soleil doux garanti à cette saison en Europe' }
      : { destination: 'Corse', reason: 'Soleil, criques et nature accessible' };
  }
  if (activity === 'bivouac' || activity === 'trekking' || activity === 'hiking' || activity === 'trail') {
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
 * Priorité stricte : 1) HardSettings (drawer Réglages) > 2) Intention explicite du message > 3) Déduction fusionnelle profil.
 */
export function resolveIntentWithDeductions(input: {
  prompt: string;
  extractedActions: CompasIntentAction[];
  hardSettings: CompasHardSettings;
  fusion: UserFusionContext;
  todayIso: string;
}): ResolvedTripIntent {
  const { prompt, extractedActions, hardSettings, fusion, todayIso } = input;
  const normPrompt = normalizePrompt(prompt);
  const deductions: CompasDeduction[] = [];

  const findAction = <T extends CompasIntentAction['type']>(type: T) =>
    extractedActions.find((a): a is Extract<CompasIntentAction, { type: T }> => a.type === type);

  const COUNTRY_WIDE_DESTINATION_RE =
    /\b(espagne|spain|italie|italy|portugal|japon|japan|vietnam|thailande|thailand|perou|peru|chili|chile|argentine|argentina|canada|maroc|morocco|grece|greece|ecosse|scotland|islande|iceland|norvege|norway|nouvelle[- ]?zelande|new zealand|costa rica|mexique|mexico|croatie|croatia|irlande|ireland|allemagne|germany|suisse|switzerland|autriche|austria|france)\b|(?:^|[\s,'’-])l['’]islande?\b|\btour\s+d[eu']\s*l['’]?islande?\b/i;

  const isCountryWidePrompt =
    COUNTRY_WIDE_DESTINATION_RE.test(normPrompt) &&
    !/\b(gr20|gr10|gr34|tmb|ecrins|vercors|chamonix|dolomites|picos de europa|laugavegur|kumano|torres del paine|fitz roy|toubkal|kilimandjaro|annapurna)\b/i.test(
      normPrompt
    );

  // 1. Activité (les mots explicites du prompt priment sur les heuristiques génériques)
  const actFromAction = findAction('set_activity')?.activity ?? null;
  const actFromPrompt = inferActivityFromPrompt(prompt);
  const explicitDurationHint =
    hardSettings.durationDays ?? extractExplicitDurationFromPrompt(prompt);

  const CITY_TRIP_DESTINATION_RE =
    /\b(lisbonne|lisbon|prague|amsterdam|vienne|istanbul|new york|barcelone|madrid|rome|venise|florence|berlin|munich|dublin|edimbourg|stockholm|copenhague|bruges|bruxelles|montreal|tokyo|kyoto)\b/i;

  const isCityDestinationPrompt =
    CITY_TRIP_DESTINATION_RE.test(normPrompt) &&
    !/\b(rando|trek|bivouac|sommet|montagne|velo|ski|van|road[- ]?trip)\b/i.test(normPrompt);

  let activity: CompasActivity;
  if (hardSettings.activity) {
    activity = hardSettings.activity;
  } else if (actFromPrompt) {
    activity = actFromPrompt;
  } else if (actFromAction) {
    activity = actFromAction;
  } else if (isCityDestinationPrompt && (explicitDurationHint ?? 3) <= 5) {
    activity = 'citytrip';
    deductions.push({
      key: 'activity',
      label: 'Activité',
      value: 'City-trip & découverte',
      reason: 'Format urbain adapté à une escapade citadine',
    });
  } else if (isCountryWidePrompt && (explicitDurationHint ?? 0) >= 5) {
    activity = 'roadtrip';
    deductions.push({
      key: 'activity',
      label: 'Activité',
      value: 'Road-trip & découverte',
      reason: 'Itinéraire multi-étapes adapté à un pays entier sur plusieurs jours',
    });
  } else if (fusion.favoriteActivities[0]) {
    activity = fusion.favoriteActivities[0];
    const ACT_FR: Record<string, string> = {
      hiking: 'Randonnée',
      trekking: 'Trek itinérant',
      bivouac: 'Bivouac',
      cycling: 'Vélo',
      citytrip: 'City-trip',
      cultural: 'Culture & découverte',
      roadtrip: 'Road-trip',
      vanlife: 'Vanlife',
      trail: 'Trail',
      ski: 'Ski',
      beach: 'Plage & nature',
      mixed: 'Voyage découverte',
    };
    deductions.push({
      key: 'activity',
      label: 'Activité',
      value: ACT_FR[activity] ?? activity,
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
  const rawDestFromAction = findAction('set_destination')?.place ?? findAction('search_route')?.query ?? null;
  const cleanedRawDest = rawDestFromAction ? sanitizeDestinationLabel(rawDestFromAction) : null;
  const destFromAction = extractSpecificPlaceFromPrompt(prompt, cleanedRawDest);
  let destination: string;
  if (hardSettings.destination?.trim()) {
    destination = sanitizeDestinationLabel(hardSettings.destination.trim());
  } else if (destFromAction?.trim()) {
    destination = sanitizeDestinationLabel(destFromAction.trim());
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

  // 3. Départ (Origin) — gère aussi la faute "depui <ville>"
  const originFromAction = findAction('set_origin')?.place ?? null;
  const typoOriginMatch = prompt.match(/\bdepui[s]?\s+([A-Za-zÀ-ÿ-]{3,30})/i);
  let origin: string;
  if (hardSettings.origin?.trim()) {
    origin = hardSettings.origin.trim();
  } else if (originFromAction?.trim()) {
    origin = originFromAction.trim();
  } else if (typoOriginMatch?.[1]) {
    const raw = typoOriginMatch[1].trim();
    origin = raw.charAt(0).toUpperCase() + raw.slice(1);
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

  // 4. Dates & Durée (jamais bloquées, multi-échelles 1..365 jours)
  const datesFromAction = findAction('set_dates');
  const durationFromAction = findAction('set_duration');
  const isWorldTourPrompt =
    WORLD_TOUR_RE.test(normPrompt) || normalizePrompt(destination) === 'tour du monde';

  let startDate = hardSettings.startDate ?? datesFromAction?.start ?? null;
  let endDate = hardSettings.endDate ?? datesFromAction?.end ?? null;
  const explicitPromptDays = extractExplicitDurationFromPrompt(prompt);

  let durationDays =
    hardSettings.durationDays ??
    explicitPromptDays ??
    durationFromAction?.days ??
    null;

  if (startDate && endDate) {
    durationDays = daysBetweenInclusive(startDate, endDate);
  } else if (startDate && durationDays) {
    durationDays = Math.max(1, Math.min(365, durationDays));
    endDate = addDaysIso(startDate, durationDays - 1);
  } else if (!startDate && durationDays) {
    durationDays = Math.max(1, Math.min(365, durationDays));
    startDate = nextSaturdayIso(todayIso);
    endDate = addDaysIso(startDate, durationDays - 1);
    deductions.push({
      key: 'dates',
      label: 'Dates',
      value: `Départ le ${startDate}`,
      reason: 'Prochain week-end disponible (modifiable en 1 tap)',
    });
  } else if (startDate && !durationDays) {
    durationDays = isWorldTourPrompt ? 90 : 3;
    endDate = addDaysIso(startDate, durationDays - 1);
    deductions.push({
      key: 'duration',
      label: 'Durée',
      value: `${durationDays} jours`,
      reason: isWorldTourPrompt
        ? 'Durée multi-continents par défaut pour un Tour du monde (ajustable jusqu’à 365 j)'
        : 'Durée idéale par défaut pour une escapade complète',
    });
  } else {
    durationDays = isWorldTourPrompt
      ? 90
      : activity === 'trekking' || activity === 'roadtrip'
        ? 4
        : 3;
    startDate = nextSaturdayIso(todayIso);
    endDate = addDaysIso(startDate, durationDays - 1);
    deductions.push({
      key: 'dates',
      label: 'Dates & durée',
      value: `${durationDays} jours dès le ${startDate}`,
      reason: isWorldTourPrompt
        ? 'Fenêtre multi-continents par défaut pour un Tour du monde (modifiable jusqu’à 365 j)'
        : 'Fenêtre optimale déduite automatiquement',
    });
  }
  durationDays = Math.max(1, Math.min(365, durationDays ?? 3));
  if (startDate) {
    endDate = addDaysIso(startDate, durationDays - 1);
  }

  // 5. Groupe
  const partyFromAction = findAction('set_party_size')?.count ?? null;
  const familyKidsMatch = normPrompt.match(/\ben famille\b.*?\b(\d{1,2})\s*enfants?\b/);
  let partySize: number;
  if (hardSettings.partySize && hardSettings.partySize > 0) {
    partySize = hardSettings.partySize;
  } else if (familyKidsMatch) {
    partySize = Math.min(12, 2 + Number(familyKidsMatch[1]));
  } else if (partyFromAction && partyFromAction > 0) {
    partySize = partyFromAction;
  } else if (/\b(en couple|a deux|à deux|romantique)\b/i.test(normPrompt)) {
    partySize = 2;
  } else if (/\b(en famille)\b/i.test(normPrompt)) {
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

  // 6. Rythme, Nuits, Niveau (respect strict des indices explicites famille / débutant / van / bivouac / refuge)
  const hasFamilyOrKids = /\b(en famille|enfants?|bebe|bébé)\b/i.test(normPrompt);
  const explicitDebutant = /\b(debutant|débutant|premiere fois|facile)\b/i.test(normPrompt);
  const explicitAguerri = /\b(aguerri|expert|intensif|sportif)\b/i.test(normPrompt);
  const explicitTranquille = /\b(tranquille|cool|detente|farniente|doux)\b/i.test(normPrompt);
  const explicitSoutenu = /\b(soutenu|intense|rapide)\b/i.test(normPrompt);

  const paceFromAction = findAction('set_pace')?.pace ?? null;
  const pace =
    hardSettings.pace ??
    (explicitTranquille ? 'tranquille' : explicitSoutenu ? 'soutenu' : null) ??
    (hasFamilyOrKids || explicitDebutant ? 'tranquille' : null) ??
    paceFromAction ??
    defaultPaceFor(fusion);
  if (!hardSettings.pace && !paceFromAction) {
    deductions.push({
      key: 'pace',
      label: 'Rythme',
      value: pace === 'tranquille' ? 'Tranquille' : pace === 'soutenu' ? 'Soutenu' : 'Équilibré',
      reason:
        hasFamilyOrKids || explicitDebutant
          ? 'Adapté pour un groupe famille / débutant'
          : `Calibré sur ton profil ${fusion.inferredProfile}`,
    });
  }

  const nightsFromAction = findAction('set_nights')?.nights ?? null;
  const explicitNightsFromPrompt: CompasNights | null =
    /\b(en bivouac|bivouac|sous tente|camping)\b/i.test(normPrompt) || activity === 'bivouac' || activity === 'vanlife'
      ? 'bivouac'
      : /\b(en refuge|refuges)\b/i.test(normPrompt)
        ? 'refuge'
        : /\b(en hotel|hotel|confort|auberge|riad)\b/i.test(normPrompt) ||
            ['citytrip', 'cultural', 'beach'].includes(activity)
          ? 'hebergement'
          : null;
  const nights =
    hardSettings.nights ??
    explicitNightsFromPrompt ??
    nightsFromAction ??
    defaultNightsFor(activity, fusion);
  if (!hardSettings.nights && !nightsFromAction) {
    deductions.push({
      key: 'nights',
      label: 'Hébergement',
      value:
        nights === 'bivouac'
          ? activity === 'vanlife'
            ? 'Van / spots nature'
            : 'Bivouac'
          : nights === 'refuge'
            ? 'Refuges / gîtes'
            : nights === 'mixte'
              ? 'Mixte nature & confort'
              : 'Hébergements confort',
      reason: 'Choisi selon ton activité et ton profil',
    });
  }

  const levelFromAction = findAction('set_level')?.level ?? null;
  const level =
    hardSettings.level ??
    (explicitDebutant || hasFamilyOrKids ? 'debut' : explicitAguerri ? 'aguerri' : null) ??
    levelFromAction ??
    fusion.inferredLevel;

  // 7. Budget, Sans voiture (inclut "en train", "tgv", "eurostar", "transports en commun"), Envies
  const budgetFromAction = findAction('set_budget')?.amount ?? null;
  const promptBudgetMatch =
    prompt.match(/\b(\d{2,6})\s*(?:€|euros?)\b/i) ??
    prompt.match(/\bbudget\s*(?:max|de|d['’])?\s*(\d{2,6})\b/i);
  const budgetFromPrompt = promptBudgetMatch ? Number(promptBudgetMatch[1]) : null;
  const budgetEur = hardSettings.budgetEur ?? budgetFromAction ?? budgetFromPrompt ?? null;

  const carFreeFromPrompt = /\b(sans voiture|en train|en tgv|eurostar|transports en commun|en bus)\b/.test(
    normPrompt
  );
  const carFreeFromAction = Boolean(findAction('set_car_free'));
  const carFree = hardSettings.carFree ?? (carFreeFromAction || carFreeFromPrompt);

  const maxPackKg = hardSettings.maxPackKg ?? findAction('set_max_pack')?.kg ?? null;

  const wishes = [
    ...(hardSettings.wishes ?? []),
    ...extractedActions
      .filter((a): a is Extract<CompasIntentAction, { type: 'wish' }> => a.type === 'wish')
      .map((a) => a.label),
  ];

  // Injection des envies implicites majeures de l'ADN Voyageur sans dupliquer les envies explicites
  const explicitWishTokens = new Set(wishes.map(normalizeWishToken));
  const topImplicitWishes = (fusion.dna?.implicitWishes ?? []).slice(0, 4);
  const injectedDnaWishes: TravelerImplicitWish[] = [];

  for (const implicit of topImplicitWishes) {
    const keyToken = normalizeWishToken(implicit.keyword);
    const labelToken = normalizeWishToken(implicit.label);
    const alreadyPresent =
      explicitWishTokens.has(keyToken) ||
      explicitWishTokens.has(labelToken) ||
      [...explicitWishTokens].some(
        (tok) => tok.length >= 4 && (keyToken.includes(tok) || tok.includes(keyToken))
      );
    if (!alreadyPresent) {
      wishes.push(implicit.keyword);
      explicitWishTokens.add(keyToken);
      injectedDnaWishes.push(implicit);
    }
  }

  if (injectedDnaWishes.length > 0) {
    const SOURCE_REASONS: Record<TravelerImplicitWish['source'], string> = {
      community_post: "d'après ton post communauté",
      comment: "d'après ton commentaire communauté",
      saved_post: "d'après un post enregistré",
      carnet: "d'après ton carnet LKDV",
      pokedex: "d'après ton Pokédex",
    };
    const primaryWish = injectedDnaWishes[0];
    const sourceText = SOURCE_REASONS[primaryWish.source] ?? "d'après ton profil LKDV";
    deductions.push({
      key: 'activity',
      label: 'Envies ADN Voyageur',
      value: injectedDnaWishes.map((w) => w.label).join(' · '),
      reason: `Envies intégrées automatiquement (${sourceText})`,
    });
  }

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
