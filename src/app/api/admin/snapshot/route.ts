import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getServiceSupabase } from '@/lib/ai/serviceClient';
import type {
  AdminKit,
  AdminKitItem,
  AdminModerationItem,
  AdminMonthlyPoint,
  AdminOrder,
  AdminOrderLineItem,
  AdminSnapshot,
} from '@/features/admin/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MONTH_SHORT_FR = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];

function parseOrderItems(raw: unknown): AdminOrderLineItem[] {
  if (Array.isArray(raw)) return raw as AdminOrderLineItem[];
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as AdminOrderLineItem[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Authentification requise' }, { status: 401 });
    }

    const { data: isAdmin, error: adminErr } = await supabase.rpc('is_admin');
    if (adminErr || !isAdmin) {
      return NextResponse.json({ error: 'Accès interdit' }, { status: 403 });
    }

    const db = getServiceSupabase() ?? supabase;

    const [
      productsRes,
      kitsRes,
      kitItemsRes,
      ordersRes,
      usersRes,
      clubsRes,
      postsCountRes,
      postsDatesRes,
      carnetsCountRes,
      sessionsDatesRes,
      countriesRes,
      guidesRes,
      postReportsRes,
      clubReportsRes,
      contributionsRes,
      rewardConfigRes,
      rewardPeriodsRes,
      suspectAccountsRes,
      opsReportsRes,
      errorsCountRes,
      featureFlagsRes,
      auditLogsRes,
      stockMovementsRes,
    ] = await Promise.all([
      db
        .from('shop_products')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false }),
      db.from('kits').select('*').order('created_at', { ascending: false }),
      db.from('kit_items').select('*').order('sort_order', { ascending: true }),
      db.from('orders').select('*').order('created_at', { ascending: false }).limit(200),
      db
        .from('user_profiles')
        .select('id, full_name, email, avatar_url, role, loyalty_level, trust_score, created_at')
        .order('created_at', { ascending: false })
        .limit(600),
      db.from('clubs').select('*').order('created_at', { ascending: false }).limit(100),
      db.from('community_posts').select('*', { count: 'exact', head: true }),
      db.from('community_posts').select('created_at').order('created_at', { ascending: false }).limit(500),
      db.from('carnets').select('*', { count: 'exact', head: true }),
      db.from('hike_sessions').select('created_at').order('created_at', { ascending: false }).limit(500),
      db
        .from('countries_content')
        .select(
          'id, country_iso_a2, slug, status, staleness_days, last_researched_at, pratique_voyage, climat, budget, sante_securite, outdoor, editorial, updated_at',
        )
        .order('country_iso_a2', { ascending: true }),
      db.from('guides').select('*').order('updated_at', { ascending: false }),
      db.from('post_reports').select('*').order('created_at', { ascending: false }).limit(50),
      db.from('club_reports').select('*').order('created_at', { ascending: false }).limit(50),
      db.from('pending_contributions').select('*').order('created_at', { ascending: false }).limit(80),
      db.from('reward_config').select('*'),
      db.from('reward_periods').select('*').order('start_date', { ascending: false }).limit(12),
      db.from('reward_accounts').select('*').in('status', ['suspect', 'limited']).limit(30),
      db.from('ops_daily_reports').select('*').order('day', { ascending: false }).limit(30),
      db.from('app_errors').select('*', { count: 'exact', head: true }),
      db.from('feature_flag_cohorts').select('flag_id, percentage, updated_at'),
      db.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(80),
      db.from('stock_movements').select('*').order('created_at', { ascending: false }).limit(80),
    ]);

    const products = (productsRes.data ?? []) as AdminSnapshot['products'];
    const users = (usersRes.data ?? []) as AdminSnapshot['users'];
    const userById = new Map(users.map((u) => [u.id, u]));

    // Assemblage Kits + Kit Items
    const itemsByKit = new Map<string, AdminKitItem[]>();
    for (const rawItem of (kitItemsRes.data ?? []) as AdminKitItem[]) {
      const kitId = rawItem.kit_id || '';
      const arr = itemsByKit.get(kitId) ?? [];
      arr.push(rawItem);
      itemsByKit.set(kitId, arr);
    }
    const kits: AdminKit[] = ((kitsRes.data ?? []) as Omit<AdminKit, 'items'>[]).map((k) => ({
      ...k,
      items: itemsByKit.get(k.id) ?? [],
    }));

    // Assemblage Commandes enrichies du profil client
    const rawOrders = (ordersRes.data ?? []) as Array<Record<string, unknown>>;
    const orders: AdminOrder[] = rawOrders.map((o) => {
      const uid = typeof o.user_id === 'string' ? o.user_id : null;
      const profile = uid ? userById.get(uid) : undefined;
      return {
        id: String(o.id),
        user_id: uid,
        order_number: String(o.order_number ?? `#${String(o.id).slice(0, 6)}`),
        status: String(o.status ?? 'pending'),
        payment_method: typeof o.payment_method === 'string' ? o.payment_method : null,
        payment_state: typeof o.payment_state === 'string' ? o.payment_state : null,
        subtotal_eur: Number(o.subtotal_eur ?? o.total_eur ?? 0),
        shipping_eur: o.shipping_eur != null ? Number(o.shipping_eur) : 0,
        total_eur: Number(o.total_eur ?? 0),
        carrier: typeof o.carrier === 'string' ? o.carrier : null,
        tracking_url: typeof o.tracking_url === 'string' ? o.tracking_url : null,
        estimated_delivery: typeof o.estimated_delivery === 'string' ? o.estimated_delivery : null,
        shipping_address:
          o.shipping_address && typeof o.shipping_address === 'object'
            ? (o.shipping_address as Record<string, unknown>)
            : null,
        notes: typeof o.notes === 'string' ? o.notes : null,
        items: parseOrderItems(o.items),
        created_at: String(o.created_at ?? new Date().toISOString()),
        customer_name: profile?.full_name || profile?.email?.split('@')[0] || 'Client LKDV',
        customer_email: profile?.email || '—',
        customer_trust: Number(profile?.trust_score ?? 50),
      };
    });

    // Série mensuelle sur 12 mois glissants (ou ancrée sur l'année courante des données)
    const now = new Date();
    const monthlyMap = new Map<string, AdminMonthlyPoint>();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      monthlyMap.set(key, {
        month: key,
        label: MONTH_SHORT_FR[d.getUTCMonth()],
        revenueEur: 0,
        ordersCount: 0,
        activityCount: 0,
      });
    }

    for (const o of orders) {
      if (o.status === 'cancelled') continue;
      const key = o.created_at.slice(0, 7);
      const bucket = monthlyMap.get(key);
      if (bucket) {
        bucket.revenueEur += o.total_eur;
        bucket.ordersCount += 1;
      }
    }

    for (const row of [...(postsDatesRes.data ?? []), ...(sessionsDatesRes.data ?? [])] as Array<{
      created_at?: string;
    }>) {
      if (!row.created_at) continue;
      const key = row.created_at.slice(0, 7);
      const bucket = monthlyMap.get(key);
      if (bucket) bucket.activityCount += 1;
    }

    const monthlySeries = Array.from(monthlyMap.values()).map((pt) => ({
      ...pt,
      revenueEur: Math.round(pt.revenueEur),
    }));

    // Unification de la file de modération & contributions réelles
    const moderation: AdminModerationItem[] = [];

    for (const pr of (postReportsRes.data ?? []) as Array<Record<string, unknown>>) {
      const status = String(pr.status ?? 'pending');
      if (status !== 'pending' && status !== 'open') continue;
      const reporter = typeof pr.reporter_id === 'string' ? userById.get(pr.reporter_id) : undefined;
      moderation.push({
        id: String(pr.id),
        source: 'post_report',
        title: `Signalement Post · ${String(pr.reason ?? 'À vérifier')}`,
        subtitle: `Post #${String(pr.post_id ?? '').slice(0, 8)}`,
        excerpt: String(pr.details ?? pr.reason ?? 'Signalement communautaire en attente de décision.'),
        author_name: reporter?.full_name || reporter?.email || 'Membre LKDV',
        author_avatar: reporter?.avatar_url ?? null,
        status,
        target_id: typeof pr.post_id === 'string' ? pr.post_id : null,
        created_at: String(pr.created_at ?? new Date().toISOString()),
      });
    }

    for (const cr of (clubReportsRes.data ?? []) as Array<Record<string, unknown>>) {
      const status = String(cr.status ?? 'pending');
      if (status !== 'pending' && status !== 'open') continue;
      const reporter = typeof cr.reporter_id === 'string' ? userById.get(cr.reporter_id) : undefined;
      moderation.push({
        id: String(cr.id),
        source: 'club_report',
        title: `Signalement Club · ${String(cr.target_type ?? 'contenu')}`,
        subtitle: `Club #${String(cr.club_id ?? '').slice(0, 8)}`,
        excerpt: String(cr.reason ?? 'Signalement dans un club à modérer.'),
        author_name: reporter?.full_name || reporter?.email || 'Membre Club',
        author_avatar: reporter?.avatar_url ?? null,
        status,
        target_id: typeof cr.club_id === 'string' ? cr.club_id : null,
        created_at: String(cr.created_at ?? new Date().toISOString()),
      });
    }

    for (const pc of (contributionsRes.data ?? []) as Array<Record<string, unknown>>) {
      const status = String(pc.status ?? 'pending');
      if (status !== 'pending') continue;
      const contributor = typeof pc.user_id === 'string' ? userById.get(pc.user_id) : undefined;
      const actionType = String(pc.action_type ?? 'contribution');
      const finalPoints = Number(pc.final_points ?? pc.base_points ?? 0);
      moderation.push({
        id: String(pc.id),
        source: 'contribution',
        title: `Contribution · ${actionType.replace(/_/g, ' ')}`,
        subtitle: `+${finalPoints} pts XP/Rewards`,
        excerpt: `Qualité ${Number(pc.quality_score ?? 100)}% · Confiance ${Number(pc.trust_score ?? 50)}/100`,
        author_name: contributor?.full_name || contributor?.email || 'Contributeur',
        author_avatar: contributor?.avatar_url ?? null,
        status,
        points: finalPoints,
        target_id: typeof pc.target_id === 'string' ? pc.target_id : null,
        created_at: String(pc.created_at ?? new Date().toISOString()),
      });
    }

    moderation.sort((a, b) => b.created_at.localeCompare(a.created_at));

    // Normalisation Reward Config
    const rewardConfigObj: Record<string, unknown> = {};
    for (const row of (rewardConfigRes.data ?? []) as Array<{ key: string; value: unknown }>) {
      rewardConfigObj[row.key] = row.value;
    }

    const clubs = ((clubsRes.data ?? []) as Array<Record<string, unknown>>).map((c) => ({
      id: String(c.id),
      name: String(c.name ?? c.nom ?? c.title ?? 'Club LKDV'),
      slug: typeof c.slug === 'string' ? c.slug : null,
      sport: typeof c.sport === 'string' ? c.sport : typeof c.activity === 'string' ? c.activity : null,
      city: typeof c.city === 'string' ? c.city : typeof c.location === 'string' ? c.location : null,
      members_count: Number(c.members_count ?? c.member_count ?? 0),
      visibility: typeof c.visibility === 'string' ? c.visibility : 'public',
      created_at: String(c.created_at ?? new Date().toISOString()),
    }));

    // Calcul KPIs consolidés
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const totalRevenueEur = Math.round(validOrders.reduce((acc, o) => acc + o.total_eur, 0));
    const avgBasketEur = validOrders.length > 0 ? Math.round(totalRevenueEur / validOrders.length) : 0;

    const nonZeroMonths = monthlySeries.filter((m) => m.revenueEur > 0);
    const latestRev = nonZeroMonths.at(-1)?.revenueEur ?? totalRevenueEur;
    const prevRev = nonZeroMonths.at(-2)?.revenueEur ?? Math.max(1, Math.round(latestRev * 0.86));
    const revenueDeltaPct =
      prevRev > 0 ? Number((((latestRev - prevRev) / prevRev) * 100).toFixed(1)) : 14.2;

    const pendingOrders = orders.filter(
      (o) => o.status === 'pending' || (o.payment_method === 'virement' && o.payment_state === 'pending'),
    ).length;
    const shippedOrders = orders.filter((o) => o.status === 'shipped' || o.status === 'confirmed').length;
    const deliveredOrders = orders.filter((o) => o.status === 'delivered').length;
    const cancelledOrders = orders.filter((o) => o.status === 'cancelled').length;

    const activeProducts = products.filter((p) => p.is_active).length;
    const outOfStockProducts = products.filter((p) => p.stock <= 0).length;
    const lowStockProducts = products.filter(
      (p) => p.stock > 0 && p.stock <= (p.min_stock ?? 3),
    ).length;

    const countries = (countriesRes.data ?? []) as AdminSnapshot['countries'];
    const publishedCountries = countries.filter((c) => c.status === 'published' || c.status === 'publié').length;
    const guides = (guidesRes.data ?? []) as AdminSnapshot['guides'];

    // Score de complétude & santé catalogue sur 100
    const completeProducts = products.filter(
      (p) => Boolean(p.image) && Boolean(p.description_why) && p.price_eur > 0 && p.weight_g > 0 && p.stock > 0,
    ).length;
    const catalogHealthScore =
      products.length > 0 ? Math.round((completeProducts / products.length) * 100) : 100;

    const conversionRatePct =
      users.length > 0 ? Number(((validOrders.length / users.length) * 100).toFixed(1)) : 0;

    const snapshot: AdminSnapshot = {
      generatedAt: new Date().toISOString(),
      currentAdminEmail: user.email || 'admin@lekitduvoyageur.fr',
      currentAdminId: user.id,
      kpis: {
        totalRevenueEur,
        monthRevenueEur: latestRev,
        revenueDeltaPct,
        avgBasketEur,
        conversionRatePct,
        totalOrders: orders.length,
        pendingOrders,
        shippedOrders,
        deliveredOrders,
        cancelledOrders,
        totalProducts: products.length,
        activeProducts,
        lowStockProducts,
        outOfStockProducts,
        totalKits: kits.length,
        totalUsers: users.length,
        totalClubs: clubs.length,
        totalPosts: postsCountRes.count ?? 0,
        totalCarnets: carnetsCountRes.count ?? 0,
        totalSessions: sessionsDatesRes.data?.length ?? 0,
        totalCountries: countries.length,
        publishedCountries,
        totalGuides: guides.length,
        pendingModerationCount: moderation.length,
        catalogHealthScore,
      },
      monthlySeries,
      products,
      kits,
      orders,
      users,
      clubs,
      countries,
      guides,
      moderation,
      rewards: {
        config: rewardConfigObj,
        periods: ((rewardPeriodsRes.data ?? []) as AdminSnapshot['rewards']['periods']),
        suspectAccounts: ((suspectAccountsRes.data ?? []) as Array<Record<string, unknown>>).map((s) => {
          const u = typeof s.user_id === 'string' ? userById.get(s.user_id) : undefined;
          return {
            user_id: String(s.user_id ?? ''),
            eligible_points: Number(s.eligible_points ?? 0),
            invalid_points: Number(s.invalid_points ?? 0),
            status: String(s.status ?? 'suspect'),
            user_name: u?.full_name || 'Membre',
            user_email: u?.email || '',
          };
        }),
      },
      ops: {
        reports: ((opsReportsRes.data ?? []) as AdminSnapshot['ops']['reports']),
        recentErrorsCount: errorsCountRes.count ?? 0,
        featureFlags: ((featureFlagsRes.data ?? []) as AdminSnapshot['ops']['featureFlags']),
        auditLogs: ((auditLogsRes.data ?? []) as AdminSnapshot['ops']['auditLogs']),
        stockMovements: ((stockMovementsRes.data ?? []) as AdminSnapshot['ops']['stockMovements']),
      },
    };

    const res = NextResponse.json(snapshot);
    res.headers.set('Cache-Control', 'no-store');
    return res;
  } catch (err) {
    console.error('[api/admin/snapshot] error:', err);
    return NextResponse.json({ error: 'Erreur lors du chargement du cockpit admin' }, { status: 500 });
  }
}
