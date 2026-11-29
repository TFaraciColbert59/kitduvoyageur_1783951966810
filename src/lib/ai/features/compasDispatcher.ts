import { z } from 'zod';
import type { AIRequest, AIResponse } from '../providers/types';

/**
 * Feature « compas-strategic-dispatcher » — stratège d'expédition piloté par l'ADN Voyageur.
 *
 * Dispatche en JSON structuré :
 * - Des chapitres multi-échelles (1 à 365 jours, du week-end polaire au Tour du monde)
 * - Des étapes réelles jour par jour (zéro placeholder « Secteur 2 »)
 * - 2 à 4 activités concrètes par étape, alignées sur les souhaits implicites & affinités Pokédex
 * - 3 options de nuitée basculables (eco_bivouac 0 €, calibrated, comfort_gem)
 * - Des fenêtres saisonnières / aurores et des « petits plaisirs » contextuels (longs transits, froid)
 *
 * Exécuté en priorité sur OpenCode Go ZDR (`glm-5.3-flash`, `dataClass: 'personal'`).
 */
export const COMPAS_STRATEGIC_DISPATCHER_SPEC = {
  feature: 'compas-strategic-dispatcher' as const,
  tier: 'heavy' as const,
  maxPerUserPerDay: 60,
  cacheTtlSeconds: 1800,
  maxReasoningBudget: 1024,
};

export interface StrategicDispatcherPromptInput {
  destination: string;
  countryCode?: string | null;
  originLabel?: string | null;
  durationDays: number;
  season?: string | null;
  startDate?: string | null;
  activity?: string | null;
  budgetEur?: number | null;
  partySize: number;
  locale?: 'fr' | 'en';
  travelerDna: {
    archetype: string;
    summary?: string | null;
    practicedSports?: string[];
    implicitWishes?: Array<{
      keyword: string;
      label: string;
      source: string;
      excerpt?: string;
    }>;
    pokedexAffinities?: string[];
    gearHighlights?: string[];
  };
  physicalCapacity?: {
    level?: string | null;
    maxDailyKm?: number | null;
    maxDailyElevationM?: number | null;
    kalmanFlatKmh?: number | null;
    kalmanClimbMPerHour?: number | null;
    enduranceIndex?: number | null;
  } | null;
  groundTruthAnchors?: Array<{
    name: string;
    lat?: number | null;
    lon?: number | null;
    kind?: string | null;
    note?: string | null;
  }>;
  wishes?: string[];
  avoid?: string[];
}

export interface StrategicDispatchedActivity {
  title: string;
  kind:
    | 'activity_gem'
    | 'scenic_detour'
    | 'cultural'
    | 'wildlife_pokedex'
    | 'aurora_window'
    | 'sport'
    | 'petit_plaisir';
  description: string;
  estimatedCostEur: number;
  durationMin?: number;
  dnaSourceTag?: string | null;
  lowCostTactic?: string | null;
  lat?: number | null;
  lon?: number | null;
}

export interface StrategicDispatchedNightOption {
  tier: 'eco_bivouac' | 'calibrated' | 'comfort_gem';
  label: string;
  title: string;
  subtitle?: string;
  stayKind: 'bivouac' | 'refuge' | 'hebergement';
  estimatedCostEur: number;
  lat?: number | null;
  lon?: number | null;
}

export interface StrategicDispatchedStage {
  day: number;
  chapterIndex?: number;
  location: string;
  countryCode?: string | null;
  lat?: number | null;
  lon?: number | null;
  transportMode: 'vol' | 'voiture' | 'bus' | 'train' | 'bateau' | 'marche' | 'velo' | 'aucun';
  targetKm?: number;
  targetElevationM?: number;
  summary: string;
  dnaSourceTag?: string | null;
  seasonalWindow?: string | null;
  activities: StrategicDispatchedActivity[];
  nightOptions: StrategicDispatchedNightOption[];
}

export interface StrategicDispatchedChapter {
  index: number;
  title: string;
  subtitle: string;
  countryCode?: string | null;
  startDay: number;
  endDay: number;
  centerLat?: number | null;
  centerLon?: number | null;
}

export interface StrategicTransitPleasure {
  day?: number | null;
  trigger: string;
  title: string;
  description: string;
  estimatedCostEur: number;
}

export interface StrategicDispatchBlueprint {
  title: string;
  subtitle?: string;
  dnaAlignmentSummary: string;
  dnaSourceTag?: string | null;
  chapters: StrategicDispatchedChapter[];
  stages: StrategicDispatchedStage[];
  transitPleasures: StrategicTransitPleasure[];
  prolongationHint?: {
    nextDestination: string;
    suggestedDays: number;
    reason: string;
  } | null;
}

const JSON_CONTRACT = [
  '{',
  '  "title": "Titre évocateur du voyage",',
  '  "subtitle": "Sous-titre concis",',
  '  "dnaAlignmentSummary": "Pourquoi ce parcours colle à cet ADN Voyageur",',
  '  "dnaSourceTag": "D\'après ton post communauté | Calibré GPS | Affinité Pokédex | null",',
  '  "chapters": [',
  '    { "index": 1, "title": "Nom du chapitre", "subtitle": "Ambiance", "countryCode": "FI", "startDay": 1, "endDay": 4, "centerLat": 68.91, "centerLon": 27.03 }',
  '  ],',
  '  "stages": [',
  '    {',
  '      "day": 1,',
  '      "chapterIndex": 1,',
  '      "location": "Nom réel de village, refuge ou ville",',
  '      "countryCode": "FI",',
  '      "lat": 68.91,',
  '      "lon": 27.03,',
  '      "transportMode": "vol | voiture | bus | train | bateau | marche | velo | aucun",',
  '      "targetKm": 14,',
  '      "targetElevationM": 320,',
  '      "summary": "Résumé concret de l étape",',
  '      "dnaSourceTag": "Provenance ADN optionnelle",',
  '      "seasonalWindow": "Fenêtre météo/aurores/lumière optionnelle",',
  '      "activities": [',
  '        { "title": "Activité concrète", "kind": "activity_gem | scenic_detour | cultural | wildlife_pokedex | aurora_window | sport | petit_plaisir", "description": "Détail terrain", "estimatedCostEur": 0, "durationMin": 120, "dnaSourceTag": "Optionnel", "lowCostTactic": "Tactique 0 € / bas coût si budget serré" }',
  '      ],',
  '      "nightOptions": [',
  '        { "tier": "eco_bivouac", "label": "Bivouac / Cabane 0 €", "title": "Spot ou cabane libre", "stayKind": "bivouac", "estimatedCostEur": 0 },',
  '        { "tier": "calibrated", "label": "Calibré budget", "title": "Refuge ou guesthouse", "stayKind": "refuge", "estimatedCostEur": 55 },',
  '        { "tier": "comfort_gem", "label": "Pépite confort", "title": "Hôtel ou lodge de charme", "stayKind": "hebergement", "estimatedCostEur": 160 }',
  '      ]',
  '    }',
  '  ],',
  '  "transitPleasures": [',
  '    { "day": 1, "trigger": "Escale > 90 min / Transit > 3h / Froid <= 2°C", "title": "Petit plaisir contextuel", "description": "Sauna, café escale, spécialité chaude", "estimatedCostEur": 12 }',
  '  ],',
  '  "prolongationHint": { "nextDestination": "Suite logique", "suggestedDays": 5, "reason": "Continuité géographique et saisonnière" }',
  '}',
].join('\n');

export function buildStrategicDispatcherSystem(locale: 'fr' | 'en' = 'fr'): string {
  if (locale === 'en') {
    return [
      'You are an expert expedition strategist designing hyper-personalized multi-scale trips (1 to 365 days) from an anonymized Traveler DNA digest.',
      'Reply ONLY with a single valid JSON object matching this exact schema (no prose outside JSON):',
      JSON_CONTRACT,
      'Mandatory rules:',
      '1. Never invent placeholder names such as "Sector 2" or "Zone B"; always use real villages, trailheads, huts, towns or regional hubs, preserving regional/polar destinations (e.g. Lapland stays Lapland).',
      '2. Structure into geographic chapters (`chapters[]`) whenever duration > 14 days or >= 2 countries/regions (for shorter trips emit 1 cohesive chapter).',
      '3. For every stage, dispatch 2 to 4 concrete local activities (`activities[]`) aligned with the Traveler DNA, practiced sports, wildlife/Pokedex affinities, and aurora or seasonal light windows.',
      '4. For every overnight stage, provide all 3 switchable night options (`nightOptions[]`): `eco_bivouac` (0 EUR legal bivouac/free hut), `calibrated` (budget-matched refuge/hotel), and `comfort_gem` (scenic lodge/hotel).',
      '5. Honor Traveler DNA wishes even on a tight budget: instead of dropping a dream (e.g. northern lights), substitute a 0 EUR / low-cost terrain tactic (dark-sky viewpoint + free wilderness hut) and explain it in `lowCostTactic` + `dnaSourceTag`.',
      '6. Whenever a transit exceeds 3h, a layover exceeds 90 min, or temperatures drop below 2 C, schedule contextual small comforts ("petits plaisirs") in `transitPleasures[]` calibrated to the budget.',
      '7. Respect hard physical and safety limits (Kalman pace, daily km/elevation cap, UIAA acclimatization above 2500 m). Never mention visas, passports, citizenship or currency rules.',
    ].join('\n');
  }

  return [
    'Tu es un stratège d expédition expert qui dispatche des voyages hyper-personnalisés multi-échelles (1 à 365 jours) à partir d un condensé anonymisé d ADN Voyageur.',
    'Réponds UNIQUEMENT par un objet JSON valide conforme à ce schéma (aucun texte hors JSON) :',
    JSON_CONTRACT,
    'Règles impératives :',
    '1. N écris JAMAIS de lieux génériques (« Secteur 2 », « Zone B ») : choisis des villages, refuges, villes ou points de départ RÉELS et préserve toujours les régions polaires ou spécifiques (ex. Laponie reste Laponie).',
    '2. Découpe en chapitres géographiques (`chapters[]`) dès que la durée dépasse 14 jours ou traverse >= 2 pays/régions (pour un court séjour, fournis 1 chapitre cohérent).',
    '3. Pour chaque étape, dispatche 2 à 4 activités concrètes (`activities[]`) calibrées sur l ADN Voyageur, les sports pratiqués, les affinités faune/flore Pokédex et les fenêtres saisonnières ou d aurores boréales.',
    '4. Pour chaque étape avec nuitée, fournis les 3 niveaux d hébergement basculables (`nightOptions[]`) : `eco_bivouac` (bivouac légal ou cabane libre à 0 €), `calibrated` (refuge/hôtel calibré au budget) et `comfort_gem` (pépite confort).',
    '5. Honore les rêves de l ADN Voyageur même à petit budget : ne supprime jamais une envie (ex. aurores boréales), substitue une tactique terrain à 0 € ou bas coût (belvédère hors pollution lumineuse, cabane libre) renseignée dans `lowCostTactic` et `dnaSourceTag`.',
    '6. Dès qu un transit dépasse 3h, qu une escale dépasse 90 min ou que le froid descend sous 2 °C, programme des « petits plaisirs » contextuels dans `transitPleasures[]` adaptés au budget (sauna, café escale, soupe locale).',
    '7. Respecte les limites physiques et de sécurité (rythme Kalman, km/D+ quotidiens, acclimatation UIAA au-dessus de 2 500 m). Ne mentionne ni passeport, ni visa, ni nationalité, ni change.',
  ].join('\n');
}

function roundCoord01(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.round(value * 100) / 100;
}

export function buildStrategicDispatcherPrompt(input: StrategicDispatcherPromptInput): string {
  const days = Math.min(365, Math.max(1, Math.round(input.durationDays)));
  const party = Math.max(1, Math.round(input.partySize));
  const lines: string[] = [
    `Destination: ${input.destination}${input.countryCode ? ` (${input.countryCode})` : ''}`,
    `Duration: ${days} day(s) | Party: ${party} | Activity: ${input.activity || 'mixed'}`,
  ];

  if (input.originLabel) {
    lines.push(`Origin: ${input.originLabel}`);
  }
  if (input.season || input.startDate) {
    lines.push(
      `Timing: ${[input.season, input.startDate].filter(Boolean).join(' / ')}`
    );
  }
  if (typeof input.budgetEur === 'number' && Number.isFinite(input.budgetEur)) {
    lines.push(`Budget: ${Math.round(input.budgetEur)} EUR total`);
  }

  // Condensed anonymized Traveler DNA digest
  const dnaParts: string[] = [`archetype=${input.travelerDna.archetype}`];
  if (input.travelerDna.summary) {
    dnaParts.push(`summary=${input.travelerDna.summary.slice(0, 180)}`);
  }
  if (input.travelerDna.practicedSports?.length) {
    dnaParts.push(`sports=${input.travelerDna.practicedSports.slice(0, 8).join(',')}`);
  }
  if (input.travelerDna.pokedexAffinities?.length) {
    dnaParts.push(`pokedex=${input.travelerDna.pokedexAffinities.slice(0, 8).join(',')}`);
  }
  if (input.travelerDna.gearHighlights?.length) {
    dnaParts.push(`gear=${input.travelerDna.gearHighlights.slice(0, 8).join(',')}`);
  }
  lines.push(`TravelerDNA: ${dnaParts.join(' | ')}`);

  if (input.travelerDna.implicitWishes?.length) {
    const wishDigest = input.travelerDna.implicitWishes
      .slice(0, 6)
      .map((w) => {
        const snippet = w.excerpt ? ` "${w.excerpt.slice(0, 90)}"` : '';
        return `${w.keyword} (${w.label} [${w.source}]${snippet})`;
      })
      .join('; ');
    lines.push(`ImplicitWishes: ${wishDigest}`);
  }

  if (input.wishes?.length) {
    lines.push(`ExplicitWishes: ${input.wishes.slice(0, 8).join(', ')}`);
  }
  if (input.avoid?.length) {
    lines.push(`Avoid: ${input.avoid.slice(0, 8).join(', ')}`);
  }

  if (input.physicalCapacity) {
    const cap = input.physicalCapacity;
    const capParts = [
      cap.level ? `level=${cap.level}` : '',
      typeof cap.maxDailyKm === 'number' ? `maxKm=${Math.round(cap.maxDailyKm)}` : '',
      typeof cap.maxDailyElevationM === 'number'
        ? `maxD+=${Math.round(cap.maxDailyElevationM)}m`
        : '',
      typeof cap.kalmanFlatKmh === 'number' ? `flat=${cap.kalmanFlatKmh.toFixed(1)}km/h` : '',
      typeof cap.kalmanClimbMPerHour === 'number'
        ? `climb=${Math.round(cap.kalmanClimbMPerHour)}m/h`
        : '',
      typeof cap.enduranceIndex === 'number'
        ? `endurance=${cap.enduranceIndex.toFixed(2)}`
        : '',
    ].filter(Boolean);
    if (capParts.length) {
      lines.push(`PhysicalCapacity: ${capParts.join(' | ')}`);
    }
  }

  if (input.groundTruthAnchors?.length) {
    const anchors = input.groundTruthAnchors
      .slice(0, 10)
      .map((a) => {
        const lat = roundCoord01(a.lat);
        const lon = roundCoord01(a.lon);
        const coords = lat !== null && lon !== null ? ` (${lat}, ${lon})` : '';
        const meta = [a.kind, a.note].filter(Boolean).join(': ');
        return `${a.name}${coords}${meta ? ` [${meta}]` : ''}`;
      })
      .join('; ');
    lines.push(`GroundTruthAnchors: ${anchors}`);
  }

  lines.push('Return the strategic JSON blueprint now.');
  return lines.join('\n');
}

const activityKindSchema = z.enum([
  'activity_gem',
  'scenic_detour',
  'cultural',
  'wildlife_pokedex',
  'aurora_window',
  'sport',
  'petit_plaisir',
]);

const nightTierSchema = z.enum(['eco_bivouac', 'calibrated', 'comfort_gem']);
const stayKindSchema = z.enum(['bivouac', 'refuge', 'hebergement']);
const transportModeSchema = z.enum([
  'vol',
  'voiture',
  'bus',
  'train',
  'bateau',
  'marche',
  'velo',
  'aucun',
]);

const emptyToUndefined = (val: unknown) =>
  val === null || val === '' ? undefined : val;

const optionalCoercedNumber = (schema: z.ZodNumber) =>
  z.preprocess(emptyToUndefined, schema.optional());

const optionalTrimmedString = (max: number) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max).optional());

const activitySchema = z.object({
  title: z.string().trim().min(1).max(160),
  kind: activityKindSchema.catch('activity_gem'),
  description: z.preprocess(emptyToUndefined, z.string().trim().max(400).default('')),
  estimatedCostEur: z.preprocess(emptyToUndefined, z.coerce.number().min(0).max(50_000).default(0)),
  durationMin: optionalCoercedNumber(z.coerce.number().int().min(5).max(1440)),
  dnaSourceTag: optionalTrimmedString(140),
  lowCostTactic: optionalTrimmedString(240),
  lat: optionalCoercedNumber(z.coerce.number().min(-90).max(90)),
  lon: optionalCoercedNumber(z.coerce.number().min(-180).max(180)),
});

const nightOptionSchema = z.object({
  tier: nightTierSchema,
  label: z.string().trim().min(1).max(100),
  title: z.string().trim().min(1).max(160),
  subtitle: optionalTrimmedString(200),
  stayKind: stayKindSchema.catch('hebergement'),
  estimatedCostEur: z.preprocess(emptyToUndefined, z.coerce.number().min(0).max(50_000).default(0)),
  lat: optionalCoercedNumber(z.coerce.number().min(-90).max(90)),
  lon: optionalCoercedNumber(z.coerce.number().min(-180).max(180)),
});

const stageSchema = z.object({
  day: z.coerce.number().int().min(1).max(365),
  chapterIndex: optionalCoercedNumber(z.coerce.number().int().min(1).max(60)),
  location: z.string().trim().min(1).max(140),
  countryCode: optionalTrimmedString(8),
  lat: optionalCoercedNumber(z.coerce.number().min(-90).max(90)),
  lon: optionalCoercedNumber(z.coerce.number().min(-180).max(180)),
  transportMode: transportModeSchema.catch('aucun'),
  targetKm: optionalCoercedNumber(z.coerce.number().min(0).max(20_000)),
  targetElevationM: optionalCoercedNumber(z.coerce.number().min(0).max(15_000)),
  summary: z.preprocess(emptyToUndefined, z.string().trim().max(500).default('')),
  dnaSourceTag: optionalTrimmedString(140),
  seasonalWindow: optionalTrimmedString(200),
  activities: z.preprocess(emptyToUndefined, z.array(activitySchema).default([])),
  nightOptions: z.preprocess(emptyToUndefined, z.array(nightOptionSchema).default([])),
});

const chapterSchema = z.object({
  index: z.coerce.number().int().min(1).max(60),
  title: z.string().trim().min(1).max(140),
  subtitle: z.preprocess(emptyToUndefined, z.string().trim().max(240).default('')),
  countryCode: optionalTrimmedString(8),
  startDay: z.coerce.number().int().min(1).max(365),
  endDay: z.coerce.number().int().min(1).max(365),
  centerLat: optionalCoercedNumber(z.coerce.number().min(-90).max(90)),
  centerLon: optionalCoercedNumber(z.coerce.number().min(-180).max(180)),
});

const transitPleasureSchema = z.object({
  day: optionalCoercedNumber(z.coerce.number().int().min(1).max(365)),
  trigger: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(160),
  description: z.preprocess(emptyToUndefined, z.string().trim().max(320).default('')),
  estimatedCostEur: z.preprocess(emptyToUndefined, z.coerce.number().min(0).max(5000).default(0)),
});

const prolongationHintSchema = z.object({
  nextDestination: z.string().trim().min(1).max(140),
  suggestedDays: z.coerce.number().int().min(1).max(365),
  reason: z.preprocess(emptyToUndefined, z.string().trim().max(320).default('')),
});

const blueprintSchema = z.object({
  title: z.string().trim().min(1).max(160),
  subtitle: optionalTrimmedString(240),
  dnaAlignmentSummary: z.preprocess(emptyToUndefined, z.string().trim().max(500).default('')),
  dnaSourceTag: optionalTrimmedString(140),
  chapters: z.preprocess(emptyToUndefined, z.array(chapterSchema).default([])),
  stages: z.array(stageSchema).min(1).max(365),
  transitPleasures: z.preprocess(emptyToUndefined, z.array(transitPleasureSchema).default([])),
  prolongationHint: z.preprocess(emptyToUndefined, prolongationHintSchema.optional()),
});

/** Extrait le premier objet JSON équilibré dans une chaîne. */
function findFirstBalancedObject(text: string): string | null {
  const start = text.indexOf('{');
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (escaped) {
      escaped = false;
    } else if (inString && ch === '\\') {
      escaped = true;
    } else if (ch === '"') {
      inString = !inString;
    } else if (!inString && ch === '{') {
      depth += 1;
    } else if (!inString && ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return text.slice(start, i + 1);
      }
    }
  }
  return null;
}

/** Extrait la sous-chaîne JSON équilibrée la plus pertinente (gère plusieurs fences markdown et prose). */
function extractBalancedJsonObject(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const fenceRegex = /```[^\n]*\n?([\s\S]*?)```/gi;
  let match: RegExpExecArray | null = fenceRegex.exec(trimmed);
  while (match) {
    const candidate = match[1].trim();
    if (candidate.includes('{')) {
      const extracted = findFirstBalancedObject(candidate);
      if (extracted) return extracted;
    }
    match = fenceRegex.exec(trimmed);
  }

  return findFirstBalancedObject(trimmed);
}

/**
 * Parse et valide la sortie du stratège IA sans jamais jeter d'exception.
 * Retire les blocs markdown / prose parasite et retourne `null` si le JSON est invalide.
 */
export function parseStrategicDispatcherOutput(raw: string): StrategicDispatchBlueprint | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;

  const jsonSlice = extractBalancedJsonObject(raw);
  if (!jsonSlice) return null;

  try {
    const parsedJson = JSON.parse(jsonSlice) as unknown;
    const validated = blueprintSchema.safeParse(parsedJson);
    if (!validated.success) return null;
    return validated.data;
  } catch {
    return null;
  }
}

export async function fallbackResponse(_req: AIRequest): Promise<AIResponse> {
  return {
    text: '{}',
    model: 'fallback-deterministe',
    degraded: true,
    cached: false,
    provider: 'fallback',
  };
}
