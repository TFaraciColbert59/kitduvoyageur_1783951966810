'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowBigUp,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  Sparkles,
  Wallet,
} from 'lucide-react';
import {
  DISCOVERY_ACTIVITY_TYPES,
  activityTypeShortLabel,
  type DiscoveryActivity,
  type DiscoveryActivityTypeId,
} from '../types';
import { resolveDiscoveryPoiVisual } from '../poiVisuals';
import { DiscoveryActivityDrawer } from './DiscoveryActivityDrawer';
import { DiscoveryActivityCreateDrawer } from './DiscoveryActivityCreateDrawer';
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
      const res = await fetch(`/api/discovery-activities?${qs.toString()}`, { signal });
      if (signal?.aborted) return;
      const json = (await res.json().catch(() => null)) as {
        activities?: DiscoveryActivity[];
      } | null;
      if (!signal?.aborted && res.ok && Array.isArray(json?.activities)) {
        setItems(json.activities);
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
      if (e.key === 'Escape' && !activeId && !createOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('lkdv-dialog-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [open, activeId, createOpen, onClose]);

  if (!open && !activeId && !createOpen) return null;
  if (typeof document === 'undefined') return null;

  const selectedObj = activeId
    ? initialActivity && initialActivity.id === activeId
      ? initialActivity
      : items.find((i) => i.id === activeId) ?? null
    : null;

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
                    <Sparkles size={16} color="#17402c" /> Activités Découverte (Wiki)
                  </h2>
                  <p className="lkdv-disc-sub">
                    Spots hors parcours éditables & votés par la communauté
                  </p>
                </div>
                <button
                  type="button"
                  className="lkdv-disc-btn-primary"
                  style={{ minHeight: 38, padding: '0 13px', fontSize: 12.5 }}
                  onClick={() => setCreateOpen(true)}
                >
                  <Plus size={14} /> Ajouter
                </button>
              </div>

              <div className="lkdv-disc-tabs">
                <button
                  type="button"
                  className="lkdv-disc-tab"
                  data-active={sort === 'score'}
                  onClick={() => setSort('score')}
                >
                  <ArrowBigUp size={14} /> Mieux votées
                </button>
                <button
                  type="button"
                  className="lkdv-disc-tab"
                  data-active={sort === 'recent'}
                  onClick={() => setSort('recent')}
                >
                  <Clock size={14} /> Récentes
                </button>
              </div>

              <div className="lkdv-disc-body">
                <div className="lkdv-disc-chip-row">
                  <button
                    type="button"
                    className="lkdv-disc-chip"
                    data-selected={typeFilter === 'all'}
                    onClick={() => setTypeFilter('all')}
                  >
                    Toutes
                  </button>
                  {DISCOVERY_ACTIVITY_TYPES.slice(0, 9).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className="lkdv-disc-chip"
                      data-selected={typeFilter === t.id}
                      onClick={() => setTypeFilter(t.id)}
                    >
                      {t.shortLabel}
                    </button>
                  ))}
                </div>

                {loading && items.length === 0 ? (
                  <div className="lkdv-disc-card" style={{ fontSize: 13, color: '#496057' }}>
                    Chargement des activités découverte…
                  </div>
                ) : items.length === 0 ? (
                  <div className="lkdv-disc-card" style={{ fontSize: 13, color: '#496057' }}>
                    Aucune activité dans ce filtre pour le moment. Ajoutez la première pépite du coin !
                  </div>
                ) : (
                  items.map((act) => {
                    const visual = resolveDiscoveryPoiVisual(act.activityType, act.name);
                    return (
                    <button
                      key={act.id}
                      type="button"
                      className="lkdv-disc-card"
                      style={{ textAlign: 'left', cursor: 'pointer' }}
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
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                        <span
                          aria-hidden="true"
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 9999,
                            background: visual.bg,
                            color: '#fbfaf6',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 15,
                            flexShrink: 0,
                            border: '1.5px solid rgba(251, 250, 246, 0.95)',
                            boxShadow: `0 0 0 2px ${visual.ring}`,
                          }}
                        >
                          {visual.emoji}
                        </span>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <strong style={{ fontSize: 14, color: '#172b24', display: 'block' }}>
                            {act.name}
                          </strong>
                          <span style={{ fontSize: 12, color: '#496057', display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                            <MapPin size={12} /> {act.locationLabel || `${act.lat.toFixed(3)}, ${act.lon.toFixed(3)}`}
                          </span>
                        </div>
                        <span className="lkdv-disc-badge" data-tone="verified">
                          <ArrowBigUp size={13} /> {act.score > 0 ? `+${act.score}` : act.score}
                        </span>
                      </div>
                      <div className="lkdv-disc-chip-row">
                        <span className="lkdv-disc-badge">{activityTypeShortLabel(act.activityType)}</span>
                        <span className="lkdv-disc-badge">
                          <Wallet size={11} /> {act.priceLabel}
                        </span>
                        <span className="lkdv-disc-badge">
                          <Clock size={11} /> {act.openingHours}
                        </span>
                        {act.trustStatus === 'verifie_communaute' && (
                          <span className="lkdv-disc-badge" data-tone="verified">
                            <CheckCircle2 size={11} /> Vérifié
                          </span>
                        )}
                      </div>
                    </button>
                    );
                  })
                )}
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
