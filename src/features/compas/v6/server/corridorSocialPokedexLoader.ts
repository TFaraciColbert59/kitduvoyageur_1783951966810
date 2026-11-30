import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { straightLineKm } from '../engine/realPlanAssembler';
import type { CompasV6Day } from '../types';

export interface CorridorAuthor {
  id: string;
  name: string;
  avatarUrl: string | null;
  relation: 'ami' | 'club' | 'communaute';
}

export interface CorridorSocialPost {
  id: string;
  title: string;
  excerpt: string;
  lat: number;
  lon: number;
  day: number;
  distKm: number;
  mediaUrl: string | null;
  author: CorridorAuthor;
  likesCount: number;
  createdAt: string | null;
}

export interface CorridorSocialStory {
  id: string;
  lat: number;
  lon: number;
  day: number;
  distKm: number;
  author: CorridorAuthor;
  storyUser: {
    id: string;
    name: string;
    avatarUrl?: string;
    time?: string;
    slides: Array<{
      image: string;
      caption?: string;
      storyId?: string;
      mediaType?: 'image' | 'video';
    }>;
  };
  createdAt: string | null;
}

export interface CorridorPokedexSighting {
  id: string;
  taxonId: number;
  commonName: string;
  scientificName: string;
  kingdom: string;
  lat: number;
  lon: number;
  day: number;
  distKm: number;
  placeLabel: string | null;
  note: string | null;
  photoUrl: string | null;
  observedAt: string | null;
  author: CorridorAuthor;
}

export interface CorridorBivouacPlace {
  id: string;
  name: string;
  category: string;
  lat: number;
  lon: number;
  isWildFuzzed: boolean;
  day: number;
  distKm: number;
  altitudeM: number | null;
  description: string | null;
  author: CorridorAuthor | null;
}

export interface CorridorDiscoveryActivity {
  id: string;
  name: string;
  activityType: string;
  description: string | null;
  lat: number;
  lon: number;
  day: number;
  distKm: number;
  priceLabel: string;
  priceEur: number | null;
  openingHours: string;
  websiteUrl: string | null;
  durationMin: number | null;
  score: number;
  trustStatus: string;
}

export interface CorridorEcosystemBundle {
  posts: CorridorSocialPost[];
  stories: CorridorSocialStory[];
  pokedex: CorridorPokedexSighting[];
  bivouacPlaces: CorridorBivouacPlace[];
  discoveryActivities?: CorridorDiscoveryActivity[];
}

export function emptyCorridorEcosystemBundle(): CorridorEcosystemBundle {
  return {
    posts: [],
    stories: [],
    pokedex: [],
    bivouacPlaces: [],
    discoveryActivities: [],
  };
}

function fnv1a32(input: string, offsetBasis: number): number {
  let h = offsetBasis >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/**
 * Floutage éthique déterministe (~250 m, strictement dans [210 m, 310 m]) pour ne jamais exposer
 * les coordonnées exactes d'un spot de bivouac sauvage ou sensible tout en évitant tout jitter visuel.
 */
export function fuzzWildSpot250m(
  lat: number,
  lon: number,
  seed: string,
): { lat: number; lon: number } {
  const safeLat = Math.max(-89.9, Math.min(89.9, Number.isFinite(lat) ? lat : 0));
  const safeLon = Number.isFinite(lon) ? lon : 0;
  const payload = `lkdv-wild-bivouac-v1:${seed}:${safeLat.toFixed(4)}:${safeLon.toFixed(4)}`;
  const h1 = fnv1a32(payload, 0x811c9dc5);
  const h2 = fnv1a32(`${payload}:r`, 0x9e3779b1);

  const angleUnit = h1 / 0xffffffff;
  const distUnit = h2 / 0xffffffff;

  const angle = angleUnit * Math.PI * 2;
  const distMeters = 210 + distUnit * 100; // [210 m, 310 m] -> centré autour de ~260 m

  const metersPerDegLat = 111_320;
  const cosLat = Math.max(0.15, Math.cos((safeLat * Math.PI) / 180));

  const dLat = (Math.sin(angle) * distMeters) / metersPerDegLat;
  const dLon = (Math.cos(angle) * distMeters) / (metersPerDegLat * cosLat);

  const fuzzedLat = Math.max(-89.99999, Math.min(89.99999, safeLat + dLat));
  let fuzzedLon = safeLon + dLon;
  if (fuzzedLon > 180) fuzzedLon -= 360;
  if (fuzzedLon < -180) fuzzedLon += 360;

  return {
    lat: Number(fuzzedLat.toFixed(5)),
    lon: Number(fuzzedLon.toFixed(5)),
  };
}

function asStr(v: unknown): string | null {
  return typeof v === 'string' && v.trim().length > 0 ? v.trim() : null;
}

function asNum(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function sanitizeMediaUrl(raw: unknown): string | null {
  const s = asStr(raw);
  if (!s || s.length > 2048 || /[\u0000-\u001F\u007F]/.test(s)) return null;
  if (/^\/(api\/|images\/|assets\/|uploads\/|storage\/)[^\s"'<>]+$/.test(s)) {
    return s;
  }
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || !parsed.hostname) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function extractPoint(row: Record<string, unknown>): { lat: number; lon: number } | null {
  const directLat = asNum(row.lat ?? row.latitude);
  const directLon = asNum(row.lng ?? row.lon ?? row.longitude);
  if (
    directLat !== null &&
    directLon !== null &&
    directLat >= -90 &&
    directLat <= 90 &&
    directLon >= -180 &&
    directLon <= 180
  ) {
    return { lat: directLat, lon: directLon };
  }

  const comp = row.composition;
  if (comp && typeof comp === 'object') {
    const obj = comp as Record<string, unknown>;
    if (obj.type === 'Point' && Array.isArray(obj.coordinates) && obj.coordinates.length >= 2) {
      const cLon = asNum(obj.coordinates[0]);
      const cLat = asNum(obj.coordinates[1]);
      if (cLat !== null && cLon !== null && cLat >= -90 && cLat <= 90 && cLon >= -180 && cLon <= 180) {
        return { lat: cLat, lon: cLon };
      }
    }
    const cLat = asNum(obj.lat ?? obj.latitude);
    const cLon = asNum(obj.lng ?? obj.lon ?? obj.longitude);
    if (cLat !== null && cLon !== null && cLat >= -90 && cLat <= 90 && cLon >= -180 && cLon <= 180) {
      return { lat: cLat, lon: cLon };
    }
  }

  return null;
}

function normalizeToken(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function relationRank(relation: CorridorAuthor['relation']): number {
  if (relation === 'ami') return 0;
  if (relation === 'club') return 1;
  return 2;
}

function resolveRelation(
  authorId: string | null,
  clubId: string | null,
  circleSet: Set<string>,
  clubSet: Set<string>,
): CorridorAuthor['relation'] {
  if (authorId && circleSet.has(authorId)) return 'ami';
  if (clubId && clubSet.has(clubId)) return 'club';
  return 'communaute';
}

function isAllowedByAudience(params: {
  audienceRaw: unknown;
  visibilityRaw: unknown;
  authorId: string | null;
  clubId: string | null;
  userId: string | null;
  circleSet: Set<string>;
  clubSet: Set<string>;
}): boolean {
  const { audienceRaw, visibilityRaw, authorId, clubId, userId, circleSet, clubSet } = params;
  const isOwner = Boolean(userId && authorId && authorId === userId);

  const tokens = [asStr(audienceRaw), asStr(visibilityRaw)]
    .filter((v): v is string => Boolean(v))
    .map((v) => v.toLowerCase());

  if (tokens.length === 0) return true;

  for (const token of tokens) {
    if (token === 'private' || token === 'prive' || token === 'privé' || token === 'only_me') {
      if (!isOwner) return false;
      continue;
    }
    if (token === 'abonnies' || token === 'abonnes' || token === 'followers' || token === 'friends') {
      if (!isOwner && !(authorId && circleSet.has(authorId))) return false;
      continue;
    }
    if (token === 'club') {
      const inClub = Boolean(clubId && clubSet.has(clubId));
      const inCircle = Boolean(authorId && circleSet.has(authorId));
      if (!isOwner && !inClub && !inCircle) return false;
      continue;
    }
    if (token === 'public' || token === 'open') {
      continue;
    }
    // Fail-closed sur toute valeur d'audience inconnue
    if (!isOwner) return false;
  }

  return true;
}

interface CorridorBbox {
  south: number;
  west: number;
  north: number;
  east: number;
  isRegional: boolean;
}

function computeCorridorBbox(validDays: CompasV6Day[]): CorridorBbox {
  let south = Infinity;
  let north = -Infinity;
  let west = Infinity;
  let east = -Infinity;

  for (const d of validDays) {
    const lat = d.lat as number;
    const lon = d.lon as number;
    if (lat < south) south = lat;
    if (lat > north) north = lat;
    if (lon < west) west = lon;
    if (lon > east) east = lon;
  }

  const latSpan = north - south;
  const lonSpan = east - west;
  const isRegional = latSpan <= 15 && lonSpan <= 25;
  const padDeg = 0.5; // ~55 km

  return {
    south: Math.max(-90, south - padDeg),
    north: Math.min(90, north + padDeg),
    west: Math.max(-180, west - padDeg),
    east: Math.min(180, east + padDeg),
    isRegional,
  };
}

function findNearestDay(
  validDays: CompasV6Day[],
  lat: number,
  lon: number,
): { day: CompasV6Day; distKm: number } {
  let bestDay = validDays[0];
  let bestDistKm = Infinity;
  for (const d of validDays) {
    const dist = straightLineKm(d.lat as number, d.lon as number, lat, lon);
    if (dist < bestDistKm) {
      bestDistKm = dist;
      bestDay = d;
    }
  }
  return { day: bestDay, distKm: bestDistKm };
}

function matchDayByKeywords(validDays: CompasV6Day[], text: string): CompasV6Day | null {
  const norm = normalizeToken(text);
  if (!norm) return null;
  for (const d of validDays) {
    const candidates = [d.to, d.from ?? '', d.title]
      .flatMap((part) => part.split(/[\s—–\-,/()'’]+/))
      .map(normalizeToken)
      .filter((tok) => tok.length >= 4);
    for (const token of candidates) {
      if (norm.includes(token)) return d;
    }
  }
  return null;
}

async function safeQueryRows(
  fn: () => PromiseLike<{ data?: unknown; error?: unknown }>,
): Promise<Array<Record<string, unknown>>> {
  try {
    const res = await fn();
    if (res && !res.error && Array.isArray(res.data)) {
      return res.data as Array<Record<string, unknown>>;
    }
    return [];
  } catch {
    return [];
  }
}

function formatRelativeTimeFr(iso: string | null): string | undefined {
  if (!iso) return undefined;
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return undefined;
  const diffH = Math.max(1, Math.round((Date.now() - ts) / 3_600_000));
  if (diffH < 24) return `Il y a ${diffH} h`;
  const diffD = Math.round(diffH / 24);
  return `Il y a ${diffD} j`;
}

/**
 * Charge l'écosystème communautaire LKDV le long du corridor d'un itinéraire Compas :
 * - `community_posts` (amis/cercle en priorité, puis public ; posts privés strictement exclus)
 * - `post_stories` actives (formatées `storyUser` prêtes pour `StoriesViewer`)
 * - `pokedex_observations` faune/flore (cercle proche / amis classés avant la communauté publique)
 * - `places` (spots de bivouac / belvédères, avec floutage éthique ~250 m sur les spots sauvages)
 */
export async function loadCorridorEcosystemItems(params: {
  supabase: SupabaseClient;
  userId: string | null;
  days: CompasV6Day[];
  circleUserIds: string[];
  clubIds: string[];
}): Promise<CorridorEcosystemBundle> {
  const { supabase, userId, days, circleUserIds, clubIds } = params;
  const validDays = days.filter(
    (d) => typeof d.lat === 'number' && Number.isFinite(d.lat) && typeof d.lon === 'number' && Number.isFinite(d.lon),
  );
  if (validDays.length === 0) return emptyCorridorEcosystemBundle();

  const circleSet = new Set(circleUserIds.filter((id) => Boolean(id) && id !== userId));
  const clubSet = new Set(clubIds.filter(Boolean));
  const bbox = computeCorridorBbox(validDays);
  const nowIso = new Date().toISOString();
  const maxCorridorDistKm = 85;

  // 5 requêtes parallèles blindées : un schéma partiel ou un mock minimal ne plante jamais le pipeline
  const [rawPosts, rawStories, rawPokedex, rawPlaces, rawDiscoveries] = await Promise.all([
    (async () => {
      const fullRows = await safeQueryRows(() =>
        supabase
          .from('community_posts')
          .select(
            'id, author_id, club_id, title, content, image_url, media_urls, audience, visibility, lat, lng, likes_count, created_at',
          )
          .order('created_at', { ascending: false })
          .limit(60),
      );
      if (fullRows.length > 0) return fullRows;
      return safeQueryRows(() =>
        supabase
          .from('community_posts')
          .select('id, author_id, club_id, content, image_url, media_urls, audience, likes_count, created_at')
          .order('created_at', { ascending: false })
          .limit(60),
      );
    })(),

    safeQueryRows(() =>
      supabase
        .from('post_stories')
        .select(
          'id, author_id, club_id, image_url, storage_path, caption, media_type, visibility, created_at, expires_at, composition, moderation_state',
        )
        .gt('expires_at', nowIso)
        .order('created_at', { ascending: false })
        .limit(50),
    ),

    (async () => {
      if (bbox.isRegional) {
        const regionalRows = await safeQueryRows(() =>
          supabase
            .from('pokedex_observations')
            .select(
              'id, user_id, taxon_id, common_name, scientific_name, kingdom, lat, lng, place_label, note, photo_url, observed_at, created_at',
            )
            .gte('lat', bbox.south)
            .lte('lat', bbox.north)
            .gte('lng', bbox.west)
            .lte('lng', bbox.east)
            .order('observed_at', { ascending: false })
            .limit(60),
        );
        if (regionalRows.length > 0) return regionalRows;
      }
      return safeQueryRows(() =>
        supabase
          .from('pokedex_observations')
          .select(
            'id, user_id, taxon_id, common_name, scientific_name, kingdom, lat, lng, place_label, note, photo_url, observed_at, created_at',
          )
          .order('observed_at', { ascending: false })
          .limit(80),
      );
    })(),

    (async () => {
      if (bbox.isRegional) {
        const regionalPlaces = await safeQueryRows(() =>
          supabase
            .from('places')
            .select('id, name, category, latitude, longitude, altitude_m, description, sensitivity, author_id')
            .in('category', ['bivouac', 'refuge', 'viewpoint', 'campground', 'summit'])
            .gte('latitude', bbox.south)
            .lte('latitude', bbox.north)
            .gte('longitude', bbox.west)
            .lte('longitude', bbox.east)
            .limit(40),
        );
        if (regionalPlaces.length > 0) return regionalPlaces;
      }
      return safeQueryRows(() =>
        supabase
          .from('places')
          .select('id, name, category, latitude, longitude, altitude_m, description, sensitivity, author_id')
          .in('category', ['bivouac', 'refuge', 'viewpoint', 'campground', 'summit'])
          .limit(60),
      );
    })(),

    (async () => {
      if (bbox.isRegional) {
        const regionalDisc = await safeQueryRows(() =>
          supabase
            .from('discovery_activities')
            .select(
              'id, name, activity_type, description, lat, lon, price_label, price_eur, opening_hours, website_url, duration_min, score, trust_status'
            )
            .neq('trust_status', 'ferme')
            .gte('lat', bbox.south)
            .lte('lat', bbox.north)
            .gte('lon', bbox.west)
            .lte('lon', bbox.east)
            .order('score', { ascending: false })
            .limit(30),
        );
        if (regionalDisc.length > 0) return regionalDisc;
      }
      return safeQueryRows(() =>
        supabase
          .from('discovery_activities')
          .select(
            'id, name, activity_type, description, lat, lon, price_label, price_eur, opening_hours, website_url, duration_min, score, trust_status'
          )
          .neq('trust_status', 'ferme')
          .order('score', { ascending: false })
          .limit(40),
      );
    })(),
  ]);

  // Collecte des auteurs à enrichir via public_profiles
  const authorIds = new Set<string>();
  for (const r of rawPosts) {
    const id = asStr(r.author_id);
    if (id) authorIds.add(id);
  }
  for (const r of rawStories) {
    const id = asStr(r.author_id);
    if (id) authorIds.add(id);
  }
  for (const r of rawPokedex) {
    const id = asStr(r.user_id ?? r.author_id);
    if (id) authorIds.add(id);
  }
  for (const r of rawPlaces) {
    const id = asStr(r.author_id);
    if (id) authorIds.add(id);
  }

  const profileMap = new Map<string, { name: string; avatarUrl: string | null }>();
  if (authorIds.size > 0) {
    const profileRows = await safeQueryRows(() =>
      supabase
        .from('public_profiles')
        .select('id, display_name, avatar_url')
        .in('id', Array.from(authorIds))
        .limit(80),
    );
    for (const p of profileRows) {
      const pid = asStr(p.id);
      if (!pid) continue;
      profileMap.set(pid, {
        name: asStr(p.display_name) ?? 'Explorateur LKDV',
        avatarUrl: sanitizeMediaUrl(p.avatar_url),
      });
    }
  }

  const makeAuthor = (authorId: string | null, clubId: string | null): CorridorAuthor => {
    const profile = authorId ? profileMap.get(authorId) : undefined;
    return {
      id: authorId ?? 'lkdv-community',
      name: profile?.name ?? 'Explorateur LKDV',
      avatarUrl: profile?.avatarUrl ?? null,
      relation: resolveRelation(authorId, clubId, circleSet, clubSet),
    };
  };

  // 1. Filtrage et classement des posts communautaires
  const posts: CorridorSocialPost[] = [];
  for (const row of rawPosts) {
    const id = asStr(row.id);
    if (!id) continue;
    const authorId = asStr(row.author_id);
    const clubId = asStr(row.club_id);

    if (
      !isAllowedByAudience({
        audienceRaw: row.audience,
        visibilityRaw: row.visibility,
        authorId,
        clubId,
        userId,
        circleSet,
        clubSet,
      })
    ) {
      continue;
    }

    const title = asStr(row.title) ?? '';
    const content = asStr(row.content) ?? '';
    if (!title && !content) continue;

    const pt = extractPoint(row);
    let lat: number;
    let lon: number;
    let dayNum: number;
    let distKm: number;

    if (pt) {
      const nearest = findNearestDay(validDays, pt.lat, pt.lon);
      if (nearest.distKm > maxCorridorDistKm) continue;
      lat = pt.lat;
      lon = pt.lon;
      dayNum = nearest.day.day;
      distKm = nearest.distKm;
    } else {
      const matchedDay = matchDayByKeywords(validDays, `${title} ${content}`);
      if (!matchedDay) continue;
      const offset = fuzzWildSpot250m(matchedDay.lat as number, matchedDay.lon as number, `post-${id}`);
      lat = offset.lat;
      lon = offset.lon;
      dayNum = matchedDay.day;
      distKm = 0.25;
    }

    const mediaArray = Array.isArray(row.media_urls) ? row.media_urls : [];
    const mediaUrl =
      sanitizeMediaUrl(row.image_url) ??
      (mediaArray.length > 0 ? sanitizeMediaUrl(mediaArray[0]) : null);

    const cleanTitle = title || content.slice(0, 72).trim();
    const excerpt = content.length > 160 ? `${content.slice(0, 157).trim()}…` : content || cleanTitle;

    posts.push({
      id,
      title: cleanTitle,
      excerpt,
      lat,
      lon,
      day: dayNum,
      distKm,
      mediaUrl,
      author: makeAuthor(authorId, clubId),
      likesCount: asNum(row.likes_count) ?? 0,
      createdAt: asStr(row.created_at),
    });
  }

  posts.sort((a, b) => {
    const relDiff = relationRank(a.author.relation) - relationRank(b.author.relation);
    if (relDiff !== 0) return relDiff;
    if (Math.abs(a.distKm - b.distKm) > 2) return a.distKm - b.distKm;
    return b.likesCount - a.likesCount;
  });

  // 2. Filtrage et regroupement des stories actives par auteur près du corridor
  const storyCandidates: Array<{
    id: string;
    lat: number;
    lon: number;
    day: number;
    distKm: number;
    author: CorridorAuthor;
    imageUrl: string;
    caption?: string;
    mediaType: 'image' | 'video';
    createdAt: string | null;
  }> = [];

  for (const row of rawStories) {
    const id = asStr(row.id);
    if (!id) continue;
    if (asStr(row.moderation_state) === 'removed') continue;

    const expiresAt = asStr(row.expires_at);
    if (expiresAt) {
      const expMs = Date.parse(expiresAt);
      if (Number.isFinite(expMs) && expMs <= Date.now()) continue;
    }

    const authorId = asStr(row.author_id);
    const clubId = asStr(row.club_id);
    if (
      !isAllowedByAudience({
        audienceRaw: row.audience,
        visibilityRaw: row.visibility,
        authorId,
        clubId,
        userId,
        circleSet,
        clubSet,
      })
    ) {
      continue;
    }

    const imageUrl =
      sanitizeMediaUrl(row.image_url) ??
      (asStr(row.storage_path) ? `/api/stories/${encodeURIComponent(id)}/media` : null);
    if (!imageUrl) continue;

    const pt = extractPoint(row);
    let lat: number;
    let lon: number;
    let dayNum: number;
    let distKm: number;

    if (pt) {
      const nearest = findNearestDay(validDays, pt.lat, pt.lon);
      if (nearest.distKm > maxCorridorDistKm) continue;
      lat = pt.lat;
      lon = pt.lon;
      dayNum = nearest.day.day;
      distKm = nearest.distKm;
    } else {
      const caption = asStr(row.caption) ?? '';
      const matchedDay = matchDayByKeywords(validDays, caption);
      if (!matchedDay) continue;
      const offset = fuzzWildSpot250m(matchedDay.lat as number, matchedDay.lon as number, `story-${id}`);
      lat = offset.lat;
      lon = offset.lon;
      dayNum = matchedDay.day;
      distKm = 0.25;
    }

    const mediaTypeRaw = asStr(row.media_type);
    const mediaType: 'image' | 'video' = mediaTypeRaw === 'video' ? 'video' : 'image';

    storyCandidates.push({
      id,
      lat,
      lon,
      day: dayNum,
      distKm,
      author: makeAuthor(authorId, clubId),
      imageUrl,
      caption: asStr(row.caption) ?? undefined,
      mediaType,
      createdAt: asStr(row.created_at),
    });
  }

  // Groupement par auteur pour alimenter StoriesViewer (1 ring par auteur avec ses slides)
  const storyByAuthor = new Map<string, CorridorSocialStory>();
  for (const cand of storyCandidates) {
    const key = cand.author.id;
    const existing = storyByAuthor.get(key);
    const slide = {
      image: cand.imageUrl,
      caption: cand.caption,
      storyId: cand.id,
      mediaType: cand.mediaType,
    };
    if (existing) {
      existing.storyUser.slides.push(slide);
      if (cand.distKm < existing.distKm) {
        existing.distKm = cand.distKm;
        existing.lat = cand.lat;
        existing.lon = cand.lon;
        existing.day = cand.day;
      }
    } else {
      storyByAuthor.set(key, {
        id: cand.id,
        lat: cand.lat,
        lon: cand.lon,
        day: cand.day,
        distKm: cand.distKm,
        author: cand.author,
        storyUser: {
          id: cand.author.id,
          name: cand.author.name,
          avatarUrl: cand.author.avatarUrl ?? undefined,
          time: formatRelativeTimeFr(cand.createdAt),
          slides: [slide],
        },
        createdAt: cand.createdAt,
      });
    }
  }

  const stories = Array.from(storyByAuthor.values()).sort((a, b) => {
    const relDiff = relationRank(a.author.relation) - relationRank(b.author.relation);
    if (relDiff !== 0) return relDiff;
    return a.distKm - b.distKm;
  });

  // 3. Filtrage et classement des observations Pokédex (amis/abonnés/clubs strictement devant le public)
  const pokedex: CorridorPokedexSighting[] = [];
  for (const row of rawPokedex) {
    const id = asStr(row.id) ?? `obs-${String(row.taxon_id ?? pokedex.length)}`;
    const authorId = asStr(row.user_id ?? row.author_id);
    const clubId = asStr(row.club_id);

    if (
      !isAllowedByAudience({
        audienceRaw: row.audience,
        visibilityRaw: row.visibility,
        authorId,
        clubId,
        userId,
        circleSet,
        clubSet,
      })
    ) {
      continue;
    }

    const pt = extractPoint(row);
    if (!pt) continue;
    const nearest = findNearestDay(validDays, pt.lat, pt.lon);
    if (nearest.distKm > maxCorridorDistKm) continue;

    const taxonId = asNum(row.taxon_id);
    const commonName = asStr(row.common_name);
    if (taxonId === null || !commonName) continue;

    pokedex.push({
      id,
      taxonId: Math.round(taxonId),
      commonName,
      scientificName: asStr(row.scientific_name) ?? commonName,
      kingdom: asStr(row.kingdom) ?? 'Animalia',
      lat: pt.lat,
      lon: pt.lon,
      day: nearest.day.day,
      distKm: nearest.distKm,
      placeLabel: asStr(row.place_label),
      note: asStr(row.note),
      photoUrl: sanitizeMediaUrl(row.photo_url),
      observedAt: asStr(row.observed_at ?? row.created_at),
      author: makeAuthor(authorId, clubId),
    });
  }

  pokedex.sort((a, b) => {
    const relDiff = relationRank(a.author.relation) - relationRank(b.author.relation);
    if (relDiff !== 0) return relDiff;
    return a.distKm - b.distKm;
  });

  // 4. Spots communautaires (bivouacs sauvages floutés ~250 m, refuges & belvédères)
  const bivouacPlaces: CorridorBivouacPlace[] = [];
  for (const row of rawPlaces) {
    const id = asStr(row.id);
    const name = asStr(row.name);
    if (!id || !name) continue;

    const pt = extractPoint(row);
    if (!pt) continue;
    const nearest = findNearestDay(validDays, pt.lat, pt.lon);
    if (nearest.distKm > maxCorridorDistKm) continue;

    const category = (asStr(row.category) ?? 'bivouac').toLowerCase();
    const sensitivity = (asStr(row.sensitivity) ?? 'standard').toLowerCase();
    const isWild =
      category === 'bivouac' ||
      sensitivity === 'sensitive' ||
      sensitivity === 'protected' ||
      /(bivouac|sauvage|wild|clairi[eè]re)/i.test(name);

    const coords = isWild ? fuzzWildSpot250m(pt.lat, pt.lon, id) : pt;
    const authorId = asStr(row.author_id);

    bivouacPlaces.push({
      id,
      name,
      category,
      lat: coords.lat,
      lon: coords.lon,
      isWildFuzzed: isWild,
      day: nearest.day.day,
      distKm: nearest.distKm,
      altitudeM: asNum(row.altitude_m),
      description: asStr(row.description),
      author: authorId ? makeAuthor(authorId, null) : null,
    });
  }

  bivouacPlaces.sort((a, b) => {
    const aRank = a.author ? relationRank(a.author.relation) : 2;
    const bRank = b.author ? relationRank(b.author.relation) : 2;
    if (aRank !== bRank) return aRank - bRank;
    return a.distKm - b.distKm;
  });

  // 5. Activités découverte collaboratives (Wikipédia × Reddit) le long du corridor
  const discoveryActivities: CorridorDiscoveryActivity[] = [];
  for (const row of rawDiscoveries) {
    const id = asStr(row.id);
    const name = asStr(row.name);
    const lat = asNum(row.lat);
    const lon = asNum(row.lon);
    if (!id || !name || lat === null || lon === null) continue;
    const nearest = findNearestDay(validDays, lat, lon);
    if (nearest.distKm > maxCorridorDistKm) continue;
    discoveryActivities.push({
      id,
      name,
      activityType: asStr(row.activity_type) ?? 'insolite',
      description: asStr(row.description),
      lat,
      lon,
      day: nearest.day.day,
      distKm: nearest.distKm,
      priceLabel: asStr(row.price_label) ?? 'Gratuit',
      priceEur: asNum(row.price_eur),
      openingHours: asStr(row.opening_hours) ?? 'Accès libre',
      websiteUrl: asStr(row.website_url),
      durationMin: asNum(row.duration_min),
      score: Math.round(asNum(row.score) ?? 0),
      trustStatus: asStr(row.trust_status) ?? 'nouveau',
    });
  }
  discoveryActivities.sort((a, b) => b.score - a.score || a.distKm - b.distKm);

  return {
    posts: posts.slice(0, 8),
    stories: stories.slice(0, 6),
    pokedex: pokedex.slice(0, 8),
    bivouacPlaces: bivouacPlaces.slice(0, 6),
    discoveryActivities: discoveryActivities.slice(0, 8),
  };
}
