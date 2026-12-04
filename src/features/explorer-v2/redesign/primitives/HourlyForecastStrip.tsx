'use client';

import React, { useId, useMemo, useState } from 'react';
import { Cloud, CloudRain, Snowflake, Sun, Thermometer, Wind } from 'lucide-react';
import { SortMenuButton } from '@/components/ui/drawer/SortMenuButton';
import type { HourlyTerrainForecastPoint } from '@/lib/activity-intelligence';

export type ForecastMetricKey = 'temp' | 'wind' | 'rain' | 'gust' | 'snow';

export interface HourlyForecastStripProps {
  points: readonly HourlyTerrainForecastPoint[];
  isSnow?: boolean;
  sourceLabel?: string;
  elevationM?: number;
}

const METRIC_META: Record<
  ForecastMetricKey,
  { labelFr: string; stroke: string; fill: string; unit: string }
> = {
  temp: { labelFr: 'Température', stroke: '#17402C', fill: '#1b4332', unit: '°' },
  wind: { labelFr: 'Vent', stroke: '#2C4C5E', fill: '#2C4C5E', unit: ' km/h' },
  rain: { labelFr: 'Pluie', stroke: '#2563EB', fill: '#2563EB', unit: '%' },
  gust: { labelFr: 'Rafales', stroke: '#8F671E', fill: '#8F671E', unit: ' km/h' },
  snow: { labelFr: 'Neige', stroke: '#0284C7', fill: '#0284C7', unit: ' cm' },
};

function getMetricValue(pt: HourlyTerrainForecastPoint, metric: ForecastMetricKey): number {
  switch (metric) {
    case 'wind':
      return Math.round(pt.windKmh);
    case 'rain':
      return Math.round(pt.precipProbPct);
    case 'gust':
      return Math.round(pt.gustKmh);
    case 'snow':
      return Number((pt.snowfallCm ?? 0).toFixed(1));
    default:
      return Math.round(pt.tempC);
  }
}

function renderWeatherMiniIcon(pt: HourlyTerrainForecastPoint, metric: ForecastMetricKey, isSnow: boolean) {
  if (metric === 'wind' || metric === 'gust') {
    return <Wind size={13} strokeWidth={1.8} color="#2C4C5E" aria-hidden="true" />;
  }
  if (metric === 'snow' || (isSnow && (pt.snowfallCm ?? 0) > 0)) {
    return <Snowflake size={13} strokeWidth={1.8} color="#0284C7" aria-hidden="true" />;
  }
  if (metric === 'rain' || pt.precipProbPct >= 35) {
    return <CloudRain size={13} strokeWidth={1.8} color="#2563EB" aria-hidden="true" />;
  }
  if (pt.precipProbPct >= 15) {
    return <Cloud size={13} strokeWidth={1.8} color="#56665D" aria-hidden="true" />;
  }
  return <Sun size={13} strokeWidth={1.8} color="#C0841A" aria-hidden="true" />;
}

/**
 * Prévision horaire 6 h épurée LKDV :
 * - Courbe SVG fluide qui s'adapte dynamiquement à la métrique choisie.
 * - 6 pastilles compactes sur 1 ligne (heure · icône météo · valeur).
 * - Mini sélecteur en bas à droite du bloc (Température / Vent / Pluie / Rafales / Neige).
 */
export function HourlyForecastStrip({
  points,
  isSnow = false,
  sourceLabel,
  elevationM,
}: HourlyForecastStripProps) {
  const uid = useId();
  const [metric, setMetric] = useState<ForecastMetricKey>('temp');
  const gradId = `lkdvHourlyGrad-${metric}-${uid.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const slice = useMemo(() => (points ?? []).slice(0, 6), [points]);
  const meta = METRIC_META[metric];

  const options = useMemo(() => {
    const base = [
      { value: 'temp', label: 'Température (°C)' },
      { value: 'wind', label: 'Vent (km/h)' },
      { value: 'rain', label: 'Pluie (%)' },
      { value: 'gust', label: 'Rafales (km/h)' },
    ];
    if (isSnow) {
      base.push({ value: 'snow', label: 'Neige (cm)' });
    }
    return base;
  }, [isSnow]);

  if (slice.length === 0) return null;

  const values = slice.map((p) => getMetricValue(p, metric));
  const minV = Math.min(...values);
  const maxV = Math.max(...values);
  const span = Math.max(metric === 'rain' ? 20 : 2, maxV - minV);

  const width = 300;
  const height = 52;
  const padX = 16;
  const padY = 10;

  const coords = slice.map((pt, idx) => {
    const val = values[idx];
    const x =
      slice.length === 1
        ? width / 2
        : padX + (idx / (slice.length - 1)) * (width - padX * 2);
    const y = padY + ((maxV - val) / span) * (height - padY * 2);
    return { x, y, pt, val };
  });

  // Courbe lissée quadratique
  const linePath = coords
    .map((c, idx) => {
      if (idx === 0) return `M ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
      const prev = coords[idx - 1];
      const cx = ((prev.x + c.x) / 2).toFixed(1);
      return `Q ${cx} ${prev.y.toFixed(1)}, ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
    })
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;

  return (
    <div className="lkdv-act-card" data-testid="xp20-hourly-forecast-6h" style={{ position: 'relative' }}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5"
          style={{ fontSize: 12.5, fontWeight: 800, color: '#172B24' }}
        >
          <Thermometer size={13} color={meta.stroke} aria-hidden="true" />
          {meta.labelFr} · 6 h
        </span>
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            color: '#56665D',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {elevationM !== undefined ? `${elevationM} m · ` : ''}
          {sourceLabel ?? 'Open-Meteo'}
        </span>
      </div>

      {/* Courbe dynamique qui s'adapte à la métrique choisie */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 52, display: 'block', overflow: 'visible' }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={meta.fill} stopOpacity="0.22" />
            <stop offset="100%" stopColor={meta.fill} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={meta.stroke}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {coords.map(({ x, y, pt }) => (
          <circle
            key={pt.hourLabel}
            cx={x}
            cy={y}
            r="2.8"
            fill="#FFFFFF"
            stroke={meta.stroke}
            strokeWidth="1.7"
          />
        ))}
      </svg>

      {/* 6 pastilles fines sur une seule ligne (heure · icône météo · valeur) */}
      <div className="mt-2 grid grid-cols-6 gap-1 text-center">
        {coords.map(({ pt, val }) => (
          <div
            key={pt.hourLabel}
            style={{
              borderRadius: 12,
              padding: '6px 2px',
              background: 'rgba(23, 64, 44, 0.045)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 3,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#56665D', lineHeight: 1 }}>
              {pt.hourLabel}
            </span>
            {renderWeatherMiniIcon(pt, metric, isSnow)}
            <strong style={{ fontSize: 11.5, fontWeight: 800, color: '#172B24', lineHeight: 1 }}>
              {metric === 'temp'
                ? `${val}°`
                : metric === 'rain'
                  ? `${val}%`
                  : metric === 'snow'
                    ? `${val}`
                    : `${val}`}
            </strong>
          </div>
        ))}
      </div>

      {/* Mini sélecteur en bas à droite juste de ce bloc */}
      <div className="mt-2 flex items-center justify-between gap-2">
        <span style={{ fontSize: 10.5, fontWeight: 600, color: '#56665D' }}>
          {metric === 'wind' || metric === 'gust'
            ? 'Unité : km/h'
            : metric === 'snow'
              ? 'Unité : cm/h'
              : metric === 'rain'
                ? 'Probabilité de précipitations'
                : 'Température sous abri (°C)'}
        </span>
        <div data-testid="xp20-hourly-metric-selector">
          <SortMenuButton
            value={metric}
            defaultValue="temp"
            options={options}
            onChange={(val) => setMetric(val as ForecastMetricKey)}
            label="Choisir la donnée météo"
          />
        </div>
      </div>
    </div>
  );
}
