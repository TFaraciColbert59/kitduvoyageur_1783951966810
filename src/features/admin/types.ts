export type AdminHubId =
  | 'pilotage'
  | 'catalogue'
  | 'commandes'
  | 'communaute'
  | 'contenu'
  | 'economie';

export interface AdminShopProduct {
  id: string;
  product_id: string | null;
  slug: string;
  name: string;
  brand: string;
  model: string | null;
  category: string;
  category_main: string | null;
  category_sub: string | null;
  price_eur: number;
  cost_price_eur: number | null;
  vat_rate: number | null;
  original_price: number | null;
  savings: number | null;
  weight_g: number;
  weight_grams: number | null;
  dimensions: string | null;
  materials: string | null;
  warranty: string | null;
  description_why: string | null;
  advantages_array: string[] | null;
  disadvantages_array: string[] | null;
  available_europe: boolean | null;
  available_usa: boolean | null;
  score_kdv: number | null;
  essentiality: string | null;
  cabin_compatible: boolean | null;
  climates_array: string[] | null;
  travel_types_array: string[] | null;
  image: string | null;
  image_alt: string | null;
  rating: number | null;
  review_count: number | null;
  available: boolean;
  is_active: boolean;
  deleted_at: string | null;
  stock: number;
  min_stock: number | null;
  supplier: string | null;
  ean: string | null;
  tags: string[] | null;
  meta_title: string | null;
  meta_description: string | null;
  transaction_type: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface AdminKitItem {
  id?: string;
  kit_id?: string;
  nom: string;
  categorie: string;
  poids_g: number;
  prix_cents: number;
  quantite: number;
  essentiel: boolean;
  slug: string;
  image: string | null;
  alt: string | null;
  sort_order: number;
}

export interface AdminKit {
  id: string;
  slug: string;
  nom: string;
  description: string | null;
  destination: string | null;
  saison: string | null;
  poids_total_g: number;
  prix_cents: number;
  nb_articles: number;
  difficulte: string | null;
  activite: string | null;
  image: string | null;
  alt: string | null;
  tags: string[] | null;
  featured: boolean;
  conseils: string[] | null;
  created_at: string;
  items: AdminKitItem[];
}

export interface AdminOrderLineItem {
  name: string;
  slug?: string;
  quantity: number;
  unit_price_eur?: number;
  price_eur?: number;
}

export interface AdminOrder {
  id: string;
  user_id: string | null;
  order_number: string;
  status: string;
  payment_method: string | null;
  payment_state: string | null;
  subtotal_eur: number;
  shipping_eur: number | null;
  total_eur: number;
  carrier: string | null;
  tracking_url: string | null;
  estimated_delivery: string | null;
  shipping_address: Record<string, unknown> | null;
  notes: string | null;
  items: AdminOrderLineItem[];
  created_at: string;
  customer_name: string;
  customer_email: string;
  customer_trust: number;
}

export interface AdminUserProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url?: string | null;
  role: string | null;
  loyalty_level: string | null;
  trust_score: number | null;
  created_at: string;
}

export interface AdminCountry {
  id: string;
  country_iso_a2: string;
  slug: string;
  status: string;
  staleness_days: number | null;
  last_researched_at: string | null;
  pratique_voyage: Record<string, unknown> | null;
  climat: Record<string, unknown> | null;
  budget: Record<string, unknown> | null;
  sante_securite: Record<string, unknown> | null;
  outdoor: Record<string, unknown> | null;
  editorial: Record<string, unknown> | null;
  updated_at: string | null;
}

export interface AdminGuide {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  destination: string | null;
  read_time: number | null;
  difficulty: string | null;
  image: string | null;
  alt: string | null;
  excerpt: string | null;
  tags: string[] | null;
  featured: boolean | null;
  author_id: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface AdminModerationItem {
  id: string;
  source: 'post_report' | 'club_report' | 'contribution';
  title: string;
  subtitle: string;
  excerpt: string;
  author_name: string;
  author_avatar?: string | null;
  status: string;
  points?: number;
  target_id?: string | null;
  created_at: string;
}

export interface AdminClubSummary {
  id: string;
  name: string;
  slug?: string | null;
  sport?: string | null;
  city?: string | null;
  members_count?: number;
  visibility?: string | null;
  created_at: string;
}

export interface AdminMonthlyPoint {
  month: string;
  label: string;
  revenueEur: number;
  ordersCount: number;
  activityCount: number;
}

export interface AdminOpsReport {
  day: string;
  db_bytes: number;
  geo_cache_rows: number;
  route_cache_rows: number;
  rate_limit_rows: number;
  anonymous_users: number;
  preparations_ok: number;
  preparations_failed: number;
  app_errors: number;
  csp_reports: number;
}

export interface AdminAuditEntry {
  id: string;
  admin_email: string;
  action: string;
  target_table: string;
  target_id: string;
  target_name: string;
  created_at: string;
}

export interface AdminStockMovement {
  id: string;
  product_id: string;
  product_slug: string;
  product_name: string;
  movement_type: string;
  quantity_change: number;
  quantity_before: number;
  quantity_after: number;
  notes: string | null;
  created_at: string;
}

export interface AdminSnapshot {
  generatedAt: string;
  currentAdminEmail: string;
  currentAdminId: string;
  kpis: {
    totalRevenueEur: number;
    monthRevenueEur: number;
    revenueDeltaPct: number;
    avgBasketEur: number;
    conversionRatePct: number;
    totalOrders: number;
    pendingOrders: number;
    shippedOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    totalProducts: number;
    activeProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    totalKits: number;
    totalUsers: number;
    totalClubs: number;
    totalPosts: number;
    totalCarnets: number;
    totalSessions: number;
    totalCountries: number;
    publishedCountries: number;
    totalGuides: number;
    pendingModerationCount: number;
    catalogHealthScore: number;
  };
  monthlySeries: AdminMonthlyPoint[];
  products: AdminShopProduct[];
  kits: AdminKit[];
  orders: AdminOrder[];
  users: AdminUserProfile[];
  clubs: AdminClubSummary[];
  countries: AdminCountry[];
  guides: AdminGuide[];
  moderation: AdminModerationItem[];
  rewards: {
    config: Record<string, unknown>;
    periods: Array<{
      id: string;
      start_date: string;
      end_date: string;
      eligible_revenue: number;
      reward_pool: number;
      total_valid_points: number;
      distributed_amount: number;
      status: string;
    }>;
    suspectAccounts: Array<{
      user_id: string;
      eligible_points: number;
      invalid_points: number;
      status: string;
      user_name: string;
      user_email: string;
    }>;
  };
  ops: {
    reports: AdminOpsReport[];
    recentErrorsCount: number;
    featureFlags: Array<{
      flag_id: string;
      percentage: number;
      updated_at: string | null;
    }>;
    auditLogs: AdminAuditEntry[];
    stockMovements: AdminStockMovement[];
  };
}

export type AdminDrawerState =
  | { kind: 'closed' }
  | { kind: 'product'; product?: Partial<AdminShopProduct>; isNew?: boolean; sourceLabel?: string }
  | { kind: 'kit'; kit?: Partial<AdminKit>; preselectedProductIds?: string[]; isNew?: boolean; sourceLabel?: string }
  | { kind: 'order'; order: AdminOrder }
  | { kind: 'country'; country: AdminCountry }
  | { kind: 'guide'; guide?: Partial<AdminGuide>; isNew?: boolean; sourceLabel?: string }
  | { kind: 'user'; user: AdminUserProfile };
