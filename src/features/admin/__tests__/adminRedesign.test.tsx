// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  buildCarrierTrackingPrefill,
  computeGuideMarkdownMetrics,
  computeKitFromSelectedProducts,
  prefillGuideFromCountry,
  prefillKitFromCountry,
  prefillProductDerivedFields,
} from '@/features/admin/engine/prefillEngine';
import type { AdminCountry, AdminShopProduct, AdminSnapshot } from '@/features/admin/types';
import { OverviewHub } from '@/features/admin/hubs/OverviewHub';
import { AdminLiveRightPanel } from '@/features/admin/ui/AdminLiveRightPanel';

const SAMPLE_PRODUCTS: AdminShopProduct[] = [
  {
    id: 'prod-1',
    product_id: 'OSP-EXO58',
    slug: 'osprey-exos-58',
    name: 'Osprey Exos 58',
    brand: 'Osprey',
    model: 'Exos 58',
    category: 'Sacs à dos',
    category_main: 'Sacs à dos',
    category_sub: 'Ultraléger',
    price_eur: 240,
    cost_price_eur: 110,
    vat_rate: 20,
    original_price: 280,
    savings: 40,
    weight_g: 1180,
    weight_grams: 1180,
    dimensions: '75x36x30',
    materials: 'Nylon recyclé 100D',
    warranty: '2 ans',
    description_why: 'Portage ventilé référence longue distance.',
    advantages_array: ['Léger'],
    disadvantages_array: [],
    available_europe: true,
    available_usa: true,
    score_kdv: 94,
    essentiality: 'Indispensable',
    cabin_compatible: true,
    climates_array: ['3 saisons', 'Alpin / Froid'],
    travel_types_array: ['Trek'],
    image: 'https://example.com/bag.webp',
    image_alt: 'Osprey Exos 58',
    rating: 4.9,
    review_count: 18,
    available: true,
    is_active: true,
    deleted_at: null,
    stock: 6,
    min_stock: 3,
    supplier: 'Osprey EU',
    ean: null,
    tags: ['trek'],
    meta_title: null,
    meta_description: null,
    transaction_type: 'achat',
    created_at: '2026-10-01T10:00:00Z',
  },
  {
    id: 'prod-2',
    product_id: 'STS-SP2',
    slug: 'sea-to-summit-spark-sp2',
    name: 'Sea to Summit Spark SP2',
    brand: 'Sea to Summit',
    model: 'Spark SP2',
    category: 'Couchage',
    category_main: 'Couchage',
    category_sub: 'Duvet oie',
    price_eur: 360,
    cost_price_eur: 170,
    vat_rate: 20,
    original_price: null,
    savings: 0,
    weight_g: 560,
    weight_grams: 560,
    dimensions: null,
    materials: 'Duvet 850+',
    warranty: '2 ans',
    description_why: 'Ratio chaleur/poids exceptionnel.',
    advantages_array: [],
    disadvantages_array: [],
    available_europe: true,
    available_usa: false,
    score_kdv: 92,
    essentiality: 'Indispensable',
    cabin_compatible: true,
    climates_array: ['Alpin / Froid', 'Hiver'],
    travel_types_array: ['Trek'],
    image: 'https://example.com/sleep.webp',
    image_alt: 'Spark SP2',
    rating: 4.8,
    review_count: 11,
    available: true,
    is_active: true,
    deleted_at: null,
    stock: 2,
    min_stock: 3,
    supplier: 'STS',
    ean: null,
    tags: ['duvet'],
    meta_title: null,
    meta_description: null,
    transaction_type: 'achat',
    created_at: '2026-10-02T10:00:00Z',
  },
];

const SAMPLE_COUNTRY: AdminCountry = {
  id: 'ctry-np',
  country_iso_a2: 'NP',
  slug: 'nepal',
  status: 'published',
  staleness_days: 0,
  last_researched_at: '2026-11-01T00:00:00Z',
  pratique_voyage: { visa_requis_fr: true },
  climat: { meilleure_periode_trek: 'Octobre - Novembre', climat_general: 'Alpin froid en altitude' },
  budget: { budget_jour_moyen: 45 },
  sante_securite: { risques_meteo: 'MAM haute altitude' },
  outdoor: {},
  editorial: {},
  updated_at: '2026-11-01T00:00:00Z',
};

describe('Admin Prefill & Interconnection Engine', () => {
  it('prefillProductDerivedFields calcule nom, slug, SKU, HT, marge nette, économie et SEO', () => {
    const res = prefillProductDerivedFields(
      {
        brand: 'MSR',
        model: 'Hubba NX 2',
        category_main: 'Tentes & Bivouac',
        price_eur: 480,
        original_price: 550,
        cost_price_eur: 220,
        vat_rate: 20,
        weight_g: 1540,
      },
      { overwriteAutoFields: true },
    );

    expect(res.draft.name).toBe('MSR Hubba NX 2');
    expect(res.draft.slug).toBe('msr-hubba-nx-2');
    expect(res.draft.product_id).toBe('MSR-HUBNX');
    expect(res.draft.savings).toBe(70);
    expect(res.priceHtEur).toBe(400);
    expect(res.marginEur).toBe(180);
    expect(res.marginPct).toBe(45);
    expect(res.draft.cabin_compatible).toBe(true);
    expect(res.draft.meta_title).toContain('MSR Hubba NX 2');
  });

  it('computeKitFromSelectedProducts agrège poids, prix remisé, saison et kit_items', () => {
    const kit = computeKitFromSelectedProducts(
      [
        { product: SAMPLE_PRODUCTS[0], quantite: 1 },
        { product: SAMPLE_PRODUCTS[1], quantite: 2 },
      ],
      { nom: 'Kit Alpin Duo', destination: 'Népal' },
      10,
    );

    expect(kit.nb_articles).toBe(3);
    expect(kit.poids_total_g).toBe(1180 + 560 * 2);
    // Brut = (240 + 720) * 100 = 96 000 cts ; -10% = 86 400 cts
    expect(kit.grossPriceCents).toBe(96000);
    expect(kit.prix_cents).toBe(86400);
    expect(kit.saison).toBe('4 Saisons / Hiver');
    expect(kit.items).toHaveLength(2);
  });

  it('prefillKitFromCountry & prefillGuideFromCountry connectent Fiches Pays -> Kits & Guides', () => {
    const { kitDraft, recommendedProductIds } = prefillKitFromCountry(SAMPLE_COUNTRY, SAMPLE_PRODUCTS);
    expect(kitDraft.destination).toBe('Népal');
    expect(kitDraft.nom).toContain('Népal');
    expect(recommendedProductIds.length).toBeGreaterThan(0);

    const guide = prefillGuideFromCountry(SAMPLE_COUNTRY, [], 'admin-uuid');
    expect(guide.destination).toBe('Népal');
    expect(guide.excerpt).toContain('Octobre - Novembre');
    expect(guide.excerpt).toContain('45 €/j');
    expect(guide.tags).toContain('np');
  });

  it('computeGuideMarkdownMetrics & buildCarrierTrackingPrefill calculent lecture et URL transporteur', () => {
    const body = Array.from({ length: 420 }, () => 'montagne').join(' ');
    const gm = computeGuideMarkdownMetrics('Traversée des Alpes', body);
    expect(gm.slug).toBe('traversee-des-alpes');
    expect(gm.readTimeMin).toBe(3);

    const track = buildCarrierTrackingPrefill('Colissimo', '6A99887766FR', new Date('2026-11-29T10:00:00Z'));
    expect(track.trackingUrl).toContain('6A99887766FR');
    expect(track.estimatedDeliveryIso).toBe('2026-12-02');
  });
});

describe('Admin Desktop Bento & Live Right Panel UI', () => {
  const SNAPSHOT: AdminSnapshot = {
    generatedAt: '2026-11-29T16:00:00Z',
    currentAdminEmail: 'superadmin@lekitduvoyageur.fr',
    currentAdminId: 'adm-1',
    kpis: {
      totalRevenueEur: 28450,
      monthRevenueEur: 4200,
      revenueDeltaPct: 18.4,
      avgBasketEur: 273,
      conversionRatePct: 20.2,
      totalOrders: 104,
      pendingOrders: 3,
      shippedOrders: 21,
      deliveredOrders: 76,
      cancelledOrders: 4,
      totalProducts: 67,
      activeProducts: 65,
      lowStockProducts: 4,
      outOfStockProducts: 2,
      totalKits: 3,
      totalUsers: 514,
      totalClubs: 40,
      totalPosts: 266,
      totalCarnets: 110,
      totalSessions: 237,
      totalCountries: 195,
      publishedCountries: 190,
      totalGuides: 16,
      pendingModerationCount: 2,
      catalogHealthScore: 91,
    },
    monthlySeries: Array.from({ length: 12 }, (_, i) => ({
      month: `2026-${String(i + 1).padStart(2, '0')}`,
      label: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'][i],
      revenueEur: 1800 + i * 250,
      ordersCount: 6 + i,
      activityCount: 25 + i * 3,
    })),
    products: SAMPLE_PRODUCTS,
    kits: [],
    orders: [],
    users: [],
    clubs: [],
    countries: [SAMPLE_COUNTRY],
    guides: [],
    moderation: [
      {
        id: 'mod-1',
        source: 'club_report',
        title: 'Signalement Club · message',
        subtitle: 'Club #1234',
        excerpt: 'Spam détecté dans le salon matériel',
        author_name: 'Claire L.',
        status: 'pending',
        created_at: '2026-11-29T12:00:00Z',
      },
    ],
    rewards: { config: {}, periods: [], suspectAccounts: [] },
    ops: { reports: [], recentErrorsCount: 0, featureFlags: [], auditLogs: [], stockMovements: [] },
  };

  it('rend le Bento Pilotage et déclenche le stepper de stock en 1 clic', () => {
    const onStep = vi.fn();
    render(
      <OverviewHub
        snapshot={SNAPSHOT}
        subTab="all"
        onSelectSubTab={vi.fn()}
        onNavigateHub={vi.fn()}
        onOpenDrawer={vi.fn()}
        onStepProductStock={onStep}
        onExportSummaryCsv={vi.fn()}
      />,
    );

    expect(screen.getByText('Pilotage LKDV')).toBeTruthy();
    expect(screen.getByText('Santé & Réassort Rapide')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Augmenter Sea to Summit Spark SP2'));
    expect(onStep).toHaveBeenCalledWith('prod-2', 1);
  });

  it('rend le panneau droit à onglets 1/2 et déclenche le pont Pays -> Kit', () => {
    const onPrefillKit = vi.fn();
    render(
      <AdminLiveRightPanel
        snapshot={SNAPSHOT}
        activeHub="pilotage"
        onClose={vi.fn()}
        onNavigateHub={vi.fn()}
        onOpenNewProduct={vi.fn()}
        onOpenNewKit={vi.fn()}
        onOpenOrder={vi.fn()}
        onPrefillKitFromCountry={onPrefillKit}
        onPrefillGuideFromCountry={vi.fn()}
        onResolveModeration={vi.fn()}
        onQuickCreateByPrompt={vi.fn()}
        onImportCsvClick={vi.fn()}
      />,
    );

    expect(screen.getByText('Claire L.')).toBeTruthy();
    fireEvent.click(screen.getByText('Liaisons'));
    fireEvent.click(screen.getByText('+ Kit'));
    expect(onPrefillKit).toHaveBeenCalledWith(SAMPLE_COUNTRY);
  });
});
