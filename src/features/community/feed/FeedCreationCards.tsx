'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppImage from '@/components/ui/AppImage';
import { createClient } from '@/lib/supabase/client';
import { ClubCrest } from '@/features/community/v2/shared/ClubCrest';
import type { EventCardVM } from '@/features/community/v2/shared/types';
import { activityLabel, normalizeRouteTrace } from '@/features/community/v2/data/communityFeedMappers';
import { setCarnetLike } from '@/features/community/v2/data/communityMutations';
import { KitRectangularPreviewV2 } from '@/features/community/v2/create/forms/KitRectangularPreviewV2';
import type { KitFormValuesV2, KitItemV2 } from '@/features/community/v2/create/engine/createSchemasV2';
import { EngagementBar } from '@/components/social-kit';
import { Check, ChevronRight, Download, Mountain, ShieldCheck } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import type { FeedPost } from './useCommunityFeed';

type CreationMetaRecord = Record<string, unknown>;

const CARD_DEDUPE_TTL_MS = 60_000;
const sortieEventCache = new Map<string, { data: Record<string, unknown> | null; at: number }>();
const sortieEventInFlight = new Map<string, Promise<Record<string, unknown> | null>>();
const kitCardCache = new Map<string, { kitRow: Record<string, unknown> | null; rows: Array<Record<string, unknown>>; at: number }>();
const kitCardInFlight = new Map<string, Promise<{ kitRow: Record<string, unknown> | null; rows: Array<Record<string, unknown>> }>>();
const carnetCardCache = new Map<string, {
  carnetRow: Record<string, unknown> | null;
  etapeRows: Array<Record<string, unknown>>;
  likesRows: Array<{ user_id?: string | null }>;
  commentsCount: number | null;
  at: number;
}>();
const carnetCardInFlight = new Map<string, Promise<{
  carnetRow: Record<string, unknown> | null;
  etapeRows: Array<Record<string, unknown>>;
  likesRows: Array<{ user_id?: string | null }>;
  commentsCount: number | null;
}>>();

function fetchSortieEventDeduped(eventId: string): Promise<Record<string, unknown> | null> {
  const cached = sortieEventCache.get(eventId);
  if (cached && Date.now() - cached.at < CARD_DEDUPE_TTL_MS) return Promise.resolve(cached.data);
  const existing = sortieEventInFlight.get(eventId);
  if (existing) return existing;
  const supabase = createClient();
  const req = Promise.resolve(
    supabase
      .from('events')
      .select(
        'id, title, activity, type, starts_at, ends_at, event_date, location, meeting_point, level, distance_km, elevation_gain_m, duration, cover_image, cover_alt, max_participants, current_participants, waitlist_enabled',
      )
      .eq('id', eventId)
      .maybeSingle(),
  )
    .then(({ data }) => {
      const row = (data as Record<string, unknown> | null) ?? null;
      sortieEventCache.set(eventId, { data: row, at: Date.now() });
      return row;
    })
    .catch(() => null)
    .finally(() => {
      sortieEventInFlight.delete(eventId);
    });
  sortieEventInFlight.set(eventId, req);
  return req;
}

function fetchKitCardDeduped(kitId: string) {
  const cached = kitCardCache.get(kitId);
  if (cached && Date.now() - cached.at < CARD_DEDUPE_TTL_MS) return Promise.resolve(cached);
  const existing = kitCardInFlight.get(kitId);
  if (existing) return existing;
  const supabase = createClient();
  const req = Promise.all([
    supabase.from('materiel_kits').select('id, name, season, total_weight_g').eq('id', kitId).maybeSingle(),
    supabase.from('materiel_kit_items').select('id, name, category, weight_g, quantity, is_checked').eq('kit_id', kitId).limit(30),
  ])
    .then(([kitRes, itemsRes]) => {
      const payload = {
        kitRow: (kitRes.data as Record<string, unknown> | null) ?? null,
        rows: (itemsRes.data ?? []) as Array<Record<string, unknown>>,
      };
      kitCardCache.set(kitId, { ...payload, at: Date.now() });
      return payload;
    })
    .catch(() => ({ kitRow: null, rows: [] as Array<Record<string, unknown>> }))
    .finally(() => {
      kitCardInFlight.delete(kitId);
    });
  kitCardInFlight.set(kitId, req);
  return req;
}

function fetchCarnetCardDeduped(carnetId: string) {
  const cached = carnetCardCache.get(carnetId);
  if (cached && Date.now() - cached.at < CARD_DEDUPE_TTL_MS) return Promise.resolve(cached);
  const existing = carnetCardInFlight.get(carnetId);
  if (existing) return existing;
  const supabase = createClient();
  const req = Promise.all([
    supabase
      .from('carnets')
      .select('title, destination, start_date, end_date, cover_image, distance_km, denivele_m')
      .eq('id', carnetId)
      .maybeSingle(),
    supabase.from('carnet_etapes').select('jour_numero, distance_km, denivele_m').eq('carnet_id', carnetId).limit(50),
    supabase.from('carnet_likes').select('user_id').eq('carnet_id', carnetId),
    supabase.from('carnet_comments').select('id', { count: 'exact', head: true }).eq('carnet_id', carnetId),
  ])
    .then(([carnetRes, etapesRes, likesRes, commentsRes]) => {
      const payload = {
        carnetRow: (carnetRes.data as Record<string, unknown> | null) ?? null,
        etapeRows: (etapesRes.data ?? []) as Array<Record<string, unknown>>,
        likesRows: (likesRes.data ?? []) as Array<{ user_id?: string | null }>,
        commentsCount: typeof commentsRes.count === 'number' ? commentsRes.count : null,
      };
      carnetCardCache.set(carnetId, { ...payload, at: Date.now() });
      return payload;
    })
    .catch(() => ({
      carnetRow: null,
      etapeRows: [] as Array<Record<string, unknown>>,
      likesRows: [] as Array<{ user_id?: string | null }>,
      commentsCount: null,
    }))
    .finally(() => {
      carnetCardInFlight.delete(carnetId);
    });
  carnetCardInFlight.set(carnetId, req);
  return req;
}

export function isSortiePost(post: FeedPost): boolean {
  const meta = (post.creation_meta ?? null) as CreationMetaRecord | null;
  if (!meta) return false;
  return (
    meta.created_from === 'create_event_with_post' ||
    meta.source === 'event' ||
    typeof meta.event_id === 'string'
  );
}

export function isKitPost(post: FeedPost): boolean {
  if (typeof post.linked_kit_id === 'string' && post.linked_kit_id.length > 0) return true;
  const meta = (post.creation_meta ?? null) as CreationMetaRecord | null;
  return Boolean(meta && meta.created_from === 'create_kit_with_items');
}

export function isCarnetPost(post: FeedPost): boolean {
  const meta = (post.creation_meta ?? null) as CreationMetaRecord | null;
  return Boolean(meta && typeof meta.carnet_id === 'string' && meta.carnet_id.length > 0);
}

export function isClubPost(post: FeedPost): boolean {
  if (isSortiePost(post) || isKitPost(post) || isCarnetPost(post)) return false;
  const meta = (post.creation_meta ?? null) as CreationMetaRecord | null;
  return Boolean(
    meta &&
      (meta.created_from === 'create_club_with_admin' ||
        (typeof meta.club_id === 'string' && meta.club_id.length > 0)),
  );
}

function normalizeSortieLevel(raw: unknown): EventCardVM['level'] {
  const val = String(raw ?? '').toLowerCase().trim();
  if (val === 'tres_facile' || val === 't1') return 'tres_facile';
  if (val === 'facile' || val === 't2') return 'facile';
  if (val === 'difficile' || val === 't4') return 'difficile';
  if (val === 'expert' || val === 't5' || val === 'tres_difficile') return 'expert';
  return 'moyen';
}

function buildFallbackEventVM(post: FeedPost): EventCardVM {
  const meta = (post.creation_meta ?? {}) as CreationMetaRecord;
  const contentTitle = (post.content ?? '').split('·')[0]?.replace(/\*\*/g, '').trim();
  const tracePts = normalizeRouteTrace(
    meta.trace ?? (meta.map_points as { trace?: unknown } | undefined)?.trace,
  );
  return {
    id: typeof meta.event_id === 'string' ? meta.event_id : post.id,
    title:
      (typeof meta.event_title === 'string' && meta.event_title.trim()) ||
      (typeof post.title === 'string' && post.title.trim()) ||
      contentTitle ||
      'Sortie communautaire',
    activity: 'rando',
    startsAt: typeof meta.starts_at === 'string' ? meta.starts_at : post.created_at ?? null,
    endsAt: null,
    eventDate: typeof meta.event_date === 'string' ? meta.event_date : '',
    location:
      (typeof meta.location === 'string' && meta.location.trim()) ||
      (typeof post.location === 'string' && post.location.trim()) ||
      'En montagne',
    meetingPoint: null,
    level: 'moyen',
    distanceKm: null,
    elevationGainM: null,
    duration: null,
    coverImage: post.image_url ?? null,
    coverAlt: post.image_alt ?? null,
    maxParticipants: 10,
    currentParticipants: 1,
    spotsLeft: 9,
    waitlistEnabled: false,
    myStatus: 'none',
    organizer: {
      id: post.author_id ?? 'org',
      name: post.author?.full_name ?? 'Organisateur',
      initials: (post.author?.full_name ?? 'O').charAt(0).toUpperCase(),
      avatarUrl: post.author?.avatar_url ?? null,
    },
    participants: [],
    participantsTotal: 1,
    clubId: post.club_id ?? null,
    clubName: null,
    kitId: null,
    description: null,
    safetyNotes: null,
    safetyChecklist: [],
    recurrence: null,
    past: false,
    distanceKmFromMe: null,
    routeTrace: tracePts,
  };
}

export function FeedSortiePostCard({
  post,
  likesCount,
  commentsCount,
  sharesCount,
  liked,
  showEngagement,
  onLike,
  onComment,
  onShare,
}: {
  post: FeedPost;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  liked: boolean;
  showEngagement: boolean;
  onLike?: () => void;
  onComment?: () => void;
  onShare: () => void;
}) {
  const router = useRouter();
  const meta = (post.creation_meta ?? {}) as CreationMetaRecord;
  const eventId = typeof meta.event_id === 'string' ? meta.event_id : null;
  const [eventVM, setEventVM] = useState<EventCardVM>(() => buildFallbackEventVM(post));

  useEffect(() => {
    if (!eventId) return;
    let alive = true;
    try {
      void fetchSortieEventDeduped(eventId).then((data) => {
          if (!alive || !data) return;
          const row = data;
          const maxP = Number(row.max_participants ?? 10) || 10;
          const curP = Number(row.current_participants ?? 1) || 1;
          setEventVM((prev) => ({
            ...prev,
            id: String(row.id ?? prev.id),
            title: String(row.title ?? prev.title),
            activity: String(row.type ?? row.activity ?? prev.activity),
            startsAt: (row.starts_at as string | null) ?? prev.startsAt,
            endsAt: (row.ends_at as string | null) ?? prev.endsAt,
            eventDate: (row.event_date as string | null) ?? prev.eventDate,
            location: String(row.location ?? prev.location),
            meetingPoint: (row.meeting_point as string | null) ?? prev.meetingPoint,
            level: normalizeSortieLevel(row.level),
            distanceKm: typeof row.distance_km === 'number' ? row.distance_km : prev.distanceKm,
            elevationGainM:
              typeof row.elevation_gain_m === 'number' ? row.elevation_gain_m : prev.elevationGainM,
            duration: (row.duration as string | null) ?? prev.duration,
            coverImage: (row.cover_image as string | null) ?? prev.coverImage,
            coverAlt: (row.cover_alt as string | null) ?? prev.coverAlt,
            maxParticipants: maxP,
            currentParticipants: curP,
            spotsLeft: Math.max(0, maxP - curP),
            waitlistEnabled: Boolean(row.waitlist_enabled),
          }));
        });
    } catch {
      /* fallback déjà en place */
    }
    return () => {
      alive = false;
    };
  }, [eventId]);

  const openSortie = () => {
    const targetId = eventVM.id;
    router.push(`/sorties/${encodeURIComponent(targetId)}`);
  };

  // Extraction date façon CompasBookingTicket (jour + mois FR majuscule + heure)
  const rawIso = eventVM.startsAt || (eventVM.eventDate ? `${eventVM.eventDate.slice(0, 10)}T09:00:00+01:00` : null);
  const parsedDate = rawIso ? new Date(rawIso) : null;
  const validDate = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null;
  const MONTHS_FR = ['JAN', 'FÉV', 'MAR', 'AVR', 'MAI', 'JUN', 'JUL', 'AOÛ', 'SEP', 'OCT', 'NOV', 'DÉC'] as const;
  const stampDay = validDate ? String(validDate.getDate()).padStart(2, '0') : '—';
  const stampMonth = validDate ? MONTHS_FR[validDate.getMonth()] ?? 'FLEX' : 'FLEX';
  const timeStr = validDate
    ? validDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : null;

  const levelLabels: Record<string, string> = {
    tres_facile: 'Très facile',
    facile: 'Facile',
    moyen: 'Moyen',
    difficile: 'Difficile',
    expert: 'Expert',
  };
  const levelText = eventVM.level ? levelLabels[eventVM.level] ?? eventVM.level : 'Sortie';
  const metaSub = [timeStr, eventVM.location].filter(Boolean).join(' · ');
  const metricParts = [
    eventVM.distanceKm != null ? `${eventVM.distanceKm.toFixed(1).replace('.', ',')} km` : null,
    eventVM.elevationGainM != null ? `+${Math.round(eventVM.elevationGainM)} m` : null,
    eventVM.duration || null,
  ].filter(Boolean);
  const metricLine = metricParts.join(' · ') || `${eventVM.spotsLeft} places`;
  const thumbSrc =
    eventVM.coverImage && (eventVM.coverImage.startsWith('https://') || eventVM.coverImage.startsWith('/'))
      ? eventVM.coverImage
      : '/assets/images/adventure-hiking.jpg';

  return (
    <div className="lkdv-feed-creation-card lkdv-feed-creation-card--sortie" data-testid="feed-sortie-card">
      <div className="lkdv-cp-ticket-card" data-level={eventVM.level ?? undefined}>
        <div
          role="button"
          tabIndex={0}
          className="lkdv-cp-ticket-main"
          aria-label={`Ouvrir la sortie ${eventVM.title}`}
          onClick={openSortie}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSortie();
            }
          }}
        >
          {/* Left date stamp stub — identique à CompasBookingTicket */}
          <span className="lkdv-cp-ticket-stub" aria-hidden="true">
            <span className="lkdv-cp-ticket-icon">
              <Mountain size={14} strokeWidth={2.2} />
            </span>
            <span className="lkdv-cp-ticket-day">{stampDay}</span>
            <span className="lkdv-cp-ticket-month">{stampMonth}</span>
          </span>

          {/* Perforated vertical divider with top & bottom notches */}
          <span className="lkdv-cp-ticket-perf" aria-hidden="true" />

          {/* Center body */}
          <span className="lkdv-cp-ticket-body">
            <span className="lkdv-cp-ticket-top">
              <span className="lkdv-cp-ticket-kind-tag">{levelText}</span>
              <span className="lkdv-cp-ticket-chip">
                <ShieldCheck size={11} aria-hidden="true" />
                {eventVM.spotsLeft > 0 ? `${eventVM.spotsLeft} places` : 'Complet'}
              </span>
            </span>

            <span className="lkdv-cp-ticket-title">{eventVM.title}</span>

            {metaSub ? (
              <span className="lkdv-cp-ticket-meta">
                <span className="lkdv-cp-ticket-sub">{metaSub}</span>
              </span>
            ) : null}

            <span className="lkdv-cp-ticket-price-row">
              <span className="lkdv-cp-ticket-price">{metricLine}</span>
            </span>
          </span>

          {/* Right visual thumbnail + slim full-height forest arrow button */}
          <span className="lkdv-cp-ticket-visual-group">
            <span className="lkdv-cp-ticket-thumb">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumbSrc} alt={eventVM.title} loading="lazy" />
            </span>
            <button
              type="button"
              className="lkdv-cp-ticket-arrow-btn"
              aria-label={`Voir la sortie ${eventVM.title}`}
              onClick={(e) => {
                e.stopPropagation();
                openSortie();
              }}
            >
              <ChevronRight size={15} strokeWidth={2.6} aria-hidden="true" />
            </button>
          </span>
        </div>
      </div>

      {showEngagement ? (
        <div className="lkdv-feed-sortie-engage">
          <EngagementBar
            tone="ink"
            likesCount={likesCount}
            commentsCount={commentsCount}
            sharesCount={sharesCount}
            liked={liked}
            onLike={onLike ?? (() => undefined)}
            onComment={onComment ?? (() => undefined)}
            onShare={onShare}
          />
        </div>
      ) : null}
    </div>
  );
}

export function FeedKitPostCard({
  post,
  userId,
  likesCount,
  commentsCount,
  sharesCount,
  liked,
  showEngagement,
  onLike,
  onComment,
  onShare,
}: {
  post: FeedPost;
  userId?: string | null;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  liked: boolean;
  showEngagement: boolean;
  onLike?: () => void;
  onComment?: () => void;
  onShare: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const meta = (post.creation_meta ?? {}) as CreationMetaRecord;
  const kitId =
    (typeof post.linked_kit_id === 'string' && post.linked_kit_id) ||
    (typeof meta.kit_id === 'string' ? meta.kit_id : null);
  const fallbackName =
    (typeof meta.kit_name === 'string' && meta.kit_name.trim()) ||
    (post.content ?? '').split('·')[0]?.replace(/Mon kit|[«»]/g, '').trim() ||
    'Kit d’aventure';

  const snap = (post.snapshot_payload ?? {}) as Record<string, unknown>;
  const snapItemsRaw = Array.isArray(snap.items)
    ? snap.items
    : Array.isArray(meta.items)
      ? meta.items
      : [];
  const snapItems: KitItemV2[] = (snapItemsRaw as Array<Record<string, unknown>>)
    .filter((r) => r && typeof r === 'object')
    .map((r, i) => ({
      id: String(r.id ?? `snap-${i}`),
      name: String(r.name ?? 'Objet'),
      category: String(r.category ?? 'Divers'),
      weightG: Number(r.weight_g ?? r.weightG ?? 0) || 0,
      quantity: Math.max(1, Number(r.quantity ?? 1) || 1),
      isChecked: Boolean(r.is_checked ?? r.isChecked ?? true),
      layer: 'sac',
      ownershipId: null,
      productId: null,
    }));
  const initialWeightG =
    Number(snap.total_weight_g ?? meta.total_weight_g ?? meta.kit_weight_g ?? 0) || null;
  const initialItemCount =
    Number(snap.items_count ?? meta.items_count ?? meta.kit_items_count ?? 0) || null;

  const [kitValues, setKitValues] = useState<Pick<KitFormValuesV2, 'name' | 'model' | 'season' | 'seasons' | 'goal'>>({
    name: fallbackName,
    model: 'bivouac',
    season: 'toute_saison',
    seasons: [],
    goal: 'light',
  });
  const [kitItems, setKitItems] = useState<KitItemV2[]>(snapItems);
  const [fallbackWeightG, setFallbackWeightG] = useState<number | null>(initialWeightG);
  const [fallbackItemCount, setFallbackItemCount] = useState<number | null>(initialItemCount);
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState(false);

  useEffect(() => {
    if (!kitId) return;
    let alive = true;
    try {
      void fetchKitCardDeduped(kitId).then(async ({ kitRow, rows }) => {
        if (!alive) return;
        if (kitRow) {
          setKitValues((prev) => ({
            ...prev,
            name: String(kitRow.name ?? prev.name),
            season: (String(kitRow.season ?? 'toute_saison') as KitFormValuesV2['season']),
          }));
          const rowWeight = Number(kitRow.total_weight_g ?? 0) || null;
          if (rowWeight) setFallbackWeightG(rowWeight);
        }
        if (rows.length > 0) {
          setKitItems(
            rows.map((r, i) => ({
              id: String(r.id ?? `item-${i}`),
              name: String(r.name ?? 'Objet'),
              category: String(r.category ?? 'Divers'),
              weightG: Number(r.weight_g ?? 0) || 0,
              quantity: Math.max(1, Number(r.quantity ?? 1) || 1),
              isChecked: Boolean(r.is_checked ?? true),
              layer: 'sac',
              ownershipId: null,
              productId: null,
            })),
          );
          return;
        }
        if (snapItems.length === 0 && typeof fetch === 'function') {
          try {
            const res = await fetch(`/api/kits/public?ids=${encodeURIComponent(kitId)}`);
            if (!alive || !res.ok) return;
            const body = (await res.json().catch(() => null)) as {
              kits?: Array<{
                name?: string | null;
                season?: string | null;
                total_weight_g?: number | null;
                items?: Array<Record<string, unknown>>;
              }>;
            } | null;
            const pk = body?.kits?.[0];
            if (!pk) return;
            if (pk.total_weight_g) setFallbackWeightG(Number(pk.total_weight_g) || null);
            if (Array.isArray(pk.items) && pk.items.length > 0) {
              setFallbackItemCount(pk.items.length);
              setKitItems(
                pk.items.map((r, i) => ({
                  id: String(r.id ?? `pub-${i}`),
                  name: String(r.name ?? 'Objet'),
                  category: String(r.category ?? 'Divers'),
                  weightG: Number(r.weight_g ?? 0) || 0,
                  quantity: Math.max(1, Number(r.quantity ?? 1) || 1),
                  isChecked: Boolean(r.is_checked ?? true),
                  layer: 'sac',
                  ownershipId: null,
                  productId: null,
                })),
              );
            }
          } catch {
            /* fallback déjà en place */
          }
        }
      });
    } catch {
      /* fallback déjà en place */
    }
    return () => {
      alive = false;
    };
  }, [kitId, snapItems.length]);

  const handleForkKit = async (event: React.MouseEvent) => {
    event.stopPropagation();
    if (!kitId || importing) return;
    if (!userId) {
      toast('Connectez-vous pour reprendre ce kit.', 'info');
      return;
    }
    setImporting(true);
    try {
      const res = await fetch('/api/materiel/fork', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kit_id: kitId }),
      });
      if (!res.ok) throw new Error('Import impossible');
      const payload = (await res.json().catch(() => null)) as { kit?: { id?: string } } | null;
      const forkedId = payload?.kit?.id;
      setImported(true);
      toast('Kit repris — ouverture du Kit Studio…', 'success');
      router.push(forkedId ? `/kit-studio?kit=${encodeURIComponent(forkedId)}` : '/kit-studio');
    } catch {
      toast('Impossible de reprendre ce kit.', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="lkdv-feed-creation-card" data-testid="feed-kit-card">
      <div className="lkdv-feed-kit-preview-wrap">
        <KitRectangularPreviewV2
          items={kitItems}
          values={kitValues}
          fallbackWeightG={fallbackWeightG}
          fallbackItemCount={fallbackItemCount}
        />
        {kitId ? (
          <button
            type="button"
            className="lkdv-feed-kit-import-pill lkdv-feed-kit-import-pill--inside"
            onClick={(e) => void handleForkKit(e)}
            disabled={importing}
            aria-label="Reprendre ce kit dans le Kit Studio"
          >
            {imported ? <Check size={13} aria-hidden="true" /> : <Download size={13} aria-hidden="true" />}
            <span>{importing ? 'Ouverture…' : 'Reprendre ce kit'}</span>
          </button>
        ) : null}
      </div>
      {showEngagement ? (
        <div className="lkdv-feed-creation-actions">
          <EngagementBar
            tone="ink"
            likesCount={likesCount}
            commentsCount={commentsCount}
            sharesCount={sharesCount}
            liked={liked}
            onLike={onLike ?? (() => undefined)}
            onComment={onComment ?? (() => undefined)}
            onShare={onShare}
          />
        </div>
      ) : null}
    </div>
  );
}

export function FeedCarnetPostCard({
  post,
  userId,
  likesCount,
  commentsCount,
  sharesCount,
  liked,
  showEngagement,
  onLike,
  onComment,
  onShare,
}: {
  post: FeedPost;
  userId?: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  liked: boolean;
  showEngagement: boolean;
  onLike?: () => void;
  onComment?: () => void;
  onShare: () => void;
}) {
  const meta = (post.creation_meta ?? {}) as CreationMetaRecord;
  const carnetId = typeof meta.carnet_id === 'string' ? meta.carnet_id : '';
  const snapCarnet = (post.snapshot_payload ?? {}) as CreationMetaRecord;
  const metaDistanceKm = Number(
    meta.carnet_distance_km ?? meta.distance_km ?? snapCarnet.distance_km ?? 0,
  );
  const metaElevationM = Number(
    meta.carnet_elevation_gain_m ?? meta.denivele_m ?? meta.elevation_gain_m ?? snapCarnet.denivele_m ?? 0,
  );
  const [carnet, setCarnet] = useState<{
    title: string;
    destination: string | null;
    days: number;
    distanceKm: number | null;
    elevationGainM: number | null;
    coverImage: string | null;
  }>(() => ({
    title:
      (typeof meta.carnet_title === 'string' && meta.carnet_title.trim()) ||
      (post.content ?? '').split('·')[0]?.trim() ||
      'Carnet de voyage',
    destination:
      typeof meta.carnet_destination === 'string' && meta.carnet_destination.trim()
        ? meta.carnet_destination.trim()
        : null,
    days: Number(meta.carnet_days ?? 1) || 1,
    distanceKm: Number.isFinite(metaDistanceKm) && metaDistanceKm > 0 ? metaDistanceKm : null,
    elevationGainM: Number.isFinite(metaElevationM) && metaElevationM > 0 ? metaElevationM : null,
    coverImage:
      (typeof meta.carnet_cover === 'string' && meta.carnet_cover) || post.image_url || null,
  }));
  const [carnetLiked, setCarnetLiked] = useState<boolean | null>(null);
  const [carnetLikesCount, setCarnetLikesCount] = useState<number | null>(null);
  const [carnetCommentsCount, setCarnetCommentsCount] = useState<number | null>(null);

  useEffect(() => {
    if (!carnetId) return;
    let alive = true;
    try {
      void fetchCarnetCardDeduped(carnetId).then(({ carnetRow: row, etapeRows, likesRows, commentsCount }) => {
        if (!alive) return;
        const likesRes = { data: likesRows };
        const commentsRes = { count: commentsCount };
        const etapesDist = etapeRows.reduce((s, e) => s + (Number(e.distance_km ?? 0) || 0), 0);
        const etapesElev = etapeRows.reduce((s, e) => s + (Number(e.denivele_m ?? 0) || 0), 0);
        if (row) {
          let computedDays: number | null = null;
          if (typeof row.start_date === 'string' && typeof row.end_date === 'string') {
            const ms = Date.parse(row.end_date) - Date.parse(row.start_date);
            if (Number.isFinite(ms) && ms >= 0) {
              computedDays = Math.max(1, Math.round(ms / 86_400_000) + 1);
            }
          }
          const headerDist = Number(row.distance_km ?? 0);
          const headerElev = Number(row.denivele_m ?? 0);
          const reconciledDist =
            Number.isFinite(headerDist) && headerDist > 0
              ? headerDist
              : etapesDist > 0
                ? Math.round(etapesDist * 10) / 10
                : null;
          const reconciledElev =
            Number.isFinite(headerElev) && headerElev > 0
              ? Math.round(headerElev)
              : etapesElev > 0
                ? Math.round(etapesElev)
                : null;
          setCarnet((prev) => ({
            title: String(row.title ?? prev.title),
            destination: typeof row.destination === 'string' ? row.destination : prev.destination,
            days: computedDays ?? (etapeRows.length > 0 ? Math.max(prev.days, etapeRows.length) : prev.days),
            distanceKm: reconciledDist ?? prev.distanceKm,
            elevationGainM: reconciledElev ?? prev.elevationGainM,
            coverImage:
              typeof row.cover_image === 'string' && row.cover_image
                ? row.cover_image
                : prev.coverImage,
          }));
        } else if (etapeRows.length > 0) {
          setCarnet((prev) => ({
            ...prev,
            days: Math.max(prev.days, etapeRows.length),
            distanceKm: prev.distanceKm ?? (etapesDist > 0 ? Math.round(etapesDist * 10) / 10 : null),
            elevationGainM: prev.elevationGainM ?? (etapesElev > 0 ? Math.round(etapesElev) : null),
          }));
        }
        const likeRows = (likesRes.data ?? []) as Array<{ user_id?: string }>;
        setCarnetLikesCount(likeRows.length);
        if (userId) {
          setCarnetLiked(likeRows.some((r) => r.user_id === userId));
        }
        if (typeof commentsRes.count === 'number') {
          setCarnetCommentsCount(commentsRes.count);
        }
      });
    } catch {
      /* fallback déjà en place */
    }
    return () => {
      alive = false;
    };
  }, [carnetId, userId]);

  const effectiveLiked = carnetLiked ?? liked;
  const effectiveLikesCount = carnetLikesCount ?? likesCount;
  const effectiveCommentsCount = carnetCommentsCount ?? commentsCount;

  const handleSyncedLike = () => {
    const nextLiked = !effectiveLiked;
    setCarnetLiked(nextLiked);
    setCarnetLikesCount((prev) =>
      Math.max(0, (prev ?? effectiveLikesCount) + (nextLiked ? 1 : -1)),
    );
    if (carnetId && userId) {
      void setCarnetLike(carnetId, nextLiked, userId);
    } else {
      onLike?.();
    }
  };

  return (
    <div className="lkdv-feed-creation-card" data-testid="feed-carnet-card">
      <article
        className={`lkdv-carnet-card lkdv-cv2c-carnet-ig-editor lkdv-cv2x-carnet-ig-tile${carnet.coverImage ? ' has-cover-bg' : ''}`}
      >
        {carnet.coverImage ? (
          <span className="lkdv-cv2x-carnet-bg" aria-hidden="true">
            <AppImage
              src={carnet.coverImage}
              alt=""
              fill
              sizes="400px"
              className="lkdv-cv2x-carnet-bg-img"
            />
            <span className="lkdv-cv2x-carnet-bg-scrim" />
          </span>
        ) : null}
        <Link
          className="lkdv-carnet-card-scroll lkdv-cv2x-tile-link"
          href={carnetId ? `/carnets/${carnetId}` : '/communaute'}
        >
          <div className="lkdv-ig-header">
            <div className="lkdv-ig-avi-wrap">
              <span className="lkdv-ig-avi">
                {carnet.coverImage ? (
                  <AppImage
                    src={carnet.coverImage}
                    alt=""
                    fill
                    sizes="66px"
                    className="lkdv-cv2x-cover-img"
                  />
                ) : (
                  <span className="lkdv-cv2c-ig-avi-initials">
                    {carnet.title.slice(0, 1).toUpperCase()}
                  </span>
                )}
              </span>
            </div>
            <div className="lkdv-ig-stats" role="group" aria-label="Statistiques du carnet">
              <div className="lkdv-ig-stat">
                <b>{carnet.days}</b>
                <span>{carnet.days > 1 ? 'jours' : 'jour'}</span>
              </div>
              <div className="lkdv-ig-stat">
                <b>{carnet.distanceKm != null ? Math.round(carnet.distanceKm) : '—'}</b>
                <span>km</span>
              </div>
              <div className="lkdv-ig-stat">
                <b>{carnet.elevationGainM != null ? `+${Math.round(carnet.elevationGainM)}` : '—'}</b>
                <span>D+ m</span>
              </div>
            </div>
          </div>
          <div className="lkdv-ig-bio">
            <span className="lkdv-ig-name lkdv-cv2x-carnet-title">{carnet.title}</span>
            {carnet.destination ? (
              <span className="lkdv-ig-handle-sub lkdv-cv2-meta">{carnet.destination}</span>
            ) : null}
          </div>
        </Link>
      </article>
      {showEngagement ? (
        <div className="lkdv-feed-creation-actions">
          <EngagementBar
            tone="ink"
            likesCount={effectiveLikesCount}
            commentsCount={effectiveCommentsCount}
            sharesCount={sharesCount}
            liked={effectiveLiked}
            onLike={onLike ? handleSyncedLike : () => undefined}
            onComment={onComment ?? (() => undefined)}
            onShare={onShare}
          />
        </div>
      ) : null}
    </div>
  );
}

export function FeedClubPostCard({
  post,
  likesCount,
  commentsCount,
  sharesCount,
  liked,
  showEngagement,
  onLike,
  onComment,
  onShare,
}: {
  post: FeedPost;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  liked: boolean;
  showEngagement: boolean;
  onLike?: () => void;
  onComment?: () => void;
  onShare: () => void;
}) {
  const meta = (post.creation_meta ?? {}) as CreationMetaRecord;
  const clubId =
    (typeof meta.club_id === 'string' && meta.club_id) ||
    (typeof post.club_id === 'string' && post.club_id) ||
    '';
  const [club, setClub] = useState<{
    slug: string;
    name: string;
    category: string;
    zoneLabel: string | null;
    privacy: 'open' | 'closed';
    membersCount: number;
    eventsCount: number;
    coverImage: string | null;
  }>(() => ({
    slug: typeof meta.club_slug === 'string' ? meta.club_slug : clubId,
    name:
      (typeof meta.club_name === 'string' && meta.club_name.trim()) ||
      (post.content ?? '').split('·')[0]?.trim() ||
      'Club',
    category: typeof meta.club_category === 'string' ? meta.club_category : 'rando',
    zoneLabel:
      typeof meta.club_zone === 'string' && meta.club_zone.trim() ? meta.club_zone.trim() : null,
    privacy: meta.club_privacy === 'closed' ? 'closed' : 'open',
    membersCount: 1,
    eventsCount: 0,
    coverImage:
      (typeof meta.club_cover === 'string' && meta.club_cover) || post.image_url || null,
  }));

  useEffect(() => {
    if (!clubId) return;
    let alive = true;
    try {
      const supabase = createClient();
      void supabase
        .from('clubs')
        .select('slug, name, category, zone_label, privacy, members_count, cover_image')
        .eq('id', clubId)
        .maybeSingle()
        .then(({ data }) => {
          if (!alive || !data) return;
          const row = data as Record<string, unknown>;
          setClub((prev) => ({
            slug: String(row.slug ?? prev.slug),
            name: String(row.name ?? prev.name),
            category: String(row.category ?? prev.category),
            zoneLabel: typeof row.zone_label === 'string' ? row.zone_label : prev.zoneLabel,
            privacy: row.privacy === 'closed' ? 'closed' : 'open',
            membersCount: Number(row.members_count ?? prev.membersCount) || 1,
            eventsCount: prev.eventsCount,
            coverImage:
              typeof row.cover_image === 'string' && row.cover_image
                ? row.cover_image
                : prev.coverImage,
          }));
        });
    } catch {
      /* fallback déjà en place */
    }
    return () => {
      alive = false;
    };
  }, [clubId]);

  const metaLine = [activityLabel(club.category), club.zoneLabel].filter(Boolean).join(' · ');

  return (
    <div className="lkdv-feed-creation-card" data-testid="feed-club-card">
      <article
        className={`lkdv-carnet-card lkdv-cv2c-carnet-ig-editor lkdv-cv2x-carnet-ig-tile lkdv-cv2x-club-ig-tile${club.coverImage ? ' has-cover-bg' : ''}`}
      >
        {club.coverImage ? (
          <span className="lkdv-cv2x-carnet-bg" aria-hidden="true">
            <AppImage
              src={club.coverImage}
              alt=""
              fill
              sizes="400px"
              className="lkdv-cv2x-carnet-bg-img"
            />
            <span className="lkdv-cv2x-carnet-bg-scrim" />
          </span>
        ) : null}
        <Link
          className="lkdv-carnet-card-scroll lkdv-cv2x-tile-link"
          href={club.slug ? `/clubs/${club.slug}` : '/communaute'}
        >
          <div className="lkdv-ig-header">
            <div className="lkdv-ig-avi-wrap">
              <span className="lkdv-ig-avi">
                {club.coverImage ? (
                  <AppImage
                    src={club.coverImage}
                    alt=""
                    fill
                    sizes="66px"
                    className="lkdv-cv2x-cover-img"
                  />
                ) : (
                  <ClubCrest name={club.name} activity={club.category} seed={clubId || club.name} size={62} />
                )}
              </span>
            </div>
            <div className="lkdv-ig-stats" role="group" aria-label="Statistiques du club">
              <div className="lkdv-ig-stat">
                <b>{club.membersCount}</b>
                <span>{club.membersCount > 1 ? 'membres' : 'membre'}</span>
              </div>
              <div className="lkdv-ig-stat">
                <b>{club.eventsCount}</b>
                <span>{club.eventsCount > 1 ? 'sorties' : 'sortie'}</span>
              </div>
              <div className="lkdv-ig-stat">
                <b>{club.privacy === 'closed' ? 'Privé' : 'Ouvert'}</b>
                <span>accès</span>
              </div>
            </div>
          </div>
          <div className="lkdv-ig-bio">
            <span className="lkdv-ig-name lkdv-cv2x-carnet-title">{club.name}</span>
            {metaLine ? <span className="lkdv-ig-handle-sub lkdv-cv2-meta">{metaLine}</span> : null}
          </div>
        </Link>
      </article>
      {showEngagement ? (
        <div className="lkdv-feed-creation-actions">
          <EngagementBar
            tone="ink"
            likesCount={likesCount}
            commentsCount={commentsCount}
            sharesCount={sharesCount}
            liked={liked}
            onLike={onLike ?? (() => undefined)}
            onComment={onComment ?? (() => undefined)}
            onShare={onShare}
          />
        </div>
      ) : null}
    </div>
  );
}
