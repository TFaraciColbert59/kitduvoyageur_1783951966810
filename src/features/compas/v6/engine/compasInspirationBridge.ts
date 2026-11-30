/**
 * Chantier 2A — Pont Universel d'Inspiration « Je veux vivre ça » → Compas.
 *
 * Module pur (client + serveur, zéro dépendance Node) qui transforme n'importe
 * quel contenu LKDV (Post, Story, Carnet, Sortie Club, Espèce Pokédex) en une
 * requête Compas enrichie + URL `/explorer?compas=1&nouvelle=1&autostart=1...`
 * qui démarre la génération du voyage sur la carte sans aucune saisie manuelle.
 */

export type CompasInspirationSource =
  | 'post'
  | 'story'
  | 'carnet'
  | 'club_event'
  | 'pokedex';

export interface CompasInspirationInput {
  source: CompasInspirationSource;
  /** Lieu ou destination explicite (ex: "Laponie", "Massif du Vercors") */
  location?: string | null;
  /** Titre du carnet, nom de la sortie ou extrait du post/story */
  title?: string | null;
  /** Nom commun de l'espèce (source === 'pokedex') */
  speciesName?: string | null;
  /** Nom scientifique optionnel (source === 'pokedex') */
  scientificName?: string | null;
  /** Nombre de jours suggéré (ex: durée d'un carnet) */
  durationDays?: number | null;
  /** Distance suggérée en km (ex: tracé de sortie club) */
  distanceKm?: number | null;
  /** Dénivelé positif suggéré en m */
  elevGainM?: number | null;
  /** Coordonnées [lng, lat] si disponibles (ex: observation Pokédex) */
  coords?: readonly [number, number] | null;
  /** Auteur inspirateur (contexte éditorial sobre) */
  authorName?: string | null;
  /** Tags thématiques (ex: ['aurores', 'bivouac']) */
  tags?: readonly string[] | null;
  /** Auto-démarrage immédiat de la génération dans Compas (défaut: true) */
  autoStart?: boolean;
}

export interface ParsedCompasUrlInspiration {
  isCompas: boolean;
  tripId: string | null;
  prompt: string | null;
  forceNew: boolean;
  autoStart: boolean;
  source: CompasInspirationSource | null;
}

const VALID_SOURCES = new Set<CompasInspirationSource>([
  'post',
  'story',
  'carnet',
  'club_event',
  'pokedex',
]);

function cleanSnippet(raw: string | null | undefined, maxLen = 84): string {
  if (!raw) return '';
  const collapsed = raw
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/[#@][\p{L}\p{N}_-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (collapsed.length <= maxLen) return collapsed;
  return `${collapsed.slice(0, maxLen - 1).trimEnd()}…`;
}

function cleanTags(tags: readonly string[] | null | undefined): string[] {
  if (!tags?.length) return [];
  return tags
    .map((t) => t.replace(/^#/, '').trim())
    .filter((t) => t.length >= 2 && t.length <= 28)
    .slice(0, 3);
}

/**
 * Construit un prompt naturel, riche et prêt à lancer pour le moteur Compas
 * à partir d'une inspiration LKDV (Post, Story, Carnet, Club, Pokédex).
 */
export function buildInspirationPrompt(input: CompasInspirationInput): string {
  const loc = cleanSnippet(input.location, 60);
  const title = cleanSnippet(input.title, 78);
  const species = cleanSnippet(input.speciesName, 54);
  const tags = cleanTags(input.tags);
  const tagSuffix = tags.length > 0 ? ` (${tags.join(', ')})` : '';
  const days =
    typeof input.durationDays === 'number' &&
    Number.isFinite(input.durationDays) &&
    input.durationDays >= 1
      ? Math.min(365, Math.round(input.durationDays))
      : null;

  if (input.source === 'pokedex') {
    const targetSpecies = species || title || 'la faune locale';
    const where = loc
      ? ` vers ${loc}`
      : input.coords && Number.isFinite(input.coords[0]) && Number.isFinite(input.coords[1])
        ? ` autour du secteur ${input.coords[1].toFixed(2)}°N, ${input.coords[0].toFixed(2)}°E`
        : '';
    return `Expédition nature de ${days ?? 3} jours${where} pour observer ${targetSpecies} dans son habitat naturel${tagSuffix}`;
  }

  if (input.source === 'carnet') {
    const durationPart = days ? `${days} jours` : '4 jours';
    const dest = loc || title || 'une aventure nature';
    const theme = title && loc && title.toLowerCase() !== loc.toLowerCase() ? ` inspiré par « ${title} »` : '';
    return `Voyage de ${durationPart} à ${dest}${theme}${tagSuffix}`;
  }

  if (input.source === 'club_event') {
    const route = title || loc || 'cette sortie club';
    const metrics: string[] = [];
    if (typeof input.distanceKm === 'number' && Number.isFinite(input.distanceKm) && input.distanceKm > 0) {
      metrics.push(`${Math.round(input.distanceKm)} km`);
    }
    if (typeof input.elevGainM === 'number' && Number.isFinite(input.elevGainM) && input.elevGainM > 0) {
      metrics.push(`D+ ${Math.round(input.elevGainM)} m`);
    }
    const metricPart = metrics.length > 0 ? ` (${metrics.join(' · ')})` : '';
    const durationPart = days ? `${days} jours` : '2 jours';
    return `Préparer une aventure de ${durationPart} autour de ${route}${metricPart}${loc && loc !== route ? ` vers ${loc}` : ''}`;
  }

  if (input.source === 'story') {
    const dest = loc || title || 'cette destination';
    const note = title && loc && title.toLowerCase() !== loc.toLowerCase() ? ` — ${title}` : '';
    return `Escapade de ${days ?? 3} jours à ${dest}${note}${tagSuffix}`;
  }

  // source === 'post'
  const dest = loc || title || 'une escapade outdoor';
  const inspirationNote =
    title && loc && title.toLowerCase() !== loc.toLowerCase() ? ` inspiré par : ${title}` : '';
  return `Voyage de ${days ?? 3} jours à ${dest}${inspirationNote}${tagSuffix}`;
}

/**
 * Construit l'URL canonique d'ouverture directe de Compas dans Explorer
 * avec auto-démarrage immédiat (`autostart=1`).
 */
export function buildCompasInspirationUrl(input: CompasInspirationInput): string {
  const prompt = buildInspirationPrompt(input);
  const params = new URLSearchParams();
  params.set('compas', '1');
  params.set('nouvelle', '1');
  params.set('source', input.source);
  if (input.autoStart !== false) {
    params.set('autostart', '1');
  }
  params.set('prompt', prompt);
  return `/explorer?${params.toString()}`;
}

/**
 * Parse les paramètres d'URL d'Explorer pour initialiser `ExplorerCompasHud`
 * (compatible avec `/explorer?compas=1`, `?tripId=...`, `?nouvelle=1&autostart=1&prompt=...`).
 */
export function parseCompasUrlInspiration(
  searchParams: URLSearchParams | string
): ParsedCompasUrlInspiration {
  const sp = typeof searchParams === 'string' ? new URLSearchParams(searchParams) : searchParams;
  const isCompas = sp.get('compas') === '1';
  const nouvelle = sp.get('nouvelle');
  const rawSource = sp.get('source');
  const source =
    rawSource && VALID_SOURCES.has(rawSource as CompasInspirationSource)
      ? (rawSource as CompasInspirationSource)
      : null;
  const prompt = sp.get('prompt')?.trim() || null;
  const autoStartFlag = sp.get('autostart');
  const autoStart = Boolean(
    prompt && (autoStartFlag === '1' || autoStartFlag === 'true')
  );

  return {
    isCompas,
    tripId: sp.get('tripId'),
    prompt,
    forceNew:
      nouvelle === '1' ||
      nouvelle === 'true' ||
      nouvelle === 'oui' ||
      autoStart,
    autoStart,
    source,
  };
}
