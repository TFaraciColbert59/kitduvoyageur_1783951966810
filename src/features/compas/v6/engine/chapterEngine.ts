import type { ResolvedTripIntent } from './deductionEngine';
import type {
  CompasProlongationProposal,
  CompasTripChapter,
  CompasV6Day,
  TravelerDnaProfile,
  UserFusionContext,
} from '../types';

function addDaysIso(iso: string, delta: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  if (!Number.isFinite(d.getTime())) return iso;
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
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

function slugifyId(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

const COUNTRY_NAMES_FR: Record<string, string> = {
  AR: 'Argentine & Patagonie',
  AU: 'Australie',
  BO: 'Bolivie',
  CA: 'Canada & Rocheuses',
  CH: 'Suisse',
  CL: 'Chili & Andes',
  CR: 'Costa Rica',
  DE: 'Allemagne',
  EC: 'Équateur',
  ES: 'Espagne',
  FI: 'Laponie finlandaise',
  FR: 'France',
  GB: 'Écosse & Royaume-Uni',
  GR: 'Grèce & Cyclades',
  HR: 'Croatie & Dalmatie',
  ID: 'Indonésie — Bali & îles',
  IE: 'Irlande',
  IS: 'Islande',
  IT: 'Italie',
  JP: 'Japon',
  KR: 'Corée du Sud',
  MA: 'Maroc',
  MX: 'Mexique',
  NL: 'Pays-Bas',
  NO: 'Norvège & Arctique',
  NP: 'Népal — Himalaya',
  NZ: 'Nouvelle-Zélande',
  PE: 'Pérou & Cordillère',
  PT: 'Portugal',
  SE: 'Laponie & Suède',
  SI: 'Slovénie',
  TH: 'Thaïlande',
  TR: 'Turquie',
  TW: 'Taïwan',
  US: 'Ouest américain',
  VN: 'Vietnam',
};

function shortPlaceAnchor(place: string): string {
  const cleaned = place.replace(/^J\d+\s*[·-]\s*/i, '').trim();
  const primary = cleaned.split(/\s*[—–]\s*/)[0]?.trim() || cleaned;
  return primary.length > 34 ? `${primary.slice(0, 33).trimEnd()}…` : primary;
}

function inferChapterTitle(run: CompasV6Day[], dominantCountry: string | null, fallbackIndex: number): string {
  const placesJoined = run
    .map((d) => `${d.to} ${d.notes ?? ''}`)
    .join(' ')
    .toLowerCase();

  // Affinage régional pour les pays multi-biomes
  if (dominantCountry === 'IT') {
    if (/dolomites|braies|tre cime|lavaredo|giau|marmolada|gardena/.test(placesJoined)) {
      return 'Dolomites — Alpes italiennes';
    }
    if (/toscane|florence|sienne|amalfi|ravello|naples|orcia/.test(placesJoined)) {
      return 'Toscane & Côte Amalfitaine';
    }
  }
  if (dominantCountry === 'NO' || dominantCountry === 'SE' || dominantCountry === 'FI') {
    if (/lofoten|abisko|lyngen|troms|inari|rovaniemi|saariselk|pyh/.test(placesJoined)) {
      return dominantCountry === 'FI'
        ? 'Laponie finlandaise'
        : dominantCountry === 'SE'
          ? 'Laponie suédoise & Abisko'
          : 'Lofoten & Norvège arctique';
    }
    if (/bergen|flam|geiranger|alesund/.test(placesJoined)) {
      return 'Fjords de Norvège';
    }
  }
  if (dominantCountry === 'AR' || dominantCountry === 'CL') {
    if (/chalt|torres del paine|perito moreno|ushua|terre de feu|patagon/.test(placesJoined)) {
      return 'Patagonie australe';
    }
    if (/atacama|valpara|tara/.test(placesJoined)) {
      return 'Chili — Atacama & Pacifique';
    }
  }
  if (dominantCountry === 'PE' && /huaraz|santa cruz|huayhuash|cordill/.test(placesJoined)) {
    return 'Pérou — Cordillère Blanche';
  }
  if (dominantCountry === 'JP' && /kyoto|nara|kanazawa|takayama/.test(placesJoined)) {
    return 'Japon — Kyoto & Alpes japonaises';
  }
  if (dominantCountry === 'MX' && /oaxaca|yucat|merida|bacalar/.test(placesJoined)) {
    return 'Mexique — Oaxaca & Yucatán';
  }
  if (dominantCountry === 'PT' && /lisbonne|sintra|douro|porto/.test(placesJoined)) {
    return 'Portugal — Lisbonne & Douro';
  }
  if (dominantCountry === 'ES' && /seville|cordoue|grenade|andalous/.test(placesJoined)) {
    return 'Espagne — Andalousie';
  }

  if (dominantCountry && COUNTRY_NAMES_FR[dominantCountry]) {
    return COUNTRY_NAMES_FR[dominantCountry];
  }

  const first = shortPlaceAnchor(run[0]?.to ?? `Étape ${fallbackIndex}`);
  const last = shortPlaceAnchor(run[run.length - 1]?.to ?? first);
  return first.toLowerCase() === last.toLowerCase() ? first : `${first} → ${last}`;
}

function inferChapterTheme(
  run: CompasV6Day[],
  archetype: TravelerDnaProfile['archetype']
): string {
  const blob = run
    .map((d) => `${d.to} ${d.notes ?? ''} ${d.dnaReason ?? ''}`)
    .join(' ')
    .toLowerCase();

  if (/aurore|arctique|laponie|polaire/.test(blob)) return 'Grand Nord & ciel arctique';
  if (/bivouac|glacier|trek|sommet|col|crête|crete|trail/.test(blob)) return 'Trek, crêtes & bivouac';
  if (/musée|musee|temple|patrimoine|gastronomie|marché|marche|palais/.test(blob)) {
    return 'Culture, patrimoine & terroir';
  }
  if (/crique|île|ile|lagon|fjord|plage|mer/.test(blob)) return 'Îles, fjords & littoral';
  if (/volcan|désert|desert|salar|geyser/.test(blob)) return 'Volcans & grands espaces';

  switch (archetype) {
    case 'sportif_engage':
      return 'Itinérance sportive & dénivelé';
    case 'explorateur_sauvage':
      return 'Immersion sauvage & autonomie';
    case 'epicurien_culturel':
      return 'Art de vivre, culture & gastronomie';
    case 'esthete_contemplatif':
      return 'Lumières, belvédères & contemplation';
    default:
      return 'Découverte & équilibre nature-culture';
  }
}

function dominantCountryOf(run: CompasV6Day[]): string | null {
  const counts = new Map<string, number>();
  for (const d of run) {
    if (d.countryCode) {
      counts.set(d.countryCode, (counts.get(d.countryCode) ?? 0) + 1);
    }
  }
  let best: string | null = null;
  let bestCount = 0;
  for (const [code, count] of counts.entries()) {
    if (count > bestCount) {
      best = code;
      bestCount = count;
    }
  }
  return best;
}

function splitLongRun(run: CompasV6Day[], parts: number): CompasV6Day[][] {
  const out: CompasV6Day[][] = [];
  const total = run.length;
  const safeParts = Math.max(1, Math.min(parts, total));
  let cursor = 0;
  for (let i = 0; i < safeParts; i += 1) {
    const remaining = total - cursor;
    const chunksLeft = safeParts - i;
    const size = Math.ceil(remaining / chunksLeft);
    out.push(run.slice(cursor, cursor + size));
    cursor += size;
  }
  return out;
}

function partitionRuns(days: CompasV6Day[]): CompasV6Day[][] {
  if (days.length === 0) return [];
  const runs: CompasV6Day[][] = [[days[0]]];

  for (let i = 1; i < days.length; i += 1) {
    const prev = days[i - 1];
    const curr = days[i];

    const countryChanged =
      Boolean(prev.countryCode) &&
      Boolean(curr.countryCode) &&
      prev.countryCode !== curr.countryCode;

    const explicitChapterChanged =
      Boolean(prev.chapterId) &&
      Boolean(curr.chapterId) &&
      prev.chapterId !== curr.chapterId;

    const bigJump =
      prev.lat != null &&
      prev.lon != null &&
      curr.lat != null &&
      curr.lon != null &&
      haversineKm(prev.lat, prev.lon, curr.lat, curr.lon) > 450;

    if (countryChanged || explicitChapterChanged || bigJump) {
      runs.push([curr]);
    } else {
      runs[runs.length - 1].push(curr);
    }
  }

  return runs;
}

function seasonLabelForMonth(month: number, lat: number): string {
  const southern = lat < -10;
  const effectiveMonth = southern ? ((month + 5) % 12) + 1 : month;
  if (effectiveMonth === 12 || effectiveMonth <= 2) return 'hiver';
  if (effectiveMonth <= 5) return 'printemps';
  if (effectiveMonth <= 8) return 'été';
  return 'automne';
}

interface ContinuationSuggestion {
  nextDestination: string;
  reason: string;
  themeActivity: string;
}

function suggestGeographicContinuation(params: {
  lastDay: CompasV6Day | undefined;
  intent: ResolvedTripIntent;
  archetype: TravelerDnaProfile['archetype'];
  nextSeason: string;
  isYearTwo: boolean;
}): ContinuationSuggestion {
  const { lastDay, intent, archetype, nextSeason, isYearTwo } = params;
  const cc = lastDay?.countryCode?.toUpperCase() ?? null;
  const lat = lastDay?.lat ?? 48.8566;
  const lon = lastDay?.lon ?? 2.3522;
  const placeLower = `${lastDay?.to ?? ''} ${intent.destination}`.toLowerCase();
  const isWildOrSport = archetype === 'explorateur_sauvage' || archetype === 'sportif_engage';

  // Arc polaire / Laponie -> Lofoten & Norvège arctique (ou Svalbard/Islande en An 2)
  if (
    /laponie|rovaniemi|inari|saariselk|pyh|abisko|kiruna/.test(placeLower) ||
    ((cc === 'FI' || cc === 'SE') && lat >= 65)
  ) {
    if (isYearTwo) {
      return isWildOrSport
        ? {
            nextDestination: 'Islande & Hauts Plateaux du Groenland',
            reason: `Cap à l'ouest depuis le cercle polaire pour ouvrir l'An 2 sur les calottes et fjords volcaniques (${nextSeason}).`,
            themeActivity: 'trek et bivouac arctique',
          }
        : {
            nextDestination: 'Îles Féroé, Écosse & Irlande sauvage',
            reason: `Descente douce depuis le Grand Nord vers l'Atlantique Nord, ses villages côtiers et lumières d'${nextSeason}.`,
            themeActivity: 'voyage contemplatif et culturel',
          };
    }
    return {
      nextDestination: 'Îles Lofoten & Norvège arctique',
      reason: isWildOrSport
        ? `Prolongation naturelle à l'ouest depuis la Laponie vers les arêtes granitiques et fjords des Lofoten en ${nextSeason}.`
        : `Continuation directe vers les fjords des Lofoten, les cabanes rorbuer et les lumières polaires d'${nextSeason}.`,
      themeActivity: isWildOrSport ? 'trek et bivouac sur les fjords' : 'découverte arctique et panoramas',
    };
  }

  if (cc === 'NO') {
    return isWildOrSport
      ? {
          nextDestination: 'Islande — Landmannalaugar & Westfjords',
          reason: `Transition directe depuis la Norvège vers les sentiers volcaniques et glaciers islandais en ${nextSeason}.`,
          themeActivity: 'trek itinérant et bivouac',
        }
      : {
          nextDestination: 'Écosse — Île de Skye & Highlands',
          reason: `Continuité maritime depuis la Norvège vers les lochs, châteaux et distilleries d'Écosse en ${nextSeason}.`,
          themeActivity: 'road-trip culturel et panoramas',
        };
  }

  if (cc === 'AR' || cc === 'CL') {
    return isWildOrSport
      ? {
          nextDestination: 'Bolivie — Cordillère Royale & Salar d’Uyuni',
          reason: `Remontée andine vers les hauts plateaux et sommets boliviens dans la dynamique de ton périple (${nextSeason}).`,
          themeActivity: 'trek d’altitude et grands espaces',
        }
      : {
          nextDestination: 'Uruguay & Vignobles de Mendoza',
          reason: `Transition douce vers les bodegas andines et villages côtiers du Cône Sud en ${nextSeason}.`,
          themeActivity: 'gastronomie et découverte',
        };
  }

  if (cc === 'PE') {
    return {
      nextDestination: isWildOrSport ? 'Équateur — Avenue des Volcans' : 'Colombie — Vallée de Cocora & Carthagène',
      reason: `Suite logique le long des Andes depuis le Pérou pour profiter de la fenêtre climatique d'${nextSeason}.`,
      themeActivity: isWildOrSport ? 'trek volcanique' : 'patrimoine et terroir',
    };
  }

  if (cc === 'NZ') {
    return {
      nextDestination: isWildOrSport ? 'Tasmanie — Overland Track' : 'Australie — Great Ocean Road & Melbourne',
      reason: `Traversée courte de la mer de Tasman depuis la Nouvelle-Zélande en ${nextSeason}.`,
      themeActivity: isWildOrSport ? 'trek sauvage en autonomie' : 'road-trip côtier et culture',
    };
  }

  if (cc === 'NP') {
    return {
      nextDestination: isWildOrSport ? 'Ladakh & Vallée du Zanskar' : 'Bhoutan & Monastères de l’Himalaya',
      reason: `Poursuite himalayenne à altitude déjà acclimatée dès le ${nextSeason}.`,
      themeActivity: isWildOrSport ? 'trek de haute montagne' : 'culture himalayenne et contemplation',
    };
  }

  if (cc === 'JP') {
    return {
      nextDestination: isWildOrSport ? 'Taïwan — Sommets de Yushan & Taroko' : 'Corée du Sud — Séoul, Gyeongju & Jeju',
      reason: `Prolongation naturelle en Asie de l'Est à 2h de traversée du Japon pour l'${nextSeason}.`,
      themeActivity: isWildOrSport ? 'randonnée montagne' : 'gastronomie, temples et îles',
    };
  }

  if (cc === 'IT') {
    return {
      nextDestination: isWildOrSport ? 'Slovénie — Alpes juliennes & Triglav' : 'Croatie — Istrie & Îles dalmates',
      reason: `Passage frontalier direct depuis l'Italie pour continuer sans long transit en ${nextSeason}.`,
      themeActivity: isWildOrSport ? 'trek alpin' : 'patrimoine adriatique et criques',
    };
  }

  if (cc === 'GR') {
    return {
      nextDestination: 'Crète & Côte lycienne',
      reason: `Cap au sud-est en Méditerranée orientale dans le prolongement des Cyclades (${nextSeason}).`,
      themeActivity: isWildOrSport ? 'sentier côtier et gorges' : 'criques, archéologie et tavernes',
    };
  }

  if (cc === 'PT' || cc === 'ES') {
    return {
      nextDestination: isWildOrSport ? 'Madère & Açores — Crêtes volcaniques' : 'Maroc — Essaouira, Atlas & Marrakech',
      reason: `Prolongation atlantique douce depuis la péninsule Ibérique idéale en ${nextSeason}.`,
      themeActivity: isWildOrSport ? 'trail et crêtes océaniques' : 'riads, gastronomie et lumières',
    };
  }

  if (cc === 'ID') {
    return {
      nextDestination: 'Vietnam du Nord & Baie de Lan Ha',
      reason: `Remontée en Asie du Sud-Est depuis l'archipel indonésien pour enchaîner rizières et karsts (${nextSeason}).`,
      themeActivity: isWildOrSport ? 'trek dans les vallées du Nord' : 'culture, croisière et gastronomie',
    };
  }

  if (cc === 'MA') {
    return {
      nextDestination: 'Îles Canaries — La Palma & Tenerife',
      reason: `Saut atlantique court depuis le Maroc vers des volcans et forêts de lauriers (${nextSeason}).`,
      themeActivity: isWildOrSport ? 'trek volcanique' : 'villages blancs et littoral',
    };
  }

  if (cc === 'IS') {
    return {
      nextDestination: 'Îles Féroé & Highlands d’Écosse',
      reason: `Cap sud-est sur l'Atlantique Nord depuis l'Islande en ${nextSeason}.`,
      themeActivity: isWildOrSport ? 'randonnée de falaises' : 'panoramas maritimes et culture',
    };
  }

  if (cc === 'CA') {
    return {
      nextDestination: 'Alaska & Côte Pacifique Nord-Ouest',
      reason: `Prolongation vers les glaciers et fjords pacifiques depuis les Rocheuses canadiennes (${nextSeason}).`,
      themeActivity: isWildOrSport ? 'expédition sauvage' : 'road-trip panoramique',
    };
  }

  // Fallback géographique mondial par fuseau / latitude
  if (lon < -30) {
    return {
      nextDestination: lat >= 15 ? 'Costa Rica — Volcans & Pacifique' : 'Patagonie & Terre de Feu',
      reason: `Continuation logique sur le continent américain à la saison d'${nextSeason}.`,
      themeActivity: isWildOrSport ? 'exploration nature' : 'découverte culturelle et nature',
    };
  }
  if (lon > 60) {
    return {
      nextDestination: lat >= 15 ? 'Japon — Kyoto & Hokkaido' : 'Nouvelle-Zélande — Île du Sud',
      reason: `Continuation fluide sur l'arc Asie-Pacifique en ${nextSeason}.`,
      themeActivity: isWildOrSport ? 'trek et grands espaces' : 'culture et paysages',
    };
  }
  return {
    nextDestination: isWildOrSport ? 'Dolomites & Alpes juliennes' : 'Portugal — Lisbonne & Côte Vicentine',
    reason: `Continuation européenne cohérente depuis ${lastDay?.to ?? intent.destination} pour profiter de l'${nextSeason}.`,
    themeActivity: isWildOrSport ? 'randonnée alpine' : 'escapade culturelle et côtière',
  };
}

/**
 * Découpe automatiquement les voyages longs (> 14 j) ou multi-régions (>= 2 pays/macro-zones)
 * en Chapitres géographiques cohérents (3..12 chapitres) et calcule une Prolongation d'Aventure
 * prête à lancer dès le lendemain du dernier jour.
 */
export function buildChaptersAndProlongation(params: {
  intent: ResolvedTripIntent;
  days: CompasV6Day[];
  fusion: UserFusionContext;
  remainingBudgetEur?: number | null;
}): {
  chapters: CompasTripChapter[];
  daysWithChapters: CompasV6Day[];
  prolongation: CompasProlongationProposal;
} {
  const { intent, days, fusion, remainingBudgetEur } = params;
  const archetype: TravelerDnaProfile['archetype'] =
    fusion.dna?.archetype ??
    (fusion.inferredProfile === 'aventurier'
      ? 'explorateur_sauvage'
      : fusion.inferredProfile === 'touriste'
        ? 'epicurien_culturel'
        : 'polyvalent');

  const distinctCountries = new Set(
    days.map((d) => d.countryCode?.toUpperCase()).filter((c): c is string => Boolean(c))
  );
  const rawRuns = partitionRuns(days);
  const shouldBuildChapters =
    days.length > 14 || distinctCountries.size >= 2 || rawRuns.length >= 2;

  let chapters: CompasTripChapter[] = [];
  let daysWithChapters: CompasV6Day[] = days.map((d) => ({ ...d, chapterId: null }));

  if (shouldBuildChapters && days.length > 0) {
    let grouped = rawRuns.map((r) => [...r]);

    // Si un long voyage (> 14j) est dans une seule région, on le découpe en 3..12 chapitres cohérents
    const minTargetChapters =
      days.length >= 300 ? 6 : days.length >= 90 ? 4 : days.length > 14 ? 3 : 2;

    while (grouped.length < minTargetChapters && grouped.some((r) => r.length >= 4)) {
      let longestIdx = 0;
      for (let i = 1; i < grouped.length; i += 1) {
        if (grouped[i].length > grouped[longestIdx].length) longestIdx = i;
      }
      const targetRun = grouped[longestIdx];
      if (targetRun.length < 4) break;
      const splitInto =
        grouped.length === 1 && minTargetChapters >= 3
          ? Math.min(12, Math.max(minTargetChapters, Math.round(targetRun.length / 10)))
          : 2;
      const pieces = splitLongRun(targetRun, splitInto);
      grouped.splice(longestIdx, 1, ...pieces);
    }

    // Plafond à 12 chapitres lisibles en fusionnant les plus petits runs adjacents
    while (grouped.length > 12) {
      let smallestPairIdx = 0;
      let smallestCombined = Number.POSITIVE_INFINITY;
      for (let i = 0; i < grouped.length - 1; i += 1) {
        const combined = grouped[i].length + grouped[i + 1].length;
        if (combined < smallestCombined) {
          smallestCombined = combined;
          smallestPairIdx = i;
        }
      }
      const merged = [...grouped[smallestPairIdx], ...grouped[smallestPairIdx + 1]];
      grouped.splice(smallestPairIdx, 2, merged);
    }

    const dayToChapterId = new Map<number, string>();
    const usedTitles = new Map<string, number>();

    chapters = grouped.map((run, idx) => {
      const domCountry = dominantCountryOf(run);
      const baseTitle = inferChapterTitle(run, domCountry, idx + 1);
      const seenCount = (usedTitles.get(baseTitle) ?? 0) + 1;
      usedTitles.set(baseTitle, seenCount);
      const title =
        seenCount === 1
          ? baseTitle
          : `${baseTitle} — ${shortPlaceAnchor(run[0]?.to ?? `Partie ${seenCount}`)}`;

      const id = `chap-${idx + 1}-${slugifyId(title) || `etape-${idx + 1}`}`;
      const startDay = run[0]?.day ?? 1;
      const endDay = run[run.length - 1]?.day ?? startDay;
      const span = endDay - startDay + 1;
      const firstAnchor = shortPlaceAnchor(run[0]?.to ?? title);
      const lastAnchor = shortPlaceAnchor(run[run.length - 1]?.to ?? firstAnchor);
      const subtitle =
        firstAnchor.toLowerCase() === lastAnchor.toLowerCase()
          ? `J${startDay}–J${endDay} · ${span} j · ${firstAnchor}`
          : `J${startDay}–J${endDay} · ${span} j · ${firstAnchor} → ${lastAnchor}`;

      const coords = run.filter(
        (d): d is CompasV6Day & { lat: number; lon: number } =>
          typeof d.lat === 'number' && typeof d.lon === 'number'
      );
      const centerLat =
        coords.length > 0
          ? round4(coords.reduce((s, d) => s + d.lat, 0) / coords.length)
          : 0;
      const centerLon =
        coords.length > 0
          ? round4(coords.reduce((s, d) => s + d.lon, 0) / coords.length)
          : 0;

      for (const d of run) {
        dayToChapterId.set(d.day, id);
      }

      return {
        id,
        index: idx + 1,
        title,
        subtitle,
        countryCode: domCountry,
        startDay,
        endDay,
        centerLat,
        centerLon,
        theme: inferChapterTheme(run, archetype),
      };
    });

    daysWithChapters = days.map((d) => ({
      ...d,
      chapterId: dayToChapterId.get(d.day) ?? chapters[0]?.id ?? null,
    }));
  }

  // Construction systématique de la Prolongation d'Aventure
  const lastDay = daysWithChapters[daysWithChapters.length - 1];
  const startFromPlace = lastDay?.to || intent.destination;
  const startLat = lastDay?.lat ?? 48.8566;
  const startLon = lastDay?.lon ?? 2.3522;
  const nextStartDate = addDaysIso(intent.endDate, 1);
  const nextMonth = Number(nextStartDate.slice(5, 7)) || 6;
  const nextSeason = seasonLabelForMonth(nextMonth, startLat);
  const isYearTwo = intent.durationDays >= 300 || days.length >= 300;

  const suggestion = suggestGeographicContinuation({
    lastDay,
    intent,
    archetype,
    nextSeason,
    isYearTwo,
  });

  const suggestedDays = isYearTwo
    ? 30
    : intent.durationDays >= 60
      ? 14
      : intent.durationDays >= 14
        ? 7
        : 4;

  const dailyRateByArchetype: Record<TravelerDnaProfile['archetype'], number> = {
    explorateur_sauvage: 58,
    sportif_engage: 68,
    polyvalent: 92,
    esthete_contemplatif: 118,
    epicurien_culturel: 135,
  };
  const computedBudget = Math.round(
    suggestedDays * dailyRateByArchetype[archetype] * Math.max(1, intent.partySize)
  );
  const estimatedBudgetEur =
    remainingBudgetEur != null && remainingBudgetEur >= 120
      ? Math.round(remainingBudgetEur)
      : computedBudget;

  const title = isYearTwo
    ? `An 2 — Prolongation vers ${suggestion.nextDestination}`
    : `Prolonger vers ${suggestion.nextDestination}`;

  const prompt = isYearTwo
    ? `An 2 du Tour du monde : ${suggestedDays} jours vers ${suggestion.nextDestination} au départ de ${startFromPlace} dès le ${nextStartDate}, ${suggestion.themeActivity}, budget ${estimatedBudgetEur} €`
    : `Prolongation ${suggestedDays} jours vers ${suggestion.nextDestination} au départ de ${startFromPlace} dès le ${nextStartDate}, ${suggestion.themeActivity}`;

  const prolongation: CompasProlongationProposal = {
    title,
    nextDestination: suggestion.nextDestination,
    suggestedDays,
    startFromPlace,
    startLat,
    startLon,
    nextStartDate,
    estimatedBudgetEur,
    reason: suggestion.reason,
    prompt,
  };

  return {
    chapters,
    daysWithChapters,
    prolongation,
  };
}
