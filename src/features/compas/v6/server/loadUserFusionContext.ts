import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { CompasActivity } from '../../engine/compasModel';
import type { InventoryMode, InventoryStatus } from '@/features/materiel/domain/inventory';
import { readTraveller } from '../../server/traveller';
import type {
  FusionShopCandidate,
  FusionUserGearItem,
  SocialGearListing,
  UserFusionContext,
} from '../types';

const VALID_ACTIVITIES = new Set<string>([
  'hiking',
  'trekking',
  'bivouac',
  'roadtrip',
  'cultural',
  'bushcraft',
  'cycling',
  'ski',
  'mountaineering',
  'climbing',
  'water',
  'citytrip',
  'beach',
  'vanlife',
  'running',
  'trail',
  'mixed',
]);

function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}
function num(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * Charge le contexte fusionnel complet de l'utilisateur connecté :
 * profil, ville/pays, historique de voyages, clubs, inventaire personnel (usure/entretien/péremption),
 * offres matériel de son réseau d'abonnés & clubs (prêt / location / vente), et catalogue boutique.
 * Dégrade toujours proprement (jamais d'exception non attrapée).
 */
export async function loadUserFusionContext(
  supabase: SupabaseClient,
  userId: string | null
): Promise<UserFusionContext> {
  // Catalogue boutique (utile même pour un visiteur non connecté)
  const shopPromise = supabase
    .from('shop_products')
    .select('id, slug, name, brand, category, weight_g, transaction_mode, price_eur, price_per_day, image_url')
    .eq('is_active', true)
    .limit(120)
    .then(
      ({ data }) =>
        ((data ?? []) as Array<Record<string, unknown>>).map<FusionShopCandidate>((r) => ({
          id: String(r.id),
          slug: str(r.slug),
          name: str(r.name) ?? 'Équipement',
          brand: str(r.brand),
          category: str(r.category),
          weightG: num(r.weight_g),
          mode:
            r.transaction_mode === 'location' ||
            r.transaction_mode === 'occasion' ||
            r.transaction_mode === 'enchere' ||
            r.transaction_mode === 'achat'
              ? r.transaction_mode
              : 'achat',
          priceEur: num(r.price_eur),
          pricePerDay: num(r.price_per_day),
          image: str(r.image_url),
        })),
      () => [] as FusionShopCandidate[]
    );

  if (!userId) {
    return {
      userId: null,
      displayName: null,
      homeCity: null,
      homeCountryCode: null,
      inferredProfile: 'touriste',
      inferredLevel: 'debut',
      favoriteActivities: [],
      recentDestinations: [],
      clubNames: [],
      inventory: [],
      socialListings: [],
      shopCatalog: await shopPromise,
    };
  }

  const [
    shopCatalog,
    profileRes,
    traveller,
    tripsRes,
    clubsRes,
    inventoryRes,
    followersRes,
    followingRes,
    hikeSessionsRes,
    carnetsRes,
    learningRes,
  ] = await Promise.all([
    shopPromise,
    supabase
      .from('public_profiles')
      .select('id, display_name, location')
      .eq('id', userId)
      .maybeSingle()
      .then((r) => r.data as Record<string, unknown> | null, () => null),
    readTraveller(supabase, userId).catch(() => null),
    supabase
      .from('trips')
      .select('destination_name, primary_activity')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(12)
      .then((r) => (r.data ?? []) as Array<Record<string, unknown>>, () => []),
    supabase
      .from('club_members')
      .select('club_id, clubs(name)')
      .eq('user_id', userId)
      .limit(10)
      .then((r) => (r.data ?? []) as Array<Record<string, unknown>>, () => []),
    supabase
      .from('product_ownership')
      .select(
        'id, name, brand, category, weight_g, condition, is_lent, status, maintenance_due_at, expiry_date, quantity'
      )
      .eq('user_id', userId)
      .limit(300)
      .then((r) => (r.data ?? []) as Array<Record<string, unknown>>, () => []),
    supabase
      .from('user_follows')
      .select('follower_id')
      .eq('following_id', userId)
      .limit(60)
      .then((r) => (r.data ?? []) as Array<{ follower_id: string }>, () => []),
    supabase
      .from('user_follows')
      .select('following_id')
      .eq('follower_id', userId)
      .limit(60)
      .then((r) => (r.data ?? []) as Array<{ following_id: string }>, () => []),
    supabase
      .from('hike_sessions')
      .select('id, distance_m, elevation_gain_m, duration_s, max_altitude_m, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30)
      .then((r) => (r.data ?? []) as Array<Record<string, unknown>>, () => []),
    supabase
      .from('carnets')
      .select('id')
      .eq('user_id', userId)
      .limit(40)
      .then((r) => (r.data ?? []) as Array<{ id: string }>, () => []),
    supabase
      .from('compas_user_learning_state')
      .select(
        'pace_up_factor, pace_up_var, pace_down_factor, pace_down_var, pack_sensitivity, calibration_sessions_count, linucb_a_inv, linucb_b, linucb_updates_count'
      )
      .eq('user_id', userId)
      .maybeSingle()
      .then((r) => r.data as Record<string, unknown> | null, () => null),
  ]);

  const inventory: FusionUserGearItem[] = inventoryRes.map((r) => ({
    id: String(r.id),
    name: str(r.name) ?? 'Objet',
    brand: str(r.brand),
    category: str(r.category),
    weightG: num(r.weight_g),
    condition: str(r.condition),
    status: (str(r.status) as InventoryStatus | null) ?? null,
    isLent: r.is_lent === true,
    maintenanceDueAt: str(r.maintenance_due_at),
    expiryDate: str(r.expiry_date),
    quantity: num(r.quantity) ?? 1,
  }));

  // Cercle social : abonnés + abonnements + co-membres de clubs
  const followerSet = new Set(followersRes.map((r) => r.follower_id).filter((id) => id && id !== userId));
  const followingSet = new Set(followingRes.map((r) => r.following_id).filter((id) => id && id !== userId));

  const myClubIds = clubsRes
    .map((c) => str(c.club_id))
    .filter((id): id is string => Boolean(id));
  const clubNameById = new Map<string, string>();
  for (const c of clubsRes) {
    const cid = str(c.club_id);
    const cl = c.clubs as { name?: unknown } | null | undefined;
    const cname = str(cl?.name);
    if (cid && cname) clubNameById.set(cid, cname);
  }

  const clubPeerClubMap = new Map<string, string>();
  if (myClubIds.length > 0) {
    const clubPeersRes = await supabase
      .from('club_members')
      .select('user_id, club_id')
      .in('club_id', myClubIds)
      .neq('user_id', userId)
      .limit(80)
      .then((r) => (r.data ?? []) as Array<{ user_id: string; club_id: string }>, () => []);
    for (const row of clubPeersRes) {
      if (row.user_id && !clubPeerClubMap.has(row.user_id)) {
        clubPeerClubMap.set(row.user_id, clubNameById.get(row.club_id) ?? 'Club LKDV');
      }
    }
  }

  const peerIds = Array.from(
    new Set([...followerSet, ...followingSet, ...clubPeerClubMap.keys()])
  ).slice(0, 100);

  let socialListings: SocialGearListing[] = [];
  if (peerIds.length > 0) {
    const [peerGearRes, peerProfilesRes] = await Promise.all([
      supabase
        .from('product_ownership')
        .select('id, user_id, name, brand, category, weight_g, condition, status, listing_mode, rental_price_cents')
        .in('user_id', peerIds)
        .in('listing_mode', ['pret', 'location', 'vente'])
        .limit(200)
        .then((r) => (r.data ?? []) as Array<Record<string, unknown>>, () => []),
      supabase
        .from('public_profiles')
        .select('id, display_name, avatar_url')
        .in('id', peerIds)
        .then((r) => (r.data ?? []) as Array<Record<string, unknown>>, () => []),
    ]);

    const profileMap = new Map(
      peerProfilesRes.map((p) => [
        String(p.id),
        { name: str(p.display_name) ?? 'Membre LKDV', avatar: str(p.avatar_url) },
      ])
    );

    socialListings = peerGearRes
      .filter((r) => {
        const st = str(r.status);
        return st !== 'en_pret' && st !== 'en_location' && st !== 'vendu';
      })
      .map<SocialGearListing>((r) => {
        const ownerId = String(r.user_id);
        const owner = profileMap.get(ownerId) ?? { name: 'Membre LKDV', avatar: null };
        const mode = (str(r.listing_mode) ?? 'pret') as Exclude<InventoryMode, 'personnel'>;
        const cents = num(r.rental_price_cents);
        const isClubPeer = !followerSet.has(ownerId) && !followingSet.has(ownerId) && clubPeerClubMap.has(ownerId);
        return {
          id: String(r.id),
          ownerId,
          ownerName: owner.name,
          ownerAvatar: owner.avatar,
          relation: followerSet.has(ownerId)
            ? 'abonne'
            : followingSet.has(ownerId)
              ? 'abonnement'
              : 'club',
          clubName: isClubPeer ? clubPeerClubMap.get(ownerId) ?? null : null,
          itemName: str(r.name) ?? 'Équipement',
          brand: str(r.brand),
          category: str(r.category),
          weightG: num(r.weight_g),
          condition: str(r.condition),
          listingMode: mode,
          priceEur: cents != null && cents > 0 ? Math.round(cents) / 100 : null,
        };
      });
  }

  // Activités favorites & calibration profil (touriste vs polyvalent vs aventurier)
  const actCounts = new Map<CompasActivity, number>();
  const recentDestinations: string[] = [];
  for (const t of tripsRes) {
    const dest = str(t.destination_name);
    if (dest && !recentDestinations.includes(dest)) recentDestinations.push(dest);
    const act = str(t.primary_activity);
    if (act && VALID_ACTIVITIES.has(act)) {
      const a = act as CompasActivity;
      actCounts.set(a, (actCounts.get(a) ?? 0) + 1);
    }
  }
  const favoriteActivities = [...actCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([a]) => a)
    .slice(0, 3);

  const clubNames = clubsRes
    .map((c) => {
      const cl = c.clubs as { name?: unknown } | null | undefined;
      return str(cl?.name);
    })
    .filter((n): n is string => Boolean(n));

  const outdoorGearCount = inventory.filter((it) =>
    /(tente|duvet|baton|bâton|crampon|piolet|frontale|rechaud|réchaud|sac de couchage|bivouac)/i.test(
      `${it.name} ${it.category ?? ''}`
    )
  ).length;
  const outdoorTripsCount = tripsRes.filter((t) =>
    ['hiking', 'trekking', 'bivouac', 'mountaineering', 'climbing', 'trail', 'ski'].includes(
      str(t.primary_activity) ?? ''
    )
  ).length;

  let inferredProfile: 'touriste' | 'polyvalent' | 'aventurier' = 'touriste';
  let inferredLevel: 'debut' | 'regulier' | 'aguerri' = 'debut';
  if (outdoorGearCount >= 4 || outdoorTripsCount >= 3 || clubNames.length > 0) {
    inferredProfile = 'aventurier';
    inferredLevel = outdoorTripsCount >= 5 || outdoorGearCount >= 8 ? 'aguerri' : 'regulier';
  } else if (outdoorGearCount >= 1 || tripsRes.length >= 1) {
    inferredProfile = 'polyvalent';
    inferredLevel = 'regulier';
  }

  // Synthèse physiologique légère depuis hike_sessions (Explorer v2)
  const nowMs = Date.now();
  let recentLoad7d = 0;
  let chronicLoad28d = 0;
  let maxAcclimatedAltM = 1200;
  for (const s of hikeSessionsRes) {
    const distKm = (num(s.distance_m) ?? 0) / 1000;
    const dplusM = num(s.elevation_gain_m) ?? 0;
    const durMin = (num(s.duration_s) ?? 0) / 60;
    const createdStr = str(s.created_at);
    const ageDays = createdStr ? (nowMs - Date.parse(createdStr)) / 86_400_000 : 30;
    const sessionLoad = Math.max(10, durMin * 0.65 + distKm * 3.2 + dplusM * 0.04);
    if (ageDays <= 7) recentLoad7d += sessionLoad;
    if (ageDays <= 28) chronicLoad28d += sessionLoad;
    if (ageDays <= 21) {
      const alt = num(s.max_altitude_m);
      if (alt != null && alt > maxAcclimatedAltM) maxAcclimatedAltM = alt;
    }
  }
  const atl = Math.round(recentLoad7d / 7);
  const ctl = Math.round(chronicLoad28d / 28);
  const tsb = ctl - atl;
  const acwr = ctl > 5 ? Number((atl / ctl).toFixed(2)) : 1.0;
  const readinessScore = Math.max(25, Math.min(100, Math.round(78 + tsb * 0.8)));

  // Synthèse matériel depuis product_ownership (Kit Studio)
  const hasTent = inventory.some((i) => /(tente|tarp|bivy)/i.test(`${i.name} ${i.category ?? ''}`) && !i.isLent);
  const hasBag = inventory.some((i) => /(duvet|sac de couchage)/i.test(`${i.name} ${i.category ?? ''}`) && !i.isLent);
  const wornOutItems = inventory
    .filter((i) => i.condition === 'a_remplacer' || i.condition === 'hs' || i.condition === 'use')
    .map((i) => ({
      itemId: i.id,
      label: i.name,
      wearRatio: i.condition === 'hs' || i.condition === 'a_remplacer' ? 0.95 : 0.78,
      critical: i.condition === 'hs' || i.condition === 'a_remplacer',
    }));
  const ownedTotalG = inventory
    .filter((i) => !i.isLent && i.weightG != null && i.weightG > 0)
    .slice(0, 12)
    .reduce((acc, i) => acc + (i.weightG ?? 0), 0);
  const basePackKg = ownedTotalG > 1200 ? Number(Math.min(14, ownedTotalG / 1000).toFixed(1)) : 5.5;

  const learningState = learningRes
    ? {
        solverVersion: 'brain-v6.1',
        paceUpFactor: num(learningRes.pace_up_factor) ?? 1.0,
        paceUpVar: num(learningRes.pace_up_var) ?? 0.04,
        paceDownFactor: num(learningRes.pace_down_factor) ?? 1.0,
        paceDownVar: num(learningRes.pace_down_var) ?? 0.04,
        packSensitivity: num(learningRes.pack_sensitivity) ?? 1.0,
        calibrationSessionsCount: num(learningRes.calibration_sessions_count) ?? 0,
        linucbAInv: Array.isArray(learningRes.linucb_a_inv)
          ? (learningRes.linucb_a_inv as number[][])
          : [],
        linucbB: Array.isArray(learningRes.linucb_b) ? (learningRes.linucb_b as number[]) : [],
        linucbUpdatesCount: num(learningRes.linucb_updates_count) ?? 0,
        recentEtaMaeRatio: 0.08,
      }
    : undefined;

  return {
    userId,
    displayName: str(profileRes?.display_name),
    homeCity: str(profileRes?.location),
    homeCountryCode: traveller?.residence ?? 'FR',
    inferredProfile,
    inferredLevel,
    favoriteActivities,
    recentDestinations,
    clubNames,
    inventory,
    socialListings,
    shopCatalog,
    physiology: {
      source: hikeSessionsRes.length > 0 ? 'explorer_v2' : 'cold_start_prior',
      sessionCount: hikeSessionsRes.length,
      ctl,
      atl,
      tsb,
      acwr,
      readinessScore,
      acclimatizedAltitudeM: maxAcclimatedAltM,
      bodyMassKg: 72,
      rehabPainHigh: false,
      hardVetoes: [],
    },
    gearSummary: {
      basePackKg,
      bivouacCapable: hasTent && hasBag,
      sleepingBagComfortC: hasBag ? 5 : null,
      sleepingBagLimitC: hasBag ? 0 : null,
      waterCarryCapacityL: 2.5,
      wornOutItems,
    },
    carnetsCount: carnetsRes.length,
    learningState,
  };
}
