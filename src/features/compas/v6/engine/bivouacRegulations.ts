/**
 * Chantier 3A — Moteur Réglementaire Bivouac & Parcs Nationaux (0 €, déterministe, offline-safe).
 *
 * Vérifie automatiquement les règles légales de bivouac et de feu pour :
 * - Parcs Nationaux & Réserves françaises (Calanques, Écrins, Vanoise, Mercantour, Pyrénées, Corse PNRC/GR20, Vercors)
 * - Droits coutumiers nordiques & écossais (Jokamiehenoikeus FI, Allemansrätten SE, Allemannsretten NO, Right to Roam Écosse)
 * - Zones alpines & volcaniques strictes (Parc National Suisse, Dolomites, Islande)
 */

export type BivouacLegalStatus = 'allowed' | 'regulated' | 'prohibited';

export interface BivouacRegulationVerdict {
  zoneName: string;
  status: BivouacLegalStatus;
  allowedHours: string | null;
  fireAllowed: boolean;
  /** Vrai si le bivouac libre est interdit et impose refuge, camping ou gîte */
  forcesShelter: boolean;
  legalBadge: string;
  summary: string;
}

interface ParkZoneRule {
  id: string;
  zoneName: string;
  /** Bounding box approximative [minLat, maxLat, minLon, maxLon] */
  bbox: readonly [number, number, number, number];
  /** Motifs textuels pour matching nominal même si le centre géocodé déborde légèrement */
  pattern: RegExp;
  status: BivouacLegalStatus;
  allowedHours: string | null;
  fireAllowed: boolean;
  forcesShelter: boolean;
  legalBadge: string;
  summary: string;
}

const PROTECTED_ZONES: readonly ParkZoneRule[] = [
  {
    id: 'calanques',
    zoneName: 'Parc national des Calanques',
    bbox: [43.16, 43.26, 5.32, 5.62],
    pattern: /\bcalanques?\b|\bcassis\b|\bmorgiou\b|\bsormiou\b/i,
    status: 'prohibited',
    allowedHours: null,
    fireAllowed: false,
    forcesShelter: true,
    legalBadge: 'Bivouac interdit · Parc national',
    summary:
      'Parc national des Calanques : bivouac, camping et tout feu strictement interdits toute l’année (amende jusqu’à 1 500 €). Prévoir un hébergement en ville ou camping extérieur.',
  },
  {
    id: 'swiss-national-park',
    zoneName: 'Parc National Suisse (Engadine)',
    bbox: [46.58, 46.76, 10.05, 10.35],
    pattern: /\bparc\s+national\s+suisse\b|\bzernez\b|\bengadine\b/i,
    status: 'prohibited',
    allowedHours: null,
    fireAllowed: false,
    forcesShelter: true,
    legalBadge: 'Bivouac interdit · Réserve intégrale',
    summary:
      'Parc National Suisse : bivouac, sortie de sentier et feux strictement interdits. Nuit obligatoire en refuge/hôtel hors zone centrale.',
  },
  {
    id: 'corse-pnrc-gr20',
    zoneName: 'Parc naturel régional de Corse (GR20)',
    bbox: [41.65, 42.58, 8.65, 9.48],
    pattern: /\bgr\s*20\b|\bcorse\b|\bcorsica\b|\bbavella\b|\bcalenzana\b|\bconca\b/i,
    status: 'regulated',
    allowedHours: '19h–8h (aires dédiées uniquement)',
    fireAllowed: false,
    forcesShelter: false,
    legalBadge: 'Bivouac en aires PNRC obligatoires',
    summary:
      'Corse / GR20 (PNRC) : bivouac sauvage interdit en dehors des aires aménagées autour des refuges PNRC (réservation obligatoire en saison). Feu strictement interdit.',
  },
  {
    id: 'ecrins',
    zoneName: 'Parc national des Écrins',
    bbox: [44.65, 45.12, 5.95, 6.62],
    pattern: /\b[eé]crins?\b|\bla\s+b[eé]rarde\b|\bp[eé]lvoux\b|\bvalgaudemar\b/i,
    status: 'regulated',
    allowedHours: '19h–9h',
    fireAllowed: false,
    forcesShelter: false,
    legalBadge: 'Bivouac réglementé · 19h–9h',
    summary:
      'Parc national des Écrins : bivouac en petite tente toléré de 19h à 9h à plus d’1h de marche des limites du cœur et des accès motorisés. Feu et chiens interdits.',
  },
  {
    id: 'vanoise',
    zoneName: 'Parc national de la Vanoise',
    bbox: [45.22, 45.55, 6.58, 7.12],
    pattern: /\bvanoise\b|\bpralognan\b|\bbonneval\b|\btermignon\b/i,
    status: 'regulated',
    allowedHours: 'Aires à proximité des refuges (1er juin – 30 sept.)',
    fireAllowed: false,
    forcesShelter: false,
    legalBadge: 'Bivouac encadré · Aires refuges',
    summary:
      'Parc national de la Vanoise : bivouac autorisé uniquement sur les aires dédiées à proximité immédiate des refuges gardés du 1er juin au 30 septembre (réservation conseillée).',
  },
  {
    id: 'mercantour',
    zoneName: 'Parc national du Mercantour',
    bbox: [43.95, 44.42, 6.65, 7.55],
    pattern: /\bmercantour\b|\bmerveilles\b|\bbor[eé]on\b|\ballos\b/i,
    status: 'regulated',
    allowedHours: '19h–9h',
    fireAllowed: false,
    forcesShelter: false,
    legalBadge: 'Bivouac réglementé · 19h–9h',
    summary:
      'Parc national du Mercantour : bivouac toléré de 19h à 9h à plus d’1h de marche des limites du parc ou d’une route. Interdit près des gravures (Vallée des Merveilles) et feu interdit.',
  },
  {
    id: 'pyrenees',
    zoneName: 'Parc national des Pyrénées',
    bbox: [42.65, 43.05, -0.7, 0.35],
    pattern: /\bpyr[eé]n[eé]es?\b|\bgavarnie\b|\bcauterets\b|\bn[eé]ouvielle\b|\bgr\s*10\b/i,
    status: 'regulated',
    allowedHours: '19h–9h',
    fireAllowed: false,
    forcesShelter: false,
    legalBadge: 'Bivouac réglementé · 19h–9h',
    summary:
      'Parc national des Pyrénées : bivouac autorisé de 19h à 9h à plus d’1h de marche de tout accès motorisé (aire dédiée au Néouvielle). Feu strictement interdit.',
  },
  {
    id: 'vercors',
    zoneName: 'Réserve naturelle des Hauts Plateaux du Vercors',
    bbox: [44.72, 45.12, 5.35, 5.65],
    pattern: /\bvercors\b|\bgrand\s+veymont\b|\bhauts[\s-]+plateaux\b/i,
    status: 'regulated',
    allowedHours: '17h–9h',
    fireAllowed: false,
    forcesShelter: false,
    legalBadge: 'Bivouac toléré · 17h–9h',
    summary:
      'Réserve des Hauts Plateaux du Vercors : bivouac autorisé de 17h à 9h sans feu (réchaud autorisé avec prudence). Chiens interdits sur la réserve naturelle.',
  },
];

function inBbox(lat: number, lon: number, bbox: readonly [number, number, number, number]): boolean {
  return lat >= bbox[0] && lat <= bbox[1] && lon >= bbox[2] && lon <= bbox[3];
}

/**
 * Évalue la réglementation légale du bivouac pour une étape/destination.
 */
export function evaluateBivouacRegulation(params: {
  lat: number | null;
  lon: number | null;
  countryCode?: string | null;
  destination?: string | null;
}): BivouacRegulationVerdict {
  const { lat, lon } = params;
  const cc = (params.countryCode ?? '').toUpperCase();
  const dest = (params.destination ?? '').trim();

  // 1. Vérifier d'abord les Parcs Nationaux & Réserves strictes (nom ou bbox)
  for (const zone of PROTECTED_ZONES) {
    const matchesName = dest.length > 0 && zone.pattern.test(dest);
    const matchesGeo =
      typeof lat === 'number' &&
      typeof lon === 'number' &&
      Number.isFinite(lat) &&
      Number.isFinite(lon) &&
      inBbox(lat, lon, zone.bbox);
    if (matchesName || matchesGeo) {
      return {
        zoneName: zone.zoneName,
        status: zone.status,
        allowedHours: zone.allowedHours,
        fireAllowed: zone.fireAllowed,
        forcesShelter: zone.forcesShelter,
        legalBadge: zone.legalBadge,
        summary: zone.summary,
      };
    }
  }

  // 2. Droits coutumiers nordiques & écossais
  if (cc === 'FI' || /\blaponie\b|\blapland\b|\brovaniemi\b|\binari\b|\bfinlande\b/i.test(dest)) {
    return {
      zoneName: 'Finlande · Jokamiehenoikeus',
      status: 'allowed',
      allowedHours: 'Libre (1–2 nuits, hors zones protégées strictes)',
      fireAllowed: false,
      forcesShelter: false,
      legalBadge: 'Jokamiehenoikeus · Bivouac libre',
      summary:
        'Finlande (Jokamiehenoikeus) : bivouac libre autorisé en nature loin des habitations. Dans les parcs nationaux (Urho Kekkonen, Oulanka), privilégier les aires « laavu » et cabanes ouvertes pour les feux.',
    };
  }

  if (cc === 'SE' || /\bkungsleden\b|\babisko\b|\bsu[eè]de\b/i.test(dest)) {
    return {
      zoneName: 'Suède · Allemansrätten',
      status: 'allowed',
      allowedHours: 'Libre (1–2 nuits)',
      fireAllowed: false,
      forcesShelter: false,
      legalBadge: 'Allemansrätten · Bivouac libre',
      summary:
        'Suède (Allemansrätten) : bivouac libre autorisé 1 à 2 nuits à distance des maisons (aires dédiées dans le parc d’Abisko). Respect strict du principe « ne dérange pas, ne détruis pas ».',
    };
  }

  if (cc === 'NO' || /\blofoten\b|\bnorv[eè]ge\b|\btroms[oø]\b/i.test(dest)) {
    return {
      zoneName: 'Norvège · Allemannsretten',
      status: 'allowed',
      allowedHours: 'Libre (> 150 m des habitations)',
      fireAllowed: false,
      forcesShelter: false,
      legalBadge: 'Allemannsretten · > 150 m',
      summary:
        'Norvège (Allemannsretten) : bivouac libre autorisé en terrain non cultivé à plus de 150 m de toute habitation. Feu de camp interdit en forêt/lande du 15 avril au 15 septembre.',
    };
  }

  if (
    (cc === 'GB' && typeof lat === 'number' && lat >= 55.2) ||
    /\b[eé]cosse\b|\bscotland\b|\bhighlands\b|\bskye\b/i.test(dest)
  ) {
    return {
      zoneName: 'Écosse · Right to Roam',
      status: 'allowed',
      allowedHours: 'Libre (Scottish Outdoor Access Code)',
      fireAllowed: false,
      forcesShelter: false,
      legalBadge: 'Right to Roam · Bivouac léger',
      summary:
        'Écosse (Scottish Outdoor Access Code) : bivouac léger en petite tente autorisé hors zones saisonnières à permis (Loch Lomond mars–septembre). Réchaud uniquement, zéro trace.',
    };
  }

  if (cc === 'IS' || /\bislande\b|\biceland\b|\blaugavegur\b|\blandmannalaugar\b/i.test(dest)) {
    return {
      zoneName: 'Islande · Réglementation Hautes Terres',
      status: 'regulated',
      allowedHours: 'Campings / refuges obligatoires sur axes majeurs',
      fireAllowed: false,
      forcesShelter: false,
      legalBadge: 'Islande · Campings obligatoires',
      summary:
        'Islande : bivouac motorisé interdit hors campings. En randonnée (Laugavegur / parcs nationaux), camper impérativement sur les aires de refuges FÍ/Útivist pour protéger la mousse fragile.',
    };
  }

  if (cc === 'IT' || /\bdolomites\b|\bval\s+d['’]aoste\b/i.test(dest)) {
    return {
      zoneName: 'Italie · Bivouac d’altitude',
      status: 'regulated',
      allowedHours: 'Coucher → lever du soleil',
      fireAllowed: false,
      forcesShelter: false,
      legalBadge: 'Bivouac toléré · Coucher–lever',
      summary:
        'Italie / Dolomites : camping sauvage interdit ; bivouac d’altitude (monté au coucher du soleil, démonté à l’aube) toléré hors réserves naturelles strictes.',
    };
  }

  if (cc === 'FR') {
    return {
      zoneName: 'France · Régime général montagne',
      status: 'regulated',
      allowedHours: '19h–9h',
      fireAllowed: false,
      forcesShelter: false,
      legalBadge: 'Bivouac 19h–9h · Hors interdictions locales',
      summary:
        'France : bivouac toléré du coucher au lever du soleil (19h–9h) à plus d’1h des routes et hors sites classés, réserves naturelles et arrêtés municipaux. Vérifier le risque incendie en été.',
    };
  }

  return {
    zoneName: dest || 'Réglementation locale bivouac',
    status: 'regulated',
    allowedHours: 'Coucher → lever du soleil (selon parc local)',
    fireAllowed: false,
    forcesShelter: false,
    legalBadge: 'Vérifier règles parc local',
    summary:
      'Bivouac soumis aux arrêtés locaux et aux règles des parcs protégés : privilégier les aires dédiées, zéro trace et pas de feu ouvert.',
  };
}
