import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  DiscoveryActivity,
  DiscoveryActivityAuthor,
  DiscoveryActivityRevision,
  DiscoveryActivityTypeId,
  DiscoveryEditableField,
  DiscoveryFeedSnapshot,
  DiscoveryTrustStatus,
} from './types';

export const DISCOVERY_ACTIVITY_COLUMNS =
  'id,name,activity_type,description,lat,lon,location_label,country_code,price_label,price_eur,opening_hours,website_url,phone,access_notes,duration_min,best_seasons,recommended_gear_ids,tags,cover_image_url,upvotes_count,downvotes_count,score,verifications_count,trust_status,revision_count,linked_post_id,created_by,last_edited_by,created_at,updated_at';

export const DISCOVERY_REVISION_COLUMNS =
  'id,activity_id,author_id,field_name,old_value,new_value,reason,status,upvotes_count,downvotes_count,score,created_at,applied_at';

export interface DiscoveryActivityRow {
  id: string;
  name: string;
  activity_type: string;
  description: string;
  lat: number;
  lon: number;
  location_label: string;
  country_code: string | null;
  price_label: string;
  price_eur: number | string | null;
  opening_hours: string;
  website_url: string | null;
  phone: string | null;
  access_notes: string;
  duration_min: number | null;
  best_seasons: string[] | null;
  recommended_gear_ids: string[] | null;
  tags: string[] | null;
  cover_image_url: string | null;
  upvotes_count: number;
  downvotes_count: number;
  score: number;
  verifications_count: number;
  trust_status: string;
  revision_count: number;
  linked_post_id: string | null;
  created_by: string | null;
  last_edited_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface DiscoveryRevisionRow {
  id: string;
  activity_id: string;
  author_id: string | null;
  field_name: string;
  old_value: string | null;
  new_value: string;
  reason: string;
  status: string;
  upvotes_count: number;
  downvotes_count: number;
  score: number;
  created_at: string;
  applied_at: string | null;
}

export function mapActivityRow(
  row: DiscoveryActivityRow,
  author: DiscoveryActivityAuthor | null,
  userVote: -1 | 0 | 1 = 0,
  revisions?: DiscoveryActivityRevision[]
): DiscoveryActivity {
  const numPrice =
    row.price_eur === null || row.price_eur === undefined
      ? null
      : Number(row.price_eur);
  return {
    id: row.id,
    name: row.name,
    activityType: (row.activity_type || 'insolite') as DiscoveryActivityTypeId,
    description: row.description ?? '',
    lat: Number(row.lat),
    lon: Number(row.lon),
    locationLabel: row.location_label ?? '',
    countryCode: row.country_code ?? null,
    priceLabel: row.price_label ?? 'Gratuit',
    priceEur: numPrice !== null && Number.isFinite(numPrice) ? numPrice : null,
    openingHours: row.opening_hours ?? 'Accès libre',
    websiteUrl: row.website_url ?? null,
    phone: row.phone ?? null,
    accessNotes: row.access_notes ?? '',
    durationMin: row.duration_min ?? null,
    bestSeasons: Array.isArray(row.best_seasons) ? row.best_seasons : [],
    recommendedGearIds: Array.isArray(row.recommended_gear_ids) ? row.recommended_gear_ids : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
    coverImageUrl: row.cover_image_url ?? null,
    upvotesCount: Number(row.upvotes_count ?? 0),
    downvotesCount: Number(row.downvotes_count ?? 0),
    score: Number(row.score ?? 0),
    verificationsCount: Number(row.verifications_count ?? 0),
    trustStatus: (row.trust_status || 'nouveau') as DiscoveryTrustStatus,
    revisionCount: Number(row.revision_count ?? 1),
    linkedPostId: row.linked_post_id ?? null,
    createdBy: row.created_by ?? null,
    lastEditedBy: row.last_edited_by ?? null,
    author,
    userVote,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(revisions ? { revisions } : {}),
  };
}

export function mapRevisionRow(
  row: DiscoveryRevisionRow,
  authorName: string,
  userVote: -1 | 0 | 1 = 0
): DiscoveryActivityRevision {
  return {
    id: row.id,
    activityId: row.activity_id,
    authorId: row.author_id,
    authorName,
    fieldName: row.field_name as DiscoveryEditableField,
    oldValue: row.old_value,
    newValue: row.new_value,
    reason: row.reason ?? '',
    status: (row.status || 'proposed') as 'proposed' | 'applied' | 'reverted',
    upvotesCount: Number(row.upvotes_count ?? 0),
    downvotesCount: Number(row.downvotes_count ?? 0),
    score: Number(row.score ?? 0),
    userVote,
    createdAt: row.created_at,
    appliedAt: row.applied_at,
  };
}

export function buildDiscoveryFeedSnapshot(row: DiscoveryActivityRow): DiscoveryFeedSnapshot {
  return {
    kind: 'discovery_activity',
    activity_id: row.id,
    name: row.name,
    activity_type: (row.activity_type || 'insolite') as DiscoveryActivityTypeId,
    location_label: row.location_label ?? '',
    lat: Number(row.lat),
    lon: Number(row.lon),
    price_label: row.price_label ?? 'Gratuit',
    opening_hours: row.opening_hours ?? 'Accès libre',
    website_url: row.website_url ?? null,
    duration_min: row.duration_min ?? null,
    trust_status: (row.trust_status || 'nouveau') as DiscoveryTrustStatus,
    description: (row.description ?? '').slice(0, 260),
  };
}

export async function loadAuthorsMap(
  supabase: SupabaseClient,
  ids: Array<string | null | undefined>
): Promise<Map<string, DiscoveryActivityAuthor>> {
  const unique = Array.from(new Set(ids.filter((x): x is string => Boolean(x))));
  const map = new Map<string, DiscoveryActivityAuthor>();
  if (unique.length === 0) return map;

  const { data } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url')
    .in('id', unique);

  for (const p of (data ?? []) as Array<{ id: string; full_name: string | null; avatar_url: string | null }>) {
    map.set(p.id, {
      id: p.id,
      fullName: p.full_name?.trim() || 'Explorateur LKDV',
      avatarUrl: p.avatar_url ?? null,
    });
  }
  return map;
}

export function readFieldAsString(
  row: DiscoveryActivityRow,
  fieldName: DiscoveryEditableField
): string | null {
  switch (fieldName) {
    case 'name':
      return row.name;
    case 'activity_type':
      return row.activity_type;
    case 'description':
      return row.description;
    case 'location_label':
      return row.location_label;
    case 'price_label':
      return row.price_label;
    case 'price_eur':
      return row.price_eur == null ? null : String(row.price_eur);
    case 'opening_hours':
      return row.opening_hours;
    case 'website_url':
      return row.website_url;
    case 'phone':
      return row.phone;
    case 'access_notes':
      return row.access_notes;
    case 'duration_min':
      return row.duration_min == null ? null : String(row.duration_min);
    case 'trust_status':
      return row.trust_status;
    case 'best_seasons':
      return Array.isArray(row.best_seasons) ? row.best_seasons.join(', ') : null;
    case 'recommended_gear_ids':
      return Array.isArray(row.recommended_gear_ids) ? row.recommended_gear_ids.join(', ') : null;
    default:
      return null;
  }
}

export async function syncLinkedPostSnapshot(
  supabase: SupabaseClient,
  row: DiscoveryActivityRow
): Promise<void> {
  if (!row.linked_post_id) return;
  try {
    await supabase
      .from('community_posts')
      .update({
        title: row.name,
        snapshot_payload: buildDiscoveryFeedSnapshot(row),
      })
      .eq('id', row.linked_post_id);
  } catch {
    /* best-effort sync */
  }
}
