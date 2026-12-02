'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { KitFilter, KitSort } from '../../shared/types';
import { KitRectangularPreviewV2 } from '../../create/forms/KitRectangularPreviewV2';
import type { KitFormValuesV2, KitItemV2 } from '../../create/engine/createSchemasV2';
import { ExploreEmpty, ExploreError, ExploreOfflineBanner, ExploreSkeleton } from '../ExploreStates';
import { ExploreWorldMap } from '../details/LazyExploreWorldMap';
import { normalizeRouteTrace } from '../../data/communityFeedMappers';
import { routeTraceFromMapPoints } from '../../data/communityDetails';

function kitSvgPath(points: ReadonlyArray<[number, number]>): string {
  return points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`).join(' ');
}

interface KitUsageTrace {
  label: string;
  points: Array<[number, number]>;
}

interface ExploreKitEntry {
  id: string;
  values: Pick<KitFormValuesV2, 'name' | 'model' | 'season' | 'seasons' | 'goal'>;
  items: KitItemV2[];
  fallbackWeightG?: number | null;
  fallbackItemCount?: number | null;
  usage?: KitUsageTrace | null;
}

export interface KitsPaneProps {
  filter: KitFilter;
  sort?: KitSort;
  season?: string | null;
  userId: string | null;
  online: boolean;
  onCreateKit: () => void;
  onDiscoverGlobal?: () => void;
}

const PAGE_SIZE = 10;

export function KitsPane({
  filter,
  sort = 'recent',
  season = null,
  userId,
  online,
  onCreateKit,
  onDiscoverGlobal,
}: KitsPaneProps) {
  const [kits, setKits] = useState<ExploreKitEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const loadPage = useCallback(
    async (offset: number, replace: boolean) => {
      if (filter === 'map') return;
      if ((filter === 'mine' || filter === 'following') && !userId) {
        setKits([]);
        setLoading(false);
        setHasMore(false);
        return;
      }
      if (replace) setLoading(true);
      else setLoadingMore(true);
      setError(null);
      try {
        const supabase = createClient();

        let followerNetworkIds: string[] | null = null;
        if (filter === 'following' && userId) {
          const [followingRes, followersRes] = await Promise.all([
            supabase.from('user_follows').select('following_id').eq('follower_id', userId).limit(200),
            supabase.from('user_follows').select('follower_id').eq('following_id', userId).limit(200),
          ]);
          const idSet = new Set<string>();
          for (const row of (followingRes.data ?? []) as Array<{ following_id?: string }>) {
            if (row.following_id) idSet.add(String(row.following_id));
          }
          for (const row of (followersRes.data ?? []) as Array<{ follower_id?: string }>) {
            if (row.follower_id) idSet.add(String(row.follower_id));
          }
          idSet.delete(userId);
          followerNetworkIds = Array.from(idSet);
          if (followerNetworkIds.length === 0) {
            setKits([]);
            setHasMore(false);
            setLoading(false);
            setLoadingMore(false);
            return;
          }
        }

        let query = supabase
          .from('materiel_kits')
          .select('id, name, season, total_weight_g, created_at')
          .eq('is_trashed', false);

        if (filter === 'mine' && userId) {
          query = query.eq('user_id', userId);
        } else if (filter === 'following' && followerNetworkIds) {
          query = query.eq('is_public', true).in('user_id', followerNetworkIds);
        } else {
          query = query.eq('is_public', true);
        }

        if (season) {
          query = query.ilike('season', `%${season}%`);
        }

        if (sort === 'lightest') {
          query = query.order('total_weight_g', { ascending: true, nullsFirst: false });
        } else if (sort === 'heaviest') {
          query = query.order('total_weight_g', { ascending: false, nullsFirst: false });
        } else {
          query = query.order('created_at', { ascending: false });
        }

        const { data: kitRows, error: qErr } = await query.range(offset, offset + PAGE_SIZE - 1);
        if (qErr) throw qErr;
        const rows = (kitRows ?? []) as Array<Record<string, unknown>>;
        const kitIds = rows.map((r) => String(r.id));
        const itemsByKit = new Map<string, KitItemV2[]>();
        const itemCountByKit = new Map<string, number>();
        if (kitIds.length > 0) {
          const { data: itemRows } = await supabase
            .from('materiel_kit_items')
            .select('id, kit_id, name, category, weight_g, quantity, is_checked')
            .in('kit_id', kitIds)
            .limit(300);
          for (const ir of (itemRows ?? []) as Array<Record<string, unknown>>) {
            const kId = String(ir.kit_id ?? '');
            const list = itemsByKit.get(kId) ?? [];
            list.push({
              id: String(ir.id ?? ''),
              name: String(ir.name ?? 'Objet'),
              category: String(ir.category ?? 'Divers'),
              weightG: Number(ir.weight_g ?? 0) || 0,
              quantity: Math.max(1, Number(ir.quantity ?? 1) || 1),
              isChecked: Boolean(ir.is_checked ?? true),
              ownershipId: null,
              productId: null,
            });
            itemsByKit.set(kId, list);
          }
          // Repli API publique si RLS `TO authenticated` masque les articles aux visiteurs
          const missingIds = filter !== 'mine' ? kitIds.filter((id) => (itemsByKit.get(id)?.length ?? 0) === 0) : [];
          if (missingIds.length > 0 && typeof fetch === 'function') {
            try {
              const res = await fetch(`/api/kits/public?ids=${encodeURIComponent(missingIds.join(','))}`);
              if (res.ok) {
                const body = (await res.json().catch(() => null)) as {
                  kits?: Array<{
                    id: string;
                    total_weight_g?: number | null;
                    items_count?: number | null;
                    items?: Array<{
                      id?: string;
                      name?: string;
                      category?: string;
                      weight_g?: number;
                      quantity?: number;
                      is_checked?: boolean;
                    }>;
                  }>;
                } | null;
                for (const pk of body?.kits ?? []) {
                  if (typeof pk.items_count === 'number' && pk.items_count > 0) {
                    itemCountByKit.set(pk.id, pk.items_count);
                  }
                  if (Array.isArray(pk.items) && pk.items.length > 0) {
                    itemCountByKit.set(pk.id, pk.items.length);
                    itemsByKit.set(
                      pk.id,
                      pk.items.map((ir, idx) => ({
                        id: String(ir.id ?? `pub-${idx}`),
                        name: String(ir.name ?? 'Objet'),
                        category: String(ir.category ?? 'Divers'),
                        weightG: Number(ir.weight_g ?? 0) || 0,
                        quantity: Math.max(1, Number(ir.quantity ?? 1) || 1),
                        isChecked: Boolean(ir.is_checked ?? true),
                        ownershipId: null,
                        productId: null,
                      })),
                    );
                  }
                }
              }
            } catch {
              /* fallback vers total_weight_g déjà lu */
            }
          }
        }
        let usageByKit = new Map<string, KitUsageTrace>();
        if (filter === 'mine' && kitIds.length > 0) {
          const [{ data: eventRows }, { data: postRows }] = await Promise.all([
            supabase
              .from('events')
              .select('id, title, location, kit_id')
              .in('kit_id', kitIds)
              .limit(40),
            supabase
              .from('community_posts')
              .select('linked_kit_id, creation_meta, snapshot_payload')
              .in('linked_kit_id', kitIds)
              .limit(40),
          ]);
          for (const er of (eventRows ?? []) as Array<Record<string, unknown>>) {
            const kId = String(er.kit_id ?? '');
            if (!kId || usageByKit.has(kId)) continue;
            usageByKit.set(kId, {
              label: String(er.title ?? er.location ?? 'Sortie'),
              points: [],
            });
          }
          const carnetIds = new Set<string>();
          const postCarnetByKit = new Map<string, string>();
          for (const pr of (postRows ?? []) as Array<Record<string, unknown>>) {
            const kId = String(pr.linked_kit_id ?? '');
            const meta = (pr.creation_meta ?? pr.snapshot_payload ?? {}) as Record<string, unknown>;
            const rawTrace = normalizeRouteTrace(
              meta.trace ?? (meta.map_points as { trace?: unknown } | undefined)?.trace,
            );
            if (kId && rawTrace && rawTrace.length >= 2) {
              usageByKit.set(kId, {
                label: typeof meta.title === 'string' && meta.title ? meta.title : 'Itinéraire',
                points: rawTrace,
              });
            }
            const cid = meta.carnet_id;
            if (kId && typeof cid === 'string' && cid) {
              carnetIds.add(cid);
              postCarnetByKit.set(cid, kId);
            }
          }
          if (carnetIds.size > 0) {
            const { data: carnetRows } = await supabase
              .from('carnets')
              .select('id, title, destination, map_points')
              .in('id', Array.from(carnetIds));
            for (const cr of (carnetRows ?? []) as Array<Record<string, unknown>>) {
              const kId = postCarnetByKit.get(String(cr.id ?? ''));
              if (!kId) continue;
              const pts = normalizeRouteTrace(routeTraceFromMapPoints(cr.map_points)) ?? [];
              usageByKit.set(kId, {
                label: String(cr.title ?? cr.destination ?? 'Carnet'),
                points: pts,
              });
            }
          }
        }
        const entries: ExploreKitEntry[] = rows.map((r) => {
          const id = String(r.id);
          const storedG = Number(r.total_weight_g ?? 0) || null;
          const storedCount = Number(r.items_count ?? itemCountByKit.get(id) ?? 0) || null;
          return {
            id,
            values: {
              name: String(r.name ?? 'Kit d’aventure'),
              model: 'bivouac',
              season: (String(r.season ?? 'toute_saison') as KitFormValuesV2['season']),
              seasons: [],
              goal: 'light',
            },
            items: itemsByKit.get(id) ?? [],
            fallbackWeightG: storedG,
            fallbackItemCount: storedCount,
            usage: usageByKit.get(id) ?? null,
          };
        });
        setKits((prev) =>
          replace ? entries : [...prev, ...entries.filter((e) => !prev.some((p) => p.id === e.id))],
        );
        setHasMore(rows.length === PAGE_SIZE);
      } catch {
        if (replace) setError('Kits indisponibles pour le moment.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filter, season, sort, userId],
  );

  useEffect(() => {
    void loadPage(0, true);
  }, [loadPage]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || loadingMore || loading) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          void loadPage(kits.length, false);
        }
      },
      { rootMargin: '120px' },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [hasMore, kits.length, loadPage, loading, loadingMore]);

  if (filter === 'map') {
    return (
      <div className="lkdv-cv2x-pane lkdv-cv2x-pane--map">
        <ExploreWorldMap kind="kits" />
      </div>
    );
  }

  if (error && kits.length === 0) {
    return (
      <div className="lkdv-cv2x-pane">
        <ExploreError title="Kits indisponibles" onRetry={() => void loadPage(0, true)} />
      </div>
    );
  }

  if (loading && kits.length === 0) {
    return (
      <div className="lkdv-cv2x-pane">
        <ExploreSkeleton variant="tickets" />
      </div>
    );
  }

  if (!loading && kits.length === 0) {
    return (
      <div className="lkdv-cv2x-pane">
        <ExploreEmpty
          icon="backpack"
          title={
            filter === 'mine'
              ? 'Aucun kit créé'
              : filter === 'following'
                ? 'Aucun kit de tes abonnés'
                : 'Aucun kit partagé'
          }
          description={
            filter === 'mine'
              ? 'Compose ton premier kit matériel pour le retrouver ici avec son tracé.'
              : filter === 'following'
                ? 'Suis des aventuriers ou explore les kits publics de la communauté.'
                : 'Partage ton sac et ton équipement pour inspirer la communauté.'
          }
        >
          {filter === 'following' && onDiscoverGlobal ? (
            <button type="button" className="lkdv-cv2-pill lkdv-cv2-pill--secondary" onClick={onDiscoverGlobal}>
              Explorer Global
            </button>
          ) : (
            <button type="button" className="lkdv-cv2-pill lkdv-cv2-pill--primary" onClick={onCreateKit}>
              Créer un kit
            </button>
          )}
        </ExploreEmpty>
      </div>
    );
  }

  return (
    <div className="lkdv-cv2x-pane">
      {!online ? <ExploreOfflineBanner /> : null}
      <div className="lkdv-cv2x-hrail" data-hscroll="" role="list" aria-label="Liste des kits">
        {kits.map((kit) => {
          const svgPath = kit.usage && kit.usage.points.length >= 2 ? kitSvgPath(kit.usage.points) : null;
          return (
            <div key={kit.id} className="lkdv-cv2x-hrail-item lkdv-cv2x-hrail-item--wide lkdv-cv2x-kit-card-wrap" role="listitem">
              <KitRectangularPreviewV2
                items={kit.items}
                values={kit.values}
                fallbackWeightG={kit.fallbackWeightG}
                fallbackItemCount={kit.fallbackItemCount}
              />
              {filter === 'mine' && kit.usage ? (
                <span className="lkdv-cv2x-kit-trace-pill lkdv-cv2x-kit-trace-pill--top" title={kit.usage.label}>
                  {svgPath ? (
                    <svg width="24" height="18" viewBox="0 0 100 100" aria-hidden="true">
                      <path d={svgPath} fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : null}
                  <span>{kit.usage.label}</span>
                </span>
              ) : null}
            </div>
          );
        })}
        <div ref={sentinelRef} className="lkdv-cv2x-hrail-sentinel" aria-hidden="true" />
      </div>
    </div>
  );
}

export default KitsPane;
