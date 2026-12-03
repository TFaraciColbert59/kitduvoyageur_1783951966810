'use client';

import React from 'react';
import { ChevronRight, Star } from 'lucide-react';
import type { PolymorphicActivityBriefing, SafetySignalStatus } from '@/lib/activity-intelligence';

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

/**
 * Cadran Visuel Géométrique SVG 60 FPS (Niveau 1 « 1 coup d’œil < 1 s ») :
 * Remplace les pavés de texte par une jauge physique interactive adaptée à l'activité :
 * - Surf / Bodyboard : Arc d'énergie houle (kJ) + crête d'onde vectorielle + 5 étoiles MSW
 * - Vanlife : Niveau à bulle 2D circulaire temps réel (tangage / roulis)
 * - Canin / Montagne / Astro / Autres : Arc radial d'aptitude terrain + métrique maîtresse tabulaire
 *
 * Un tap ouvre le Sous-Drawer complet Conditions, Météo, Caméras & Outils Métier.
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

  // Calcul du ratio d'arc 0..1 selon l'activité
  let arcProgress = status === 'optimal_green' ? 0.84 : status === 'caution_amber' ? 0.56 : 0.28;
  if (hasStars && typeof swellEnergyKj === 'number') {
    arcProgress = Math.max(0.14, Math.min(1, swellEnergyKj / 450));
  } else if (briefing.slugId === 'cani_trail_run' || briefing.slugId === 'cani_rando') {
    arcProgress = Math.max(0.12, Math.min(1, 1 - Math.max(0, tempC - 4) / 22));
  }

  // Géométrie de l'arc ouvert à 250° (rayon 34, centre 44,44)
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const arcSpan = circumference * (250 / 360);
  const dashOffset = arcSpan * (1 - arcProgress);

  // Bulle 2D pour Vanlife (bornée dans un rayon de 20 px)
  const bubbleX = 44 + Math.max(-18, Math.min(18, vanRollDeg * 4.2));
  const bubbleY = 44 + Math.max(-18, Math.min(18, vanPitchDeg * 4.2));
  const vanFlat = Math.abs(vanPitchDeg) <= 1.2 && Math.abs(vanRollDeg) <= 1.2;

  const firstTwoMetrics = briefing.liveEyePreview.metrics.slice(0, 2);

  return (
    <button
      type="button"
      onClick={onOpenDetail}
      data-testid="xp20-visual-condition-dial"
      aria-label={`Ouvrir les conditions détaillées ${shortLabelFr} : ${briefing.spotConditionBadge.labelFr}`}
      className="xp20-tile-interactive xp20-card-press"
      style={{
        width: '100%',
        padding: '12px 14px',
        borderRadius: 16,
        background: 'rgba(255, 255, 255, 0.9)',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
      }}
    >
      {/* Instrument SVG Géométrique Pur (88×88) */}
      <div style={{ position: 'relative', width: 84, height: 84, flexShrink: 0 }}>
        <svg width="84" height="84" viewBox="0 0 88 88" aria-hidden="true">
          {isVanLevel ? (
            <>
              <circle
                cx="44"
                cy="44"
                r="35"
                fill="rgba(240, 245, 238, 0.85)"
                stroke="rgba(23, 43, 36, 0.14)"
                strokeWidth="1.2"
              />
              <circle
                cx="44"
                cy="44"
                r="14"
                fill="none"
                stroke="rgba(23, 64, 44, 0.24)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <line x1="14" y1="44" x2="74" y2="44" stroke="rgba(23, 43, 36, 0.12)" strokeWidth="1" />
              <line x1="44" y1="14" x2="44" y2="74" stroke="rgba(23, 43, 36, 0.12)" strokeWidth="1" />
              <circle
                cx={bubbleX}
                cy={bubbleY}
                r="8"
                fill={vanFlat ? '#226148' : '#8F671E'}
                style={{ transition: 'cx 220ms ease, cy 220ms ease, fill 220ms ease' }}
              />
              <circle cx={bubbleX - 2.2} cy={bubbleY - 2.2} r="2.2" fill="rgba(255,255,255,0.75)" />
            </>
          ) : (
            <>
              {/* Piste de fond 250° */}
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="rgba(23, 43, 36, 0.09)"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeDasharray={`${arcSpan} ${circumference}`}
                transform="rotate(145 44 44)"
              />
              {/* Arc actif animé */}
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke={palette.stroke}
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeDasharray={`${arcSpan} ${circumference}`}
                strokeDashoffset={dashOffset}
                transform="rotate(145 44 44)"
                className="xp20-dial-arc"
              />
              {/* Courbe d'onde subtile au centre pour les sports de vague */}
              {hasStars ? (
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
            <strong
              style={{
                fontSize: 15,
                fontWeight: 800,
                color: '#172B24',
                lineHeight: 1.05,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {hasStars && typeof swellEnergyKj === 'number'
                ? `${swellEnergyKj}`
                : `${Math.round(tempC)}°`}
            </strong>
            <span
              style={{
                marginTop: 2,
                fontSize: 10,
                fontWeight: 700,
                color: '#56665D',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {hasStars ? 'kJ' : `${Math.round(windKmh)} km/h`}
            </span>
          </div>
        ) : null}
      </div>

      {/* Lecture Synthétique Visuelle (Zéro paragraphe, chiffres tabulaires purs) */}
      <div style={{ minWidth: 0, flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {hasStars ? (
            <span
              aria-label={`${solidStars} étoiles pleines sur 5`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}
            >
              {Array.from({ length: 5 }).map((_, i) => {
                const solid = i < solidStars;
                const faded = !solid && i < solidStars + fadedStars;
                return (
                  <Star
                    key={i}
                    size={13}
                    fill={solid ? '#17402C' : faded ? 'rgba(23, 64, 44, 0.22)' : 'none'}
                    color={solid ? '#17402C' : 'rgba(23, 64, 44, 0.3)'}
                    aria-hidden="true"
                  />
                );
              })}
            </span>
          ) : null}
          <span
            style={{
              padding: '3px 9px',
              borderRadius: 999,
              background: palette.pillBg,
              color: palette.pillText,
              fontSize: 11.5,
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {briefing.spotConditionBadge.labelFr}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          {firstTwoMetrics.map((m) => (
            <div key={m.label} style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 11, fontWeight: 500, color: '#56665D' }}>
                {m.label}
              </span>
              <strong
                style={{
                  display: 'block',
                  fontSize: 13.5,
                  fontWeight: 700,
                  color: '#172B24',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {m.value}
              </strong>
            </div>
          ))}
        </div>
      </div>

      <ChevronRight
        size={17}
        color="#56665D"
        className="xp20-chevron-nudge"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      />
    </button>
  );
}
