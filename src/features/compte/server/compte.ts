import type { SupabaseClient } from '@supabase/supabase-js';
import {
  mergeSportProfilePreferences,
  normalizeSportProfilePreferences,
  type SportProfilePreferences,
  type SportProfilePreferencesPatch,
} from '@/features/community/g01/sportProfile';

/**
 * Drawer Compte — commandes, notifications, réglages, profil, partage.
 *
 * Toutes les lectures sont bornées à `auth.uid()` par la RLS et par un filtre
 * `user_id` explicite. Une valeur absente reste `null` : l'UI affiche
 * « non renseigné », jamais une valeur de démonstration.
 */

export type OrderStage = 'confirmed' | 'prepared' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderItem {
  title: string;
  qty: number;
  imageUrl: string | null;
  unitCents: number | null;
}

export interface OrderSummary {
  id: string;
  reference: string;
  createdAt: string;
  status: OrderStage;
  rawStatus: string;
  totalCents: number;
  items: OrderItem[];
  trackingUrl: string | null;
  carrier: string | null;
  estimatedDelivery: string | null;
  shippingCity: string | null;
  shippingCountry: string | null;
  paymentMethod: string | null;
}

export type NotificationGroup = 'social' | 'loans' | 'orders' | 'system';

export interface NotificationActor {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string | null;
  following: boolean;
}

export interface NotificationTarget {
  type: string;
  id: string;
  title: string;
  imageUrl: string | null;
}

export type NotificationActionKind =
  | 'post'
  | 'carnet'
  | 'profile'
  | 'orders'
  | 'loans'
  | 'badge'
  | 'challenge'
  | 'settings';

export interface NotificationAction {
  kind: NotificationActionKind;
  id: string | null;
}

export interface NotificationItem {
  id: string;
  type: string;
  group: NotificationGroup;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
  link: string | null;
  actor: NotificationActor | null;
  count: number;
  target: NotificationTarget | null;
  action: NotificationAction | null;
  unread: boolean;
}

export interface ProfileLink {
  label: string;
  url: string;
}

export interface NotificationPrefs {
  social: boolean;
  loans: boolean;
  orders: boolean;
  system: boolean;
  quietHours: boolean;
  kudos?: boolean;
  comments?: boolean;
  segmentsPr?: boolean;
  challenges?: boolean;
  clubEvents?: boolean;
  gearMileageAlerts?: boolean;
  activityDigest?: boolean;
  quietHoursStart?: string | null;
  quietHoursEnd?: string | null;
}

export interface ProfileSettings {
  id: string;
  email: string;
  name: string;
  handle: string;
  bio: string;
  location: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  links: ProfileLink[];
  visibility: 'public' | 'prive';
  defaultOutingVisibility: 'private' | 'followers' | 'public' | 'collective_anonymized';
  shareClubLocation?: boolean;
  notificationPrefs: NotificationPrefs;
  sportProfilePrefs: SportProfilePreferences;
  twoFaEnabled: boolean;
}

export interface ShareStats {
  views7d: number;
  views30d: number;
  url: string;
}

const ORDER_STAGES: Record<string, OrderStage> = {
  pending: 'confirmed',
  paid: 'confirmed',
  confirmed: 'confirmed',
  preparing: 'prepared',
  prepared: 'prepared',
  packed: 'prepared',
  shipped: 'shipped',
  in_transit: 'shipped',
  delivered: 'delivered',
  completed: 'delivered',
  cancelled: 'cancelled',
  canceled: 'cancelled',
  refunded: 'cancelled',
};

const ORDER_LABELS: Record<OrderStage, string> = {
  confirmed: 'Confirmée',
  prepared: 'Préparée',
  shipped: 'Expédiée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
};

export function orderStage(raw: string | null | undefined): OrderStage {
  const key = (raw ?? '').trim().toLowerCase();
  return ORDER_STAGES[key] ?? 'confirmed';
}

export function orderStageLabel(stage: OrderStage): string {
  return ORDER_LABELS[stage];
}

export const ORDER_STEPS: Array<{ id: OrderStage; label: string }> = [
  { id: 'confirmed', label: 'Confirmée' },
  { id: 'prepared', label: 'Préparée' },
  { id: 'shipped', label: 'Expédiée' },
  { id: 'delivered', label: 'Livrée' },
];

export function notificationGroup(type: string, stored: string | null): NotificationGroup {
  // La colonne `group` a longtemps eu `system` par défaut : on ne fait
  // confiance à une valeur stockée que si elle est réellement discriminante.
  if (stored === 'social' || stored === 'loans' || stored === 'orders') {
    return stored;
  }
  const value = type.toLowerCase();
  if (
    value.includes('follow') ||
    value.includes('like') ||
    value.includes('comment') ||
    value.includes('post') ||
    value.includes('mention') ||
    value.includes('group') ||
    value.includes('carnet') ||
    value.includes('repost') ||
    value.includes('trip')
  ) {
    return 'social';
  }
  if (value.includes('loan') || value.includes('pret') || value.includes('materiel') || value.includes('gear')) {
    return 'loans';
  }
  if (value.includes('order') || value.includes('commande') || value.includes('shipping') || value.includes('payment') || value.includes('checkout')) {
    return 'orders';
  }
  return 'system';
}

export function isMessageNotification(type: string): boolean {
  return type === 'new_message' || type === 'group_message' || type === 'digest';
}

function actionForNotification(
  type: string,
  relatedType: string,
  relatedId: string,
  actorId: string
): NotificationAction | null {
  const id = relatedId || null;
  if (type.startsWith('post_') || relatedType === 'community_post' || relatedType === 'post') {
    return { kind: 'post', id };
  }
  if (type.startsWith('carnet_') || relatedType === 'carnet') return { kind: 'carnet', id };
  if (type.includes('follow')) return { kind: 'profile', id: actorId || id };
  if (type.startsWith('order_')) return { kind: 'orders', id };
  if (type.startsWith('loan_')) return { kind: 'loans', id };
  if (type === 'badge_earned') return { kind: 'badge', id };
  if (type === 'challenge_completed') return { kind: 'challenge', id };
  return null;
}

function numeric(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function parseLinks(raw: unknown): ProfileLink[] {
  if (!Array.isArray(raw)) return [];
  const links: ProfileLink[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const row = entry as Record<string, unknown>;
    const url = text(row.url).trim();
    if (!/^https?:\/\//i.test(url)) continue;
    links.push({ label: text(row.label).slice(0, 40) || 'Lien', url: url.slice(0, 300) });
    if (links.length === 3) break;
  }
  return links;
}

const DEFAULT_PREFS: NotificationPrefs = {
  social: true,
  loans: true,
  orders: true,
  system: true,
  quietHours: false,
  kudos: true,
  comments: true,
  segmentsPr: true,
  challenges: true,
  clubEvents: true,
  gearMileageAlerts: true,
  activityDigest: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:00',
};

function clockOrNull(value: unknown, fallback: string): string | null {
  if (value === null) return null;
  if (typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

function parsePrefs(raw: unknown): NotificationPrefs {
  if (!raw || typeof raw !== 'object') return DEFAULT_PREFS;
  const row = raw as Record<string, unknown>;
  return {
    social: row.social !== false,
    loans: row.loans !== false,
    orders: row.orders !== false,
    system: row.system !== false,
    quietHours: row.quietHours === true,
    kudos: row.kudos !== false,
    comments: row.comments !== false,
    segmentsPr: row.segmentsPr !== false,
    challenges: row.challenges !== false,
    clubEvents: row.clubEvents !== false,
    gearMileageAlerts: row.gearMileageAlerts !== false,
    activityDigest: row.activityDigest === true,
    quietHoursStart: clockOrNull(row.quietHoursStart, '22:00'),
    quietHoursEnd: clockOrNull(row.quietHoursEnd, '07:00'),
  };
}

export async function loadOrders(supabase: SupabaseClient, userId: string): Promise<OrderSummary[]> {
  const { data } = await supabase
    .from('orders')
    .select(
      'id,order_number,status,total_eur,created_at,items,tracking_url,carrier,estimated_delivery,shipping_address,payment_method'
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  return ((data ?? []) as Array<Record<string, unknown>>).map((row) => {
    const itemsRaw = Array.isArray(row.items) ? row.items : [];
    const items: OrderItem[] = itemsRaw.map((entry) => {
      const item = (entry ?? {}) as Record<string, unknown>;
      return {
        title: text(item.name) || text(item.title) || text(item.product_name) || 'Article',
        qty: Math.max(1, Math.round(numeric(item.quantity ?? item.qty ?? 1))),
        imageUrl: text(item.image_url) || text(item.image) || null,
        unitCents:
          item.unit_price_eur === undefined
            ? null
            : Math.round(numeric(item.unit_price_eur) * 100),
      };
    });
    const address = (row.shipping_address ?? {}) as Record<string, unknown>;
    const rawStatus = text(row.status) || 'confirmed';
    return {
      id: String(row.id),
      reference: text(row.order_number) || String(row.id).slice(0, 8).toUpperCase(),
      createdAt: text(row.created_at),
      status: orderStage(rawStatus),
      rawStatus,
      totalCents: Math.round(numeric(row.total_eur) * 100),
      items,
      trackingUrl: text(row.tracking_url) || null,
      carrier: text(row.carrier) || null,
      estimatedDelivery: text(row.estimated_delivery) || null,
      shippingCity: text(address.ville) || text(address.city) || null,
      shippingCountry: text(address.pays) || text(address.country) || null,
      paymentMethod: text(row.payment_method) || null,
    } satisfies OrderSummary;
  });
}

export async function loadNotifications(
  supabase: SupabaseClient,
  userId: string
): Promise<{ notifications: NotificationItem[]; unread: number }> {
  const filtered = () =>
    supabase
      .from('notifications')
      .select('id,type,title,message,read,read_at,created_at,link,"group",actor_id,related_type,related_id,group_count')
      .eq('user_id', userId)
      .not('type', 'in', '("new_message","group_message","digest")');

  const [{ data }, { count }] = await Promise.all([
    filtered().order('created_at', { ascending: false }).limit(80),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('read', false)
      .not('type', 'in', '("new_message","group_message","digest")'),
  ]);

  const rows = (data ?? []) as Array<Record<string, unknown>>;
  const actorIds = [...new Set(rows.map((row) => text(row.actor_id)).filter(Boolean))];
  const postIds = [
    ...new Set(
      rows
        .filter((row) => {
          const type = text(row.type);
          const related = text(row.related_type);
          return type.startsWith('post_') || related === 'community_post' || related === 'post';
        })
        .map((row) => text(row.related_id))
        .filter(Boolean)
    ),
  ];
  const carnetIds = [
    ...new Set(
      rows
        .filter((row) => text(row.type).startsWith('carnet_') || text(row.related_type) === 'carnet')
        .map((row) => text(row.related_id))
        .filter(Boolean)
    ),
  ];

  const [actorRes, followRes, postRes, carnetRes] = await Promise.all([
    actorIds.length
      ? supabase.from('public_profiles').select('id,full_name,handle,avatar_url').in('id', actorIds)
      : Promise.resolve({ data: [] as Array<Record<string, unknown>> }),
    actorIds.length
      ? supabase
          .from('user_follows')
          .select('following_id')
          .eq('follower_id', userId)
          .in('following_id', actorIds)
      : Promise.resolve({ data: [] as Array<Record<string, unknown>> }),
    postIds.length
      ? supabase.from('community_posts').select('id,title,content,image_url,media_urls').in('id', postIds)
      : Promise.resolve({ data: [] as Array<Record<string, unknown>> }),
    carnetIds.length
      ? supabase.from('carnets').select('id,title,cover_image').in('id', carnetIds)
      : Promise.resolve({ data: [] as Array<Record<string, unknown>> }),
  ]);

  const following = new Set(
    ((followRes.data ?? []) as Array<Record<string, unknown>>).map((row) => text(row.following_id))
  );
  const actors = new Map<string, NotificationActor>(
    ((actorRes.data ?? []) as Array<Record<string, unknown>>).map((row) => {
      const id = text(row.id);
      return [
        id,
        {
          id,
          name: text(row.full_name) || text(row.handle) || 'Voyageur',
          handle: text(row.handle),
          avatarUrl: text(row.avatar_url) || null,
          following: following.has(id),
        },
      ];
    })
  );
  const posts = new Map(
    ((postRes.data ?? []) as Array<Record<string, unknown>>).map((row) => {
      const media = Array.isArray(row.media_urls) ? row.media_urls : [];
      return [
        text(row.id),
        {
          title: text(row.title) || text(row.content).slice(0, 80) || 'Publication',
          imageUrl: text(row.image_url) || text(media[0]) || null,
        },
      ];
    })
  );
  const carnets = new Map(
    ((carnetRes.data ?? []) as Array<Record<string, unknown>>).map((row) => [
      text(row.id),
      { title: text(row.title) || 'Carnet', imageUrl: text(row.cover_image) || null },
    ])
  );

  const notifications: NotificationItem[] = rows.map((row) => {
    const type = text(row.type);
    const actorId = text(row.actor_id);
    const relatedType = text(row.related_type);
    const relatedId = text(row.related_id);
    const action = actionForNotification(type, relatedType, relatedId, actorId);
    let target: NotificationTarget | null = null;
    if (action?.kind === 'post' && relatedId) {
      const post = posts.get(relatedId);
      target = { type: 'post', id: relatedId, title: post?.title || 'Publication', imageUrl: post?.imageUrl || null };
    } else if (action?.kind === 'carnet' && relatedId) {
      const carnet = carnets.get(relatedId);
      target = { type: 'carnet', id: relatedId, title: carnet?.title || 'Carnet', imageUrl: carnet?.imageUrl || null };
    }
    const read = row.read === true;
    return {
      id: text(row.id),
      type,
      group: notificationGroup(type, text(row.group) || null),
      title: text(row.title) || 'Notification',
      message: text(row.message),
      readAt: text(row.read_at) || (read ? text(row.created_at) : null),
      createdAt: text(row.created_at),
      link: text(row.link) || null,
      actor: actorId ? actors.get(actorId) ?? null : null,
      count: Math.max(1, numeric(row.group_count)),
      target,
      action,
      unread: !read,
    };
  });

  return { notifications, unread: count ?? notifications.filter((item) => item.unread).length };
}

export async function markNotificationsRead(
  supabase: SupabaseClient,
  userId: string,
  ids: string[]
): Promise<void> {
  const now = new Date().toISOString();
  if (ids.length === 0) return;
  const { error } = await supabase
    .from('notifications')
    .update({ read: true, read_at: now })
    .eq('user_id', userId)
    .in('id', ids);
  if (error) throw error;
}

export async function markAllNotificationsRead(
  supabase: SupabaseClient,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ read: true, read_at: new Date().toISOString() })
    .eq('user_id', userId)
    .eq('read', false);
  if (error) throw error;
}

const VALID_DEFAULT_OUTING_VISIBILITIES = new Set<ProfileSettings['defaultOutingVisibility']>([
  'private',
  'followers',
  'public',
  'collective_anonymized',
]);

function parseDefaultOutingVisibility(raw: unknown): ProfileSettings['defaultOutingVisibility'] {
  const value = text(raw);
  return VALID_DEFAULT_OUTING_VISIBILITIES.has(
    value as ProfileSettings['defaultOutingVisibility']
  )
    ? (value as ProfileSettings['defaultOutingVisibility'])
    : 'private';
}

const PROFILE_SELECT_FULL =
  'id,email,full_name,handle,bio,location,avatar_url,cover_url,links,profile_visibility,share_club_location,default_outing_visibility,notification_prefs,sport_profile_prefs,two_fa_enabled';
const PROFILE_SELECT_CLUB_LOC =
  'id,email,full_name,handle,bio,location,avatar_url,cover_url,links,profile_visibility,share_club_location,notification_prefs,two_fa_enabled';
const PROFILE_SELECT_BASE =
  'id,email,full_name,handle,bio,location,avatar_url,cover_url,links,profile_visibility,notification_prefs,two_fa_enabled';

type ProfileSchemaTier = 'full' | 'club_loc' | 'base';
const SHOULD_CACHE_SCHEMA =
  process.env.NODE_ENV !== 'test' && !process.env.VITEST;
let cachedProfileSchemaTier: ProfileSchemaTier | null = null;

function asObjectRecord(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
}

export async function loadProfileSettings(
  supabase: SupabaseClient,
  userId: string,
  email: string
): Promise<ProfileSettings> {
  const startTier: ProfileSchemaTier =
    (SHOULD_CACHE_SCHEMA && cachedProfileSchemaTier) || 'full';

  const selectFor = (tier: ProfileSchemaTier) =>
    tier === 'full'
      ? PROFILE_SELECT_FULL
      : tier === 'club_loc'
        ? PROFILE_SELECT_CLUB_LOC
        : PROFILE_SELECT_BASE;

  let activeTier: ProfileSchemaTier = startTier;
  let result = await supabase
    .from('user_profiles')
    .select(selectFor(activeTier))
    .eq('id', userId)
    .maybeSingle();

  if (result.error?.code === '42703' && activeTier === 'full') {
    activeTier = 'club_loc';
    result = await supabase
      .from('user_profiles')
      .select(PROFILE_SELECT_CLUB_LOC)
      .eq('id', userId)
      .maybeSingle();
  }

  if (result.error?.code === '42703' && activeTier === 'club_loc') {
    activeTier = 'base';
    result = await supabase
      .from('user_profiles')
      .select(PROFILE_SELECT_BASE)
      .eq('id', userId)
      .maybeSingle();
  }

  if (!result.error && SHOULD_CACHE_SCHEMA) {
    cachedProfileSchemaTier = activeTier;
  }

  const row = (result.data ?? {}) as Record<string, unknown>;
  const rawNotif = asObjectRecord(row.notification_prefs);
  return {
    id: userId,
    email: text(row.email) || email,
    name: text(row.full_name),
    handle: text(row.handle),
    bio: text(row.bio),
    location: text(row.location),
    avatarUrl: text(row.avatar_url) || null,
    coverUrl: text(row.cover_url) || null,
    links: parseLinks(row.links),
    visibility: text(row.profile_visibility) === 'prive' ? 'prive' : 'public',
    defaultOutingVisibility: parseDefaultOutingVisibility(
      row.default_outing_visibility ?? rawNotif.__defaultOutingVisibility
    ),
    shareClubLocation:
      typeof row.share_club_location === 'boolean'
        ? row.share_club_location
        : rawNotif.__shareClubLocation === true,
    notificationPrefs: parsePrefs(row.notification_prefs),
    sportProfilePrefs: normalizeSportProfilePreferences(
      row.sport_profile_prefs ?? rawNotif.__sportProfilePrefs
    ),
    twoFaEnabled: row.two_fa_enabled === true,
  };
}

export interface ProfilePatch {
  name?: string;
  handle?: string;
  bio?: string;
  location?: string;
  avatarUrl?: string | null;
  coverUrl?: string | null;
  links?: ProfileLink[];
  visibility?: 'public' | 'prive';
  defaultOutingVisibility?: 'private' | 'followers' | 'public' | 'collective_anonymized';
  shareClubLocation?: boolean;
  lastLat?: number | null;
  lastLng?: number | null;
  notificationPrefs?: Partial<NotificationPrefs>;
  sportProfilePrefs?: SportProfilePreferencesPatch;
}

const HANDLE_RE = /^[a-z0-9._-]{3,24}$/i;

export async function updateProfileSettings(
  supabase: SupabaseClient,
  userId: string,
  patch: ProfilePatch
): Promise<ProfileSettings> {
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (patch.name !== undefined) {
    const name = patch.name.trim();
    if (!name) throw new Error('invalid_name');
    update.full_name = name.slice(0, 80);
  }
  if (patch.handle !== undefined) {
    const handle = patch.handle.trim().replace(/^@/, '').toLowerCase();
    if (!HANDLE_RE.test(handle)) throw new Error('invalid_handle');
    update.handle = handle;
  }
  if (patch.bio !== undefined) {
    if (patch.bio.length > 160) throw new Error('invalid_bio');
    if (/(https?:\/\/|www\.)/i.test(patch.bio)) throw new Error('bio_link');
    update.bio = patch.bio;
  }
  if (patch.location !== undefined) update.location = patch.location.trim().slice(0, 80);
  if (patch.avatarUrl !== undefined) {
    const url = patch.avatarUrl?.trim() ?? '';
    if (url && !/^(https?:\/\/|\/)/i.test(url)) throw new Error('invalid_url');
    update.avatar_url = url || null;
  }
  if (patch.coverUrl !== undefined) {
    const url = patch.coverUrl?.trim() ?? '';
    if (url && !/^(https?:\/\/|\/)/i.test(url)) throw new Error('invalid_url');
    update.cover_url = url || null;
  }
  if (patch.links !== undefined) {
    update.links = parseLinks(patch.links);
  }
  if (patch.visibility !== undefined) update.profile_visibility = patch.visibility;
  if (patch.defaultOutingVisibility !== undefined) {
    update.default_outing_visibility = parseDefaultOutingVisibility(patch.defaultOutingVisibility);
  }
  if (patch.shareClubLocation !== undefined) {
    update.share_club_location = Boolean(patch.shareClubLocation);
  }
  if (patch.lastLat !== undefined && patch.lastLng !== undefined) {
    update.last_lat = patch.lastLat;
    update.last_lng = patch.lastLng;
    update.last_location_at = new Date().toISOString();
  }
  let cachedRawNotif: Record<string, unknown> | null = null;
  const loadRawNotif = async (): Promise<Record<string, unknown>> => {
    if (cachedRawNotif !== null) return cachedRawNotif;
    const { data } = await supabase
      .from('user_profiles')
      .select('notification_prefs')
      .eq('id', userId)
      .maybeSingle();
    cachedRawNotif = asObjectRecord(data?.notification_prefs);
    return cachedRawNotif;
  };

  if (patch.notificationPrefs !== undefined) {
    const rawNotif = await loadRawNotif();
    const current = parsePrefs(rawNotif);
    const metaKeys: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rawNotif)) {
      if (k.startsWith('__')) metaKeys[k] = v;
    }
    update.notification_prefs = { ...metaKeys, ...current, ...patch.notificationPrefs };
  }
  if (patch.sportProfilePrefs !== undefined) {
    const res = await supabase
      .from('user_profiles')
      .select('sport_profile_prefs')
      .eq('id', userId)
      .maybeSingle();
    const existingSportPrefs =
      res.error?.code === '42703'
        ? (await loadRawNotif()).__sportProfilePrefs
        : res.data?.sport_profile_prefs;
    update.sport_profile_prefs = mergeSportProfilePreferences(
      existingSportPrefs,
      patch.sportProfilePrefs
    );
  }

  const knownTier = SHOULD_CACHE_SCHEMA ? cachedProfileSchemaTier : null;
  if (knownTier && knownTier !== 'full') {
    const needsFallback =
      'default_outing_visibility' in update ||
      'sport_profile_prefs' in update ||
      (knownTier === 'base' && 'share_club_location' in update);
    if (needsFallback) {
      const rawNotif = await loadRawNotif();
      const baseNotif =
        update.notification_prefs && typeof update.notification_prefs === 'object'
          ? { ...(update.notification_prefs as Record<string, unknown>) }
          : { ...rawNotif };
      if ('default_outing_visibility' in update) {
        baseNotif.__defaultOutingVisibility = update.default_outing_visibility;
        delete update.default_outing_visibility;
      }
      if ('sport_profile_prefs' in update) {
        baseNotif.__sportProfilePrefs = update.sport_profile_prefs;
        delete update.sport_profile_prefs;
      }
      if (knownTier === 'base' && 'share_club_location' in update) {
        baseNotif.__shareClubLocation = update.share_club_location;
        delete update.share_club_location;
        delete update.last_lat;
        delete update.last_lng;
        delete update.last_location_at;
      }
      update.notification_prefs = baseNotif;
    }
  }

  let { error } = await supabase.from('user_profiles').update(update).eq('id', userId);
  if (
    error?.code === '42703' &&
    ('default_outing_visibility' in update ||
      'sport_profile_prefs' in update ||
      'share_club_location' in update)
  ) {
    const rawNotif = await loadRawNotif();
    const baseNotif =
      update.notification_prefs && typeof update.notification_prefs === 'object'
        ? { ...(update.notification_prefs as Record<string, unknown>) }
        : { ...rawNotif };
    if ('default_outing_visibility' in update) {
      baseNotif.__defaultOutingVisibility = update.default_outing_visibility;
      delete update.default_outing_visibility;
    }
    if ('sport_profile_prefs' in update) {
      baseNotif.__sportProfilePrefs = update.sport_profile_prefs;
      delete update.sport_profile_prefs;
    }
    if ('share_club_location' in update) {
      update.notification_prefs = baseNotif;
      ({ error } = await supabase.from('user_profiles').update(update).eq('id', userId));
      if (!error && SHOULD_CACHE_SCHEMA) {
        cachedProfileSchemaTier = 'club_loc';
      } else if (error?.code === '42703') {
        baseNotif.__shareClubLocation = update.share_club_location;
        delete update.share_club_location;
        delete update.last_lat;
        delete update.last_lng;
        delete update.last_location_at;
        update.notification_prefs = baseNotif;
        ({ error } = await supabase.from('user_profiles').update(update).eq('id', userId));
        if (!error && SHOULD_CACHE_SCHEMA) cachedProfileSchemaTier = 'base';
      }
    } else {
      update.notification_prefs = baseNotif;
      ({ error } = await supabase.from('user_profiles').update(update).eq('id', userId));
      if (!error && SHOULD_CACHE_SCHEMA) cachedProfileSchemaTier = 'club_loc';
    }
  }
  if (error) {
    if (String(error.code) === '23505') throw new Error('handle_taken');
    throw error;
  }
  return loadProfileSettings(supabase, userId, '');
}

export async function loadShareStats(
  supabase: SupabaseClient,
  userId: string
): Promise<ShareStats> {
  const since7 = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const since30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [week, month] = await Promise.all([
    supabase
      .from('profile_views')
      .select('id', { count: 'exact', head: true })
      .eq('profile_id', userId)
      .gte('viewed_at', since7),
    supabase
      .from('profile_views')
      .select('id', { count: 'exact', head: true })
      .eq('profile_id', userId)
      .gte('viewed_at', since30),
  ]);
  return {
    views7d: week.count ?? 0,
    views30d: month.count ?? 0,
    url: `/profil/${userId}`,
  };
}
