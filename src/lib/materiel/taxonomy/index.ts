/**
 * Point d'entrée unique du Référentiel Universel Équipement, Vêtements, Outils & Nécessités LKDV.
 *
 * Importer depuis `@/lib/materiel/taxonomy` dans :
 * - Compas IA / Kit generators / SmartDepartureEngine / PreparationEngine
 * - Boutique / Admin Produits / Affiliation / Kit Studio
 * - Inventaire / Suivi d'usure / Carnets / Clubs
 */
export * from './types';
export {
  GEAR_CATEGORIES,
  GEAR_SUBCATEGORIES,
  GEAR_SUB_SUBCATEGORIES,
  SHOP_CATEGORIES,
} from './structure';
export {
  GEAR_CATEGORY_BY_ID,
  GEAR_ITEMS,
  GEAR_ITEM_BY_ID,
  GEAR_SUBCATEGORY_BY_ID,
  GEAR_SUB_SUBCATEGORY_BY_ID,
  buildAiTaxonomyPromptCompact,
  getGearCategoryById,
  getGearItemById,
  getGearSubSubcategoryById,
  getGearSubcategoryById,
  getGearTree,
  getTaxonomyStats,
  queryGearItems,
  resolveCanonicalGearItem,
} from './helpers';

import { GEAR_CATEGORIES, GEAR_SUBCATEGORIES, GEAR_SUB_SUBCATEGORIES, SHOP_CATEGORIES } from './structure';
import { GEAR_ITEMS } from './helpers';

/** Variable globale immuable regroupant l'intégralité de la taxonomie canonique LKDV. */
export const LKDV_GEAR_TAXONOMY = {
  version: '1.0.0',
  shopCategories: SHOP_CATEGORIES,
  categories: GEAR_CATEGORIES,
  subcategories: GEAR_SUBCATEGORIES,
  subSubcategories: GEAR_SUB_SUBCATEGORIES,
  items: GEAR_ITEMS,
} as const;
