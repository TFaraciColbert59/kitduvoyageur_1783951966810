'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { m } from 'framer-motion';
import { bank } from '@/design/bank';
import Icon from '@/components/ui/Icon';
import { ColoredWeatherIcon } from './ColoredWeatherIcon';
import { estimateTrailCondition } from './weatherAdvanced';
import type { CockpitData, CockpitWeatherDay } from './model';
import styles from './cockpit.module.css';

type MetricKey = 'temp' | 'rain' | 'uv' | 'wind';

interface TimelinePoint {
  label: string;
  temp: number;
  rainPct: number;
  uv: number;
  wind: number;
}

const METRICS: Array<{ key: MetricKey; label: string; color: string }> = [
  { key: 'temp', label: 'Temp', color: '#E07A2F' },
  { key: 'rain', label: 'Pluie', color: '#2C7BA0' },
  { key: 'uv', label: 'UV', color: '#D99B1E' },
  { key: 'wind', label: 'Vent', color: '#3D7A52' },
];

const numberFmt = (value: number) =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value);

function estimateUvFromHourAndCode(hour: number, code: number | null | undefined, rainMm: number): number {
  if (hour < 7 || hour > 20) return 0;
  const solarCurve = Math.max(0, Math.sin(((hour - 6) / 14) * Math.PI));
  let skyFactor = 1;
  if (rainMm >= 1 || (code != null && code >= 51)) skyFactor = 0.35;
  else if (code != null && code >= 3) skyFactor = 0.58;
  else if (code != null && code >= 1) skyFactor = 0.8;
  return Math.round(solarCurve * 8.5 * skyFactor * 10) / 10;
}

function rainMmToRiskPct(rainMm: number, code?: number | null): number {
  if (rainMm >= 4) return 95;
  if (rainMm >= 1.5) return 80;
  if (rainMm >= 0.4) return 60;
  if (rainMm > 0.05) return 35;
  if (code != null && code >= 51) return 55;
  if (code != null && code === 3) return 20;
  return 5;
}

function buildDayTimeline(
  day: CockpitWeatherDay | undefined,
  fallbackTemp: number,
  fallbackCode?: number | null,
): TimelinePoint[] {
  const code = day?.weatherCode ?? fallbackCode ?? 0;
  const rawHours = day?.hours ?? [];
  if (rawHours.length >= 4) {
    const stride = Math.max(1, Math.floor(rawHours.length / 6));
    const sampled = rawHours.filter((_, idx) => idx % stride === 0).slice(0, 6);
    return sampled.map((h) => {
      const hourNum = Number(h.time.slice(11, 13)) || 12;
      const rainMm = h.rain ?? 0;
      return {
        label: `${String(hourNum).padStart(2, '0')}h`,
        temp: h.temperature ?? day?.high ?? fallbackTemp,
        rainPct: rainMmToRiskPct(rainMm, code),
        uv: estimateUvFromHourAndCode(hourNum, code, rainMm),
        wind: h.wind ?? day?.wind ?? 6,
      };
    });
  }

  const low = day?.low ?? fallbackTemp - 3;
  const high = day?.high ?? fallbackTemp + 2;
  const baseRain = day?.rain ?? 0;
  const baseWind = day?.wind ?? 8;
  const slots = [6, 9, 12, 15, 18, 21];
  const tempWeights = [0.05, 0.42, 0.82, 1, 0.65, 0.25];
  const rainWeights = [0.6, 0.75, 0.9, 1.15, 1.0, 0.7];
  const windWeights = [0.7, 0.85, 1.05, 1.15, 0.95, 0.75];

  return slots.map((hr, idx) => {
    const t = Math.round((low + (high - low) * tempWeights[idx]) * 10) / 10;
    const rMm = baseRain * rainWeights[idx] * 0.25;
    return {
      label: `${String(hr).padStart(2, '0')}h`,
      temp: t,
      rainPct: rainMmToRiskPct(rMm, code),
      uv: estimateUvFromHourAndCode(hr, code, rMm),
      wind: Math.round(baseWind * windWeights[idx] * 10) / 10,
    };
  });
}

function smoothPath(pts: Array<[number, number]>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0][0]} ${pts[0][1]}`;
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const cx = ((x0 + x1) / 2).toFixed(1);
    d += ` C ${cx} ${y0.toFixed(1)}, ${cx} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
}

export interface HubWeatherTileProps {
  forecast: CockpitData['weather'];
  weatherPending: boolean;
  fixture: boolean;
  onLocateWeather: () => void;
  onOpenMeteo: (detail?: string, opener?: HTMLElement | null) => void;
}

export function HubWeatherTile({
  forecast,
  weatherPending,
  fixture,
  onLocateWeather,
  onOpenMeteo,
}: HubWeatherTileProps) {
  const days = useMemo(() => (forecast?.days ?? []).slice(0, 5), [forecast?.days]);
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [activeMetric, setActiveMetric] = useState<MetricKey | null>(null);

  useEffect(() => {
    setSelectedDayIdx(0);
    setSelectedSlotIdx(null);
  }, [forecast?.place, forecast?.observedAt]);

  const activeDay: CockpitWeatherDay | undefined = days[selectedDayIdx] ?? days[0];

  const timeline = useMemo(
    () => buildDayTimeline(activeDay, forecast?.temperature ?? 12, forecast?.weatherCode),
    [activeDay, forecast?.temperature, forecast?.weatherCode],
  );

  const focusedSlot =
    selectedSlotIdx != null && timeline[selectedSlotIdx] ? timeline[selectedSlotIdx] : null;

  if (!forecast) {
    return (
      <section className={`${styles.glassTile} ${styles.tileMeteo}`} data-widget="meteo" aria-label="Météo">
        <div className={styles.emptyInline}>
          <p className={styles.meta}>
            {weatherPending ? 'Récupération des prévisions…' : 'Météo locale non chargée'}
          </p>
          {!fixture && (
            <button
              type="button"
              className={styles.softActionBtn}
              aria-label="Ma position"
              title="Ma position"
              style={{ width: 34, height: 34, padding: 0, borderRadius: 9999, display: 'grid', placeItems: 'center' }}
              disabled={weatherPending}
              onClick={onLocateWeather}
            >
              <Icon name="locate" size={15} />
            </button>
          )}
        </div>
      </section>
    );
  }

  const displayTemp =
    focusedSlot != null
      ? focusedSlot.temp
      : selectedDayIdx === 0
        ? forecast.temperature
        : activeDay?.high ?? forecast.temperature;

  const displayCode =
    selectedDayIdx === 0
      ? forecast.weatherCode ?? activeDay?.weatherCode ?? 0
      : activeDay?.weatherCode ?? forecast.weatherCode ?? 0;

  const displayCondition =
    selectedDayIdx === 0
      ? forecast.condition
      : activeDay?.condition ?? forecast.condition;

  const displayWind = focusedSlot?.wind ?? activeDay?.wind ?? null;
  const displayRain = activeDay?.rain ?? null;

  const trailCond = estimateTrailCondition({
    rainMm: activeDay?.rain,
    minTempC: activeDay?.low,
    maxTempC: activeDay?.high,
  });

  // Coordonnées SVG normalisées (168 × 72)
  const W = 168;
  const H = 68;
  const padX = 10;
  const padTop = 8;
  const padBottom = 14;
  const plotH = H - padTop - padBottom;
  const plotW = W - padX * 2;

  const xAt = (i: number) =>
    timeline.length <= 1 ? W / 2 : padX + (i / (timeline.length - 1)) * plotW;

  const temps = timeline.map((p) => p.temp);
  const tMin = Math.min(...temps) - 1.5;
  const tMax = Math.max(...temps) + 1.5;
  const tSpan = Math.max(2, tMax - tMin);

  const winds = timeline.map((p) => p.wind);
  const wMax = Math.max(25, ...winds);

  const seriesPoints: Record<MetricKey, Array<[number, number]>> = {
    temp: timeline.map((p, i) => [xAt(i), padTop + (1 - (p.temp - tMin) / tSpan) * plotH]),
    rain: timeline.map((p, i) => [xAt(i), padTop + (1 - p.rainPct / 100) * plotH]),
    uv: timeline.map((p, i) => [xAt(i), padTop + (1 - Math.min(1, p.uv / 10)) * plotH]),
    wind: timeline.map((p, i) => [xAt(i), padTop + (1 - Math.min(1, p.wind / wMax)) * plotH]),
  };

  const activeIdx = selectedSlotIdx ?? Math.min(2, Math.max(0, timeline.length - 1));
  const readoutSlot = timeline[activeIdx] ?? timeline[0];

  return (
    <section
      className={`${styles.glassTile} ${styles.tileMeteo}`}
      data-widget="meteo"
      aria-label="Météo et timeline interactive"
    >
      <div className={styles.meteoSplitGrid}>
        {/* COLONNE GAUCHE : Icône colorée + Température animée + Jours cliquables */}
        <div className={styles.meteoLeftCol}>
          <button
            type="button"
            className={styles.meteoHeroBtn}
            aria-label={`Ouvrir le détail météo : ${numberFmt(displayTemp)}° ${displayCondition}`}
            onClick={(e) => onOpenMeteo(activeDay?.date, e.currentTarget)}
          >
            <ColoredWeatherIcon code={displayCode} size={40} />
            <div className={styles.meteoHeroText}>
              <div className={styles.meteoTempWrap}>
                <m.span
                  key={`${selectedDayIdx}-${selectedSlotIdx ?? 'now'}-${numberFmt(displayTemp)}`}
                  className={styles.bigFigureAnimated}
                  initial={{ opacity: 0, y: 7, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={bank.motion.springs.tactile}
                >
                  {numberFmt(displayTemp)}°
                </m.span>
              </div>
              <p className={styles.meteoSubLine}>
                {displayCondition}
                {forecast.place ? ` · ${forecast.place.split(',')[0]}` : ''}
              </p>
            </div>
          </button>

          <div className={styles.meteoMicroChips}>
            {displayWind != null && (
              <span className={styles.microStat}>
                <Icon name="wind" size={11} /> {numberFmt(displayWind)} km/h
              </span>
            )}
            {displayRain != null && (
              <span className={styles.microStat} data-tone={displayRain >= 3 ? 'water' : undefined}>
                <Icon name="cloud-rain" size={11} /> {numberFmt(displayRain)} mm
              </span>
            )}
            {trailCond.condition !== 'unknown' && (
              <span className={styles.microStat} data-tone="good">
                {trailCond.label.replace('Terrain probablement ', '').replace(' (estimation)', '')}
              </span>
            )}
          </div>

          {days.length > 0 && (
            <div className={styles.meteoDayStrip} data-no-swipe="true" role="tablist" aria-label="Jours météo">
              {days.map((entry, idx) => {
                const isSelected = idx === selectedDayIdx;
                return (
                  <button
                    key={entry.date}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`${styles.forecastPillCompact} ${isSelected ? styles.forecastPillActive : ''}`}
                    data-hub-item={entry.date}
                    onClick={() => {
                      setSelectedDayIdx(idx);
                      setSelectedSlotIdx(null);
                    }}
                  >
                    <span className={styles.forecastDayCompact}>{entry.day.replace('.', '')}</span>
                    <strong className={styles.forecastTempCompact}>
                      {entry.high != null ? `${Math.round(entry.high)}°` : '—'}
                    </strong>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* COLONNE DROITE : Timeline interactive multi-courbes + légende couleur */}
        <div className={styles.meteoRightCol} data-no-swipe="true">
          <div className={styles.timelineReadout}>
            <span className={styles.timelineSlotTag}>
              {activeDay?.day.replace('.', '') ?? 'Auj'} · {readoutSlot?.label ?? '12h'}
            </span>
            <span className={styles.timelineValues}>
              <span style={{ color: '#C66219' }}>{numberFmt(readoutSlot?.temp ?? displayTemp)}°</span>
              <span style={{ color: '#216C94' }}>{Math.round(readoutSlot?.rainPct ?? 0)}%</span>
              <span style={{ color: '#B57E0D' }}>UV {Math.round(readoutSlot?.uv ?? 0)}</span>
            </span>
          </div>

          <div className={styles.timelineChartWrap}>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className={styles.timelineSvg}
              role="img"
              aria-label="Courbes météo température, risque de pluie, UV et vent"
            >
              {/* Ligne verticale du créneau sélectionné */}
              <line
                x1={xAt(activeIdx)}
                y1={padTop - 2}
                x2={xAt(activeIdx)}
                y2={H - padBottom + 2}
                stroke="rgba(23, 64, 44, 0.24)"
                strokeWidth="1.2"
                strokeDasharray="2 2"
              />

              {/* Courbes multi-métriques */}
              {METRICS.map((metric) => {
                const pts = seriesPoints[metric.key];
                const dimmed = activeMetric !== null && activeMetric !== metric.key;
                const focused = activeMetric === metric.key;
                return (
                  <g key={metric.key} opacity={dimmed ? 0.2 : 1}>
                    <path
                      d={smoothPath(pts)}
                      fill="none"
                      stroke={metric.color}
                      strokeWidth={focused ? 2.6 : 1.85}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {pts[activeIdx] && (
                      <circle
                        cx={pts[activeIdx][0]}
                        cy={pts[activeIdx][1]}
                        r={focused ? 3.5 : 2.6}
                        fill={metric.color}
                        stroke="#FFFFFF"
                        strokeWidth="1.2"
                      />
                    )}
                  </g>
                );
              })}

              {/* Étiquettes horaires + zones cliquables par créneau */}
              {timeline.map((slot, idx) => {
                const cx = xAt(idx);
                const slotWidth = plotW / Math.max(1, timeline.length);
                const isActive = idx === activeIdx;
                return (
                  <g
                    key={slot.label}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelectedSlotIdx(idx)}
                  >
                    <rect
                      x={cx - slotWidth / 2}
                      y={0}
                      width={slotWidth}
                      height={H}
                      fill="transparent"
                    />
                    <text
                      x={cx}
                      y={H - 2}
                      textAnchor="middle"
                      fontSize="8"
                      fontWeight={isActive ? '700' : '500'}
                      fill={isActive ? '#17402C' : 'rgba(23, 43, 36, 0.55)'}
                    >
                      {slot.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className={styles.timelineLegend} role="group" aria-label="Légende météo">
            {METRICS.map((metric) => {
              const isFocused = activeMetric === metric.key;
              return (
                <button
                  key={metric.key}
                  type="button"
                  className={`${styles.legendBtn} ${isFocused ? styles.legendBtnActive : ''}`}
                  aria-pressed={isFocused}
                  onClick={() =>
                    setActiveMetric((prev) => (prev === metric.key ? null : metric.key))
                  }
                >
                  <span
                    className={styles.legendDot}
                    style={{ backgroundColor: metric.color }}
                    aria-hidden="true"
                  />
                  <span>{metric.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
