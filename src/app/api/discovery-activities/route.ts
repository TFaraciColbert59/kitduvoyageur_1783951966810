import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { rateLimit, rateLimitHeaders } from '@/lib/rate-limit';
import {
  DISCOVERY_ACTIVITY_TYPES,
  activityTypeLabel,
  type DiscoveryActivityTypeId,
} from '@/features/discovery-activities/types';
import { sanitizeWebsiteUrl } from '@/features/discovery-activities/consensusEngine';
import {
  DISCOVERY_ACTIVITY_COLUMNS,
  buildDiscoveryFeedSnapshot,
  loadAuthorsMap,
  mapActivityRow,
  type DiscoveryActivityRow,
} from '@/features/discovery-activities/serverMapper';

export const dynamic = 'force-dynamic';

const VALID_TYPE_IDS = new Set<string>(DISCOVERY_ACTIVITY_TYPES.map((t) => t.id));

const createSchema = z.object({
  name: z.string().trim().min(2).max(140),
  activityType: z
    .string()
    .refine((v) => VALID_TYPE_IDS.has(v), 'Type d’activité inconnu')
    .default('insolite'),
  description: z.string().trim().max(2000).optional().default(''),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  locationLabel: z.string().trim().max(180).optional().default(''),
  countryCode: z.string().trim().length(2).optional().nullable(),
  priceLabel: z.string().trim().max(80).optional().default('Gratuit'),
  priceEur: z.number().min(0).max(50000).optional().nullable(),
  openingHours: z.string().trim().max(160).optional().default('Accès libre'),
  websiteUrl: z.string().trim().max(400).optional().nullable(),
  phone: z.string().trim().max(50).optional().nullable(),
  accessNotes: z.string().trim().max(600).optional().default(''),
  durationMin: z.number().int().min(5).max(1440).optional().nullable(),
  bestSeasons: z.array(z.enum(['printemps', 'ete', 'automne', 'hiver'])).max(4).optional(),
  recommendedGearIds: z.array(z.string().trim().min(2).max(80)).max(12).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  coverImageUrl: z.string().trim().max(600).optional().nullable(),
  publishToFeed: z.boolean().optional().default(true),
});

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const params = req.nextUrl.searchParams;
  const bboxParam = params.get('bbox');
  const typeParam = params.get('type');
  const qParam = params.get('q')?.trim();
  const sortParam = params.get('sort') === 'recent' ? 'recent' : 'score';
  const limit = Math.max(1, Math.min(80, Number(params.get('limit') ?? 40) || 40));

  let query = supabase
    .from('discovery_activities')
    .select(DISCOVERY_ACTIVITY_COLUMNS)
    .neq('trust_status', 'ferme')
    .limit(limit);

  if (bboxParam) {
    const parts = bboxParam.split(',').map(Number);
    if (parts.length === 4 && parts.every(Number.isFinite)) {
      const [minLon, minLat, maxLon, maxLat] = parts;
      query = query
        .gte('lon', Math.min(minLon, maxLon))
        .lte('lon', Math.max(minLon, maxLon))
        .gte('lat', Math.min(minLat, maxLat))
        .lte('lat', Math.max(minLat, maxLat));
    }
  }

  if (typeParam && VALID_TYPE_IDS.has(typeParam)) {
    query = query.eq('activity_type', typeParam);
  }

  if (qParam && qParam.length >= 2) {
    const safe = qParam.replace(/[%_]/g, '');
    query = query.or(`name.ilike.%${safe}%,location_label.ilike.%${safe}%,description.ilike.%${safe}%`);
  }

  if (sortParam === 'recent') {
    query = query.order('created_at', { ascending: false });
  } else {
    query = query.order('score', { ascending: false }).order('created_at', { ascending: false });
  }

  const [{ data: rows, error }, { data: authData }] = await Promise.all([
    query,
    supabase.auth.getUser(),
  ]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const list = (rows ?? []) as DiscoveryActivityRow[];
  const userId = authData.user?.id ?? null;

  const [authorsMap, votesRes] = await Promise.all([
    loadAuthorsMap(
      supabase,
      list.map((r) => r.created_by)
    ),
    userId && list.length > 0
      ? supabase
          .from('discovery_activity_votes')
          .select('activity_id, vote')
          .eq('user_id', userId)
          .in(
            'activity_id',
            list.map((r) => r.id)
          )
      : Promise.resolve({ data: [] }),
  ]);

  const userVoteMap = new Map<string, -1 | 0 | 1>();
  for (const v of (votesRes.data ?? []) as Array<{ activity_id: string; vote: number }>) {
    userVoteMap.set(v.activity_id, v.vote === 1 ? 1 : v.vote === -1 ? -1 : 0);
  }

  const activities = list.map((r) =>
    mapActivityRow(
      r,
      r.created_by ? authorsMap.get(r.created_by) ?? null : null,
      userVoteMap.get(r.id) ?? 0
    )
  );

  return NextResponse.json(
    { activities },
    {
      headers: {
        'Cache-Control': userId
          ? 'private, max-age=15'
          : 'public, s-maxage=30, stale-while-revalidate=120',
      },
    }
  );
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: 'Connectez-vous pour ajouter une activité découverte.' },
      { status: 401 }
    );
  }

  const rl = await rateLimit({
    key: `discovery:create:${user.id}`,
    limit: 15,
    windowMs: 10 * 60_000,
    failMode: 'open',
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Trop de créations rapides. Réessayez dans quelques minutes.' },
      { status: 429, headers: rateLimitHeaders(rl) }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const cleanUrl = sanitizeWebsiteUrl(input.websiteUrl);
  const priceLabel =
    input.priceLabel.trim() ||
    (input.priceEur != null && input.priceEur > 0 ? `${input.priceEur} €` : 'Gratuit');

  const { data: inserted, error: insertErr } = await supabase
    .from('discovery_activities')
    .insert({
      name: input.name,
      activity_type: input.activityType as DiscoveryActivityTypeId,
      description: input.description,
      lat: input.lat,
      lon: input.lon,
      location_label: input.locationLabel,
      country_code: input.countryCode ? input.countryCode.toUpperCase() : null,
      price_label: priceLabel,
      price_eur: input.priceEur ?? null,
      opening_hours: input.openingHours || 'Accès libre',
      website_url: cleanUrl,
      phone: input.phone || null,
      access_notes: input.accessNotes,
      duration_min: input.durationMin ?? null,
      best_seasons: input.bestSeasons ?? ['printemps', 'ete', 'automne'],
      recommended_gear_ids: input.recommendedGearIds ?? [],
      tags: input.tags ?? [],
      cover_image_url: input.coverImageUrl || null,
      upvotes_count: 1,
      downvotes_count: 0,
      score: 1,
      trust_status: 'nouveau',
      revision_count: 1,
      created_by: user.id,
      last_edited_by: user.id,
    })
    .select(DISCOVERY_ACTIVITY_COLUMNS)
    .single();

  if (insertErr || !inserted) {
    return NextResponse.json(
      { error: insertErr?.message ?? 'Impossible de créer cette activité.' },
      { status: 500 }
    );
  }

  const row = inserted as DiscoveryActivityRow;

  // Enregistre automatiquement le vote +1 initial du créateur
  await supabase.from('discovery_activity_votes').upsert(
    { activity_id: row.id, user_id: user.id, vote: 1 },
    { onConflict: 'activity_id,user_id' }
  );

  // Publication automatique dans le fil d'actu Communauté si demandée (activée par défaut)
  let linkedPostId: string | null = null;
  if (input.publishToFeed) {
    const typeLbl = activityTypeLabel(row.activity_type);
    const lines = [
      `📍 Activité découverte partagée (${typeLbl}) — ${row.location_label || `${row.lat.toFixed(3)}, ${row.lon.toFixed(3)}`}`,
      row.description ? row.description : '',
      `💶 ${row.price_label} · 🕒 ${row.opening_hours}`,
    ].filter(Boolean);

    const { data: postRow } = await supabase
      .from('community_posts')
      .insert({
        author_id: user.id,
        title: row.name,
        content: lines.join('\n\n'),
        post_type: 'share',
        image_url: row.cover_image_url,
        audience: 'public',
        snapshot_payload: buildDiscoveryFeedSnapshot(row),
        creation_meta: {
          kind: 'discovery_activity',
          activity_id: row.id,
          lat: row.lat,
          lon: row.lon,
          location_label: row.location_label,
        },
      })
      .select('id')
      .maybeSingle();

    if (postRow?.id) {
      linkedPostId = postRow.id as string;
      await supabase
        .from('discovery_activities')
        .update({ linked_post_id: linkedPostId })
        .eq('id', row.id);
      row.linked_post_id = linkedPostId;
    }
  }

  const authorsMap = await loadAuthorsMap(supabase, [user.id]);
  const activity = mapActivityRow(row, authorsMap.get(user.id) ?? null, 1);

  return NextResponse.json({ activity, linkedPostId }, { status: 201 });
}
