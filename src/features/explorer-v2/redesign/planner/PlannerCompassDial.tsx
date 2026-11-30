'use client';

import React from 'react';
import { haptic } from '../../state/haptics';

export interface PlannerCompassDialProps {
  bearingDeg: number;
  onChange: (bearingDeg: number) => void;
}

const DIRECTIONS: ReadonlyArray<{ deg: number; label: string; major?: boolean }> = [
  { deg: 0, label: 'N', major: true },
  { deg: 45, label: 'NE' },
  { deg: 90, label: 'E', major: true },
  { deg: 135, label: 'SE' },
  { deg: 180, label: 'S', major: true },
  { deg: 225, label: 'SO' },
  { deg: 270, label: 'O', major: true },
  { deg: 315, label: 'NO' },
];

export function PlannerCompassDial({ bearingDeg, onChange }: PlannerCompassDialProps) {
  const activeDir =
    DIRECTIONS.find((d) => d.deg === bearingDeg) ??
    DIRECTIONS.reduce((best, cur) =>
      Math.abs(cur.deg - bearingDeg) < Math.abs(best.deg - bearingDeg) ? cur : best,
    );

  return (
    <div className="xp20-rp-compass" role="radiogroup" aria-label="Direction de la boucle">
      <div className="xp20-rp-compass-ring">
        <div
          className="xp20-rp-compass-needle"
          style={{ transform: `translate(-50%, -50%) rotate(${bearingDeg}deg)` }}
          aria-hidden="true"
        >
          <span className="xp20-rp-compass-tip" />
        </div>

        <div className="xp20-rp-compass-core" aria-hidden="true">
          <strong>{activeDir.label}</strong>
          <span>{bearingDeg}°</span>
        </div>

        {DIRECTIONS.map((dir) => {
          const rad = ((dir.deg - 90) * Math.PI) / 180;
          const radiusPct = 40;
          const left = 50 + radiusPct * Math.cos(rad);
          const top = 50 + radiusPct * Math.sin(rad);
          const selected = activeDir.deg === dir.deg;
          return (
            <button
              key={dir.deg}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`Cap ${dir.label} (${dir.deg}°)`}
              className={`xp20-rp-compass-btn${dir.major ? ' is-major' : ''}${selected ? ' is-active' : ''}`}
              style={{ left: `${left}%`, top: `${top}%` }}
              onClick={() => {
                haptic('tab');
                onChange(dir.deg);
              }}
            >
              {dir.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
