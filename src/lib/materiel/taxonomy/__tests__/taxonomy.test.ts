import { describe, expect, it } from 'vitest';
import {
  GEAR_CATEGORIES,
  GEAR_ITEMS,
  GEAR_SUBCATEGORIES,
  GEAR_SUB_SUBCATEGORIES,
  LKDV_GEAR_TAXONOMY,
  SHOP_CATEGORIES,
  buildAiTaxonomyPromptCompact,
  getGearTree,
  getTaxonomyStats,
  queryGearItems,
  resolveCanonicalGearItem,
} from '../index';

describe('LKDV Canonical Gear, Apparel, Tools & Physical Needs Taxonomy', () => {
  it('enforces 100% referential integrity (unique IDs, valid parent links, valid weight bounds)', () => {
    const catIds = new Set(GEAR_CATEGORIES.map((c) => c.id));
    expect(catIds.size).toBe(GEAR_CATEGORIES.length);
    expect(GEAR_CATEGORIES.length).toBe(20);

    const subIds = new Set<string>();
    for (const sub of GEAR_SUBCATEGORIES) {
      expect(subIds.has(sub.id)).toBe(false);
      subIds.add(sub.id);
      expect(catIds.has(sub.categoryId)).toBe(true);
    }

    const subSubIds = new Set<string>();
    for (const ss of GEAR_SUB_SUBCATEGORIES) {
      expect(subSubIds.has(ss.id)).toBe(false);
      subSubIds.add(ss.id);
      expect(catIds.has(ss.categoryId)).toBe(true);
      expect(subIds.has(ss.subcategoryId)).toBe(true);
    }

    const shopSet = new Set(SHOP_CATEGORIES);
    const itemIds = new Set<string>();
    for (const item of GEAR_ITEMS) {
      expect(itemIds.has(item.id)).toBe(false);
      itemIds.add(item.id);
      expect(catIds.has(item.categoryId)).toBe(true);
      expect(subIds.has(item.subcategoryId)).toBe(true);
      if (item.subSubcategoryId) {
        expect(subSubIds.has(item.subSubcategoryId)).toBe(true);
      }
      expect(shopSet.has(item.shopCategory)).toBe(true);
      expect(item.aliases.length).toBeGreaterThan(0);
      expect(item.climates.length).toBeGreaterThan(0);
      expect(item.activities.length).toBeGreaterThan(0);
      if (item.weightGramsRange) {
        const [minG, typG, maxG] = item.weightGramsRange;
        expect(minG).toBeGreaterThan(0);
        expect(minG).toBeLessThanOrEqual(typG);
        expect(typG).toBeLessThanOrEqual(maxG);
      }
    }

    expect(LKDV_GEAR_TAXONOMY.items.length).toBeGreaterThanOrEqual(115);
  });

  it('builds a complete hierarchical tree with zero missing items', () => {
    const tree = getGearTree();
    expect(tree).toHaveLength(GEAR_CATEGORIES.length);
    const totalFromTree = tree.reduce((sum, c) => sum + c.itemCount, 0);
    expect(totalFromTree).toBe(GEAR_ITEMS.length);
    for (const cat of tree) {
      expect(cat.itemCount).toBeGreaterThan(0);
    }
  });

  it('resolves colloquial French/English queries & physical needs to exact canonical IDs', () => {
    expect(resolveCanonicalGearItem('gore-tex')?.id).toBe('veste_hardshell_3_couches');
    expect(resolveCanonicalGearItem('Compeed')?.id).toBe('pansements_ampoules_compeed');
    expect(resolveCanonicalGearItem('coupe menstruelle')?.id).toBe('kit_soins_menstruels_terrain');
    expect(resolveCanonicalGearItem('DVA')?.id).toBe('dva_3_antennes');
    expect(resolveCanonicalGearItem('Tenacious Tape')?.id).toBe('kit_reparation_tenacious_duct');
    expect(resolveCanonicalGearItem('Garmin inReach')?.id).toBe('balise_satellite_plb_inreach');
    expect(resolveCanonicalGearItem('Sawyer')?.id).toBe('filtre_eau_fibres_creuses');
    expect(resolveCanonicalGearItem('sac a viande')?.id).toBe('drap_de_sac_soie_thermique');
    expect(resolveCanonicalGearItem('vaporfly')?.id).toBe('chaussures_route_carbone');
    expect(resolveCanonicalGearItem('wingfoil')?.id).toBe('wing_gonflable_foil');
    expect(resolveCanonicalGearItem('cales van')?.id).toBe('cales_mise_a_niveau_van');
    expect(resolveCanonicalGearItem('panier champignons')?.id).toBe('panier_osier_champignons');
    expect(resolveCanonicalGearItem('joelette')?.id).toBe('fauteuil_tout_terrain_joelette');
    expect(LKDV_GEAR_TAXONOMY.version).toBe('1.1.0');
  });

  it('filters accurately by activity, climate, necessity and physical need', () => {
    const skiAvalanche = queryGearItems({
      activities: ['ski_rando_neige'],
      climates: ['neige_glace'],
      necessities: ['vital'],
    });
    const ids = skiAvalanche.map((i) => i.id);
    expect(ids).toContain('dva_3_antennes');
    expect(ids).toContain('pelle_sonde_avalanche');
    expect(ids).toContain('skis_rando_peaux_couteaux_chaussures');

    const menstrualItems = queryGearItems({ physicalNeed: 'menstruel_intime' });
    expect(menstrualItems.length).toBeGreaterThanOrEqual(2);

    const compactPrompt = buildAiTaxonomyPromptCompact({
      activities: ['bivouac_camping'],
      climates: ['froid'],
    });
    expect(compactPrompt).toContain('RÉFÉRENTIEL CANONIQUE MATÉRIEL LKDV');
    expect(compactPrompt).toContain('sac_couchage_3_saisons');

    const stats = getTaxonomyStats();
    expect(stats.categoriesCount).toBe(20);
    expect(stats.vitalItemsCount).toBeGreaterThan(20);
  });
});
