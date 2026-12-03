'use client';

import React, { useState } from 'react';
import { Camera, Check, Compass, Eye, Star, Sunset, Waves } from 'lucide-react';
import {
  computeAstroNpfAndDarkSky,
  computeScubaNitroxAndNoFly,
  computeTrackLaneDistanceM,
  computeVanFourWheelLeveling,
  type PolymorphicActivityBriefing,
} from '@/lib/activity-intelligence';
import { ExplorerNestedSubDrawer } from '../../primitives/ExplorerNestedSubDrawer';

export interface ConditionsLiveSubDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  briefing: PolymorphicActivityBriefing;
  sunsetHm?: string | null;
  vanPitchDeg: number;
  vanRollDeg: number;
  onChangeVanAngles: (pitchDeg: number, rollDeg: number) => void;
  trackLane: number;
  onChangeTrackLane: (lane: number) => void;
  selectedPulseTags: string[];
  onTogglePulseTag: (tag: string) => void;
}

/**
 * Sous-Drawer 1 : Conditions Temps Réel, Outils Physiques Spécialisés, Webcams 0 € & Pouls Terrain.
 */
export function ConditionsLiveSubDrawer({
  open,
  onOpenChange,
  briefing,
  sunsetHm = null,
  vanPitchDeg,
  vanRollDeg,
  onChangeVanAngles,
  trackLane,
  onChangeTrackLane,
  selectedPulseTags,
  onTogglePulseTag,
}: ConditionsLiveSubDrawerProps) {
  const [scotopicRed, setScotopicRed] = useState(false);
  const [focalMm, setFocalMm] = useState(20);
  const [apertureF, setApertureF] = useState(1.8);
  const [nitroxPct, setNitroxPct] = useState(32);
  const [imuHint, setImuHint] = useState<string | null>(null);

  const vanLevel = computeVanFourWheelLeveling({ pitchDeg: vanPitchDeg, rollDeg: vanRollDeg });
  const astroCalc = computeAstroNpfAndDarkSky({ focalLengthMm: focalMm, apertureF });
  const scubaCalc = computeScubaNitroxAndNoFly({ fo2Fraction: nitroxPct / 100 });

  const hasStars = typeof briefing.spotConditionBadge.solidStars === 'number';
  const solidStars = briefing.spotConditionBadge.solidStars ?? 0;
  const fadedStars = briefing.spotConditionBadge.fadedStars ?? 0;

  const handleReadPhoneInclinometer = () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setImuHint('Capteur inclinomètre indisponible sur cet appareil — utilise les curseurs.');
      return;
    }
    const listener = (e: DeviceOrientationEvent) => {
      if (typeof e.beta === 'number' && typeof e.gamma === 'number') {
        const clampedPitch = Math.max(-5, Math.min(5, Math.round(e.beta * 2) / 2));
        const clampedRoll = Math.max(-5, Math.min(5, Math.round(e.gamma * 2) / 2));
        onChangeVanAngles(clampedPitch, clampedRoll);
        setImuHint(`Mesuré : tangage ${clampedPitch}° · roulis ${clampedRoll}°`);
      } else {
        setImuHint('Pose le téléphone à plat sur le plan de travail et ajuste si besoin.');
      }
      window.removeEventListener('deviceorientation', listener);
    };
    window.addEventListener('deviceorientation', listener, { once: true });
  };

  return (
    <ExplorerNestedSubDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={briefing.liveEyePreview.titleFr}
      subtitle={briefing.liveEyePreview.subtitleFr}
      contrast={scotopicRed ? 'night-red' : 'standard'}
    >
      <div className="flex flex-col gap-4 pb-2">
        {/* Étoiles Surf + éphéméride */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2">
            {hasStars ? (
              <span className="inline-flex items-center gap-1" aria-label={`${solidStars} étoiles sur 5`}>
                {Array.from({ length: 5 }).map((_, idx) => {
                  const solid = idx < solidStars;
                  const faded = !solid && idx < solidStars + fadedStars;
                  return (
                    <Star
                      key={idx}
                      size={15}
                      fill={solid ? '#17402C' : faded ? 'rgba(23, 64, 44, 0.25)' : 'none'}
                      color={solid ? '#17402C' : 'rgba(23, 64, 44, 0.32)'}
                      aria-hidden="true"
                    />
                  );
                })}
              </span>
            ) : null}
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                background: '#EAF3E9',
                color: '#17402C',
                fontSize: 12,
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {briefing.spotConditionBadge.labelFr}
            </span>
          </div>

          {sunsetHm ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 10px',
                borderRadius: 999,
                background: '#FBF1DC',
                color: '#8F671E',
                fontSize: 12,
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <Sunset size={13} aria-hidden="true" />
              Coucher {sunsetHm}
            </span>
          ) : null}
        </div>

        {/* Grille 2×2 des mesures temps réel (élévation unique) */}
        <div className="grid grid-cols-2 gap-2.5">
          {briefing.liveEyePreview.metrics.map((m) => (
            <div
              key={m.label}
              style={{
                padding: '11px 12px',
                borderRadius: 14,
                background: '#FFFFFF',
                boxShadow: 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.1), 0 4px 12px rgba(16, 32, 25, 0.035)',
              }}
            >
              <span style={{ display: 'block', fontSize: 11.5, fontWeight: 500, color: '#56665D' }}>
                {m.label}
              </span>
              <strong
                style={{
                  display: 'block',
                  marginTop: 2,
                  fontSize: 16,
                  fontWeight: 800,
                  color: '#172B24',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {m.value}
              </strong>
            </div>
          ))}
        </div>

        {/* Accès direct Webcams publiques OSM (0 €) */}
        {briefing.liveEyePreview.publicWebcamLabelFr ? (
          briefing.liveEyePreview.publicWebcamUrl ? (
            <a
              href={briefing.liveEyePreview.publicWebcamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="xp20-tactile"
              style={{
                minHeight: 44,
                padding: '0 14px',
                borderRadius: 14,
                background: '#DDE7EE',
                color: '#2C4C5E',
                fontSize: 13,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                textDecoration: 'none',
              }}
            >
              <span className="inline-flex items-center gap-2">
                <Camera size={15} aria-hidden="true" />
                <span>{briefing.liveEyePreview.publicWebcamLabelFr}</span>
              </span>
              <span>Voir live</span>
            </a>
          ) : (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 14,
                background: '#DDE7EE',
                color: '#2C4C5E',
                fontSize: 12.5,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Waves size={15} aria-hidden="true" />
              <span>{briefing.liveEyePreview.publicWebcamLabelFr}</span>
            </div>
          )
        ) : null}

        {/* Outil interactif 1 : Nivellement 4-roues Vanlife + Inclinomètre */}
        {briefing.liveEyePreview.specialMode === 'van_leveler_4w' ? (
          <div
            data-testid="xp20-van-leveler-widget"
            style={{
              padding: '12px 13px',
              borderRadius: 16,
              background: '#FFFFFF',
              boxShadow: 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.12)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <strong style={{ fontSize: 13.5, fontWeight: 700, color: '#172B24' }}>
                Calculateur de cales 4-roues
              </strong>
              <button
                type="button"
                onClick={handleReadPhoneInclinometer}
                style={{
                  height: 30,
                  padding: '0 10px',
                  borderRadius: 999,
                  border: 0,
                  background: '#EAF3E9',
                  color: '#17402C',
                  fontSize: 11.5,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  cursor: 'pointer',
                }}
              >
                <Compass size={12} aria-hidden="true" />
                Mesurer inclinaison
              </button>
            </div>

            {imuHint ? (
              <span style={{ fontSize: 11.5, color: '#56665D' }}>{imuHint}</span>
            ) : null}

            <div className="flex items-center justify-between gap-3">
              <label htmlFor="xp20-sub-van-pitch" style={{ fontSize: 12.5, fontWeight: 600, color: '#172B24' }}>
                Tangage AV/AR ({vanPitchDeg.toFixed(1)}°)
              </label>
              <input
                id="xp20-sub-van-pitch"
                type="range"
                min={-5}
                max={5}
                step={0.5}
                value={vanPitchDeg}
                onChange={(e) => onChangeVanAngles(Number(e.target.value), vanRollDeg)}
                style={{ accentColor: '#17402C', width: 140 }}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <label htmlFor="xp20-sub-van-roll" style={{ fontSize: 12.5, fontWeight: 600, color: '#172B24' }}>
                Roulis G/D ({vanRollDeg.toFixed(1)}°)
              </label>
              <input
                id="xp20-sub-van-roll"
                type="range"
                min={-5}
                max={5}
                step={0.5}
                value={vanRollDeg}
                onChange={(e) => onChangeVanAngles(vanPitchDeg, Number(e.target.value))}
                style={{ accentColor: '#17402C', width: 140 }}
              />
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-1 text-center">
              {[
                { wheel: 'AVG', cm: vanLevel.frontLeftCm },
                { wheel: 'AVD', cm: vanLevel.frontRightCm },
                { wheel: 'ARG', cm: vanLevel.rearLeftCm },
                { wheel: 'ARD', cm: vanLevel.rearRightCm },
              ].map((w) => (
                <div
                  key={w.wheel}
                  style={{
                    padding: '6px 4px',
                    borderRadius: 10,
                    background: w.cm > 0 ? '#FBF1DC' : '#EAF3E9',
                    color: w.cm > 0 ? '#8F671E' : '#3D6038',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  <div style={{ fontSize: 10.5, fontWeight: 700 }}>{w.wheel}</div>
                  <div style={{ fontSize: 13, fontWeight: 800 }}>+{w.cm} cm</div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Outil interactif 2 : Couloirs Stade 400 m World Athletics */}
        {briefing.liveEyePreview.specialMode === 'track_lane_400m' ? (
          <div
            style={{
              padding: '12px 13px',
              borderRadius: 16,
              background: '#FFFFFF',
              boxShadow: 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.12)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <strong style={{ fontSize: 13.5, fontWeight: 700, color: '#172B24' }}>
              Couloir officiel World Athletics ({computeTrackLaneDistanceM(trackLane)} m / tour)
            </strong>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
                const active = trackLane === n;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onChangeTrackLane(n)}
                    style={{
                      height: 34,
                      padding: '0 11px',
                      borderRadius: 999,
                      border: 0,
                      background: active ? '#17402C' : '#F0F5EE',
                      color: active ? '#FFFFFF' : '#172B24',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    C{n} · {computeTrackLaneDistanceM(n)}m
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Outil interactif 3 : Règle NPF Astrophoto & Vision Rouge */}
        {briefing.liveEyePreview.specialMode === 'astro_scotopic_red' ? (
          <div
            style={{
              padding: '12px 13px',
              borderRadius: 16,
              background: '#FFFFFF',
              boxShadow: 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.12)',
              display: 'flex',
              flexDirection: 'column',
              gap: 9,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <strong style={{ fontSize: 13.5, fontWeight: 700, color: '#172B24' }}>
                Pose NPF sans filé : {astroCalc.maxShutterSeconds} s max
              </strong>
              <button
                type="button"
                onClick={() => setScotopicRed((v) => !v)}
                style={{
                  height: 32,
                  padding: '0 11px',
                  borderRadius: 999,
                  border: 0,
                  background: scotopicRed ? '#85261E' : '#F5DDD9',
                  color: scotopicRed ? '#FFFFFF' : '#85261E',
                  fontSize: 11.5,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  cursor: 'pointer',
                }}
              >
                <Eye size={13} aria-hidden="true" />
                {scotopicRed ? 'Vision normale' : 'Mode rouge nocturne'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[14, 20, 24, 35, 50].map((mm) => (
                <button
                  key={mm}
                  type="button"
                  onClick={() => setFocalMm(mm)}
                  style={{
                    height: 30,
                    padding: '0 10px',
                    borderRadius: 999,
                    border: 0,
                    background: focalMm === mm ? '#17402C' : '#F0F5EE',
                    color: focalMm === mm ? '#FFFFFF' : '#172B24',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {mm} mm
                </button>
              ))}
              {[1.4, 1.8, 2.8, 4].map((ap) => (
                <button
                  key={ap}
                  type="button"
                  onClick={() => setApertureF(ap)}
                  style={{
                    height: 30,
                    padding: '0 10px',
                    borderRadius: 999,
                    border: 0,
                    background: apertureF === ap ? '#226148' : '#F0F5EE',
                    color: apertureF === ap ? '#FFFFFF' : '#172B24',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  f/{ap}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Outil interactif 4 : Calculateur Nitrox MOD Plongée */}
        {briefing.liveEyePreview.specialMode === 'nitrox_mod' ? (
          <div
            style={{
              padding: '12px 13px',
              borderRadius: 16,
              background: '#FFFFFF',
              boxShadow: 'inset 0 0 0 0.5px rgba(23, 43, 36, 0.12)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div className="flex items-center justify-between">
              <label htmlFor="xp20-nitrox-range" style={{ fontSize: 13, fontWeight: 700, color: '#172B24' }}>
                Mélange EAN{nitroxPct} ({nitroxPct} % O₂)
              </label>
              <strong style={{ fontSize: 14, fontWeight: 800, color: '#17402C', fontVariantNumeric: 'tabular-nums' }}>
                MOD {scubaCalc.modMeters} m
              </strong>
            </div>
            <input
              id="xp20-nitrox-range"
              type="range"
              min={21}
              max={40}
              step={1}
              value={nitroxPct}
              onChange={(e) => setNitroxPct(Number(e.target.value))}
              style={{ accentColor: '#17402C', width: '100%' }}
            />
          </div>
        ) : null}

        {/* Pouls terrain collaboratif en 1 tap */}
        <div className="flex flex-col gap-2">
          <strong style={{ fontSize: 13, fontWeight: 700, color: '#172B24' }}>
            Signaler l’état réel du spot en 1 tap
          </strong>
          <div className="flex flex-wrap gap-2">
            {briefing.communitySpotPulse.map((tag) => {
              const active = selectedPulseTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onTogglePulseTag(tag)}
                  className="xp20-tactile"
                  style={{
                    minHeight: 36,
                    padding: '0 12px',
                    borderRadius: 999,
                    border: 0,
                    background: active ? '#17402C' : '#F0F5EE',
                    color: active ? '#FFFFFF' : '#172B24',
                    fontSize: 12.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    cursor: 'pointer',
                  }}
                >
                  {active ? <Check size={13} aria-hidden="true" /> : null}
                  <span>{tag}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </ExplorerNestedSubDrawer>
  );
}
