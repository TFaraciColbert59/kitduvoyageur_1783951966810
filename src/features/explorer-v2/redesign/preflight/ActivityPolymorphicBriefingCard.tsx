'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Backpack,
  Camera,
  Check,
  Eye,
  ShieldAlert,
  Sparkles,
  Star,
  Waves,
} from 'lucide-react';
import {
  computeTrackLaneDistanceM,
  computeVanFourWheelLeveling,
  resolvePolymorphicActivitySlots,
  type ActivityEnvironmentSnapshot,
  type SafetySignalStatus,
} from '@/lib/activity-intelligence';

export interface ActivityPolymorphicBriefingCardProps {
  slugId: string;
  centerCoords?: [number, number] | null; // [lng, lat]
  initialSnapshot?: ActivityEnvironmentSnapshot;
}

const STATUS_PALETTE: Record<
  SafetySignalStatus,
  { text: string; bg: string; border: string }
> = {
  optimal_green: {
    text: '#3D6038',
    bg: 'rgba(61, 96, 56, 0.12)',
    border: 'rgba(61, 96, 56, 0.24)',
  },
  caution_amber: {
    text: '#8F671E',
    bg: 'rgba(143, 103, 30, 0.13)',
    border: 'rgba(143, 103, 30, 0.28)',
  },
  veto_red: {
    text: '#85261E',
    bg: 'rgba(133, 38, 30, 0.12)',
    border: 'rgba(133, 38, 30, 0.28)',
  },
};

/**
 * Bloc canonique polymorphe Liquid Glass (Pure Palette Verte LKDV, 100 % Mode Clair) :
 * réutilise la même carte de préparation Explorer tout en adaptant ses 7 slots métier
 * aux 88 activités (Étoiles Surf MSW pleines/grisées + kJ + Webcams, IFSS Chien < 22 °C,
 * Niveau 4-roues Vanlife, Couloirs 400 m Piste, Vision Rouge Astro, Grès -75 %, etc.).
 */
export function ActivityPolymorphicBriefingCard({
  slugId,
  centerCoords = null,
  initialSnapshot,
}: ActivityPolymorphicBriefingCardProps) {
  const [liveSnapshot, setLiveSnapshot] = useState<ActivityEnvironmentSnapshot | null>(
    initialSnapshot ?? null,
  );
  const [selectedPulseTags, setSelectedPulseTags] = useState<string[]>([]);
  const [vanPitchDeg, setVanPitchDeg] = useState<number>(-1.8);
  const [vanRollDeg, setVanRollDeg] = useState<number>(1.2);
  const [trackLane, setTrackLane] = useState<number>(1);
  const [scotopicPreview, setScotopicPreview] = useState<boolean>(false);

  useEffect(() => {
    setSelectedPulseTags([]);
    setScotopicPreview(false);
  }, [slugId]);

  useEffect(() => {
    if (initialSnapshot) {
      setLiveSnapshot(initialSnapshot);
      return;
    }
    if (!centerCoords || !Number.isFinite(centerCoords[0]) || !Number.isFinite(centerCoords[1])) {
      setLiveSnapshot(null);
      return;
    }
    let cancelled = false;
    const [lng, lat] = centerCoords;
    const url = `/api/explorer/v2/activity-conditions?slug=${encodeURIComponent(slugId)}&lat=${lat.toFixed(4)}&lng=${lng.toFixed(4)}`;

    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { snapshot?: ActivityEnvironmentSnapshot } | null) => {
        if (!cancelled && data?.snapshot) {
          setLiveSnapshot(data.snapshot);
        }
      })
      .catch(() => {
        // Fallback déterministe hors-ligne instantané
      });

    return () => {
      cancelled = true;
    };
  }, [slugId, centerCoords, initialSnapshot]);

  const mergedEnv = useMemo<ActivityEnvironmentSnapshot>(
    () => ({
      ...(liveSnapshot ?? {}),
      vanPitchDeg,
      vanRollDeg,
      trackLane,
    }),
    [liveSnapshot, vanPitchDeg, vanRollDeg, trackLane],
  );

  const briefing = useMemo(
    () => resolvePolymorphicActivitySlots(slugId, mergedEnv),
    [slugId, mergedEnv],
  );

  const vanLevel = useMemo(
    () => computeVanFourWheelLeveling({ pitchDeg: vanPitchDeg, rollDeg: vanRollDeg }),
    [vanPitchDeg, vanRollDeg],
  );

  const badgeColors = STATUS_PALETTE[briefing.spotConditionBadge.status];
  const safetyColors = STATUS_PALETTE[briefing.safetyRedFlagBanner.status];
  const hasStars = typeof briefing.spotConditionBadge.solidStars === 'number';
  const solidStars = briefing.spotConditionBadge.solidStars ?? 0;
  const fadedStars = briefing.spotConditionBadge.fadedStars ?? 0;

  const togglePulseTag = (tag: string) => {
    setSelectedPulseTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  return (
    <section
      data-testid="xp20-polymorphic-briefing-card"
      aria-label={`Briefing spécialisé ${briefing.labelFr}`}
      style={{
        borderRadius: 20,
        padding: '12px 13px',
        background: scotopicPreview
          ? 'linear-gradient(180deg, rgba(251, 243, 241, 0.96), rgba(247, 235, 232, 0.92))'
          : 'linear-gradient(180deg, rgba(255, 255, 255, 0.94), rgba(244, 248, 243, 0.89))',
        border: scotopicPreview
          ? '0.5px solid rgba(133, 38, 30, 0.28)'
          : '0.5px solid rgba(23, 64, 44, 0.14)',
        boxShadow:
          'inset 0 1px 0 rgba(255, 255, 255, 0.96), 0 6px 18px rgba(16, 32, 25, 0.05)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      {/* 1. En-tête : Archétype Physique + SpotConditionBadge (Étoiles Surf ou Indice Métier) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 6,
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 11,
            fontWeight: 700,
            color: '#226148',
            background: 'rgba(34, 97, 72, 0.09)',
            padding: '4px 9px',
            borderRadius: 999,
          }}
        >
          <Sparkles size={11} aria-hidden="true" />
          <span>{briefing.captureArchetypeLabelFr}</span>
        </span>

        <div
          data-testid="xp20-spot-condition-badge"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 999,
            background: badgeColors.bg,
            border: `0.5px solid ${badgeColors.border}`,
            color: badgeColors.text,
            fontSize: 11.5,
            fontWeight: 800,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {hasStars ? (
            <span
              aria-label={`${solidStars} étoiles pleines et ${fadedStars} grisées par le vent`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 1.5 }}
            >
              {Array.from({ length: 5 }).map((_, idx) => {
                const isSolid = idx < solidStars;
                const isFaded = !isSolid && idx < solidStars + fadedStars;
                return (
                  <Star
                    key={idx}
                    size={12}
                    fill={isSolid ? '#17402C' : isFaded ? 'rgba(23, 64, 44, 0.25)' : 'none'}
                    color={isSolid ? '#17402C' : 'rgba(23, 64, 44, 0.3)'}
                    aria-hidden="true"
                  />
                );
              })}
            </span>
          ) : null}
          <span>{briefing.spotConditionBadge.labelFr}</span>
        </div>
      </div>

      {/* 2. LiveEyePreview : Grille 2x2 des données uniques du sport + Webcams 0 € */}
      <div
        style={{
          borderRadius: 15,
          padding: '9px 10px',
          background: 'rgba(255, 255, 255, 0.82)',
          border: '0.5px solid rgba(23, 64, 44, 0.1)',
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ minWidth: 0 }}>
            <strong style={{ display: 'block', fontSize: 12.5, fontWeight: 800, color: '#172B24' }}>
              {briefing.liveEyePreview.titleFr}
            </strong>
            <span style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#56665D' }}>
              {briefing.liveEyePreview.subtitleFr}
            </span>
          </div>
          {briefing.spotConditionBadge.numericBadge ? (
            <span
              style={{
                flexShrink: 0,
                padding: '3px 8px',
                borderRadius: 999,
                background: 'rgba(23, 64, 44, 0.07)',
                color: '#17402C',
                fontSize: 10.5,
                fontWeight: 800,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {briefing.spotConditionBadge.numericBadge}
            </span>
          ) : null}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 6,
          }}
        >
          {briefing.liveEyePreview.metrics.map((m) => (
            <div
              key={m.label}
              style={{
                padding: '6px 8px',
                borderRadius: 11,
                background: 'rgba(251, 250, 246, 0.92)',
                border: '0.5px solid rgba(23, 64, 44, 0.08)',
              }}
            >
              <span style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#56665D' }}>
                {m.label}
              </span>
              <strong
                style={{
                  display: 'block',
                  marginTop: 1,
                  fontSize: 12,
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

        {/* Lien Webcam publique OSM / Surf check visuel */}
        {briefing.liveEyePreview.publicWebcamLabelFr ? (
          briefing.liveEyePreview.publicWebcamUrl ? (
            <a
              href={briefing.liveEyePreview.publicWebcamUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 10px',
                borderRadius: 999,
                background: 'rgba(44, 76, 94, 0.1)',
                color: '#2C4C5E',
                fontSize: 11,
                fontWeight: 700,
                textDecoration: 'none',
                alignSelf: 'flex-start',
              }}
            >
              <Camera size={12} aria-hidden="true" />
              <span>{briefing.liveEyePreview.publicWebcamLabelFr}</span>
            </a>
          ) : (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11,
                fontWeight: 700,
                color: '#2C4C5E',
              }}
            >
              <Waves size={12} aria-hidden="true" />
              <span>{briefing.liveEyePreview.publicWebcamLabelFr}</span>
            </div>
          )
        ) : null}

        {/* Mini-outil interactif : Nivellement 4-roues Vanlife */}
        {briefing.liveEyePreview.specialMode === 'van_leveler_4w' ? (
          <div
            data-testid="xp20-van-leveler-widget"
            style={{
              marginTop: 2,
              padding: '8px 9px',
              borderRadius: 12,
              background: 'rgba(34, 97, 72, 0.06)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <label htmlFor="xp20-van-pitch" style={{ fontSize: 10.5, fontWeight: 700, color: '#172B24' }}>
                Tangage AV/AR ({vanPitchDeg.toFixed(1)}°)
              </label>
              <input
                id="xp20-van-pitch"
                type="range"
                min={-5}
                max={5}
                step={0.5}
                value={vanPitchDeg}
                onChange={(e) => setVanPitchDeg(Number(e.target.value))}
                style={{ accentColor: '#17402C', width: 120 }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <label htmlFor="xp20-van-roll" style={{ fontSize: 10.5, fontWeight: 700, color: '#172B24' }}>
                Roulis G/D ({vanRollDeg.toFixed(1)}°)
              </label>
              <input
                id="xp20-van-roll"
                type="range"
                min={-5}
                max={5}
                step={0.5}
                value={vanRollDeg}
                onChange={(e) => setVanRollDeg(Number(e.target.value))}
                style={{ accentColor: '#17402C', width: 120 }}
              />
            </div>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#17402C', fontVariantNumeric: 'tabular-nums' }}>
              {vanLevel.instructionFr}
            </span>
          </div>
        ) : null}

        {/* Mini-outil interactif : Couloirs Piste 400 m World Athletics */}
        {briefing.liveEyePreview.specialMode === 'track_lane_400m' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            {[1, 2, 4, 6, 8].map((laneNum) => {
              const active = trackLane === laneNum;
              return (
                <button
                  key={laneNum}
                  type="button"
                  onClick={() => setTrackLane(laneNum)}
                  style={{
                    height: 28,
                    padding: '0 9px',
                    borderRadius: 999,
                    border: '0.5px solid rgba(23, 64, 44, 0.18)',
                    background: active ? '#17402C' : 'rgba(255, 255, 255, 0.9)',
                    color: active ? '#FBFAF6' : '#172B24',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  C{laneNum} ({computeTrackLaneDistanceM(laneNum)} m)
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Mini-outil interactif : Vision Rouge Scotopique Astrophoto (zéro noir pur) */}
        {briefing.liveEyePreview.specialMode === 'astro_scotopic_red' ? (
          <button
            type="button"
            onClick={() => setScotopicPreview((v) => !v)}
            style={{
              alignSelf: 'flex-start',
              height: 28,
              padding: '0 10px',
              borderRadius: 999,
              border: '0.5px solid rgba(133, 38, 30, 0.3)',
              background: scotopicPreview ? '#85261E' : 'rgba(133, 38, 30, 0.09)',
              color: scotopicPreview ? '#FBFAF6' : '#85261E',
              fontSize: 11,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              cursor: 'pointer',
            }}
          >
            <Eye size={12} aria-hidden="true" />
            <span>{scotopicPreview ? 'Filtre Scotopique Actif' : 'Tester Vision Rouge Nocturne'}</span>
          </button>
        ) : null}
      </div>

      {/* 3. GearOfTheDayPill (connecté à LKDV_GEAR_TAXONOMY) */}
      <div
        data-testid="xp20-gear-of-the-day"
        style={{
          borderRadius: 14,
          padding: '8px 10px',
          background: 'rgba(23, 64, 44, 0.055)',
          border: '0.5px solid rgba(23, 64, 44, 0.12)',
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 28,
            height: 28,
            borderRadius: 9,
            background: 'rgba(23, 64, 44, 0.12)',
            color: '#17402C',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            marginTop: 1,
          }}
        >
          <Backpack size={14} />
        </span>
        <div style={{ minWidth: 0 }}>
          <strong style={{ display: 'block', fontSize: 12, fontWeight: 800, color: '#172B24' }}>
            {briefing.gearOfTheDayPill.labelFr}
          </strong>
          <span style={{ display: 'block', marginTop: 1, fontSize: 11, fontWeight: 600, color: '#56665D' }}>
            {briefing.gearOfTheDayPill.detailFr}
          </span>
        </div>
      </div>

      {/* 4. SafetyRedFlagBanner (Règle vitale / Véto System 0) */}
      <div
        data-testid="xp20-safety-red-flag"
        style={{
          borderRadius: 14,
          padding: '8px 10px',
          background: safetyColors.bg,
          border: `0.5px solid ${safetyColors.border}`,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
        }}
      >
        <ShieldAlert
          size={15}
          color={safetyColors.text}
          aria-hidden="true"
          style={{ flexShrink: 0, marginTop: 2 }}
        />
        <div style={{ minWidth: 0 }}>
          <strong style={{ display: 'block', fontSize: 11.5, fontWeight: 800, color: safetyColors.text }}>
            {briefing.safetyRedFlagBanner.titleFr}
          </strong>
          <span style={{ display: 'block', marginTop: 1, fontSize: 10.5, fontWeight: 600, color: '#172B24' }}>
            {briefing.safetyRedFlagBanner.detailFr}
          </span>
        </div>
      </div>

      {/* 5. CommunitySpotPulse (4 tags terrain 1-tap façon Waze Outdoor) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <span style={{ fontSize: 10.5, fontWeight: 700, color: '#56665D' }}>
          Pouls terrain en 1 tap · KPIs session : {briefing.sessionPrimaryKpis.join(' · ')}
        </span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {briefing.communitySpotPulse.map((tag) => {
            const active = selectedPulseTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={active}
                onClick={() => togglePulseTag(tag)}
                style={{
                  height: 28,
                  padding: '0 10px',
                  borderRadius: 999,
                  border: active
                    ? '0.5px solid rgba(23, 64, 44, 0.35)'
                    : '0.5px solid rgba(23, 64, 44, 0.14)',
                  background: active ? '#17402C' : 'rgba(255, 255, 255, 0.88)',
                  color: active ? '#FBFAF6' : '#172B24',
                  fontSize: 11,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  cursor: 'pointer',
                }}
              >
                {active ? <Check size={11} aria-hidden="true" /> : null}
                <span>{tag}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
