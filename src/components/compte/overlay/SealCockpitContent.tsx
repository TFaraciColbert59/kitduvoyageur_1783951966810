'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Backpack,
  BarChart3,
  ChevronRight,
  Compass,
  Flame,
  Footprints,
  Globe2,
  HeartHandshake,
  Layers,
  Leaf,
  Mountain,
  ShieldCheck,
  Sparkles,
  Timer,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { CapsuleTabs } from '@/components/ui/CapsuleTabs';
import { formatKm } from '@/lib/format/metrics';
import { DrawerButton } from './OverlaySheet';
import {
  EFFORT_CSS_VARS,
  EffortStateFeedback,
  type EffortOutingSummary,
  type EffortPlannedOutingSummary,
  type EffortSubDrawerKind,
  type EffortUiState,
  formatDataLevelLabel,
  formatEffortInterval,
  formatEffortValue,
  formatPreventiveRiskMessage,
  formatTechniciteLabel,
} from './EffortSubDrawers';
import type { BootstrapOverlayData, GearRowData } from './DetailDrawers';

type MainVolet = 'overview' | 'performance' | 'ecosystem' | 'expert';
type PerfSubVolet = 'rhythm' | 'records' | 'sessions';
type EcoSubVolet = 'gear' | 'territory' | 'tribe';

export interface SealCockpitContentProps {
  data: BootstrapOverlayData;
  sealUnavailable: boolean;
  uiState: EffortUiState;
  lastOuting: EffortOutingSummary | null;
  nextOuting: EffortPlannedOutingSummary | null;
  onTriggerSubDrawer: (kind: EffortSubDrawerKind) => void;
  onRetryEffort?: () => void;
}

const SPORT_LABELS: Record<string, string> = {
  rando: 'Randonnée',
  hiking: 'Randonnée',
  trail: 'Trail',
  trail_running: 'Trail',
  course: 'Course',
  running: 'Course',
  velo: 'Vélo',
  road_cycling: 'Vélo route',
  gravel_cycling: 'Gravel',
  mtb_xc_trail: 'VTT',
  ski: 'Ski',
  ski_touring: 'Ski de rando',
  escalade: 'Escalade',
  mountaineering: 'Alpinisme',
  kayak: 'Nautique',
  bivouac: 'Bivouac / Trek',
  trekking_bivouac: 'Trek & Bivouac',
  famille: 'Balade',
};

const SPORT_PALETTE = ['#17402C', '#226148', '#3D7A52', '#2C4C5E', '#8F671E', '#6B8A7A'];

const MONTH_SHORT_FR = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];

function formatCleanElevation(meters: number | undefined | null): string {
  if (typeof meters !== 'number' || !Number.isFinite(meters) || meters <= 0) return '0 m';
  if (meters >= 10000) return `${(meters / 1000).toFixed(1).replace('.', ',')} km D+`;
  return `${Math.round(meters).toLocaleString('fr-FR')} m`;
}

function formatDurationHM(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '0 h';
  const totalMin = Math.round(totalSeconds / 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${String(m).padStart(2, '0')}`;
}

function formatSportName(raw: string | null | undefined): string {
  if (!raw) return 'Sortie terrain';
  const key = raw.toLowerCase().trim();
  if (SPORT_LABELS[key]) return SPORT_LABELS[key];
  return raw.charAt(0).toUpperCase() + raw.slice(1).replace(/[_-]+/g, ' ');
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function subPillStyle(active: boolean): React.CSSProperties {
  return {
    flex: '1 1 0',
    minHeight: 34,
    padding: '0 10px',
    borderRadius: 999,
    border: active ? '0.5px solid #17402C' : '0.5px solid rgba(23, 64, 44, 0.14)',
    background: active ? '#17402C' : 'rgba(255, 255, 255, 0.78)',
    color: active ? '#FFFFFF' : '#172B24',
    fontSize: 11.5,
    fontWeight: 700,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'background-color 140ms ease, color 140ms ease',
  };
}

const cardStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '13px',
  borderRadius: '18px',
  background: 'rgba(255, 255, 255, 0.9)',
  border: '0.5px solid rgba(23, 64, 44, 0.12)',
  boxShadow: '0 2px 10px rgba(23, 43, 36, 0.04)',
  color: '#172B24',
};

/** Radar 7 axes labellisé, interactif et lisible (SVG 60 FPS). */
function LabeledRadar7Svg({
  axes,
  selectedIdx,
  onSelect,
}: {
  axes: ReadonlyArray<{ label: string; display: string; ratio: number }>;
  selectedIdx: number | null;
  onSelect: (idx: number) => void;
}) {
  const cx = 140;
  const cy = 112;
  const maxR = 72;
  const n = axes.length;

  const pointAt = (i: number, radius: number) => {
    const a = -Math.PI / 2 + (Math.PI * 2 * i) / n;
    return { x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius, angle: a };
  };

  const polyPoints = axes
    .map((ax, i) => {
      const p = pointAt(i, Math.max(0.1, ax.ratio) * maxR);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      viewBox="0 0 280 224"
      role="img"
      aria-label="Radar 7 axes de l’Empreinte terrain"
      style={{ width: '100%', maxWidth: 280, height: 'auto', display: 'block', margin: '0 auto' }}
    >
      <defs>
        <radialGradient id="lkdvSealRadarFill" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#226148" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#17402C" stopOpacity="0.14" />
        </radialGradient>
      </defs>

      {[0.33, 0.66, 1].map((ring) => {
        const ringPts = axes
          .map((_, i) => {
            const p = pointAt(i, ring * maxR);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          })
          .join(' ');
        return (
          <polygon
            key={ring}
            points={ringPts}
            fill="none"
            stroke="rgba(23, 64, 44, 0.14)"
            strokeWidth={ring === 1 ? 1.1 : 0.75}
            strokeDasharray={ring === 1 ? undefined : '2.5 2.5'}
          />
        );
      })}

      {axes.map((_, i) => {
        const outer = pointAt(i, maxR);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={outer.x}
            y2={outer.y}
            stroke="rgba(23, 64, 44, 0.12)"
            strokeWidth={0.85}
          />
        );
      })}

      <polygon
        points={polyPoints}
        fill="url(#lkdvSealRadarFill)"
        stroke="#17402C"
        strokeWidth={2}
        strokeLinejoin="round"
      />

      {axes.map((ax, i) => {
        const pt = pointAt(i, Math.max(0.1, ax.ratio) * maxR);
        const lbl = pointAt(i, maxR + 22);
        const isSel = selectedIdx === i;
        const anchor =
          Math.abs(lbl.x - cx) < 12 ? 'middle' : lbl.x > cx ? 'start' : 'end';
        const dx = anchor === 'start' ? 2 : anchor === 'end' ? -2 : 0;
        const dy = lbl.y < cy - maxR * 0.7 ? -2 : lbl.y > cy + maxR * 0.7 ? 7 : 3;

        return (
          <g
            key={ax.label}
            style={{ cursor: 'pointer' }}
            onClick={() => onSelect(i)}
          >
            <circle
              cx={pt.x}
              cy={pt.y}
              r={isSel ? 5.5 : 3.6}
              fill={isSel ? '#226148' : '#17402C'}
              stroke="#FFFFFF"
              strokeWidth={1.6}
            />
            <text
              x={lbl.x + dx}
              y={lbl.y + dy}
              textAnchor={anchor}
              fontSize={isSel ? '10' : '9'}
              fontWeight={isSel ? '800' : '700'}
              fill={isSel ? '#17402C' : '#3E5248'}
            >
              {`${ax.label} · ${ax.display}`}
            </text>
          </g>
        );
      })}

      <circle cx={cx} cy={cy} r={2.8} fill="#17402C" opacity={0.55} />
    </svg>
  );
}

/** Demi-jauge SVG pour score IEA / ERP avec arc d'incertitude [P10–P90]. */
function SemiGaugeSvg({
  value,
  interval,
  label,
  accent,
}: {
  value: number | null | undefined;
  interval?: [number, number] | null;
  label: string;
  accent: string;
}) {
  const r = 36;
  const cx = 48;
  const cy = 46;
  const arcLen = Math.PI * r;
  const pct = typeof value === 'number' && Number.isFinite(value) ? clamp(value, 0, 100) : null;
  const dashOffset = pct !== null ? arcLen * (1 - pct / 100) : arcLen;

  const p10 = interval && Number.isFinite(interval[0]) ? clamp(interval[0], 0, 100) : null;
  const p90 = interval && Number.isFinite(interval[1]) ? clamp(interval[1], 0, 100) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <svg viewBox="0 0 96 56" style={{ width: 92, height: 54, overflow: 'visible' }} aria-hidden="true">
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="rgba(23, 64, 44, 0.12)"
          strokeWidth={7}
          strokeLinecap="round"
        />
        {p10 !== null && p90 !== null && p90 > p10 ? (
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke={accent}
            strokeOpacity={0.22}
            strokeWidth={11}
            strokeDasharray={`${((p90 - p10) / 100) * arcLen} ${arcLen}`}
            strokeDashoffset={-((p10 / 100) * arcLen)}
          />
        ) : null}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={pct !== null ? accent : 'rgba(23, 64, 44, 0.2)'}
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={arcLen}
          strokeDashoffset={dashOffset}
        />
        <text
          x={cx}
          y={cy - 6}
          textAnchor="middle"
          fontSize="15"
          fontWeight="800"
          fill="#172B24"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {pct !== null ? `${Math.round(pct)} %` : '—'}
        </text>
      </svg>
      <span style={{ fontSize: 10.5, fontWeight: 700, color: '#56665D' }}>{label}</span>
    </div>
  );
}

/** Graphique combiné 12 mois (barres km + courbe D+ cliquables). */
function MonthlyActivityChartSvg({
  months,
  selectedIdx,
  onSelect,
}: {
  months: ReadonlyArray<{ key: string; label: string; km: number; dplus: number; count: number }>;
  selectedIdx: number;
  onSelect: (idx: number) => void;
}) {
  const w = 312;
  const h = 112;
  const padL = 6;
  const padR = 6;
  const padT = 14;
  const padB = 22;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxKm = Math.max(5, ...months.map((m) => m.km));
  const maxDp = Math.max(100, ...months.map((m) => m.dplus));
  const step = plotW / Math.max(1, months.length);

  const curvePts = months
    .map((m, i) => {
      const x = padL + i * step + step / 2;
      const y = padT + plotH - (m.dplus / maxDp) * (plotH * 0.85);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Volume mensuel distance et dénivelé sur 12 mois">
      {[0.5, 1].map((g) => (
        <line
          key={g}
          x1={padL}
          x2={w - padR}
          y1={padT + plotH * (1 - g)}
          y2={padT + plotH * (1 - g)}
          stroke="rgba(23, 64, 44, 0.08)"
          strokeDasharray="2 3"
        />
      ))}

      {months.map((m, i) => {
        const barW = Math.max(8, step - 8);
        const barH = Math.max(m.km > 0 ? 4 : 1.5, (m.km / maxKm) * plotH);
        const x = padL + i * step + (step - barW) / 2;
        const y = padT + plotH - barH;
        const isSel = i === selectedIdx;
        return (
          <g key={m.key} style={{ cursor: 'pointer' }} onClick={() => onSelect(i)}>
            <rect
              x={x}
              y={y}
              width={barW}
              height={barH}
              rx={4}
              fill={isSel ? '#17402C' : 'rgba(34, 97, 72, 0.34)'}
            />
            <text
              x={padL + i * step + step / 2}
              y={h - 6}
              textAnchor="middle"
              fontSize="8.5"
              fontWeight={isSel ? '800' : '600'}
              fill={isSel ? '#17402C' : '#56665D'}
            >
              {m.label}
            </text>
          </g>
        );
      })}

      <polyline
        points={curvePts}
        fill="none"
        stroke="#8F671E"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {months.map((m, i) => {
        const x = padL + i * step + step / 2;
        const y = padT + plotH - (m.dplus / maxDp) * (plotH * 0.85);
        const isSel = i === selectedIdx;
        return (
          <circle
            key={`dp-${m.key}`}
            cx={x}
            cy={y}
            r={isSel ? 3.5 : 2}
            fill={isSel ? '#8F671E' : '#FFFFFF'}
            stroke="#8F671E"
            strokeWidth={1.3}
          />
        );
      })}
    </svg>
  );
}

/** Anneau circulaire compact (Badges / Indice global / Fiabilité). */
function ProgressRingSvg({
  percent,
  size = 54,
  stroke = 5.5,
  color = '#17402C',
  centerLabel,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  color?: string;
  centerLabel: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = clamp(percent, 0, 100);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(23, 64, 44, 0.12)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - clamped / 100)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x="50%"
        y="53%"
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize="12"
        fontWeight="800"
        fill="#172B24"
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {centerLabel}
      </text>
    </svg>
  );
}

export function SealCockpitContent({
  data,
  sealUnavailable,
  uiState,
  lastOuting,
  nextOuting,
  onTriggerSubDrawer,
  onRetryEffort,
}: SealCockpitContentProps) {
  const [mainVolet, setMainVolet] = useState<MainVolet>('overview');
  const [perfSub, setPerfSub] = useState<PerfSubVolet>('rhythm');
  const [ecoSub, setEcoSub] = useState<EcoSubVolet>('gear');
  const [selectedAxisIdx, setSelectedAxisIdx] = useState<number | null>(null);
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(11);

  const statsUnavailable = data.statsUnavailable === true;
  const gearUnavailable = data.gearItemsUnavailable === true;
  const kitsUnavailable = data.kitsUnavailable === true;
  const followersUnavailable =
    data.followersUnavailable === true || data.followListsUnavailable === true;

  const stats = data.stats;
  const outingsCount = statsUnavailable ? null : Number(stats?.outings ?? 0);
  const totalKm = statsUnavailable ? null : Number(stats?.km ?? 0);
  const totalDplus = statsUnavailable ? null : Number(stats?.dplus ?? 0);
  const gearCount = gearUnavailable ? null : data.gearItems?.length ?? 0;
  const kitsCount = kitsUnavailable ? null : data.kits?.length ?? 0;
  const speciesCount = data.species?.length ?? 0;
  const tribeCount = followersUnavailable
    ? null
    : data.tribu?.length ?? data.followers?.length ?? 0;

  const axes = useMemo(
    () => [
      {
        label: 'Sorties',
        display: outingsCount === null ? '—' : String(outingsCount),
        ratio: Math.min(1, (outingsCount ?? 0) / 30),
        sub: outingsCount && outingsCount > 0 ? 'Sessions vérifiées' : 'Aucune sortie',
      },
      {
        label: 'Kilomètres',
        display: totalKm === null ? '—' : formatKm(totalKm),
        ratio: Math.min(1, (totalKm ?? 0) / 300),
        sub:
          outingsCount && outingsCount > 0 && totalKm != null
            ? `Moy. ${(totalKm / outingsCount).toFixed(1).replace('.', ',')} km`
            : 'Distance cumulée',
      },
      {
        label: 'Dénivelé',
        display: totalDplus === null ? '—' : formatCleanElevation(totalDplus),
        ratio: Math.min(1, (totalDplus ?? 0) / 10000),
        sub:
          outingsCount && outingsCount > 0 && totalDplus != null
            ? `Moy. +${Math.round(totalDplus / outingsCount)} m`
            : 'Ascension totale',
      },
      {
        label: 'Matériel',
        display: gearCount === null ? '—' : String(gearCount),
        ratio: Math.min(1, (gearCount ?? 0) / 25),
        sub: 'Équipements suivis',
      },
      {
        label: 'Kits',
        display: kitsCount === null ? '—' : String(kitsCount),
        ratio: Math.min(1, (kitsCount ?? 0) / 10),
        sub: 'Sacs configurés',
      },
      {
        label: 'Espèces',
        display: String(speciesCount),
        ratio: Math.min(1, speciesCount / 15),
        sub: 'Pokédex Nature',
      },
      {
        label: 'Tribu',
        display: tribeCount === null ? '—' : String(tribeCount),
        ratio: Math.min(1, (tribeCount ?? 0) / 40),
        sub: 'Communauté active',
      },
    ],
    [outingsCount, totalKm, totalDplus, gearCount, kitsCount, speciesCount, tribeCount],
  );

  const globalFootprintScore = useMemo(() => {
    const avg = axes.reduce((acc, a) => acc + a.ratio, 0) / axes.length;
    return Math.round(avg * 100);
  }, [axes]);

  // Agrégations réelles depuis progressionSessions / outings
  const analytics = useMemo(() => {
    const rawSessions = data.progressionSessions ?? [];
    const fallbackOutings = data.outings ?? [];
    const sessions =
      rawSessions.length > 0
        ? rawSessions
        : fallbackOutings.map((o) => ({
            id: o.id,
            title: o.title ?? 'Sortie terrain',
            startedAt: o.startedAt ?? null,
            endedAt: o.endedAt ?? null,
            km: Number(o.km ?? 0),
            dplus: Number(o.dplus ?? 0),
            durationS: Number(o.durationS ?? 0),
            sport: o.sport ?? null,
            massif: o.mass ?? null,
          }));

    // 12 derniers mois glissants
    const now = new Date();
    const months: Array<{ key: string; label: string; km: number; dplus: number; count: number }> = [];
    const monthIndex = new Map<string, number>();
    for (let i = 11; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthIndex.set(key, months.length);
      months.push({ key, label: MONTH_SHORT_FR[d.getMonth()]!, km: 0, dplus: 0, count: 0 });
    }

    const bySport = new Map<string, { label: string; km: number; dplus: number; count: number }>();
    let maxKm = 0;
    let maxDp = 0;
    let maxDurS = 0;
    let totalDurS = 0;
    let km30 = 0;
    let km90 = 0;
    let sessions30 = 0;
    const activeWeeks = new Set<string>();
    const ms30 = 30 * 86_400_000;
    const ms90 = 90 * 86_400_000;
    const nowMs = now.getTime();

    for (const s of sessions) {
      const km = Number.isFinite(s.km) ? Math.max(0, s.km) : 0;
      const dp = Number.isFinite(s.dplus) ? Math.max(0, s.dplus) : 0;
      const dur = Number.isFinite(s.durationS) ? Math.max(0, s.durationS) : 0;
      if (km > maxKm) maxKm = km;
      if (dp > maxDp) maxDp = dp;
      if (dur > maxDurS) maxDurS = dur;
      totalDurS += dur;

      const spLabel = formatSportName(s.sport);
      const cur = bySport.get(spLabel) ?? { label: spLabel, km: 0, dplus: 0, count: 0 };
      cur.km += km;
      cur.dplus += dp;
      cur.count += 1;
      bySport.set(spLabel, cur);

      if (s.startedAt) {
        const dt = new Date(s.startedAt);
        if (!Number.isNaN(dt.getTime())) {
          const mKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
          const mIdx = monthIndex.get(mKey);
          if (mIdx !== undefined) {
            months[mIdx]!.km += km;
            months[mIdx]!.dplus += dp;
            months[mIdx]!.count += 1;
          }
          const age = nowMs - dt.getTime();
          if (age >= 0 && age <= ms30) {
            km30 += km;
            sessions30 += 1;
          }
          if (age >= 0 && age <= ms90) {
            km90 += km;
            const wk = `${dt.getFullYear()}-W${Math.floor((dt.getTime() - new Date(dt.getFullYear(), 0, 1).getTime()) / (7 * 86_400_000))}`;
            activeWeeks.add(wk);
          }
        }
      }
    }

    const sportsList = Array.from(bySport.values()).sort((a, b) => b.count - a.count || b.km - a.km);
    const avgMonthly90 = km90 / 3;
    const trendPct =
      avgMonthly90 > 0.5 ? Math.round(((km30 - avgMonthly90) / avgMonthly90) * 100) : null;
    const avgSlopeMPerKm =
      totalKm && totalKm > 0 && totalDplus != null ? Math.round(totalDplus / totalKm) : 0;

    return {
      sessions,
      months,
      sportsList,
      maxKm,
      maxDp,
      maxDurS,
      totalDurS,
      km30,
      sessions30,
      avgMonthly90,
      trendPct,
      activeWeeksCount: activeWeeks.size,
      avgSlopeMPerKm,
    };
  }, [data.progressionSessions, data.outings, totalKm, totalDplus]);

  // Agrégations Matériel & Écosystème
  const ecosystem = useMemo(() => {
    const items: GearRowData[] = data.gearItems ?? [];
    let totalWeightG = 0;
    let totalPriceCents = 0;
    let lentCount = 0;
    const byCat = new Map<string, number>();

    for (const g of items) {
      totalWeightG += Number(g.weight_g ?? 0);
      totalPriceCents += Number(g.price_cents ?? 0);
      if (g.is_lent) lentCount += 1;
      const cat = (g.category?.trim() || 'Autre').slice(0, 20);
      byCat.set(cat, (byCat.get(cat) ?? 0) + 1);
    }

    const topCats = Array.from(byCat.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const badges = data.badges ?? [];
    const badgesEarned = badges.filter((b) => b.earned).length;
    const badgesPct = badges.length > 0 ? Math.round((badgesEarned / badges.length) * 100) : 0;

    return {
      totalWeightKg: totalWeightG / 1000,
      totalValueEur: Math.round(totalPriceCents / 100),
      lentCount,
      topCats,
      badgesEarned,
      badgesTotal: badges.length,
      badgesPct,
      clubsCount: data.clubs?.length ?? 0,
      carnetsCount: data.carnets?.length ?? 0,
      stampsCount: data.stamps?.length ?? 0,
      countries: Number(stats?.countries ?? 0),
      massifs: Number(stats?.massifs ?? 0),
      nights: Number(stats?.nights ?? 0),
      trustScore: data.profile?.trustScore ?? null,
      onTimeRate: data.trust?.onTimeRate ?? null,
    };
  }, [data.gearItems, data.badges, data.clubs, data.carnets, data.stamps, data.profile, data.trust, stats]);

  const someUnavailable = statsUnavailable || gearUnavailable || kitsUnavailable;
  const activeMonth = analytics.months[clamp(selectedMonthIdx, 0, analytics.months.length - 1)]!;

  const mainTabs = useMemo(
    () => [
      { id: 'overview', label: 'Synthèse' },
      { id: 'performance', label: 'Activité' },
      { id: 'ecosystem', label: 'Écosystème' },
      { id: 'expert', label: 'Analyse' },
    ],
    [],
  );

  const techniciteScore =
    lastOuting?.technicite && typeof lastOuting.technicite.score === 'number'
      ? clamp(Math.round(lastOuting.technicite.score), 1, 5)
      : null;

  return (
    <div
      className="lkdv-seal"
      style={{
        ...EFFORT_CSS_VARS,
        color: '#172B24',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        width: '100%',
      }}
    >
      {/* Barre canonique 4 volets (lentille blanche coulissante Liquid Glass) */}
      <CapsuleTabs
        items={mainTabs}
        value={mainVolet}
        onChange={(v) => setMainVolet(v as MainVolet)}
        showLabels
        ariaLabel="Volets Empreinte et Effort"
      />

      {/* ==================== VOLET 1 : SYNTHÈSE ==================== */}
      {mainVolet === 'overview' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '11px', width: '100%' }}>
          {/* Carte Héros : Indice d'Empreinte + Radar 7 axes labellisé */}
          <section style={cardStyle}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                marginBottom: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <ProgressRingSvg
                  percent={globalFootprintScore}
                  size={48}
                  stroke={5}
                  centerLabel={`${globalFootprintScore}`}
                />
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#172B24' }}>
                    Empreinte terrain
                  </h3>
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#56665D' }}>
                    {selectedAxisIdx !== null
                      ? `${axes[selectedAxisIdx]!.label} : ${axes[selectedAxisIdx]!.display} · ${axes[selectedAxisIdx]!.sub}`
                      : `Indice global ${globalFootprintScore}/100 · Touche un axe`}
                  </span>
                </div>
              </div>
              <span
                data-testid="seal-data-level-header"
                style={{
                  padding: '3px 8px',
                  borderRadius: '999px',
                  background: '#EAF3E9',
                  border: '0.5px solid rgba(23, 64, 44, 0.22)',
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: '#17402C',
                  whiteSpace: 'nowrap',
                }}
              >
                {formatDataLevelLabel(lastOuting?.dataLevel ?? nextOuting?.dataLevel ?? null)}
              </span>
            </div>

            <LabeledRadar7Svg
              axes={axes}
              selectedIdx={selectedAxisIdx}
              onSelect={(idx) => setSelectedAxisIdx((cur) => (cur === idx ? null : idx))}
            />

            {/* Grille KPI 7 axes équilibrée (6 en 2×3 + 1 barre pleine pour Tribu) */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 7,
                marginTop: 8,
              }}
            >
              {axes.map((ax, i) => {
                const isLastOdd = i === axes.length - 1;
                const isSel = selectedAxisIdx === i;
                return (
                  <button
                    key={ax.label}
                    type="button"
                    onClick={() => setSelectedAxisIdx((cur) => (cur === i ? null : i))}
                    style={{
                      gridColumn: isLastOdd ? '1 / -1' : undefined,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '8px 11px',
                      borderRadius: 12,
                      border: isSel
                        ? '1px solid #17402C'
                        : '0.5px solid rgba(23, 64, 44, 0.1)',
                      background: isSel ? '#EAF3E9' : '#F6F9F4',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <span
                        style={{
                          display: 'block',
                          fontSize: 11,
                          fontWeight: 700,
                          color: '#56665D',
                        }}
                      >
                        {ax.label}
                      </span>
                      <span style={{ fontSize: 10, color: '#6E7F76' }}>{ax.sub}</span>
                    </div>
                    <b
                      style={{
                        fontSize: 14,
                        fontWeight: 800,
                        color: '#172B24',
                        fontVariantNumeric: 'tabular-nums',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {ax.display}
                    </b>
                  </button>
                );
              })}
            </div>
          </section>

          {followersUnavailable ? (
            <p className="lkdv-trust-detail-empty" style={{ color: '#172B24', margin: 0 }}>
              Liste de la tribu momentanément indisponible.
            </p>
          ) : null}
          {someUnavailable ? (
            <p className="lkdv-trust-detail-empty" style={{ color: '#172B24', margin: 0 }}>
              Certaines données de l’Empreinte sont momentanément indisponibles.
            </p>
          ) : null}

          <EffortStateFeedback
            state={uiState}
            diagnosticId={data.effortDiagnosticId}
            errorMessage={data.effortErrorMessage}
            cachedAt={data.effortCachedAt}
            onRetry={onRetryEffort}
          />

          {uiState !== 'loading' && uiState !== 'error' ? (
            <>
              {/* CARTE DERNIÈRE SORTIE AVEC CADRANS SVG IEA & ERP */}
              <section
                aria-labelledby="lkdv-effort-last-outing-title"
                data-testid="effort-last-outing-card"
                style={cardStyle}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 6,
                    marginBottom: 10,
                  }}
                >
                  <div>
                    <h3
                      id="lkdv-effort-last-outing-title"
                      style={{ margin: 0, fontSize: 13.5, fontWeight: 800, color: '#172B24' }}
                    >
                      Dernière sortie
                    </h3>
                    <small style={{ fontSize: 11, color: '#56665D', fontWeight: 600 }}>
                      {lastOuting?.title
                        ? `${lastOuting.title}${lastOuting.dateLabel ? ` · ${lastOuting.dateLabel}` : ''}`
                        : analytics.sessions[0]?.title
                          ? `${analytics.sessions[0].title} · En attente d’indice effort`
                          : 'Aucune sortie évaluée'}
                    </small>
                  </div>
                  <span
                    data-testid="effort-last-data-level"
                    style={{
                      padding: '3px 8px',
                      borderRadius: '999px',
                      background: '#F6F9F4',
                      border: '0.5px solid rgba(23, 43, 36, 0.18)',
                      fontSize: 10.5,
                      fontWeight: 700,
                      color: '#172B24',
                    }}
                  >
                    {formatDataLevelLabel(lastOuting?.dataLevel)}
                  </span>
                </div>

                {/* Cadrans visuels SVG côte à côte */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: 8,
                    padding: '8px 6px',
                    borderRadius: 14,
                    background: '#F6F9F4',
                    marginBottom: 9,
                  }}
                >
                  <SemiGaugeSvg
                    value={lastOuting?.iea}
                    interval={lastOuting?.interval ?? null}
                    label="IEA absolu"
                    accent="#17402C"
                  />
                  <SemiGaugeSvg
                    value={lastOuting?.erp}
                    label="ERP personnel"
                    accent="#226148"
                  />
                </div>

                {/* 4 chiffres canoniques détaillés */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: 7,
                    marginBottom: 9,
                  }}
                >
                  <div style={{ padding: '7px 9px', borderRadius: 10, background: '#F6F9F4' }}>
                    <span style={{ display: 'block', fontSize: 10.5, color: '#56665D', fontWeight: 600 }}>
                      Score IEA (absolu)
                    </span>
                    <b data-testid="effort-last-iea" style={{ fontSize: 13.5, color: '#172B24' }}>
                      {lastOuting && lastOuting.iea != null
                        ? formatEffortValue(lastOuting.iea, { suffix: '%' })
                        : '— (non évalué)'}
                    </b>
                  </div>

                  <div style={{ padding: '7px 9px', borderRadius: 10, background: '#F6F9F4' }}>
                    <span style={{ display: 'block', fontSize: 10.5, color: '#56665D', fontWeight: 600 }}>
                      Fourchette [P10–P90]
                    </span>
                    <b data-testid="effort-last-interval" style={{ fontSize: 12.5, color: '#172B24' }}>
                      {formatEffortInterval(lastOuting?.interval, '%')}
                    </b>
                  </div>

                  <div style={{ padding: '7px 9px', borderRadius: 10, background: '#F6F9F4' }}>
                    <span style={{ display: 'block', fontSize: 10.5, color: '#56665D', fontWeight: 600 }}>
                      Score ERP (personnel)
                    </span>
                    <b data-testid="effort-last-erp" style={{ fontSize: 13.5, color: '#172B24' }}>
                      {lastOuting && lastOuting.erp != null
                        ? formatEffortValue(lastOuting.erp, { suffix: '%' })
                        : '— (non évalué)'}
                    </b>
                  </div>

                  <div style={{ padding: '7px 9px', borderRadius: 10, background: '#F6F9F4' }}>
                    <span style={{ display: 'block', fontSize: 10.5, color: '#56665D', fontWeight: 600 }}>
                      Équivalent plat (eFlatKm)
                    </span>
                    <b data-testid="effort-last-eflat" style={{ fontSize: 13, color: '#172B24' }}>
                      {lastOuting && lastOuting.eFlatKm != null
                        ? formatEffortValue(lastOuting.eFlatKm, { decimals: 1, suffix: 'km-effort' })
                        : '—'}
                    </b>
                  </div>
                </div>

                <div
                  data-testid="effort-last-action-phrase"
                  style={{
                    padding: '8px 10px',
                    borderRadius: 11,
                    background: '#EAF3E9',
                    border: '0.5px solid rgba(23, 64, 44, 0.22)',
                    fontSize: 11.5,
                    marginBottom: 8,
                    color: '#172B24',
                  }}
                >
                  <b>Action conseillée : </b>
                  <span>{lastOuting?.actionPhrase || 'non évalué'}</span>
                </div>

                {/* Technicité (jauge 5 crans) et Vigilance séparées */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div
                    role="region"
                    aria-label="Technicité du parcours (séparée du score d’effort)"
                    data-testid="effort-last-technicite"
                    style={{
                      padding: '8px 10px',
                      borderRadius: 11,
                      background: '#F6F9F4',
                      border: '0.5px solid rgba(23, 64, 44, 0.16)',
                      fontSize: 11.5,
                      color: '#172B24',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                    }}
                  >
                    <div>
                      <b>Technicité (1–5) : </b>
                      <span>{formatTechniciteLabel(lastOuting?.technicite)}</span>
                    </div>
                    {techniciteScore !== null ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 }}>
                        {[1, 2, 3, 4, 5].map((lvl) => (
                          <span
                            key={lvl}
                            style={{
                              height: 5,
                              borderRadius: 999,
                              background:
                                lvl <= techniciteScore ? '#17402C' : 'rgba(23, 64, 44, 0.14)',
                            }}
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div
                    role="region"
                    aria-label="Vigilance terrain (séparée du score d’effort)"
                    data-testid="effort-last-risque"
                    style={{
                      padding: '8px 10px',
                      borderRadius: 11,
                      background: '#FDF6E7',
                      border: '1px solid rgba(185, 138, 46, 0.5)',
                      fontSize: 11.5,
                      color: '#172B24',
                    }}
                  >
                    <b>Vigilance &amp; conditions : </b>
                    <span>{formatPreventiveRiskMessage(lastOuting?.risque)}</span>
                  </div>
                </div>
              </section>

              {/* CARTE PROCHAINE SORTIE + ACCÈS NIVEAU 1 & 2 */}
              <section
                aria-labelledby="lkdv-effort-next-outing-title"
                data-testid="effort-next-outing-card"
                style={cardStyle}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 6,
                    marginBottom: 8,
                  }}
                >
                  <div>
                    <h3
                      id="lkdv-effort-next-outing-title"
                      style={{ margin: 0, fontSize: 13.5, fontWeight: 800, color: '#172B24' }}
                    >
                      Prochaine sortie prévue
                    </h3>
                    <small style={{ fontSize: 11, color: '#56665D', fontWeight: 600 }}>
                      {nextOuting?.title
                        ? `${nextOuting.title}${nextOuting.departureLabel ? ` · ${nextOuting.departureLabel}` : ''}`
                        : 'Aucune sortie planifiée'}
                    </small>
                  </div>
                  <span
                    data-testid="effort-next-data-level"
                    style={{
                      padding: '3px 8px',
                      borderRadius: '999px',
                      background: '#F6F9F4',
                      border: '0.5px solid rgba(23, 43, 36, 0.18)',
                      fontSize: 10.5,
                      fontWeight: 700,
                      color: '#172B24',
                    }}
                  >
                    {formatDataLevelLabel(nextOuting?.dataLevel)}
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                    gap: 6,
                    marginBottom: 8,
                  }}
                >
                  <div style={{ padding: '6px 8px', borderRadius: 10, background: '#F6F9F4' }}>
                    <span style={{ display: 'block', fontSize: 10, color: '#56665D', fontWeight: 600 }}>
                      IEA prévu
                    </span>
                    <b data-testid="effort-next-iea" style={{ fontSize: 13, color: '#172B24' }}>
                      {nextOuting && nextOuting.iea != null
                        ? formatEffortValue(nextOuting.iea, { suffix: '%' })
                        : '—'}
                    </b>
                  </div>
                  <div style={{ padding: '6px 8px', borderRadius: 10, background: '#F6F9F4' }}>
                    <span style={{ display: 'block', fontSize: 10, color: '#56665D', fontWeight: 600 }}>
                      [P10–P90]
                    </span>
                    <b data-testid="effort-next-interval" style={{ fontSize: 12, color: '#172B24' }}>
                      {formatEffortInterval(nextOuting?.interval, '%')}
                    </b>
                  </div>
                  <div style={{ padding: '6px 8px', borderRadius: 10, background: '#F6F9F4' }}>
                    <span style={{ display: 'block', fontSize: 10, color: '#56665D', fontWeight: 600 }}>
                      Équiv. plat
                    </span>
                    <b data-testid="effort-next-eflat" style={{ fontSize: 12, color: '#172B24' }}>
                      {nextOuting && nextOuting.eFlatKm != null
                        ? formatEffortValue(nextOuting.eFlatKm, { decimals: 1, suffix: 'km' })
                        : '—'}
                    </b>
                  </div>
                </div>

                <p style={{ margin: '0 0 10px', fontSize: 11.5, color: '#172B24' }}>
                  <b>Préparation : </b>
                  <span>{nextOuting?.actionPhrase || 'non évalué'}</span>
                </p>

                <nav
                  aria-label="Approfondir l’analyse d’effort (Niveaux 1 et 2)"
                  style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}
                >
                  <DrawerButton
                    tone="secondary"
                    data-testid="open-subdrawer-effort-why"
                    onClick={() => onTriggerSubDrawer('effort-why')}
                  >
                    Pourquoi ce score ?
                  </DrawerButton>
                  <DrawerButton
                    tone="secondary"
                    data-testid="open-subdrawer-effort-group"
                    onClick={() => onTriggerSubDrawer('effort-group')}
                  >
                    Comparaison groupe
                  </DrawerButton>
                  <DrawerButton
                    tone="secondary"
                    data-testid="open-subdrawer-effort-fatigue"
                    onClick={() => onTriggerSubDrawer('effort-fatigue')}
                  >
                    Fatigue &amp; charge
                  </DrawerButton>
                  <DrawerButton
                    tone="secondary"
                    data-testid="open-subdrawer-effort-privacy"
                    onClick={() => onTriggerSubDrawer('effort-privacy')}
                  >
                    Données &amp; confidentialité
                  </DrawerButton>
                  <DrawerButton
                    tone="secondary"
                    data-testid="open-subdrawer-effort-expert"
                    onClick={() => onTriggerSubDrawer('effort-expert')}
                  >
                    Mode expert
                  </DrawerButton>
                </nav>
              </section>
            </>
          ) : null}
        </div>
      ) : null}

      {/* ==================== VOLET 2 : ACTIVITÉ & PERFORMANCE ==================== */}
      {mainVolet === 'performance' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '11px', width: '100%' }}>
          {/* 3 sous-volets */}
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" style={subPillStyle(perfSub === 'rhythm')} onClick={() => setPerfSub('rhythm')}>
              Rythme 12 mois
            </button>
            <button type="button" style={subPillStyle(perfSub === 'records')} onClick={() => setPerfSub('records')}>
              Records &amp; Sports
            </button>
            <button type="button" style={subPillStyle(perfSub === 'sessions')} onClick={() => setPerfSub('sessions')}>
              Journal ({analytics.sessions.length})
            </button>
          </div>

          {perfSub === 'rhythm' ? (
            <>
              <section style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 800 }}>Volume 12 mois</h3>
                    <span style={{ fontSize: 11, color: '#56665D', fontWeight: 600 }}>
                      {activeMonth.label} · {activeMonth.km.toFixed(1).replace('.', ',')} km · +{Math.round(activeMonth.dplus)} m ({activeMonth.count} sortie{activeMonth.count > 1 ? 's' : ''})
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, fontSize: 10, fontWeight: 700 }}>
                    <span style={{ color: '#17402C' }}>■ km</span>
                    <span style={{ color: '#8F671E' }}>● D+</span>
                  </div>
                </div>
                <MonthlyActivityChartSvg
                  months={analytics.months}
                  selectedIdx={selectedMonthIdx}
                  onSelect={setSelectedMonthIdx}
                />
              </section>

              <section style={cardStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                  <TrendingUp size={15} color="#17402C" />
                  <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 800 }}>Dynamique 30 jours</h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 7 }}>
                  <div style={{ padding: '9px', borderRadius: 12, background: '#F6F9F4' }}>
                    <span style={{ display: 'block', fontSize: 10, color: '#56665D', fontWeight: 700 }}>30 derniers j</span>
                    <b style={{ fontSize: 14, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                      {analytics.km30.toFixed(1).replace('.', ',')} km
                    </b>
                    <span style={{ display: 'block', fontSize: 10, color: '#6E7F76' }}>
                      {analytics.sessions30} sortie{analytics.sessions30 > 1 ? 's' : ''}
                    </span>
                  </div>
                  <div style={{ padding: '9px', borderRadius: 12, background: '#F6F9F4' }}>
                    <span style={{ display: 'block', fontSize: 10, color: '#56665D', fontWeight: 700 }}>Tendance 90 j</span>
                    <b
                      style={{
                        fontSize: 14,
                        fontWeight: 800,
                        color:
                          analytics.trendPct === null
                            ? '#172B24'
                            : analytics.trendPct >= 0
                              ? '#226148'
                              : '#8F671E',
                      }}
                    >
                      {analytics.trendPct === null
                        ? 'Stable'
                        : `${analytics.trendPct >= 0 ? '+' : ''}${analytics.trendPct} %`}
                    </b>
                    <span style={{ display: 'block', fontSize: 10, color: '#6E7F76' }}>vs moy. mensuelle</span>
                  </div>
                  <div style={{ padding: '9px', borderRadius: 12, background: '#F6F9F4' }}>
                    <span style={{ display: 'block', fontSize: 10, color: '#56665D', fontWeight: 700 }}>Régularité</span>
                    <b style={{ fontSize: 14, fontWeight: 800 }}>{analytics.activeWeeksCount} sem.</b>
                    <span style={{ display: 'block', fontSize: 10, color: '#6E7F76' }}>actives sur 13</span>
                  </div>
                </div>
              </section>
            </>
          ) : null}

          {perfSub === 'records' ? (
            <>
              <section style={cardStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                  <Trophy size={15} color="#8F671E" />
                  <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 800 }}>Records &amp; moyennes</h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 7 }}>
                  {[
                    { icon: <Footprints size={14} />, label: 'Plus longue sortie', val: analytics.maxKm > 0 ? formatKm(analytics.maxKm) : '—' },
                    { icon: <Mountain size={14} />, label: 'Plus gros D+', val: analytics.maxDp > 0 ? `+${Math.round(analytics.maxDp)} m` : '—' },
                    { icon: <Timer size={14} />, label: 'Sortie la plus longue', val: analytics.maxDurS > 0 ? formatDurationHM(analytics.maxDurS) : '—' },
                    { icon: <Activity size={14} />, label: 'Temps cumulé', val: analytics.totalDurS > 0 ? formatDurationHM(analytics.totalDurS) : '—' },
                    { icon: <BarChart3 size={14} />, label: 'Pente moyenne', val: analytics.avgSlopeMPerKm > 0 ? `${analytics.avgSlopeMPerKm} m/km` : '—' },
                    { icon: <Flame size={14} />, label: 'Moy. par sortie', val: outingsCount && totalKm != null && outingsCount > 0 ? `${(totalKm / outingsCount).toFixed(1).replace('.', ',')} km` : '—' },
                  ].map((rec) => (
                    <div key={rec.label} style={{ padding: '9px 10px', borderRadius: 12, background: '#F6F9F4', display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10.5, fontWeight: 700, color: '#56665D' }}>
                        {rec.icon} {rec.label}
                      </span>
                      <b style={{ fontSize: 14, fontWeight: 800, color: '#172B24', fontVariantNumeric: 'tabular-nums' }}>
                        {rec.val}
                      </b>
                    </div>
                  ))}
                </div>
              </section>

              <section style={cardStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                  <Layers size={15} color="#17402C" />
                  <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 800 }}>Répartition par discipline</h3>
                </div>
                {analytics.sportsList.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 12, color: '#56665D' }}>Enregistre une sortie GPS pour voir ta répartition par discipline.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                    {analytics.sportsList.slice(0, 6).map((sp, idx) => {
                      const pct = Math.max(6, Math.round((sp.count / Math.max(1, analytics.sessions.length)) * 100));
                      return (
                        <div key={sp.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700 }}>
                            <span>{sp.label}</span>
                            <span style={{ color: '#56665D', fontVariantNumeric: 'tabular-nums' }}>
                              {sp.count} · {sp.km.toFixed(0)} km · +{Math.round(sp.dplus)} m
                            </span>
                          </div>
                          <div style={{ height: 7, borderRadius: 999, background: 'rgba(23, 64, 44, 0.08)', overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${pct}%`,
                                height: '100%',
                                borderRadius: 999,
                                background: SPORT_PALETTE[idx % SPORT_PALETTE.length],
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          ) : null}

          {perfSub === 'sessions' ? (
            <section style={cardStyle}>
              <h3 style={{ margin: '0 0 10px', fontSize: 13.5, fontWeight: 800 }}>Dernières sorties vérifiées</h3>
              {analytics.sessions.length === 0 ? (
                <p style={{ margin: 0, fontSize: 12, color: '#56665D' }}>Aucune sortie enregistrée pour le moment.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {analytics.sessions.slice(0, 8).map((s) => (
                    <div
                      key={s.id}
                      style={{
                        padding: '9px 11px',
                        borderRadius: 12,
                        background: '#F6F9F4',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ display: 'block', fontSize: 12.5, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {s.title}
                        </strong>
                        <span style={{ fontSize: 10.5, color: '#56665D', fontWeight: 600 }}>
                          {formatSportName(s.sport)}
                          {s.startedAt ? ` · ${new Date(s.startedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}` : ''}
                        </span>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                        <b style={{ display: 'block', fontSize: 12.5, color: '#17402C' }}>
                          {s.km > 0 ? formatKm(s.km) : '—'}
                        </b>
                        <span style={{ fontSize: 10.5, color: '#56665D' }}>
                          {s.dplus > 0 ? `+${Math.round(s.dplus)} m` : formatDurationHM(s.durationS)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : null}
        </div>
      ) : null}

      {/* ==================== VOLET 3 : ÉCOSYSTÈME ==================== */}
      {mainVolet === 'ecosystem' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '11px', width: '100%' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" style={subPillStyle(ecoSub === 'gear')} onClick={() => setEcoSub('gear')}>
              Matériel &amp; Sac
            </button>
            <button type="button" style={subPillStyle(ecoSub === 'territory')} onClick={() => setEcoSub('territory')}>
              Territoire
            </button>
            <button type="button" style={subPillStyle(ecoSub === 'tribe')} onClick={() => setEcoSub('tribe')}>
              Tribu &amp; Trophées
            </button>
          </div>

          {ecoSub === 'gear' ? (
            <section style={cardStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                <Backpack size={15} color="#17402C" />
                <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 800 }}>Inventaire &amp; Kits</h3>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 7, marginBottom: 11 }}>
                <div style={{ padding: '9px', borderRadius: 12, background: '#F6F9F4' }}>
                  <span style={{ display: 'block', fontSize: 10.5, color: '#56665D', fontWeight: 700 }}>Équipements</span>
                  <b style={{ fontSize: 15, fontWeight: 800 }}>{gearCount ?? '—'}</b>
                </div>
                <div style={{ padding: '9px', borderRadius: 12, background: '#F6F9F4' }}>
                  <span style={{ display: 'block', fontSize: 10.5, color: '#56665D', fontWeight: 700 }}>Kits prêts</span>
                  <b style={{ fontSize: 15, fontWeight: 800 }}>{kitsCount ?? '—'}</b>
                </div>
                <div style={{ padding: '9px', borderRadius: 12, background: '#F6F9F4' }}>
                  <span style={{ display: 'block', fontSize: 10.5, color: '#56665D', fontWeight: 700 }}>Poids inventaire</span>
                  <b style={{ fontSize: 14, fontWeight: 800 }}>
                    {ecosystem.totalWeightKg > 0 ? `${ecosystem.totalWeightKg.toFixed(1).replace('.', ',')} kg` : '—'}
                  </b>
                </div>
                <div style={{ padding: '9px', borderRadius: 12, background: '#F6F9F4' }}>
                  <span style={{ display: 'block', fontSize: 10.5, color: '#56665D', fontWeight: 700 }}>Valeur estimée</span>
                  <b style={{ fontSize: 14, fontWeight: 800 }}>
                    {ecosystem.totalValueEur > 0 ? `${ecosystem.totalValueEur.toLocaleString('fr-FR')} €` : '—'}
                  </b>
                </div>
              </div>

              {ecosystem.topCats.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#56665D' }}>Répartition par catégorie</span>
                  {ecosystem.topCats.map(([cat, count], idx) => {
                    const pct = Math.max(8, Math.round((count / Math.max(1, gearCount ?? 1)) * 100));
                    return (
                      <div key={cat} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700 }}>
                          <span>{cat}</span>
                          <span style={{ color: '#56665D' }}>{count}</span>
                        </div>
                        <div style={{ height: 6, borderRadius: 999, background: 'rgba(23, 64, 44, 0.08)' }}>
                          <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: SPORT_PALETTE[idx % SPORT_PALETTE.length] }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </section>
          ) : null}

          {ecoSub === 'territory' ? (
            <section style={cardStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                <Globe2 size={15} color="#2C4C5E" />
                <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 800 }}>Territoire, Passeport &amp; Nature</h3>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 7 }}>
                {[
                  { icon: <Globe2 size={14} />, label: 'Pays explorés', val: String(ecosystem.countries) },
                  { icon: <Mountain size={14} />, label: 'Massifs visités', val: String(ecosystem.massifs) },
                  { icon: <Compass size={14} />, label: 'Tampons passeport', val: String(ecosystem.stampsCount) },
                  { icon: <Flame size={14} />, label: 'Nuits bivouac', val: String(ecosystem.nights) },
                  { icon: <Leaf size={14} />, label: 'Espèces Pokédex', val: String(speciesCount) },
                  { icon: <Sparkles size={14} />, label: 'Carnets publiés', val: String(ecosystem.carnetsCount) },
                ].map((cell) => (
                  <div key={cell.label} style={{ padding: '10px', borderRadius: 12, background: '#F6F9F4', display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10.5, fontWeight: 700, color: '#56665D' }}>
                      {cell.icon} {cell.label}
                    </span>
                    <b style={{ fontSize: 15, fontWeight: 800, color: '#172B24' }}>{cell.val}</b>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {ecoSub === 'tribe' ? (
            <section style={cardStyle}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <ProgressRingSvg
                    percent={ecosystem.badgesPct}
                    size={50}
                    stroke={5}
                    color="#226148"
                    centerLabel={`${ecosystem.badgesPct}%`}
                  />
                  <div>
                    <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 800 }}>Trophées &amp; Tribu</h3>
                    <span style={{ fontSize: 11, color: '#56665D', fontWeight: 600 }}>
                      {ecosystem.badgesEarned} / {ecosystem.badgesTotal} badges débloqués
                    </span>
                  </div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 7 }}>
                <div style={{ padding: '9px', borderRadius: 12, background: '#F6F9F4' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10.5, fontWeight: 700, color: '#56665D' }}>
                    <Users size={13} /> Tribu
                  </span>
                  <b style={{ display: 'block', fontSize: 15, fontWeight: 800 }}>{tribeCount ?? '—'}</b>
                </div>
                <div style={{ padding: '9px', borderRadius: 12, background: '#F6F9F4' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10.5, fontWeight: 700, color: '#56665D' }}>
                    <Award size={13} /> Clubs rejoints
                  </span>
                  <b style={{ display: 'block', fontSize: 15, fontWeight: 800 }}>{ecosystem.clubsCount}</b>
                </div>
                <div style={{ padding: '9px', borderRadius: 12, background: '#F6F9F4' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10.5, fontWeight: 700, color: '#56665D' }}>
                    <ShieldCheck size={13} /> Confiance
                  </span>
                  <b style={{ display: 'block', fontSize: 15, fontWeight: 800 }}>
                    {ecosystem.trustScore != null ? `${Math.round(ecosystem.trustScore)} / 100` : '—'}
                  </b>
                </div>
                <div style={{ padding: '9px', borderRadius: 12, background: '#F6F9F4' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10.5, fontWeight: 700, color: '#56665D' }}>
                    <HeartHandshake size={13} /> Prêts à l’heure
                  </span>
                  <b style={{ display: 'block', fontSize: 15, fontWeight: 800 }}>
                    {ecosystem.onTimeRate != null ? `${Math.round(ecosystem.onTimeRate)} %` : '—'}
                  </b>
                </div>
              </div>
            </section>
          ) : null}
        </div>
      ) : null}

      {/* ==================== VOLET 4 : ANALYSE & SOUS-VOLETS EXPERTS ==================== */}
      {mainVolet === 'expert' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
          {(
            [
              {
                kind: 'effort-why' as const,
                title: 'Pourquoi ce score ?',
                sub: 'Décomposition des facteurs terrain, dénivelé, météo et sac',
                badge: lastOuting?.iea != null ? `IEA ${Math.round(lastOuting.iea)} %` : 'Facteurs',
              },
              {
                kind: 'effort-fatigue' as const,
                title: 'Fatigue & charge',
                sub: 'Dynamique de charge 7 j / 28 j et fraîcheur terrain',
                badge:
                  !sealUnavailable && data.effortFatigueSummary?.chronicLoad != null
                    ? `Charge ${Math.round(data.effortFatigueSummary.chronicLoad)}`
                    : 'Charge',
              },
              {
                kind: 'effort-group' as const,
                title: 'Comparaison groupe',
                sub: 'Positionnement relatif sur les sorties partagées',
                badge: 'Groupe',
              },
              {
                kind: 'effort-expert' as const,
                title: 'Mode expert & formules',
                sub: 'Multiplicateurs, dose brute, ablations et segments',
                badge: 'v1',
              },
              {
                kind: 'effort-privacy' as const,
                title: 'Données & confidentialité',
                sub: 'Provenance Evidence, consentements RGPD et export JSON',
                badge: 'RGPD',
              },
            ] as const
          ).map((item) => (
            <button
              key={item.kind}
              type="button"
              onClick={() => onTriggerSubDrawer(item.kind)}
              style={{
                ...cardStyle,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: 13.5, fontWeight: 800, color: '#172B24' }}>
                  {item.title}
                </strong>
                <span style={{ display: 'block', fontSize: 11.5, color: '#56665D', marginTop: 2 }}>
                  {item.sub}
                </span>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <span
                  style={{
                    padding: '3px 8px',
                    borderRadius: 999,
                    background: '#EAF3E9',
                    color: '#17402C',
                    fontSize: 10.5,
                    fontWeight: 800,
                  }}
                >
                  {item.badge}
                </span>
                <ChevronRight size={15} color="#56665D" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
