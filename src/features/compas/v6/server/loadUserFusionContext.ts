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

  const [shopCatalog, profileRes, traveller, tripsRes, clubsRes, inventoryRes, followersRes, followingRes] =
    await Promise.all([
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
  };
}
