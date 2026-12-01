'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, Check, Plus, Trash2 } from 'lucide-react';
import type { CompasTripChoice } from '../../server/myTrips';
import { getSharedActiveTripId, setSharedActiveTripId } from '../engine/activeTripSync';

const TRIP_COVER_POOL = [
  '/assets/images/club-alpin.jpg',
  '/assets/images/adventure-bivouac.jpg',
  '/assets/images/club-ski.jpg',
  '/assets/images/adventure-hiking.jpg',
  '/assets/images/lake-1.jpg',
  '/assets/images/mountain-1.jpg',
  '/assets/images/journal-refuge.jpg',
  '/assets/images/hero-editorial.jpg',
] as const;

function resolveTripCoverImage(title: string, slug: string): string {
  const hay = `${title} ${slug}`.toLowerCase();
  if (hay.includes('ski') || hay.includes('raquette') || hay.includes('neige') || hay.includes('hiver')) {
    return '/assets/images/club-ski.jpg';
  }
  if (hay.includes('bivouac') || hay.includes('tente') || hay.includes('camp')) {
    return '/assets/images/adventure-bivouac.jpg';
  }
  if (hay.includes('refuge') || hay.includes('gr20') || hay.includes('tour du')) {
    return '/assets/images/journal-refuge.jpg';
  }
  if (hay.includes('lac') || hay.includes('kayak') || hay.includes('mer') || hay.includes('corse') || hay.includes('bretagne')) {
    return '/assets/images/lake-1.jpg';
  }
  if (hay.includes('alpin') || hay.includes('chamonix') || hay.includes('mont') || hay.includes('vercors') || hay.includes('pyr')) {
    return '/assets/images/club-alpin.jpg';
  }
  if (hay.includes('rando') || hay.includes('trek') || hay.includes('sentier') || hay.includes('trail')) {
    return '/assets/images/adventure-hiking.jpg';
  }
  if (hay.includes('city') || hay.includes('lisbonne') || hay.includes('paris') || hay.includes('japon') || hay.includes('tokyo') || hay.includes('ville')) {
    return '/assets/images/hero-editorial.jpg';
  }
  let hash = 0;
  for (let i = 0; i < hay.length; i++) {
    hash = (hash * 31 + hay.charCodeAt(i)) >>> 0;
  }
  return TRIP_COVER_POOL[hash % TRIP_COVER_POOL.length];
}

function formatVisaDates(startDate: string | null, endDate: string | null): string {
  if (startDate && endDate) {
    const sameYear = startDate.slice(0, 5) === endDate.slice(0, 5);
    return sameYear ? `${startDate} → ${endDate.slice(5)}` : `${startDate} → ${endDate}`;
  }
  return startDate || endDate || 'Dates libres';
}

/**
 * Drawer Multi-Voyages (Bible Design : portail z-9999, tuiles CarnetCardV2, grabber centré, zéro ×).
 * Permet de basculer entre tous ses voyages préparés, en supprimer un, ou en créer un nouveau.
 */
export function TripsSwitcherDrawer({
  open,
  trips,
  activeTripId,
  loadingId,
  onSelectTrip,
  onDeleteTrip,
  onNewTrip,
  onClose,
}: {
  open: boolean;
  trips: CompasTripChoice[];
  activeTripId: string | null;
  loadingId: string | null;
  onSelectTrip: (tripId: string) => void;
  onDeleteTrip: (tripId: string) => void;
  onNewTrip: () => void;
  onClose: () => void;
}) {
  const dragStartY = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add('lkdv-dialog-open');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('lkdv-dialog-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="cp6-root cp6-checkout-portal">
      <div
        className="cp6-drawer-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="Mes voyages préparés"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="cp6-drawer-panel lkdv-club-carnet-drawer lkdv-carnet-drawer">
          <button
            type="button"
            className="lkdv-mgrab"
            aria-label="Fermer la liste des voyages"
            onClick={onClose}
            onPointerDown={(e) => {
              dragStartY.current = e.clientY;
            }}
            onPointerMove={(e) => {
              if (dragStartY.current != null && e.clientY - dragStartY.current > 44) {
                dragStartY.current = null;
                onClose();
              }
            }}
            onPointerUp={() => {
              dragStartY.current = null;
            }}
          >
            <span aria-hidden="true" />
          </button>

          <div className="cp6-drawer-body">
            <div className="cp6-drawer-head">
              <h2 className="cp6-drawer-title">Mes voyages ({trips.length})</h2>
              <button
                type="button"
                className="cp6-btn-primary lkdv-carnet-btn-primary"
                style={{ minHeight: 36, padding: '0 14px', fontSize: 13 }}
                onClick={() => {
                  onClose();
                  onNewTrip();
                }}
              >
                <Plus size={14} />
                Nouveau
              </button>
            </div>

            {trips.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--cp6-ink2)' }}>
                Aucun voyage enregistré pour le moment. Lance ta première envie depuis Compas !
              </p>
            ) : (
              <div className="cp6-list">
                {trips.map((tr) => {
                  const isActive = tr.id === (activeTripId ?? getSharedActiveTripId());
                  const isLoading = tr.id === loadingId;
                  const coverSrc = resolveTripCoverImage(tr.title, tr.slug);
                  const visaLabel = formatVisaDates(tr.startDate, tr.endDate);
                  return (
                    <div
                      key={tr.id}
                      className="cp6-trip-card"
                      data-active={isActive ? 'true' : undefined}
                    >
                      <button
                        type="button"
                        className="cp6-trip-card-main"
                        disabled={Boolean(loadingId)}
                        onClick={() => {
                          setSharedActiveTripId(tr.id);
                          onSelectTrip(tr.id);
                        }}
                      >
                        <div className="cp6-trip-card-cover">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={coverSrc} alt="" loading="lazy" />
                          <span className="cp6-trip-card-fade" aria-hidden="true" />
                        </div>

                        <div className="cp6-trip-card-info">
                          <div className="cp6-trip-card-top">
                            <span className="cp6-trip-visa">
                              <Calendar size={11} />
                              {visaLabel}
                            </span>
                            {isActive && (
                              <span className="cp6-trip-active-pill">
                                <Check size={11} />
                                Actif
                              </span>
                            )}
                          </div>

                          <strong className="cp6-trip-card-title">
                            {isLoading ? 'Ouverture…' : tr.title}
                          </strong>

                          <svg
                            className="cp6-trip-route"
                            viewBox="0 0 112 18"
                            fill="none"
                            aria-hidden="true"
                          >
                            <polyline
                              points="6,13 28,6 54,12 82,5 106,10"
                              stroke="#17402C"
                              strokeWidth="1.6"
                              strokeDasharray="3.5 3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <circle cx="6" cy="13" r="3" fill="#17402C" />
                            <circle cx="106" cy="10" r="3" fill="#226148" stroke="#ffffff" strokeWidth="1.2" />
                          </svg>
                        </div>
                      </button>

                      {tr.role === 'owner' && (
                        <button
                          type="button"
                          className="cp6-trip-card-del"
                          aria-label={`Supprimer ${tr.title}`}
                          onClick={() => onDeleteTrip(tr.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
