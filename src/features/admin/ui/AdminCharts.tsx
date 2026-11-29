'use client';

import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { AdminMonthlyPoint } from '@/features/admin/types';
import { AdminBentoCard } from '@/features/admin/ui/AdminPrimitives';

/**
 * Graphique signature 12 mois à barres fines jumelées (#D0CCFF Lavande & #F39E9E Corail)
 * avec guides verticaux pointillés et tooltip flottant givré.
 */
export function AdminPairedBarChart({ points }: { points: AdminMonthlyPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number>(Math.max(0, points.length - 4));

  const maxRev = Math.max(100, ...points.map((p) => p.revenueEur));
  const maxAct = Math.max(10, ...points.map((p) => p.activityCount + p.ordersCount * 3));

  const yTopLabel = `${(maxRev / 1000).toFixed(1)}k€`;
  const yMidLabel = `${(maxRev / 2000).toFixed(1)}k€`;

  const activePoint = points[hoverIdx] ?? points[0];

  return (
    <div className="relative mt-5 select-none">
      {/* Tooltip flottant givré au-dessus du graphe */}
      {activePoint && (
        <div
          className="pointer-events-none absolute top-1 z-10 rounded-2xl border border-white bg-white/92 px-3.5 py-2.5 shadow-[0_8px_24px_rgba(36,36,36,0.06)] backdrop-blur-md transition-all duration-150"
          style={{
            left: `calc(${Math.min(78, Math.max(12, ((hoverIdx + 0.5) / Math.max(1, points.length)) * 100))}% - 52px)`,
          }}
        >
          <p className="mb-1 text-[10.5px] font-medium text-[#8D8D9B]">{activePoint.label} · {activePoint.month}</p>
          <div className="space-y-0.5 text-[11px] font-medium text-[#242424]">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] text-[#B8B2FF]">▲</span>
              <span>{activePoint.revenueEur.toLocaleString('fr-FR')} € CA</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] text-[#242424]">▲</span>
              <span>{activePoint.ordersCount} commandes</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] text-[#F39E9E]">▼</span>
              <span>{activePoint.activityCount} flux terrain/social</span>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-end gap-3 pt-4">
        {/* Axe Y minimaliste */}
        <div className="flex h-[156px] flex-col justify-between pb-6 text-[11px] text-[#8D8D9B]">
          <span>{yTopLabel}</span>
          <span>{yMidLabel}</span>
          <span>0 €</span>
        </div>

        {/* Colonnes 12 mois */}
        <div className="grid flex-1 grid-cols-12 gap-2">
          {points.map((pt, idx) => {
            const revPct = Math.max(14, Math.round((pt.revenueEur / maxRev) * 100));
            const actVal = pt.activityCount + pt.ordersCount * 3;
            const actPct = Math.max(10, Math.round((actVal / maxAct) * 92));
            const ordPct = Math.max(8, Math.round(((pt.ordersCount * 5) / maxAct) * 86));
            const isHovered = idx === hoverIdx;

            return (
              <div
                key={pt.month}
                onMouseEnter={() => setHoverIdx(idx)}
                className="group flex cursor-pointer flex-col items-center"
              >
                <div className="relative flex h-[132px] w-full items-end justify-center gap-[4px] rounded-xl px-1 transition-colors group-hover:bg-[rgba(208,204,255,0.12)]">
                  {/* Guide vertical pointillé subtil */}
                  <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 border-l border-dashed border-[rgba(36,36,36,0.05)]" />

                  {/* Barre 1 : Lavande (CA) */}
                  <div
                    className="w-[3px] rounded-full transition-all duration-300"
                    style={{
                      height: `${revPct}%`,
                      backgroundColor: isHovered ? '#ABA4FF' : '#D0CCFF',
                    }}
                  />
                  {/* Barre 2 : Corail (Flux / Commandes) */}
                  <div
                    className="w-[3px] rounded-full transition-all duration-300"
                    style={{
                      height: `${actPct}%`,
                      backgroundColor: isHovered ? '#EC8585' : '#F39E9E',
                    }}
                  />
                  {/* Barre 3 : Perle lavande secondaire */}
                  <div
                    className="w-[2.5px] rounded-full transition-all duration-300"
                    style={{
                      height: `${ordPct}%`,
                      backgroundColor: 'rgba(208, 204, 255, 0.55)',
                    }}
                  />
                </div>
                <span
                  className={`mt-2 text-[11px] transition-colors ${
                    isHovered ? 'font-medium text-[#242424]' : 'text-[#8D8D9B]'
                  }`}
                >
                  {pt.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export interface StepperRowItem {
  id: string;
  label: string;
  value: number;
  target: number;
  onStep?: (delta: number) => void;
  onClickLabel?: () => void;
}

/**
 * Carte "Pilotage & Steppers" (modèle exact "Your Position" de mhattrix) :
 * Score principal + badge lavande + 4 lignes teintées #F8F8FC avec boutons ronds - / +.
 */
export function AdminStepperRowsCard({
  title,
  subtitle,
  headlineValue,
  headlineDelta,
  rows,
  onCornerClick,
}: {
  title: string;
  subtitle: string;
  headlineValue: string;
  headlineDelta: string;
  rows: StepperRowItem[];
  onCornerClick?: () => void;
}) {
  return (
    <AdminBentoCard title={title} subtitle={subtitle} onAction={onCornerClick}>
      <div className="mb-5 flex items-baseline gap-2.5">
        <span className="text-[34px] leading-none font-light tracking-[-0.03em] text-[#242424]">
          {headlineValue}
        </span>
        <span className="adm-badge-lavender">{headlineDelta}</span>
      </div>

      <div className="space-y-2.5">
        {rows.map((row) => (
          <div
            key={row.id}
            className="flex items-center justify-between gap-2 rounded-[14px] bg-[#F8F8FC] px-3.5 py-2.5"
          >
            <button
              type="button"
              onClick={row.onClickLabel}
              className="truncate text-left text-[12.5px] font-normal text-[#242424] hover:underline"
            >
              {row.label}
            </button>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-[13px] font-medium text-[#242424]">
                {row.value}{' '}
                <span className="font-normal text-[#C2C3D0]">/{row.target}</span>
              </span>

              {row.onStep && (
                <div className="flex items-center gap-1 rounded-full bg-white px-1 py-0.5 shadow-[0_1px_4px_rgba(36,36,36,0.04)]">
                  <button
                    type="button"
                    onClick={() => row.onStep?.(-1)}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[#242424] transition-colors hover:bg-[#F4F3FA]"
                    aria-label={`Diminuer ${row.label}`}
                  >
                    <Minus size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => row.onStep?.(1)}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[#242424] transition-colors hover:bg-[#D0CCFF]/40"
                    aria-label={`Augmenter ${row.label}`}
                  >
                    <Plus size={12} />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </AdminBentoCard>
  );
}

/**
 * Carte à double compteur + barre linéaire fine à 3 segments (#F39E9E / #D0CCFF / #ECECF4)
 * + 3 sous-tuiles à pastilles colorées (modèle exact "Rate Submissions").
 */
export function AdminSegmentedBarCard({
  title,
  subtitle,
  primaryMetric,
  secondaryMetric,
  segments,
  onCornerClick,
}: {
  title: string;
  subtitle: string;
  primaryMetric: { value: number | string; label: string };
  secondaryMetric: { value: number | string; label: string };
  segments: [
    { pct: number; label: string; tone: 'coral' | 'lavender' | 'neutral' },
    { pct: number; label: string; tone: 'coral' | 'lavender' | 'neutral' },
    { pct: number; label: string; tone: 'coral' | 'lavender' | 'neutral' },
  ];
  onCornerClick?: () => void;
}) {
  const toneColor = (t: 'coral' | 'lavender' | 'neutral') =>
    t === 'coral' ? '#F39E9E' : t === 'lavender' ? '#D0CCFF' : '#E7E7F1';

  return (
    <AdminBentoCard title={title} subtitle={subtitle} onAction={onCornerClick}>
      <div className="mb-5 flex items-baseline gap-6">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[31px] leading-none font-light tracking-[-0.025em] text-[#242424]">
            {primaryMetric.value}
          </span>
          <span className="text-[11.5px] text-[#8D8D9B]">{primaryMetric.label}</span>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-[31px] leading-none font-light tracking-[-0.025em] text-[#242424]">
            {secondaryMetric.value}
          </span>
          <span className="text-[11.5px] text-[#8D8D9B]">{secondaryMetric.label}</span>
        </div>
      </div>

      {/* Pourcentages au-dessus de la barre segmentée */}
      <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[#242424]">
        {segments.map((seg, idx) => (
          <span key={idx}>{seg.pct}%</span>
        ))}
      </div>

      <div className="mb-4 flex h-[3.5px] w-full gap-1.5 overflow-hidden">
        {segments
          .filter((seg) => seg.pct > 0)
          .map((seg, idx) => (
            <div
              key={idx}
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.max(6, seg.pct)}%`,
                backgroundColor: toneColor(seg.tone),
              }}
            />
          ))}
      </div>

      {/* 3 mini-tuiles bas */}
      <div className="grid grid-cols-3 gap-2">
        {segments.map((seg, idx) => (
          <div key={idx} className="rounded-[14px] bg-[#FAFAFD] px-3 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="text-[12px] font-medium text-[#242424]">{seg.pct}%</span>
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: toneColor(seg.tone) }}
              />
            </div>
            <p className="mt-1 truncate text-[10.5px] text-[#8D8D9B]">{seg.label}</p>
          </div>
        ))}
      </div>
    </AdminBentoCard>
  );
}

/**
 * Carte à jauge semi-circulaire graduée 180° (modèle exact "Conditional Liabilities").
 */
export function AdminRadialTickGauge({
  title,
  subtitle,
  metrics,
  progressPct,
  centerBadge,
  centerCaption,
  onCornerClick,
}: {
  title: string;
  subtitle: string;
  metrics: Array<{ value: number | string; label: string }>;
  progressPct: number;
  centerBadge: string;
  centerCaption: string;
  onCornerClick?: () => void;
}) {
  const totalTicks = 40;
  const clamped = Math.min(100, Math.max(0, progressPct));
  const activeTicks = Math.round((clamped / 100) * totalTicks);

  return (
    <AdminBentoCard title={title} subtitle={subtitle} onAction={onCornerClick}>
      <div className="mb-2 flex items-baseline justify-between gap-2 whitespace-nowrap">
        {metrics.map((m, idx) => (
          <div key={idx} className="flex items-baseline gap-1">
            <span className="text-[24px] leading-none font-light tracking-[-0.025em] text-[#242424]">
              {m.value}
            </span>
            <span className="text-[10.5px] text-[#8D8D9B]">{m.label}</span>
          </div>
        ))}
      </div>

      <div className="relative mx-auto mt-2 flex h-[126px] w-full max-w-[240px] items-end justify-center">
        <svg viewBox="0 0 240 130" className="h-full w-full overflow-visible" aria-hidden="true">
          {Array.from({ length: totalTicks }).map((_, i) => {
            const angleDeg = 180 - (i / (totalTicks - 1)) * 180;
            const rad = (angleDeg * Math.PI) / 180;
            const cx = 120;
            const cy = 118;
            const rInner = i >= activeTicks - 8 && i < activeTicks ? 74 : 82;
            const rOuter = 98;
            const x1 = cx + rInner * Math.cos(rad);
            const y1 = cy - rInner * Math.sin(rad);
            const x2 = cx + rOuter * Math.cos(rad);
            const y2 = cy - rOuter * Math.sin(rad);
            const isActive = i < activeTicks;

            return (
              <line
                key={i}
                x1={x1.toFixed(2)}
                y1={y1.toFixed(2)}
                x2={x2.toFixed(2)}
                y2={y2.toFixed(2)}
                stroke={isActive ? '#D0CCFF' : '#ECECF4'}
                strokeWidth={isActive ? 2 : 1.5}
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        <div className="absolute bottom-2 flex flex-col items-center text-center">
          <span className="adm-badge-lavender">{centerBadge}</span>
          <span className="mt-1.5 text-[11px] text-[#8D8D9B]">{centerCaption}</span>
        </div>
      </div>
    </AdminBentoCard>
  );
}
