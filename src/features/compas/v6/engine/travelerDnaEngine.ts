import type { CompasActivity } from '../../engine/compasModel';
import type { TravelerDnaProfile, TravelerImplicitWish } from '../types';

export interface TravelerDnaPokedexInput {
  commonName?: string | null;
  scientificName?: string | null;
  kingdom?: string | null;
  placeLabel?: string | null;
}

export interface TravelerDnaKalmanInput {
  flat_speed_kmh?: number | null;
  ascent_speed_m_per_h?: number | null;
  descent_speed_m_per_h?: number | null;
  confidence?: number | null;
  sample_count?: number | null;
  flatKmh?: number | null;
  climbMPerHour?: number | null;
}

export interface TravelerDnaPhysiologyInput {
  ctl?: number | null;
  atl?: number | null;
  readinessScore?: number | null;
  sessionCount?: number | null;
  acclimatizedAltitudeM?: number | null;
}

export interface TravelerDnaSynthesisInput {
  inferredProfile: 'touriste' | 'polyvalent' | 'aventurier';
  inferredLevel: 'debut' | 'regulier' | 'aguerri';
  favoriteActivities: CompasActivity[];
  clubNames: string[];
  recentDestinations: string[];
  implicitWishes: TravelerImplicitWish[];
  pokedexObservations?: TravelerDnaPokedexInput[];
  carnetTexts?: string[];
  savedPlaceNames?: string[];
  kalmanProfile?: TravelerDnaKalmanInput | null;
  physiology?: TravelerDnaPhysiologyInput | null;
}

interface WishRule {
  keyword: string;
  label: string;
  patterns: RegExp[];
  /** Motifs évalués sur le texte brut accentué (ex. « marché » vs « marche » à pied). */
  rawPatterns?: RegExp[];
}

const WISH_RULES: readonly WishRule[] = [
  {
    keyword: 'aurores_boreales',
    label: 'Aurores boréales & ciel arctique',
    patterns: [
      /\baurores?\s+boreales?\b/i,
      /\bnorthern\s+lights?\b/i,
      /\baurora\s+borealis\b/i,
      /\blaponie\b/i,
      /\bciel\s+arctique\b/i,
      /\bcercle\s+polaire\b/i,
    ],
  },
  {
    keyword: 'grands_paysages',
    label: 'Grands paysages & panoramas',
    patterns: [
      /\bpaysages?\s+magnifiques?\b/i,
      /\bgrands?\s+paysages?\b/i,
      /\bpanoramas?\b/i,
      /\bgrandioses?\b/i,
      /\bcretes?\b/i,
      /\bfjords?\b/i,
      /\bcanyons?\b/i,
      /\bbelvederes?\b/i,
    ],
  },
  {
    keyword: 'faune_sauvage',
    label: 'Observation de la faune sauvage',
    patterns: [
      /\bfaune\b/i,
      /\banimaux\s+sauvages?\b/i,
      /\bwildlife\b/i,
      /\bbouquetins?\b/i,
      /\brennes?\b/i,
      /\bbaleines?\b/i,
      /\bours\b/i,
      /\boiseaux?\b/i,
      /\bchamois\b/i,
      /\baigles?\b/i,
    ],
  },
  {
    keyword: 'volcans_geologie',
    label: 'Volcans, glaciers & géologie',
    patterns: [
      /\bvolcans?\b/i,
      /\bvolcaniques?\b/i,
      /\bvolcano(?:es)?\b/i,
      /\blave\b/i,
      /\bgeysers?\b/i,
      /\bglaciers?\b/i,
      /\bcaldeiras?\b/i,
    ],
  },
  {
    keyword: 'bivouac_etoiles',
    label: 'Bivouac & nuits sous les étoiles',
    patterns: [
      /\bbivouac(?:s|quer)?\b/i,
      /\bdormir\s+sous\s+les\s+etoiles\b/i,
      /\bsous\s+les\s+etoiles\b/i,
      /\bvoie\s+lactee\b/i,
      /\btente\s+sauvage\b/i,
      /\bcamping\s+sauvage\b/i,
      /\bnuit\s+a\s+la\s+belle\s+etoile\b/i,
    ],
  },
  {
    keyword: 'gastronomie_terroir',
    label: 'Gastronomie & terroirs locaux',
    patterns: [
      /\bgastronomie\b/i,
      /\bspecialites?\s+locales?\b/i,
      /\bmarches?\s+(?:loca(?:l|ux)|couverts?|artisan(?:al|aux)|paysans?|nocturnes?|alimentaires?|fermiers?)\b/i,
      /\bcuisine\s+locale\b/i,
      /\bcafes?\b/i,
      /\bterroir\b/i,
      /\bdegustations?\b/i,
    ],
    rawPatterns: [/(?:^|[^\p{L}])marchés?(?=$|[^\p{L}])/iu],
  },
  {
    keyword: 'culture_patrimoine',
    label: 'Culture, musées & patrimoine',
    patterns: [
      /\bmusees?\b/i,
      /\btemples?\b/i,
      /\bchateaux?\b/i,
      /\bpatrimoine\b/i,
      /\barchitecture\b/i,
      /\bhistoire\b/i,
      /\bmonuments?\b/i,
    ],
  },
  {
    keyword: 'mer_iles',
    label: 'Mer, criques & îles',
    patterns: [
      /\bplages?\b/i,
      /\bcriques?\b/i,
      /\bsnorkeling\b/i,
      /\bplongee\b/i,
      /\bvoile\b/i,
      /\biles?\b/i,
      /\barchipels?\b/i,
      /\blagons?\b/i,
      /\bkayak\s+de\s+mer\b/i,
    ],
  },
  {
    keyword: 'bien_etre_thermal',
    label: 'Bien-être thermal & sauna',
    patterns: [
      /\bsaunas?\b/i,
      /\bsources?\s+chaudes?\b/i,
      /\bbains?\s+therma(?:l|ux)\b/i,
      /\bthermes\b/i,
      /\bonsens?\b/i,
      /\bspas?\b/i,
      /\bbains?\s+nordiques?\b/i,
    ],
  },
  {
    keyword: 'sommets_defi',
    label: 'Sommets, cols & défis sportifs',
    patterns: [
      /\bsommets?\b/i,
      /\b4000\s*m?\b/i,
      /\bultra(?:[\s-]?trail)?\b/i,
      /\bdenivele\b/i,
      /\balpinisme\b/i,
      /\bcols?\s+mythiques?\b/i,
      /\bvia\s+ferrata\b/i,
    ],
  },
];

const SOURCE_BASE_CONFIDENCE: Record<TravelerImplicitWish['source'], number> = {
  community_post: 0.72,
  carnet: 0.7,
  pokedex: 0.68,
  saved_post: 0.65,
  comment: 0.62,
};

const DESIRE_BOOSTER_RE =
  /\b(je\s+reve|je\s+reverais|toujours\s+reve|envie\s+de|j'adore|j'aime|passionne|fan\s+de|bucket\s+list|dream\s+of|chasing|love)\b/i;

const MAX_EXCERPT_LEN = 110;

function stripDiacritics(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function cleanWhitespace(input: string): string {
  return input.replace(/\s+/g, ' ').trim();
}

/** Extrait un court extrait lisible (<= 110 car.) centré autour de la correspondance sans couper brutalement. */
function buildCleanExcerpt(originalText: string, matchIndex: number): string {
  const compact = cleanWhitespace(originalText);
  if (compact.length <= MAX_EXCERPT_LEN) return compact;

  const half = Math.floor((MAX_EXCERPT_LEN - 4) / 2);
  let start = Math.max(0, matchIndex - half);
  let end = Math.min(compact.length, start + MAX_EXCERPT_LEN - 4);
  if (end === compact.length) {
    start = Math.max(0, compact.length - (MAX_EXCERPT_LEN - 4));
  }

  // Avance jusqu'à une frontière de mot si on a coupé en plein milieu
  if (start > 0) {
    const nextSpace = compact.indexOf(' ', start);
    if (nextSpace !== -1 && nextSpace < start + 14) start = nextSpace + 1;
  }
  if (end < compact.length) {
    const prevSpace = compact.lastIndexOf(' ', end);
    if (prevSpace > start + 24) end = prevSpace;
  }

  const prefix = start > 0 ? '…' : '';
  const suffix = end < compact.length ? '…' : '';
  const body = compact.slice(start, end).trim();
  const assembled = `${prefix}${body}${suffix}`;
  return assembled.length <= MAX_EXCERPT_LEN
    ? assembled
    : `${assembled.slice(0, MAX_EXCERPT_LEN - 1).trimEnd()}…`;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Extrait les envies implicites de voyage (aurores boréales, grands paysages, faune, bivouac,
 * gastronomie, culture, volcans, mer, thermalisme, sommets) depuis les textes LKDV d'un membre.
 * Déduplique par `keyword` en gardant la meilleure confiance et un extrait propre (<= 110 caractères).
 */
export function extractImplicitWishesFromTexts(
  entries: Array<{ text: string; source: TravelerImplicitWish['source'] }>
): TravelerImplicitWish[] {
  const bestByKeyword = new Map<string, TravelerImplicitWish>();

  for (const entry of entries) {
    const raw = cleanWhitespace(entry.text ?? '');
    if (!raw) continue;
    const normalized = stripDiacritics(raw).toLowerCase();
    const hasDesireBoost = DESIRE_BOOSTER_RE.test(normalized);

    for (const rule of WISH_RULES) {
      let matchCount = 0;
      let firstMatchIdx = -1;

      for (const pattern of rule.patterns) {
        const m = pattern.exec(normalized);
        if (m) {
          matchCount += 1;
          if (firstMatchIdx === -1 || m.index < firstMatchIdx) {
            firstMatchIdx = m.index;
          }
        }
      }
      if (rule.rawPatterns) {
        for (const rawPattern of rule.rawPatterns) {
          const m = rawPattern.exec(raw);
          if (m) {
            matchCount += 1;
            if (firstMatchIdx === -1 || m.index < firstMatchIdx) {
              firstMatchIdx = m.index;
            }
          }
        }
      }

      if (matchCount === 0) continue;

      const base = SOURCE_BASE_CONFIDENCE[entry.source] ?? 0.6;
      const multiHitBonus = Math.min(0.16, (matchCount - 1) * 0.08);
      const desireBonus = hasDesireBoost ? 0.14 : 0;
      const confidence = round2(clamp(base + multiHitBonus + desireBonus, 0.4, 0.99));
      const excerpt = buildCleanExcerpt(raw, Math.max(0, firstMatchIdx));

      const candidate: TravelerImplicitWish = {
        keyword: rule.keyword,
        label: rule.label,
        source: entry.source,
        excerpt,
        confidence,
      };

      const existing = bestByKeyword.get(rule.keyword);
      if (
        !existing ||
        candidate.confidence > existing.confidence ||
        (candidate.confidence === existing.confidence &&
          SOURCE_BASE_CONFIDENCE[candidate.source] > SOURCE_BASE_CONFIDENCE[existing.source])
      ) {
        bestByKeyword.set(rule.keyword, candidate);
      }
    }
  }

  return [...bestByKeyword.values()].sort(
    (a, b) => b.confidence - a.confidence || a.keyword.localeCompare(b.keyword)
  );
}

const SPORT_INFERENCE_RULES: ReadonlyArray<{ activity: CompasActivity; pattern: RegExp }> = [
  { activity: 'trail', pattern: /\b(ultra[\s-]?trail|trail\b|skyrunning)\b/i },
  { activity: 'mountaineering', pattern: /\b(alpinisme|alpin|4000|glacier|crampon|piolet|sommet)\b/i },
  { activity: 'bivouac', pattern: /\b(bivouac|sous\s+tente|tente\s+sauvage|belle\s+etoile)\b/i },
  { activity: 'trekking', pattern: /\b(trek|trekking|traversee|itinerance|gr\s*\d+)\b/i },
  { activity: 'hiking', pattern: /\b(randonnee|rando|sentier|refuge|crete)\b/i },
  { activity: 'climbing', pattern: /\b(escalade|grimpe|via\s+ferrata|falaise|bloc)\b/i },
  { activity: 'ski', pattern: /\b(ski\b|ski\s+de\s+rando|raquettes|splitboard)\b/i },
  { activity: 'cycling', pattern: /\b(vtt|velo|bikepacking|cyclisme|gravel)\b/i },
  { activity: 'water', pattern: /\b(kayak|voile|snorkeling|plongee|paddle|surf|canyoning)\b/i },
  { activity: 'running', pattern: /\b(course\s+a\s+pied|marathon|running|footing)\b/i },
  { activity: 'vanlife', pattern: /\b(vanlife|fourgon|campervan)\b/i },
  { activity: 'roadtrip', pattern: /\b(road[\s-]?trip|itineraire\s+routier)\b/i },
  { activity: 'cultural', pattern: /\b(musee|patrimoine|architecture|gastronomie|chateau|temple)\b/i },
  { activity: 'citytrip', pattern: /\b(city[\s-]?trip|week-end\s+en\s+ville|marche\s+urbain|quartiers?)\b/i },
  { activity: 'beach', pattern: /\b(plage|crique|farniente|lagon)\b/i },
];

const ACCENTED_MARKET_RE = /(?:^|[^\p{L}])marchés?(?=$|[^\p{L}])/iu;

const BIOME_RULES: ReadonlyArray<{
  biome: string;
  pattern: RegExp;
  rawPattern?: RegExp;
  wishKeywords?: string[];
}> = [
  {
    biome: 'polaire_arctique',
    pattern: /\b(laponie|arctique|aurores?|renne|lofoten|islande|norvege|abisko|rovaniemi|tromso|polaire|svalbard)\b/i,
    wishKeywords: ['aurores_boreales'],
  },
  {
    biome: 'haute_montagne',
    pattern:
      /\b(alpes|pyrenees|mont[\s-]?blanc|chamonix|sommet|4000|alpinisme|col\b|refuge|bouquetin|edelweiss|dolomites|nepal|annapurna|mercantour|ecrins|vanoise|glacier|galibier)\b/i,
    wishKeywords: ['sommets_defi'],
  },
  {
    biome: 'foret_sauvage',
    pattern: /\b(bivouac|foret|bushcraft|vercors|vosges|jura|parc\s+national|faune|cabane|tente|lac\s+blanc)\b/i,
    wishKeywords: ['bivouac_etoiles', 'faune_sauvage'],
  },
  {
    biome: 'volcanique_geologique',
    pattern: /\b(volcan|lave|geyser|islande|canaries|reunion|etna|acores|caldeira|geotherm)\b/i,
    wishKeywords: ['volcans_geologie'],
  },
  {
    biome: 'littoral_iles',
    pattern: /\b(plage|crique|mer\b|iles?|archipel|kayak|snorkeling|plongee|bretagne|corse|fjord|macareux|lagon|littoral)\b/i,
    wishKeywords: ['mer_iles'],
  },
  {
    biome: 'urbain_patrimoine',
    pattern:
      /\b(musee|ville|citytrip|architecture|patrimoine|chateau|gastronomie|marches?\s+(?:loca(?:l|ux)|couverts?|artisan(?:al|aux)|paysans?|alimentaires?|fermiers?|urbains?)|cafe|florence|lisbonne|rome|paris|kyoto|tokyo|barcelone|venise|cuisine\s+locale)\b/i,
    rawPattern: ACCENTED_MARKET_RE,
    wishKeywords: ['culture_patrimoine', 'gastronomie_terroir'],
  },
  {
    biome: 'desert_aride',
    pattern: /\b(sahara|desert|dune|maroc|jordanie|wadi|canyon|atacama|namibie)\b/i,
  },
];

const ARCHETYPE_LABELS: Record<TravelerDnaProfile['archetype'], string> = {
  explorateur_sauvage: 'Explorateur sauvage',
  esthete_contemplatif: 'Esthète contemplatif',
  sportif_engage: 'Sportif engagé',
  epicurien_culturel: 'Épicurien culturel',
  polyvalent: 'Voyageur polyvalent',
};

const ACTIVITY_SHORT_LABELS: Partial<Record<CompasActivity, string>> = {
  hiking: 'Rando',
  trekking: 'Trek',
  bivouac: 'Bivouac',
  roadtrip: 'Roadtrip',
  cultural: 'Culture',
  bushcraft: 'Bushcraft',
  cycling: 'Vélo',
  ski: 'Ski',
  mountaineering: 'Alpinisme',
  climbing: 'Escalade',
  water: 'Nautisme',
  citytrip: 'City-trip',
  beach: 'Littoral',
  vanlife: 'Vanlife',
  running: 'Running',
  trail: 'Trail',
  mixed: 'Mixte',
};

/** Hash déterministe FNV-1a 64 bits (deux accumulateurs 32 bits) portable navigateur/Edge/Node. */
function deterministicDnaHash(payload: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i += 1) {
    const code = payload.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + ((i + 1) * 31);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `dna_${part1}${part2}`;
}

function mergeWishes(
  primary: TravelerImplicitWish[],
  extra: TravelerImplicitWish[]
): TravelerImplicitWish[] {
  const byKey = new Map<string, TravelerImplicitWish>();
  for (const wish of [...primary, ...extra]) {
    const existing = byKey.get(wish.keyword);
    if (!existing || wish.confidence > existing.confidence) {
      byKey.set(wish.keyword, wish);
    }
  }
  return [...byKey.values()].sort(
    (a, b) => b.confidence - a.confidence || a.keyword.localeCompare(b.keyword)
  );
}

/**
 * Synthétise l'ADN Voyageur complet à partir de toute l'empreinte LKDV :
 * posts/commentaires, carnets, Pokédex faune/flore, lieux sauvegardés, clubs,
 * télémétrie Kalman (`user_performance_profiles`) et charge physiologique (`hike_sessions`).
 */
export function synthesizeTravelerDna(input: TravelerDnaSynthesisInput): TravelerDnaProfile {
  const pokedexRows = input.pokedexObservations ?? [];
  const carnetTexts = (input.carnetTexts ?? []).filter((t) => typeof t === 'string' && t.trim().length > 0);
  const savedPlaces = (input.savedPlaceNames ?? []).filter(
    (t) => typeof t === 'string' && t.trim().length > 0
  );

  // 1. Fusion des envies implicites (posts/commentaires + carnets + signal Pokédex)
  const carnetWishes = extractImplicitWishesFromTexts(
    carnetTexts.map((text) => ({ text, source: 'carnet' as const }))
  );

  const kingdomCounts = new Map<string, number>();
  const recentSpecies: string[] = [];
  const seenSpecies = new Set<string>();
  for (const obs of pokedexRows) {
    const k = obs.kingdom?.trim();
    if (k) kingdomCounts.set(k, (kingdomCounts.get(k) ?? 0) + 1);
    const label = obs.commonName?.trim() || obs.scientificName?.trim();
    if (label && !seenSpecies.has(label.toLowerCase())) {
      seenSpecies.add(label.toLowerCase());
      if (recentSpecies.length < 8) recentSpecies.push(label);
    }
  }
  const kingdoms = [...kingdomCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([k]) => k);

  const pokedexWishes: TravelerImplicitWish[] = [];
  if ((kingdomCounts.get('Animalia') ?? 0) >= 2 && recentSpecies.length > 0) {
    pokedexWishes.push({
      keyword: 'faune_sauvage',
      label: 'Observation de la faune sauvage',
      source: 'pokedex',
      excerpt: `Observations Pokédex : ${recentSpecies.slice(0, 3).join(', ')}`.slice(
        0,
        MAX_EXCERPT_LEN
      ),
      confidence: round2(clamp(0.66 + Math.min(0.24, pokedexRows.length * 0.04), 0.66, 0.92)),
    });
  }

  const implicitWishes = mergeWishes(input.implicitWishes, [...carnetWishes, ...pokedexWishes]);
  const wishSet = new Set(implicitWishes.map((w) => w.keyword));

  // 2. Sports pratiqués (favoris + inférés depuis clubs, carnets et lieux)
  const corpusForSports = stripDiacritics(
    [...input.clubNames, ...carnetTexts, ...savedPlaces].join(' ')
  ).toLowerCase();

  const practicedSports: CompasActivity[] = [];
  const addSport = (act: CompasActivity) => {
    if (!practicedSports.includes(act)) practicedSports.push(act);
  };
  for (const act of input.favoriteActivities) addSport(act);
  for (const rule of SPORT_INFERENCE_RULES) {
    if (rule.pattern.test(corpusForSports)) addSport(rule.activity);
  }
  if (wishSet.has('bivouac_etoiles')) addSport('bivouac');
  if (wishSet.has('sommets_defi') && input.inferredLevel === 'aguerri') addSport('mountaineering');
  const cappedSports = practicedSports.slice(0, 6);

  // 3. Allure Kalman réelle (uniquement si présente et strictement positive en base)
  const positiveFinite = (v: number | null | undefined): number | null =>
    typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;

  let kalmanPace: TravelerDnaProfile['kalmanPace'] = null;
  if (input.kalmanProfile) {
    const validFlat =
      positiveFinite(input.kalmanProfile.flat_speed_kmh) ??
      positiveFinite(input.kalmanProfile.flatKmh);
    const validClimb =
      positiveFinite(input.kalmanProfile.ascent_speed_m_per_h) ??
      positiveFinite(input.kalmanProfile.climbMPerHour);
    if (validFlat !== null || validClimb !== null) {
      const flatKmh = round1(clamp(validFlat ?? 4.2, 2.0, 12.0));
      const climbMPerHour = Math.round(clamp(validClimb ?? 320, 120, 1200));
      const speedPart = clamp((flatKmh - 2.5) / 4.5, 0, 1) * 40;
      const climbPart = clamp((climbMPerHour - 180) / 450, 0, 1) * 35;
      const ctl = input.physiology?.ctl;
      const sampleCount = input.kalmanProfile.sample_count ?? 0;
      const endurancePart =
        typeof ctl === 'number' && Number.isFinite(ctl)
          ? clamp(ctl / 80, 0, 1) * 25
          : sampleCount >= 10
            ? 18
            : 10;
      kalmanPace = {
        flatKmh,
        climbMPerHour,
        enduranceIndex: Math.round(clamp(speedPart + climbPart + endurancePart, 15, 100)),
      };
    }
  }

  // 4. Biomes préférés
  const rawFullCorpus = [
    ...input.recentDestinations,
    ...carnetTexts,
    ...savedPlaces,
    ...input.clubNames,
    ...pokedexRows.map((p) => `${p.commonName ?? ''} ${p.placeLabel ?? ''}`),
    ...implicitWishes.map((w) => w.excerpt),
  ].join(' ');
  const fullCorpus = stripDiacritics(rawFullCorpus).toLowerCase();

  const biomeScores = new Map<string, number>();
  for (const rule of BIOME_RULES) {
    let score = 0;
    const matches = fullCorpus.match(new RegExp(rule.pattern.source, 'gi'));
    if (matches) score += Math.min(6, matches.length * 1.5);
    if (rule.rawPattern && rule.rawPattern.test(rawFullCorpus)) {
      score += 1.5;
    }
    if (rule.wishKeywords) {
      for (const wk of rule.wishKeywords) {
        if (wishSet.has(wk)) score += 2.5;
      }
    }
    if (score > 0) biomeScores.set(rule.biome, score);
  }
  if (cappedSports.includes('citytrip') || cappedSports.includes('cultural')) {
    biomeScores.set('urbain_patrimoine', (biomeScores.get('urbain_patrimoine') ?? 0) + 2);
  }
  if (cappedSports.includes('mountaineering') || cappedSports.includes('ski')) {
    biomeScores.set('haute_montagne', (biomeScores.get('haute_montagne') ?? 0) + 2);
  }
  if (cappedSports.includes('bivouac') || cappedSports.includes('bushcraft')) {
    biomeScores.set('foret_sauvage', (biomeScores.get('foret_sauvage') ?? 0) + 1.5);
  }
  if (cappedSports.includes('beach') || cappedSports.includes('water')) {
    biomeScores.set('littoral_iles', (biomeScores.get('littoral_iles') ?? 0) + 1.5);
  }

  const preferredBiomes = [...biomeScores.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 4)
    .map(([b]) => b);

  // 5. Scoring des archétypes
  const scores: Record<Exclude<TravelerDnaProfile['archetype'], 'polyvalent'>, number> = {
    explorateur_sauvage: 0,
    esthete_contemplatif: 0,
    sportif_engage: 0,
    epicurien_culturel: 0,
  };

  // Signaux sportifs engagés
  for (const s of ['trail', 'running', 'mountaineering', 'climbing', 'cycling', 'ski'] as const) {
    if (cappedSports.includes(s)) scores.sportif_engage += 2.0;
  }
  if (input.inferredLevel === 'aguerri') scores.sportif_engage += 1.5;
  if ((input.physiology?.ctl ?? 0) >= 55) scores.sportif_engage += 2.2;
  if (kalmanPace && (kalmanPace.flatKmh >= 5.2 || kalmanPace.climbMPerHour >= 480)) {
    scores.sportif_engage += 2.0;
  }
  if (wishSet.has('sommets_defi')) scores.sportif_engage += 2.0;
  if (/\b(ultra|trail|alpin|grimpe|cyclo)\b/i.test(stripDiacritics(input.clubNames.join(' ')))) {
    scores.sportif_engage += 1.2;
  }

  // Signaux explorateur sauvage
  for (const s of ['bivouac', 'trekking', 'bushcraft', 'vanlife'] as const) {
    if (cappedSports.includes(s)) scores.explorateur_sauvage += 2.2;
  }
  if (input.inferredProfile === 'aventurier') scores.explorateur_sauvage += 2.0;
  if (wishSet.has('bivouac_etoiles')) scores.explorateur_sauvage += 2.6;
  if (wishSet.has('faune_sauvage')) scores.explorateur_sauvage += 2.2;
  if (wishSet.has('aurores_boreales')) scores.explorateur_sauvage += 1.4;
  if (wishSet.has('volcans_geologie')) scores.explorateur_sauvage += 1.2;
  if (pokedexRows.length >= 2) {
    scores.explorateur_sauvage += Math.min(3.0, pokedexRows.length * 0.75);
  }
  if (/\b(bivouac|refuge|sauvage|autonome)\b/i.test(fullCorpus)) {
    scores.explorateur_sauvage += 1.2;
  }

  // Signaux esthète contemplatif
  if (wishSet.has('grands_paysages')) scores.esthete_contemplatif += 2.8;
  if (wishSet.has('aurores_boreales')) scores.esthete_contemplatif += 2.4;
  if (wishSet.has('bien_etre_thermal')) scores.esthete_contemplatif += 1.8;
  if (wishSet.has('volcans_geologie')) scores.esthete_contemplatif += 1.5;
  if (wishSet.has('mer_iles')) scores.esthete_contemplatif += 1.2;
  if (/\b(lumiere|belvedere|panorama|photo|fjord|coucher\s+de\s+soleil)\b/i.test(fullCorpus)) {
    scores.esthete_contemplatif += 1.6;
  }
  if (input.inferredProfile === 'polyvalent' && !cappedSports.includes('bivouac')) {
    scores.esthete_contemplatif += 1.0;
  }
  if (pokedexRows.length === 1) scores.esthete_contemplatif += 0.8;

  // Signaux épicurien culturel
  for (const s of ['cultural', 'citytrip', 'beach'] as const) {
    if (cappedSports.includes(s)) scores.epicurien_culturel += 2.5;
  }
  if (wishSet.has('gastronomie_terroir')) scores.epicurien_culturel += 2.8;
  if (wishSet.has('culture_patrimoine')) scores.epicurien_culturel += 2.8;
  if (wishSet.has('bien_etre_thermal')) scores.epicurien_culturel += 1.0;
  if (input.inferredProfile === 'touriste' && (cappedSports.length > 0 || implicitWishes.length > 0)) {
    scores.epicurien_culturel += 1.2;
  }
  if (
    /\b(musee|marches?\s+(?:loca(?:l|ux)|couverts?|artisan(?:al|aux)|paysans?|alimentaires?|fermiers?|urbains?)|patrimoine|architecture|gastronomie|cafe)\b/i.test(
      fullCorpus
    ) ||
    ACCENTED_MARKET_RE.test(rawFullCorpus)
  ) {
    scores.epicurien_culturel += 1.2;
  }

  const rankedArchetypes = (
    Object.entries(scores) as Array<
      [Exclude<TravelerDnaProfile['archetype'], 'polyvalent'>, number]
    >
  ).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  const [topArchetype, topScore] = rankedArchetypes[0];
  const secondScore = rankedArchetypes[1]?.[1] ?? 0;
  const archetype: TravelerDnaProfile['archetype'] =
    topScore < 2.5 || (topScore < 4 && topScore - secondScore < 0.5)
      ? 'polyvalent'
      : topArchetype;

  // 6. Empreinte déterministe (hash stable pour 2 profils identiques, distincte pour 2 profils opposés)
  const canonicalPayload = JSON.stringify({
    archetype,
    profile: input.inferredProfile,
    level: input.inferredLevel,
    sports: [...cappedSports].sort(),
    wishes: implicitWishes.map((w) => w.keyword).sort(),
    biomes: [...preferredBiomes].sort(),
    kingdoms: [...kingdoms].sort(),
    pokedexBucket: pokedexRows.length === 0 ? 0 : pokedexRows.length < 3 ? 1 : 2,
    kalman: kalmanPace
      ? {
          flat: Math.round(kalmanPace.flatKmh * 2) / 2,
          climb: Math.round(kalmanPace.climbMPerHour / 25) * 25,
          endurance: Math.round(kalmanPace.enduranceIndex / 10) * 10,
        }
      : null,
  });
  const dnaSignatureHash = deterministicDnaHash(canonicalPayload);

  // 7. Ligne de synthèse lisible en français
  const summaryParts: string[] = [ARCHETYPE_LABELS[archetype]];
  if (cappedSports.length > 0) {
    const sportLabels = cappedSports
      .slice(0, 3)
      .map((s) => ACTIVITY_SHORT_LABELS[s] ?? s)
      .join(', ');
    summaryParts.push(sportLabels);
  }
  if (implicitWishes.length > 0) {
    summaryParts.push(
      `Envies : ${implicitWishes
        .slice(0, 2)
        .map((w) => w.label)
        .join(' · ')}`
    );
  }
  if (kalmanPace) {
    summaryParts.push(`${kalmanPace.flatKmh} km/h · ${kalmanPace.climbMPerHour} m/h`);
  } else if (pokedexRows.length > 0) {
    summaryParts.push(`${pokedexRows.length} obs. Pokédex`);
  }
  const summaryLine = summaryParts.join(' — ');

  return {
    archetype,
    implicitWishes,
    practicedSports: cappedSports,
    pokedexAffinities: {
      kingdoms,
      recentSpecies,
      observedCount: pokedexRows.length,
    },
    kalmanPace,
    preferredBiomes,
    dnaSignatureHash,
    summaryLine,
  };
}
