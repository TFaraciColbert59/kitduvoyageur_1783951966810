'use client';

import React from 'react';
import { ChevronRight, Star } from 'lucide-react';
import type {
  PolymorphicActivityBriefing,
  SafetySignalStatus,
  VisualInstrumentKind,
} from '@/lib/activity-intelligence';

export interface ActivityVisualDialProps {
  briefing: PolymorphicActivityBriefing;
  shortLabelFr: string;
  vanPitchDeg?: number;
  vanRollDeg?: number;
  tempC?: number;
  windKmh?: number;
  swellEnergyKj?: number;
  onOpenDetail: () => void;
}

const DIAL_COLORS: Record<
  SafetySignalStatus,
  { stroke: string; glow: string; pillBg: string; pillText: string }
> = {
  optimal_green: {
    stroke: '#226148',
    glow: 'rgba(34, 97, 72, 0.14)',
    pillBg: '#EAF3E9',
    pillText: '#3D6038',
  },
  caution_amber: {
    stroke: '#8F671E',
    glow: 'rgba(143, 103, 30, 0.15)',
    pillBg: '#FBF1DC',
    pillText: '#8F671E',
  },
  veto_red: {
    stroke: '#85261E',
    glow: 'rgba(133, 38, 30, 0.16)',
    pillBg: '#F5DDD9',
    pillText: '#85261E',
  },
};

const COMPASS_8 = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeSectorPath(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number,
): string {
  const p1 = polarToCartesian(cx, cy, rOuter, startDeg);
  const p2 = polarToCartesian(cx, cy, rOuter, endDeg);
  const p3 = polarToCartesian(cx, cy, rInner, endDeg);
  const p4 = polarToCartesian(cx, cy, rInner, startDeg);
  return [
    `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`,
    `A ${rOuter} ${rOuter} 0 0 1 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
    `L ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`,
    `A ${rInner} ${rInner} 0 0 0 ${p4.x.toFixed(1)} ${p4.y.toFixed(1)}`,
    'Z',
  ].join(' ');
}

function renderBeraRoseSvg(
  data: Record<string, unknown> | undefined,
  palette: { stroke: string },
) {
  const bera = typeof data?.beraLevel === 'number' ? data.beraLevel : 2;
  const maxSlope = typeof data?.maxSlopeDeg === 'number' ? data.maxSlopeDeg : 35;
  const dangerous = Array.isArray(data?.dangerousAspects)
    ? (data.dangerousAspects as string[])
    : ['N', 'NE'];

  return (
    <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }} data-instrument="snow_bera_rose">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        {COMPASS_8.map((dir, idx) => {
          const start = idx * 45 - 21;
          const end = idx * 45 + 21;
          const isDanger = dangerous.includes(dir);
          const fill = isDanger
            ? bera >= 4
              ? '#85261E'
              : '#8F671E'
            : 'rgba(34, 97, 72, 0.14)';
          return (
            <path
              key={dir}
              d={describeSectorPath(46, 46, 22, 36, start, end)}
              fill={fill}
              opacity={isDanger ? 0.88 : 1}
            />
          );
        })}
        <circle cx="46" cy="46" r="20" fill="#FFFFFF" stroke="rgba(23, 43, 36, 0.1)" strokeWidth="1" />
        <text x="46" y="8" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#172B24">N</text>
        <text x="46" y="89" textAnchor="middle" fontSize="7" fontWeight="700" fill="#56665D">S</text>
        <text x="86" y="48.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="#56665D">E</text>
        <text x="6.5" y="48.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="#56665D">O</text>
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <span style={{ fontSize: 13.5, fontWeight: 900, color: palette.stroke, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
          {bera}/5
        </span>
        <span style={{ fontSize: 8.5, fontWeight: 800, color: '#56665D', marginTop: 2 }}>
          &lt;{maxSlope}°
        </span>
      </div>
    </div>
  );
}

function renderSnowIsothermSvg(data: Record<string, unknown> | undefined) {
  const isoM = typeof data?.isotherm0m === 'number' ? data.isotherm0m : 1700;
  const waxHex = typeof data?.waxColorHex === 'string' ? data.waxColorHex : '#2C4C5E';
  const windChillC = typeof data?.windChillC === 'number' ? data.windChillC : -5;
  // Position verticale de l'isotherme 0 °C (3000m = haut y:20, 800m = bas y:68)
  const isoY = Math.max(20, Math.min(68, 72 - ((isoM - 600) / 2600) * 52));

  return (
    <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }} data-instrument="snow_isotherm_glide">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <rect x="3" y="3" width="86" height="86" rx="18" fill="rgba(221, 231, 238, 0.45)" stroke="rgba(44, 76, 94, 0.14)" strokeWidth="1" />
        {/* Silhouette massif alpin */}
        <path d="M 10 74 L 34 28 L 52 50 L 66 34 L 82 74 Z" fill="rgba(23, 64, 44, 0.16)" />
        {/* Calotte neigeuse au-dessus de l'isotherme */}
        <path d="M 24 47 L 34 28 L 43 39 L 37 42 L 31 38 Z" fill="#FFFFFF" opacity="0.9" />
        <path d="M 59 44 L 66 34 L 73 46 L 66 43 Z" fill="#FFFFFF" opacity="0.85" />
        {/* Ligne d'isotherme 0 °C */}
        <line x1="8" y1={isoY} x2="84" y2={isoY} stroke={waxHex} strokeWidth="1.8" strokeDasharray="3.5 2.5" />
        <rect x="44" y={isoY - 9} width="38" height="14" rx="7" fill={waxHex} />
        <text x="63" y={isoY + 0.5} textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#FFFFFF">
          0° {isoM}m
        </text>
        {/* Ressenti froid en pied */}
        <text x="46" y="83" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#172B24">
          {windChillC > 0 ? `+${windChillC}` : windChillC}°C ress.
        </text>
      </svg>
    </div>
  );
}

function renderTrackOvalSvg(data: Record<string, unknown> | undefined) {
  const lane = typeof data?.trackLane === 'number' ? data.trackLane : 1;
  const lapM = typeof data?.lapDistanceM === 'number' ? data.lapDistanceM : 400;
  const windMs = typeof data?.windMs === 'number' ? data.windMs : 3.2;

  return (
    <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }} data-instrument="running_track_oval">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <rect x="3" y="3" width="86" height="86" rx="18" fill="rgba(234, 243, 233, 0.52)" stroke="rgba(23, 64, 44, 0.14)" strokeWidth="1" />
        {/* Couloirs extérieurs */}
        <rect x="10" y="21" width="72" height="50" rx="25" fill="none" stroke="rgba(23, 43, 36, 0.14)" strokeWidth="2" />
        <rect x="15" y="26" width="62" height="40" rx="20" fill="none" stroke="rgba(23, 43, 36, 0.16)" strokeWidth="1.6" />
        {/* Couloir sélectionné mis en valeur */}
        <rect
          x={lane <= 2 ? 20 : lane <= 5 ? 15 : 10}
          y={lane <= 2 ? 31 : lane <= 5 ? 26 : 21}
          width={lane <= 2 ? 52 : lane <= 5 ? 62 : 72}
          height={lane <= 2 ? 30 : lane <= 5 ? 40 : 50}
          rx={lane <= 2 ? 15 : lane <= 5 ? 20 : 25}
          fill="none"
          stroke="#17402C"
          strokeWidth="3"
        />
        {/* Vecteur vent sur ligne droite */}
        <line x1="28" y1="13" x2="62" y2="13" stroke="#2C4C5E" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M 58 9.5 L 64 13 L 58 16.5" fill="none" stroke="#2C4C5E" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <text x="46" y="45" textAnchor="middle" fontSize="12" fontWeight="900" fill="#172B24">
          {Math.round(lapM)}m
        </text>
        <text x="46" y="56" textAnchor="middle" fontSize="8" fontWeight="800" fill="#226148">
          L{lane} · {windMs}m/s
        </text>
      </svg>
    </div>
  );
}

function renderCanineHeatSvg(data: Record<string, unknown> | undefined, palette: { stroke: string }) {
  const t = typeof data?.tempC === 'number' ? data.tempC : 15;
  const fillRatio = Math.max(0.12, Math.min(1, (t + 5) / 33));
  const barH = Math.round(fillRatio * 52);
  const barY = 66 - barH;
  // Ligne 22°C Veto
  const vetoY = 66 - Math.round(((22 + 5) / 33) * 52);

  return (
    <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }} data-instrument="running_canine_heat">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <rect x="3" y="3" width="86" height="86" rx="18" fill="rgba(251, 241, 220, 0.35)" stroke="rgba(23, 43, 36, 0.12)" strokeWidth="1" />
        {/* Tube thermomètre */}
        <rect x="20" y="14" width="12" height="54" rx="6" fill="rgba(23, 43, 36, 0.1)" />
        <rect x="20" y={barY} width="12" height={barH} rx="6" fill={palette.stroke} />
        <circle cx="26" cy="72" r="9" fill={palette.stroke} />
        {/* Ligne VETO 22°C */}
        <line x1="15" y1={vetoY} x2="40" y2={vetoY} stroke="#85261E" strokeWidth="1.5" strokeDasharray="2.5 2" />
        <text x="64" y={vetoY + 3} textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#85261E">
          MAX 22°
        </text>
        <text x="64" y="48" textAnchor="middle" fontSize="16" fontWeight="900" fill="#172B24">
          {Math.round(t)}°
        </text>
        <text x="64" y="61" textAnchor="middle" fontSize="8" fontWeight="700" fill="#56665D">
          IFSS
        </text>
      </svg>
    </div>
  );
}

function renderRunningWbgtSvg(
  data: Record<string, unknown> | undefined,
  palette: { stroke: string },
) {
  const wbgt = typeof data?.wbgtC === 'number' ? data.wbgtC : 15;
  const hydration = typeof data?.hydrationMlH === 'number' ? data.hydrationMlH : 550;
  const penalty = typeof data?.pacePenaltyPct === 'number' ? data.pacePenaltyPct : 0;

  // Demi-jauge supérieure (180°) : 0°C -> 32°C
  const ratio = Math.max(0.08, Math.min(1, wbgt / 32));
  const r = 31;
  const semiCircum = Math.PI * r;
  const dashOffset = semiCircum * (1 - ratio);

  // Barre hydratation 400 -> 1000 mL/h
  const hydRatio = Math.max(0.15, Math.min(1, (hydration - 300) / 700));

  return (
    <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }} data-instrument="running_wbgt_pace">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <rect x="3" y="3" width="86" height="86" rx="18" fill="rgba(234, 243, 233, 0.38)" stroke="rgba(23, 43, 36, 0.1)" strokeWidth="1" />
        {/* Arc fond 180° */}
        <path
          d="M 15 54 A 31 31 0 0 1 77 54"
          fill="none"
          stroke="rgba(23, 43, 36, 0.1)"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        {/* Arc actif WBGT */}
        <path
          d="M 15 54 A 31 31 0 0 1 77 54"
          fill="none"
          stroke={palette.stroke}
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeDasharray={`${semiCircum} ${semiCircum}`}
          strokeDashoffset={dashOffset}
          className="xp20-dial-arc"
        />
        <text x="46" y="45" textAnchor="middle" fontSize="14" fontWeight="900" fill="#172B24">
          {wbgt.toFixed(0)}°
        </text>
        <text x="46" y="56" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#56665D">
          WBGT {penalty > 0 ? `+${penalty}%` : 'OPT'}
        </text>
        {/* Jauge hydratation mL/h intégrée */}
        <rect x="14" y="67" width="64" height="5" rx="2.5" fill="rgba(44, 76, 94, 0.14)" />
        <rect x="14" y="67" width={Math.round(64 * hydRatio)} height="5" rx="2.5" fill="#2C4C5E" />
        <text x="46" y="82" textAnchor="middle" fontSize="8" fontWeight="800" fill="#2C4C5E">
          {hydration} mL/h
        </text>
      </svg>
    </div>
  );
}

function renderCyclingAeroTireSvg(
  data: Record<string, unknown> | undefined,
  palette: { stroke: string },
) {
  const frontBar = typeof data?.tireFrontBar === 'number' ? data.tireFrontBar : 4.5;
  const rearBar = typeof data?.tireRearBar === 'number' ? data.tireRearBar : 4.9;
  const windAngleDeg = typeof data?.windAngleDeg === 'number' ? data.windAngleDeg : 45;
  const aeroW = typeof data?.aeroPenaltyWatts === 'number' ? data.aeroPenaltyWatts : 0;
  const isSkate = Boolean(data?.isSkate);
  const ebikePct = typeof data?.ebikeRangePct === 'number' ? data.ebikeRangePct : null;

  return (
    <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }} data-instrument="cycling_aero_tire">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <rect x="3" y="3" width="86" height="86" rx="18" fill="rgba(240, 245, 238, 0.6)" stroke="rgba(23, 64, 44, 0.14)" strokeWidth="1" />
        {/* Compas aéro vent relatif (haut) : flèche extérieure + pastille centrale blanche anti-chevauchement */}
        <circle cx="46" cy="34" r="22" fill="#FFFFFF" stroke="rgba(23, 43, 36, 0.12)" strokeWidth="1.2" />
        <circle cx="46" cy="34" r="15" fill="none" stroke="rgba(23, 64, 44, 0.16)" strokeDasharray="2 2.5" strokeWidth="1" />
        <g transform={`rotate(${windAngleDeg} 46 34)`}>
          <line x1="46" y1="12" x2="46" y2="21" stroke={palette.stroke} strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="46,24 42,17 50,17" fill={palette.stroke} />
        </g>
        <circle cx="46" cy="34" r="11.5" fill="#FFFFFF" />
        <text x="46" y="37" textAnchor="middle" fontSize="8.2" fontWeight="900" fill="#172B24">
          {aeroW >= 0 ? `+${aeroW}W` : `${aeroW}W`}
        </text>

        {/* Double manomètre AV / AR ou Autonomie VAE en pied */}
        {ebikePct !== null ? (
          <>
            <rect x="14" y="64" width="64" height="7" rx="3.5" fill="rgba(23, 43, 36, 0.1)" />
            <rect x="14" y="64" width={Math.round((64 * ebikePct) / 100)} height="7" rx="3.5" fill={palette.stroke} />
            <text x="46" y="82" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#172B24">
              Batt. {ebikePct}% · {frontBar.toFixed(1)}b
            </text>
          </>
        ) : isSkate ? (
          <text x="46" y="76" textAnchor="middle" fontSize="8.5" fontWeight="800" fill={palette.stroke}>
            Uréthane 78–84A
          </text>
        ) : (
          <>
            <rect x="10" y="62" width="33" height="20" rx="6" fill="#FFFFFF" stroke="rgba(23, 43, 36, 0.1)" strokeWidth="0.8" />
            <text x="26.5" y="70" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#56665D">AV</text>
            <text x="26.5" y="79" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#17402C">
              {frontBar.toFixed(1)}b
            </text>

            <rect x="49" y="62" width="33" height="20" rx="6" fill="#FFFFFF" stroke="rgba(23, 43, 36, 0.1)" strokeWidth="0.8" />
            <text x="65.5" y="70" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#56665D">AR</text>
            <text x="65.5" y="79" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#17402C">
              {rearBar.toFixed(1)}b
            </text>
          </>
        )}
      </svg>
    </div>
  );
}

function renderHikingAltitudeSvg(data: Record<string, unknown> | undefined) {
  const sunsetHm = typeof data?.sunsetHm === 'string' ? data.sunsetHm : '20:45';
  const waterL = typeof data?.waterLiters === 'number' ? data.waterLiters : 1.5;
  const elevM = typeof data?.elevationM === 'number' ? data.elevationM : 650;
  return (
    <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }} data-instrument="hiking_altitude_daylight">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <rect x="3" y="3" width="86" height="86" rx="18" fill="rgba(234, 243, 233, 0.5)" stroke="rgba(23, 64, 44, 0.14)" strokeWidth="1" />
        {/* Arc solaire jour */}
        <path d="M 14 48 A 32 28 0 0 1 78 48" fill="none" stroke="#8F671E" strokeWidth="1.8" strokeDasharray="3 2.5" opacity="0.7" />
        <circle cx="62" cy="25" r="5" fill="#8F671E" />
        {/* Crête topographique douce */}
        <path d="M 8 66 L 28 46 L 44 54 L 62 39 L 84 66 Z" fill="rgba(23, 64, 44, 0.22)" />
        <text x="46" y="79" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#172B24">
          {elevM}m · {waterL}L
        </text>
        <text x="27" y="27" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#8F671E">
          {sunsetHm}
        </text>
      </svg>
    </div>
  );
}

function renderMountainVerticalSvg(data: Record<string, unknown> | undefined, palette: { stroke: string }) {
  const label = typeof data?.stateLabelFr === 'string' ? data.stateLabelFr : 'Paroi';
  const temp = typeof data?.tempC === 'number' ? Math.round(data.tempC) : 14;
  return (
    <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }} data-instrument="mountain_vertical_rock">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <rect x="3" y="3" width="86" height="86" rx="18" fill="rgba(240, 245, 238, 0.65)" stroke="rgba(23, 43, 36, 0.14)" strokeWidth="1" />
        {/* Paroi verticale + ligne de corde */}
        <path d="M 14 78 L 28 24 L 44 16 L 52 34 L 78 78 Z" fill="rgba(23, 43, 36, 0.14)" />
        <path d="M 44 16 L 44 58" stroke={palette.stroke} strokeWidth="2.4" strokeLinecap="round" strokeDasharray="3 2" />
        <circle cx="44" cy="16" r="4" fill={palette.stroke} />
        <rect x="14" y="59" width="64" height="22" rx="8" fill="#FFFFFF" stroke="rgba(23, 43, 36, 0.1)" strokeWidth="0.8" />
        <text x="46" y="70" textAnchor="middle" fontSize="9.5" fontWeight="900" fill={palette.stroke}>
          {label}
        </text>
        <text x="46" y="79" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#56665D">
          {temp}°C paroi
        </text>
      </svg>
    </div>
  );
}

function renderNauticalWindSailSvg(data: Record<string, unknown> | undefined, palette: { stroke: string }) {
  const windKnots = typeof data?.windKnots === 'number' ? data.windKnots : 12;
  const windDir = typeof data?.windDirDeg === 'number' ? data.windDirDeg : 240;
  const primary = typeof data?.primaryLabelFr === 'string' ? data.primaryLabelFr : `${windKnots} nds`;
  return (
    <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }} data-instrument="nautical_wind_sail">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <rect x="3" y="3" width="86" height="86" rx="18" fill="rgba(221, 231, 238, 0.48)" stroke="rgba(44, 76, 94, 0.16)" strokeWidth="1" />
        <circle cx="46" cy="36" r="22" fill="#FFFFFF" stroke="rgba(44, 76, 94, 0.18)" strokeWidth="1.2" />
        <g transform={`rotate(${windDir} 46 36)`}>
          <line x1="46" y1="14" x2="46" y2="23" stroke={palette.stroke} strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="46,26 42,19 50,19" fill={palette.stroke} />
        </g>
        <circle cx="46" cy="36" r="11.5" fill="#FFFFFF" />
        <text x="46" y="39" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#172B24">
          {windKnots}nd
        </text>
        <rect x="14" y="64" width="64" height="18" rx="9" fill="#2C4C5E" />
        <text x="46" y="76" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#FFFFFF">
          {primary}
        </text>
      </svg>
    </div>
  );
}

function renderWaterThermalDepthSvg(data: Record<string, unknown> | undefined, palette: { stroke: string }) {
  const primary = typeof data?.primaryValueFr === 'string' ? data.primaryValueFr : '16 °C';
  const secondary = typeof data?.secondaryLabelFr === 'string' ? data.secondaryLabelFr : 'Eau';
  return (
    <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }} data-instrument="water_thermal_depth">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <rect x="3" y="3" width="86" height="86" rx="18" fill="rgba(221, 231, 238, 0.55)" stroke="rgba(44, 76, 94, 0.18)" strokeWidth="1" />
        <path d="M 10 48 Q 28 38, 46 48 T 82 48 L 82 82 Q 82 86, 76 86 L 16 86 Q 10 86, 10 82 Z" fill="rgba(44, 76, 94, 0.16)" />
        <path d="M 12 46 Q 28 37, 46 46 T 80 46" fill="none" stroke={palette.stroke} strokeWidth="2.4" strokeLinecap="round" />
        <text x="46" y="32" textAnchor="middle" fontSize="13" fontWeight="900" fill="#172B24">
          {primary}
        </text>
        <text x="46" y="70" textAnchor="middle" fontSize="8.2" fontWeight="800" fill="#2C4C5E">
          {secondary.slice(0, 14)}
        </text>
      </svg>
    </div>
  );
}

function renderOverlandRouteSvg(data: Record<string, unknown> | undefined) {
  const primary = typeof data?.primaryMetricFr === 'string' ? data.primaryMetricFr : 'Route';
  const wind = typeof data?.windKmh === 'number' ? Math.round(data.windKmh) : 12;
  return (
    <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }} data-instrument="overland_route_gauge">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <rect x="3" y="3" width="86" height="86" rx="18" fill="rgba(251, 241, 220, 0.42)" stroke="rgba(143, 103, 30, 0.18)" strokeWidth="1" />
        <path d="M 18 72 C 30 56, 58 58, 46 42 C 36 28, 56 22, 74 18" fill="none" stroke="#17402C" strokeWidth="3" strokeLinecap="round" />
        <circle cx="18" cy="72" r="4" fill="#17402C" />
        <circle cx="74" cy="18" r="4.5" fill="#8F671E" />
        <rect x="16" y="57" width="60" height="22" rx="8" fill="#FFFFFF" stroke="rgba(23, 43, 36, 0.1)" strokeWidth="0.8" />
        <text x="46" y="68" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#172B24">{primary}</text>
        <text x="46" y="77" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#56665D">Vent {wind} km/h</text>
      </svg>
    </div>
  );
}

function renderNatureSkySvg(data: Record<string, unknown> | undefined, palette: { stroke: string }) {
  const primary = typeof data?.primaryLabelFr === 'string' ? data.primaryLabelFr : 'Ciel';
  const clouds = typeof data?.cloudCoverPct === 'number' ? Math.round(data.cloudCoverPct) : 25;
  return (
    <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }} data-instrument="nature_sky_window">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <rect x="3" y="3" width="86" height="86" rx="18" fill="rgba(234, 243, 233, 0.55)" stroke="rgba(23, 64, 44, 0.14)" strokeWidth="1" />
        <circle cx="46" cy="36" r="19" fill="#FFFFFF" stroke={palette.stroke} strokeWidth="2.5" strokeDasharray={`${Math.round((100 - clouds) * 1.15)} 120`} />
        <text x="46" y="40" textAnchor="middle" fontSize="11" fontWeight="900" fill="#172B24">{primary}</text>
        <text x="46" y="76" textAnchor="middle" fontSize="8" fontWeight="800" fill="#3D6038">
          Ciel {100 - clouds}% clair
        </text>
      </svg>
    </div>
  );
}

function renderIndoorMeterSvg(data: Record<string, unknown> | undefined) {
  const unit = typeof data?.unitFr === 'string' ? data.unitFr : 'Salle';
  return (
    <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }} data-instrument="indoor_session_meter">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <rect x="3" y="3" width="86" height="86" rx="18" fill="rgba(240, 245, 238, 0.72)" stroke="rgba(23, 64, 44, 0.14)" strokeWidth="1" />
        {/* 5 barres zones entraînement Z1..Z5 */}
        <rect x="16" y="46" width="9" height="16" rx="3" fill="rgba(23, 64, 44, 0.25)" />
        <rect x="29" y="38" width="9" height="24" rx="3" fill="rgba(23, 64, 44, 0.45)" />
        <rect x="42" y="28" width="9" height="34" rx="3" fill="#226148" />
        <rect x="55" y="20" width="9" height="42" rx="3" fill="#17402C" />
        <rect x="68" y="30" width="9" height="32" rx="3" fill="#8F671E" />
        <text x="46" y="78" textAnchor="middle" fontSize="9" fontWeight="900" fill="#172B24">{unit}</text>
      </svg>
    </div>
  );
}

function renderWellnessCareSvg(data: Record<string, unknown> | undefined) {
  const primary = typeof data?.primaryLabelFr === 'string' ? data.primaryLabelFr : 'Doux';
  const isPrivate = Boolean(data?.isPrivate);
  return (
    <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }} data-instrument="wellness_care_ring">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <rect x="3" y="3" width="86" height="86" rx="18" fill="rgba(234, 243, 233, 0.5)" stroke="rgba(23, 64, 44, 0.14)" strokeWidth="1" />
        <circle cx="46" cy="42" r="24" fill="none" stroke="rgba(34, 97, 72, 0.2)" strokeWidth="6" />
        <circle cx="46" cy="42" r="16" fill="#FFFFFF" stroke="#226148" strokeWidth="2.2" />
        <text x="46" y="45" textAnchor="middle" fontSize="8.8" fontWeight="900" fill="#17402C">
          {primary.slice(0, 9)}
        </text>
        <text x="46" y="80" textAnchor="middle" fontSize="7.8" fontWeight="800" fill="#56665D">
          {isPrivate ? 'Privé santé' : 'Bien-être'}
        </text>
      </svg>
    </div>
  );
}

/**
 * Cadran Visuel Géométrique SVG 60 FPS (Niveau 1 « 1 coup d’œil < 1 s ») :
 * Affiche un véritable instrument physique sur-mesure par famille d'activité :
 * - Neige Backcountry : Rose BERA 8 secteurs + plafond pente Munter
 * - Neige Station/Fond : Profil montagne + ligne Isotherme 0 °C + fartage
 * - Piste 400 m : Ovale stade World Athletics + couloir actif + vecteur vent
 * - Cani-trail : Thermomètre thermique canin IFSS avec ligne VETO 22 °C
 * - Course / Trail / Ultra : Jauge WBGT + barre hydratation mL/h
 * - Vélo / Gravel / VTT / VAE : Compas vent aéro 360° + double manomètre AV/AR (bar)
 * - Surf : Arc d'énergie houle (kJ) + crête d'onde + 5 étoiles MSW
 * - Vanlife : Niveau à bulle 2D circulaire temps réel
 */
export function ActivityVisualDial({
  briefing,
  shortLabelFr,
  vanPitchDeg = -1.8,
  vanRollDeg = 1.2,
  tempC = 15,
  windKmh = 12,
  swellEnergyKj,
  onOpenDetail,
}: ActivityVisualDialProps) {
  const status = briefing.spotConditionBadge.status;
  const palette = DIAL_COLORS[status];
  const isVanLevel = briefing.liveEyePreview.specialMode === 'van_leveler_4w';
  const hasStars = typeof briefing.spotConditionBadge.solidStars === 'number';
  const solidStars = briefing.spotConditionBadge.solidStars ?? 0;
  const fadedStars = briefing.spotConditionBadge.fadedStars ?? 0;

  const instrumentKind: VisualInstrumentKind =
    briefing.instrumentKind ??
    (isVanLevel ? 'van_spirit_bubble' : hasStars && typeof swellEnergyKj === 'number' ? 'surf_swell_wave' : 'generic_radial');

  let arcProgress = status === 'optimal_green' ? 0.84 : status === 'caution_amber' ? 0.56 : 0.28;
  if (hasStars && typeof swellEnergyKj === 'number') {
    arcProgress = Math.max(0.14, Math.min(1, swellEnergyKj / 450));
  }

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const arcSpan = circumference * (250 / 360);
  const dashOffset = arcSpan * (1 - arcProgress);

  const bubbleX = 44 + Math.max(-18, Math.min(18, vanRollDeg * 4.2));
  const bubbleY = 44 + Math.max(-18, Math.min(18, vanPitchDeg * 4.2));
  const vanFlat = Math.abs(vanPitchDeg) <= 1.2 && Math.abs(vanRollDeg) <= 1.2;

  const firstTwoMetrics = briefing.liveEyePreview.metrics.slice(0, 2);

  const renderInstrument = () => {
    switch (instrumentKind) {
      case 'snow_bera_rose':
        return renderBeraRoseSvg(briefing.instrumentData, palette);
      case 'snow_isotherm_glide':
        return renderSnowIsothermSvg(briefing.instrumentData);
      case 'running_track_oval':
        return renderTrackOvalSvg(briefing.instrumentData);
      case 'running_canine_heat':
        return renderCanineHeatSvg(briefing.instrumentData, palette);
      case 'running_wbgt_pace':
        return renderRunningWbgtSvg(briefing.instrumentData, palette);
      case 'cycling_aero_tire':
        return renderCyclingAeroTireSvg(briefing.instrumentData, palette);
      case 'hiking_altitude_daylight':
        return renderHikingAltitudeSvg(briefing.instrumentData);
      case 'mountain_vertical_rock':
        return renderMountainVerticalSvg(briefing.instrumentData, palette);
      case 'nautical_wind_sail':
        return renderNauticalWindSailSvg(briefing.instrumentData, palette);
      case 'water_thermal_depth':
        return renderWaterThermalDepthSvg(briefing.instrumentData, palette);
      case 'overland_route_gauge':
        return renderOverlandRouteSvg(briefing.instrumentData);
      case 'nature_sky_window':
        return renderNatureSkySvg(briefing.instrumentData, palette);
      case 'indoor_session_meter':
        return renderIndoorMeterSvg(briefing.instrumentData);
      case 'wellness_care_ring':
        return renderWellnessCareSvg(briefing.instrumentData);
      default:
        return (
          <div style={{ position: 'relative', width: 84, height: 84, flexShrink: 0 }} data-instrument={instrumentKind}>
            <svg width="84" height="84" viewBox="0 0 88 88" aria-hidden="true">
              {isVanLevel ? (
                <>
                  <circle cx="44" cy="44" r="35" fill="rgba(240, 245, 238, 0.85)" stroke="rgba(23, 43, 36, 0.14)" strokeWidth="1.2" />
                  <circle cx="44" cy="44" r="14" fill="none" stroke="rgba(23, 64, 44, 0.24)" strokeDasharray="3 3" strokeWidth="1" />
                  <line x1="14" y1="44" x2="74" y2="44" stroke="rgba(23, 43, 36, 0.12)" strokeWidth="1" />
                  <line x1="44" y1="14" x2="44" y2="74" stroke="rgba(23, 43, 36, 0.12)" strokeWidth="1" />
                  <circle
                    cx={bubbleX}
                    cy={bubbleY}
                    r="8"
                    fill={vanFlat ? '#226148' : '#8F671E'}
                    style={{ transition: 'cx 220ms ease, cy 220ms ease, fill 220ms ease' }}
                  />
                </>
              ) : (
                <>
                  <circle
                    cx="44"
                    cy="44"
                    r={radius}
                    fill="none"
                    stroke="rgba(23, 43, 36, 0.09)"
                    strokeWidth="6.5"
                    strokeDasharray={`${arcSpan} ${circumference}`}
                    strokeLinecap="round"
                    transform="rotate(145 44 44)"
                  />
                  <circle
                    cx="44"
                    cy="44"
                    r={radius}
                    fill="none"
                    stroke={palette.stroke}
                    strokeWidth="6.5"
                    strokeDasharray={`${arcSpan} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                    transform="rotate(145 44 44)"
                    className="xp20-dial-arc"
                  />
                  {hasStars && typeof swellEnergyKj === 'number' ? (
                    <path
                      d="M 24 49 Q 33 38, 44 46 T 64 44"
                      fill="none"
                      stroke={palette.stroke}
                      strokeWidth="2"
                      strokeLinecap="round"
                      opacity="0.55"
                    />
                  ) : null}
                </>
              )}
            </svg>
            {!isVanLevel ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }}
              >
                <span
                  style={{
                    fontSize: 16,
                    fontWeight: 800,
                    color: '#172B24',
                    lineHeight: 1.05,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {typeof swellEnergyKj === 'number'
                    ? `${swellEnergyKj}`
                    : `${Math.round(tempC)}°`}
                </span>
                <span
                  style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    color: '#56665D',
                    marginTop: 1,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {typeof swellEnergyKj === 'number' ? 'kJ' : `${Math.round(windKmh)} km/h`}
                </span>
              </div>
            ) : null}
          </div>
        );
    }
  };

  return (
    <button
      type="button"
      onClick={onOpenDetail}
      data-testid="xp20-visual-condition-dial"
      data-instrument-kind={instrumentKind}
      aria-label={`Ouvrir les conditions détaillées ${shortLabelFr} : ${briefing.spotConditionBadge.labelFr}`}
      className="xp20-tile-interactive xp20-card-press"
      style={{
        width: '100%',
        padding: '12px 14px',
        borderRadius: 16,
        background: 'rgba(255, 255, 255, 0.92)',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
      }}
    >
      {renderInstrument()}

      {/* Synthèse Visuelle Compacte (< 1 s) */}
      <div style={{ minWidth: 0, flex: '1 1 auto', textAlign: 'left' }}>
        <div className="flex items-center gap-1.5">
          {hasStars ? (
            <span className="inline-flex items-center gap-0.5" aria-label={`${solidStars} étoiles sur 5`}>
              {Array.from({ length: solidStars }).map((_, i) => (
                <Star key={`s-${i}`} size={13} fill="#8F671E" color="#8F671E" />
              ))}
              {Array.from({ length: fadedStars }).map((_, i) => (
                <Star key={`f-${i}`} size={13} fill="rgba(143, 103, 30, 0.22)" color="rgba(143, 103, 30, 0.36)" />
              ))}
            </span>
          ) : null}
          {briefing.spotConditionBadge.numericBadge ? (
            <span
              style={{
                padding: '2px 7px',
                borderRadius: 999,
                background: palette.pillBg,
                color: palette.pillText,
                fontSize: 10.5,
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {briefing.spotConditionBadge.numericBadge}
            </span>
          ) : null}
        </div>

        <strong
          style={{
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            marginTop: 4,
            fontSize: 13.5,
            fontWeight: 800,
            color: '#172B24',
            lineHeight: 1.22,
          }}
        >
          {briefing.spotConditionBadge.labelFr}
        </strong>

        {/* 2 micro-chiffres tabulaires propres au sport */}
        {firstTwoMetrics.length > 0 ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            {firstTwoMetrics.map((m) => (
              <span
                key={m.label}
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: '#56665D',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <span style={{ color: '#172B24', fontWeight: 700 }}>{m.value}</span> {m.label}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      <ChevronRight
        size={17}
        color="#56665D"
        className="xp20-chevron-nudge shrink-0"
        aria-hidden="true"
      />
    </button>
  );
}
