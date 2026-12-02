'use client';

import React from 'react';
import { Images } from 'lucide-react';

/** Un album « À la une » normalisé depuis `story_highlights`. */
export interface HighlightCardData {
  id: string;
  title: string;
  items: number;
  coverStoryId: string | null;
  /** Repli direct pour les fixtures historiques ; le contrat est coverStoryId. */
  cover: string;
  position: number;
}

function itemCountLabel(count: number): string {
  return `${count} élément${count > 1 ? 's' : ''}`;
}

export function highlightCoverUrl(highlight: HighlightCardData): string | null {
  if (highlight.coverStoryId) {
    return `/api/stories/${encodeURIComponent(highlight.coverStoryId)}/media`;
  }
  return highlight.cover || null;
}

/**
 * Carte album du slot Souvenirs — couverture pleine, titre sur verre liquide.
 * La couverture est la story `cover_story_id` de l'album (`/api/stories/:id/media`).
 */
export function HighlightCard({
  highlight,
  opening = false,
  onClick,
}: {
  highlight: HighlightCardData;
  opening?: boolean;
  onClick: (trigger: HTMLButtonElement) => void;
}) {
  const cover = highlightCoverUrl(highlight);

  return (
    <li data-testid="highlight-card">
      <h4 className="lkdv-hl-card-h">
        <button
          type="button"
          onClick={(event) => onClick(event.currentTarget)}
          disabled={opening}
          aria-busy={opening || undefined}
          aria-label={`Ouvrir l’album ${highlight.title}`}
          className="lkdv-hl-card"
        >
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- couverture servie par la route média contrôlée
            <img
              src={cover}
              alt={`Couverture de ${highlight.title}`}
              loading="lazy"
              className="lkdv-hl-cover"
            />
          ) : (
            <span className="lkdv-hl-fallback" aria-hidden="true">
              <Images size={28} strokeWidth={1.7} />
            </span>
          )}

          <span className="lkdv-hl-glass">
            <span className="lkdv-hl-title">{highlight.title}</span>
            <span className="lkdv-hl-count">
              {opening ? 'Ouverture…' : itemCountLabel(highlight.items)}
            </span>
          </span>
        </button>
      </h4>
    </li>
  );
}

export default HighlightCard;
