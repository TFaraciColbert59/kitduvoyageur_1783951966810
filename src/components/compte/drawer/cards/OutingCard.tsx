'use client';

import React from 'react';
import { ChevronRight, Globe, Lock, Mountain, Users } from 'lucide-react';
import {
  normalizeStoredOutingVisibility,
  outingVisibilityLabel,
  type StoredOutingVisibility,
} from '@/features/compte/domain/outingAudience';
import { formatNumber } from '../memories/memoriesModel';

/** Une sortie du bootstrap, déjà normalisée pour l'affichage. */
export interface OutingCardData {
  id: string;
  title: string;
  mass: string;
  date: string;
  startedAt: string;
  km: number | null;
  dplus: number | null;
  proven: boolean;
  photos: string[];
  /** Couverture résolue par le bootstrap (`coverImage`), distincte du compte. */
  cover?: string | null;
  status: string;
  /** Audience réellement stockée ; une valeur inconnue est privée, jamais publique. */
  visibility: StoredOutingVisibility;
  year: number | null;
  /** Section mensuelle lisible (« Juillet 2026 »), calculée depuis startedAt. */
  monthLabel: string;
}

function photoCountLabel(count: number): string {
  return `${count} photo${count > 1 ? 's' : ''}`;
}

function VisibilityIcon({ visibility }: { visibility: StoredOutingVisibility }) {
  if (visibility === 'public') return <Globe size={10} strokeWidth={2.2} aria-hidden="true" />;
  if (visibility === 'followers') return <Users size={10} strokeWidth={2.2} aria-hidden="true" />;
  return <Lock size={10} strokeWidth={2.2} aria-hidden="true" />;
}

/**
 * Carte sortie du slot Souvenirs — Apple Liquid Glass LKDV.
 *
 * - Cliquable hors mode sélection : ouvre directement le tiroir Sortie (`openOutingDrawer`) ;
 * - Mode sélection : la carte entière devient une case à cocher pour le changement d'audience ;
 * - Honnêteté stricte : jamais de photo inventée ni de métrique 0 fabriquée.
 */
export interface OutingCardProps {
  outing: OutingCardData;
  /** Mode sélection de l'historique : la carte entière devient une case à cocher. */
  selectable?: boolean;
  selected?: boolean;
  onToggle?: (id: string) => void;
  onOpen?: (id: string) => void;
}

export function OutingCard({
  outing,
  selectable = false,
  selected = false,
  onToggle,
  onOpen,
}: OutingCardProps) {
  const cover = outing.cover || outing.photos[0];
  const visibility = normalizeStoredOutingVisibility(outing.visibility);
  const hasMeta = Boolean(outing.mass || outing.date);
  const metrics = [
    outing.km !== null ? `${formatNumber(outing.km)} km` : null,
    outing.dplus !== null ? `${formatNumber(outing.dplus)} m D+` : null,
  ].filter((metric): metric is string => metric !== null);
  const selectionLabel = [
    outing.title,
    ...metrics,
    outing.mass,
    outing.date,
    outingVisibilityLabel(visibility),
  ]
    .filter(Boolean)
    .join(' · ');

  const handleOpen = () => {
    if (onOpen) {
      onOpen(outing.id);
      return;
    }
    if (typeof window !== 'undefined') {
      const runtime = window as unknown as {
        __lkdvCompteAct?: (action: string, value?: string) => void;
      };
      runtime.__lkdvCompteAct?.('openOutingDrawer', outing.id);
    }
  };

  return (
    <li
      data-testid="outing-card"
      data-cover={cover ? 'true' : undefined}
      data-selected={selectable ? (selected ? 'true' : 'false') : undefined}
      className={`lkdv-outing-card${cover ? ' has-cover' : ''}${selected ? ' is-selected' : ''}`}
    >
      <div
        aria-hidden={selectable ? true : undefined}
        className={cover ? 'lkdv-outing-cover-bg' : 'lkdv-outing-thumb'}
      >
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- couverture distante fournie par le bootstrap
          <img
            src={cover}
            alt={`Couverture de ${outing.title}`}
            loading="lazy"
            className="lkdv-outing-cover-img"
          />
        ) : (
          <span aria-hidden="true" className="lkdv-outing-thumb-ico">
            <Mountain size={21} strokeWidth={1.8} />
          </span>
        )}
      </div>

      <div
        aria-hidden={selectable ? true : undefined}
        className={cover ? 'lkdv-outing-cover-glass' : 'lkdv-outing-body'}
      >
        <div className="lkdv-outing-txt">
          <h4 className="lkdv-outing-title">{outing.title}</h4>
          {metrics.length > 0 ? (
            <p className="lkdv-outing-metrics">{metrics.join(' · ')}</p>
          ) : null}
          {hasMeta ? (
            <p className="lkdv-outing-meta">
              {[outing.mass, outing.date].filter(Boolean).join(' · ')}
            </p>
          ) : null}
        </div>

        <div className="lkdv-outing-right">
          {outing.proven ? (
            <span aria-label="Trace GPS vérifiée" className="lkdv-outing-gps">
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                width="10"
                height="10"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
              >
                <path d="m5 12 5 5L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              GPS
            </span>
          ) : null}
          <span className={`lkdv-outing-vis is-${visibility}`}>
            <VisibilityIcon visibility={visibility} />
            <span>{outingVisibilityLabel(visibility)}</span>
          </span>
          {outing.photos.length > 0 ? (
            <span className="lkdv-outing-photos">{photoCountLabel(outing.photos.length)}</span>
          ) : null}
        </div>

        {!selectable ? (
          <span className="lkdv-outing-chev" aria-hidden="true">
            <ChevronRight size={15} strokeWidth={2.1} />
          </span>
        ) : null}
      </div>

      {selectable ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={selected}
          aria-label={`${selected ? 'Retirer de la sélection' : 'Sélectionner'} ${selectionLabel}`}
          onClick={() => onToggle?.(outing.id)}
          className="lkdv-outing-hit"
        >
          <span aria-hidden="true" className={`lkdv-outing-check${selected ? ' on' : ''}`}>
            ✓
          </span>
        </button>
      ) : (
        <button
          type="button"
          aria-label={`Ouvrir ${outing.title}`}
          onClick={handleOpen}
          className="lkdv-outing-hit"
        />
      )}
    </li>
  );
}

export default OutingCard;
