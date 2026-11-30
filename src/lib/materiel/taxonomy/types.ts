/**
 * Référentiel Universel Canonique — Vêtements, Équipements, Outils & Nécessités Physiques LKDV.
 *
 * Source de vérité unique pour :
 * - Les moteurs IA & Compas V6 (sélection prioritaire par ID canonique, zéro hallucination)
 * - La Boutique, l'Admin Produits et l'Affiliation (catégorisation & filtres unifiés)
 * - Les Kits utilisateur, le Sac à dos, le suivi d'usure et SmartDepartureEngine
 * - Les Carnets, Clubs et tags matériel de la Communauté
 *
 * Hiérarchie stricte à 4 niveaux :
 *   Catégorie Maître (L1) → Sous-catégorie (L2) → Sous-sous-catégorie (L3, optionnel) → Type d'objet canonique (L4)
 */

export type GearCategoryId =
  | 'vetements'
  | 'chaussures_pieds'
  | 'portage_bagagerie'
  | 'abri_bivouac'
  | 'couchage_repos'
  | 'cuisine_feu'
  | 'hydratation_eau'
  | 'nutrition_vivres'
  | 'sante_premiers_secours'
  | 'hygiene_necessites_physiques'
  | 'securite_survie'
  | 'outils_reparation'
  | 'electronique_energie'
  | 'navigation_optique_photo'
  | 'montagne_vertical_neige'
  | 'velo_bikepacking'
  | 'nautique_aquatique'
  | 'vanlife_roadtrip'
  | 'voyage_documents_nomade'
  | 'famille_animaux_accessibilite';

export type GearNecessityTier =
  | 'vital'
  | 'essentiel'
  | 'recommande'
  | 'confort'
  | 'specialise';

export type PhysicalNeedTag =
  | 'hydratation'
  | 'nutrition'
  | 'thermoregulation'
  | 'protection_elements'
  | 'sommeil_recuperation'
  | 'hygiene_sanitaire'
  | 'soins_medicaux'
  | 'menstruel_intime'
  | 'vision_audition'
  | 'mobilite_pieds'
  | 'securite_survie'
  | 'orientation_communication'
  | 'identite_legal';

export type GearClimateTag =
  | 'tous'
  | 'chaud'
  | 'tempere'
  | 'froid'
  | 'polaire'
  | 'pluie_humide'
  | 'vent'
  | 'haute_altitude'
  | 'tropical'
  | 'aride_desert'
  | 'neige_glace'
  | 'marin';

export type GearActivityTag =
  | 'tous'
  | 'rando_trek'
  | 'trail_running'
  | 'bivouac_camping'
  | 'alpinisme'
  | 'escalade_via_ferrata'
  | 'ski_rando_neige'
  | 'velo_bikepacking'
  | 'nautique_pagaie'
  | 'plongee_snorkeling'
  | 'surf'
  | 'roadtrip_vanlife'
  | 'voyage_urbain'
  | 'voyage_international'
  | 'nomade_digital'
  | 'expedition_polaire'
  | 'peche_bushcraft'
  | 'photo_video'
  | 'famille_bebe'
  | 'chien_aventure';

/** Compatibilité transport aérien (essentiel pour Compas international). */
export type CabinRule =
  | 'oui'
  | 'cabine_uniquement'
  | 'soute_uniquement'
  | 'reglemente';

/** Catégories vitrine Boutique / Admin LKDV (rétrocompatibles Supabase `products.category`). */
export type ShopCategoryLabel =
  | 'Sacs à dos'
  | 'Tentes & Bivouac'
  | 'Couchage'
  | 'Vêtements techniques'
  | 'Chaussures'
  | 'Cuisine & Hydratation'
  | 'Électronique & Orientation'
  | 'Sécurité & Pharmacie'
  | 'Équipement du sac';

export interface GearCategory {
  readonly id: GearCategoryId;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly icon: string;
  readonly defaultShopCategory: ShopCategoryLabel;
  readonly order: number;
}

export interface GearSubcategory {
  readonly id: string;
  readonly categoryId: GearCategoryId;
  readonly label: string;
  readonly description: string;
  readonly order: number;
}

export interface GearSubSubcategory {
  readonly id: string;
  readonly categoryId: GearCategoryId;
  readonly subcategoryId: string;
  readonly label: string;
  readonly description?: string;
  readonly order: number;
}

export interface GearItemType {
  /** Identifiant canonique stable en snake_case (utilisé par les IA, Kits, Boutique & BDD). */
  readonly id: string;
  /** Libellé français canonique. */
  readonly label: string;
  readonly categoryId: GearCategoryId;
  readonly subcategoryId: string;
  readonly subSubcategoryId?: string;
  /** Synonymes FR/EN/terrain pour le matching flou (inventaire utilisateur, boutique, IA). */
  readonly aliases: readonly string[];
  /** Fourchette réaliste de poids en grammes : [min, typique, max]. `null` pour documents/immatériel ou véhicules. */
  readonly weightGramsRange: readonly [number, number, number] | null;
  readonly necessity: GearNecessityTier;
  readonly physicalNeed?: PhysicalNeedTag;
  readonly climates: readonly GearClimateTag[];
  readonly activities: readonly GearActivityTag[];
  readonly shopCategory: ShopCategoryLabel;
  /** True si le moteur d'usure LKDV doit suivre sa durée de vie (chaussures, cordes, filtres, membranes, DVA). */
  readonly trackWear: boolean;
  /** True si consommable à renouveler avant départ (gaz, pansements, nourriture, crème solaire, piles). */
  readonly consumable: boolean;
  readonly cabinAllowed: CabinRule;
  /** Note technique courte pour guider les IA & checklists. */
  readonly guidance?: string;
}

export interface GearTreeSubSubcategory extends GearSubSubcategory {
  readonly items: readonly GearItemType[];
}

export interface GearTreeSubcategory extends GearSubcategory {
  readonly subSubcategories: readonly GearTreeSubSubcategory[];
  readonly directItems: readonly GearItemType[];
  readonly allItems: readonly GearItemType[];
}

export interface GearTreeCategory extends GearCategory {
  readonly subcategories: readonly GearTreeSubcategory[];
  readonly itemCount: number;
}

export interface GearQueryFilter {
  categoryId?: GearCategoryId;
  subcategoryId?: string;
  subSubcategoryId?: string;
  activities?: readonly GearActivityTag[];
  climates?: readonly GearClimateTag[];
  necessities?: readonly GearNecessityTier[];
  physicalNeed?: PhysicalNeedTag;
  shopCategory?: ShopCategoryLabel;
  trackWear?: boolean;
  consumable?: boolean;
  cabinAllowed?: CabinRule;
  maxTypicalWeightG?: number;
}
