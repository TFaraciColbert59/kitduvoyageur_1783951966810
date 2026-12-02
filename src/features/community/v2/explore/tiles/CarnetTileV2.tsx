'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AppImage from '@/components/ui/AppImage';
import type { CarnetCardVM } from '../../shared/types';
import { formatCountFr, formatDays, formatKm } from '../../shared/format';
import { ExploreIcon } from '../ExploreIcons';
import { useLongPress } from '../useLongPress';

export interface CarnetTileV2Props {
  carnet: CarnetCardVM;
  /** Pleine largeur (carnet de la semaine, Carnets#3). */
  wide?: boolean;
  /** Badge « Carnet de la semaine » (tuile vedette du filtre Découvrir). */
  week?: boolean;
  /** Distance « Près de moi » affichée dans la méta (Carnets#7). */
  showDistance?: boolean;
  /** Envoi du j'aime en cours : bouton occupé, pas de double envoi. */
  likeBusy?: boolean;
  onLike: (carnet: CarnetCardVM) => void;
  onPeek: (carnet: CarnetCardVM, opener: HTMLElement) => void;
}

function tracePath(trace: ReadonlyArray<[number, number]>): string {
  return trace.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`).join(' ');
}

/**
 * Tuile carnet éditoriale Apple Liquid Glass : couverture plein cadre vive en haut,
 * pilules télémétriques flottantes (jours · km · D+), titre/destination lisibles
 * et pied d'interactions (voyageurs, j'aime 44 px hors du lien, commentaires).
 */
export function CarnetTileV2({
  carnet,
  wide = false,
  week = false,
  showDistance = false,
  likeBusy = false,
  onLike,
  onPeek,
}: CarnetTileV2Props) {
  const [pop, setPop] = useState(false);
  const longPress = useLongPress({ onLongPress: (element) => onPeek(carnet, element) });

  useEffect(() => {
    if (!carnet.likedByMe) {
      setPop(false);
      return;
    }
    setPop(true);
    const timer = window.setTimeout(() => setPop(false), 420);
    return () => window.clearTimeout(timer);
  }, [carnet.likedByMe]);

  const metaParts = [
    carnet.destination || null,
    carnet.author.name ? `par ${carnet.author.name}` : null,
    showDistance && carnet.distanceKmFromMe != null ? `à ${formatKm(carnet.distanceKmFromMe)}` : null,
  ].filter(Boolean);

  const likeLabel = carnet.likedByMe ? 'Retirer mon j’aime' : 'J’aime';
  const ariaLabel = [
    carnet.title,
    carnet.destination,
    carnet.days != null ? formatCountFr(carnet.days, 'jour') : '',
    carnet.distanceKm != null ? `${formatKm(carnet.distanceKm)} de parcours` : '',
    `par ${carnet.author.name}`,
    carnet.isLive ? 'en route' : '',
    carnet.verifiedGps ? 'trace GPS vérifiée' : '',
  ]
    .filter(Boolean)
    .join(', ');

  const statPills = [
    carnet.days != null ? formatDays(carnet.days) : null,
    carnet.distanceKm != null ? formatKm(carnet.distanceKm) : null,
    carnet.elevationGainM != null && carnet.elevationGainM > 0
      ? `+${Math.round(carnet.elevationGainM)} m`
      : null,
  ].filter((v): v is string => Boolean(v));

  return (
    <article
      className={`lkdv-carnet-card lkdv-cv2c-carnet-ig-editor lkdv-cv2x-carnet-ig-tile lkdv-cv2x-editorial-tile${carnet.coverImage ? ' has-cover-bg' : ''}${wide ? ' lkdv-cv2-tile--wide' : ''}${week ? ' is-week' : ''}`}
      data-testid="cv2-tile-carnet"
      data-id={carnet.id}
      {...longPress}
    >
      <Link
        className="lkdv-carnet-card-scroll lkdv-cv2x-tile-link lkdv-cv2x-editorial-link"
        href={`/carnets/${carnet.id}`}
        aria-label={ariaLabel}
        data-cv2-testid="carnet-link"
      >
        <span className={`lkdv-cv2x-card-hero${carnet.coverImage ? ' has-image' : ''}`}>
          {carnet.coverImage ? (
            <AppImage
              src={carnet.coverImage}
              alt={carnet.coverAlt ?? ''}
              fill
              sizes="(max-width: 480px) 84vw, 326px"
              className="lkdv-cv2x-card-hero-img"
            />
          ) : (
            <span className="lkdv-cv2x-card-hero-fallback" aria-hidden="true">
              {carnet.trace && carnet.trace.length >= 2 ? (
                <svg viewBox="0 0 100 60" preserveAspectRatio="none" className="lkdv-cv2x-card-hero-trace">
                  <path d={tracePath(carnet.trace)} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <span className="lkdv-cv2x-card-hero-monogram">
                  {carnet.author.initials || carnet.title.slice(0, 1).toUpperCase()}
                </span>
              )}
            </span>
          )}
          <span className="lkdv-cv2x-card-hero-scrim" aria-hidden="true" />

          <span className="lkdv-cv2x-card-hero-top">
            {week ? <span className="lkdv-cv2x-hero-pill lkdv-cv2x-hero-pill--accent">Carnet de la semaine</span> : null}
            {carnet.isLive ? <span className="lkdv-cv2x-hero-pill lkdv-cv2x-hero-pill--live">En route</span> : null}
            {carnet.verifiedGps ? (
              <span className="lkdv-cv2x-hero-pill" title="Trace GPS vérifiée">
                GPS vérifié
              </span>
            ) : null}
          </span>

          {statPills.length > 0 ? (
            <span className="lkdv-cv2x-card-hero-stats" role="group" aria-label="Statistiques">
              {statPills.map((pill) => (
                <span key={pill} className="lkdv-cv2x-hero-stat">
                  {pill}
                </span>
              ))}
            </span>
          ) : null}
        </span>

        <span className="lkdv-cv2x-editorial-body">
          <span className="lkdv-cv2x-editorial-title lkdv-cv2x-carnet-title">{carnet.title}</span>
          {metaParts.length > 0 ? (
            <span className="lkdv-cv2x-editorial-meta lkdv-cv2-meta">{metaParts.join(' · ')}</span>
          ) : null}
        </span>
      </Link>

      <div className="lkdv-cv2x-tile-foot lkdv-cv2x-editorial-foot">
        <span className="lkdv-cv2-avatars" aria-hidden="true">
          {carnet.travelers.slice(0, 3).map((traveler) => (
            <span key={traveler.id || traveler.name} className="lkdv-cv2-avatar">
              {traveler.avatarUrl ? (
                <AppImage
                  src={traveler.avatarUrl}
                  alt=""
                  width={26}
                  height={26}
                  className="lkdv-cv2x-avatar-img"
                />
              ) : (
                traveler.initials.slice(0, 1)
              )}
            </span>
          ))}
          {carnet.travelersTotal > carnet.travelers.length ? (
            <span className="lkdv-cv2-avatar lkdv-cv2-avatar--more">
              +{carnet.travelersTotal - carnet.travelers.length}
            </span>
          ) : null}
        </span>

        <div className="lkdv-cv2x-editorial-actions">
          <button
            type="button"
            className={`lkdv-cv2x-like lkdv-cv2x-editorial-pill-btn${carnet.likedByMe ? ' is-on' : ''}`}
            aria-pressed={carnet.likedByMe}
            aria-label={`${likeLabel} : ${carnet.likesCount}`}
            aria-busy={likeBusy || undefined}
            disabled={likeBusy}
            onClick={() => onLike(carnet)}
            data-testid="cv2-carnet-like"
            data-id={carnet.id}
          >
            <span className={pop ? 'lkdv-cv2x-heart is-pop' : 'lkdv-cv2x-heart'}>
              <ExploreIcon name={carnet.likedByMe ? 'heart-filled' : 'heart'} size={15} />
            </span>
            <span className="lkdv-cv2-num">{carnet.likesCount}</span>
          </button>

          <Link
            className="lkdv-cv2x-comments lkdv-cv2x-editorial-pill-btn"
            href={`/carnets/${carnet.id}?commentaires=1`}
            aria-label={`Commentaires : ${carnet.commentsCount}`}
          >
            <ExploreIcon name="comment" size={14} />
            <span className="lkdv-cv2-num">{carnet.commentsCount}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

export default CarnetTileV2;
