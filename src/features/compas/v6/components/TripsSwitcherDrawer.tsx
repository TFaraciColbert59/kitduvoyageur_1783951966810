'use client';

import { useEffect, useRef } from 'react';
import { Compass, Plus, Trash2 } from 'lucide-react';
import type { CompasTripChoice } from '../../server/myTrips';

/**
 * Drawer Multi-Voyages (Bible Design : grabber centré, zéro × redondant).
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

  if (!open) return null;

  return (
    <div
      className="cp6-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Mes voyages préparés"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cp6-drawer-panel">
        <button
          type="button"
          className="cp6-grabber"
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
          <span />
        </button>

        <div className="cp6-drawer-body">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, color: 'var(--cp6-brand)' }}>
              Mes voyages ({trips.length})
            </h2>
            <button
              type="button"
              className="cp6-btn-primary"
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
                const isActive = tr.id === activeTripId;
                const isLoading = tr.id === loadingId;
                return (
                  <div
                    key={tr.id}
                    className="cp6-item-row"
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderColor: isActive ? 'var(--cp6-brand)' : undefined,
                      background: isActive ? 'var(--cp6-mint)' : '#ffffff',
                    }}
                  >
                    <button
                      type="button"
                      disabled={Boolean(loadingId)}
                      onClick={() => onSelectTrip(tr.id)}
                      style={{
                        border: 0,
                        background: 'transparent',
                        textAlign: 'left',
                        cursor: 'pointer',
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <Compass size={17} color="var(--cp6-brand)" />
                      <div>
                        <strong style={{ fontSize: 14, color: 'var(--cp6-brand)', display: 'block' }}>
                          {isLoading ? 'Ouverture…' : tr.title}
                        </strong>
                        <span style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>
                          {[tr.startDate, tr.endDate].filter(Boolean).join(' → ') || 'Dates à préciser'}
                        </span>
                      </div>
                    </button>
                    {tr.role === 'owner' && (
                      <button
                        type="button"
                        aria-label={`Supprimer ${tr.title}`}
                        onClick={() => onDeleteTrip(tr.id)}
                        style={{
                          border: 0,
                          background: 'transparent',
                          padding: 8,
                          cursor: 'pointer',
                          color: 'var(--cp6-bad)',
                        }}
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
  );
}
