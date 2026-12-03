'use client';

import React, { useId } from 'react';
import { CloudRain, Snowflake, Wind } from 'lucide-react';
import type { HourlyTerrainForecastPoint } from '@/lib/activity-intelligence';

export interface HourlyForecastStripProps {
  points: readonly HourlyTerrainForecastPoint[];
  isSnow?: boolean;
  sourceLabel?: string;
  elevationM?: number;
}

/**
 * Courbe horaire 6h SVG pure dans le style éditorial de CarnetChiffresDrawerBody
 * (#1b4332, aire douce, polices >= 11px, ID SVG unique via useId()).
 */
export function HourlyForecastStrip({
  points,
  isSnow = false,
  sourceLabel,
  elevationM,
}: HourlyForecastStripProps) {
  const uid = useId();
  const gradId = `lkdvHourlyTempGrad-${uid.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  if (!points || points.length === 0) return null;

  const temps = points.map((p) => p.tempC);
  const minT = Math.min(...temps);
  const maxT = Math.max(...temps);
  const span = Math.max(2, maxT - minT);

  const width = 300;
  const height = 56;
  const padX = 18;
  const padY = 12;

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = padY + ((maxT - pt.tempC) / span) * (height - padY * 2);
    return { x, y, pt };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;

  const isoList = points
    .map((p) => p.freezingLevelM)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const isoRangeLabel =
    isSnow && isoList.length > 0
      ? `Iso 0° : ${Math.min(...isoList)}–${Math.max(...isoList)} m`
      : null;

  return (
    <div className="lkdv-act-card" data-testid="xp20-hourly-forecast-6h">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <strong style={{ fontSize: 13, fontWeight: 800, color: 'var(--label, #172B24)' }}>
          Évolution horaire (6 h)
        </strong>
        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--label2, #56665D)', fontVariantNumeric: 'tabular-nums' }}>
          {elevationM !== undefined ? `${elevationM} m · ` : ''}
          {isoRangeLabel ? `${isoRangeLabel} · ` : ''}
          {sourceLabel ?? 'Open-Meteo live'}
        </span>
      </div>

      {/* Courbe température SVG style CarnetChiffres */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 58, display: 'block', overflow: 'visible' }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1b4332" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#1b4332" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path d={linePath} fill="none" stroke="#1b4332" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {coords.map(({ x, y, pt }) => (
          <g key={pt.hourLabel}>
            <circle cx={x} cy={y} r="3.2" fill="#FFFFFF" stroke="#17402C" strokeWidth="1.8" />
          </g>
        ))}
      </svg>

      {/* Colonnes tabulaires lisibles (>= 11px, unités explicites) */}
      <div className="mt-2 grid grid-cols-3 gap-1.5 text-center sm:grid-cols-6">
        {points.slice(0, 6).map((pt) => (
          <div
            key={pt.hourLabel}
            className="rounded-xl px-1.5 py-2"
            style={{
              background: 'rgba(240, 245, 238, 0.68)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <span style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--label2, #56665D)' }}>
              {pt.hourLabel}
            </span>
            <strong style={{ display: 'block', fontSize: 13.5, fontWeight: 800, color: 'var(--label, #172B24)', marginTop: 1 }}>
              {Math.round(pt.tempC)}°C
            </strong>
            <span
              className="mt-0.5 inline-flex items-center justify-center gap-1"
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: pt.precipProbPct >= 40 ? 'var(--info, #2C4C5E)' : 'var(--label2, #56665D)',
              }}
            >
              {isSnow && (pt.snowfallCm ?? 0) > 0 ? (
                <>
                  <Snowflake size={10} aria-hidden="true" />
                  {pt.snowfallCm} cm
                </>
              ) : pt.precipProbPct > 0 ? (
                <>
                  <CloudRain size={10} aria-hidden="true" />
                  {pt.precipProbPct}%
                </>
              ) : (
                <>
                  <Wind size={10} aria-hidden="true" />
                  {pt.windKmh} km/h
                </>
              )}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
