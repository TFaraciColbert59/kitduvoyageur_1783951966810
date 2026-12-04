'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Compass,
  Droplets,
  Eye,
  Sparkles,
  Star,
  Sun,
  Waves,
  Wind,
} from 'lucide-react';
import {
  computeAstroNpfAndDarkSky,
  computeCyclingAeroAndTirePressure,
  computeRunningThermalAndPaceReadiness,
  computeScubaNitroxAndNoFly,
  computeSnowpackAndWinterReadiness,
  computeTrackLaneDistanceM,
  computeVanFourWheelLeveling,
  computeWindFoilKiteSizing,
  evaluateAvalancheAndRadiativeRefreeze,
  evaluateColdWaterImmersion,
  type HourlyTerrainForecastPoint,
  type PolymorphicActivityBriefing,
} from '@/lib/activity-intelligence';
import { ExplorerNestedSubDrawer } from '../../primitives/ExplorerNestedSubDrawer';
import { HourlyForecastStrip } from '../../primitives/HourlyForecastStrip';

export interface ConditionsLiveSubDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  briefing: PolymorphicActivityBriefing;
  sunsetHm?: string | null;
  hourly6h?: readonly HourlyTerrainForecastPoint[];
  elevationM?: number;
  dataSourceLabel?: string;
  isSnow?: boolean;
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
  hourly6h,
  elevationM,
  dataSourceLabel,
  isSnow = false,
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

  // États interactifs des calculateurs des 3 familles pilotes (Neige, Course/Trail, Vélo)
  const [simBera, setSimBera] = useState<1 | 2 | 3 | 4 | 5>(() => {
    const raw = briefing.instrumentData?.beraLevel;
    return typeof raw === 'number' && raw >= 1 && raw <= 5 ? (raw as 1 | 2 | 3 | 4 | 5) : 2;
  });
  const [simSlopeDeg, setSimSlopeDeg] = useState<number>(() => {
    const raw = briefing.instrumentData?.plannedSlopeDeg;
    return typeof raw === 'number' ? raw : 32;
  });
  const [simSnowTempC, setSimSnowTempC] = useState<number>(-4);
  const [simCloudsPct, setSimCloudsPct] = useState<number>(35);
  const [simTargetPaceSec, setSimTargetPaceSec] = useState<number>(300);
  const [simRunTempC, setSimRunTempC] = useState<number>(17);
  const [simSystemWeightKg, setSimSystemWeightKg] = useState<number>(82);
  const [simTireWidthMm, setSimTireWidthMm] = useState<number>(() =>
    briefing.slugId === 'road_cycling'
      ? 28
      : briefing.slugId === 'gravel_cycling'
        ? 42
        : briefing.slugId === 'mtb_xc_trail'
          ? 58
          : briefing.slugId === 'mtb_enduro_dh'
            ? 62
            : 38,
  );
  const [simWetRoad, setSimWetRoad] = useState<boolean>(false);
  // États des 4 nouveaux calculateurs (Rando Naismith, Vent/Aile, Eau froide, Zones Indoor)
  const [simHikeKm, setSimHikeKm] = useState<number>(12);
  const [simHikeDplus, setSimHikeDplus] = useState<number>(650);
  const [simWindKnots, setSimWindKnots] = useState<number>(16);
  const [simRiderKg, setSimRiderKg] = useState<number>(75);
  const [simWaterC, setSimWaterC] = useState<number>(14);
  const [simFtpWatts, setSimFtpWatts] = useState<number>(220);

  const hikeHours = Number((simHikeKm / 4.2 + simHikeDplus / 400).toFixed(1));
  const hikeWaterL = Number(Math.max(1.0, hikeHours * 0.55).toFixed(1));
  const windSailCalc = computeWindFoilKiteSizing({ windKnots: simWindKnots, riderWeightKg: simRiderKg });
  const coldWaterCalc = evaluateColdWaterImmersion(simWaterC);

  const vanLevel = computeVanFourWheelLeveling({ pitchDeg: vanPitchDeg, rollDeg: vanRollDeg });
  const astroCalc = computeAstroNpfAndDarkSky({ focalLengthMm: focalMm, apertureF });
  const scubaCalc = computeScubaNitroxAndNoFly({ fo2Fraction: nitroxPct / 100 });
  const munterCalc = evaluateAvalancheAndRadiativeRefreeze({
    beraLevel: simBera,
    plannedMaxSlopeDeg: simSlopeDeg,
    nightTempC: Math.min(simSnowTempC - 3, -2),
    nightCloudCoverPct: simCloudsPct,
  });
  const waxCalc = computeSnowpackAndWinterReadiness({
    tempC: simSnowTempC,
    windKmh: 16,
    cloudCoverPct: simCloudsPct,
    beraLevel: simBera,
  });
  const runCalc = computeRunningThermalAndPaceReadiness({
    tempC: simRunTempC,
    humidityPct: 62,
    targetPaceSecPerKm: simTargetPaceSec,
    discipline: briefing.slugId === 'running' ? 'road' : briefing.slugId === 'ultra_trail' ? 'ultra' : 'trail',
  });
  const cyclingCalc = computeCyclingAeroAndTirePressure({
    discipline:
      briefing.slugId === 'gravel_cycling'
        ? 'gravel'
        : briefing.slugId === 'mtb_xc_trail'
          ? 'mtb_xc'
          : briefing.slugId === 'mtb_enduro_dh'
            ? 'mtb_enduro'
            : briefing.slugId === 'bikepacking_touring'
              ? 'bikepacking'
              : 'road',
    systemWeightKg: simSystemWeightKg,
    tireWidthMm: simTireWidthMm,
    precipLast24hMm: simWetRoad ? 8 : 0,
  });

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
      hideHeader
      contrast={scotopicRed ? 'night-red' : 'standard'}
    >
      <div data-testid="xp20-subdrawer-conditions" className="flex flex-col gap-3.5 pb-2">
        {/* Étoiles Surf uniquement pour les spots houle/surf */}
        {hasStars ? (
          <div className="flex items-center gap-2">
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
          </div>
        ) : null}

        {/* Grille 2×2 des mesures temps réel (parité LKDV .lkdv-act-kpi) */}
        <div className="grid grid-cols-2 gap-2.5">
          {briefing.liveEyePreview.metrics.map((m) => (
            <div key={m.label} className="lkdv-act-kpi" style={{ padding: '11px 12px' }}>
              <small>{m.label}</small>
              <b style={{ fontSize: 15.5, marginTop: 2 }}>{m.value}</b>
            </div>
          ))}
        </div>

        {/* Courbe horaire 6h Open-Meteo */}
        {hourly6h && hourly6h.length > 0 ? (
          <HourlyForecastStrip
            points={hourly6h}
            isSnow={isSnow}
            sourceLabel={dataSourceLabel}
            elevationM={elevationM}
          />
        ) : null}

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

        {/* Outil interactif 5 : Simulateur Nivologie 3×3 & Munter (Neige Backcountry) */}
        {briefing.liveEyePreview.specialMode === 'snow_bera_munter' ? (
          <div
            data-testid="xp20-snow-bera-widget"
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
              <strong style={{ fontSize: 13.5, fontWeight: 800, color: '#172B24' }}>
                Simulateur BERA × Pente Munter
              </strong>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 999,
                  background:
                    munterCalc.status === 'veto_red'
                      ? '#F5DDD9'
                      : munterCalc.status === 'caution_amber'
                        ? '#FBF1DC'
                        : '#EAF3E9',
                  color:
                    munterCalc.status === 'veto_red'
                      ? '#85261E'
                      : munterCalc.status === 'caution_amber'
                        ? '#8F671E'
                        : '#3D6038',
                  fontSize: 11.5,
                  fontWeight: 800,
                }}
              >
                Plafond &lt;{munterCalc.maxRecommendedSlopeDeg}°
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {([1, 2, 3, 4, 5] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSimBera(lvl)}
                  style={{
                    height: 36,
                    borderRadius: 10,
                    border: 0,
                    background: simBera === lvl ? (lvl >= 4 ? '#85261E' : lvl === 3 ? '#8F671E' : '#17402C') : '#F0F5EE',
                    color: simBera === lvl ? '#FFFFFF' : '#172B24',
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  B{lvl}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3">
              <label htmlFor="xp20-munter-slope" style={{ fontSize: 12.5, fontWeight: 700, color: '#172B24' }}>
                Pente visée : {simSlopeDeg}°
              </label>
              <input
                id="xp20-munter-slope"
                type="range"
                min={18}
                max={45}
                step={1}
                value={simSlopeDeg}
                onChange={(e) => setSimSlopeDeg(Number(e.target.value))}
                style={{ accentColor: '#17402C', width: 150 }}
              />
            </div>

            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                color:
                  munterCalc.status === 'veto_red'
                    ? '#85261E'
                    : munterCalc.status === 'caution_amber'
                      ? '#8F671E'
                      : '#3D6038',
              }}
            >
              {munterCalc.headlineFr}
            </span>
          </div>
        ) : null}

        {/* Outil interactif 6 : Sélecteur Fartage Neige & Écran Masque (Alpin / Fond / Snowboard) */}
        {briefing.liveEyePreview.specialMode === 'snow_wax_temp' ? (
          <div
            data-testid="xp20-snow-wax-widget"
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
              <strong style={{ fontSize: 13.5, fontWeight: 800, color: '#172B24' }}>
                Calculateur Fartage &amp; Masque
              </strong>
              <span
                style={{
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: waxCalc.waxColorHex,
                  color: '#FFFFFF',
                  fontSize: 11.5,
                  fontWeight: 800,
                }}
              >
                {waxCalc.waxNameFr}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <label htmlFor="xp20-wax-temp" style={{ fontSize: 12.5, fontWeight: 600, color: '#172B24' }}>
                Température air ({simSnowTempC} °C)
              </label>
              <input
                id="xp20-wax-temp"
                type="range"
                min={-18}
                max={5}
                step={1}
                value={simSnowTempC}
                onChange={(e) => setSimSnowTempC(Number(e.target.value))}
                style={{ accentColor: '#17402C', width: 145 }}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <label htmlFor="xp20-wax-clouds" style={{ fontSize: 12.5, fontWeight: 600, color: '#172B24' }}>
                Nébulosité ({simCloudsPct} %)
              </label>
              <input
                id="xp20-wax-clouds"
                type="range"
                min={0}
                max={100}
                step={10}
                value={simCloudsPct}
                onChange={(e) => setSimCloudsPct(Number(e.target.value))}
                style={{ accentColor: '#2C4C5E', width: 145 }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2" style={{ background: '#F0F5EE' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#172B24' }}>
                {waxCalc.goggleCategoryFr}
              </span>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#2C4C5E', fontVariantNumeric: 'tabular-nums' }}>
                Iso 0° : {waxCalc.isotherm0m} m
              </span>
            </div>
          </div>
        ) : null}

        {/* Outil interactif 7 : Ajusteur Allure WBGT & Hydratation (Course / Trail / Ultra) */}
        {briefing.liveEyePreview.specialMode === 'running_pace_wbgt' ? (
          <div
            data-testid="xp20-running-wbgt-widget"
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
              <strong style={{ fontSize: 13.5, fontWeight: 800, color: '#172B24' }}>
                Allure ajustée WBGT &amp; Hydratation
              </strong>
              <strong style={{ fontSize: 14, fontWeight: 900, color: '#17402C', fontVariantNumeric: 'tabular-nums' }}>
                {Math.floor(runCalc.adjustedPaceSecPerKm / 60)}:
                {String(runCalc.adjustedPaceSecPerKm % 60).padStart(2, '0')}/km
              </strong>
            </div>

            <div className="flex items-center justify-between gap-3">
              <label htmlFor="xp20-run-pace" style={{ fontSize: 12.5, fontWeight: 600, color: '#172B24' }}>
                Allure cible ({Math.floor(simTargetPaceSec / 60)}:
                {String(simTargetPaceSec % 60).padStart(2, '0')})
              </label>
              <input
                id="xp20-run-pace"
                type="range"
                min={210}
                max={420}
                step={5}
                value={simTargetPaceSec}
                onChange={(e) => setSimTargetPaceSec(Number(e.target.value))}
                style={{ accentColor: '#17402C', width: 145 }}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <label htmlFor="xp20-run-temp" style={{ fontSize: 12.5, fontWeight: 600, color: '#172B24' }}>
                Température course ({simRunTempC} °C)
              </label>
              <input
                id="xp20-run-temp"
                type="range"
                min={0}
                max={34}
                step={1}
                value={simRunTempC}
                onChange={(e) => setSimRunTempC(Number(e.target.value))}
                style={{ accentColor: '#17402C', width: 145 }}
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div style={{ padding: '7px 4px', borderRadius: 10, background: '#EAF3E9' }}>
                <span style={{ display: 'block', fontSize: 10.5, fontWeight: 600, color: '#56665D' }}>Dérive</span>
                <strong style={{ fontSize: 12.5, fontWeight: 800, color: '#172B24' }}>+{runCalc.pacePenaltyPct}%</strong>
              </div>
              <div style={{ padding: '7px 4px', borderRadius: 10, background: '#DDE7EE' }}>
                <span style={{ display: 'block', fontSize: 10.5, fontWeight: 600, color: '#2C4C5E' }}>Eau</span>
                <strong style={{ fontSize: 12.5, fontWeight: 800, color: '#172B24' }}>{runCalc.hydrationMlPerHour} mL/h</strong>
              </div>
              <div style={{ padding: '7px 4px', borderRadius: 10, background: '#FBF1DC' }}>
                <span style={{ display: 'block', fontSize: 10.5, fontWeight: 600, color: '#8F671E' }}>Glucides</span>
                <strong style={{ fontSize: 12.5, fontWeight: 800, color: '#172B24' }}>{runCalc.carbsGPerHour} g/h</strong>
              </div>
            </div>
          </div>
        ) : null}

        {/* Outil interactif 8 : Calculateur Pression Pneus SILCA/Hookless (Vélo / Gravel / VTT) */}
        {briefing.liveEyePreview.specialMode === 'cycling_pressure_aero' ? (
          <div
            data-testid="xp20-cycling-pressure-widget"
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
              <strong style={{ fontSize: 13.5, fontWeight: 800, color: '#172B24' }}>
                Calculateur Pression Pneus &amp; Hookless
              </strong>
              <button
                type="button"
                onClick={() => setSimWetRoad((v) => !v)}
                style={{
                  height: 28,
                  padding: '0 10px',
                  borderRadius: 999,
                  border: 0,
                  background: simWetRoad ? '#2C4C5E' : '#F0F5EE',
                  color: simWetRoad ? '#FFFFFF' : '#172B24',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {simWetRoad ? 'Sol mouillé (−0.25 b)' : 'Sol sec'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <label htmlFor="xp20-cyc-weight" style={{ fontSize: 12.5, fontWeight: 600, color: '#172B24' }}>
                Poids système ({simSystemWeightKg} kg)
              </label>
              <input
                id="xp20-cyc-weight"
                type="range"
                min={55}
                max={125}
                step={2}
                value={simSystemWeightKg}
                onChange={(e) => setSimSystemWeightKg(Number(e.target.value))}
                style={{ accentColor: '#17402C', width: 145 }}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <label htmlFor="xp20-cyc-width" style={{ fontSize: 12.5, fontWeight: 600, color: '#172B24' }}>
                Section pneu ({simTireWidthMm} mm)
              </label>
              <input
                id="xp20-cyc-width"
                type="range"
                min={25}
                max={65}
                step={1}
                value={simTireWidthMm}
                onChange={(e) => setSimTireWidthMm(Number(e.target.value))}
                style={{ accentColor: '#17402C', width: 145 }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-center">
              <div style={{ padding: '8px 6px', borderRadius: 12, background: '#EAF3E9' }}>
                <span style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#56665D' }}>Roue Avant</span>
                <strong style={{ fontSize: 15, fontWeight: 900, color: '#17402C', fontVariantNumeric: 'tabular-nums' }}>
                  {cyclingCalc.frontBar.toFixed(2)} bar · {cyclingCalc.frontPsi} PSI
                </strong>
              </div>
              <div style={{ padding: '8px 6px', borderRadius: 12, background: '#EAF3E9' }}>
                <span style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#56665D' }}>Roue Arrière</span>
                <strong style={{ fontSize: 15, fontWeight: 900, color: '#17402C', fontVariantNumeric: 'tabular-nums' }}>
                  {cyclingCalc.rearBar.toFixed(2)} bar · {cyclingCalc.rearPsi} PSI
                </strong>
              </div>
            </div>
            {cyclingCalc.hooklessCapped ? (
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#8F671E' }}>
                Plafonné à 5,0 bar (72,5 PSI) pour sécurité jantes Hookless.
              </span>
            ) : null}
          </div>
        ) : null}

        {/* Outil interactif 9 : Temps de marche & Eau — design épuré moderne */}
        {briefing.liveEyePreview.specialMode === 'hiking_naismith_water' ? (
          <div data-testid="xp20-hiking-naismith-widget" className="lkdv-act-card flex flex-col gap-3.5">
            <div className="grid grid-cols-2 gap-2">
              <div className="lkdv-act-kpi" style={{ background: '#F6F9F5' }}>
                <small>Durée estimée</small>
                <b style={{ fontSize: 19, color: '#17402C' }}>
                  {Math.floor(hikeHours)}h{String(Math.round((hikeHours % 1) * 60)).padStart(2, '0')}
                </b>
              </div>
              <div className="lkdv-act-kpi" style={{ background: '#F4F8FA' }}>
                <small>Eau conseillée</small>
                <b style={{ fontSize: 19, color: '#2C4C5E' }}>
                  {hikeWaterL.toFixed(1).replace('.', ',')} L
                </b>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[12.5px]">
                <label htmlFor="xp20-hike-km" style={{ fontWeight: 600, color: '#56665D' }}>
                  Distance
                </label>
                <strong style={{ fontWeight: 800, color: '#172B24', fontVariantNumeric: 'tabular-nums' }}>
                  {simHikeKm} km
                </strong>
              </div>
              <input
                id="xp20-hike-km"
                type="range"
                min={2}
                max={35}
                step={1}
                value={simHikeKm}
                onChange={(e) => setSimHikeKm(Number(e.target.value))}
                className="lkdv-act-range"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[12.5px]">
                <label htmlFor="xp20-hike-dplus" style={{ fontWeight: 600, color: '#56665D' }}>
                  Dénivelé positif
                </label>
                <strong style={{ fontWeight: 800, color: '#172B24', fontVariantNumeric: 'tabular-nums' }}>
                  +{simHikeDplus} m
                </strong>
              </div>
              <input
                id="xp20-hike-dplus"
                type="range"
                min={0}
                max={2000}
                step={50}
                value={simHikeDplus}
                onChange={(e) => setSimHikeDplus(Number(e.target.value))}
                className="lkdv-act-range"
              />
            </div>
          </div>
        ) : null}

        {/* Outil interactif 10 : Dimensionnement Aile / Wing / Voile selon Vent & Poids */}
        {briefing.liveEyePreview.specialMode === 'wind_sail_sizing' ? (
          <div data-testid="xp20-wind-sail-widget" className="lkdv-act-card flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="lkdv-act-kpi items-center"><small>Kite</small><b>{windSailCalc.kiteSizeM2} m²</b></div>
              <div className="lkdv-act-kpi items-center"><small>Wing</small><b>{windSailCalc.wingSizeM2} m²</b></div>
              <div className="lkdv-act-kpi items-center"><small>Voile</small><b>{windSailCalc.windsurfSailM2} m²</b></div>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[12.5px]">
                <label htmlFor="xp20-wind-nds" style={{ fontWeight: 600, color: '#56665D' }}>Vent établi</label>
                <strong style={{ fontWeight: 800, color: '#2C4C5E' }}>{simWindKnots} nds</strong>
              </div>
              <input id="xp20-wind-nds" type="range" min={8} max={35} step={1} value={simWindKnots} onChange={(e) => setSimWindKnots(Number(e.target.value))} className="lkdv-act-range" />
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[12.5px]">
                <label htmlFor="xp20-rider-kg" style={{ fontWeight: 600, color: '#56665D' }}>Poids pratiquant</label>
                <strong style={{ fontWeight: 800, color: '#172B24' }}>{simRiderKg} kg</strong>
              </div>
              <input id="xp20-rider-kg" type="range" min={48} max={110} step={2} value={simRiderKg} onChange={(e) => setSimRiderKg(Number(e.target.value))} className="lkdv-act-range" />
            </div>
          </div>
        ) : null}

        {/* Outil interactif 11 : Sécurité Eau Froide & Combinaison */}
        {briefing.liveEyePreview.specialMode === 'cold_water_timer' ? (
          <div data-testid="xp20-cold-water-widget" className="lkdv-act-card flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#56665D' }}>Immersion sûre</span>
              <strong style={{ fontSize: 17, fontWeight: 900, color: coldWaterCalc.status === 'veto_red' ? '#85261E' : '#2C4C5E' }}>
                Max {coldWaterCalc.maxUnacclimatizedMinutes} min
              </strong>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[12.5px]">
                <label htmlFor="xp20-water-c" style={{ fontWeight: 600, color: '#56665D' }}>Température eau</label>
                <strong style={{ fontWeight: 800, color: '#172B24' }}>{simWaterC} °C</strong>
              </div>
              <input id="xp20-water-c" type="range" min={2} max={26} step={1} value={simWaterC} onChange={(e) => setSimWaterC(Number(e.target.value))} className="lkdv-act-range" />
            </div>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#172B24' }}>{coldWaterCalc.headlineFr}</span>
          </div>
        ) : null}

        {/* Outil interactif 12 : Zones d'Effort Indoor / Endurance */}
        {briefing.liveEyePreview.specialMode === 'indoor_zones_calc' ? (
          <div data-testid="xp20-indoor-zones-widget" className="lkdv-act-card flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="lkdv-act-kpi items-center"><small>Z2 Endur.</small><b>{Math.round(simFtpWatts * 0.65)} W</b></div>
              <div className="lkdv-act-kpi items-center"><small>Z4 Seuil</small><b>{Math.round(simFtpWatts * 0.95)} W</b></div>
              <div className="lkdv-act-kpi items-center"><small>Z5 VO2max</small><b>{Math.round(simFtpWatts * 1.15)} W</b></div>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[12.5px]">
                <label htmlFor="xp20-ftp-w" style={{ fontWeight: 600, color: '#56665D' }}>Seuil puissance (FTP)</label>
                <strong style={{ fontWeight: 800, color: '#17402C' }}>{simFtpWatts} W</strong>
              </div>
              <input id="xp20-ftp-w" type="range" min={100} max={420} step={5} value={simFtpWatts} onChange={(e) => setSimFtpWatts(Number(e.target.value))} className="lkdv-act-range" />
            </div>
          </div>
        ) : null}

        {/* Pouls terrain collaboratif — micro-cartes modernes avec icônes dédiées */}
        <div className="flex flex-col gap-2">
          <span style={{ fontSize: 12.5, fontWeight: 700, color: '#56665D' }}>
            État réel du terrain
          </span>
          <div className="grid grid-cols-2 gap-2">
            {briefing.communitySpotPulse.map((tag) => {
              const active = selectedPulseTags.includes(tag);
              const low = tag.toLowerCase();
              const isAlert =
                low.includes('boue') ||
                low.includes('gliss') ||
                low.includes('verglas') ||
                low.includes('orage') ||
                low.includes('cru') ||
                low.includes('patou') ||
                low.includes('troupeau');
              const isWater = low.includes('source') || low.includes('eau') || low.includes('vague') || low.includes('marée');
              const isWind = low.includes('vent') || low.includes('rafale');
              const isSun = low.includes('sec') || low.includes('soleil') || low.includes('clair') || low.includes('dégagé');
              const iconEl = isAlert ? (
                <AlertTriangle size={14} aria-hidden="true" />
              ) : isWater ? (
                <Droplets size={14} aria-hidden="true" />
              ) : isWind ? (
                <Wind size={14} aria-hidden="true" />
              ) : isSun ? (
                <Sun size={14} aria-hidden="true" />
              ) : (
                <Sparkles size={14} aria-hidden="true" />
              );

              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onTogglePulseTag(tag)}
                  className="lkdv-act-tile xp20-card-press"
                  style={{
                    minHeight: 46,
                    padding: '9px 11px',
                    borderRadius: 14,
                    background: active ? '#17402C' : 'rgba(255, 255, 255, 0.92)',
                    borderColor: active ? '#17402C' : 'rgba(23, 64, 44, 0.11)',
                    color: active ? '#FFFFFF' : '#172B24',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    boxShadow: active
                      ? '0 6px 16px rgba(23, 64, 44, 0.22)'
                      : 'inset 0 1px 0 rgba(255,255,255,0.96), 0 2px 8px rgba(16,32,25,0.035)',
                  }}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 8,
                        background: active
                          ? 'rgba(255, 255, 255, 0.16)'
                          : isAlert
                            ? '#FBF1DC'
                            : isWater
                              ? '#DDE7EE'
                              : '#EAF3E9',
                        color: active
                          ? '#FFFFFF'
                          : isAlert
                            ? '#8F671E'
                            : isWater
                              ? '#2C4C5E'
                              : '#17402C',
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {iconEl}
                    </span>
                    <span className="truncate text-[12.5px] font-bold">{tag}</span>
                  </span>
                  {active ? <Check size={14} strokeWidth={2.5} aria-hidden="true" style={{ flexShrink: 0 }} /> : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </ExplorerNestedSubDrawer>
  );
}
