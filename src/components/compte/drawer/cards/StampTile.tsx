'use client';

import React from 'react';

/** Un tampon de passeport normalisé depuis les massifs réellement visités. */
export interface StampTileData {
  id: string;
  name: string;
  kind: string;
  outings: number;
  verified: boolean;
}

const KIND_LABELS: Record<string, string> = {
  massif: 'Massif',
};

function kindLabel(kind: string): string {
  return KIND_LABELS[kind] ?? 'Lieu';
}

function outingsLabel(count: number): string {
  return `${count} sortie${count > 1 ? 's' : ''}`;
}

/**
 * Tuile de tampon du passeport — verre liquide clair, sceau circulaire, lieu,
 * type et nombre de sorties. Le sceau « vérifié » n'apparaît que si une trace
 * GPS réelle a été enregistrée pour ce massif.
 */
export function StampTile({ stamp }: { stamp: StampTileData }) {
  const initial = stamp.name.trim().charAt(0).toUpperCase() || '?';

  return (
    <li
      data-testid="stamp-tile"
      className={`lkdv-stamp-tile${stamp.verified ? ' is-verified' : ''}`}
    >
      {stamp.verified ? (
        <span aria-label="Lieu vérifié" className="lkdv-stamp-verified">
          ✓
        </span>
      ) : null}

      <span aria-hidden="true" className={`lkdv-stamp-seal${stamp.verified ? ' is-verified' : ''}`}>
        {initial}
      </span>

      <h4 className="lkdv-stamp-name">{stamp.name}</h4>
      <span className="lkdv-stamp-kind">{kindLabel(stamp.kind)}</span>
      <span className="lkdv-stamp-count">{outingsLabel(stamp.outings)}</span>
    </li>
  );
}

export default StampTile;
