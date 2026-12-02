'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowBigUp,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DISCOVERY_ACTIVITY_TYPES,
  activityTypeShortLabel,
  type DiscoveryActivity,
  type DiscoveryActivityTypeId,
} from '../types';
import { DiscoverySpotMedia } from './DiscoverySpotMedia';
import { DiscoveryActivityDrawer } from './DiscoveryActivityDrawer';
import { DiscoveryActivityCreateDrawer } from './DiscoveryActivityCreateDrawer';
import { fetchDiscoveryActivitiesCached } from '@/features/explorer-v2/data/hooks';
import './discovery-activities.css';

export interface DiscoveryActivitiesHubDrawerProps {
  open: boolean;
  mapCenter?: { lat: number; lon: number; label?: string } | null;
  initialActivityId?: string | null;
  initialActivity?: DiscoveryActivity | null;
  onClose: () => void;
  onSelectCoordinates?: (coords: {
    id?: string;
    lat: number;
    lon: number;
    name: string;
    activityType?: DiscoveryActivityTypeId;
  }) => void;
  onActivityMutated?: (activity: DiscoveryActivity) => void;
}

export function DiscoveryActivitiesHubDrawer({
  open,
  mapCenter = null,
  initialActivityId = null,
  initialActivity = null,
  onClose,
  onSelectCoordinates,
  onActivityMutated,
}: DiscoveryActivitiesHubDrawerProps) {
  const [items, setItems] = useState<DiscoveryActivity[]>([]);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState<'score' | 'recent'>('score');
  const [typeFilter, setTypeFilter] = useState<DiscoveryActivityTypeId | 'all'>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(open ? initialActivityId : null);
  const [createOpen, setCreateOpen] = useState(false);
  // Tracks whether the current Hub session started from the list (closing detail returns to list)
  // vs directly from a map pin / URL deep-link (closing detail closes the Hub cleanly).
  const openedViaListRef = useRef<boolean>(open && !initialActivityId);
  const prevOpenRef = useRef<boolean>(open);

  const loadList = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ sort, limit: '40' });
      if (typeFilter !== 'all') qs.set('type', typeFilter);
      const list = await fetchDiscoveryActivitiesCached<DiscoveryActivity>(qs.toString(), signal);
      if (!signal?.aborted && Array.isArray(list)) {
        setItems(list);
      }
    } catch {
      // ignore abort / offline
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [sort, typeFilter]);

  useEffect(() => {
    if (!open || activeId) return;
    const ctrl = new AbortController();
    void loadList(ctrl.signal);
    return () => {
      ctrl.abort();
    };
  }, [open, activeId, loadList]);

  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = open;
    if (!open) {
      openedViaListRef.current = false;
      setActiveId(null);
      setCreateOpen(false);
      setFiltersOpen(false);
      return;
    }
    if (!wasOpen) {
      openedViaListRef.current = !initialActivityId;
      setActiveId(initialActivityId ?? null);
      return;
    }
    if (initialActivityId && !openedViaListRef.current) {
      setActiveId(initialActivityId);
    } else if (!initialActivityId && !openedViaListRef.current) {
      setActiveId(null);
    }
  }, [open, initialActivityId]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    document.body.classList.add('lkdv-dialog-open');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !activeId && !createOpen) {
        if (filtersOpen) {
          setFiltersOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('lkdv-dialog-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [open, activeId, createOpen, filtersOpen, onClose]);

  if (!open && !activeId && !createOpen) return null;
  if (typeof document === 'undefined') return null;

  const selectedObj = activeId
    ? initialActivity && initialActivity.id === activeId
      ? initialActivity
      : items.find((i) => i.id === activeId) ?? null
    : null;

  const activeCategoryLabel =
    typeFilter === 'all' ? null : activityTypeShortLabel(typeFilter);

  return (
    <>
      {open && !activeId && !createOpen &&
        createPortal(
          <div
            className="lkdv-disc-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Activités découverte collaboratives"
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose();
            }}
          >
            <div className="lkdv-disc-sheet" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="lkdv-disc-grabber-hit"
                aria-label="Fermer les activités découverte"
                onClick={onClose}
              >
                <span className="lkdv-disc-grabber" />
              </button>

              <div className="lkdv-disc-header">
                <div style={{ minWidth: 0, flex: 1 }}>
                  <h2 className="lkdv-disc-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={16} color="#17402c" aria-hidden="true" />
                    Activités Découverte (Wiki)
                  </h2>
                  <p className="lkdv-disc-sub">
                    {activeCategoryLabel
                      ? `${activeCategoryLabel} · ${sort === 'score' ? 'Mieux votées' : 'Récentes'}`
                      : 'Lieux hors parcours partagés par la communauté'}
                  </p>
                </div>
                <button
                  type="button"
                  className="lkdv-disc-btn-primary"
                  style={{ width: 40, height: 40, minHeight: 40, padding: 0, flexShrink: 0 }}
                  onClick={() => setCreateOpen(true)}
                  aria-label="Ajouter une activité découverte"
                  title="Ajouter une activité découverte"
                >
                  <Plus size={17} aria-hidden="true" />
                </button>
              </div>

              <div
                className="lkdv-disc-body lkdv-disc-body-with-dock"
                onClick={() => {
                  if (filtersOpen) setFiltersOpen(false);
                }}
              >
                {loading && items.length === 0 ? (
                  <div className="lkdv-disc-card" style={{ fontSize: 13, color: '#496057' }}>
                    Chargement des activités découverte…
                  </div>
                ) : items.length === 0 ? (
                  <div className="lkdv-disc-card" style={{ fontSize: 13, color: '#496057' }}>
                    Aucune activité dans ce filtre pour le moment. Ajoutez la première pépite du coin !
                  </div>
                ) : (
                  items.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      className="lkdv-disc-spot-card"
                      onClick={() => {
                        openedViaListRef.current = true;
                        onSelectCoordinates?.({
                          id: act.id,
                          lat: act.lat,
                          lon: act.lon,
                          name: act.name,
                          activityType: act.activityType,
                        });
                        setActiveId(act.id);
                      }}
                    >
                      <DiscoverySpotMedia
                        name={act.name}
                        activityType={act.activityType}
                        lat={act.lat}
                        lon={act.lon}
                        coverImageUrl={act.coverImageUrl}
                        height={132}
                        zoom={12}
                        showCoordsPill
                      >
                        <div className="lkdv-disc-media-overlay-top">
                          <span className="lkdv-disc-glass-pill">
                            {activityTypeShortLabel(act.activityType)}
                          </span>
                          <span
                            className="lkdv-disc-glass-pill"
                            data-tone={act.trustStatus === 'verifie_communaute' ? 'verified' : undefined}
                          >
                            {act.trustStatus === 'verifie_communaute' ? (
                              <CheckCircle2 size={12} aria-hidden="true" />
                            ) : (
                              <ArrowBigUp size={13} aria-hidden="true" />
                            )}
                            {act.score > 0 ? `+${act.score}` : act.score}
                          </span>
                        </div>
                      </DiscoverySpotMedia>

                      <div className="lkdv-disc-spot-body">
                        <strong className="lkdv-disc-spot-title">{act.name}</strong>
                        <div className="lkdv-disc-spot-meta">
                          <MapPin size={12} color="#226148" style={{ flexShrink: 0 }} aria-hidden="true" />
                          <span className="lkdv-disc-spot-meta-text">
                            {act.locationLabel || `${act.lat.toFixed(3)}, ${act.lon.toFixed(3)}`}
                            {act.priceLabel ? ` · ${act.priceLabel}` : ''}
                          </span>
                        </div>
                        {act.openingHours ? (
                          <div className="lkdv-disc-spot-foot">
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                minWidth: 0,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              <Clock size={11} aria-hidden="true" style={{ flexShrink: 0 }} />
                              {act.openingHours}
                            </span>
                            {act.trustStatus === 'verifie_communaute' ? (
                              <span style={{ color: '#226148', flexShrink: 0 }}>Vérifié</span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </button>
                  ))
                )}
              </div>

              {/* Floating Bottom-Right Liquid Glass Filters & Sort Dock */}
              <div className="lkdv-disc-dock">
                {filtersOpen && (
                  <div
                    className="lkdv-disc-dock-popover"
                    role="region"
                    aria-label="Filtres et tri des activités découverte"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span className="lkdv-disc-dock-section-label" style={{ marginBottom: 0 }}>
                        Tri & Catégories
                      </span>
                      <button
                        type="button"
                        onClick={() => setFiltersOpen(false)}
                        aria-label="Fermer les filtres"
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 9999,
                          border: 0,
                          background: 'rgba(23, 64, 44, 0.08)',
                          color: '#172b24',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </div>

                    <div>
                      <div className="lkdv-disc-dock-section-label">Trier par</div>
                      <div className="lkdv-disc-chip-row">
                        <button
                          type="button"
                          className="lkdv-disc-chip"
                          data-selected={sort === 'score'}
                          onClick={() => setSort('score')}
                        >
                          Mieux votées
                        </button>
                        <button
                          type="button"
                          className="lkdv-disc-chip"
                          data-selected={sort === 'recent'}
                          onClick={() => setSort('recent')}
                        >
                          Récentes
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="lkdv-disc-dock-section-label">Catégorie</div>
                      <div className="lkdv-disc-chip-row">
                        <button
                          type="button"
                          className="lkdv-disc-chip"
                          data-selected={typeFilter === 'all'}
                          onClick={() => {
                            setTypeFilter('all');
                            setFiltersOpen(false);
                          }}
                        >
                          Toutes
                        </button>
                        {DISCOVERY_ACTIVITY_TYPES.slice(0, 9).map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            className="lkdv-disc-chip"
                            data-selected={typeFilter === t.id}
                            onClick={() => {
                              setTypeFilter(t.id);
                              setFiltersOpen(false);
                            }}
                          >
                            {t.shortLabel}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="lkdv-disc-dock-row">
                  <button
                    type="button"
                    className="lkdv-disc-dock-btn"
                    style={{ width: 40, height: 40, padding: 0, justifyContent: 'center' }}
                    data-active={sort === 'recent'}
                    onClick={() => setSort(sort === 'score' ? 'recent' : 'score')}
                    aria-label={sort === 'score' ? 'Tri actuel : Mieux votées (cliquer pour Récentes)' : 'Tri actuel : Récentes (cliquer pour Mieux votées)'}
                    title={sort === 'score' ? 'Mieux votées' : 'Récentes'}
                  >
                    {sort === 'score' ? (
                      <ArrowBigUp size={17} aria-hidden="true" />
                    ) : (
                      <Clock size={16} aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    className="lkdv-disc-dock-btn"
                    style={{ width: 40, height: 40, padding: 0, justifyContent: 'center' }}
                    data-active={filtersOpen || typeFilter !== 'all'}
                    onClick={() => setFiltersOpen((prev) => !prev)}
                    aria-expanded={filtersOpen}
                    aria-label="Filtres et tri"
                    title={activeCategoryLabel ? `Filtre : ${activeCategoryLabel}` : 'Filtres et tri'}
                  >
                    <SlidersHorizontal size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      <DiscoveryActivityDrawer
        key={activeId ?? 'discovery-none'}
        open={Boolean(activeId)}
        activityId={activeId}
        initialActivity={selectedObj}
        onClose={() => {
          setActiveId(null);
          if (!openedViaListRef.current) {
            onClose();
          }
        }}
        onUpdated={(updated) => {
          setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
          onActivityMutated?.(updated);
        }}
      />

      <DiscoveryActivityCreateDrawer
        open={createOpen}
        initialLat={mapCenter?.lat ?? null}
        initialLon={mapCenter?.lon ?? null}
        initialLocationLabel={mapCenter?.label ?? ''}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          setItems((prev) => [created, ...prev]);
          setActiveId(created.id);
          onActivityMutated?.(created);
          onSelectCoordinates?.({
            id: created.id,
            lat: created.lat,
            lon: created.lon,
            name: created.name,
            activityType: created.activityType,
          });
        }}
      />
    </>
  );
}
