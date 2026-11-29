import type { CompasActivity } from '../../engine/compasModel';
import type {
  FusionGearResolutionStatus,
  FusionKitItem,
  FusionShopCandidate,
  FusionUserGearItem,
  SocialGearListing,
  UserFusionContext,
} from '../types';

export interface GearRequirement {
  name: string;
  category: string;
  keywords: string[];
  priority: 'essentiel' | 'recommande' | 'confort';
  defaultWeightG: number | null;
}

export interface KitClimateOptions {
  minTempC?: number | null;
  maxAltitudeM?: number | null;
  needsPlugAdapter?: boolean;
  isTropical?: boolean;
}

const WORN_CONDITIONS = new Set([
  'use',
  'usé',
  'usee',
  'usée',
  'abime',
  'abîmé',
  'fatigue',
  'fatigué',
  'mauvais',
  'a_remplacer',
  'à remplacer',
  'hs',
  'worn',
  'poor',
  'damaged',
]);

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesKeywords(haystack: string, keywords: string[]): boolean {
  const norm = normalize(haystack);
  return keywords.some((kw) => {
    const nkw = normalize(kw);
    return nkw.length >= 3 && norm.includes(nkw);
  });
}

function isConditionWorn(condition: string | null): boolean {
  if (!condition) return false;
  const n = normalize(condition);
  if (WORN_CONDITIONS.has(n)) return true;
  return /\b(use|usee|abime|fatigue|remplacer|hs|casse|dechir|worn|poor|damaged)\b/.test(n);
}

function isDatePastOrSoon(isoDate: string | null, refDateIso: string): boolean {
  if (!isoDate) return false;
  const target = Date.parse(isoDate);
  const ref = Date.parse(`${refDateIso}T12:00:00Z`);
  if (!Number.isFinite(target) || !Number.isFinite(ref)) return false;
  return target <= ref;
}

function formatSocialOfferShort(offer: SocialGearListing): string {
  const rel =
    offer.relation === 'club' && offer.clubName
      ? `club ${offer.clubName}`
      : offer.relation === 'abonne'
        ? 'abonné'
        : 'abonnement';
  if (offer.listingMode === 'pret') {
    return `${offer.ownerName} (${rel}) en propose en prêt gratuit`;
  }
  if (offer.listingMode === 'location') {
    const price = offer.priceEur != null ? ` à ${Math.round(offer.priceEur)} €/j` : '';
    return `${offer.ownerName} (${rel}) en loue${price}`;
  }
  const price = offer.priceEur != null ? ` à ${Math.round(offer.priceEur)} €` : '';
  return `${offer.ownerName} (${rel}) en vend${price}`;
}

/** Liste socle de besoins matériel adaptés à l'activité, aux nuits, au climat, à l'altitude et au pays. */
export function buildRequirementsForTrip(input: {
  activity: CompasActivity;
  nights: 'bivouac' | 'refuge' | 'hebergement' | 'mixte';
  durationDays: number;
  profile: 'touriste' | 'polyvalent' | 'aventurier';
  climate?: KitClimateOptions;
}): GearRequirement[] {
  const climate = input.climate ?? {};
  const isCity = input.activity === 'citytrip' || input.activity === 'cultural';
  const isOutdoorWalk =
    input.activity === 'hiking' ||
    input.activity === 'trekking' ||
    input.activity === 'bivouac' ||
    input.activity === 'trail' ||
    input.activity === 'mountaineering' ||
    input.activity === 'ski';

  const reqs: GearRequirement[] = [
    {
      name: isCity ? 'Sac journée / bagage cabine' : 'Sac à dos adapté',
      category: 'Portage',
      keywords: ['sac a dos', 'sac', 'backpack', 'bagage', 'valise'],
      priority: 'essentiel',
      defaultWeightG: isCity ? 750 : 1100,
    },
    {
      name: 'Gourde ou poche à eau',
      category: 'Hydratation',
      keywords: ['gourde', 'flasque', 'poche a eau', 'hydratation', 'bouteille'],
      priority: 'essentiel',
      defaultWeightG: 180,
    },
    {
      name: 'Trousse de premiers secours',
      category: 'Sécurité',
      keywords: ['secours', 'pharmacie', 'first aid', 'pansement'],
      priority: 'essentiel',
      defaultWeightG: 220,
    },
    {
      name: 'Veste imperméable / coupe-vent',
      category: 'Vêtements',
      keywords: ['veste', 'gore-tex', 'impermeable', 'coupe-vent', 'hardshell', 'k-way'],
      priority: 'essentiel',
      defaultWeightG: 340,
    },
    {
      name: 'Batterie externe',
      category: 'Électronique',
      keywords: ['batterie', 'powerbank', 'chargeur'],
      priority: 'recommande',
      defaultWeightG: 210,
    },
  ];

  if (climate.needsPlugAdapter) {
    reqs.push({
      name: 'Adaptateur de prise électrique',
      category: 'Électronique',
      keywords: ['adaptateur', 'prise', 'adapter'],
      priority: 'essentiel',
      defaultWeightG: 110,
    });
  }

  if (isOutdoorWalk) {
    reqs.push(
      {
        name: 'Chaussures de randonnée',
        category: 'Chaussures',
        keywords: ['chaussure', 'trail', 'rando', 'boots'],
        priority: 'essentiel',
        defaultWeightG: 900,
      },
      {
        name: 'Bâtons de marche',
        category: 'Progression',
        keywords: ['baton', 'batons', 'pole', 'poles'],
        priority: 'recommande',
        defaultWeightG: 440,
      },
      {
        name: 'Lampe frontale',
        category: 'Éclairage',
        keywords: ['frontale', 'lampe', 'headlamp'],
        priority: 'essentiel',
        defaultWeightG: 85,
      }
    );
  }

  const isColdOrHigh =
    (climate.minTempC != null && climate.minTempC <= 5) ||
    (climate.maxAltitudeM != null && climate.maxAltitudeM >= 2500) ||
    input.activity === 'ski' ||
    input.activity === 'mountaineering';

  if (isColdOrHigh) {
    reqs.push(
      {
        name: 'Doudoune chaude isolante',
        category: 'Vêtements',
        keywords: ['doudoune', 'down', 'polaire', 'isolant'],
        priority: 'essentiel',
        defaultWeightG: 420,
      },
      {
        name: 'Gants chauds & bonnet',
        category: 'Vêtements',
        keywords: ['gants', 'bonnet', 'gloves', 'beanie'],
        priority: 'essentiel',
        defaultWeightG: 160,
      }
    );
  }

  const isNonBivouacMode = ['citytrip', 'cultural', 'beach', 'roadtrip', 'vanlife'].includes(input.activity);
  if (input.durationDays >= 7) {
    reqs.push(
      {
        name: 'Trousse de toilette & linge léger',
        category: 'Hygiène',
        keywords: ['toilette', 'serviette', 'savon', 'hygiene'],
        priority: 'essentiel',
        defaultWeightG: 420,
      },
      {
        name: 'Vêtements de rechange multi-couches',
        category: 'Vêtements',
        keywords: ['vetement', 'tshirt', 'pantalon', 'merinos', 'change'],
        priority: 'essentiel',
        defaultWeightG: 1100,
      },
      {
        name: 'Pochette documents & carte d’assurance',
        category: 'Documents',
        keywords: ['passeport', 'documents', 'assurance', 'ceam'],
        priority: 'essentiel',
        defaultWeightG: 120,
      }
    );
  }

  if ((input.nights === 'bivouac' || input.nights === 'mixte') && !isNonBivouacMode) {
    reqs.push(
      {
        name: 'Tente ou abri bivouac',
        category: 'Couchage',
        keywords: ['tente', 'tarp', 'abri', 'bivouac'],
        priority: 'essentiel',
        defaultWeightG: 1650,
      },
      {
        name: 'Sac de couchage',
        category: 'Couchage',
        keywords: ['duvet', 'sac de couchage', 'sleeping'],
        priority: 'essentiel',
        defaultWeightG: 950,
      },
      {
        name: 'Matelas isolant',
        category: 'Couchage',
        keywords: ['matelas', 'pad', 'thermarest'],
        priority: 'essentiel',
        defaultWeightG: 480,
      },
      {
        name: 'Réchaud & popote',
        category: 'Cuisine',
        keywords: ['rechaud', 'popote', 'stove', 'bruleur'],
        priority: 'recommande',
        defaultWeightG: 320,
      }
    );
  } else if (input.nights === 'refuge') {
    reqs.push({
      name: 'Drap de sac (sac à viande)',
      category: 'Couchage',
      keywords: ['drap de sac', 'sac a viande', 'liner'],
      priority: 'essentiel',
      defaultWeightG: 180,
    });
  }

  if (input.activity === 'cycling') {
    reqs.push(
      {
        name: 'Casque vélo',
        category: 'Sécurité',
        keywords: ['casque', 'helmet'],
        priority: 'essentiel',
        defaultWeightG: 280,
      },
      {
        name: 'Kit réparation crevaison',
        category: 'Vélo',
        keywords: ['reparation', 'crevaison', 'pompe', 'chambre a air', 'demonte-pneu'],
        priority: 'essentiel',
        defaultWeightG: 300,
      }
    );
  }

  if (input.activity === 'beach' || input.activity === 'water' || climate.isTropical) {
    reqs.push({
      name: 'Protection solaire SPF50 & lunettes',
      category: 'Protection',
      keywords: ['lunettes', 'solaire', 'creme'],
      priority: 'essentiel',
      defaultWeightG: 150,
    });
  }

  if (climate.isTropical) {
    reqs.push({
      name: 'Répulsif anti-moustiques tropical',
      category: 'Protection',
      keywords: ['moustique', 'repulsif', 'deet', 'icaridine'],
      priority: 'essentiel',
      defaultWeightG: 120,
    });
  }

  if (isCity) {
    reqs.push({
      name: 'Chaussures confortables de marche',
      category: 'Chaussures',
      keywords: ['chaussure', 'basket', 'sneaker', 'marche'],
      priority: 'essentiel',
      defaultWeightG: 650,
    });
  }

  return reqs;
}

/**
 * Moteur de Fusion Matériel & Réseau Social :
 * Croise les besoins du voyage (activité + climat + altitude + pays) avec :
 *  1) L'inventaire personnel (`product_ownership`) + détection usure / entretien / péremption / prêté
 *  2) Le réseau social (`user_follows` + `club_members`) pour prêt / location / vente
 *  3) Le catalogue boutique LKDV (`shop_products`)
 */
export function buildFusionKit(input: {
  activity: CompasActivity;
  nights: 'bivouac' | 'refuge' | 'hebergement' | 'mixte';
  durationDays: number;
  startDate: string;
  fusion: UserFusionContext;
  climate?: KitClimateOptions;
}): FusionKitItem[] {
  const reqs = buildRequirementsForTrip({
    activity: input.activity,
    nights: input.nights,
    durationDays: input.durationDays,
    profile: input.fusion.inferredProfile,
    climate: input.climate,
  });

  const modeRank: Record<SocialGearListing['listingMode'], number> = {
    pret: 0,
    location: 1,
    vente: 2,
  };

  return reqs.map((req, idx) => {
    const ownedMatches = input.fusion.inventory.filter((it) =>
      matchesKeywords(`${it.name} ${it.category ?? ''} ${it.brand ?? ''}`, req.keywords)
    );
    const owned: FusionUserGearItem | null =
      ownedMatches.find(
        (it) =>
          !it.isLent &&
          it.status !== 'en_pret' &&
          it.status !== 'en_location' &&
          !isConditionWorn(it.condition) &&
          !isDatePastOrSoon(it.expiryDate, input.startDate) &&
          !isDatePastOrSoon(it.maintenanceDueAt, input.startDate)
      ) ??
      ownedMatches[0] ??
      null;

    let status: FusionGearResolutionStatus = 'missing';
    let alertMessage: string | null = null;

    if (owned) {
      if (owned.isLent || owned.status === 'en_pret' || owned.status === 'en_location') {
        status = 'owned_lent_out';
        alertMessage = `Ton « ${owned.name} » est actuellement prêté ou en location.`;
      } else if (isDatePastOrSoon(owned.expiryDate, input.startDate)) {
        status = 'owned_expired';
        alertMessage = `Ton « ${owned.name} » arrive à péremption (${owned.expiryDate?.slice(0, 10)}).`;
      } else if (isConditionWorn(owned.condition)) {
        status = 'owned_worn';
        alertMessage = `Ton « ${owned.name} » est marqué « ${owned.condition} » (trop usé pour ce départ).`;
      } else if (isDatePastOrSoon(owned.maintenanceDueAt, input.startDate)) {
        status = 'owned_maintenance';
        alertMessage = `Entretien à prévoir sur « ${owned.name} » avant le départ.`;
      } else {
        status = 'owned_ok';
      }
    }

    const needsAlternative = status !== 'owned_ok';

    const socialOffers: SocialGearListing[] = needsAlternative
      ? input.fusion.socialListings
          .filter((s) => matchesKeywords(`${s.itemName} ${s.category ?? ''} ${s.brand ?? ''}`, req.keywords))
          .sort((a, b) => modeRank[a.listingMode] - modeRank[b.listingMode])
          .slice(0, 3)
      : [];

    const shopOffer: FusionShopCandidate | null = needsAlternative
      ? (input.fusion.shopCatalog.find((p) =>
          matchesKeywords(`${p.name} ${p.category ?? ''} ${p.brand ?? ''}`, req.keywords)
        ) ?? null)
      : null;

    let explicitRecommendation: string | null = null;
    if (needsAlternative) {
      const lead = alertMessage ?? `Absent de ton inventaire (${req.name}).`;
      if (socialOffers.length > 0) {
        explicitRecommendation = `${lead} Bonne nouvelle : ${formatSocialOfferShort(socialOffers[0])}.`;
      } else if (shopOffer) {
        const priceLabel =
          shopOffer.mode === 'location' && shopOffer.pricePerDay
            ? `en location à ${Math.round(shopOffer.pricePerDay)} €/j`
            : shopOffer.priceEur
              ? `à ${Math.round(shopOffer.priceEur)} €`
              : 'disponible';
        explicitRecommendation = `${lead} Disponible dans la boutique LKDV : ${shopOffer.name} (${priceLabel}).`;
      } else {
        explicitRecommendation = lead;
      }
    }

    return {
      id: `kit-${idx + 1}-${normalize(req.name).replace(/\s+/g, '-')}`,
      name: req.name,
      category: req.category,
      priority: req.priority,
      weightG: owned?.weightG ?? socialOffers[0]?.weightG ?? shopOffer?.weightG ?? req.defaultWeightG,
      quantity: 1,
      packed: false,
      status,
      ownedItemName: owned?.name ?? null,
      ownedCondition: owned?.condition ?? null,
      alertMessage,
      socialOffers,
      shopOffer,
      explicitRecommendation,
    };
  });
}
