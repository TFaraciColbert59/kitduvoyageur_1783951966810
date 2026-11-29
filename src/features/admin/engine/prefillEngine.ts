import type {
  AdminCountry,
  AdminGuide,
  AdminKit,
  AdminKitItem,
  AdminShopProduct,
} from '@/features/admin/types';

export const COUNTRY_NAMES_FR: Record<string, string> = {
  AR: 'Argentine',
  AT: 'Autriche',
  AU: 'Australie',
  BO: 'Bolivie',
  CA: 'Canada',
  CH: 'Suisse',
  CL: 'Chili',
  CO: 'Colombie',
  CR: 'Costa Rica',
  DE: 'Allemagne',
  EC: 'Équateur',
  ES: 'Espagne',
  FI: 'Finlande',
  FR: 'France',
  GB: 'Royaume-Uni',
  GR: 'Grèce',
  HR: 'Croatie',
  ID: 'Indonésie',
  IE: 'Irlande',
  IN: 'Inde',
  IS: 'Islande',
  IT: 'Italie',
  JP: 'Japon',
  KE: 'Kenya',
  KG: 'Kirghizistan',
  LK: 'Sri Lanka',
  MA: 'Maroc',
  MG: 'Madagascar',
  MN: 'Mongolie',
  MX: 'Mexique',
  NAM: 'Namibie',
  NO: 'Norvège',
  NP: 'Népal',
  NZ: 'Nouvelle-Zélande',
  PE: 'Pérou',
  PT: 'Portugal',
  RE: 'La Réunion',
  SE: 'Suède',
  TH: 'Thaïlande',
  TZ: 'Tanzanie',
  US: 'États-Unis',
  VN: 'Vietnam',
  ZA: 'Afrique du Sud',
};

let frRegionNames: Intl.DisplayNames | null = null;
try {
  frRegionNames = new Intl.DisplayNames(['fr'], { type: 'region' });
} catch {
  frRegionNames = null;
}

export function resolveCountryDisplayName(country: Pick<AdminCountry, 'country_iso_a2' | 'slug' | 'editorial'>): string {
  const iso = (country.country_iso_a2 || '').toUpperCase();
  if (COUNTRY_NAMES_FR[iso]) return COUNTRY_NAMES_FR[iso];
  if (iso.length === 2 && frRegionNames) {
    try {
      const localized = frRegionNames.of(iso);
      if (localized && localized.toUpperCase() !== iso) return localized;
    } catch {
      // ignore invalid ISO code
    }
  }
  const edName = country.editorial && typeof country.editorial.nom_fr === 'string' ? country.editorial.nom_fr : null;
  if (edName) return edName;
  if (country.slug && country.slug.length > 2) {
    return country.slug
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  return iso || country.slug.toUpperCase();
}

export function slugifyAdmin(input: string): string {
  return input
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function buildSkuFromBrandModel(brand?: string | null, modelOrName?: string | null): string {
  const cleanBrand = slugifyAdmin(brand || 'KDV')
    .replace(/-/g, '')
    .slice(0, 3)
    .toUpperCase();
  const tokens = slugifyAdmin(modelOrName || 'ITEM')
    .split('-')
    .filter(Boolean);
  const code = tokens
    .slice(0, 2)
    .map((t) => t.slice(0, 3).toUpperCase())
    .join('');
  return `${cleanBrand || 'KDV'}-${code || 'PRD'}`;
}

export interface ProductPrefillResult {
  draft: Partial<AdminShopProduct>;
  marginEur: number;
  marginPct: number;
  priceHtEur: number;
}

/**
 * Calcule et préremplit automatiquement tous les champs dérivés d'un produit :
 * nom composé, slug, SKU, poids grammes, économie client, marge nette, HT,
 * compatibilité cabine, texte alternatif d'image, balises SEO et tags.
 */
export function prefillProductDerivedFields(
  input: Partial<AdminShopProduct>,
  options: { overwriteAutoFields?: boolean } = {},
): ProductPrefillResult {
  const brand = (input.brand ?? 'Le Kit du Voyageur').trim();
  const model = (input.model ?? '').trim();
  const rawName = (input.name ?? '').trim();
  const composedName =
    rawName || (brand && model ? `${brand} ${model}` : model || brand);

  const slug =
    options.overwriteAutoFields || !input.slug
      ? slugifyAdmin(composedName || 'nouveau-produit')
      : input.slug;

  const productId =
    options.overwriteAutoFields || !input.product_id
      ? buildSkuFromBrandModel(brand, model || composedName)
      : input.product_id;

  const priceEur = Math.max(0, Number(input.price_eur ?? 0));
  const originalPrice = Math.max(0, Number(input.original_price ?? 0));
  const costPrice = Math.max(0, Number(input.cost_price_eur ?? 0));
  const vatRate = Number(input.vat_rate ?? 20);
  const savings = originalPrice > priceEur ? Number((originalPrice - priceEur).toFixed(2)) : 0;

  const priceHtEur = vatRate > 0 ? Number((priceEur / (1 + vatRate / 100)).toFixed(2)) : priceEur;
  const marginEur = costPrice > 0 ? Number((priceHtEur - costPrice).toFixed(2)) : Number((priceHtEur * 0.42).toFixed(2));
  const marginPct = priceHtEur > 0 ? Math.round((marginEur / priceHtEur) * 100) : 0;

  const weightG = Math.max(0, Math.round(Number(input.weight_g ?? input.weight_grams ?? 0)));
  const categoryMain = input.category_main || input.category || 'Équipement du sac';
  const categorySub = input.category_sub || 'Général';

  // Déduction intelligente compatibilité cabine (< 2.2 kg hors grandes tentes d'expédition)
  const cabinCompatible =
    input.cabin_compatible ??
    (weightG > 0 && weightG <= 2200 && !/tente.*4\s*saisons|pulka|piolet/i.test(composedName));

  const imageAlt =
    options.overwriteAutoFields || !input.image_alt
      ? `${composedName}${categoryMain ? ` — ${categoryMain}` : ''}`
      : input.image_alt;

  const metaTitle =
    options.overwriteAutoFields || !input.meta_title
      ? `${composedName} | ${categoryMain} · Le Kit du Voyageur`.slice(0, 68)
      : input.meta_title;

  const weightLabel = weightG > 0 ? ` (${weightG} g)` : '';
  const metaDescription =
    options.overwriteAutoFields || !input.meta_description
      ? (
          input.description_why?.trim() ||
          `Découvrez ${composedName}${weightLabel} sélectionné par Le Kit du Voyageur dans la catégorie ${categoryMain}.`
        ).slice(0, 158)
      : input.meta_description;

  const existingTags = Array.isArray(input.tags) ? input.tags.filter(Boolean) : [];
  const autoTags = Array.from(
    new Set([
      ...existingTags,
      ...(brand ? [slugifyAdmin(brand)] : []),
      ...(categoryMain ? [slugifyAdmin(categoryMain)] : []),
      ...(weightG > 0 && weightG <= 800 ? ['ultralight'] : []),
      ...((input.climates_array ?? []).map((c) => slugifyAdmin(c))),
    ].filter(Boolean)),
  ).slice(0, 10);

  return {
    draft: {
      ...input,
      name: composedName,
      brand,
      slug,
      product_id: productId,
      category: categoryMain,
      category_main: categoryMain,
      category_sub: categorySub,
      price_eur: priceEur,
      original_price: originalPrice || null,
      cost_price_eur: costPrice || null,
      vat_rate: vatRate,
      savings,
      weight_g: weightG,
      weight_grams: weightG,
      cabin_compatible: cabinCompatible,
      image_alt: imageAlt,
      meta_title: metaTitle,
      meta_description: metaDescription,
      tags: autoTags,
    },
    marginEur,
    marginPct,
    priceHtEur,
  };
}

export interface SelectedKitProductInput {
  product: AdminShopProduct;
  quantite: number;
  essentiel?: boolean;
}

/**
 * Construit automatiquement un Kit complet (`kits` + `kit_items`) à partir
 * d'une sélection de produits réels du catalogue (`shop_products`) :
 * poids total en grammes, prix total en centimes (avec remise pack optionnelle),
 * nombre d'articles, saison, activité, image principale et tags consolidés.
 */
export function computeKitFromSelectedProducts(
  selections: SelectedKitProductInput[],
  currentKit: Partial<AdminKit> = {},
  bundleDiscountPct = 0,
): Partial<AdminKit> & { items: AdminKitItem[]; grossPriceCents: number } {
  const validSelections = selections.filter((s) => s.quantite > 0);

  const items: AdminKitItem[] = validSelections.map((sel, index) => {
    const p = sel.product;
    const unitCents = Math.round(Math.max(0, Number(p.price_eur || 0)) * 100);
    const isEssential =
      sel.essentiel ?? (p.essentiality ? /indispensable|recommand/i.test(p.essentiality) : true);
    return {
      nom: p.name,
      categorie: p.category_main || p.category || 'Équipement',
      poids_g: Math.max(0, Math.round(Number(p.weight_g || p.weight_grams || 0))),
      prix_cents: unitCents,
      quantite: sel.quantite,
      essentiel: isEssential,
      slug: p.slug,
      image: p.image || null,
      alt: p.image_alt || p.name,
      sort_order: index + 1,
    };
  });

  const poidsTotalG = items.reduce((acc, it) => acc + it.poids_g * it.quantite, 0);
  const grossPriceCents = items.reduce((acc, it) => acc + it.prix_cents * it.quantite, 0);
  const clampedDiscount = Math.min(50, Math.max(0, bundleDiscountPct));
  const prixCents = Math.round(grossPriceCents * (1 - clampedDiscount / 100));
  const nbArticles = items.reduce((acc, it) => acc + it.quantite, 0);

  // Déduction automatique saison & activité depuis les métadonnées produits
  const allClimates = validSelections.flatMap((s) => s.product.climates_array ?? []);
  const allTravelTypes = validSelections.flatMap((s) => s.product.travel_types_array ?? []);

  const inferredSaison =
    currentKit.saison ||
    (allClimates.some((c) => /hiver|froid|alpin|polaire/i.test(c))
      ? '4 Saisons / Hiver'
      : allClimates.some((c) => /tropical|chaud|aride/i.test(c))
        ? 'Printemps / Été'
        : '3 Saisons');

  const inferredActivite =
    currentKit.activite ||
    (allTravelTypes[0]
      ? allTravelTypes[0].charAt(0).toUpperCase() + allTravelTypes[0].slice(1)
      : poidsTotalG > 6500
        ? 'Expédition / Trek'
        : 'Randonnée');

  const inferredDifficulte =
    currentKit.difficulte ||
    (poidsTotalG > 8000 ? 'Expert' : poidsTotalG > 4200 ? 'Intermédiaire' : 'Débutant');

  const primaryVisual = items.find((i) => Boolean(i.image));
  const nom = currentKit.nom?.trim() || 'Nouveau Kit Aventure';
  const slug = currentKit.slug?.trim() || slugifyAdmin(nom);

  const mergedTags = Array.from(
    new Set([
      ...(currentKit.tags ?? []),
      ...(poidsTotalG > 0 && poidsTotalG <= 4000 ? ['Léger'] : []),
      ...(currentKit.destination ? [currentKit.destination] : []),
      ...items.slice(0, 3).map((i) => i.categorie),
    ].filter(Boolean)),
  ).slice(0, 8);

  return {
    ...currentKit,
    nom,
    slug,
    saison: inferredSaison,
    activite: inferredActivite,
    difficulte: inferredDifficulte,
    poids_total_g: poidsTotalG,
    prix_cents: prixCents,
    nb_articles: nbArticles,
    image: currentKit.image || primaryVisual?.image || null,
    alt: currentKit.alt || primaryVisual?.alt || nom,
    tags: mergedTags,
    items,
    grossPriceCents,
  };
}

/**
 * Préremplit un Kit complet depuis une Fiche Pays (`countries_content`) en sélectionnant
 * automatiquement les produits compatibles avec le climat et le terrain du pays.
 */
export function prefillKitFromCountry(
  country: AdminCountry,
  products: AdminShopProduct[],
): { kitDraft: Partial<AdminKit>; recommendedProductIds: string[] } {
  const countryName = resolveCountryDisplayName(country);
  const climatObj = country.climat ?? {};
  const bestPeriod =
    typeof climatObj.meilleure_periode_trek === 'string'
      ? climatObj.meilleure_periode_trek
      : typeof climatObj.climat_general === 'string'
        ? climatObj.climat_general
        : '3 Saisons';

  const climateText = JSON.stringify(climatObj).toLowerCase();
  const isCold = /froid|neige|alpin|glacier|himalaya|islande|norv/i.test(climateText + ' ' + countryName);
  const isWarm = /tropical|aride|chaud|mousson|desert|maroc/i.test(climateText + ' ' + countryName);

  // Sélectionne intelligemment 1 produit phare par grande famille d'équipement
  const activeProducts = products.filter((p) => p.is_active && p.stock > 0);
  const picked: AdminShopProduct[] = [];
  const seenCategories = new Set<string>();

  const scored = [...activeProducts].sort((a, b) => {
    const aClim = (a.climates_array ?? []).join(' ').toLowerCase();
    const bClim = (b.climates_array ?? []).join(' ').toLowerCase();
    const aMatch = (isCold && /froid|alpin|hiver/.test(aClim)) || (isWarm && /chaud|tropical|aride/.test(aClim)) ? 20 : 0;
    const bMatch = (isCold && /froid|alpin|hiver/.test(bClim)) || (isWarm && /chaud|tropical|aride/.test(bClim)) ? 20 : 0;
    return (b.score_kdv ?? 80) + bMatch - ((a.score_kdv ?? 80) + aMatch);
  });

  for (const prod of scored) {
    const cat = (prod.category_main || prod.category || 'Autre').toLowerCase();
    if (!seenCategories.has(cat) && picked.length < 5) {
      seenCategories.add(cat);
      picked.push(prod);
    }
  }

  const computed = computeKitFromSelectedProducts(
    picked.map((product) => ({ product, quantite: 1, essentiel: true })),
    {
      nom: `Kit ${countryName} Trek & Terrain`,
      slug: slugifyAdmin(`kit-${countryName}-trek`),
      destination: countryName,
      saison: bestPeriod.slice(0, 40),
      description: `Sélection complète prête à partir pour ${countryName}, calibrée selon les conditions locales (${bestPeriod}).`,
      difficulte: isCold ? 'Expert' : 'Intermédiaire',
      activite: 'Trek',
      featured: false,
      tags: [countryName, isCold ? 'Haute montagne' : isWarm ? 'Climat chaud' : 'Polyvalent', 'Trek'],
    },
    5,
  );

  return {
    kitDraft: computed,
    recommendedProductIds: picked.map((p) => p.id),
  };
}

/**
 * Préremplit un Guide éditorial depuis une Fiche Pays (`countries_content`)
 * et les Kits existants sur cette destination.
 */
export function prefillGuideFromCountry(
  country: AdminCountry,
  kits: AdminKit[],
  authorId?: string | null,
): Partial<AdminGuide> {
  const countryName = resolveCountryDisplayName(country);
  const climat = country.climat ?? {};
  const budget = country.budget ?? {};
  const pratique = country.pratique_voyage ?? {};

  const period =
    typeof climat.meilleure_periode_trek === 'string' ? climat.meilleure_periode_trek : null;
  const avgBudget =
    typeof budget.budget_jour_moyen === 'number' || typeof budget.budget_jour_moyen === 'string'
      ? `${budget.budget_jour_moyen} €/j`
      : null;
  const visaInfo =
    typeof pratique.visa_requis_fr === 'boolean'
      ? pratique.visa_requis_fr
        ? 'visa requis'
        : 'sans visa court séjour'
      : null;

  const matchingKit = kits.find(
    (k) =>
      k.destination?.toLowerCase().includes(countryName.toLowerCase()) ||
      k.nom.toLowerCase().includes(countryName.toLowerCase()),
  );

  const summaryBits = [
    period ? `période idéale (${period})` : null,
    avgBudget ? `budget moyen ${avgBudget}` : null,
    visaInfo,
  ].filter(Boolean);

  const title = `Préparer son expédition : guide terrain ${countryName}`;
  const excerpt =
    summaryBits.length > 0
      ? `Tout savoir avant de partir en ${countryName} : ${summaryBits.join(', ')}, équipement indispensable et sécurité terrain.`
      : `Équipement recommandé, saisons, logistique et conseils terrain pour réussir son voyage en ${countryName}.`;

  return {
    title,
    slug: slugifyAdmin(title),
    category: 'Destination',
    destination: countryName,
    difficulty: 'Intermédiaire',
    read_time: 8,
    image: matchingKit?.image || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800',
    alt: `Paysage outdoor ${countryName}`,
    excerpt: excerpt.slice(0, 220),
    tags: Array.from(
      new Set([
        slugifyAdmin(countryName),
        country.country_iso_a2.toLowerCase(),
        'trek',
        'préparation',
        ...(matchingKit?.tags?.map((t) => slugifyAdmin(t)) ?? []),
      ]),
    ).slice(0, 6),
    featured: false,
    author_id: authorId || null,
  };
}

/**
 * Calcule à la volée le slug, le temps de lecture (mots / 200 min) et l'extrait
 * propre depuis un titre et un corps d'article Markdown.
 */
export function computeGuideMarkdownMetrics(
  title: string,
  markdownBody: string,
  existingExcerpt?: string | null,
): { slug: string; readTimeMin: number; excerpt: string } {
  const slug = slugifyAdmin(title || 'nouveau-guide');
  const plain = markdownBody
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`~[\]()!-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const wordCount = plain ? plain.split(' ').length : 0;
  const readTimeMin = Math.max(2, Math.ceil(wordCount / 190));
  const excerpt = existingExcerpt?.trim() || plain.slice(0, 175) || '';
  return { slug, readTimeMin, excerpt };
}

const CARRIER_TEMPLATES: Record<string, { buildUrl: (code: string) => string; daysOffset: number }> = {
  Colissimo: {
    buildUrl: (code) => `https://www.laposte.fr/outils/suivre-vos-envois?code=${encodeURIComponent(code)}`,
    daysOffset: 3,
  },
  Chronopost: {
    buildUrl: (code) => `https://www.chronopost.fr/tracking-no-cms/suivi-page?listeNumerosLT=${encodeURIComponent(code)}`,
    daysOffset: 1,
  },
  'Mondial Relay': {
    buildUrl: (code) => `https://www.mondialrelay.fr/suivi-de-colis/?numeroExpedition=${encodeURIComponent(code)}`,
    daysOffset: 4,
  },
  DHL: {
    buildUrl: (code) => `https://www.dhl.com/fr-fr/home/suivi.html?tracking-id=${encodeURIComponent(code)}`,
    daysOffset: 2,
  },
  UPS: {
    buildUrl: (code) => `https://www.ups.com/track?loc=fr_FR&tracknum=${encodeURIComponent(code)}`,
    daysOffset: 2,
  },
};

export const SUPPORTED_CARRIERS = Object.keys(CARRIER_TEMPLATES);

export function buildCarrierTrackingPrefill(
  carrier: string,
  trackingCode: string,
  now = new Date(),
): { trackingUrl: string; estimatedDeliveryIso: string } {
  const trimmed = trackingCode.trim();
  const tpl = CARRIER_TEMPLATES[carrier] ?? CARRIER_TEMPLATES.Colissimo;
  const trackingUrl = trimmed ? tpl.buildUrl(trimmed) : '';
  const eta = new Date(now.getTime() + tpl.daysOffset * 86_400_000);
  const estimatedDeliveryIso = eta.toISOString().slice(0, 10);
  return { trackingUrl, estimatedDeliveryIso };
}
