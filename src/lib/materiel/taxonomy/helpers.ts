import { APPAREL_AND_FOOTWEAR_ITEMS } from './items/apparel';
import { CARRY_SHELTER_SLEEP_ITEMS } from './items/carryShelterSleep';
import { HEALTH_HYGIENE_TOOLS_SAFETY_ITEMS } from './items/healthHygieneToolsSafety';
import { KITCHEN_HYDRATION_NUTRITION_ITEMS } from './items/kitchenHydrationNutrition';
import { SPECIALIST_88_ACTIVITIES_ITEMS } from './items/specialist88Activities';
import { TECH_TRAVEL_SPECIALTIES_ITEMS } from './items/techTravelSpecialties';
import {
  GEAR_CATEGORIES,
  GEAR_SUBCATEGORIES,
  GEAR_SUB_SUBCATEGORIES,
} from './structure';
import type {
  GearCategory,
  GearCategoryId,
  GearItemType,
  GearQueryFilter,
  GearSubSubcategory,
  GearSubcategory,
  GearTreeCategory,
  GearTreeSubSubcategory,
  GearTreeSubcategory,
} from './types';

/** Catalogue complet et plat de tous les types d'objets canoniques LKDV. */
export const GEAR_ITEMS: readonly GearItemType[] = [
  ...APPAREL_AND_FOOTWEAR_ITEMS,
  ...CARRY_SHELTER_SLEEP_ITEMS,
  ...KITCHEN_HYDRATION_NUTRITION_ITEMS,
  ...HEALTH_HYGIENE_TOOLS_SAFETY_ITEMS,
  ...TECH_TRAVEL_SPECIALTIES_ITEMS,
  ...SPECIALIST_88_ACTIVITIES_ITEMS,
] as const;

export const GEAR_CATEGORY_BY_ID: ReadonlyMap<GearCategoryId, GearCategory> = new Map(
  GEAR_CATEGORIES.map((c) => [c.id, c])
);

export const GEAR_SUBCATEGORY_BY_ID: ReadonlyMap<string, GearSubcategory> = new Map(
  GEAR_SUBCATEGORIES.map((s) => [s.id, s])
);

export const GEAR_SUB_SUBCATEGORY_BY_ID: ReadonlyMap<string, GearSubSubcategory> = new Map(
  GEAR_SUB_SUBCATEGORIES.map((ss) => [ss.id, ss])
);

export const GEAR_ITEM_BY_ID: ReadonlyMap<string, GearItemType> = new Map(
  GEAR_ITEMS.map((item) => [item.id, item])
);

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface SearchEntry {
  item: GearItemType;
  normId: string;
  normLabel: string;
  normAliases: string[];
  tokens: Set<string>;
}

const SEARCH_INDEX: readonly SearchEntry[] = GEAR_ITEMS.map((item) => {
  const normId = normalizeText(item.id.replace(/_/g, ' '));
  const normLabel = normalizeText(item.label);
  const normAliases = item.aliases.map(normalizeText).filter(Boolean);
  const tokens = new Set<string>(
    [normId, normLabel, ...normAliases]
      .join(' ')
      .split(' ')
      .filter((t) => t.length >= 2)
  );
  return { item, normId, normLabel, normAliases, tokens };
});

export function getGearCategoryById(id: GearCategoryId): GearCategory | undefined {
  return GEAR_CATEGORY_BY_ID.get(id);
}

export function getGearSubcategoryById(id: string): GearSubcategory | undefined {
  return GEAR_SUBCATEGORY_BY_ID.get(id);
}

export function getGearSubSubcategoryById(id: string): GearSubSubcategory | undefined {
  return GEAR_SUB_SUBCATEGORY_BY_ID.get(id);
}

export function getGearItemById(id: string): GearItemType | undefined {
  return GEAR_ITEM_BY_ID.get(id);
}

/**
 * Résout n'importe quel libellé libre (saisie utilisateur, produit Boutique, sortie IA)
 * vers son `GearItemType` canonique le plus fidèle, ou `null` si aucun match fiable.
 */
export function resolveCanonicalGearItem(query: string): GearItemType | null {
  if (!query || query.trim().length < 2) return null;

  // 1. Correspondance exacte sur l'ID canonique
  const trimmed = query.trim().toLowerCase();
  const direct = GEAR_ITEM_BY_ID.get(trimmed);
  if (direct) return direct;

  const norm = normalizeText(query);
  if (!norm) return null;

  // 2. Correspondance exacte sur label normalisé ou alias normalisé
  for (const entry of SEARCH_INDEX) {
    if (entry.normId === norm || entry.normLabel === norm || entry.normAliases.includes(norm)) {
      return entry.item;
    }
  }

  // 3. Correspondance par inclusion d'alias (le plus long alias gagne pour la précision)
  let bestAliasMatch: { item: GearItemType; score: number } | null = null;
  for (const entry of SEARCH_INDEX) {
    for (const alias of entry.normAliases) {
      if (alias.length >= 3 && (norm.includes(alias) || alias.includes(norm))) {
        const score = alias.length * 10 - Math.abs(norm.length - alias.length);
        if (!bestAliasMatch || score > bestAliasMatch.score) {
          bestAliasMatch = { item: entry.item, score };
        }
      }
    }
  }
  if (bestAliasMatch) return bestAliasMatch.item;

  // 4. Recouvrement de tokens (minimum 1 token significatif >= 4 chars ou 2 tokens)
  const qTokens = norm.split(' ').filter((t) => t.length >= 2);
  let bestTokenMatch: { item: GearItemType; score: number } | null = null;
  for (const entry of SEARCH_INDEX) {
    let hits = 0;
    let charWeight = 0;
    for (const qt of qTokens) {
      if (entry.tokens.has(qt)) {
        hits += 1;
        charWeight += qt.length;
      }
    }
    if (hits >= 2 || (hits === 1 && charWeight >= 5)) {
      const score = hits * 20 + charWeight;
      if (!bestTokenMatch || score > bestTokenMatch.score) {
        bestTokenMatch = { item: entry.item, score };
      }
    }
  }
  return bestTokenMatch?.item ?? null;
}

/**
 * Filtre déterministe multi-critères pour les moteurs de kits (Compas V6, SmartDeparture, Boutique).
 * Un item marqué `'tous'` sur `activities` ou `climates` est compatible avec tout contexte.
 */
export function queryGearItems(filter: GearQueryFilter = {}): GearItemType[] {
  return GEAR_ITEMS.filter((item) => {
    if (filter.categoryId && item.categoryId !== filter.categoryId) return false;
    if (filter.subcategoryId && item.subcategoryId !== filter.subcategoryId) return false;
    if (filter.subSubcategoryId && item.subSubcategoryId !== filter.subSubcategoryId) return false;
    if (filter.shopCategory && item.shopCategory !== filter.shopCategory) return false;
    if (filter.physicalNeed && item.physicalNeed !== filter.physicalNeed) return false;
    if (typeof filter.trackWear === 'boolean' && item.trackWear !== filter.trackWear) return false;
    if (typeof filter.consumable === 'boolean' && item.consumable !== filter.consumable) return false;
    if (filter.cabinAllowed && item.cabinAllowed !== filter.cabinAllowed) return false;
    if (
      typeof filter.maxTypicalWeightG === 'number' &&
      item.weightGramsRange != null &&
      item.weightGramsRange[1] > filter.maxTypicalWeightG
    ) {
      return false;
    }
    if (filter.necessities && filter.necessities.length > 0) {
      if (!filter.necessities.includes(item.necessity)) return false;
    }
    if (filter.activities && filter.activities.length > 0) {
      const matchesActivity =
        item.activities.includes('tous') ||
        filter.activities.some((a) => item.activities.includes(a));
      if (!matchesActivity) return false;
    }
    if (filter.climates && filter.climates.length > 0) {
      const matchesClimate =
        item.climates.includes('tous') ||
        filter.climates.some((c) => item.climates.includes(c));
      if (!matchesClimate) return false;
    }
    return true;
  });
}

let cachedTree: readonly GearTreeCategory[] | null = null;

/** Retourne l'arbre complet Catégorie → Sous-catégorie → Sous-sous-catégorie → Objets canoniques. */
export function getGearTree(): readonly GearTreeCategory[] {
  if (cachedTree) return cachedTree;

  cachedTree = [...GEAR_CATEGORIES]
    .sort((a, b) => a.order - b.order)
    .map((cat) => {
      const subcats: GearTreeSubcategory[] = GEAR_SUBCATEGORIES.filter(
        (s) => s.categoryId === cat.id
      )
        .sort((a, b) => a.order - b.order)
        .map((sub) => {
          const subAllItems = GEAR_ITEMS.filter(
            (i) => i.categoryId === cat.id && i.subcategoryId === sub.id
          );
          const subSubs: GearTreeSubSubcategory[] = GEAR_SUB_SUBCATEGORIES.filter(
            (ss) => ss.categoryId === cat.id && ss.subcategoryId === sub.id
          )
            .sort((a, b) => a.order - b.order)
            .map((ss) => ({
              ...ss,
              items: subAllItems.filter((i) => i.subSubcategoryId === ss.id),
            }));
          const directItems = subAllItems.filter((i) => !i.subSubcategoryId);
          return {
            ...sub,
            subSubcategories: subSubs,
            directItems,
            allItems: subAllItems,
          };
        });

      const itemCount = subcats.reduce((acc, s) => acc + s.allItems.length, 0);
      return {
        ...cat,
        subcategories: subcats,
        itemCount,
      };
    });

  return cachedTree;
}

/**
 * Génère un catalogue compact prêt à injecter dans les prompts système des IA (Compas, Kit Studio)
 * afin que les modèles piochent EN PRIORITÉ dans les IDs canoniques LKDV.
 */
export function buildAiTaxonomyPromptCompact(filter?: GearQueryFilter): string {
  const items = filter ? queryGearItems(filter) : GEAR_ITEMS;
  const byCategory = new Map<GearCategoryId, GearItemType[]>();
  for (const item of items) {
    const list = byCategory.get(item.categoryId) ?? [];
    list.push(item);
    byCategory.set(item.categoryId, list);
  }

  const lines: string[] = [
    'RÉFÉRENTIEL CANONIQUE MATÉRIEL LKDV (piocher EN PRIORITÉ ces IDs exacts) :',
  ];
  for (const cat of GEAR_CATEGORIES) {
    const catItems = byCategory.get(cat.id);
    if (!catItems || catItems.length === 0) continue;
    const ids = catItems.map((i) => {
      const w = i.weightGramsRange ? `${i.weightGramsRange[1]}g` : 'var';
      return `${i.id}(${w})`;
    });
    lines.push(`- ${cat.id} [${cat.shortLabel}]: ${ids.join(', ')}`);
  }
  return lines.join('\n');
}

export function getTaxonomyStats() {
  return {
    categoriesCount: GEAR_CATEGORIES.length,
    subcategoriesCount: GEAR_SUBCATEGORIES.length,
    subSubcategoriesCount: GEAR_SUB_SUBCATEGORIES.length,
    itemsCount: GEAR_ITEMS.length,
    wearTrackedCount: GEAR_ITEMS.filter((i) => i.trackWear).length,
    consumablesCount: GEAR_ITEMS.filter((i) => i.consumable).length,
    vitalItemsCount: GEAR_ITEMS.filter((i) => i.necessity === 'vital').length,
  } as const;
}
