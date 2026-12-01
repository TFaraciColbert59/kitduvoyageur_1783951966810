export type ReservationVertical =
  | 'flight'
  | 'hotel'
  | 'bivouac'
  | 'car'
  | 'activity'
  | 'gear';

export type TransportSubMode = 'plane' | 'train' | 'ferry' | 'bus';

export interface ReservationVerticalTheme {
  vertical: ReservationVertical;
  label: string;
  sheetKind: string;
  fallbackHero: string;
  accentHex: string;
  softBg: string;
  softBorder: string;
  iconName: 'plane' | 'bed' | 'tent' | 'car' | 'compass' | 'backpack';
}

export const RESERVATION_VERTICAL_THEMES: Record<
  ReservationVertical,
  ReservationVerticalTheme
> = {
  flight: {
    vertical: 'flight',
    label: 'Transport & Billet',
    sheetKind: "Carte d'embarquement",
    fallbackHero: '/assets/images/hero-editorial.jpg',
    accentHex: '#1F5673',
    softBg: '#E6F2F8',
    softBorder: 'rgba(31, 86, 115, 0.22)',
    iconName: 'plane',
  },
  hotel: {
    vertical: 'hotel',
    label: 'Hébergement',
    sheetKind: 'Folio Séjour',
    fallbackHero: '/assets/images/journal-refuge.jpg',
    accentHex: '#8A5A19',
    softBg: '#FAF1E1',
    softBorder: 'rgba(138, 90, 25, 0.22)',
    iconName: 'bed',
  },
  bivouac: {
    vertical: 'bivouac',
    label: 'Spot Bivouac',
    sheetKind: 'Fiche Terrain · 0 €',
    fallbackHero: '/assets/images/adventure-bivouac.jpg',
    accentHex: '#17402C',
    softBg: '#E7F3EB',
    softBorder: 'rgba(23, 64, 44, 0.22)',
    iconName: 'tent',
  },
  car: {
    vertical: 'car',
    label: 'Mobilité & Véhicule',
    sheetKind: 'Bon de location',
    fallbackHero: '/assets/images/mountain-1.jpg',
    accentHex: '#2C5447',
    softBg: '#EAF3EF',
    softBorder: 'rgba(44, 84, 71, 0.22)',
    iconName: 'car',
  },
  activity: {
    vertical: 'activity',
    label: 'Activité & Expérience',
    sheetKind: 'Pass Expérience',
    fallbackHero: '/assets/images/lake-1.jpg',
    accentHex: '#944E2D',
    softBg: '#FAEDE6',
    softBorder: 'rgba(148, 78, 45, 0.22)',
    iconName: 'compass',
  },
  gear: {
    vertical: 'gear',
    label: 'Équipement LKDV',
    sheetKind: 'Fiche Matériel',
    fallbackHero: '/assets/images/product-backpack.jpg',
    accentHex: '#226148',
    softBg: '#E9F3EE',
    softBorder: 'rgba(34, 97, 72, 0.22)',
    iconName: 'backpack',
  },
};

export function normalizeReservationVertical(
  raw?: string | null,
): ReservationVertical | null {
  switch (raw) {
    case 'flight':
    case 'hotel':
    case 'bivouac':
    case 'car':
    case 'activity':
    case 'gear':
      return raw;
    default:
      return null;
  }
}

export function inferReservationVertical(input: {
  vertical?: string | null;
  title?: string | null;
  subtitle?: string | null;
  accommodationName?: string | null;
  transportMode?: string | null;
}): ReservationVertical {
  const explicit = normalizeReservationVertical(input.vertical);
  if (explicit) return explicit;

  const haystack = `${input.title ?? ''} ${input.subtitle ?? ''}`.toLowerCase();
  if (/(bivouac|camping sauvage|tente|spot terrain)/.test(haystack)) {
    return 'bivouac';
  }
  if (
    input.transportMode &&
    ['plane', 'train', 'bus', 'boat'].includes(input.transportMode)
  ) {
    return 'flight';
  }
  if (/(vol\b|avion|tgv|train|eurostar|ferry|traversée|navette|billet)/.test(haystack)) {
    return 'flight';
  }
  if (
    input.accommodationName ||
    /(hôtel|hotel|refuge|gîte|gite|auberge|hébergement|hebergement|chalet|lodge|nuit)/.test(
      haystack,
    )
  ) {
    return 'hotel';
  }
  if (/(voiture|véhicule|vehicule|location auto|van|4x4|camping-car)/.test(haystack)) {
    return 'car';
  }
  if (/(matériel|materiel|équipement|equipement|sac à dos|duvet|kit lkdv)/.test(haystack)) {
    return 'gear';
  }
  return 'activity';
}

export function detectTransportSubMode(
  title?: string | null,
  subtitle?: string | null,
): TransportSubMode {
  const text = `${title ?? ''} ${subtitle ?? ''}`.toLowerCase();
  if (/(tgv|train|rail|ter\b|intercités|eurostar|sncf|ouigo)/.test(text)) {
    return 'train';
  }
  if (/(ferry|bateau|traversée|port|maritime|corsica|navire)/.test(text)) {
    return 'ferry';
  }
  if (/(bus|car\b|navette|shuttle|flixbus|blablacar)/.test(text)) {
    return 'bus';
  }
  return 'plane';
}

export function transportSubModeLabel(mode: TransportSubMode): string {
  switch (mode) {
    case 'train':
      return 'Rail / Train';
    case 'ferry':
      return 'Ferry / Maritime';
    case 'bus':
      return 'Navette / Car';
    case 'plane':
    default:
      return 'Vol aérien';
  }
}

export function isRefugeStay(title?: string | null, subtitle?: string | null): boolean {
  const text = `${title ?? ''} ${subtitle ?? ''}`.toLowerCase();
  return /(refuge|gîte|gite|cabane|bergerie|bivouac gardé|chalet d'alpage)/.test(text);
}

function makePlaceCode(place: string): string {
  const cleaned = place.trim();
  const explicitCode = /\(([A-Z]{3})\)/.exec(cleaned) ?? /\b([A-Z]{3})\b/.exec(cleaned);
  if (explicitCode) return explicitCode[1];

  const ascii = cleaned
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z\s]/g, ' ')
    .trim();
  const words = ascii.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'LKD';
  if (words[0].length >= 3) {
    return words[0].slice(0, 3).toUpperCase();
  }
  return words.join('').slice(0, 3).toUpperCase().padEnd(3, 'X');
}

export interface ParsedFlightRoute {
  fromCity: string;
  toCity: string;
  fromCode: string;
  toCode: string;
  mode: TransportSubMode;
  modeLabel: string;
}

export function parseFlightRoute(input: {
  title: string;
  subtitle?: string | null;
  origin?: string | null;
  destination?: string | null;
}): ParsedFlightRoute {
  const mode = detectTransportSubMode(input.title, input.subtitle);
  const arrowMatch = /([^→—-]+?)\s*(?:→|->|—)\s*(.+)$/.exec(input.title);

  let rawFrom = input.origin?.trim() || '';
  let rawTo = input.destination?.trim() || '';

  if (arrowMatch) {
    const cleanedLeft = arrowMatch[1]
      .replace(/^(vol|train|tgv|ferry|navette|bus|trajet|aller[- ]retour|a\/r)\s+/i, '')
      .trim();
    const cleanedRight = arrowMatch[2]
      .replace(/\s*\([^)]*\)\s*$/, '')
      .trim();
    if (cleanedLeft) rawFrom = cleanedLeft;
    if (cleanedRight) rawTo = cleanedRight;
  }

  const fromCity = rawFrom || 'Départ';
  const toCity = rawTo || input.destination?.trim() || 'Destination';

  return {
    fromCity,
    toCity,
    fromCode: makePlaceCode(fromCity),
    toCode: makePlaceCode(toCity),
    mode,
    modeLabel: transportSubModeLabel(mode),
  };
}

export function formatShortFrenchDate(iso?: string | null): string | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!match) return iso.trim() || null;
  const timestamp = Date.parse(`${match[1]}-${match[2]}-${match[3]}T12:00:00Z`);
  if (!Number.isFinite(timestamp)) return iso.trim();
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(timestamp);
}

export interface ParsedStayWindow {
  checkInLabel: string;
  checkOutLabel: string;
  nights: number | null;
}

export function parseStayWindow(input: {
  date?: string | null;
  tripDates?: string | null;
  durationDays?: number | null;
}): ParsedStayWindow {
  const datesStr = input.tripDates?.trim() ?? '';
  const rangeMatch = /(\d{4}-\d{2}-\d{2})\s*(?:→|->|—|au)\s*(\d{4}-\d{2}-\d{2})/.exec(datesStr);

  if (rangeMatch) {
    const startTs = Date.parse(`${rangeMatch[1]}T12:00:00Z`);
    const endTs = Date.parse(`${rangeMatch[2]}T12:00:00Z`);
    const diffNights =
      Number.isFinite(startTs) && Number.isFinite(endTs) && endTs > startTs
        ? Math.max(1, Math.round((endTs - startTs) / 86_400_000))
        : null;
    return {
      checkInLabel: formatShortFrenchDate(rangeMatch[1]) ?? rangeMatch[1],
      checkOutLabel: formatShortFrenchDate(rangeMatch[2]) ?? rangeMatch[2],
      nights: diffNights,
    };
  }

  const checkIn = formatShortFrenchDate(input.date) ?? 'Selon itinéraire';
  const nights =
    typeof input.durationDays === 'number' && input.durationDays > 1
      ? Math.max(1, input.durationDays - 1)
      : 1;

  if (input.date && /^\d{4}-\d{2}-\d{2}/.test(input.date.trim())) {
    const startTs = Date.parse(`${input.date.trim().slice(0, 10)}T12:00:00Z`);
    if (Number.isFinite(startTs)) {
      const outIso = new Date(startTs + nights * 86_400_000).toISOString().slice(0, 10);
      return {
        checkInLabel: checkIn,
        checkOutLabel: formatShortFrenchDate(outIso) ?? outIso,
        nights,
      };
    }
  }

  return {
    checkInLabel: checkIn,
    checkOutLabel: nights === 1 ? 'Lendemain' : `+${nights} nuits`,
    nights,
  };
}

/** Deterministic bar widths for pure-SVG Wallet barcode motif (no external assets). */
export function buildBarcodeBars(seed: string, count = 28): { x: number; w: number }[] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars: { x: number; w: number }[] = [];
  let cursor = 0;
  for (let i = 0; i < count; i += 1) {
    hash = Math.imul(hash ^ (i + 17), 16777619);
    const width = (Math.abs(hash) % 3) + 1;
    const gap = (Math.abs(hash >>> 3) % 2) + 1.5;
    bars.push({ x: cursor, w: width });
    cursor += width + gap;
  }
  return bars;
}
